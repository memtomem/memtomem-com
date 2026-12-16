---
title: memtomem Python · 빠른 시작
description: 임시 폴더에 기록한 메모를 다시 열어 검색합니다.
---

**memtomem 0.7.18 · Python 3.12+** · [PyPI](https://pypi.org/project/memtomem/0.7.18/) · [저장소 선택](/ko/developers/memtomem/stores/) · [Python API](/ko/developers/memtomem/api/)

## 설치하기

빈 폴더와 새 Python 가상 환경에서 실행하세요. 뒤의 그래프 예제를 위해 LangGraph도 설치합니다. 첫 예제만 실행한다면 기본 패키지 `memtomem==0.7.18`로 충분합니다.

```bash
python -m pip install "memtomem[langgraph]==0.7.18" "langgraph==1.3.3"
```

## 메모를 저장하고 다시 찾기

기존 사용자 설정이 없는 실습 환경을 준비하세요. 아래 코드를 `notes.py`로 저장하고 `python notes.py`를 실행하세요. 예제는 임시 폴더에 Markdown 파일과 검색 인덱스를 만들고 임베딩 없이 키워드로 검색합니다.

```python
import asyncio
from pathlib import Path
from tempfile import TemporaryDirectory
from memtomem.integrations import MemtomemStore

async def example(root):
    notes = root / "notes"
    notes.mkdir()
    config = {
        "storage": {"sqlite_path": root / "index.db"},
        "indexing": {"memory_dirs": [notes]},
        "embedding": {"provider": "none"},
    }
    async with MemtomemStore(config) as store:
        await store.add("Orchid tests run before release.", title="Checklist")
    async with MemtomemStore(config) as store:
        hits = await store.search("Orchid", top_k=1)
        print("Orchid" in hits[0]["content"])

with TemporaryDirectory() as directory:
    asyncio.run(example(Path(directory)))
```

**True**가 출력되면 새로 연 저장소에서 원문을 검색한 것입니다. 예제가 끝나면 임시 폴더가 삭제됩니다. 앱에서 유지하려면 전용 폴더를 만들고 두 경로를 재사용하세요. 기존 설정이 있다면 저장 위치를 먼저 확인하세요. [사용자별 설정 예제](/ko/developers/memtomem/examples/)는 별도의 JSON 저장소를 사용합니다.
