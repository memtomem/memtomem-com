---
title: ローカルファーストとプライバシー
description: どのデータが手元に残るか、秘密情報をどう保護するか、どの設定で外部通信が発生するかを確認できます。
---

既定では、メモリと検索インデックスを手元のコンピューターに保存します。メモリの内容が送信されるのは、リモートの埋め込み / LLM / リランクのプロバイダー、リモートの MCP/LTM 接続、webhook、Toolgraph サーバー、Langfuse トレースなど、自分で設定した経路だけです。ONNX でローカル推論を行う場合も、モデルファイルのダウンロードにはネットワークを使います（[モデルのダウンロード](#model-downloads)を参照）。

<a id="30-second-boundary-check"></a>
## 30 秒で確認する外部送信の有無

| 機能 | 初期設定 | データが外部に送信される条件 |
|---|---|---|
| SQLite ストレージ、BM25 検索、ローカルの ONNX 埋め込み / リランク | ローカル | 送信されません。ただし、自分でファイルを同期または公開した場合を除きます |
| MCP `stdio`、STM のキャッシュ / メトリクス、ループバックの Web UI | ローカル | 送信されません。ただし、自分で選んだ上流の MCP サーバーとの通信と、接続済みコレクションを指定した `collection_search` の呼び出しを除きます（ライブ検索コレクションの行を参照） |
| リモートの Ollama、OpenAI 互換の埋め込み / LLM、Cohere のリランク | 明示的に有効化 | 設定したエンドポイントに送信されます |
| リモートの MCP/LTM、webhook、Toolgraph、Langfuse | 明示的に有効化 | 各連携の設定に従って送信されます |
| ライブ検索コレクション（`mm collection`、`collection_search`；0.7.16） | 明示的に有効化、検索ごとに指定 | 送信されます。接続済みコレクションを検索で指定するたびに、クエリが Notion または Slack に送られます |
| `mm search --translate en` (0.7.16) | 明示的に有効化、検索ごとに指定 | 設定した LLM のエンドポイントがリモートの場合は送信されます。クエリが翻訳のためにそのエンドポイントに送られます |

ライブ検索コレクションがクエリを送るのは、検索で接続済みコレクションを指定した場合だけです。Notion（`mcp.notion.com`）はワークスペースを、Slack（`slack.com/api`）はパブリックチャンネルのメッセージを検索します。接続時にもプロバイダーと通信します。Notion ではサインインと固定の確認検索 1 回（`memtomem connection check`）、Slack ではトークンの確認です。Notion のワークスペースの絞り込みが働かないと、ワークスペースに接続されたソースにクエリが届く可能性があります。memtomem は Notion の応答からこれを検出すると、可能な範囲で、再接続するまでその接続での以降の検索をブロックします（[`mm collection`](/ja/ltm/cli/#mm-collection) を参照）。コレクションの呼び出しは、memtomem 自体の検索履歴、キャッシュ、webhook を通りません。MCP クライアント、シェル、プロキシには、それぞれの履歴が残ります。`mm uninstall` を実行しても、接続用の認証情報は削除されません。

<a id="model-downloads"></a>
### モデルのダウンロード

[インストールスクリプト](/ja/guides/quickstart/#1-install)は、uv がない場合に GitHub から uv をダウンロードするほか、PyPI から memtomem とその依存パッケージを、uv を通じて Python 3.12 を、Hugging Face から検索モデルをダウンロードします。

ローカルの ONNX 埋め込みとリランクは手元のコンピューターで動作しますが、モデルファイルはネットワークから取得します。

- **バージョンを固定したモデル**: `fp32` の埋め込みモデル `intfloat/multilingual-e5-small` と `sentence-transformers/all-MiniLM-L6-v2`、および多言語リランカー `onnx-community/gte-multilingual-reranker-base`（0.7.17）は、Hugging Face の固定リビジョンから取得します。取得するのは fastembed が開くファイルだけで、実行時に使う各ファイルを SHA-256 ダイジェストと照合します（GTE リランカーのダウンロードには、照合しないモデルカードとライセンスのファイルも含まれます）。これらのモデルには、fastembed の代替 URL はありません。検証済みのキャッシュは Hub に接続せずに読み込まれ、`HF_HUB_OFFLINE=1` を指定すると何もダウンロードされません。GTE リランカーを読み込めない、または照合に失敗した場合は、ログに記録し、リランクなしで検索を続けます。
- **カタログのその他のモデル**（デフォルトの `rerank.model` である `Xenova/ms-marco-MiniLM-L-6-v2` を含む）: モデルが必要になった時点で Hugging Face のスナップショットがキャッシュにない場合、Hugging Face Hub からファイルをダウンロードします。失敗した場合、fastembed が独自のダウンロード URL を代わりに使うことがあります。この代替経路だけでキャッシュされたモデルには Hugging Face のスナップショットがないため、オンラインの間は読み込むたびに Hub からのダウンロードを試み、失敗した場合にだけ代替のコピーを使います。
- **ローカルのアーティファクト**: `embedding.onnx_variant` が `fp32` 以外の埋め込みモデルは、ダウンロードせずに、`embedding.onnx_artifact_path` にあるローカルでエクスポートしたアーティファクトを読み込みます。

取得するのはモデルのファイル（重み、トークナイザー、設定。GTE リランカーではモデルカードとライセンスのファイルも含む）だけで、メモリの内容は送信しません。memtomem は、これらのダウンロードで huggingface_hub のテレメトリを無効にします。

- fastembed のモデルは `~/.memtomem/cache/fastembed/` にキャッシュされます（macOS と Linux で memtomem がデフォルトのディレクトリを作成する場合、権限は `0700` です。既存のキャッシュは `chmod 700 ~/.memtomem/cache/fastembed` を実行するまで以前の権限のままで、独自に指定した `MEMTOMEM_FASTEMBED_CACHE` / `FASTEMBED_CACHE_PATH` のパスや Windows の権限は変わりません）。キャッシュの場所は `MEMTOMEM_FASTEMBED_CACHE`（先に確認）または `FASTEMBED_CACHE_PATH` で変更できます。memtomem が `.env` ファイルから適用するのは `MEMTOMEM_*` のキーだけなので、`FASTEMBED_CACHE_PATH` はシェルの環境かクライアントの `env` で設定してください。`rerank.provider=local`（sentence-transformers）は、デフォルトの Hugging Face キャッシュを使います。
- オンラインの間に `mm warmup` を実行すると、設定済みのローカルモデルを事前にダウンロードして読み込めます。
- キーワード検索のみのモード（`embedding.provider=none`、Minimal プリセット）では、埋め込みモデルをダウンロードしません。

すべてをローカルで完結させるには、Minimal、またはローカルの ONNX（モデルファイルのダウンロードあり。[モデルのダウンロード](#model-downloads)を参照）を使い、Web UI とデーモンはループバックのままにし、任意のリモートプロバイダーは設定しないでください。

<a id="local-first-defaults"></a>
## 初期設定での保存先と通信

- **ストレージ** — デフォルトのストアはローカルの SQLite（`~/.memtomem/`）です。MCP の stdio 接続はネットワークポートを公開せず、`mm web` はデフォルトでループバックにバインドします。
- **埋め込み** — キーワード検索のみのモードでは、埋め込みサービスは不要です。組み込みの ONNX（fastembed）プロバイダーは推論をローカルで実行し、モデルファイルを[モデルのダウンロード](#model-downloads)のとおりに取得します。Ollama と OpenAI 互換のプロバイダーは、設定した場合のみ使われます。
- **リランク** — リランクを有効にした場合、デフォルトのプロバイダーはローカルの ONNX（fastembed）で、外部 API は不要です。
- **ONNX Runtime のテレメトリ** — 公式の ONNX Runtime ビルドは、1.29 以降、Linux と macOS ではデフォルトで Microsoft にテレメトリを送信します。memtomem 0.6.8 以降では、パッケージのインポート時に `ORT_DISABLE_TELEMETRY=1` が設定されるため、サーバー、`mm` CLI、Web UI はすべてテレメトリが無効の状態で動作します。環境にすでに値がある場合は変更しません。送信を許可するには、自分で `ORT_DISABLE_TELEMETRY=0` を設定してください。memtomem 0.8.1 に固定された Claude Code、Codex、OpenCode、[Antigravity CLI](/ja/guides/connect-ai-client/#antigravity-cli-plugin)、[Cursor](/ja/guides/connect-ai-client/#cursor-plugin) のプラグインと、0.8.1 のコミットでインストールした [Hermes プラグイン](/ja/guides/connect-ai-client/#hermes-agent)も、サーバーの起動時にテレメトリを無効にします。Hermes のカタログに現在指定されているコミットでも無効になります。0.6.8 より古いサーバーはインポート時に設定しないため、そのリリースを起動する手動のエントリでは、エントリで変数を設定しない限りテレメトリが有効になります。memtomem をインポートする前に `onnxruntime` を初期化するプログラムには適用されません。Windows では、ONNX Runtime はこの変数を読み取らずに ETW イベントを出力しますが、Windows がそれを記録するのはトレースセッションの収集中だけです。
- **STM プロキシ** — デフォルトのクライアント接続は stdio です。応答キャッシュ、メトリクス、フィードバックは、`~/.memtomem/` 配下の SQLite ファイルに保存されます。上流の MCP サーバーやリモートの LTM との通信先は、それぞれの接続設定で確認してください。
- **アカウント不要** — ログインも登録もなしで動作します。
- **設定によって外部と通信する機能** — OpenAI 互換の埋め込み、Cohere のリランク、ループバック以外の Ollama、外部の圧縮 / 抽出用 LLM、リモートの MCP/LTM、webhook、Toolgraph、Langfuse は、設定したエンドポイントにデータを送信することがあります。`mm init` と `mm status` で、埋め込み、LLM、リランカーの接続先を確認できます。STM が外部の LLM を使う場合、`privacy_scan_enabled`（デフォルトで有効）が呼び出しの前に認証情報を確認し、検出した場合はローカル処理に切り替えます。無効にすると上流の応答がスキャンされずに送信され、送信先が外部の場合は起動時に警告が表示されます。埋め込みによる関連度の評価には、専用の `relevance_scorer.privacy_scan_enabled`（デフォルトで有効）があります。検出した場合、その回は BM25 で順位付けし、何も送信しません。

<a id="filesystem-protection"></a>
## ファイルシステムの保護

データディレクトリ（`~/.memtomem/`）は `0o700` の権限で作成され、その中のファイルは `0o600`（所有者だけが読み書き可能）で書き込まれます。これとは別に、サーバーの pid / ロックファイルを置くランタイムディレクトリ（`$XDG_RUNTIME_DIR/memtomem` または `/tmp/memtomem-<uid>`）は `0o700` で作成されます。グループやその他のユーザーのアクセスが許可されたままになっている場合、起動時に使用を拒否します。

<a id="secret-protection"></a>
## 秘密情報の保護

memtomem は、認証情報やトークン、キーに似た文字列を複数の段階で検出し、ストアへの保存や、より広い範囲での共有を防ぎます。

- **LTM の書き込み時の秘密情報ガード** — LTM の書き込み経路は、保存前に 26 種類の秘密情報パターンを確認します。URL に含まれるパスワード、`Authorization: Bearer` ヘッダー、`*_TOKEN=` / `*_SECRET=` の代入も対象です。エントリのタイトルとタグ、および JSON 形式のエスケープ（`\"`、`\n`、`\t`、`\uXXXX`）を復元したテキストも確認します。トークンのパターンは ASCII の単語境界（`[A-Za-z0-9_]`）を使うため、ハングル（韓国語の助詞を含む）、かな、漢字に直接隣接するトークンや、アクセント付きラテン文字の後に続くトークンも検出して拒否します。保存済みのノートは自動的には再スキャンされません。階層ごとに、`mm mem rescan --scope <tier>`（保存済みのメモリのチャンク）と `mm context rescan --scope <tier>`（Context Gateway のアーティファクト）で確認してください。それぞれ自分のストアだけを対象とします。
- **STM の機密内容の検出** — 認証情報のパターン（`sk-…`、`ghp_…`、AWS の `AKIA…`、JWT、秘密鍵など。ハングル、かな、漢字、アクセント付きラテン文字に直接隣接する認証情報を含む）を含む応答は、応答キャッシュと選択テレメトリから除外されます。`exposure.profile=strict` では、メタデータが認証情報のパターンに一致する上流ツールは `sensitive_metadata` として公開されません（メールアドレスだけでは非公開になりません）。`otlp.endpoint` は、`otlp.enabled=false` の場合でも認証情報のパターンと照合されます。外部 LLM による圧縮では、プライバシースキャンで検出されるとローカルの切り詰めに切り替わります。`stm_compression_feedback` の報告では、プライバシースキャンが `missing` のテキストに機密情報を検出した場合、テキストの代わりに置き換え用の文字列を保存します。付属の STM ランタイムは、応答を LTM に書き込みません。
- **STM のエラーテキストの要約** — 例外メッセージには、URL のクエリ、引数、ヘッダーの一部が含まれることがあるため、STM は保存も表示もしません。
  - **例外が発生した呼び出し**: プロキシした呼び出しで例外が発生すると、MCP クライアントが受け取るエラー、`proxy_metrics.error_message`、`stm_proxy_health` の `startup connect failed` 行、`extract_error` / `index_error` 列、実行時のログには、例外の種類（`ConnectError`、`HTTP 401 (HTTPStatusError)`）が記録されます。
  - **上流の `isError` の結果**: 変更されずにクライアントに届きます。保存される行だけが `upstream isError (<n> chars)` に要約されます。
  - **残る内容**: STM 自体が作成する失敗（サーキットブレーカーの作動、大きすぎる応答、ポリシーによる拒否）のメッセージは残ります。ログに記録されるトレースバックには、フレームと各例外のクラスが残り、メッセージは `[message withheld]` に置き換わります。`MEMTOMEM_STM_LOG_EXCEPTION_TEXT=true` を設定すると、サーバーとデーモンのログに全文が戻ります（起動時に読み込み）。フックと、設定の失敗を示す stderr の行では、常に伏せられます。`memtomem_stm` 以外のロガーの WARNING 未満の記録は、`MEMTOMEM_STM_LOG_DEPENDENCIES` を設定しない限りログに残りません。
- **インデックス化での認証情報の除外** — LTM のインデックス化には、組み込みの認証情報の除外リスト（`oauth_creds.json`、`credentials*`、`id_rsa*`、`*.pem`、`*.key`、`.ssh/**` など）が適用されます。ユーザーの `!negation` パターンで、これらを有効に戻すことはできません。
- **共有時の再スキャン** — `mem_agent_share` がメモリをより広い名前空間にコピーするとき、秘匿化ガードが内容を再スキャンし、秘密情報に見える内容の共有をブロックします。
- **Context Gateway** — `project_shared` 階層（Git で追跡）への書き込みや移動は、秘密情報を検出すると必ず拒否され、`--force` で回避することはできません（Git の履歴は永続的なため）。`user` と `project_local` の階層では、確認後に許可できます。ただし設定の同期は例外です。正本の `.memtomem/settings.json` は Git で追跡されるため、認証情報を含む場合はどの階層でも拒否されます。

<a id="query-privacy-stm-surfacing"></a>
## クエリのプライバシー（STM の関連メモリの提示）

STM は、各ツール呼び出しからクエリを抽出して LTM を検索します。このクエリのテキストをどう保持するかは設定できます。

- `MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT=false` — 生のテキストの代わりに、フィードバックデータベースの鍵を使った `hmac-sha256:<16-hex>` ダイジェストを保存します（0.7.9 より前に書き込まれた行は `sha256:` のダイジェストのままです）。`surface` webhook の `query` も、同じダイジェストを送信します。
- `MEMTOMEM_STM_SURFACING__QUERY_RETENTION_DAYS`（デフォルトは `30`）— フィードバック DB に残っている生のクエリテキストを、指定した日数の後に消去します。
- **機密性のあるクエリのスキップ（`sensitive_query`）** — クエリ（または、クエリの元になった生の引数やテンプレート）が認証情報やメールアドレスのパターンに一致する呼び出しは、LTM に送る前にスキップされます。ハングル、かな、漢字、アクセント付きラテン文字に隣接する認証情報や、助詞が続くメールアドレスも対象です。ダイジェストでの検索は行われず、Pinned Context を含めて何も届かず、`surfacing_events` の行も `surface` webhook も作成されません。`opportunities_enabled=true` の場合に、機会の記録（`outcome="sensitive_query"`）だけが残ります。この確認を無効にする設定はありません。ただし、テンプレートを設定していないツールでエージェントが問題のない `context_query` / `_context_query` を渡した場合は、別の引数に秘密情報があっても関連メモリが提示されます。
- **自動提示の判定ログ** — 自動提示の処理に入った呼び出しごとに、結果と引数の特徴（引数の数、パスの深さ、一般的なファイル拡張子）を記録します。キーや値は記録しません。無効にするには `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_ENABLED=false` を設定します。
- **呼び出しの識別子** — 自動提示のイベントには、ホストの `tool_use_id`、セッション ID、エージェント ID が保存されますが、作業ディレクトリ（`cwd`）は保存されません。届けたメモリは、パスとプレビューテキストの鍵付きハッシュとしてだけ記録されます。
- **書き込みツールのスキップ** — 状態を変更する上流ツールでは、関連メモリの自動提示が自動的に無効になります。

<a id="no-lock-in"></a>
## ロックインなし

STM は既存の MCP サーバーを取り込んでプロキシし、この変更は元に戻せます。`mms eject` は、取り込んだサーバーをホストの元の MCP クライアント設定に復元し、復元を検証した後にだけ STM のエントリを削除します。

<a id="trust-boundary--best-practices"></a>
## 信頼の境界とベストプラクティス

- STM は、ローカルの AI クライアントと、自分で設定した上流の MCP サーバーを信頼します。**信頼できる上流サーバーだけをプロキシしてください。**
- 任意の自動提示デーモンはループバック（`127.0.0.1`）にバインドし、起動ごとに生成するランダムなトークンで認証します。`MEMTOMEM_STM_DAEMON__HOST` にループバック以外のアドレスを指定しないでください。
- LTM の Web UI（`mm web`）はデフォルトで `127.0.0.1` にバインドし、`--trusted-origin <hostname>` で明示的に許可しない限り、ブラウザからのクロスオリジンの `/api/*` リクエスト（`GET` と書き込み）を `403` で拒否します。
- 脆弱性は、公開の issue ではなく、[GitHub のセキュリティアドバイザリ](https://github.com/memtomem/memtomem/security/advisories/new)または contact@dapada.co.kr に報告してください。

<a id="related"></a>
## 関連ページ

- [LTM の環境変数](/ja/ltm/configuration/)と [STM の環境変数](/ja/stm/configuration/) — プライバシーに関するすべての設定
- [関連メモリの自動提示](/ja/stm/surfacing/) — クエリのプライバシーと提示の条件
- [Context Gateway](/ja/ltm/context-gateway/) — 階層ごとの秘密情報のブロック
- [マルチエージェント連携](/ja/ltm/multi-agent/) — 共有時の秘匿化
