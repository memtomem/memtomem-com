---
title: 在 LangGraph 中读取偏好
description: 把 Store 传给编译后的图，并在节点中读取。
---

沿用[快速上手](/zh-cn/developers/memtomem/)中的环境。图状态记录每次调用的输入和结果。保存在存储中的偏好设置可以在后续调用中继续使用。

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

第一位用户的结果应为 **ko**，第二位用户的结果应为默认值 **en**。请把 `MemtomemBaseStore` 传给 `compile(store=...)`。需要检索 Markdown 时，请在异步节点中显式调用 `MemtomemStore.search`。[Notebook 实验](/zh-cn/use-cases/langgraph/)。
