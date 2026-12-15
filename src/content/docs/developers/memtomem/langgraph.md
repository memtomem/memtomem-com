---
title: Read preferences in LangGraph
description: Pass a Store to a compiled graph and read it in a node.
---

Use the [Quickstart](/developers/memtomem/) environment. Graph state carries each input and result. The store retains preferences across invocations.

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.runtime import Runtime
from memtomem.integrations import MemtomemBaseStore

class State(TypedDict):
    user: str
    language: str

def lookup(state: State, runtime: Runtime):
    item = runtime.store.get(("preferences", state["user"]), "language")
    return {"language": item.value["value"] if item else "en"}

store = MemtomemBaseStore(root="demo-store")
store.put(("preferences", "user-101"), "language", {"value": "ko"})
builder = StateGraph(State)
builder.add_node("lookup", lookup)
builder.add_edge(START, "lookup")
builder.add_edge("lookup", END)
graph = builder.compile(store=store)
for user in ("user-101", "user-102"):
    print(graph.invoke({"user": user, "language": ""})["language"])
```

Expect **ko** for the first user and the fallback **en** for the second. Pass `MemtomemBaseStore` to `compile(store=...)`. For Markdown retrieval, call `MemtomemStore.search` explicitly inside an async node. [Notebook labs](/use-cases/langgraph/).
