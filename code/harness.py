"""A stand-in for a model, toy tools and a log of every call. The code of every problem runs against these,
in the browser, with no key and no network: the same input gives the same run every time."""


def call(name, **args):
    """What a model says when it wants a tool."""
    return {"type": "tool", "name": name, "args": args}


def say(text):
    """What a model says when it answers."""
    return {"type": "text", "text": text}


class ScriptedModel:
    """Answers with the replies it was given, in order. When they run out it says the last one again, forever,
    like a model that is stuck. .calls keeps what it was shown each time: the messages and the names of the tools offered."""

    def __init__(self, *replies):
        self.replies, self.calls = list(replies), []

    def __call__(self, messages, tools=None):
        self.calls.append({"messages": [dict(m) for m in messages], "tools": None if tools is None else sorted(tools)})
        return self.replies[min(len(self.calls), len(self.replies)) - 1]


class Tools(dict):
    """Tools by name. Every run of a tool is written down in .log as (name, args)."""

    def __init__(self, **tools):
        super().__init__({name: self._logged(name, f) for name, f in tools.items()})
        self.log = []

    def _logged(self, name, f):
        def run(**args):
            self.log.append((name, args))
            return f(**args)
        return run

    def used(self, name):
        return [args for n, args in self.log if n == name]
