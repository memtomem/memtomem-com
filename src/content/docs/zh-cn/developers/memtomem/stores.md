---
title: 为 Python 应用选择存储
description: 比较 Markdown、JSON 和 SQLite 适配器，并查看带过滤条件的搜索结果。
---

要搜索已有的 Markdown 笔记，请从 `MemtomemStore` 开始。需要能传给 LangGraph `builder.compile(store=...)` 的存储时，请从另外三个适配器中选择。

| 你的需求 | 适配器 | 存储与检索方式 |
| --- | --- | --- |
| 写入并搜索 Markdown 笔记 | [`MemtomemStore`](/zh-cn/developers/memtomem/) | 使用 Core 的 Markdown 文件及其索引。请在异步节点中调用 `await store.search(...)`。 |
| 按键读取用户语言等设置 | [`MemtomemBaseStore`](/zh-cn/developers/memtomem/examples/) | 按命名空间和键写入 JSON 文件。未配置嵌入时，按重合的词元为查询结果排序。 |
| 过滤结果、用 TTL 让记录过期，或查看搜索的执行方式 | `MemtomemHybridStore` | 把 JSON 和索引存放在同一个 SQLite 文件中，支持 BM25、向量搜索以及两者的组合。 |
| 用 Core 搜索和可选的重排序为 LangGraph 条目排序 | [`MemtomemPipelineStore`](/zh-cn/use-cases/langgraph/#a-store-ranked-by-cores-search-pipeline) | 需安装独立的 `langchain-memtomem` 包，它会在应用目录中建立自己的索引。 |

**更换存储**不会迁移已有记录。请为 HybridStore 指定新的 SQLite 文件，它无法直接打开 Core 的搜索数据库，也无法直接读取 BaseStore 的 JSON 文件。

<a id="filter-results-and-check-how-the-search-ran"></a>
## 过滤结果并查看搜索的执行方式

请使用已安装 LangGraph 的[快速上手](/zh-cn/developers/memtomem/)环境。保存为 `preferences.py` 并运行 `python preferences.py`。示例会先关闭数据库，重新打开后再搜索。临时目录会在程序退出时删除。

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

两个条目都提到了 Python，但只有 `kind` 为 `preference` 的条目通过了过滤。去掉过滤条件再运行一次，就能看到两个键。

默认的混合模式在未配置嵌入时会回退到 BM25。要加入向量搜索，请新建数据库，并在 `index` 中指定 `embed`、`dims` 和 `fields`。同时传入能标识模型和预处理方式的 `index_id`，重新打开数据库时沿用相同设置。

[异步搜索 API](/zh-cn/developers/memtomem/api/#memtomemhybridstoreasearch_with_diagnostics) · [在 LangGraph 节点中读取偏好](/zh-cn/developers/memtomem/langgraph/)
