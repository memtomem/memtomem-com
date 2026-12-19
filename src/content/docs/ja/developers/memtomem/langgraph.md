---
title: LangGraph で設定を読み込む
description: コンパイル済みのグラフに Store を渡し、ノードの中で読み取ります。
---

[クイックスタート](/ja/developers/memtomem/)で用意した環境を使います。グラフの状態には、呼び出しごとの入力と結果が入ります。ストアに保存した設定は、次の呼び出しでも使えます。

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

1 人目のユーザーには **ko**、2 人目にはフォールバックの **en** が表示されます。`MemtomemBaseStore` を `compile(store=...)` に渡してください。Markdown を検索する場合は、非同期ノードの中で `MemtomemStore.search` を明示的に呼び出します。[ノートブックで試す](/ja/use-cases/langgraph/)
