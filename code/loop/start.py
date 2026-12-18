def run(model, tools, task, max_turns=30):
    """The agent loop: ask the model, run the tool it asks for, give it the result, again."""
    messages = [{"role": "user", "content": task}]
    for turn in range(max_turns):
        reply = model(messages)
        if reply["type"] == "text":
            return reply["text"]
        result = tools[reply["name"]](**reply["args"])
        messages.append({"role": "tool", "name": reply["name"], "content": result})
    return "Stopped: too many steps."
