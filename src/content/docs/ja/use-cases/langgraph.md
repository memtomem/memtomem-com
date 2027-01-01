---
title: LangGraph で次の実行時にも使えるメモリを保存する
description: 韓国語の 2 つのノートブックで、スレッドの状態、標準の永続 Store、出典付きの Core 検索の違いを、LLM なしで学びます。
---

**対象**: LangGraph のメモリを学ぶ Python 開発者。**ノートブックの言語**: 韓国語（コードの識別子は英語のまま）。

<a id="the-problem"></a>
## 課題

チェックポインターはスレッドごとにグラフの状態を記録します。一方、Store には別のスレッドでも使いたい情報をアプリケーションが選んで保存します。両方の機能が必要な場合は併用してください。

この実習では架空のデータを使います。既定の応答は固定のテンプレートで生成するため、実際の LLM の挙動は再現しません。

<a id="two-short-independent-notebooks"></a>
## 個別に試せる 2 つの入門ノートブック

| ノートブック | 作るもの | 確認できること |
|---|---|---|
| 05: メモリの基礎 | `compile(store=...)` に渡したストアに設定を保存する | 同じユーザーの新しいスレッドからは読み取れ、別の名前空間からは読み取れない。新しいストアオブジェクトでファイルを開き直せる |
| 06: 検索メモリ | 検索 → 下書き → 承認 → 保存 | 未承認の下書きは出力メモリを作成しない。承認した結果には Markdown の出典があり、開き直した後も検索できる |

- [韓国語ノートブック 05 を読む](https://github.com/memtomem/memtomem/blob/v0.8.1/examples/notebooks/05_langgraph_memory_basics.ipynb)
- [ノートブック 05 をダウンロード](https://raw.githubusercontent.com/memtomem/memtomem/v0.8.1/examples/notebooks/05_langgraph_memory_basics.ipynb)
- [韓国語ノートブック 06 を読む](https://github.com/memtomem/memtomem/blob/v0.8.1/examples/notebooks/06_langgraph_retrieval_memory.ipynb)
- [ノートブック 06 をダウンロード](https://raw.githubusercontent.com/memtomem/memtomem/v0.8.1/examples/notebooks/06_langgraph_retrieval_memory.ipynb)

ブラウザに JSON が表示される場合は、「リンク先を別名で保存」を使って raw ファイルをダウンロードしてください。各ノートブックには、入力、コード、アサーション、説明、復旧手順、演習が含まれています。非公開のリポジトリや、前のノートブックの実行は必要ありません。

<a id="start-without-a-model"></a>
## モデルなしで始める

隔離された環境で Python 3.12 以降を使います。

```bash
uv venv .venv
uv pip install --python .venv/bin/python "memtomem[langgraph]==0.8.1" jupyterlab ipykernel
uv run --python .venv/bin/python --no-project jupyter lab
```

Windows では、`.venv/bin/python` を `.venv/Scripts/python.exe` に置き換えます。その環境の Python カーネルを選び、すべてのセルを実行してください。初回のパッケージのインストールにはインターネット接続が必要ですが、必須のサンプルは API キー、埋め込みモデルのダウンロード、STM サーバーを使いません。

各ノートブックで `PASS` が 6 つ表示されることを確認します。ノートブック 06 では、デフォルトで `SKIP LLM` も表示されます。

<a id="do-not-confuse-the-two-adapters"></a>
## 2 つのアダプターを混同しない

SQLite の検索と TTL については、[4 つの Python アダプターとフィルター付き検索の例](/ja/developers/memtomem/stores/)を参照してください。

`MemtomemBaseStore` は LangGraph の標準 Store インターフェースを実装し、タプルの名前空間を、内容を確認できる JSON ファイルに保存します。埋め込みなしの検索では語の重なりを使い、Core の BM25/RRF パイプラインは使いません。TTL には対応していません。

:::caution[0.7.4 以降へのアップグレード]
memtomem 0.7.4 以降で `MemtomemBaseStore` を初めて開くと、ロックファイル（`<root>/.layout.lock`）を使ってレコードファイルを `<root>/records.v2/` に移動します。これにより、macOS と Windows でも、大文字と小文字だけが異なる名前を別々のファイルとして扱えます。先に、そのストアで古い memtomem を実行しているプロセスをすべて停止してください。その後、古いプロセスが旧レイアウトで書き込んだレコードは、キーが新しければ次に開いたときに移動されます。内容の異なる既存のレコードと競合した場合は、古いプロセスのコピーが `<root>/quarantine.v2/` に入り、手動で解決する必要があります。移動は自動的には取り消されません。元に戻すには、アップグレード前に取ったストアのルートのコピーを復元します。
:::

`MemtomemStore` は、Core の Markdown の書き込み、インデックス化、検索の操作、セッション、ワーキングメモリを公開する非同期アダプターです。`compile(store=...)` に渡すのではなく、ノードの中で明示的に使います。`file=` を指定しない場合、`add()` は書き込み先の名前空間の[日別ファイル](/ja/ltm/cli/#mm-add)に追記します。[`--entry-files`](/ja/ltm/cli/#mm-mem-init--rescan--rescan-files) で設定したリポジトリでは、`project_shared` への書き込みは新しいファイルを作成し、`file=` は使えません。書き込み先に別の名前空間のエントリがすでにある場合や、0.7.5 以降で日別ファイルの名前が別の名前空間を表す場合、`add()` は `{"error": "namespace_mix_refused", ...}` を返し、これを無視するオプションはありません。別のファイルに書き込むか、そのファイルの名前空間で書き込んでください。ノートブック 06 はキーワード検索だけを使います。2 つのサンプルは、互いに、あるいはコーディングクライアントと、自動的にデータベースを共有することはありません。

`MemtomemStore` の `config_overrides` は、環境の設定より後に適用されます。グラフに専用のデータベースを指定し、テストの書き込みがユーザーのデフォルトのストアに入らないようにするために使ってください。不明なセクションやキーを指定すると、デフォルトのストアに戻るのではなく、最初の呼び出しでエラーになります。

`InMemorySaver` は学習用のプロセス内チェックポインターで、永続的なチェックポイントの復旧には使えません。名前空間の選択は、認証や認可の仕組みではありません。

<a id="a-store-ranked-by-cores-search-pipeline"></a>
## Core の検索パイプラインで順位付けする Store

`compile(store=...)` に渡す Store で、Core の検索パイプライン（BM25 と密ベクトルの統合、任意のリランク）による順位付けが必要な場合は、別パッケージ [`langchain-memtomem`](https://pypi.org/project/langchain-memtomem/0.2.3/) の `MemtomemPipelineStore` を使います。Python 3.12+、`langgraph>=1.0,<2`、`memtomem>=0.7.9,<0.9` が必要です。上の環境に追加するには、次を実行します（Windows では `.venv/Scripts/python.exe` を使います）。

```bash
uv pip install --python .venv/bin/python langchain-memtomem
```

```python
from langchain_memtomem import MemtomemPipelineStore

store = await MemtomemPipelineStore.open("/var/app/memory")
graph = builder.compile(store=store)  # builder: StateGraph
```

- ストアは、指定したルートの下に独自のインデックスを作成します。個人の `~/.memtomem` の設定と `MEMTOMEM_*` 環境変数は、このストアの設定に影響しません。保持するのは利用者個人のメモリではなく、アプリケーションのメモリ（ユーザーやスレッド）だからです。ただし、プロジェクト階層のレジストリを一度読み取り、ONNX モデルのキャッシュなど、ルートの外にある memtomem の共有パスを使うことがあります。
- 埋め込みはデフォルトで無効です（BM25 のみで、モデルのダウンロードなし）。有効にするには、`memtomem[onnx]` を一緒にインストールし、`config={"embedding": {...}}` を渡します。
- `MemtomemPipelineStore.open(...)` に `retrieval={"mode": "hybrid" | "bm25" | "dense", "weights": [bm25, dense], "rrf_k": 60}` を渡すと、実行する検索方式を選べます（それ以外のキーでは `ValueError` が発生します）。`weights` が適用されるのは `"hybrid"` モードだけです。`"dense"` には埋め込み器が必要で、ない場合は開くときに拒否され、クエリの密ベクトル検索を実行できない場合は `DenseSearchUnavailable` が発生します。検索方式は `retrieval=` か `config["search"]`（`enable_bm25`、`enable_dense`、`rrf_weights`、`rrf_k`）のどちらか一方で設定してください。両方を指定すると拒否されます。`rerank` や `search`（`cache_ttl` など）といったパイプラインのほかのセクションは `config={...}` に指定します。
- `index=False` で保存したアイテムは一覧表示や絞り込みの対象になりますが、順位付けはされません。TTL には対応していません。
- 上の 2 つのノートブックは、このパッケージを使いません。

その他の動作は、[PyPI のリリースページ](https://pypi.org/project/langchain-memtomem/0.2.3/)で説明しています。

<a id="optional-replace-the-draft-node-with-an-llm"></a>
## 任意: 下書きのノードを LLM に置き換える

ノートブック 06 には、任意で実行する OpenAI Responses API のセルがあります。`RUN_LLM=True`、`OPENAI_API_KEY`、明示的な `OPENAI_MODEL` が必要です。送信するのは検索で得た合成テキストだけですが、API の料金が発生することがあります。応答は保存されず、下書きのまま残ります。設定が足りない場合、LLM の呼び出しはスキップされます。リクエストを試みて失敗した場合、ノートブックはエラーとして扱います。

モデルへのアクセス、課金、リモートトレース、本番環境でのチェックポイントからの復旧、MCP アダプター全般との互換性は、標準の確認範囲に含まれません。

**次のステップ**: [メモリの基本概念](/ja/ltm/overview/)、[検索の動作](/ja/ltm/hybrid-search/)、[コーディングエージェントの活用例](/ja/use-cases/vibe-coding/)

参考: [LangGraph のメモリ](https://docs.langchain.com/oss/python/langgraph/add-memory) · [OpenAI API のセットアップ](https://developers.openai.com/api/docs/quickstart)
