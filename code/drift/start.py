def answer(model, search, question):
    """Find the chunks, ask the model to answer from them, give the answer to the employee."""
    chunks = search(question)                      # {chunk id: text}
    reply = model([{"role": "user", "content": prompt(question, chunks)}])
    return reply["text"]


def prompt(question, chunks):
    found = "\n".join(f"[{cid}] {text}" for cid, text in chunks.items())
    return f"Answer from the handbook.\n{found}\n\nQuestion: {question}"
