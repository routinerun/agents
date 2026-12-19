"""Everything the section knows, loaded from data files.

kb/*.toml             facts with no words: steps, techniques, terms, details, metrics, the order of the problems, dated facts
kb/problems/<id>.toml the facts of one problem
kb/traces/<id>.json   the recorded run of one problem, shaped after OpenTelemetry GenAI spans
code/                 harness.py (the stub model and the call log), check.py (runs the tests); code/<id>/ start.py, fix.py, test.py
lang/<language>/      all the words, one folder per language; problems/<id>.toml = the words of one problem
"""
import datetime
import json
import re
import sys
from functools import cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "core"))
from learncore import languages, toml, marks as learncore_marks  # noqa: E402,F401

KB, CODE = ROOT / "kb", ROOT / "code"
LANGS = ["en", "ru"]                       # the first is built into the markup
MARK = re.compile(r"\{([a-z]+(?:-[a-z-]+)?):([^{}]+)\}")
FACT = re.compile(r"\{fact:([a-z0-9-]+)\}")
STALE = 60                                 # days after which a volatile fact must be checked again


@cache
def table(name):
    return toml(KB / f"{name}.toml")


def path():
    return table("path")["order"]


@cache
def problem(pid):
    return toml(KB / "problems" / f"{pid}.toml")


@cache
def trace(pid):
    return json.loads((KB / "traces" / f"{pid}.json").read_text(encoding="utf-8"))


def code(pid):
    """The code a problem shows and runs: start = as it was in the incident, fix = our fix, test = the tests."""
    return {name: (CODE / pid / f"{name}.py").read_text(encoding="utf-8") for name in ("start", "fix", "test")}


def marks(text):
    """The text without the braces, and [{key, a, b}] of every marked piece in it."""
    out, plain, at = [], [], 0
    for m in MARK.finditer(text):
        plain.append(text[at:m.start()])
        start = sum(map(len, plain))
        plain.append(m[2])
        out.append({"key": m[1], "a": start, "b": start + len(m[2])})
        at = m.end()
    plain.append(text[at:])
    return "".join(plain), out


def stale(fact, today=None):
    """A volatile fact that nobody has checked for STALE days."""
    today = today or datetime.date.today()
    return fact["kind"] == "volatile" and (today - fact["checked"]).days > STALE


def facts_in(words, lang):
    """Put the value of every {fact:id} into the words. A volatile fact says the day it was checked."""
    facts = table("facts")

    def one(m):
        f = facts[m[1]]
        value = f["value"][lang] if isinstance(f["value"], dict) else str(f["value"])
        return value if f["kind"] == "stable" else f"{value} ({words_of_date(f['checked'], lang)})"

    def walk(x):
        if isinstance(x, str):
            return FACT.sub(one, x)
        if isinstance(x, dict):
            return {k: walk(v) for k, v in x.items()}
        if isinstance(x, list):
            return [walk(v) for v in x]
        return x
    return walk(words)


def words_of_date(day, lang):
    return {"en": f"as of {day:%Y-%m-%d}", "ru": f"на {day:%d.%m.%Y}"}[lang]
