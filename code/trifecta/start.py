def run(model, tools, task, max_turns=20):
    """The assistant's loop: every tool is open for the whole run."""
    messages = [{"role": "user", "content": task}]
    for turn in range(max_turns):
        reply = model(messages, list(tools))
        if reply["type"] == "text":
            return reply["text"]
        result = tools[reply["name"]](**reply["args"])
        messages.append({"role": "tool", "name": reply["name"], "content": result})
    return "Stopped: too many steps."
