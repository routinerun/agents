"""Check that the data holds together. Run: python3 -m agents.check   (it prints what is wrong and exits with 1).

Besides the words and the ids, it runs the code of every incident: the code as it was must fail a test, the fix must pass
them all, and every wrong line of the code question, put in place of the right one, must fail a test too."""
import json
import re
import sys

from . import kb

sys.path.insert(0, str(kb.CODE))
from check import check_json  # noqa: E402

TALK = ["why", "trade-off", "failure", "measure"]
UNITS = {"tok", "day"}
TABLES = {"techniques": ["name", "idea", "signs", "why"], "terms": ["name", "what", "example"], "details": ["name", "what"],
          "metrics": ["name", "what"], "layers": ["name", "what"]}


def tests_of(source):
    return re.findall(r"^def (test_\w+)\(", source, re.M)


def run(source, tests):
    out = json.loads(check_json((kb.CODE / "harness.py").read_text(encoding="utf-8"), source, tests))
    return out.get("rows") or [{"name": "load", "ok": False, "said": out.get("error")}]


def problem(pid):
    out, P, t = [], kb.problem(pid), kb.trace(pid)
    tab = {name: kb.table(name) for name in TABLES}
    if P.get("level") not in ("easy", "medium", "hard"):
        out.append(f"{pid}: level must be easy, medium or hard")
    if P.get("main") not in tab["techniques"]:
        out.append(f"{pid}: main {P.get('main')!r} is not in kb/techniques.toml")
    out += [f"{pid}: detail {d!r} is not in kb/details.toml" for d in P["details"] if d not in tab["details"]]
    out += [f"{pid}: term {x!r} is not in kb/terms.toml" for x in P["terms"] if x not in tab["terms"]]
    out += [f"{pid}: estimate {e['id']} has unit {e['unit']!r}" for e in P["estimates"] if e["unit"] not in UNITS]
    for step, table in (("where", "layers"), ("eval", "metrics")):
        right, options = (P[step]["right"], P[step]["options"]) if step == "where" else (P[step]["metric"], P[step]["metrics"])
        if right not in options:
            out.append(f"{pid}: {step}: the right answer {right!r} is not among the options")
        out += [f"{pid}: {step}: {o!r} is not in kb/{table}.toml" for o in options if o not in tab[table]]
    if P["rule"]["right"] not in P["rule"]["options"]:
        out.append(f"{pid}: rule: the right answer is not among the options")
    if not 1 <= P["trace"]["stop"] <= len(t["turns"]):
        out.append(f"{pid}: trace.stop is not a turn of kb/traces/{pid}.json")
    # the code
    code = kb.code(pid)
    names = tests_of(code["test"])
    if P["eval"]["test"] not in names:
        out.append(f"{pid}: eval.test {P['eval']['test']!r} is not in code/{pid}/test.py")
    if all(r["ok"] for r in run(code["start"], code["test"])):
        out.append(f"{pid}: code/{pid}/start.py passes every test: the tests do not show the incident")
    out += [f"{pid}: the fix fails {r['name']}: {r.get('said')}" for r in run(code["fix"], code["test"]) if not r["ok"]]
    lines = code["fix"].split("\n")
    if lines.count(P["code"]["gap"]) != 1:
        out.append(f"{pid}: code.gap is not one line of code/{pid}/fix.py")
    else:
        for wrong in P["code"]["wrong"]:
            if all(r["ok"] for r in run(code["fix"].replace(P["code"]["gap"], wrong), code["test"])):
                out.append(f"{pid}: the wrong line {wrong.strip()!r} passes every test: it is not wrong, or a test is missing")
    # the words
    for lang in kb.LANGS:
        at = f"{pid} ({lang})"
        w = kb.toml(kb.ROOT / "lang" / lang / "problems" / f"{pid}.toml")
        text, marks = kb.marks(w.get("text", ""))
        if "{" in text or "}" in text:
            out.append(f"{at}: a brace is left in the text, a mark is broken")
        keys = [m["key"] for m in marks]
        if keys.count("t") < 2 or keys.count("b") < 1:
            out.append(f"{at}: the text needs two {{t:…}} marks and one {{b:…}}")
        for s in P["swaps"]:
            if f"s-{s}" not in keys:
                out.append(f"{at}: swap {s} has no {{s-{s}:…}} mark")
            if not all(w.get("swap", {}).get(s, {}).get(k) for k in ("from", "to", "why")):
                out.append(f"{at}: [swap.{s}] needs from, to and why")
        out += [f"{at}: [budget] {e['id']} is missing" for e in P["estimates"] if e["id"] not in w.get("budget", {})]
        if len(w.get("trace", {}).get("turns", [])) != len(t["turns"]):
            out.append(f"{at}: [trace] turns must have one line for each of the {len(t['turns'])} turns")
        out += [f"{at}: [rule] {r} is missing" for r in P["rule"]["options"] if r not in w.get("rule", {})]
        out += [f"{at}: [tests] {n} is missing" for n in names if n not in w.get("tests", {})]
        out += [f"{at}: [talk.{k}] needs q and a" for k in TALK if not all(w.get("talk", {}).get(k, {}).get(x) for x in ("q", "a"))]
        out += [f"{at}: [{s}] why is missing" for s in ("budget", "technique", "trace", "where", "rule", "code", "eval") if not w.get(s, {}).get("why")]
    return out


def ref(kind, name):
    """Where a [words](kind-id) link of a text may lead: a card of the page."""
    tables = {"detail": "details", "term": "terms", "metric": "metrics", "t": "techniques"}
    return kind in tables and name in kb.table(tables[kind])


# What is asked or picked, not read as an explanation: questions, options, names of tests, the words of a swap.
# Their marks are checked, but they need no strong key word.
ASKED = re.compile(r"\.(budget\.(?!why)[\w-]+|rule\.(?!why)[\w-]+|tests\.\w+|talk\.[\w-]+\.q|swap\.[\w-]+\.(from|to))$")


def texts():
    """The key words of every text: two levels and links, the rule of learn-core. The incident's own text has its own marks."""
    out = []
    for f in sorted(kb.ROOT.glob("lang/*/**/*.toml")):
        if f.name == "page.toml":
            continue
        said = {k: v for k, v in kb.toml(f).items() if k not in ("text", "title")}
        at = str(f.relative_to(kb.ROOT / "lang"))
        out += [x for x in kb.learncore_marks(said, at, ref) if not (x.endswith("no **strong** key word") and ASKED.search(x.split(":")[0]))]
    return out


def shared():
    out = []
    for lang in kb.LANGS:
        for table, keys in TABLES.items():
            said = kb.toml(kb.ROOT / "lang" / lang / f"{table}.toml")
            out += [f"{table} ({lang}): {x} needs {', '.join(keys)}" for x in kb.table(table) if not all(said.get(x, {}).get(k) for k in keys)]
    facts, used = kb.table("facts"), set()
    for f in kb.ROOT.glob("lang/*/**/*.toml"):
        used |= set(kb.FACT.findall(f.read_text(encoding="utf-8")))
    out += [f"facts: {x} is used in lang/ but is not in kb/facts.toml" for x in used - set(facts)]
    for x, f in facts.items():
        if not (f.get("source") and f.get("checked") and f.get("kind") in ("stable", "volatile")):
            out.append(f"facts: {x} needs source, checked and kind = stable or volatile")
    return out


def stale():
    """Facts checked too long ago. Not an error, the page shows them with their date: a reminder to check them again."""
    return [f"facts: {x} was checked on {f['checked']}, more than {kb.STALE} days ago: check it again"
            for x, f in kb.table("facts").items() if f.get("checked") and kb.stale(f)]


if __name__ == "__main__":
    print(*stale(), sep="\n", file=sys.stderr) if stale() else None
    wrong = shared() + texts() + [x for pid in kb.path() for x in problem(pid)]
    print(*wrong, sep="\n") if wrong else print("all right:", len(kb.path()), "incidents")
    sys.exit(1 if wrong else 0)
