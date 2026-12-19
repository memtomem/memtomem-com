---
title: memtomem Python · 快速上手
description: 保存笔记，重新打开存储，检查能否搜到刚才的内容。
---

**memtomem 0.7.18 · Python 3.12+** · [PyPI](https://pypi.org/project/memtomem/0.7.18/) · [选择存储](/zh-cn/developers/memtomem/stores/) · [Python API](/zh-cn/developers/memtomem/api/)

<a id="install"></a>
## 安装

请使用空目录和全新的虚拟环境。下面的命令会一并安装后续课程要用的 LangGraph；只运行第一个示例的话，安装 `memtomem==0.7.18` 即可。

```bash
python -m pip install "memtomem[langgraph]==0.7.18" "langgraph==1.3.3"
```

<a id="write-and-reopen-a-note"></a>
## 保存笔记，重新打开存储并搜索

保存为 `notes.py`，在没有用户配置的环境中运行 `python notes.py`。示例会在临时文件夹中创建 Markdown 和本地搜索索引，不使用嵌入，只做关键词搜索。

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

输出 **True** 表示第二次打开的存储找到了先前保存的笔记。临时文件夹会在程序退出时删除。如需持久保存，请使用专用目录，并在每次打开时沿用这两个路径。写入之前，请先检查是否已有配置。[偏好示例](/zh-cn/developers/memtomem/examples/)使用的是另一个 JSON 存储。
