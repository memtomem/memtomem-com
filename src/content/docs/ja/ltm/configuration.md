---
title: LTM の環境変数
description: memtomem（LTM）のすべての環境変数とデフォルト値、MEMTOMEM_ 接頭辞、二重アンダースコアによる入れ子、優先順位をまとめています。
---

memtomem（LTM）は、[pydantic-settings](https://docs.pydantic.dev/latest/concepts/pydantic_settings/) を `env_prefix` + `env_nested_delimiter="__"` の設定で使います。**入れ子の設定には二重アンダースコアを使います**。`MEMTOMEM_EMBEDDING_PROVIDER` ではなく `MEMTOMEM_EMBEDDING__PROVIDER` です。

優先順位（高い順）: CLI のフラグ → 環境変数 → 設定ファイル → 組み込みのデフォルト値。

このページには `memtomem` 0.8.1 のすべての設定項目を掲載しています。STM の設定（接頭辞 `MEMTOMEM_STM_`）は [STM の環境変数](/ja/stm/configuration/)を参照してください。

<a id="ltm-memtomem--prefix-memtomem_"></a>
## LTM (memtomem) — 接頭辞 `MEMTOMEM_`

<a id="storage"></a>
### ストレージ

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STORAGE__BACKEND` | ストレージのバックエンド | `"sqlite"` |
| `MEMTOMEM_STORAGE__SQLITE_PATH` | SQLite データベースファイルのパス。0.7.18 以降、`file:` URI は拒否される | `"~/.memtomem/memtomem.db"` |
| `MEMTOMEM_STORAGE__COLLECTION_NAME` | 論理コレクション名 | `"memories"` |

<a id="embedding"></a>
### 埋め込み

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_EMBEDDING__PROVIDER` | `none` / `onnx` / `ollama` / `openai` | `"none"` |
| `MEMTOMEM_EMBEDDING__MODEL` | 選んだプロバイダーのモデル名 | `""` |
| `MEMTOMEM_EMBEDDING__DIMENSION` | ベクトルの次元数（モデルと一致する必要がある） | `0` |
| `MEMTOMEM_EMBEDDING__ONNX_VARIANT` | ローカル ONNX の精度: `fp32`、`int8-arm64`、`int8-avx2`、`int8-avx512`、`int8-avx512-vnni`。変更するには、再起動と明示的なインデックスの移行が必要 | `"fp32"` |
| `MEMTOMEM_EMBEDDING__ONNX_ARTIFACT_PATH` | チェックサム付きの `manifest.json` を含む、ローカルでエクスポートした量子化アーティファクトのディレクトリ。`fp32` 以外では必須で、自動的な代替はない | `""` |
| `MEMTOMEM_EMBEDDING__BASE_URL` | Ollama / OpenAI 互換のエンドポイント | `""` |
| `MEMTOMEM_EMBEDDING__API_KEY` | 有料プロバイダーの API キー | `""` |
| `MEMTOMEM_EMBEDDING__BATCH_SIZE` | 埋め込みバッチごとのテキスト数 | `64` |
| `MEMTOMEM_EMBEDDING__ONNX_BATCH_SIZE` | FastEmbed/ONNX でローカル推論する際に、バッチごとに処理するテキスト数。実行中に変更可能 | `8` |
| `MEMTOMEM_EMBEDDING__MAX_SEQUENCE_TOKENS` | ローカル ONNX の入力ごとの実トークン数の上限。`0` でモデルの上限に戻る（下で説明する E5 プロファイルを除く）。変更したら再起動し、既存の内容を強制的に再インデックス化して、すべてのベクトルに同じ方針を適用する | `1024` |
| `MEMTOMEM_EMBEDDING__ONNX_CPU_MEM_ARENA` | ONNX の CPU メモリの割り当てを再利用する。再起動が必要。メモリ割り当てだけの設定なので、再インデックス化は不要 | `false` |
| `MEMTOMEM_EMBEDDING__MAX_CONCURRENT_BATCHES` | 並列の埋め込みバッチの最大数 | `4` |
| `MEMTOMEM_EMBEDDING__THREADS` | ONNX Runtime のスレッド数の上限（`0` = ORT のデフォルト） | `4` |
| `MEMTOMEM_EMBEDDING__PROGRESS_THRESHOLD` | ファイルのチャンク数がこのしきい値を超えた場合にだけ、チャンクごとの進捗を表示する。`0` では常に表示する | `32` |

**ONNX E5 プロファイルでの実際のデフォルト値。** `PROVIDER=onnx` で `MODEL` を指定しない場合、Core は `multilingual-e5-small` を選びます。`DIMENSION=384`、`MAX_SEQUENCE_TOKENS=512`、`THREADS=2`、`ONNX_BATCH_SIZE=4` は、指定しなかったものだけが自動的に補われます。上のデフォルト列は*宣言上の*値で、このプロファイル以外に適用されます。このプロファイルでは、`DIMENSION` が `384` 以外の場合や `MAX_SEQUENCE_TOKENS` が `512` 以外の場合、調整せずに起動時に拒否します。宣言上の `0` や `1024` を明示した場合も同じです。

<a id="indexing"></a>
### インデックス化

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_INDEXING__MEMORY_DIRS` | 常時動作する `memtomem-server` のファイル監視が、変更に応じて再インデックス化するディレクトリ（JSON リスト）。監視の開始時にすでにあるファイルは、デフォルトではインデックス化されない。`mm index <dir>` で一度取り込むか、`MEMTOMEM_INDEXING__STARTUP_BACKFILL` を有効にする。後から現れた、または再作成されたルートは検出され、スキャンされる（0.7.16）。インストールスクリプトまたは `mm setup` がストアの作成時に設定する。`mm init` では、AI エージェントのメモリの登録を選んだ場合に設定される | `["~/.memtomem/memories"]` |
| `MEMTOMEM_INDEXING__PROJECT_MEMORY_DIRS` | `.memtomem/memories` または `.memtomem/memories.local` にあるプロジェクト階層のメモリのルート | `[]` |
| `MEMTOMEM_INDEXING__READ_ONLY_MEMORY_DIRS` | memtomem がインデックス化と検索にのみ使う読み取り専用のルート。書き込み可能なルートと重複できない。0.7.18 以降は `.lock` ファイルを作成しないため、読み取り専用のマウントでも使える | `[]` |
| `MEMTOMEM_INDEXING__RETAIN_MISSING_DIRS` | ほかのツールが自動的にファイルを削除し、インデックス化したチャンクだけが残るディレクトリ（Claude Code の計画、Codex のメモリ）。インデックスのルートにも含まれ、ファイルがなくなったソースは、保留にならず検索可能なままになり、削除の候補にもならない。これ自体はインデックスのルートではなく、別の理由（`redaction_blocked`、`scan_unavailable`）で保留中のソースは保留のまま（JSON リスト、APPEND 統合） | `[]` |
| `MEMTOMEM_INDEXING__SUPPORTED_EXTENSIONS` | インデックス化し、Web UI のアップロードで受け付けるファイルの拡張子（JSON リスト。大文字と小文字は区別しない）。`.lock`、`.tmp`、`.bak` は使えない。0.7.18 でコードの拡張子 17 種類がデフォルトに追加された | `[".c",".cjs",".cpp",".cs",".cts",".go",".h",".hpp",".java",".js",".json",".jsx",".kt",".md",".mjs",".mts",".py",".pyi",".rb",".rs",".sh",".swift",".toml",".ts",".tsx",".yaml",".yml"]` |
| `MEMTOMEM_INDEXING__MAX_CHUNK_TOKENS` | チャンクごとの最大トークン数 | `512` |
| `MEMTOMEM_INDEXING__MIN_CHUNK_TOKENS` | 短いチャンクを統合するしきい値 | `128` |
| `MEMTOMEM_INDEXING__AUTO_DISCOVER` | 非推奨の 1 回限りの移行用フラグ。既存の設定では、検出したプロバイダーのディレクトリ（`read_only_memory_dirs` で保護されたものを除く）を明示的な `memory_dirs` に変換して保存し、このフィールドを `false` に変更する。新規インストールでは移行を行わない。新しく設定する場合は `mm init --include-provider ...` を使う | `true` |
| `MEMTOMEM_INDEXING__EXCLUDE_PATTERNS` | 組み込みの認証情報の除外リスト（`oauth_creds.json`、`credentials*`、`id_rsa*`、`*.pem`、`*.key`、`.ssh/**` など）に追加する、`.gitignore` 構文のパターン（JSON リスト）。ユーザーの `!negation` で組み込みの秘密情報のパターンを打ち消すことはできない | `[]` |
| `MEMTOMEM_INDEXING__INDEX_MASKING_MANIFEST_PATH` | 所有者が確認したマスキングのマニフェスト。正確なソースのパス、内容の SHA-256 値、ブロック全体の行範囲を指定する。ソースが変更された場合やマニフェストが無効な場合は、通常のプライバシーガードに戻る。マスクしたチャンクは読み取り専用。自動マスキングを有効にするものではない | `""` |
| `MEMTOMEM_INDEXING__TARGET_CHUNK_TOKENS` | 短い兄弟セクションを意味のまとまりで順に結合するときの目標サイズ。`0` で結合を無効にする | `384` |
| `MEMTOMEM_INDEXING__CHUNK_OVERLAP_TOKENS` | 隣り合うチャンクのトークンの重複 | `0` |
| `MEMTOMEM_INDEXING__CHUNK_MODEL_TOKENS` | 検索用に組み立てた入力のトークン数の上限（特殊トークンを含む） | `8192` |
| `MEMTOMEM_INDEXING__CHUNK_CONTEXT_TOKENS` | 本文の先頭に付ける見出しと説明に別途割り当てるトークン数の上限 | `512` |
| `MEMTOMEM_INDEXING__HARD_MAX_CHUNK_TOKENS` | 本文のトークン数に適用する厳密な上限。`0` で厳密な上限モードを無効にする。モデルに対応したトークナイザーがローカルに必要 | `0` |
| `MEMTOMEM_INDEXING__CHUNK_TOKENIZER_PATH` | ローカルに保存した埋め込みモデルの `tokenizer.json` のパス。厳密な上限モードでモデルをダウンロードせずに済む | `""` |
| `MEMTOMEM_INDEXING__CHUNK_INPUT_PREFIX` | モデルに役割を伝える接頭辞（E5 では `passage: `）。接頭辞も入力トークン数に含める。変更後は再起動が必要 | `""` |
| `MEMTOMEM_INDEXING__ENRICH_CHUNK_CONTEXT` | キャッシュした LLM の説明をチャンクのコンテキストに追加する。厳密な上限モードが必要 | `false` |
| `MEMTOMEM_INDEXING__STRUCTURED_CHUNK_MODE` | JSON/YAML/TOML のチャンク分割モード: `original` または `recursive` | `"original"` |
| `MEMTOMEM_INDEXING__PARAGRAPH_SPLIT_THRESHOLD` | このトークン数を超える長い文章を段落に分割する | `800` |
| `MEMTOMEM_INDEXING__STARTUP_BACKFILL` | ファイル監視の開始時（MCP サーバーまたは Web UI）に、その時点で存在するインデックスのルートを一度スキャンし、停止中に追加されたファイルを取り込む | `false` |
| `MEMTOMEM_INDEXING__WATCHER_BACKEND` | 監視のバックエンド: `auto` は、macOS ではポーリング、それ以外ではネイティブイベントを使う。`native` または `polling` で明示的に指定できる | `"auto"` |
| `MEMTOMEM_INDEXING__WATCHER_POLL_INTERVAL_MS` | ポーリングで監視対象のディレクトリを再スキャンする間隔。100～60000 ミリ秒。ネイティブのバックエンドでは使われない。間隔を短くすると変更を早く検出できるが、監視するサーバーのプロセスごとに、待機中の CPU 使用量が増える。2 回のスキャンの間に元に戻された変更は検出されない。変更するにはサーバーの再起動が必要 | `10000` |
| `MEMTOMEM_INDEXING__WATCHER_DEBOUNCE_MS` | 自動的に再インデックス化するまでの待機時間。1～30000 ミリ秒 | `5000` |
| `MEMTOMEM_INDEXING__WATCHER_MAX_WAIT_MS` | 編集が続いている間でも、イベントをまとめる時間の上限。1～30000 ミリ秒 | `30000` |
| `MEMTOMEM_INDEXING__AUTO_SUMMARIZE` | LLM が設定されている場合、ソースごとの AI 要約を生成する | `false` |
| `MEMTOMEM_INDEXING__SUMMARY_LANGUAGE` | ソースの AI 要約の出力言語 | `"en"` |
| `MEMTOMEM_INDEXING__SUMMARY_MAX_INPUT_CHARS` | 要約用の LLM に送るソースの最大文字数 | `3000` |
| `MEMTOMEM_INDEXING__SUMMARY_MAX_TOKENS` | 要約の出力トークンの上限 | `256` |

<a id="namespace-policy-rules"></a>
### 名前空間のポリシールール

パスの glob を名前空間に対応付け、インデックス化のときにファイルへ自動的にタグ付けします。`mem_index` を呼び出すたびに `namespace=` を渡す必要はありません。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_NAMESPACE__RULES` | `{path_glob, namespace}` オブジェクトの JSON リスト。`pathspec.GitIgnoreSpec` のパターンで、大文字と小文字を区別しない。`{parent}` と `{ancestor:N}` のプレースホルダーは、一致したファイルのパスから展開される。ファイルのインデックス化での優先順位は、明示的な `namespace=` パラメーター → 保存済みの行に共通する名前空間 → 日別ファイルの名前が示す名前空間（0.7.5 以降）→ セッションの関連付け → ルール（最初に一致したもの）→ `enable_auto_ns` → `default_namespace`。0.7.2 以降、展開した名前空間が `,` または `*` を含む場合、`!system` または空白の場合、エージェント用のツールが拒否する `agent-runtime:` の名前の場合は、プレースホルダーが空に展開されたルールと同じようにスキップし、次の候補に進む | `[]` |
| `MEMTOMEM_NAMESPACE__DEFAULT_NAMESPACE` | 新しいチャンクのデフォルトの名前空間。0.7.2 以降、同じ確認に通らない値では、チャンクがタグなし（`default`）で保存され、`mm config set` はその値を拒否する | `"default"` |
| `MEMTOMEM_NAMESPACE__ENABLE_AUTO_NS` | 明示的な名前空間もルールも適用されない場合に、ファイルのすぐ上の親フォルダから名前空間を決める | `false` |

例（`config.d/namespace.json` に設定、APPEND 統合）:

```json
{"namespace": {"rules": [
  {"path_glob": "docs/**", "namespace": "docs"},
  {"path_glob": "projects/{parent}/**", "namespace": "proj/{parent}"}
]}}
```

<a id="reranking"></a>
### リランク

クロスエンコーダーによるリランクは、デフォルトですべてローカルで実行され、外部 API は不要です。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_RERANK__ENABLED` | ハイブリッド検索の結果のリランクを有効にする。`mem_config` は動作中のサーバーの設定を変更する。`mm config set` の後は、動作中の MCP サーバーを再起動する | `false` |
| `MEMTOMEM_RERANK__PROVIDER` | `fastembed`（ローカル ONNX）/ `cohere`（外部 API）/ `local`（sentence-transformers の `CrossEncoder`、ローカル）。`local` では `sentence-transformers` を別途インストールする必要があり、memtomem の extras には含まれない。この場合、`MEMTOMEM_RERANK__MODEL` には sentence-transformers のモデル名（例: `cross-encoder/ms-marco-MiniLM-L-6-v2`）を指定する。通常は `fastembed` を推奨 | `"fastembed"` |
| `MEMTOMEM_RERANK__MODEL` | モデル名。形式はプロバイダーによって異なる（fastembed カタログの ID、Cohere の Rerank モデル、または sentence-transformers のモデル名）。`fastembed` で英語以外の内容を扱う場合は `onnx-community/gte-multilingual-reranker-base`（341 MB）を使う。memtomem が fastembed に自動登録するため設定は不要で、0.7.17 以降は、固定され、チェックサムを検証したリビジョンを読み込む（[モデルのダウンロード](/ja/guides/privacy/#model-downloads)を参照）。`jinaai/jina-reranker-v2-base-multilingual` も使えるが、1.1 GB あり、モデルのライセンス（CC-BY-NC-4.0）で商用利用が禁止されている。デフォルトのモデルを含め、英語専用とわかっているモデルは、ほかの文字で書かれた単語を含むクエリには使われない（0.8.1）。リランクを有効にする `mm init` プリセットはないため、モデルと一緒に `MEMTOMEM_RERANK__ENABLED=true` を設定する | `"Xenova/ms-marco-MiniLM-L-6-v2"` |
| `MEMTOMEM_RERANK__API_KEY` | `provider=cohere` の場合にだけ必要 | `""` |
| `MEMTOMEM_RERANK__OVERSAMPLE` | `response_top_k` に対するプールの倍率。プールの大きさは `max(response_top_k, min_pool, min(max_pool, int(oversample * response_top_k)))` | `2` |
| `MEMTOMEM_RERANK__MIN_POOL` | 下限。リランカーが評価する候補はこれより少なくならない | `20` |
| `MEMTOMEM_RERANK__MAX_POOL` | 倍率を掛けたプールの上限。`top_k` または `min_pool` の方が大きければ、そちらを優先 | `200` |
| `MEMTOMEM_RERANK__TOP_K` | 非推奨の以前のプールサイズ。設定されている場合は `min_pool` に移行する | `20` |

<a id="search"></a>
### 検索

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_SEARCH__DEFAULT_TOP_K` | デフォルトの結果の件数 | `10` |
| `MEMTOMEM_SEARCH__BM25_CANDIDATES` | BM25 の候補プールの大きさ | `50` |
| `MEMTOMEM_SEARCH__DENSE_CANDIDATES` | 密ベクトルの候補プールの大きさ | `50` |
| `MEMTOMEM_SEARCH__RRF_K` | Reciprocal Rank Fusion の定数 | `60` |
| `MEMTOMEM_SEARCH__ENABLE_BM25` | キーワード検索を有効にする | `true` |
| `MEMTOMEM_SEARCH__ENABLE_DENSE` | セマンティックベクトル検索を有効にする | `true` |
| `MEMTOMEM_SEARCH__RRF_WEIGHTS` | `[BM25, Dense]` の RRF の重み（JSON リスト、REPLACE 統合） | `[1,1]` |
| `MEMTOMEM_SEARCH__TOKENIZER` | FTS のトークナイザー: `unicode61` または `kiwipiepy` | `"unicode61"` |
| `MEMTOMEM_SEARCH__CACHE_TTL` | 検索結果のキャッシュの TTL（秒） | `30` |
| `MEMTOMEM_SEARCH__SYSTEM_NAMESPACE_PREFIXES` | デフォルトの `namespace=None` の検索から除外する名前空間の接頭辞（JSON リスト、APPEND 統合）。`namespace="!system"` は同じ除外を明示的に適用するため、使用中のセッションやエージェントの名前空間よりも優先される。値全体として指定した場合にだけ有効 | `["archive:","agent-runtime:"]` |

<a id="decay-time-based-scoring"></a>
### 減衰（時間に基づくスコア）

ハイブリッド検索のスコアに、半減期による減衰の倍率を適用します。古いチャンクの優先度が徐々に下がります。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_DECAY__ENABLED` | 時間に基づく減衰を有効にする | `false` |
| `MEMTOMEM_DECAY__HALF_LIFE_DAYS` | 半減期（日数）。この間隔ごとにチャンクの寄与が半分になる | `30` |

<a id="mmr-diversity-rerank"></a>
### MMR（多様性のリランク）

Maximal Marginal Relevance によるリランクです。上位の結果の重複を減らし、異なる観点の内容を混ぜます。時間による減衰とスコアの加点の後に実行します。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_MMR__ENABLED` | MMR による多様性のリランクを有効にする | `false` |
| `MEMTOMEM_MMR__LAMBDA_PARAM` | 0.0～1.0。`0.0` = 多様性が最大、`1.0` = 関連度が最大 | `0.7` |

<a id="access-frequency-boost"></a>
### アクセス（頻度による加点）

アクセス頻度に基づく倍率で、よく使われるチャンクの順位を上げます。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_ACCESS__ENABLED` | アクセス頻度による加点を有効にする | `false` |
| `MEMTOMEM_ACCESS__MAX_BOOST` | スコアの倍率の上限（`>= 1.0` である必要がある） | `1.5` |

<a id="importance-metadata-boost"></a>
### 重要度（メタデータによる加点）

チャンクのメタデータの特徴（タグ、サイズ、位置など）から求めた倍率を、検索スコアに適用します。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_IMPORTANCE__ENABLED` | 重要度による加点を有効にする | `false` |
| `MEMTOMEM_IMPORTANCE__MAX_BOOST` | スコアの倍率の上限（`>= 1.0` である必要がある） | `1.5` |
| `MEMTOMEM_IMPORTANCE__WEIGHTS` | 重要度の特徴の重みベクトル（JSON リスト、REPLACE 統合） | `[0.3,0.2,0.3,0.2]` |

<a id="query-expansion"></a>
### クエリの拡張

関連するタグ、見出し、または LLM が生成した語を元のクエリに追加し、見つかる範囲を広げます。`strategy=llm` では、下の LLM セクションの設定を使います。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_QUERY_EXPANSION__ENABLED` | クエリの拡張を有効にする | `false` |
| `MEMTOMEM_QUERY_EXPANSION__MAX_TERMS` | 追加する語の最大数 | `3` |
| `MEMTOMEM_QUERY_EXPANSION__STRATEGY` | `tags` / `headings` / `both` / `llm` | `"tags"` |

<a id="context-window"></a>
### コンテキストウィンドウ

小さなチャンクから範囲を広げる検索です。見つかったチャンクごとに、前後 ±N 個の隣接チャンクも返します。長い文書で分断されたコンテキストを補うのに役立ちます。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_CONTEXT_WINDOW__ENABLED` | コンテキストウィンドウの拡張を有効にする | `false` |
| `MEMTOMEM_CONTEXT_WINDOW__WINDOW_SIZE` | 見つかったチャンクごとの、前後 ±N 個の隣接チャンク（`0`～`10`） | `2` |

<a id="llm-summarisation--query-expansion-backend"></a>
### LLM（要約・クエリ拡張のバックエンド）

`query_expansion.strategy=llm`、統合の要約など、LLM を使う機能が共有するバックエンドです。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_LLM__ENABLED` | LLM を使う機能を有効にする | `false` |
| `MEMTOMEM_LLM__PROVIDER` | `ollama` / `openai` / `anthropic` / 互換エンドポイント | `"ollama"` |
| `MEMTOMEM_LLM__MODEL` | モデル名。空 = プロバイダーごとのデフォルト | `""` |
| `MEMTOMEM_LLM__BASE_URL` | エンドポイントの URL | `"http://localhost:11434"` |
| `MEMTOMEM_LLM__API_KEY` | 有料プロバイダーの API キー | `""` |
| `MEMTOMEM_LLM__MAX_TOKENS` | 生成するトークンの上限 | `1024` |
| `MEMTOMEM_LLM__TIMEOUT` | リクエストのタイムアウト（秒） | `60` |

<a id="tool-exposure"></a>
### ツールの公開

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_TOOL_MODE` | `core`（`mem_do` を含む 9 個）/ `standard`（39 個）/ `full`（現在の 98 個のツール。非推奨の別名は含まない） | `core` |
| `MEMTOMEM_EXTRA_TOOLS` | `MEMTOMEM_TOOL_MODE` に加えて個別に公開する、登録済みのツール名。コンマ区切り（例: `mem_update_coverage`）。サーバーの起動時に読み込む。不明な名前はログに記録して無視する | `""` |

### Web UI

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_WEB__MODE` | `prod`（標準の Simple/Advanced ページ。Settings の下の Namespaces を含む）/ `dev`（Sessions、Search Runs、Quality Lab、Working Memory、Procedures、Health Report、Redaction の保守担当者向けページも追加）。起動時に `mm web --mode` と `mm web --dev` で上書きできる | `prod` |
| `MEMTOMEM_WEB__HOST` | `mm web` のバインドアドレス。`--host` で上書きできる | `127.0.0.1` |
| `MEMTOMEM_WEB__PORT` | `mm web` のバインドポート。`--port` で上書きできる | `8080` |
| `MEMTOMEM_WEB__CSRF_ENFORCE` | Web UI の変更用エンドポイントで CSRF 対策を適用する。無効にするのは、緊急時のロールバックに限る | `true` |

<a id="lifecycle-policies--webhooks"></a>
### ライフサイクルポリシーと webhook

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_POLICY__ENABLED` | PolicyScheduler（auto_archive / auto_promote / auto_expire / auto_tag）を実行する | `false` |
| `MEMTOMEM_POLICY__SCHEDULER_INTERVAL_MINUTES` | スケジューラーの実行間隔 | `60` |
| `MEMTOMEM_POLICY__MAX_ACTIONS_PER_RUN` | 定期実行するポリシーが 1 回に実行できるアクションの総数 | `100` |
| `MEMTOMEM_WEBHOOK__ENABLED` | メモリのイベントを外部に送る webhook を有効にする | `false` |
| `MEMTOMEM_WEBHOOK__URL` | webhook の送信先 URL | `""` |
| `MEMTOMEM_WEBHOOK__EVENTS` | 送信するイベントの種類（JSON リスト、APPEND 統合） | `["add","delete","search"]` |
| `MEMTOMEM_WEBHOOK__SECRET` | HMAC の署名用シークレット | `""` |
| `MEMTOMEM_WEBHOOK__TIMEOUT_SECONDS` | HTTP のタイムアウト | `10` |
| `MEMTOMEM_WEBHOOK__ALLOW_PRIVATE_HOSTS` | このコンピューターまたは LAN 上の受信先への送信を許可する。無効の場合、URL のホストがプライベート、ループバック、リンクローカル、予約済みのアドレスに解決されてはならない。起動時だけでなく、ソケットを開くときにも確認する | `false` |
| `MEMTOMEM_WEBHOOK__PROXY` | 明示的なフォワードプロキシ（`http://` または `https://`）。webhook は環境の `HTTP(S)_PROXY` を使わない。プロキシを設定すると、プロキシが受信先に接続し、アドレスのポリシーの適用もプロキシの役割になる | `""` |

<a id="consolidation-schedule"></a>
### 統合のスケジュール

ほぼ重複するメモリを定期的にまとめ、アーカイブ用の要約に圧縮するバックグラウンドジョブです。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_CONSOLIDATION_SCHEDULE__ENABLED` | 統合のスケジューラーを実行する | `false` |
| `MEMTOMEM_CONSOLIDATION_SCHEDULE__INTERVAL_HOURS` | スケジューラーの間隔（時間） | `24` |
| `MEMTOMEM_CONSOLIDATION_SCHEDULE__MIN_GROUP_SIZE` | 統合するグループの最小サイズ | `3` |
| `MEMTOMEM_CONSOLIDATION_SCHEDULE__MAX_GROUPS` | 1 回の実行で処理するグループの最大数 | `10` |

<a id="warmup"></a>
### ウォームアップ

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_WARMUP__ENABLED` | MCP サーバーの起動時に、ローカルの埋め込み / リランカーのモデルをバックグラウンドで読み込んでおく。リモートのプロバイダーは対象外 | `false` |

<a id="health-watchdog"></a>
### ヘルスウォッチドッグ

定期的な状態確認と自動保守を行うバックグラウンド処理です。ファイルがなくなったソースは削除せず、検索から外して保留にします。インデックスのルートと `indexing.retain_missing_dirs` の両方に含まれるソースは、ほかの理由で保留中でない限り、検索可能なままです。チャンクを削除するには、`mm gc orphan-sources --apply` を明示的に実行します。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_HEALTH_WATCHDOG__ENABLED` | ヘルスウォッチドッグを実行する | `false` |
| `MEMTOMEM_HEALTH_WATCHDOG__HEARTBEAT_INTERVAL_SECONDS` | ハートビートの間隔 | `60` |
| `MEMTOMEM_HEALTH_WATCHDOG__DIAGNOSTIC_INTERVAL_SECONDS` | 診断の確認間隔 | `300` |
| `MEMTOMEM_HEALTH_WATCHDOG__DEEP_INTERVAL_SECONDS` | 詳細スキャンの間隔 | `3600` |
| `MEMTOMEM_HEALTH_WATCHDOG__MAX_SNAPSHOTS` | スナップショットの保存数の上限 | `1000` |
| `MEMTOMEM_HEALTH_WATCHDOG__ORPHAN_CLEANUP_THRESHOLD` | ファイルが見つからないソースを自動保守で保留にする件数のしきい値（チャンクは削除しない） | `10` |
| `MEMTOMEM_HEALTH_WATCHDOG__AUTO_MAINTENANCE` | 自動保守を行う | `true` |

<a id="scheduler"></a>
### スケジューラー

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_SCHEDULER__ENABLED` | 登録済みの保守ジョブの cron 実行を有効にする | `false` |
| `MEMTOMEM_SCHEDULER__MAX_CONCURRENT_JOBS` | 同時に実行するスケジュールジョブの最大数 | `1` |
| `MEMTOMEM_SCHEDULER__DEFAULT_TIMEZONE` | スケジュールのタイムゾーン。Phase A で有効なのは `utc` | `"utc"` |
| `MEMTOMEM_SCHEDULER__RUNNER_TIMEOUT_SECONDS` | スケジュールジョブの 1 回の実行のタイムアウト | `300` |

<a id="session-summary"></a>
### セッションの要約

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_SESSION_SUMMARY__AUTO` | 十分な数のチャンクが追加された場合、`mem_session_end` で LLM の要約を自動生成する | `true` |
| `MEMTOMEM_SESSION_SUMMARY__MIN_CHUNKS` | 自動要約を実行する最小のチャンク数 | `5` |
| `MEMTOMEM_SESSION_SUMMARY__MAX_SUMMARY_TOKENS` | 出力トークンの上限 | `500` |
| `MEMTOMEM_SESSION_SUMMARY__MAX_INPUT_CHARS` | 組み立てた入力がこのサイズを超えると、自動要約をスキップする | `60000` |
| `MEMTOMEM_SESSION_SUMMARY__MAX_SUMMARY_LINKS` | 要約から元のチャンクへのリンク数の上限 | `50` |
| `MEMTOMEM_SESSION_SUMMARY__EXPANSION_LOOKUP_TOP_K` | 検索の補助で考慮するセッション要約のチャンク数 | `3` |
| `MEMTOMEM_SESSION_SUMMARY__EXPANSION_SCORE_THRESHOLD` | 補助検索の対象を広げるための、要約の最小スコア | `0.3` |
| `MEMTOMEM_SESSION_SUMMARY__EXPANSION_RESCUE_WEIGHT` | 補助検索で見つかったソースファイルの結果に使う RRF の入力の重み | `0.5` |

<a id="session-tracing"></a>
### セッションのトレース

セッションコマンドの実行を、JSONL ファイルと、任意で Langfuse に記録します。デフォルトでは無効です。`payload_mode` のデフォルトは `metadata` で、ペイロードの本文は記録しません。`redacted` は秘密情報をマスクした本文を、`full` は本文全体を残します。0.7.10 以降、これらの設定は MCP からは変更できません。`mem_config` と `mem_do(action="config")` は引き続き設定を読み取りますが、変更は拒否し、ターミナル用のコマンド `mm config set session_trace.<field> <value>` を示します。`mm config set` と Web UI の `PATCH /api/config` では、引き続き変更できます。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_SESSION_TRACE__ENABLED` | セッションの実行をトレースする | `false` |
| `MEMTOMEM_SESSION_TRACE__JSONL_ENABLED` | JSONL に書き込む | `true` |
| `MEMTOMEM_SESSION_TRACE__JSONL_PATH` | JSONL の出力ファイルのパス | `"~/.memtomem/traces/session-traces.jsonl"` |
| `MEMTOMEM_SESSION_TRACE__LANGFUSE_ENABLED` | トレースを Langfuse に送る | `false` |
| `MEMTOMEM_SESSION_TRACE__LANGFUSE_PUBLIC_KEY` | Langfuse の公開キー | `""` |
| `MEMTOMEM_SESSION_TRACE__LANGFUSE_SECRET_KEY` | Langfuse のシークレットキー | `""` |
| `MEMTOMEM_SESSION_TRACE__LANGFUSE_HOST` | Langfuse のホスト URL | `""` |
| `MEMTOMEM_SESSION_TRACE__SAMPLING_RATE` | 0.0～1.0。記録するセッションの割合 | `1` |
| `MEMTOMEM_SESSION_TRACE__PAYLOAD_MODE` | `metadata`（本文なし）/ `redacted`（秘密情報をマスクした本文）/ `full`（本文全体） | `"metadata"` |
| `MEMTOMEM_SESSION_TRACE__MAX_PAYLOAD_CHARS` | トレースに残すペイロードの文字数の上限 | `10000` |

`langfuse_enabled=true` を設定するには、`langfuse` extra のインストールと、公開キーとシークレットキーの両方が必要です。不足していると、起動時の検証に失敗します。

<a id="logging"></a>
### ログ

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_LOG_LEVEL` | `DEBUG` / `INFO` / `WARNING` / `ERROR`。MCP サーバーに適用され、0.8.0 以降は `mm web` にも適用される | `INFO` |
| `MEMTOMEM_LOG_FORMAT` | ログの形式（`text` または `json`）。MCP サーバーに適用され、0.8.0 以降は `mm web` にも適用される | — |

<a id="hooks--context-gateway"></a>
### フック / Context Gateway

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_HOOKS__TARGET_SCOPE` | memtomem が管理する Claude Code の設定のフックのスコープ: `user`、`project_shared`、`project_local` | `"user"` |
| `MEMTOMEM_CONTEXT_GATEWAY__KNOWN_PROJECTS_PATH` | Context Gateway で使う Web UI のプロジェクトのレジストリ | `"~/.memtomem/known_projects.json"` |
| `MEMTOMEM_CONTEXT_GATEWAY__EXPERIMENTAL_CLAUDE_PROJECTS_SCAN` | `~/.claude/projects/<encoded>` のディレクトリ名をプロジェクトのルートに復元してスキャンする（未確認の候補を含む） | `false` |
| `MEMTOMEM_CONTEXT_GATEWAY__AUTO_DISPLAY_CONFIGURED_PROJECTS` | スキャンしたプロジェクトのルートに、認識できるランタイムの目印（`.claude`/`.gemini`/`.codex`/`.agents`/`.kimi`/`.memtomem`）がある場合にだけ自動的に表示する | `true` |

ユーザー階層に書き込むには、ホストへの書き込みを明示的に許可する必要があります。`USER_TIER_ENABLED` という設定フィールドはありません。

<a id="maintenance"></a>
### 保守

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_MAINTENANCE__EXPERIMENTAL_DUPLICATE_BRIEF` | 実験的。`true` にすると、`mem_dedup_scan` は候補の組の各項目の下に、ストアが持つ情報（見出し、名前空間、スコープ、タグ、有効期間、読み取り専用フラグ、ソース内の位置、関係、リンク）と、2 つの項目で異なるフィールドを示す行を表示する。組の選び方と順序は変わらず、何も変更しない。1 組あたりの出力は約 3 倍になる。`config.json` またはこの変数で設定し、`mm config set` と `mem_config` では変更できない | `false` |

<a id="advanced--operator-paths"></a>
### 高度な設定 / 運用者向けのパス

これらのプロセスレベルの変数は、`config.json` / `config.d` の階層的な設定モデルには含まれません。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_WIKI_PATH` | Wiki の Store の場所を変更する | `~/.memtomem-wiki` |
| `MEMTOMEM_FASTEMBED_CACHE` | ONNX / FastEmbed のモデルキャッシュの場所を変更する（`FASTEMBED_CACHE_PATH` より先に確認）。macOS/Linux のデフォルトのパスに新しく作成する場合の権限は `0700` | `~/.memtomem/cache/fastembed` |
| `MEMTOMEM_INDEX_DEBOUNCE_QUEUE` | ファイル監視のデバウンス用の待ち行列ファイルを変更する | 状態ディレクトリ |

<a id="embedding-provider-comparison"></a>
### 埋め込みプロバイダーの比較

| プロバイダー | GPU | 費用 | 備考 |
|---|---|---|---|
| `onnx` | いいえ | 無料 | fastembed による組み込み。デフォルトのモデルでは初回の実行時に約 490 MB |
| `ollama` | いいえ | 無料 | Ollama が必要。`ollama pull nomic-embed-text` |
| `openai` | いいえ | 有料 | API キーが必要 |

> 完全な一覧: 上流リポジトリの [configuration.md](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/configuration.md)

<a id="defaults-from-pinned-sources"></a>
## 固定したソースのデフォルト値

上のデフォルト値は、初期化のプリセットを適用する前の、スキーマ上の値です。`mm init` は、プロバイダー、次元数、メモリのディレクトリを変更することがあります。OTLP と Langfuse は、それぞれ独立して有効にします。環境変数は、起動する MCP プロセスに渡し、接続し直してください。

<a id="core-additional-settings"></a>
### Core の追加設定

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_ENTITY_BOOST__ENABLED` | クエリのエンティティによるスコアの加点を有効にする | `false` |
| `MEMTOMEM_ENTITY_BOOST__MAX_BOOST` | エンティティによるスコアの最大倍率 | `1.5` |
| `MEMTOMEM_ENTITY_BOOST__MIN_CONFIDENCE` | エンティティの最小信頼度 | `0` |
| `MEMTOMEM_ENTITY_BOOST__QUERY_ENTITY_TYPES` | クエリとの照合に使うエンティティの種類 | `["date","person","technology"]` |
| `MEMTOMEM_INDEXING__EXTRACT_ENTITIES` | インデックス化のときにエンティティを抽出する | `true` |
| `MEMTOMEM_MEMORY__AUTHOR` | [`--entry-files`](/ja/ltm/cli/#mm-mem-init--rescan--rescan-files) で設定したリポジトリで、共有メモリの `author:` タグに使う名前。空の場合は `git config user.name` を使う（0.8.1） | `""` |
| `MEMTOMEM_RERANK__TIMEOUT_S` | リランカーのタイムアウト（秒） | `30` |
