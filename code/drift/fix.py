import re

REFUSE = "I could not find this in the handbook. Please ask HR."


def answer(model, search, question):
    """Find the chunks, ask for an answer that cites them, and pass it on only when the citations hold."""
    chunks = search(question)                      # {chunk id: text}
    reply = model([{"role": "user", "content": prompt(question, chunks)}])
    return reply["text"] if grounded(reply["text"], chunks) else REFUSE


def prompt(question, chunks):
    found = "\n".join(f"[{cid}] {text}" for cid, text in chunks.items())
    return ("Answer only from the chunks below. After every sentence cite its chunk as [c-…]. "
            f"If the chunks do not say it, answer NOT FOUND.\n{found}\n\nQuestion: {question}")


def grounded(text, chunks):
    """Every cited chunk was found, and every number in the answer stands in a cited chunk."""
    cited = re.findall(r"\[(c-\d+)\]", text)
    if not cited or any(c not in chunks for c in cited):
        return False
    numbers = re.findall(r"\d+", re.sub(r"\[c-\d+\]", "", text))
    source = " ".join(chunks[c] for c in cited)
    return all(n in re.findall(r"\d+", source) for n in numbers)
