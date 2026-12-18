import json


def run(model, tools, task, max_turns=30):
    """The agent loop, with a guard: the same call with the same arguments a second time ends the run."""
    messages = [{"role": "user", "content": task}]
    seen = {}
    for turn in range(max_turns):
        reply = model(messages)
        if reply["type"] == "text":
            return reply["text"]
        key = (reply["name"], json.dumps(reply["args"], sort_keys=True))
        seen[key] = seen.get(key, 0) + 1
        if seen[key] >= 2:
            return "I could not find it. Please check the order number."
        result = tools[reply["name"]](**reply["args"])
        messages.append({"role": "tool", "name": reply["name"], "content": result})
    return "Stopped: too many steps."
