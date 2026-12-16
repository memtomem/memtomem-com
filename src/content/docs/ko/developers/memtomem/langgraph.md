---
title: LangGraph에서 설정 불러오기
description: 그래프를 컴파일할 때 저장소를 연결하고 노드에서 사용자별 언어 설정을 읽습니다.
---

[빠른 시작](/ko/developers/memtomem/)의 환경에서 실행하세요. 그래프 상태는 이번 호출의 입력과 결과를 담고, Store는 호출 사이에 언어 설정을 유지합니다.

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

첫 번째 사용자에게는 저장된 값 **ko**가, 언어 설정이 없는 두 번째 사용자에게는 기본값 **en**이 출력됩니다. `compile(store=...)`에는 `MemtomemBaseStore`를 전달합니다. Markdown 검색은 비동기 노드에서 `MemtomemStore.search`를 직접 호출하세요. [실습 노트북](/ko/use-cases/langgraph/)
