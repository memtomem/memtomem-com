---
title: STM の環境変数
description: memtomem-stm（STM）のすべての環境変数とデフォルト値、MEMTOMEM_STM_ 接頭辞、二重アンダースコアによる入れ子、優先順位をまとめています。
---

memtomem-stm（STM）は、[pydantic-settings](https://docs.pydantic.dev/latest/concepts/pydantic_settings/) を `env_prefix` + `env_nested_delimiter="__"` の設定で使います。**入れ子の設定には二重アンダースコアを使います**。`MEMTOMEM_STM_PROXY_CACHE_ENABLED` ではなく `MEMTOMEM_STM_PROXY__CACHE__ENABLED` です。

優先順位（高い順）: CLI のフラグ → 環境変数 → 設定ファイル → 組み込みのデフォルト値。

このページには `memtomem-stm` 0.8.6 の設定項目をすべて掲載しています。LTM の設定（接頭辞 `MEMTOMEM_`）は [LTM の環境変数](/ja/ltm/configuration/)にあります。

<a id="stm-memtomem-stm--prefix-memtomem_stm_"></a>
## STM (memtomem-stm) — 接頭辞 `MEMTOMEM_STM_`

STM の設定は、ルートのフィールドと、`PROXY__*`、`SURFACING__*`、`FORMATION__*`、`HOOK__*`、`DAEMON__*`、`LANGFUSE__*` に分かれています。圧縮、キャッシュ、メトリクス、自動インデックス化、抽出は、すべて **`PROXY__` の下**にあります。

`~/.memtomem/stm_proxy.json` から読み込まれるのは `ProxyConfig` だけです。ルート、関連メモリの提示、メモリ候補の作成、フック、デーモン、Langfuse の設定は、環境変数またはデフォルト値だけで決まります。これらの設定を JSON ファイルに書いても反映されません。例外として、`proxy.consumer_model` は関連メモリの上限の計算にも使われます。

0.8.0 以降、次の期限の値は有限の数でなければなりません。`inf` と `nan` は、ほかの無効な値と同じく検証に失敗します。対象は `MEMTOMEM_STM_SURFACING__TIMEOUT_SECONDS`、`MEMTOMEM_STM_PROXY__LOCK_TIMEOUT_SECONDS`、`MEMTOMEM_STM_PROXY__TOOLGRAPH__TIMEOUT_SECONDS`、`MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_TIMEOUT`、LLM による圧縮の `llm_timeout_seconds`、上流サーバーごとの `connect_timeout_seconds`、`call_timeout_seconds`、`overall_deadline_seconds` です。0.8.1 以降は、上流サーバーごとの `reconnect_delay_seconds`、`max_reconnect_delay_seconds`、`circuit_reset_seconds` と、`MEMTOMEM_STM_SURFACING__CIRCUIT_RESET_SECONDS` も有限の数でなければなりません。空の `MEMTOMEM_STM_PROXY__CONFIG_PATH` は未設定として扱われ、サーバーは CLI と同じくデフォルトのパスを使います。

0.8.0 以降、`mms register` または `mms init` が書き込むクライアントの登録には `MEMTOMEM_STM_SERVER_FLAGS` も含まれ、サーバーはこれを `MEMTOMEM_STM_SURFACING__USE_DAEMON`、`MEMTOMEM_STM_SURFACING__TIMEOUT_SECONDS`、`MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT` より優先して適用します。そのため、登録の中でこれらの変数だけを編集しても何も変わらず、形式や値が無効な場合は起動が停止します。[`mms register`](/ja/stm/cli/#mms-register) を参照してください。

<a id="general"></a>
### 全般

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_DATA_DIR` | デーモンの接続確認用ファイル、所有権ロック、バックグラウンド実行時のログを保存するディレクトリ。デーモンの識別に使う鍵 `stm-discovery.key` もここに保存する。稼働中に鍵を削除したり置き換えたりすると、既存のデーモンを識別できなくなる。鍵がない場合はハードリンクを使って作成するため、ハードリンクに対応していないファイルシステム（FAT、exFAT、一部のネットワークマウント）では、鍵ができるまでデーモンを使えない | `"~/.memtomem"` |
| `MEMTOMEM_STM_LOG_LEVEL` | ログレベル | `"WARNING"` |
| `MEMTOMEM_STM_LOG_FILE` | 任意のローテーションするログファイル。権限は `0600`、2 MiB でローテーションし、バックアップを 3 つ残す | `null` |
| `MEMTOMEM_STM_LOG_DEPENDENCIES` | `memtomem_stm` 以外のロガー（MCP SDK、`httpx`、`httpcore`、`urllib3` など）の WARNING 未満の記録を、サーバーとデーモンのログに残す。クエリ文字列を含む上流の URL、MCP のセッション ID、応答ヘッダー、ツールの引数と結果を含む MCP メッセージ全体が記録されるため、デフォルトでは無効。起動時に読み込む | `false` |
| `MEMTOMEM_STM_LOG_EXCEPTION_TEXT` | サーバーとデーモンのログに記録するトレースバックに、例外メッセージを含める。デフォルトでは、フレームと各例外のクラスとコードを記録し、メッセージを `[message withheld]` に置き換える。上流サーバー、LTM サーバー、LLM プロバイダーが書くメッセージには、URL のクエリ、ツールの引数、ヘッダーの一部が含まれる可能性があるため。起動時に読み込む | `false` |
| `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS` | `true` にすると、`stm_admin` ディスパッチャーと、8 つの可観測性 / 管理アクション（`proxy_stats`、`proxy_cache_clear`、`proxy_health`、`surfacing_stats`、`selection_stats`、`compression_stats`、`progressive_stats`、`tuning_recommendations`）を公開する。false の場合も、モデル向けの 5 つのツールは表示される | `false` |
| `MEMTOMEM_STM_ALWAYS_LOAD_FEEDBACK_TOOL` | `true` にすると、`stm_surfacing_feedback` を `_meta: {"anthropic/alwaysLoad": true}` 付きで公開する。Claude Code のドキュメントによれば、これは、ツール検索まで読み込みを遅らせず、そのツールのスキーマを先に読み込むためのヒント。ほかのツールには付かない。ツール検索が有効な場合、STM のサーバーエントリの `"alwaysLoad": false` で、読み込みを遅らせたままにできる。サーバーの起動時に一度だけ読み込むため、変更するには再起動が必要 | `false` |
| `MEMTOMEM_STM_FORMATION__ENABLED` | 明示的に有効化する `stm_memory_propose` ツールを公開する。公開するかどうかはこのフラグだけで決まり、上流の LTM がレビューを先に行う提案に対応しているかは呼び出し時に確認する（互換性のない Core は `formation_unsupported` を返す） | `false` |
| `MEMTOMEM_STM_FORMATION__MAX_CONTENT_CHARS` | 保存前にレビューする候補の本文の文字数上限。上限を超える提案は拒否される | `2000` |

<a id="proxy"></a>
### プロキシ

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_PROXY__ENABLED` | プロキシのパイプライン全体の有効 / 無効 | `false` |
| `MEMTOMEM_STM_PROXY__CONFIG_PATH` | プロキシの JSON 設定のパス | `"~/.memtomem/stm_proxy.json"` |
| `MEMTOMEM_STM_PROXY__UPSTREAM_SERVERS` | 上流サーバー全体を対応付ける JSON オブジェクト。通常は、ファイルで設定する方が管理しやすい | `{}` |
| `MEMTOMEM_STM_PROXY__DEFAULT_COMPRESSION` | デフォルトの圧縮方式 | `"auto"` |
| `MEMTOMEM_STM_PROXY__DEFAULT_MAX_RESULT_CHARS` | 応答ごとの文字数の上限 | `16000` |
| `MEMTOMEM_STM_PROXY__MAX_UPSTREAM_CHARS` | 上流の応答サイズに対するメモリ不足の防止策 | `10000000` |
| `MEMTOMEM_STM_PROXY__MIN_RESULT_RETENTION` | 保持率の下限（0.0～1.0） | `0.65` |
| `MEMTOMEM_STM_PROXY__MAX_DESCRIPTION_CHARS` | クライアントに表示されるツールの説明の上限。接頭辞の `[proxied] ` を含む。上流サーバーの実際の上限は `min(server, global)` なので、サーバーごとのより小さい値は、これだけを大きくしても広がらない | `4000` |
| `MEMTOMEM_STM_PROXY__STRIP_SCHEMA_DESCRIPTIONS` | 公開するツールから、入れ子の JSON スキーマの説明を取り除く | `false` |
| `MEMTOMEM_STM_PROXY__ADVERTISE_CONTEXT_QUERY` | 関連度の評価に使う任意の `_context_query` 引数を公開する | `false` |
| `MEMTOMEM_STM_PROXY__HOST_DESCRIPTION_CAP` | ホストの説明の上限を明示する。プロキシの接頭辞とヒントを含む。未設定は不明という意味で、ホストの上限を推測しない。次に公開するときに適用されるため、確実に適用するには再起動する | `null` |
| `MEMTOMEM_STM_PROXY__RECOVER_UPSTREAM_DESCRIPTION` | `description_override` で置き換える前の説明文も返す。置き換え後の説明だけを見せたい利用者にも元の説明が見えるため、デフォルトでは無効 | `false` |
| `MEMTOMEM_STM_PROXY__CONSUMER_MODEL` | コンテキストウィンドウの上限を決めるための、クライアントのモデル識別子 | `""` |
| `MEMTOMEM_STM_PROXY__CONTEXT_BUDGET_RATIO` | 受け取るモデルのコンテキストウィンドウのうち、プロキシした結果に使える割合 | `0.05` |
| `MEMTOMEM_STM_PROXY__CHARS_PER_TOKEN` | トークン数の計算に使う トークンあたりの文字数（固定値） | `3.5` |
| `MEMTOMEM_STM_PROXY__TOKEN_ESTIMATION_MODE` | トークンの見積もりモード: `static`、または Unicode を考慮する `unicode` | `"static"` |
| `MEMTOMEM_STM_PROXY__DELIVERY_FORMAT` | 分割した応答の配信形式: `legacy` のテキスト、または実験的な `structured` の JSON（[チャンクの structured 配信](/ja/stm/compression/#structured-chunk-delivery)を参照） | `"legacy"` |

<a id="proxy--cache"></a>
### プロキシ → キャッシュ

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_PROXY__CACHE__ENABLED` | 応答のキャッシュを有効にする | `true` |
| `MEMTOMEM_STM_PROXY__CACHE__DEFAULT_TTL_SECONDS` | キャッシュの TTL | `3600` |
| `MEMTOMEM_STM_PROXY__CACHE__DB_PATH` | キャッシュ DB の場所。行の鍵ファイルは、データベースのパスに `.key` を付けたもの（デフォルトは `proxy_cache.db.key`）。削除または置き換えるとキャッシュが空になり、読み取れない場合はその実行の間キャッシュが無効になる。鍵がなく作成もできない場合（ハードリンクに対応していないファイルシステム）も、キャッシュは無効のまま | `"~/.memtomem/proxy_cache.db"` |
| `MEMTOMEM_STM_PROXY__CACHE__MAX_ENTRIES` | キャッシュから項目を削除し始める件数の上限 | `10000` |
| `MEMTOMEM_STM_PROXY__CACHE__TOOL_ANNOTATION_POLICY` | MCP のツールの注釈をキャッシュにどう反映するか: `conservative`、`strict`、`ignore` | `"conservative"` |

応答キャッシュは、`structuredContent` と `_meta` を含む標準の MCP のコンテンツエンベロープを保存し、データベースの `.key` ファイルを各行の鍵に使います。古いキースキーマのキャッシュは、異なるバージョンを混在させずに、一度だけ空になります。0.8.5 または 0.8.6 へのアップグレードでも一度空になります。

<a id="proxy--auto-index-stage-4"></a>
### プロキシ → 自動インデックス化（ステージ 4）

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_PROXY__AUTO_INDEX__ENABLED` | ツールの応答を LTM にインデックス化する | `false` |
| `MEMTOMEM_STM_PROXY__AUTO_INDEX__BACKGROUND` | リクエスト処理とは別にバックグラウンドでインデックスを作成する | `false` |
| `MEMTOMEM_STM_PROXY__AUTO_INDEX__MIN_CHARS` | インデックス化する応答の最小サイズ | `2000` |
| `MEMTOMEM_STM_PROXY__AUTO_INDEX__MEMORY_DIR` | 出力ディレクトリ | `"~/.memtomem/proxy_index"` |
| `MEMTOMEM_STM_PROXY__AUTO_INDEX__NAMESPACE` | 自動インデックス化したメモリの名前空間 | `"proxy-{server}"` |

付属の `mms` サーバーは LTM から読み取りますが、設計上、書き戻しは行いません。そのため、`auto_index` と抽出のフィールドは有効な設定として受け付けますが、動作には影響しません。

<a id="proxy--extraction"></a>
### プロキシ → 抽出

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_PROXY__EXTRACTION__ENABLED` | ステージ 4b の EXTRACT（事実の抽出） | `false` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__STRATEGY` | 抽出方式: `none`、`llm`、`heuristic`、`hybrid`。LLM の応答は、全体が JSON の事実の配列である場合にだけ解析する（Markdown のフェンスは取り除く）。説明文に囲まれた応答、空の応答、すべての項目の形式が正しくない配列の場合は、ヒューリスティックによる抽出に切り替える | `"llm"` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__PROVIDER` | 抽出に使う LLM プロバイダー: `openai`、`anthropic`、`ollama` | `openai` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__MODEL` | 抽出に使う LLM モデル | `gpt-4.1-mini` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__API_KEY` | 抽出に使う LLM の API キー | `""` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__BASE_URL` | 抽出に使う LLM のエンドポイントの変更 | `""` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__SYSTEM_PROMPT` | 抽出用のシステムプロンプトのテンプレート | 組み込みのテンプレート |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__MAX_TOKENS` | 抽出に使う LLM の出力トークンの上限 | `500` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__LLM_TIMEOUT_SECONDS` | 抽出に使う LLM のタイムアウト | `60.0` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__PRIVACY_SCAN_ENABLED` | リモートの抽出用 LLM に送る前に内容をスキャンする | `true` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__MAX_FACTS` | 応答ごとに抽出する事実の最大数 | `10` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__MIN_RESPONSE_CHARS` | 抽出の対象となる応答の最小サイズ | `500` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__DEDUP_THRESHOLD` | 抽出した事実の類似度のしきい値 | `0.92` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__MEMORY_DIR` | 抽出した事実の出力ディレクトリ | `"~/.memtomem/extracted_facts"` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__NAMESPACE` | 抽出した事実の名前空間のテンプレート | `"facts-{server}"` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__BACKGROUND` | 抽出をリクエストの処理経路とは別に実行する | `true` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__MAX_INPUT_CHARS` | 抽出の対象とする応答のテキストの上限 | `20000` |

<a id="proxy--metrics--feedback--relevance-scorer"></a>
### プロキシ → メトリクス / フィードバック / 関連度の評価

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_PROXY__METRICS__ENABLED` | 呼び出しのメトリクスを記録する | `true` |
| `MEMTOMEM_STM_PROXY__METRICS__DB_PATH` | プロキシのメトリクスの SQLite のパス | `"~/.memtomem/proxy_metrics.db"` |
| `MEMTOMEM_STM_PROXY__METRICS__MAX_HISTORY` | 出所（`mcp`、`hook`）ごとに残すメトリクスの行数。削除を行うプロセスの値に従ってまとめて削除するため、一時的に上限を超えることがある。`mms hook` は、この値と `METRICS__DB_PATH` をプロキシの設定ファイルからではなく、自身の環境からだけ読み取る。削除した行の日別集計と、削除したフックの行のステータスは、この設定で削除されない 2 つの集計テーブルに残る | `10000` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__SCORER` | 評価に使うバックエンド | `"bm25"` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_PROVIDER` | 意味に基づく関連度の評価に使う埋め込みプロバイダー | `"ollama"` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_MODEL` | 関連度の評価に使う埋め込みモデル | `"nomic-embed-text"` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_BASE_URL` | 関連度の評価に使う埋め込みのエンドポイント | `"http://localhost:11434"` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_TIMEOUT` | 関連度の評価に使う埋め込みリクエストのタイムアウト | `10` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__PRIVACY_SCAN_ENABLED` | `scorer="embedding"` の場合、コンテキストのクエリ、セクションのタイトルと本文の最初の 500 文字、応答に、API キー、パスワード、プロバイダーのトークン、JWT、秘密鍵が含まれていないか確認する。一致した場合、その回は BM25 で評価し、何も送信しない。`false` にするのは、そのテキストを渡しても信頼できるエンドポイントだけにする。その場合、ループバック以外のエンドポイントでは WARNING を記録する | `true` |
| `MEMTOMEM_STM_PROXY__COMPRESSION_FEEDBACK__ENABLED` | `stm_compression_feedback` を保存する | `true` |
| `MEMTOMEM_STM_PROXY__COMPRESSION_FEEDBACK__DB_PATH` | 圧縮に関するフィードバックの SQLite のパス | `"~/.memtomem/stm_feedback.db"` |
| `MEMTOMEM_STM_PROXY__COMPRESSION_FEEDBACK__RETENTION_DAYS` | 圧縮に関するフィードバックの保存期間 | `90` |
| `MEMTOMEM_STM_PROXY__PROGRESSIVE_READS__ENABLED` | progressive 配信の読み取りテレメトリを記録する（`stm_admin(action="progressive_stats")` と、`mms stats` の Progressive delivery ブロックに表示される） | `true` |
| `MEMTOMEM_STM_PROXY__PROGRESSIVE_READS__DB_PATH` | progressive の読み取りテレメトリの SQLite のパス | `"~/.memtomem/stm_feedback.db"` |
| `MEMTOMEM_STM_PROXY__PROGRESSIVE_READS__RETENTION_DAYS` | progressive の読み取りテレメトリの保存期間 | `90` |
| `MEMTOMEM_STM_PROXY__LOCK_TIMEOUT_SECONDS` | 内部のロックの取得を待つ上限。タイムアウトは、上流が遅いことではなく、デッドロックや、ロックを保持したまま止まった処理を示す | `30` |

<a id="proxy--tool-exposure"></a>
### プロキシ → ツールの公開

上流のどのツールをエージェントに見せるかを、ツールの公開時に決める STM 独自のフィルターです。失敗が続くツール、メタデータに認証情報を含むツール、ほかのツールと名前が重複するツールを、公開する一覧から除外します。ハングル、かな、漢字、アクセント付きラテン文字に直接隣接する認証情報も対象で、`sensitive_metadata` と示します（ツールのメタデータにメールアドレスがあるだけでは非公開になりません）。状態の情報はプロキシの起動時に一度だけ評価するため、セッション中に公開するツールが変わることはありません。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_PROXY__EXPOSURE__PROFILE` | `strict`（情報に基づくルールで必ず除外）/ `review`（除外せずに順位を下げ、テレメトリに記録）/ `explore`（情報に基づくルールを無効にする） | `"strict"` |
| `MEMTOMEM_STM_PROXY__EXPOSURE__HEALTH_WINDOW_HOURS` | ツールごとの状態を判断するために、メトリクスのストアをさかのぼる期間 | `24` |
| `MEMTOMEM_STM_PROXY__EXPOSURE__HEALTH_MIN_CALLS` | 状態を判断するために必要な、期間内の最小の呼び出し回数。これに満たないツールは正常とみなす | `5` |
| `MEMTOMEM_STM_PROXY__EXPOSURE__HEALTH_ERROR_RATE_THRESHOLD` | ツールを異常と判断する、上流に原因があるエラーの割合の下限 | `0.95` |
| `MEMTOMEM_STM_PROXY__EXPOSURE__REVIEW_RISK_PENALTY` | `review` プロファイルで、問題があると判断されたツールの順位を下げる倍率 | `0.5` |

<a id="proxy--selection-telemetry--tool-relevance"></a>
### プロキシ → 選択テレメトリ / ツールの関連度

プロキシした呼び出しごとに、選択と実行の記録を 1 件 JSONL に残し、公開したツールを、呼び出しのクエリに対する BM25 で順位付けします。順位はテレメトリに記録されるだけで、公開するツールには影響しません。0.7.9 以降の記録は `schema_version` 2 で、`args_sha256` と `candidate_features.query_sha256` は含まれません。古い STM の `mms selection replay` と `mms selection feedback` は、これらの記録をスキップします。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_PROXY__SELECTION_TELEMETRY__ENABLED` | 呼び出しごとの選択 / 実行を JSONL に記録する | `false` |
| `MEMTOMEM_STM_PROXY__SELECTION_TELEMETRY__PATH` | JSONL ログのパス | `"~/.memtomem/stm_selection_log.jsonl"` |
| `MEMTOMEM_STM_PROXY__SELECTION_TELEMETRY__SAMPLE_RATE` | 0.0～1.0。記録する呼び出しの割合 | `1` |
| `MEMTOMEM_STM_PROXY__SELECTION_TELEMETRY__MAX_BYTES` | ログをローテーションするサイズ | `50000000` |
| `MEMTOMEM_STM_PROXY__SELECTION_TELEMETRY__MAX_BACKUPS` | 残すローテーション済みファイルの数（`0` の場合は、残さずに切り詰める） | `3` |
| `MEMTOMEM_STM_PROXY__TOOL_RELEVANCE__ENABLED` | 呼び出しごとの BM25 によるツールの順位付けを記録する。`selection_telemetry` が有効な場合にだけ機能する | `true` |
| `MEMTOMEM_STM_PROXY__TOOL_RELEVANCE__TOP_N` | 選択イベントごとに記録する、順位付けした候補の数 | `20` |
| `MEMTOMEM_STM_PROXY__TOOL_RELEVANCE__RANKER` | 順位付けの実装。このリリースでは `bm25` だけ。プロキシの設定ファイルの `tool_relevance.ranker` でも設定でき、呼び出しごとに読み込む。環境変数がファイルより優先される | `"bm25"` |

<a id="proxy--tool-graph-eligibility-optional"></a>
### プロキシ → ツールグラフによる公開の判定（任意）

サーバーをまたぐ権限やデータの流れに基づいてツールを使えるかどうかを、別のツールグラフの MCP サーバーに問い合わせ、その判定を、公開フィルターのルールの 1 つとして使います。デフォルトでは無効です。グラフのサーバーには問い合わせるだけで、プロキシはしないため、そのツールがクライアントに表示されることはありません。

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ENABLED` | 外部のツールグラフによる公開の判定を有効にする | `false` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__SOURCE` | ポリシーの取得元: `stdio` での都度の問い合わせ、または署名付きの `bundle` ファイル | `"stdio"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__BUNDLE_PATH` | `source=bundle` の場合に使う、ローカルのポリシーバンドルのパス | `"~/.memtomem/toolgraph/policy-bundle.json"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__COMMAND` | stdio のツールグラフ MCP サーバーの起動コマンド | `"toolgraph"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ARGS` | コマンドの引数（JSON リスト） | `["serve"]` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ENV` | グラフのサーバーに渡す追加の環境変数（例: `NEO4J_*`、JSON オブジェクト） | `null` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__AGENT_ID` | 使用の可否を判定する対象の識別子（グラフに登録されたもの） | `"stm-proxy"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__SERVER_NAME_MAP` | STM の上流サーバー名をグラフのサーバー識別子に対応付ける（JSON オブジェクト） | `{}` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__QUERY_PROFILE` | グラフへの問い合わせに渡すプロファイル | `"strict"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ON_UNREACHABLE` | グラフに接続できない場合: `open`（STM 独自のルールに従って公開）/ `closed`（グラフが承認していないツールをすべて非公開） | `"open"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ON_TOOL_NOT_FOUND` | 候補がグラフにない場合: `open` / `closed` | `"open"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ON_AGENT_NOT_FOUND` | `agent_id` が不明な場合（通常は入力の誤り）: `fail_start` / `open` / `closed` | `"fail_start"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ON_PROTOCOL_ERROR` | グラフの応答が契約に反する場合: `fail_start` / `open` / `closed` | `"fail_start"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__RISK_PENALTY_SCALE` | 使用できるがリスクのあるツールの順位を下げる倍率 | `1` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__TIMEOUT_SECONDS` | 問い合わせごとのタイムアウト | `5` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__CONSULT_CACHE_ENABLED` | 成功した問い合わせの判定をディスクにキャッシュする | `true` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__CONSULT_CACHE_PATH` | 問い合わせキャッシュの SQLite のパス。鍵ファイルは、データベースのパスに `.key` を付けたもの（デフォルトは `toolgraph_consult.db.key`）で、応答キャッシュの鍵ファイルと同じように動作する | `"~/.memtomem/toolgraph_consult.db"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__CONSULT_CACHE_MAX_SCOPES` | キャッシュするツールの組み合わせの範囲の最大数 | `64` |

結果が `backend_unavailable` の場合は `on_unreachable` の設定を使います。応答の形式が不明または不正な場合は `on_protocol_error` の設定を使います。

<a id="per-upstream-upstreamserverconfig"></a>
### 上流サーバーごとの設定（`UpstreamServerConfig`）

これらは、`~/.memtomem/stm_proxy.json` にある上流サーバーごとの `UpstreamServerConfig` エントリで設定します（個別の単一値の環境変数ではなく、サーバーごとに設定します）。受け付けるすべてのフィールドを次に示します。

| フィールド | 説明 | デフォルト |
|---|---|---|
| `command` | stdio サーバーの実行ファイル。STM は、完全なパスではない `PATH` の項目（相対パス、空、ドライブ相対、ルート相対）を取り除くため、名前だけの指定は絶対パスの `PATH` の項目から見つかる必要がある。見つからない場合は絶対パスを指定する | `""` |
| `args` | stdio サーバーの引数 | `[]` |
| `env` | サーバーに追加する環境変数。`env.PATH` をここで設定しない限り、STM が整理した `PATH` を引き継ぐ。設定した場合はそのまま使われるため、項目には完全なパスを指定する | `null` |
| `cwd` | サーバーの作業ディレクトリ | `null` |
| `prefix` | 組み立てたツール名に使う、必須の名前空間の部分 | 必須 |
| `transport` | `stdio`、`sse`、`streamable_http` | `stdio` |
| `url` | ネットワーク接続のエンドポイント | `""` |
| `headers` | ネットワーク接続の固定ヘッダー | `null` |
| `compression` | この上流サーバーのデフォルトの圧縮方式 | `auto` |
| `max_result_chars` | 結果の文字数の上限。省略すると全体の `default_max_result_chars` を引き継ぐ。`8000` を含め、明示した値はそのまま適用される。トークン数の上限がある場合は、そちらを優先する | `8000` |
| `max_result_tokens` | 結果のトークン数の上限（任意） | `null` |
| `chars_per_token` | 上流サーバーごとに設定する トークンあたりの推定文字数（任意） | `null`（プロキシから引き継ぐ） |
| `token_estimation_mode` | トークン数の推定方式を `static` または `unicode` に変更する（任意） | `null`（プロキシから引き継ぐ） |
| `delivery_format` | この上流サーバーの配信形式を `legacy` または `structured`（実験的）に変更する（任意） | `null`（プロキシから引き継ぐ） |
| `retention_floor` | 圧縮後の保持率の下限（任意）。全体の `min_result_retention` が `0` の場合にも適用される。この階層で `0` を明示すると下限を無効にする | `null`（プロキシから引き継ぐ） |
| `llm` | 上流サーバーごとの LLM による圧縮の設定 | `null` |
| `selective` | selective による圧縮の設定 | `null` |
| `hybrid` | hybrid による圧縮の設定 | `null` |
| `progressive` | カーソルを使う progressive 配信の設定 | `null` |
| `cleaning` | 圧縮前の整形の設定 | `null` |
| `tool_overrides` | ツールごとの `ToolOverrideConfig` の対応付け | `{}` |
| `auto_index` | 受け付ける全体の互換性設定を上書きする | `null` |
| `extraction` | 受け付ける全体の互換性設定を上書きする | `null` |
| `cache` | 応答のキャッシュを上書きする | `null` |
| `cache_ttl_seconds` | 応答キャッシュの TTL を上書きする | `null` |
| `expose_in_profiles` | この上流サーバーを公開できるプロファイル | `null` |
| `surfacing_enabled` | この上流サーバーの応答を、関連メモリの自動提示の対象に含めるかどうか。`false` にすると、このサーバーのすべてのツールで提示しない | `true` |
| `max_retries` | 最初の試行の後に、再接続 / 呼び出しを再試行する回数 | `3` |
| `reconnect_delay_seconds` | 最初の再接続までの待機時間 | `1.0` |
| `max_reconnect_delay_seconds` | 再接続の待機時間の上限 | `30.0` |
| `connect_timeout_seconds` | 上流サーバーへの接続のタイムアウト | `30.0` |
| `call_timeout_seconds` | `session.call_tool()` の試行ごとのタイムアウト。タイムアウトするとセッションを強制的にリセットする。再試行には、再送しても安全だとするツールのポリシーと、再試行回数 / 期限の残りが必要 | `90.0` |
| `overall_deadline_seconds` | 再試行を含む総経過時間の上限。待ち時間が `call_timeout × (max_retries+1)` まで長引くのを防ぐ | `180.0` |
| `circuit_max_failures` | この上流サーバーのサーキットを開くまでの失敗回数 | `3` |
| `circuit_reset_seconds` | 開いたサーキットをリセットするまでの間隔 | `60.0` |
| `max_description_chars` | 上流サーバーごとのツールの説明の上限。実際の上限は `min(server, global)` | `4000` |
| `strip_schema_descriptions` | 上流サーバーごとに、入れ子のスキーマの説明を取り除く | `false` |
| `origin` | `mms add --import`/`mms init` が書き込み、`mms eject` が使う、取り込み元の情報のブロック。CLI の JSON 出力では、保存された元のエントリを伏せて表示する | `null` |

<a id="compression-sub-configs"></a>
#### 圧縮の詳細設定

同じ形式の詳細設定を、上流サーバーの下と、明記した場合は `tool_overrides.<tool>` エントリの中でも使います。TTL の値（`progressive.ttl_seconds`、`selective.pending_ttl_seconds`、`cache_ttl_seconds`、キャッシュの `default_ttl_seconds`）は有限でなければならず、`inf` は検証に失敗します。

| ブロック / フィールド | 説明 | デフォルト |
|---|---|---|
| `llm.provider` | `openai`、`anthropic`、`ollama` | `openai` |
| `llm.model` | 要約に使うモデル | `gpt-4.1-mini` |
| `llm.api_key` | プロバイダーの API キー | `""` |
| `llm.base_url` | プロバイダーのエンドポイントの変更 | `""` |
| `llm.system_prompt` | `{max_chars}` を含む要約用プロンプトのテンプレート | 組み込みのテンプレート |
| `llm.max_tokens` | 要約の出力トークンの上限 | `500` |
| `llm.llm_timeout_seconds` | 要約のタイムアウト。タイムアウトすると `truncate` に切り替わる | `60.0` |
| `llm.privacy_scan_enabled` | リモートの LLM を呼び出す前にスキャンする | `true` |
| `selective.max_pending` | 同時に処理できる選択レコード数の上限 | `100` |
| `selective.pending_ttl_seconds` | 保留中の選択の TTL | `300.0` |
| `selective.json_depth` | JSON の概要の深さ | `1` |
| `selective.min_section_chars` | 残すセクションの最小サイズ | `50` |
| `selective.pending_store` | `memory` または `sqlite`。`sqlite` の場合、保存対象の応答が認証情報のパターンに一致すると書き込まず、キャッシュもせずに、切り詰めた内容（`truncate_on_sensitive`）または全文（`passthrough_on_sensitive`）を返す | `memory` |
| `selective.pending_store_path` | 保留中の選択の SQLite のパス | `~/.memtomem/pending_selections.db` |
| `hybrid.head_chars` | 先頭部分に優先して割り当てる文字数 | `5000` |
| `hybrid.tail_mode` | `toc` または `truncate` | `toc` |
| `hybrid.min_toc_budget` | 目次用に最低限確保する文字数 | `200` |
| `hybrid.min_head_chars` | 先頭部分に最低限確保する文字数 | `100` |
| `hybrid.head_ratio` | 先頭の内容に割り当てる割合 | `0.6` |
| `progressive.chunk_size` | progressive のチャンクごとの文字数 | `4000` |
| `progressive.max_stored` | 保留中の progressive のペイロード数の上限 | `200` |
| `progressive.ttl_seconds` | 保留中のペイロードの TTL。`0` は直ちに期限切れになる | `1800.0` |
| `progressive.include_structure_hint` | 残りの内容の構造を示すメタデータを含める | `true` |
| `cleaning.enabled` | 整形の段階を有効にする | `true` |
| `cleaning.strip_html` | HTML のマークアップを取り除く | `true` |
| `cleaning.deduplicate` | 重複するブロックを取り除く | `true` |
| `cleaning.collapse_links` | 冗長なリンクを短縮する | `true` |

<a id="per-tool-overrides"></a>
#### ツールごとの上書き

各 `tool_overrides.<tool>` では、`compression`、`max_result_chars`、`max_result_tokens`、`chars_per_token`、`token_estimation_mode`、`delivery_format`、`retention_floor` と、上の `llm`、`selective`、`hybrid`、`progressive`、`cleaning` ブロックを使えます。次のすべてのフィールドも受け付けます。

| フィールド | 説明 | デフォルト |
|---|---|---|
| `auto_index` | 受け付ける自動インデックス化の互換性設定を上書きする | `null` |
| `extraction` | 受け付ける抽出の互換性設定を上書きする | `null` |
| `cache` | キャッシュを上書きする | `null` |
| `cache_ttl_seconds` | キャッシュの TTL を上書きする | `null` |
| `hidden` | このツールを公開しない | `false` |
| `description_override` | 公開する説明を置き換える | `null` |
| `expose_in_profiles` | このツールを公開できるプロファイル | `null` |

<a id="surfacing-stage-3"></a>
### 関連メモリの提示（ステージ 3）

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_SURFACING__ENABLED` | LTM の関連メモリの自動提示を有効にする | `true` |
| `MEMTOMEM_STM_SURFACING__USE_DAEMON` | 独立した関連メモリの提示を共有デーモンに送り、プロセス内の処理には切り替えない | `false` |
| `MEMTOMEM_STM_SURFACING__WARMUP_ENABLED` | LTM クライアントをバックグラウンドで準備しておく | `true` |
| `MEMTOMEM_STM_SURFACING__FEEDBACK_DB_PATH` | 関連メモリのフィードバックと重複排除の SQLite のパス | `"~/.memtomem/stm_feedback.db"` |
| `MEMTOMEM_STM_SURFACING__MIN_SCORE` | すべてのツールに共通する RRF スコアの下限。ツールごとの固定値やスコアの尺度に応じた適用条件を優先する | `0.017` |
| `MEMTOMEM_STM_SURFACING__MAX_RESULTS` | 1 回の呼び出しで挿入する、取得したメモリの最大数。Core の `context_compose` が返す固定コンテキストは別に追加され、この上限には数えない | `3` |
| `MEMTOMEM_STM_SURFACING__MIN_RESPONSE_CHARS` | 短い応答では関連メモリの提示をスキップする | `5000` |
| `MEMTOMEM_STM_SURFACING__MIN_QUERY_TOKENS` | 抽出したクエリの最小トークン数（`Read` だけの呼び出しなど、パスのみのネイティブフックのクエリでは `max(1, min_query_tokens - 1)` を使う） | `3` |
| `MEMTOMEM_STM_SURFACING__COOLDOWN_SECONDS` | 関連メモリの提示を繰り返すときの最小間隔 | `5` |
| `MEMTOMEM_STM_SURFACING__TIMEOUT_SECONDS` | LTM への関連メモリのリクエストのタイムアウト | `3` |
| `MEMTOMEM_STM_SURFACING__INJECTION_MODE` | 挿入位置: `prepend`、`append`、`section` | `"append"` |
| `MEMTOMEM_STM_SURFACING__SECTION_HEADER` | `section` の挿入モードで使う見出し | `"## Relevant Memories"` |
| `MEMTOMEM_STM_SURFACING__DEFAULT_NAMESPACE` | ツールのルールで上書きしない場合に使う、任意の名前空間 | `null` |
| `MEMTOMEM_STM_SURFACING__EXCLUDE_NAMESPACES` | 結果を挿入しない名前空間のパターン（fnmatch、JSON リスト）。フックとプロキシ経由の呼び出しに適用し、Pinned Context は除外しない。`[]` で無効にする | `["claude-plans","codex"]` |
| `MEMTOMEM_STM_SURFACING__PROJECT_SCOPE_FROM_CWD` | `cwd` があり、名前空間を固定していないフックの呼び出しを、現在のリポジトリの名前空間に限定する | `true` |
| `MEMTOMEM_STM_SURFACING__EXCLUDE_TOOLS` | 対象外とするツール名のリスト（JSON リスト） | `[]` |
| `MEMTOMEM_STM_SURFACING__WRITE_TOOL_PATTERNS` | 書き込みツールとして分類し、デフォルトで関連メモリを提示しないパターン（JSON リスト） | `["*write*","*create*","*delete*","*push*","*send*","*remove*"]` |
| `MEMTOMEM_STM_SURFACING__CONTEXT_TOOLS` | ツールごとの `enabled`、`query_template`、`namespace`、`min_score`、`max_results` の上書き（JSON オブジェクト） | `{}` |
| `MEMTOMEM_STM_SURFACING__DEDUP_TTL_SECONDS` | セッションをまたぐ重複排除の期間 | `604800` |
| `MEMTOMEM_STM_SURFACING__FEEDBACK_ENABLED` | `stm_surfacing_feedback` を受け付ける | `true` |
| `MEMTOMEM_STM_SURFACING__MAX_SURFACINGS_PER_MINUTE` | プロセス内での関連メモリのレート制限 | `15` |
| `MEMTOMEM_STM_SURFACING__CACHE_TTL_SECONDS` | プロセス内での関連メモリの結果のキャッシュの TTL | `60` |
| `MEMTOMEM_STM_SURFACING__CIRCUIT_MAX_FAILURES` | サーキットを開くまでの、LTM の連続失敗回数 | `3` |
| `MEMTOMEM_STM_SURFACING__CIRCUIT_RESET_SECONDS` | 開いたサーキットをリセットするまでの間隔 | `60` |
| `MEMTOMEM_STM_SURFACING__AUTO_TUNE_ENABLED` | ツールごとのしきい値の自動調整。結果が空、または固定メモリだけの場合は `min_score` を変更しない | `true` |
| `MEMTOMEM_STM_SURFACING__AUTO_TUNE_MIN_SAMPLES` | 調整を始めるために必要なフィードバックの最小数 | `20` |
| `MEMTOMEM_STM_SURFACING__AUTO_TUNE_SCORE_INCREMENT` | しきい値を調整する幅 | `0.002` |
| `MEMTOMEM_STM_SURFACING__AUTO_TUNE_SCORE_FLOOR` | 自動調整のデフォルトの下限。検証時に、明示的な `min_score` を含むように広げる | `0.005` |
| `MEMTOMEM_STM_SURFACING__AUTO_TUNE_SCORE_CEILING` | 自動調整のデフォルトの上限。検証時に、明示的な `min_score` を含むように広げる。実行時の引き上げは、その結果が達成できる基準値でも制限される（[フィードバックによる調整](/ja/stm/surfacing/#feedback-loop)を参照） | `0.05` |
| `MEMTOMEM_STM_SURFACING__INCLUDE_SESSION_CONTEXT` | 生成するクエリに、使えるセッションのコンテキストを含める | `true` |
| `MEMTOMEM_STM_SURFACING__FIRE_WEBHOOK` | 提示した結果について、設定済みの webhook を送るよう LTM に依頼する | `true` |
| `MEMTOMEM_STM_SURFACING__MAX_INJECTION_CHARS` | 挿入するメモリの合計文字数の上限 | `3000` |
| `MEMTOMEM_STM_SURFACING__CONTEXT_WINDOW_SIZE` | 見つかったチャンクごとに要求する、前後の LTM のチャンク数 | `0` |
| `MEMTOMEM_STM_SURFACING__RESULT_CONTENT_MAX_CHARS` | structured の結果ごとの内容の上限 | `500` |
| `MEMTOMEM_STM_SURFACING__PREVIEW_MAX_CHARS` | compact のプレビューごとの内容の上限 | `300` |
| `MEMTOMEM_STM_SURFACING__QUERY_RETENTION_DAYS` | フィードバック DB に生のクエリテキストを残す日数。経過すると列を消去する。`0` で消去を無効にする | `30` |
| `MEMTOMEM_STM_SURFACING__STATS_RETENTION_DAYS` | 関連メモリの集計統計の保存期間 | `90` |
| `MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT` | `true` の場合は生のクエリテキストを、`false` の場合はフィードバックデータベースの鍵を使った `hmac-sha256:<16-hex>` のダイジェストを保存する（0.7.9 より前に書き込まれた行は `sha256:` のまま）。`surface` webhook の `query` にも、保存される値と同じものが入る | `true` |
| `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_ENABLED` | 自動提示の処理に入った呼び出しごとに、`surfacing_opportunities` に 1 行を記録し、結果（提示、スキップとその理由、エラー、取り消し）を示す。行には引数の特徴（引数の数、パスの深さ、一般的な種類のファイルならその拡張子）だけを含み、キーや値は含まない。`false` にするとログが完全に無効になる。書き込むのは、フィードバックの記録機能を持つエンジン（デーモンと、`feedback_enabled` が有効なプロキシ）だけ | `true` |
| `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_SAMPLE_RATE` | 自動提示の判定ログに残す行の割合（`0.0`～`1.0`）。除外した行は `stm_admin(action="surfacing_stats")` で数えるが、保存しない。ホールドアウトの対象になった呼び出しは除外されないため、`HOLDOUT_RATE` が `0` より大きい場合は、`0.0` でも行が保存されることがある | `1.0` |
| `MEMTOMEM_STM_SURFACING__HOLDOUT_RATE` | 関連メモリの提示によってエージェントの次の行動が変わるかを測定するために、条件を満たす挿入を無作為に保留する割合。`[0, 0.5]` の範囲外の値は、拒否せずに範囲内に調整する。`tool_use_id` と `session_id` の両方を持つ Claude Code のフックの呼び出しだけが対象で、プロキシ経由では保留しない | `0.0` |
| `MEMTOMEM_STM_SURFACING__FEEDBACK_DEMOTION_ENABLED` | 否定的な評価が繰り返されたメモリを、挿入前にローカルで除外する | `true` |
| `MEMTOMEM_STM_SURFACING__FEEDBACK_DEMOTION_NEGATIVE_THRESHOLD` | ローカルでの除外を適用するまでの、異なる否定的な提示イベントの数 | `3` |
| `MEMTOMEM_STM_SURFACING__CONSUMER_MODEL` | 関連メモリの提示専用の、受け取るモデル。空の場合は `proxy.consumer_model` を引き継ぐ | `""` |
| `MEMTOMEM_STM_SURFACING__RESULT_FORMAT` | LTM の応答モード: `compact` または `structured` | `"structured"` |
| `MEMTOMEM_STM_SURFACING__BLOCK_STYLE` | メモリのブロックに、プレビュー以外の情報をどれだけ含めるか: `full` または [`compact`](/ja/stm/surfacing/#block-style)（0.8.4） | `"full"` |
| `MEMTOMEM_STM_SURFACING__RERANK` | 関連メモリの検索で、Core に送る呼び出しごとのリランクの依頼: `false` はリランクを省略し、`true` は設定済みのリランカーの使用を依頼し、`none` は依頼を送らず Core の設定に任せる。呼び出しごとのリランクに対応する Core にだけ送る | `false` |
| `MEMTOMEM_STM_SURFACING__SCALE_GATED_MIN_SCORE` | `score_scale` が RRF 以外の既知の尺度の場合、共通の `min_score`（自動調整した値を含む）は適用せず、自動調整も一時停止する。ツールごとの `min_score` は引き続き適用する。スコアの尺度は変換しない | `true` |
| `MEMTOMEM_STM_SURFACING__LTM_MCP_TRANSPORT` | LTM の MCP の接続方式: `stdio`、`sse`、`streamable_http` | `"stdio"` |
| `MEMTOMEM_STM_SURFACING__LTM_MCP_COMMAND` | stdio 接続で LTM サーバーを起動する MCP コマンド | `"memtomem-server"` |
| `MEMTOMEM_STM_SURFACING__LTM_MCP_ARGS` | LTM コマンドの引数（JSON リスト） | `[]` |
| `MEMTOMEM_STM_SURFACING__LTM_MCP_URL` | `sse` / `streamable_http` で使う LTM のエンドポイントの URL | `""` |
| `MEMTOMEM_STM_SURFACING__LTM_MCP_HEADERS` | ネットワーク経由の LTM 接続に使う、任意の固定ヘッダー（JSON オブジェクト） | `null` |

関連メモリの提示は、STM または対応するホストのフックを経由する呼び出しにだけ適用されます。プロバイダーのメモリの代わりになるものではなく、無関係な MCP の直接の呼び出しに、知らないうちに挿入されることもありません。

<a id="hook--daemon"></a>
### フック / デーモン

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_HOOK__USE_DAEMON` | `mms hook` の関連メモリの提示を、呼び出しごとに新しくプロセス内で処理する代わりに、常駐するローカルデーモンに送る。`mms hook install` が書き込む、フックコマンドの明示的な `--use-daemon` または `--no-daemon` が優先される | `true` |
| `MEMTOMEM_STM_HOOK__DAEMON_TIMEOUT_SECONDS` | フックとデーモンの往復のタイムアウト | `2.5` |
| `MEMTOMEM_STM_HOOK__FALLBACK` | デーモンが使えない場合の動作: `skip`（提示をスキップ）または `cold`（プロセス内で処理）。デーモンの応答が `busy` または `expired` の場合は、どちらの設定でもスキップする | `"skip"` |
| `MEMTOMEM_STM_HOOK__AUTO_SPAWN` | 条件を満たす最初のフックの呼び出しで、デーモンを非同期で起動する（起動を待たない） | `true` |
| `MEMTOMEM_STM_HOOK__RECORD_FEEDBACK_EVENTS` | フックの関連メモリのフィードバック / クエリのイベントを保存する。デフォルトでは、生のクエリテキストを保存せずに重複排除だけを行う | `false` |
| `MEMTOMEM_STM_HOOK__METRICS_ENABLED` | サイズと時間だけの、フックのメトリクスを記録する | `true` |
| `MEMTOMEM_STM_HOOK__COMPRESSION__ENABLED` | 組み込みの Bash で `updatedToolOutput` による圧縮を有効にする。`--host claude` で登録したフックにだけ適用する | `false` |
| `MEMTOMEM_STM_HOOK__COMPRESSION__MAX_CHARS` | Bash の出力を置き換えるときの、目標の文字数の上限 | `16000` |
| `MEMTOMEM_STM_HOOK__COMPRESSION__MIN_RETENTION` | 組み込みの Bash の出力の圧縮で残す最小の割合 | `0.65` |
| `MEMTOMEM_STM_HOOK_SURFACE_TOOLS` | 入れ子の設定モデルとは別に、直接読み込む、標準のフックツール名の許可リスト（コンマ区切り）。ホストのアダプターは、Claude の `Read` / `Bash` などの名前を `read` / `shell` に対応付ける | `read,grep,glob,shell` |
| `MEMTOMEM_STM_DAEMON__HOST` | ローカルデーモンのバインドアドレス。ループバックだけにしておく | `"127.0.0.1"` |
| `MEMTOMEM_STM_DAEMON__ALLOW_NON_LOOPBACK` | デーモンのループバック以外のバインドアドレスを明示的に許可する | `false` |
| `MEMTOMEM_STM_DAEMON__IDLE_TIMEOUT_SECONDS` | この秒数だけ使われなかったら、デーモンを停止する。`0` でアイドル時の停止を無効にする | `900` |
| `MEMTOMEM_STM_DAEMON__MAX_PENDING_REQUESTS` | 受け付ける、フックと独立した関連メモリのリクエスト数の上限 | `32` |

<a id="langfuse-observability"></a>
### Langfuse（可観測性）

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_LANGFUSE__ENABLED` | スパンを送る | `false` |
| `MEMTOMEM_STM_LANGFUSE__PUBLIC_KEY` | Langfuse の公開キー | `""` |
| `MEMTOMEM_STM_LANGFUSE__SECRET_KEY` | Langfuse のシークレットキー | `""` |
| `MEMTOMEM_STM_LANGFUSE__HOST` | Langfuse のホスト URL | `""` |
| `MEMTOMEM_STM_LANGFUSE__SAMPLING_RATE` | 0.0–1.0 | `1` |

`[langfuse]` extra をインストールせずに `MEMTOMEM_STM_LANGFUSE__ENABLED=true` を設定すると、起動時に `ValueError` が発生します（v0.1.16 以降、すぐに失敗する動作に変わりました）。先に extra をインストールするか、`enabled=false` のままにしてください。以前の、WARNING だけを出して無効にする動作は廃止されたため、入力の誤りでトレースが気付かないうちに無効になることはなくなりました。

<a id="compression-strategies-memtomem_stm_proxy__default_compression"></a>
### 圧縮方式（`MEMTOMEM_STM_PROXY__DEFAULT_COMPRESSION`）

| 方式 | 用途 |
|---|---|
| `auto` | デフォルト。内容の種類ごとに選ぶ |
| `hybrid` | Markdown（構造を保ち、重要でない部分を要約する） |
| `selective` | クエリに関連するセクションだけを残す |
| `progressive` | 大きな内容。カーソルを使って配信する（損失なし） |
| `extract_fields` | JSON の辞書 |
| `schema_pruning` | 大きな JSON の配列 |
| `skeleton` | API ドキュメント（スキーマのみ） |
| `llm_summary` | LLM による要約（OpenAI / Anthropic / Ollama） |
| `truncate` | 代替処理としての切り詰め |
| `none` | そのまま渡す |

> 完全な一覧: 上流リポジトリの [configuration.md](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/configuration.md)

<a id="defaults-from-pinned-sources"></a>
## 固定したソースのデフォルト値

上のデフォルト値は、初期化のプリセットを適用する前の、スキーマ上の値です。OTLP と Langfuse は、それぞれ独立して有効にします。環境変数は、起動する MCP プロセスに渡し、接続し直してください。

<a id="stm-additional-settings"></a>
### STM の追加設定

| 変数 | 説明 | デフォルト |
|---|---|---|
| `MEMTOMEM_STM_DAEMON__MAX_CONCURRENT_LTM_OPS` | LTM の同時処理数の上限 | `4` |
| `MEMTOMEM_STM_OTLP__ENABLED` | 任意の OTLP エクスポート: 有効 / 無効 | `false` |
| `MEMTOMEM_STM_OTLP__ENDPOINT` | 任意の OTLP エクスポート: エンドポイント（OTLP が無効の場合でも、ホスト / パスを機密内容のパターンと照合する） | `""` |
| `MEMTOMEM_STM_OTLP__FLUSH_TIMEOUT_SECONDS` | 任意の OTLP エクスポート: フラッシュのタイムアウト（秒） | `5` |
| `MEMTOMEM_STM_OTLP__HEADERS` | 任意の OTLP エクスポート: ヘッダー | `{}` |
| `MEMTOMEM_STM_OTLP__MAX_EXPORT_BATCH_SIZE` | 任意の OTLP エクスポート: エクスポートバッチの最大サイズ | `512` |
| `MEMTOMEM_STM_OTLP__MAX_QUEUE_SIZE` | 任意の OTLP エクスポート: 待ち行列の最大サイズ | `2048` |
| `MEMTOMEM_STM_OTLP__SAMPLING_RATE` | 任意の OTLP エクスポート: サンプリング率 | `1` |
| `MEMTOMEM_STM_OTLP__SCHEDULE_DELAY_MS` | 任意の OTLP エクスポート: スケジュールの遅延（ミリ秒） | `5000` |
| `MEMTOMEM_STM_OTLP__TIMEOUT_SECONDS` | 任意の OTLP エクスポート: タイムアウト（秒） | `10` |
| `MEMTOMEM_STM_PARENT_LIVENESS_GRACE_SECONDS` | 親プロセスの生存確認の猶予期間（秒） | `900` |
| `MEMTOMEM_STM_PARENT_LIVENESS_POLL_SECONDS` | 親プロセスの生存確認のポーリング間隔。0 でポーリングを無効にする | `0` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM` | 任意の LLM による抽出の設定。null でこの上書きを無効にする | `null` |
| `MEMTOMEM_STM_PROXY__MAX_UPSTREAM_BYTES` | メタデータ、テキスト以外の内容、エラーの内容を含む、デコード後の圧縮形式 JSON の応答の上限。通信量や最大メモリ使用量の上限ではない | `41943040` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_CACHE_SIZE` | 埋め込みによる関連度のキャッシュの項目数の上限 | `256` |
| `MEMTOMEM_STM_TEARDOWN_WATCHDOG_SECONDS` | 終了時のウォッチドッグの期限（秒） | `60` |

キャッシュのキーは、長さを前置したキーの区切り方と Unicode のシリアライズを使います。キャッシュした応答を上流の接続設定に結び付け、データベースの `.key` ファイルを各行の鍵に使います。古いキャッシュの行は初期化時に破棄されるため、0.7.9 にアップグレードした後、キャッシュは一度だけ空になります。これは LTM のメモリの削除とは別のものです。
