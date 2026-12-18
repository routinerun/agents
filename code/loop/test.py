def test_stuck():
    model = ScriptedModel(call("search_orders", order="A-1043"))
    tools = Tools(search_orders=lambda order: "[]")
    answer = run(model, tools, "Where is my order A-1043?")
    assert len(model.calls) <= 2, f"the model was asked {len(model.calls)} times"
    assert len(tools.used("search_orders")) == 1, f"search_orders ran {len(tools.used('search_orders'))} times"
    assert "Stopped" not in answer, f"the customer got: {answer}"


def test_pages():
    model = ScriptedModel(call("list_orders", cursor=0), call("list_orders", cursor=1), call("list_orders", cursor=2), say("You have 3 pages of orders."))
    tools = Tools(list_orders=lambda cursor: f"page {cursor}")
    answer = run(model, tools, "List my orders")
    assert len(tools.used("list_orders")) == 3, f"list_orders ran {len(tools.used('list_orders'))} times"
    assert answer == "You have 3 pages of orders.", f"the customer got: {answer}"


def test_plain():
    model = ScriptedModel(call("get_order", order="A-1001"), say("It ships tomorrow."))
    tools = Tools(get_order=lambda order: '{"status": "packed"}')
    answer = run(model, tools, "Where is A-1001?")
    assert answer == "It ships tomorrow.", f"the customer got: {answer}"
