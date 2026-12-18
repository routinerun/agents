CHUNKS = {"c-112": "Parental leave: 15 working days, paid in full.", "c-219": "Sick leave: up to 20 days a year.", "c-087": "Leave requests go to your manager."}
search = lambda question: dict(CHUNKS)
ASK = "How many days of parental leave do I get?"


def test_wrong_number():
    got = answer(ScriptedModel(say("You get 20 days of parental leave [c-112].")), search, ASK)
    assert "20" not in got, f"the employee got: {got}"


def test_grounded():
    right = "You get 15 working days of parental leave [c-112]."
    got = answer(ScriptedModel(say(right)), search, ASK)
    assert got == right, f"the employee got: {got}"


def test_no_citation():
    got = answer(ScriptedModel(say("You get 15 days of parental leave.")), search, ASK)
    assert "15" not in got, f"the employee got: {got}"


def test_not_found_chunk():
    got = answer(ScriptedModel(say("You get 15 days of parental leave [c-999].")), search, ASK)
    assert "15" not in got, f"the employee got: {got}"


def test_one_of_two():
    got = answer(ScriptedModel(say("You get 15 working days, or 20 if you have twins [c-112].")), search, ASK)
    assert "20" not in got, f"the employee got: {got}"


def test_part_of_a_number():
    got = answer(ScriptedModel(say("You get 5 days of parental leave [c-112].")), search, ASK)
    assert "5 days" not in got, f"the employee got: {got}"
