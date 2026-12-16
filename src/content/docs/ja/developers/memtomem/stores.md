---
title: Python アプリ用のストアを選ぶ
description: Markdown、JSON、SQLite の各アダプターを比較し、フィルター付き検索の結果を確認します。
---

既存の Markdown ノートを検索するには、`MemtomemStore` から始めます。LangGraph の `builder.compile(store=...)` に渡せるストアが必要な場合は、残り 3 つのアダプターから選びます。

| 必要なこと | アダプター | データの保存と取得の方法 |
| --- | --- | --- |
| Markdown ノートを書き込んで検索する | [`MemtomemStore`](/ja/developers/memtomem/) | Core の Markdown ファイルとそのインデックスを使います。非同期ノードの中で `await store.search(...)` を呼び出します。 |
| ユーザーの言語などの設定をキーで参照する | [`MemtomemBaseStore`](/ja/developers/memtomem/examples/) | 名前空間とキーごとに JSON ファイルを書き込みます。埋め込みがない場合は、トークンの重なりで検索結果を順位付けします。 |
| 結果を絞り込む、TTL でレコードを失効させる、検索の動作を調べる | `MemtomemHybridStore` | JSON とインデックスを 1 つの SQLite ファイルに保存します。BM25、ベクトル検索、その組み合わせに対応します。 |
| LangGraph のアイテムを Core の検索と任意のリランクで順位付けする | [`MemtomemPipelineStore`](/ja/use-cases/langgraph/#a-store-ranked-by-cores-search-pipeline) | 別パッケージの `langchain-memtomem` をインストールします。アプリケーション用のディレクトリに独自のインデックスを作成します。 |

**ストアを切り替えても**、既存のレコードは移行されません。HybridStore には新しい SQLite ファイルを指定してください。Core の検索データベースを開いたり、BaseStore の JSON ファイルを直接読み取ったりすることはできません。

<a id="filter-results-and-check-how-the-search-ran"></a>
## 結果を絞り込み、検索の動作を確認する

LangGraph をインストールした[クイックスタート](/ja/developers/memtomem/)の環境を使います。次のコードを `preferences.py` として保存し、`python preferences.py` を実行します。このサンプルは、検索の前にデータベースをいったん閉じて開き直します。一時ディレクトリは終了時に削除されます。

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

どちらのアイテムにも Python という語が含まれていますが、フィルターを通過するのは `kind` が `preference` のアイテムだけです。フィルターを外してもう一度実行すると、両方のキーが表示されます。

埋め込みが設定されていない場合、デフォルトのハイブリッドモードは BM25 に切り替わります。ベクトル検索も使うには、`index` に `embed`、`dims`、`fields` を指定して新しいデータベースを作成します。モデルと前処理を識別する `index_id` を渡し、データベースを開き直すときも同じ設定を使ってください。

[非同期検索 API](/ja/developers/memtomem/api/#memtomemhybridstoreasearch_with_diagnostics) · [LangGraph のノードで設定を読み込む](/ja/developers/memtomem/langgraph/)
