---
title: memtomem Python · Quickstart
description: Save a note and retrieve it after reopening the store.
---

**memtomem 0.7.18 · Python 3.12+** · [PyPI](https://pypi.org/project/memtomem/0.7.18/) · [Choose a store](/developers/memtomem/stores/) · [Python API](/developers/memtomem/api/)

## Install

Use an empty directory and a fresh virtual environment. This installs LangGraph for the later lessons. The first example alone needs only `memtomem==0.7.18`.

```bash
python -m pip install "memtomem[langgraph]==0.7.18" "langgraph==1.3.3"
```

## Write and reopen a note

Save as `notes.py` and run `python notes.py` in a clean environment without existing user configuration. The example creates Markdown and a local search index in a temporary folder and uses keyword search without embeddings.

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

**True** means the second store found the saved note. The temporary folder is removed on exit. For persistence, use a dedicated directory and reuse both paths. Check any existing configuration before writing. The [preferences example](/developers/memtomem/examples/) uses a separate JSON store.
