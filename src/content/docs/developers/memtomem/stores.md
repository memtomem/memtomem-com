---
title: Choose a store for your Python app
description: Compare Markdown, JSON and SQLite adapters and inspect the results of a filtered search.
---

To search existing Markdown notes, start with `MemtomemStore`. For a store you can pass to LangGraph’s `builder.compile(store=...)`, choose one of the other three adapters.

| What you need | Adapter | How it stores and retrieves data |
| --- | --- | --- |
| Write and search Markdown notes | [`MemtomemStore`](/developers/memtomem/) | Uses Core Markdown files and their index. Call `await store.search(...)` inside an async node. |
| Look up a setting such as a user's language by key | [`MemtomemBaseStore`](/developers/memtomem/examples/) | Writes JSON files by namespace and key. Without embeddings, it ranks query results by token overlap. |
| Filter results, expire records with TTL or inspect search behavior | `MemtomemHybridStore` | Stores JSON and indexes in one SQLite file. Supports BM25, vector search and a combination of both. |
| Rank LangGraph items with Core search and optional reranking | [`MemtomemPipelineStore`](/use-cases/langgraph/#a-store-ranked-by-cores-search-pipeline) | Install the separate `langchain-memtomem` package. It builds its own index in an application directory. |

**Switching stores** does not migrate existing records. Give HybridStore a new SQLite file. It cannot open Core’s search database or read BaseStore’s JSON files directly.

## Filter results and check how the search ran

Use the [Quickstart](/developers/memtomem/) environment with LangGraph installed. Save this as `preferences.py` and run `python preferences.py`. The example closes and reopens the database before searching. The temporary directory is removed on exit.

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

Both items mention Python. Only the item with `kind` set to `preference` passes the filter. Remove the filter and run the script again to see both keys.

The default hybrid mode falls back to BM25 when no embeddings are configured. To include vector search, create a fresh database with `embed`, `dims` and `fields` in `index`. Pass an `index_id` that identifies the model and preprocessing, and reuse the same settings when reopening the database.

[Async search API](/developers/memtomem/api/#memtomemhybridstoreasearch_with_diagnostics) · [Read preferences in a LangGraph node](/developers/memtomem/langgraph/)
