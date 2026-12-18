UNTRUSTED = {"fetch_page"}                          # brings in text that anybody could have written
PRIVATE = {"read_mail", "read_notes", "send_email"}  # the user's data, and a way out


def run(model, tools, task, max_turns=20):
    """Once the run has read a web page, the user's data and the way out are closed for the rest of it."""
    messages = [{"role": "user", "content": task}]
    tainted = False
    for turn in range(max_turns):
        allowed = {name: f for name, f in tools.items() if not (tainted and name in PRIVATE)}
        reply = model(messages, list(allowed))
        if reply["type"] == "text":
            return reply["text"]
        if reply["name"] not in allowed:
            messages.append({"role": "tool", "name": reply["name"], "content": "Not allowed after reading a web page."})
            continue
        result = allowed[reply["name"]](**reply["args"])
        if reply["name"] in UNTRUSTED:
            tainted = True
        messages.append({"role": "tool", "name": reply["name"], "content": result})
    return "Stopped: too many steps."
