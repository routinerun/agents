# AI agents

An agent loops on the same call 30 times. A bot answers 20 days when the handbook says 15. A web page tells the assistant to mail out the finance folder, and it does. This section walks such incidents through the same ten steps, from the symptom to the fix, its test and the interview questions, and what you know comes back as a question before you forget it.

**[Open the page](https://learn.routinerun.com/agents/)** · part of [learn.routinerun.com](https://learn.routinerun.com)

This is the pilot: three incidents. The plan has 27 incidents about fixing an agent and 32 situations about measuring one.

## What is on the page

- **Learn.** Every incident goes through the same steps: details, terms, budget, technique, trace, where to fix, rule, code, eval, interview. Mark what you know: it folds away here and in the next incidents.
- **The incident with its words marked.** On every step the words that answer it light up: "calling search_orders with the same arguments" for the technique, "about 6,000 tokens" for the budget.
- **The trace.** The recorded run, turn by turn: the spans of a turn and how full the context window is. Find the first turn where a careful person would have stopped.
- **The code.** Change the code of the incident and run its tests in your browser, against a stand-in model: no key, no network. The code as it was fails a test; the fix passes them all.
- **Check.** What you know comes back the next day, then in 3, 7, 16, 35 and 90 days. The page checks the answer itself: tap the words, pick the turn, the layer, the rule, the missing line of the fix, the metric, the closest number. Nobody grades free text.
- **Techniques, terms, facts.** Twelve techniques with the words that point to them, the terms of an interview with an example, and the facts that change (names, versions) with the day we checked them. A fact that changes is never asked in the check.
- **Your progress** stays in your browser. Save a copy as text, or turn on sync: one code serves every section of learn.routinerun.com.

The page speaks English and Russian. Nothing here is tied to one vendor.

## Build it yourself

You need Python 3.11 or newer and nothing else.

```bash
git clone --recurse-submodules https://github.com/routinerun/agents
python3 -m agents.check
python3 -m agents.build
```

Then open `dist/index.html`. The code step loads Python into the page (Pyodide) the first time you run the tests.

## What is where

| Path | What is inside |
|---|---|
| `kb/problems/<id>.toml` | the facts of an incident: estimates, the turn to stop at, the layer, the rule, the line of the fix, the metric |
| `kb/traces/<id>.json` | the recorded run, shaped after OpenTelemetry GenAI spans |
| `kb/facts.toml` | facts from the outside world, each with its source and the day it was checked |
| `kb/*.toml` | techniques, terms, details, metrics, layers, the order of the incidents, the steps |
| `code/<id>/` | `start.py` as it was, `fix.py`, `test.py`; `code/harness.py` is the stand-in model |
| `lang/<language>/` | every word of the page; `problems/<id>.toml` = the incident and the explanations |
| `agents/check.py` | checks that the data holds together, and runs the code: the start fails, the fix passes, every wrong line of the code question fails |
| `agents/build.py` | glues the page into one file |
| `web/` | the page, its trace, its code runner and its questions |
| `core/` | [learn-core](https://github.com/routinerun/learn-core): what is known, the check, the copy, sync |

## Where it comes from

The incidents, the code and every explanation are our own. The ideas they rest on are public, and the facts page links each one to its source: the lethal trifecta (Simon Willison), the Agents Rule of Two (Meta), OWASP's lists for LLM applications and for agentic applications, the OpenTelemetry GenAI conventions. We are not affiliated with any of them.

## Licences

- Code: `agents/`, `web/`, `code/`: [MIT](LICENSE).
- Texts: the words in `lang/`, the READMEs: [CC BY 4.0](LICENSE-CONTENT).
- Data: the facts in `kb/`: [CC0](LICENSE-DATA).
