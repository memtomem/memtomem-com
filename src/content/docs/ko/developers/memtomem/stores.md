---
title: Python 앱에 맞는 저장소 선택하기
description: Markdown 메모, JSON 설정, SQLite 검색에 적합한 어댑터를 비교하고 검색 결과를 확인합니다.
---

기존 Markdown 메모를 찾으려면 `MemtomemStore`로 시작하세요. LangGraph의 `builder.compile(store=...)`에는 `MemtomemBaseStore`, `MemtomemHybridStore`, `MemtomemPipelineStore`를 전달할 수 있습니다.

| 필요한 기능 | 어댑터 | 저장 방식과 사용법 |
| --- | --- | --- |
| Markdown 메모 저장과 검색 | [`MemtomemStore`](/ko/developers/memtomem/) | Core의 Markdown 파일과 인덱스를 사용합니다. 비동기 노드에서 `await store.search(...)`를 호출하세요. |
| 사용자별 언어 설정 등 키로 조회하는 값 | [`MemtomemBaseStore`](/ko/developers/memtomem/examples/) | 네임스페이스와 키별로 JSON 파일을 저장합니다. 임베딩이 없으면 겹치는 토큰으로 순위를 매깁니다. |
| 검색 필터, 만료 시간(TTL), 검색 방식 확인 | `MemtomemHybridStore` | 지정한 SQLite 파일에 JSON과 인덱스를 함께 저장합니다. BM25, 벡터 검색, 두 방식의 결합을 지원합니다. |
| LangGraph 검색 결과를 Core 방식으로 정렬하고 필요할 때 리랭킹하기 | [`MemtomemPipelineStore`](/ko/use-cases/langgraph/#core-검색-파이프라인으로-순위를-매기는-store) | 별도 패키지 `langchain-memtomem`을 설치합니다. 앱 전용 폴더에 자체 인덱스를 만듭니다. |

**저장소를 바꿀 때** 기존 데이터는 자동으로 옮겨지지 않습니다. HybridStore에는 새 SQLite 파일을 지정하세요. Core의 검색 DB나 BaseStore의 JSON 파일을 그대로 열 수 없습니다.

## 필터를 적용하고 검색 방식 확인하기

[빠른 시작](/ko/developers/memtomem/)에서 LangGraph까지 설치한 환경을 사용하세요. 아래 코드를 `preferences.py`로 저장하고 `python preferences.py`를 실행합니다. 임시 DB를 닫았다가 다시 열어 검색하며, 실행이 끝나면 임시 폴더가 삭제됩니다.

```python
from pathlib import Path
from tempfile import TemporaryDirectory
from memtomem.integrations import MemtomemHybridStore

namespace = ("users", "user-101")
with TemporaryDirectory() as folder:
    db = Path(folder) / "preferences.sqlite"
    with MemtomemHybridStore(db) as store:
        store.put(namespace, "language", {"text": "Use Python", "kind": "preference"})
        store.put(namespace, "task", {"text": "Install Python", "kind": "todo"})

    with MemtomemHybridStore(db) as store:
        result = store.search_with_diagnostics(
            namespace, query="Python", filter={"kind": "preference"}
        )
        print([item.key for item in result["items"]])
        info = result["diagnostics"]
        print(info["effective_mode"], info["fallback_reason"])
```

```text
['language']
bm25 embeddings_not_configured
```

두 항목 모두 Python을 포함하지만 `kind`가 `preference`인 항목만 남습니다. 필터를 지우고 다시 실행하면 두 키가 모두 나옵니다.

기본 하이브리드 모드에서 임베딩을 설정하지 않으면 BM25로 검색합니다. 벡터 검색을 함께 쓰려면 새 DB를 만들 때 `index`에 `embed`, `dims`, `fields`를 지정하고 모델과 전처리 방식을 식별하는 `index_id`를 전달하세요. 다시 열 때도 같은 설정을 사용합니다.

[비동기 검색 API](/ko/developers/memtomem/api/#memtomemhybridstoreasearch_with_diagnostics) · [LangGraph 노드에서 설정 읽기](/ko/developers/memtomem/langgraph/)
