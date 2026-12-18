---
title: memtomem Python · クイックスタート
description: ノートを保存し、ストアを開き直してから検索します。
---

**memtomem 0.7.18 · Python 3.12+** · [PyPI](https://pypi.org/project/memtomem/0.7.18/) · [ストアを選ぶ](/ja/developers/memtomem/stores/) · [Python API](/ja/developers/memtomem/api/)

<a id="install"></a>
## インストール

空のディレクトリと新しい仮想環境を使います。ここでは、後のレッスンで使う LangGraph もインストールします。最初のサンプルだけなら `memtomem==0.7.18` で十分です。

```bash
python -m pip install "memtomem[langgraph]==0.7.18" "langgraph==1.3.3"
```

<a id="write-and-reopen-a-note"></a>
## ノートを保存し、ストアを開き直して検索する

`notes.py` として保存し、ユーザー設定のない環境で `python notes.py` を実行します。このサンプルは、一時フォルダに Markdown とローカルの検索インデックスを作成し、埋め込みなしのキーワード検索を使います。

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

**True** は、ストアを開き直した後に保存済みのノートが見つかったことを示します。一時フォルダは終了時に削除されます。データを残すには専用のディレクトリを使い、両方のパスを再利用してください。書き込む前に、既存の設定がないか確認します。[ユーザー設定のサンプル](/ja/developers/memtomem/examples/)では、別の JSON ストアを使います。
