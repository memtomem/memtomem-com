---
title: LTM の CLI リファレンス
description: memtomem LTM サーバーを管理する mm CLI のコマンドです。
---

`mm` コマンドは `memtomem` パッケージに含まれています。初期設定、検索、インデックス作成、セッションの記録、プロジェクト間のコンテキスト同期に使います。コマンド一覧は `mm --help`、インストール済みのバージョンは `mm --version` または `mm version` で確認できます。

> このページは memtomem v0.8.1 を対象としています。コマンドを機能別に分けていますが、全体で 1 つのリファレンスです。上から順に参照してください。

<a id="complete-command-index"></a>
## 全コマンドの一覧

現在のトップレベルのコマンドをすべて掲載しています。作業別の詳しい手順は下で説明します。インストール済みの 0.8.1 が受け付けるオプションの型は、`mm <command> --help` で確認してください。

| グループ | コマンド |
|---|---|
| セットアップ / データ | `init`, `setup`, `config`, `add`, `index`, `ingest`, `mem`, `memory` |
| 検索 / UI | `search`, `recall`, `why`, `collection`, `tags`, `pinned`, `shell`, `web`, `serve` |
| ランタイムのコンテキスト | `context`, `wiki`, `sync-doctor` |
| 連携 | `session`, `activity`, `agent`, `review` |
| 評価 / 運用 | `status`, `doctor`, `quality`, `warmup`, `watchdog`, `schedule`, `daemon` |
| ライフサイクル | `gc`, `embedding-reset`, `purge`, `reset`, `upgrade`, `uninstall`, `version` |

コマンドグループのすべてのサブコマンドを、次に示します。

| グループ | サブコマンド |
|---|---|
| `activity` | `log` |
| `agent` | `debug-resolve`, `list`, `migrate`, `register`, `search`, `share` |
| `collection` | `connect`, `disconnect`, `list`, `search` |
| `config` | `set`, `show`, `unset` |
| `context` | `adopt`, `copy`, `detect`, `diff`, `export`, `generate`, `import`, `init`, `install`, `memory-migrate`, `migrate`, `move`, `projects`, `pull`, `rescan`, `seed-validation`, `settings-copy`, `settings-doctor`, `settings-migrate`, `status`, `sync`, `update`, `version` |
| `context projects` | `add`, `list`, `pause`, `remove`, `resume` |
| `context version` | `create`, `delete-label`, `enable`, `list`, `promote` |
| `daemon` | `status`, `stop` |
| `gc` | `orphan-projects`, `orphan-sources` |
| `ingest` | `claude-memory`, `codex-memory`, `gemini-memory` |
| `mem` | `doctor`, `init`, `migrate-headers`, `rescan`, `rescan-files` |
| `memory` | `doctor`, `init`, `migrate-headers`, `rescan`, `rescan-files`, `verify` |
| `pinned` | `compose`, `delete`, `get`, `list`, `set` |
| `quality` | `cases`, `compare`, `experiment`, `export`, `gate`, `import`, `promote`, `replay`, `show`, `status` |
| `review` | `approve`, `evidence`, `list`, `recover`, `reject`, `scan`, `show` |
| `schedule` | `add`, `delete`, `list`, `run-now` |
| `session` | `end`, `events`, `list`, `start`, `wrap` |
| `tags` | `delete`, `list`, `merge`, `rename` |
| `watchdog` | `history`, `run`, `status` |
| `web` | `status`, `stop` |
| `wiki` | `agent`, `command`, `init`, `list`, `pull`, `push`, `remote`, `skill` |
| `wiki agent/command/skill` | `commit`, `diff`, `lint`, `new`, `override`, `promote` |

`mm web` だけを実行すると UI を起動し、`status` と `stop` でそれを管理します。

<a id="additional-diagnostics-and-review"></a>
## その他の診断とレビュー

```bash
mm doctor --json
mm doctor --mcp-client claude
mm doctor --mcp-client claude --reconcile keep-manual
mm doctor --mcp-client claude --reconcile keep-manual --apply
mm agent debug-resolve --agent-id alice
mm review evidence CANDIDATE_ID --top-k 5
mm context seed-validation --help
mm context version --help
mm context settings-doctor --json
```

`doctor` は、実行時の設定を診断し、このコンピューター上の memtomem サーバーのプロセスを一覧表示します。`--mcp-client claude`、`agy`、`codex` を指定すると、代わりに登録を確認します。MCP の手動登録とそのクライアントの memtomem プラグインの併用で、サーバーが 2 つ起動するかどうかを調べます（`--claude-mcp` は Claude の確認の別名として残っています）。このモードの終了コードは、問題がなければ `0`、重複の可能性があれば `1`、確認が完了しなければ `2` です。`--reconcile keep-manual` は、手動登録とプラグインのスキルを残し、プラグインに付属するサーバーを無効にします。`--reconcile keep-plugin` は、代わりに手動で登録したエントリを削除します。どちらもデフォルトでは変更内容をプレビューするだけです。修正案が有効でも終了コード `1` で終わることがあります。`--apply` を付けると変更を適用します。元のファイルと同じディレクトリに `<filename>.mm-backup-*` として本人だけが読める権限でバックアップし（認証情報が含まれることがあります）、元のファイル 1 つをアトミックに置き換え、もう一度確認します。Claude の設定を編集する前に、すべての Claude セッションを閉じてください。プラグインの更新や再インストールで付属のサーバーが元に戻ることがあるため、その後も確認をやり直してください。形式の正しくない設定、ほかの設定に隠れた設定、複数の手動登録、管理対象のポリシーは、手動での確認が必要なものとして報告し、編集しません。`agent debug-resolve` は、検索のスコープを説明します。`review evidence` は、候補をインデックス化済みのメモリと比べますが、承認は行いません。BM25 だけのストアや、ベクトルのないストアでは、根拠を使えないと報告されることがあります。`seed-validation` は検証用のコンテキストのアセットを書き込むため、実行する前にヘルプを確認してください。`settings-doctor --json` は、`duplicates`、`malformed`、`incomplete`、`advisory`、`clean` のうち最も優先度の高い `status` を報告します。`advisory` は、別のコンピューターでは動作しない可能性のあるフックのコマンドだけが見つかったことを、`clean` は、どの項目にも問題がないことを示します。`duplicates` と `malformed` は終了コード 1、それ以外は 0 で終わります。そのため、`clean` だけを合格とするスクリプトでは、`advisory` も受け入れるか、検出結果を読み取ってください。memtomem が検索できないディレクトリにある設定ファイルは、スキップして `unreadable` として表示します。重複も形式が不正なマッチャー もなければ、状態は `incomplete` になります。

0.8.0 以降、`mm doctor` は Claude のユーザー設定とローカル設定、`./.mcp.json`、Kimi Code、Codex に手動で登録した memtomem エントリも確認します。`MEMTOMEM_EXTRA_TOOLS` に `mem_update_coverage` がないエントリには、追加する行を示す `mcp-update-coverage` の警告が付くため、`--json` が `"status": "warn"` を報告することがあります。終了コードは変わりません。

memtomem の Claude プラグインがローカルディレクトリのマーケットプレイスからインストールされている場合や、`known_marketplaces.json` を読み込めない場合、`mm doctor --mcp-client claude` は終了コード `2` で終わり、`--reconcile` を拒否します。`mm init --mcp claude` も終了コード `2` で終わります。

<a id="setup"></a>
## セットアップ

v0.8.1 では、`-y` は受け付けられますが無視されます。スクリプトでは `--non-interactive` を明示的に渡してください。埋め込みのリセット後に検索を復元するには、[`mm init`](#mm-init) の復旧手順の 3 に従ってください。

### `mm init`

対話形式のセットアップウィザードを実行します。埋め込みプロバイダー、データベースのパス、トークナイザー、リランカー、デフォルトの名前空間を設定します。

セットアップウィザードでは、最初に**プリセットの選択**（Minimal / English (Recommended) / Korean-optimized）が表示されます。プリセットは、埋め込み、トークナイザー、名前空間のデフォルト値をまとめて適用します。Enter を押すと、その環境で完了できるものが選ばれます。`onnx` extra を読み込めない場合、プリセットのデフォルトは Minimal になり、`PATH` に `claude` CLI がない場合、MCP 登録のデフォルトは Skip になります（0.7.8）。リモートの推論エンドポイントを設定すると、メモリのテキストとクエリがそのエンドポイントに送られるという注意が表示されます（0.7.6）。リランカーを有効にするプリセットはありません。`mm config set rerank.enabled true` またはウィザードの Advanced のリランカーの手順で追加してください。0.8.1 以降、`claude` CLI が `PATH` にあれば、接続の手順のデフォルトは Claude Code プラグインです。スクリプトでは `--mcp plugin` で選びます。最後に、見つかったノートをインデックス化するかどうかを尋ね、ノートがない場合は最初のノートを書き込むかどうかを尋ねます。`--non-interactive` では何もインデックス化しません。

セマンティック検索のモデルをダウンロードできない場合、`mm init` はキーワード検索を設定し、後でセマンティック検索を有効にするコマンドを表示します。ストアにすでにベクトルがある場合は、設定を変更せずに停止します（0.8.1）。環境変数で指定したモデルと、量子化された ONNX モデルは確認しません。

プリセットを指定して `mm init` をもう一度実行しても、`config.json` の既存の `rerank` セクションは変わりません。0.8.1 以降は、ONNX のプリセットや `--provider onnx` を指定した場合も、`--model` で別のモデルを指定しない限り、設定済みの ONNX モデルが維持されます。確認なしで実行するには `--preset <name> --non-interactive` を、10 段階のすべての手順を実行するには `--advanced` を渡します。

```bash
mm init                              # interactive setup with preset picker
mm init --non-interactive            # auto-accept; behaves as `--preset minimal --non-interactive`
mm init --preset korean --non-interactive   # apply Korean preset non-interactively
mm init --preset english --non-interactive   # English preset, no prompts
mm init --advanced                   # skip picker, run full 10-step wizard
mm init --fresh                      # bulk-clean accumulated config, then re-run wizard
```

選択画面、`--preset`、`--non-interactive` のいずれかでプリセットを適用すると、`~/.memtomem/config.json` の `storage.sqlite_path` がデフォルトの `~/.memtomem/memtomem.db` に戻ります。ストアが別の場所にある場合は、同じコマンドで `--db-path <db-file>` を渡してください。設定を書き込んだ後、そのパスにデータベースがある場合、`mm init` は新しい設定と埋め込みが一致するかを確認します。一致しない場合は、次の順序で復旧してください。

1. 有効な設定を確認します。`MEMTOMEM_STORAGE__SQLITE_PATH` や `MEMTOMEM_EMBEDDING__PROVIDER` などの環境変数は、実行時に `~/.memtomem/config.json` より優先されます。下のコマンドを実行する前に、`mm config show` に、`mm init` が確認したデータベースの `sqlite_path` と、`mm init` が設定した埋め込みの `provider`、`model`、`dimension` が表示されることを確認し、異なる上書きがあれば修正してください。
2. ベクトルインデックス（`chunks_vec`）を新しい設定に合わせてリセットします。対話形式のウィザードは、設定を保存した直後、MCP サーバーを登録する前に、その場でリセットするか尋ね、削除されるベクトルの数を表示します。断った場合や `--non-interactive` で実行した場合は、`mm embedding-reset --mode apply-current` を実行して確認に応じます（スクリプトでは `--yes` で確認を省略できます）。リセットしても chunks テーブルは残り、ベクトルが削除されます。0.8.0 以降は、ウィザードのリセットで保存済みの埋め込みの方針も更新されるため、その後のリセットは不要です。0.7.18 以前のウィザードでリセットした場合は、`mm embedding-reset` を実行し、まだ一致しないと報告されたら `mm embedding-reset --mode apply-current` を実行してください。
3. 検索を復元します。新しい設定で埋め込みを使う場合は、インデックス化していたファイルまたはディレクトリごとに `mm index --force <source-path>` を実行します。キーワード検索だけの Minimal プリセットにリセットした場合は、復元するベクトルがないため、強制的な再インデックス化は不要です。プリセットの変更でトークナイザーも変わった場合は、下の説明に従ってキーワードインデックスを確認してください。

プリセットを変更すると、キーワード検索のトークナイザー（`search.tokenizer`）も変わることがあります。Korean-optimized は `kiwipiepy`、Minimal と English は `unicode61` を使います。0.8.0 以降の `mm init` は、トークナイザーまたは選択したデータベースが変わると、埋め込みの不一致の有無に関係なく、使用中のデータベースのキーワード（全文検索）インデックスを再構築します。0.8.1 以降は、別のトークナイザーがインデックスを書き込んだという記録がストアにある場合も再構築します。完了したと表示されれば、別のコマンドは不要です。

`mm init` が再構築の失敗や別のトークナイザーへの切り替えを知らせた場合、または 0.7.18 以前でトークナイザーを変更した場合は、手動で再構築します。まず、`mm config show` に、使っているデータベースの `sqlite_path` と新しい `search.tokenizer` が表示されることを確認し、異なる上書きがあれば修正してください。その後、新しいトークナイザーを指定して `mm config set search.tokenizer <tokenizer>` を実行します（`kiwipiepy` の場合は `korean` extra が必要です）。値がすでに設定されている場合でも、保存済みのすべてのチャンクからそのデータベースのキーワードインデックスを再構築し、使ったトークナイザーを表示します。`mm init` が埋め込みの不一致を報告した場合は、手順 2 の後に実行してください。Minimal のストアを、埋め込みを使うプリセットに切り替えた場合、リセットするまで再構築のためにストアを開けません。このとき `mm init` は、2 つのコマンドを実行順に表示します。手順 3 の強制的な再インデックス化では、対象にしたソースのチャンクだけが新しいトークナイザーで処理されます。新しいトークナイザーで検索するには、すでに動作している memtomem サーバーを再起動してください。

`--fresh` は、ウィザードで変更していない標準の設定を、組み込みのデフォルト値に戻します。独自のキー、認証情報、エンドポイント、ユーザーが編集したリストは残ります。0.8.1 以降は、書き込み保護の設定も残り、ONNX を選択して別のモデルを指定しなければ、設定済みの ONNX モデルも残ります。設定ファイルが正常であれば、バックアップを作成するのは、実際にキーを削除する場合だけです。

### `mm setup`

インストールしたパッケージを、質問なしで検索できる状態にします（0.8.1）。ストアを作成し、見つけた Claude Code と Codex のメモリファイルをインデックス化するか、最初のノートを 1 つ書き込みます。続いて、このコンピューターのコーディングエージェントを接続し、最後に実際の検索で確認します。この検索で何も見つからない場合は、終了コード 1 で終わります。

```bash
mm setup                             # store, memories, agents, check
mm setup --preset minimal            # keyword search, no model download
mm setup --no-agents                 # leave agent settings alone
mm setup --undo                      # remove the entries it added to agent settings
```

既存のストアの設定は変わらず、すでに memtomem が接続されているエージェントも変更しません。エージェント自身のコマンドで接続した場合、`--undo` は実行するコマンドを表示します。設定を自分で選ぶには `mm init` を使います。

<a id="running-the-mcp-server"></a>
### MCP サーバーの実行

memtomem の MCP サーバーは、コンソールスクリプト `memtomem-server` として提供されます。通常は手動で起動する必要はなく、MCP クライアント（Claude Desktop、Claude Code、Cursor など）が設定ファイルに従って自動的に起動します。クライアントごとの登録手順は、[AI クライアントを接続](/ja/guides/connect-ai-client/)を参照してください。

サーバーが公開するツールを絞り込むには、クライアントの MCP 設定で `MEMTOMEM_TOOL_MODE`（`core` / `standard` / `full`）を指定します。デフォルトは `core`（コアツール 8 個と `mem_do` ルーターの、合計 9 個）です。`full` は、非推奨の別名を除く現在の 98 個のツールを公開します。モードとツールの一覧は [MCP ツール](/ja/ltm/mcp-tools/)を参照してください。

v0.1.25 以降、MCP のハンドシェイクだけでは `~/.memtomem/memtomem.db` は作成されません。DB は最初のツールの呼び出しで開かれます。サーバーの pid/flock ファイルは `$XDG_RUNTIME_DIR/memtomem/server.pid`（この変数がないプラットフォームでは `$TMPDIR/memtomem-$UID/`）に移りました。接続してもツールを呼び出さないクライアントは、ホームディレクトリを変更しません。

<a id="shared-daemon"></a>
#### 共有デーモン

`memtomem-server --shared NAME`（0.7.11、POSIX、明示的に有効化）を使うと、複数のクライアントのセッションが 1 つのエンジンを共有できます。`NAME` を最初に要求したセッションがバックグラウンドのデーモンを起動し、同じ名前を要求する後続のセッションがそれに参加します。各クライアントの `memtomem-server` は、デーモンとの間でメッセージを受け渡すだけになります。クライアントがすでに使っている起動引数に、このオプションを追加してください。`mm serve` を起動するクライアントでは、`mm serve --shared NAME` でも同じことができます。`--shared` は stdio 専用です。指定しなければ、何も変わりません。

セッションが参加できるのは、`.env` を適用した後の `MEMTOMEM_*` と `LANGFUSE_*` の変数（名前、値、順序）、ツールモードと追加ツール、`HOME`、ストアのパス、インストール済みのパッケージがデーモンと一致する場合だけです。一致しないセッション、設定に相対パスを使うセッション、共有できないストアを使うセッション、Windows で動作するセッションには、独立したサーバーが使われ、`mem_status` に `Shared daemon: NAME not joined (<reason>)` と表示されます。参加したセッションは、デーモンの実行中の設定を使います。セッションがない状態が 600 秒続くと、デーモンは終了します。`memtomem-server --daemon NAME [--idle-timeout S]` は、そのシェルの環境でデーモンをフォアグラウンドで実行し、`--idle-timeout 0` を付けると動作し続けます。

```bash
mm daemon status              # every daemon; exit 0 if one runs (or cannot be verified), 3 if none, 1 if they cannot be listed
mm daemon status main --json  # {"daemons": [...], "count": N}
mm daemon stop main           # SIGTERM, then SIGKILL if still running after --grace seconds (default 5)
mm daemon stop                # every running daemon
```

0.7.17 以降、`mm daemon stop`（`mm web stop` と `mm upgrade` も同様）は、pid ファイルに記録された開始トークンを OS がまだ報告している場合にだけ、デーモンにシグナルを送ります。0.7.16 以前が起動したデーモンにはトークンの記録がないため、シグナルを送らずに拒否します（[アップグレード時の確認](#mm-upgrade)を参照）。デーモンを停止するか、デーモンが異常終了すると、接続しているすべてのセッションが終了します。各セッションの `memtomem-server` は終了コード 1 で終わり、クライアントが新しく起動するか、再接続や再起動が必要かは、クライアントによって異なります。`mm doctor` には `shared-daemons` の確認が追加されます。参加できない理由、一致が必要な項目、制限は、上流リポジトリの[共有デーモンガイド](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/shared-daemon.md)にあります。

### `mm config show / set / unset`

`mm config show` は、API キーを伏せて現在の設定を表示します。`--json`（または `--format json`）は、設定全体を機械で読み取れる JSON で出力します。`mm config set <key> <value>` は、組み込みのデフォルト値に対するユーザーの上書きを書き込みます。`mm config unset <keys...>` はその上書きを削除し、フィールドを組み込みのデフォルト値（または `config.d/*.json` から決まる値）に戻します。

```bash
mm config show                       # human-readable table
mm config show --json                # JSON for scripting
mm config set search.default_top_k 20
mm config set rerank.model bge-reranker-base
mm config unset indexing.memory_dirs
mm config unset rerank.model search.default_top_k
```

`mm config unset` は繰り返し実行しても安全で、存在しないキーを削除しても何も起こりません。`indexing.memory_dirs` に残った別のコンピューターの古いパスや、`config.d` の設定を隠している単独のフィールドを消去するのに便利です。

<a id="search--recall"></a>
## 検索と参照

### `mm search <query>`

コマンドラインから知識ベースを検索します。

```bash
mm search "how does the auth middleware work"
mm search "deployment config" --namespace project-x --top-k 5
mm search "캐시 무효화" --translate en   # also search the English translation (CLI only)
```

`--top-k` / `-k` は結果の件数の上限です（デフォルト 10）。ほかのフィルターには、`--source-filter` / `-s`、`--tag-filter` / `-t`、`--namespace` / `-n`、`--as-of`（時点の指定、`YYYY-MM-DD` / `YYYY-QN`）、`--format`（`table` / `json` / `plain` / `context` / `smart`）があり、`--json` は `--format json` の短縮形です。JSON の行では、`content` にチャンク全体が、`content_preview` に最初の 200 文字が入ります。

`--translate en`（0.7.16）を付けると、設定済みの LLM でクエリを英語に翻訳したものも、同じフィルターで検索します。その検索で結果が見つかった場合は、Reciprocal Rank Fusion で 2 つの順位を統合します。クエリは設定済みの LLM エンドポイントに送られ、エンドポイントがリモートの場合はコンピューターの外に出ます（[プライバシー](/ja/guides/privacy/)を参照）。LLM がない場合や、翻訳が失敗、タイムアウト（`MEMTOMEM_LLM__TIMEOUT`）、または空だった場合は、警告を表示し、元のクエリの結果を示します。大文字と小文字、空白の違いを除いて元のクエリと同じ翻訳は、もう一度検索しません。検索履歴には、元の検索だけが記録されます。このオプションは `mm search` 専用で、`mem_search` にはありません。

### `mm why <question>`

コードがそうなっている理由を探します（0.8.1）。メモリを検索した後、メッセージが質問に一致するコミットを最大 3 つ引用します。リポジトリの中で実行してください。`mm init` の前は、Git の履歴だけから答えます。

```bash
mm why "why does the loader read its settings first"
mm why "what breaks if I drop the retry in fetch" --format context   # Markdown for a prompt
```

履歴は単語で検索するため、関数、ファイル、オプション、エラーの名前を質問に含めてください。コミットメッセージは書かれた時点の事実を示すものなので、現在のコードと照らし合わせてください。このコマンドが読み取る内容と保存する内容は、[Ask why](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/why.md) にまとめられています。

### `mm collection`

ライブ検索コレクション（0.7.16）は、ローカルのインデックスの代わりに、接続したアプリを 1 つ直接検索します。対象は Notion（自分のワークスペース）または Slack（公開チャンネルのメッセージ）です。macOS と Linux では、CLI と MCP サーバーのどちらでも、これを実行するすべての環境に `collections` extra をインストールしてください（`[all]` に含まれています）。Windows では、memtomem がすでにインストールする `pywin32` を通して資格情報マネージャーを使います。プラグインに付属する MCP サーバーには、この extra は含まれていません。[ライブ検索コレクション](/ja/ltm/mcp-tools/#live-search-collections)を参照してください。認証情報は、OS の認証情報ストア（macOS のキーチェーン、Windows の資格情報マネージャー、またはログインキーリングのロックを解除した Linux の Secret Service）に、プロバイダーごとに 1 アカウント分保存されます。

```bash
mm collection connect notion          # browser sign-in (PKCE) from a terminal
mm collection connect slack           # paste a user OAuth token with search:read.public
mm collection list --json
mm collection search notion "deployment checklist"
mm collection search slack "release approval" --json
mm collection disconnect slack        # removes the local credential only
```

- 検索のたびに、クエリをプロバイダーに送り、プロバイダーが決めた順序で、最大 10 件の一致を元の URL と一緒に返します。ローカルのインデックス化、検索履歴、リランク、キャッシュ、webhook は使いません。クライアント、シェル、プロキシには、それぞれの履歴が残ります。
- Notion の検索は、自分のワークスペースに限定されます。ワークスペースの外を検索するツールを持つ接続は、クエリを送る前に拒否します（`unsupported_scope`）。ただし、ワークスペースのフィルターが機能しない場合、Notion の AI 検索が、ワークスペースに接続されたほかの情報源に届く可能性は残ります。memtomem は、Notion の応答からこれを検出すると接続をブロックしますが、完全に防げるとは限りません。一度 Notion の外から応答が返ると、再接続するまで以降の検索も `unsupported_scope` で拒否します。0.8.0 以降、Notion の検索は CLI と MCP のプロセス全体で 1 件ずつ実行されます。以前のバージョンで起動したサーバーはこの順序に従わないため、再起動してください。[Core のリファレンス](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/reference/data-config-cli.md#live-search-collections)に、それぞれの場合の説明があります。
- 検索に失敗すると、0 以外の終了コードで終わり、`not_connected`、`reauth_required`、`permission_denied`、`rate_limited` などのエラーコードを表示します。機械で読み取れる結果が必要な場合は、`--json` を渡してください。`busy` は、別の検索や認証情報の変更が進行中であることを示します。少し待ってから再試行してください。`runtime_unavailable` は、memtomem がランタイムディレクトリを使えないことを示します。Windows の `credential_conflict` は、認証情報のエントリを別のユーザー名が所有していることを示します。
- `disconnect` は、ローカルの認証情報を削除します。許可の取り消しは、プロバイダーの設定で行ってください。`mm uninstall` を実行しても、これらの認証情報は削除されません。
- MCP では、ローカルの stdio 接続の `mem_do` アクションとして同じ検索を使えます。[ライブ検索コレクション](/ja/ltm/mcp-tools/#live-search-collections)を参照してください。

### `mm tags list / rename / delete / merge`

チャンクのタグを整理します。Web UI の Tags タブに相当する CLI です。変更を行うサブコマンドは、すべてデフォルトでドライランになります。実際に書き込むには `--apply` を渡してください。

```bash
mm tags list                                 # tags in use and how often
mm tags rename ops infra                      # dry-run preview
mm tags rename ops infra --apply              # perform the rename
mm tags delete deprecated --apply             # drop a tag (chunks stay indexed)
mm tags merge py python --into python --apply # fold several tags into one
```

`--apply` を指定しない場合、各コマンドは、まず対象のチャンク数と例を表示します。`delete` はタグを取り除くだけで、チャンク自体はインデックスに残ります。

### `mm recall`

最近のメモリのチャンクを時系列で表示します。`mm search` と違ってクエリは不要で、日付の範囲、ソースのパス、名前空間で絞り込みます。

```bash
mm recall                                    # most recent 20 chunks (default table)
mm recall --since 2026-04 --limit 50
mm recall --source-filter "postmortems/" --format json
mm recall --namespace project-x --format plain
```

`--format` では、`table`（デフォルト、人が読むため）、`json`（スクリプト用）、`plain`（テキストのパイプ用）を選べます。`--json` は `--format json` の短縮形です。JSON の行には、`id`、`source`、`content`（チャンク全体）、`content_preview`（最初の 200 文字）、`created_at` が含まれます。日付の引数には、`YYYY`、`YYYY-MM`、`YYYY-MM-DD`、ISO 形式の日時を使えます。

### `mm web`

ブラウザで検索とメモリの管理を行う、Web UI のダッシュボードを起動します。

`mm web` を実行すると、`http://127.0.0.1:8080` でダッシュボードが開きます。Simple モードでは **Home、Search、Sources、Gateway、Index、Settings** が表示されます。Gateway には Overview、Projects、Skills、Commands、Subagents、MCP Servers、Hooks、Wiki があり、各行には **Push** と、先にプレビューを表示する **Pull** の操作があります。Settings には Config、Namespaces、Reset Database があります。

ヘッダーの **Advanced** を有効にすると、Tags と Timeline、Dedup、Age-out、Export/Import の設定が表示されます。`--dev` を渡す（または `MEMTOMEM_WEB__MODE=dev` を設定する）と、保守担当者向けのページ **Sessions、Search Runs、Quality Lab、Working Memory、Procedures、Health Report、Redaction** が追加されます。

0.7.9 以降、`/api/*` は、別のループバックポートを含むほかのオリジンからのブラウザのリクエストを拒否し、`GET` の読み取りと書き込みのどちらにも `403` を返します。`Origin` または `Referer` ヘッダーを送らない、ブラウザ以外のツールは、この確認を通過します。0.7.10 以降、そのようなツールが `GET /api/session` の `csrf` の値を `X-Memtomem-CSRF` ヘッダーで送らない場合、`GET /api/search` は引き続き結果を返しますが、記録されず（アクセス回数、検索履歴、フィードバック用の `query_run_id` は残りません）、結果とクエリ拡張のキャッシュも使いません。`--trusted-origin <hostname>` には、ポートではなくホスト名を指定し、そのホストのすべてのポートからのリクエストを許可します（例: `mm web --trusted-origin localhost`）。

```bash
mm web                               # default: http://localhost:8080 (prod tier)
mm web --port 9000
mm web --open                        # also open the URL in your default browser
mm web --dev                         # shortcut for --mode dev
mm web --mode dev                    # expose opt-in maintainer pages
```

### `mm shell`

検索、追加、参照、タグの件数、インデックスの統計を 1 つのプロンプトから行える、対話形式の REPL を起動します。MCP クライアントを使わずにターミナルからメモリを見る場合や、インストール直後にデータベースをすばやく確認する場合に便利です。

```bash
mm shell
mm> search deployment checklist
mm> ask summarize last week's migration rollback decision
mm> add "new fact I just learned"
mm> stats
mm> quit
```

コマンドのないテキストは、`search` として扱われます。Ctrl+D、`quit`、`exit`、`q` のいずれかで終了します。

<a id="adding--indexing"></a>
## 追加とインデックス化

### `mm add`

メモリのエントリを追加し、インデックス化します。`--file` を指定しない場合、内容は、選択した階層のメモリディレクトリ（`user` では `indexing.memory_dirs` の最初の項目）にある今日のファイルに追加されます。デフォルトの名前空間では `<today-UTC>.md`、それ以外の名前空間では `<today-UTC>--<slug>-<digest>.md` です。[`--entry-files`](#mm-mem-init--rescan--rescan-files) で設定したリポジトリでは、`project_shared` への書き込みは追加ではなく、新しいファイルを作成します。

```bash
mm add "apply tree-sitter AST parser to hallway-door PR"
mm add "API timeout policy" --title "API timeout" --tags "ops,api"
mm add "postmortem summary" --file postmortems/2026-04-auth.md
```

`--tags` で渡したタグは、インデックス化の直後に、追加先のファイルのチャンクのメタデータに統合されます。本文のタグのテキストは解析しないため、明示的に統合する仕組みです。`--file` に指定できるのは、使用中のスコープのメモリディレクトリからの相対パスだけで、`..` の要素は拒否されます。0.7.9 以降は、登録済みの別のメモリ階層（`~/.memtomem/memories/` の中に入れ子になった `project_shared` 階層など）に解決されるパスも、`--confirm-project-shared` を付けても拒否します。代わりに、そのプロジェクトから `--scope` を使って書き込んでください。追加先に別の名前空間のエントリがすでにある場合や、0.7.5 以降は、ファイル名がデフォルト以外の日別ファイルの形式で、別の名前空間を示す場合も、追加を拒否します。`--allow-namespace-mix` でこの確認を上書きできます。短く切れた識別子など、解釈できない名前は、以前と同じように扱われます。

0.7.15 以降は、エントリの追加によってコードフェンスが開いたままになり、後ろのエントリが 1 つのコードブロックに取り込まれる場合も、書き込みを拒否します。`.memtomem` または階層のディレクトリがシンボリックリンクやジャンクションの場合は、プロジェクト階層への書き込みを拒否します。0.7.17 以降は、ファイルがすでにインデックス化の上限サイズを超えている場合や、追加によって超える場合も拒否します（`source_too_large`）。ディスクには残っても検索できなくなるため、ファイルを分割して、それぞれをインデックス化してください。同じ制限が `mem_add`、`mem_batch_add`、`mm agent share`、`mm review approve`、Web UI にも適用されます。編集や削除（`mem_edit`、`mem_delete`、`dedup_remove`）でも、後ろのエントリがコードフェンスに取り込まれる場合や、上限を超えている、または超えることになるファイルを書き換える場合は、同じように拒否します。

0.7.18 以降は、ハードリンクの名前が 2 つ以上あるファイルへの書き込みも拒否します（`source_hard_linked`）。名前を 1 つだけ残してほかを削除し、残した名前でもう一度実行してください。読み取り、インデックス化、検索には影響しません。

エントリの本文が独自の `## ` 見出しで始まる場合、0.8.0 以降は `> created:` と `> tags:` の行をその見出しの下に書き込みます。すでに書き込まれたエントリは変わりません。[`mm mem migrate-headers`](#mm-mem-init--rescan--rescan-files) でヘッダーを移動できます。

### `mm index <path>`

すでにディスクにあるファイルをインデックスに**一度だけ取り込む**コマンドです。チャンクの内容をハッシュで比べ、変更のないファイルはスキップするため、繰り返し実行しても安全です。

```bash
mm index .                           # index current directory
mm index ~/docs/architecture         # index a specific directory
mm index README.md                   # index a single file
```

`indexing.memory_dirs` に指定したパスは、長時間動作する `memtomem-server`（と Web UI）が起動するファイル監視の対象になります。ただし、起動時に埋め込みが正しく動作しない場合は起動しません。監視は、起動後の変更を再インデックス化します。起動時にすでにあるファイルは、デフォルトではインデックス化されません。`mm index <dir>`（または `mem_index(path="<dir>")`）で一度取り込むか、`MEMTOMEM_INDEXING__STARTUP_BACKFILL=true` を設定して、起動時に存在するルートをスキャンしてください。起動するたびに、すでにインデックス化したファイルも一度確認し、その後シンボリックリンクに置き換えられたファイルのチャンクを非表示にします。0.7.16 以降は、起動後に現れたルートや、削除して再作成されたルートも、手動で取り込まなくても検出してスキャンします。

ほかのプロセスがファイルをロックしている場合や、埋め込みサービスが一時的なエラーを返した場合など、変更をすぐにインデックス化できないときは、監視が再試行します。0.8.0 以降は、サーバーの停止時に処理待ちだった変更も記録し、次回の起動時に再試行します。

新規インストールで選ばれる watchdog 7.0 では、Linux のネイティブのバックエンドと、ポーリングのバックエンド（macOS のデフォルト）で、権限や所有者の変更だけでも、編集と同じようにインデクサーに届きます。そのため、インデックス化済みのノートに `chmod 000` を実行すると、検索から外れます。監視を開始できない場合（ネイティブの FSEvents ストリームを開けない場合など）、サーバーはファイルの変更を検出せずに、ツールの呼び出しに応答し続けます。インデックス化済みのファイルの起動時の確認は行われ、`mem_status` に、エラーと対処方法を示す `watcher_unavailable` の警告が表示されます。`indexing.watcher_backend` を `"polling"` に設定し（またはほかの `memtomem-server` のセッションを閉じて）、サーバーを再起動してください。`mm status` は監視を実行しないため、この警告は表示されません。

### `mm ingest`

ほかの AI ツールのメモリを memtomem にまとめます。`--source` のパスは必須です。繰り返し実行すると、内容のハッシュを比べて差分だけを処理します。

```bash
mm ingest claude-memory --source ~/.claude/projects/    # import Claude Code memories
mm ingest gemini-memory --source ~/.gemini/GEMINI.md    # import Antigravity CLI GEMINI.md
mm ingest codex-memory --source ~/.codex/memories/      # import Codex CLI memories
```

### `mm mem init / rescan / rescan-files`

プロジェクトメモリの利用を明示的に許可するための設定を管理します。新しいメモリを書き込まずに、保存済みの内容を監査することもできます。

```bash
mm mem init --scope project_local
mm mem init --scope project_local --dry-run --json   # report what init would do; writes nothing
mm mem init --scope project_shared --confirm-project-shared
mm mem init --scope project_shared --entry-files --confirm-project-shared   # one file per shared memory
mm mem rescan --scope user [--source PATH] [--json] [--quiet]
mm mem rescan-files --json
mm mem migrate-headers [--apply]     # preview by default
```

`init` には、プロジェクトのルートを特定できる目印が必要です。選んだメモリの階層をアトミックに登録します。`project_local` では、プロジェクトの `.gitignore` に memtomem のブロックがなければ追加し、階層のディレクトリを作成します。0.7.17 以降は、作成後にディレクトリが Git の追跡対象から外れているか確認します（`git check-ignore`）。どの除外ルールにも該当しない場合や、階層のファイルをすでに Git が追跡している場合は、登録する前に停止します。確認を実行できない場合（`git` がない、20 秒以内に応答がない）も停止します。作成した `.gitignore` のブロックと階層のディレクトリは残り、以前の登録はそのまま変わりません。以前に登録したプロジェクトの階層を Git が無視していない場合、次の実行は拒否されます。`--dry-run`（0.7.16）は、プロジェクトのルート、階層のディレクトリ、設定ファイル、階層が登録済みかどうか、`.gitignore` のブロックの状態、最初に見つかった拒否の理由を報告し、何も書き込みません。`project_local` では Git に確認しないため、実際の実行では停止する場合でも、準備ができていると報告することがあります。`--json` には `--dry-run` が必要です。

`--entry-files`（0.8.1）は、共有メモリごとに 1 つのファイルを使うようにリポジトリを設定し、別々のブランチの変更が競合せずにマージされるようにします。このコマンドが変更した `.memtomem/shared-memory.json`、`.gitignore`、`.gitattributes` をコミットしてください。リポジトリを共有する全員が 0.8.1 以降を使う必要があります。[Share project memory through git](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/team-shared-memory.md) を参照してください。

`migrate-headers`（0.8.1）は、`> created:` と `> tags:` の行が `## ` 見出しの上にある以前のエントリを一覧表示します。`--apply` を付けると、これらの行を見出しの下に移し、ファイルを再インデックス化します。

`rescan` は読み取り専用で、プライバシーの問題が見つかると終了コード 1 で終わります。スコープは常に明示します。`rescan-files` は、以前に取り込んだファイル、取得したファイル、セッションのファイルを監査します。

## Context Gateway

`mm context` は、エージェント、スキル、コマンド、MCP サーバーの定義の正本を Store に保存し、各 AI ランタイムに同期します。階層は `--scope user`、`--scope project_shared`、`--scope project_local` で指定します。階層のルールと手順は [Context Gateway ガイド](/ja/ltm/context-gateway/)を、すべてのオプションは[全オプションの一覧](#complete-option-index-by-command)を参照してください。

```bash
mm context detect --include agents,skills,commands   # runtime files memtomem can see
mm context init --include agents,skills,commands --scope project_shared --confirm-project-shared   # seed the Store from runtime files
mm context sync --include agents,skills,commands --scope project_shared   # push Store copies out to runtimes
mm context diff --include agents,skills,commands --scope project_shared   # compare Store and runtime copies
mm context pull skills reviewer --from claude --diff   # preview one runtime artifact entering the Store

mm context copy skills my-skill --to-project ~/work/other-app   # transfer across projects or tiers (preview)
mm context move commands deploy --to project_shared --confirm-project-shared --apply

mm context projects add ~/work/app-a                # register a project (also list / pause / resume / remove)
mm context sync --include agents,skills,commands --all-projects   # the same in every eligible project
mm context status --all-projects                    # read-only: which projects drifted

mm context export skills deploy-check --out deploy-check.json   # pack a bundle for another machine
mm context import deploy-check.json --to user                    # land a bundle (preview)
```

`--include` を指定しない `mm context sync` は、`.memtomem/context.md` から `CLAUDE.md` や `AGENTS.md` などの指示ファイルを再生成し、その内容を置き換えます。0.8.1 以降、`--include` を指定した実行ではこれらのファイルを変更しません。

`pull`、`move`、`copy`、`import` は、デフォルトでプレビューを表示します。書き込むには `--apply` を渡します。**Project (shared)** に `pull`、`move`、`copy` を適用するときは、確認を求めます。対話形式でない実行では `--confirm-project-shared` を渡してください。`--yes` だけでは拒否されます。`mm context sync` も、プロジェクトの外の設定ファイルに書き込む前と、`--all-projects` の push の前に確認を求めます。`--yes` でこれらの確認を省略できます。

<a id="wiki--a-canonical-artifact-library"></a>
## Wiki: 正本となるアーティファクトのライブラリ

スキル、エージェント、コマンドの正本を、ホスト全体で共有する wiki（`~/.memtomem-wiki/`）に集め、必要に応じてプロジェクトにインストールできます。wiki は通常の git リポジトリなので、変更は個別のコミットとして記録され、remote/push/pull でバックアップやコンピューター間の同期を行えます。別の同期ツールは必要ありません。

```bash
mm wiki init                          # create ~/.memtomem-wiki/ (skills/ agents/ commands/)
mm wiki init --from git@host:me/wiki  # clone an existing wiki from a git URL
mm wiki list                          # list the skills / agents / commands you hold
mm wiki list --type skills

mm wiki remote git@host:me/wiki       # configure the backup remote (origin)
mm wiki push                          # back up to the remote
mm wiki pull                          # restore on another machine
```

アーティファクトの種類（`skill` / `agent` / `command`）ごとに、ランタイム別の上書きの作成、差分の確認、検証、コミットを行うサブコマンドがあります。開発モードのブラウザの Commit ボタンでも同じ操作を行えるため、git を直接使う必要はありません。

```bash
mm wiki skill override my-skill --vendor claude --editor   # seed an override from canonical content
mm wiki skill diff my-skill --vendor claude                # diff against the canonical render
mm wiki skill lint my-skill                                # validate it is installable (usable as a CI gate)
mm wiki skill commit my-skill --vendor claude              # record as an isolated commit
```

集めたアーティファクトは `mm context install <type> <name>` でインストールします。

<a id="sessions--multi-agent"></a>
## セッションとマルチエージェント

### `mm pinned`

検索で見つかったメモリより先に渡される、永続的な Pinned Context のブロックを管理します。グループのすべてのコマンドは、`list`、`get`、`set`、`delete`、`compose` です。

```bash
mm pinned list
mm pinned get <key>
mm pinned set <key> --content "Keep reviews evidence-first"
mm pinned delete <key>
mm pinned compose
```

正確なスコープ、優先順位、繰り返し実行時の動作、組み立てのルールは、[Pinned Context](/ja/ltm/pinned-context/) を参照してください。

### `mm review`

レビューを先に行うメモリの候補を作成し、判断します。承認するまで、永続化されるものはありません。

```bash
mm review scan <session-id>
mm review list --status pending
mm review show <candidate-id>
mm review approve <candidate-id> --reviewer alice
mm review reject <candidate-id> --reviewer alice --reason "not durable"
mm review recover --stale-after-minutes 15 --actor alice
```

### `mm session`

エージェントのセッションを管理します（開始、終了、一覧、イベント、wrap）。セッションは、作業のイベントをまとめ、エージェントのランタイムに関連付けます。

```bash
mm session start --agent-id claude-code --title "refactor auth"
mm session list --json                           # scriptable list output
mm session events <session-id> --json            # event timeline as JSON
mm session wrap -- <command...>                  # auto start/end around a command
mm session end --auto --json                     # summarize from events, print a JSON ack
```

`mm session end --json` は、成功すると `{"ok": true, "session_id": ..., "summary": ..., "event_count": N}` を出力し、使用中のセッションがない場合や保存に失敗した場合は、`{"ok": false, "reason": ...}` を出力して終了コード 1 で終わります。セッションがない場合、`mm session events --json` は `{"error": "no_session"}` を出力し、こちらも終了コード 1 で終わります。

現在のセッション ID は `~/.memtomem/.current_session` に保存されるため、`mm activity log` などのコマンドが自動的に使います。

### `mm activity log`

作業のイベント（ツールの呼び出し、決定事項、エラー、サブエージェントのライフサイクル）を、現在のセッションに記録します。フックからの呼び出しが失敗しないように、デフォルトでは何も出力しません。`--json` を付けると、スクリプト用の確認の応答を出力します。

```bash
mm activity log --type tool_call --content "ran tests"
mm activity log --type decision --content "picked strategy X" --meta '{"k":"v"}' --json
```

`--json` を付けると、書き込みに成功した場合は stdout に `{"ok": true, ...}` を、失敗した場合は `{"ok": false, "reason": ...}` を返します。使用中のセッションがない場合（`no_active_session`）は、何もせずに終了コード 0 で終わります。形式の正しくない `--meta`（`invalid_meta`）や、書き込みの失敗（`write_failed`）では、終了コード 1 で終わります。`--json` がない場合、セッションがないときも書き込みに失敗したときも、stdout には何も出力せず、終了コード 0 で終わります。

### `mm agent register / list / share`

MCP の `mem_agent_*` ツールに対応する CLI です。エージェントの登録やレジストリの確認に使えます。スコープ間でチャンクをコピーすることもできます。

```bash
mm agent register planner --description "Planning subagent" --color "#6c5ce7"
mm agent list                        # registered agents + the shared namespace
mm agent list --json
mm agent share <chunk-id>                          # copy into the shared namespace
mm agent share <chunk-id> --target agent-runtime:reviewer
```

`mm agent register` は `agent-runtime:{agent_id}` 名前空間を作成します。同じ ID をもう一度登録すると、メタデータだけが更新されます。`agent_id` は `[A-Za-z0-9._-]` に一致する必要があり、この形式に合わない ID は拒否されます。

`--color` には、`#` に続けて 3、4、6、8 桁のいずれかの 16 進数を指定します。空の文字列を指定すると、色を消去します。5 桁または 7 桁の値はエラーとして拒否され、名前空間のメタデータは作成も変更もされません。`--description` は書き込みガードで確認され、`--force-unsafe` で回避することはできません。`api_key: see the vault` のように、認証情報の名前のすぐ後ろに `:` または `=` がある説明は、認証情報が含まれていなくても保存されず、0 以外の終了コードで終わります。MCP ツールの `mem_agent_register` と `mem_ns_update`、Web UI の名前空間の編集でも、同じ確認が行われます。拒否された説明に対して、Web UI は 403 `redaction_blocked` を返します。

`mm agent share` は参照ではなく**コピー**です。新しいチャンクには新しい UUID が付き、元のチャンクを更新しても反映されません。出典は、コピーに付く `shared-from=<source-uuid>` タグにだけ記録されます。

<a id="diagnostics"></a>
## 診断

### `mm status`

MCP の `mem_status` ツールに対応するターミナルのコマンドです。MCP クライアントを起動せずに、プログラムが動作すること、設定を解析できること、DB に接続できること、埋め込みの設定が一致していることを確認できます。インストール後の確認に使ってください。`mm config show`（設定だけ）と `mm watchdog status`（定期的なスナップショット）の中間に位置します。

```bash
mm status                            # indexing stats + config summary (mem_status's report, from config)
mm status --json                     # machine-readable, for scripts / `jq` pipelines
```

v0.1.25 で追加されました。`--json` / `--format json` は v0.3.4 で追加されました。MCP クライアントを接続する前に、データベースを開けるか、エントリがいくつあるかを 1 行で確認できます。

`search.tokenizer` が `kiwipiepy` でも、`kiwipiepy` パッケージが見つからない場合や、プロセスがすでに `unicode61` に切り替わっている場合、`mm status` と `mem_status` の両方に `tokenizer_fallback` の警告が表示されます。この間にインデックス化した行は、異なる方法でトークンに分けられているため、韓国語のキーワード検索で見つからないことがあります。memtomem が動作するすべての環境に `korean` extra をインストールし、サーバーを再起動してから、キーワードインデックスを再構築してください。0.7.17 以降、動作中のサーバーのバックエンドがまだ `search.tokenizer` とは別のトークナイザーを使っている場合（切り替えがそのサーバーに反映されていない場合）、`mem_status` は代わりに、両方の値を示す `tokenizer_switch_pending` を報告します。使用中のバックエンドで Kiwi からの切り替えが起きている場合は、その情報も含まれます。そのサーバーに設定をもう一度適用してください。`mm status` は設定からバックエンドを作成するため、この警告は表示されません。リモートの埋め込み、リランカー、LLM のエンドポイントが設定されている場合は、どちらも、認証情報を取り除いた使用中のリモートエンドポイントを報告します（0.7.6）。 0.8.0 以降、`User sources` の最初の行は、常に新しいメモリの書き込み先ディレクトリです。

### `mm sync-doctor`

現在のプライベートなメモリ同期リポジトリに対して、読み取り専用の確認を 6 つ実行します。失敗があれば 0 以外の終了コードで終わりますが、警告だけの場合は 0 で終わります。

```bash
mm sync-doctor
```

### `mm warmup`

ローカルの埋め込み / リランカーのモデルを先に読み込み、**最初の**クエリでモデルの読み込みを待たずに済むようにします。任意の操作で、実行しなければ、モデルは最初に使うときに読み込まれます。

```bash
mm warmup                            # load models now (one-shot)
```

MCP サーバーの起動時に自動で読み込むには、`MEMTOMEM_WARMUP__ENABLED=true` を設定します。リモートのプロバイダー（Ollama / OpenAI / Cohere）には、ローカルで読み込むものがないため、スキップします。

### `mm memory doctor`

メモリストアの整合性を読み取り専用で確認します。ディスク上のノートのフォルダ、インデックスファイル、検索可能な DB の 3 つの間の差異（サーバーの停止中に追加され、インデックス化されていないファイルや、リンク切れのインデックスの項目など）を報告します。デフォルトの報告は読み取り専用で、何も変更しません。

```bash
mm memory doctor                     # inspect every memory_dir (read-only)
mm memory doctor ~/notes             # scope to one configured memory_dir
mm memory doctor --fix               # preview removal of broken index links (dry-run)
mm memory doctor --fix --apply       # actually remove broken links
```

`--fix` は、ディスク上に参照先が存在しないインデックス行だけを取り除きます。`--apply` も渡さない限り、ドライランになります。エラーがあると終了コード 1 で終わるため、CI の確認にも使えます。ファイルが見つからず保留になったソースは、`held_source` という警告として報告されるため、それだけであれば終了コード 0 で終わります。`indexing.retain_missing_dirs` の設定で引き続き検索できるソースは、情報レベルの `archived_source` として報告されます。

`dangling_wikilink` は参考情報です。まだ作成していないノートへのリンクや、変更前の名前を使ったリンクが該当することがあります。実行結果は失敗にならず、`--fix` でも削除されません。

0.7.15 以降は frontmatter も確認します。`frontmatter_invalid`（警告、終了コード 0）は、先頭の frontmatter ブロックが有効な YAML でないか、最上位がマッピングでない Markdown ファイルを示します。memtomem は frontmatter を 1 行ずつ読み取るため、ファイルはインデックス化されますが、同じファイルを YAML として読むツールはキーを取得できません。`frontmatter_truncated`（情報）は、最上位の `name` または `description` のすぐ後ろに `#` のコメントが続くものを示します。YAML として読むと、意図より短い値になることがあるため、値を引用符で囲んでください。

### `mm memory verify`

メモリが引用しているコードがまだあるかどうかを確認します（0.8.1）。最新のメモリから `src/a.py:10-20` のような引用を読み取り、それぞれをメモリが書かれたときのコミットと比較します。メモリとリポジトリのファイルは変更しません。

```bash
mm memory verify                     # newest 50 memories; lists what needs attention
mm memory verify --all --limit 200   # more memories, and the ones with nothing wrong
mm memory verify --exit-code         # exit 1 when a memory is stale
```

`gone`、`moved`、`symbol gone` は古くなったものとして扱い、`changed` は含めません。各状態の意味は [Check cited code](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/reference/organization-maintenance.md#check-cited-code--mm-memory-verify) を参照してください。

### `mm quality`

同じ条件で検索を評価するためのテストケースを管理します。テストの再実行、レポートの比較、品質ゲートの適用ができます。検索の実行とラベルは、開発モードの Web UI の Search Runs と Quality Lab のページでも使えます。

```bash
mm quality cases
mm quality replay --out baseline.json
mm quality compare baseline.json candidate.json
mm quality gate baseline.json candidate.json --policy policy.json
```

`mm quality gate` には、コミット済みのゲートのポリシー JSON ファイルを示す `--policy` が必要です。終了コードは、候補が合格した場合は 0、ポリシーに違反した場合は 1（先に判定を表示します）、入力が無効な場合は 2 です。

### `mm watchdog`

定期的な状態確認のコマンドグループです。バックグラウンドのスケジューラーが残したスナップショットを確認するか、すべての確認を一度だけ実行します。

```bash
mm watchdog status                           # latest results summary
mm watchdog status --json                    # JSON output
mm watchdog run                              # run all checks now
mm watchdog history db_size --hours 48       # 48h trend for a specific check
```

スケジューラーがバックグラウンドで動作するのは、`health_watchdog.enabled` が有効な場合だけです（MCP サーバーが実行します）。スケジューラーが無効でも、`mm watchdog run` を使えば、いつでもオフラインの確認を一度だけ実行できます。

### `mm schedule add / list / run-now / delete`

cron で動作するジョブ（圧縮、重要度の減衰、リンク切れの整理、重複のスキャンなど）を登録し、確認または実行します。

```bash
mm schedule add --cron "0 3 * * *" --job dedup_scan
mm schedule add --cron "0 */6 * * *" --job importance_decay --params '{"max_age_days": 90}'
mm schedule list
mm schedule list --json
mm schedule run-now <sched-id>       # fire immediately, out of band
mm schedule delete <sched-id>
```

`--cron` は UTC の cron 式です。標準の 5 フィールドに加え、インストール済みの croniter が対応していれば、任意の 6 番目（秒）と、続けて 7 番目（年）のフィールドを指定できます。0.7.14 以降、`mm schedule add` と `mem_schedule_register` は、一致する日付のない 5 フィールドの式を拒否します（`invalid cron expression: '0 0 30 2 *' matches no date croniter can find: …`）。ランダムなフィールド（`R`、`H`）を含む式や、6 または 7 フィールドの式は確認しません。以前に保存した行はそのまま変わりません。判定は、インストール済みの croniter に従います。`--params` は、ジョブごとのパラメーターの JSON オブジェクトです。0.7.9 以降は、選んだジョブで不明なパラメーターのキー（パラメーターのないジョブでは、すべてのキー）を登録時に拒否します。ジョブの実行は health watchdog のループで行われるため、登録したジョブが動作するのは、`scheduler.enabled` と `health_watchdog.enabled` の両方が有効な場合だけです。

`mm schedule list --json` は、各スケジュールの記録全体を返します。`last_run_status`、`last_run_error`、`last_run_result` に加えて、`state`（実行をまたいで続きから処理するジョブが次に開始する位置。対象は `dedup_scan` で、ほかは `null`）、`params_error`（保存された `params` を読み取れない理由、または `null`）、`cron_error`（式を使える場合は `null`、使えない場合はスケジュールできない理由、確認で判定できない場合は `unchecked: …`）が含まれます。スケジュールできない行は、`mm schedule list` に `automatic runs blocked` と表示されます。`mm schedule run-now` は、cron 式が自動実行を妨げている行でも実行できます。保存されたパラメーターを読み取れないスケジュールが、ジョブのデフォルト値で実行されることはありません。自動実行でも `run-now` でも、ジョブの開始前に、すべての実行が `invalid params: <reason>` とともに `error` として記録されます。0.7.11 以降、`dedup_scan` のスケジュールはストア全体を順に処理します。実行のたびに、最後に完了した実行の次の範囲をスキャンし、ストアの終わりまで進むと最初に戻ります。

<a id="maintenance--lifecycle"></a>
## 保守とライフサイクル

### `mm gc orphan-sources`

ファイルがなくなった、インデックス化済みのソースの記録を探します。デフォルトはプレビューです。`--apply` を渡すと、該当するソースの記録とチャンクを完全に削除します。対象は、それを含むメモリディレクトリごとにまとめられ、どのルートにも含まれないソースは 1 つのグループになります。`--apply` は、確認したグループだけを削除し、`--yes` はその確認を省略します。`--under DIR`（繰り返し指定可能）は、指定したディレクトリの下のソースだけを対象とするため、`--apply --yes` はそこだけを削除します。ソースは、インデックス化したときのパスで照合します。その後シンボリックリンクになったファイルは、リンクがある場所で一致します。`DIR` 自体は解決後のパスを使います。

ファイル監視、スケジュールされた圧縮、ヘルスの自動保守が、ファイルがなくなったソースを自動的に削除することはなく、**保留**にします。保留中のソースは検索に表示されませんが、復元できるようにチャンクは残ります。これらのチャンクを削除するには、`mm gc orphan-sources` で確認してから、`--apply` を付けて実行します。MCP では、`dry_run=false` と `confirm_purge=true` の両方を渡した場合にだけ `cleanup_orphans` が削除を行い、`under` でスキャンの範囲を絞り込めます。例外は、インデックスのルートと `indexing.retain_missing_dirs` の両方に含まれるソースです。ファイルがないことによる保留が解除されるため、検索可能なままになり（`mm status` では `Archived:`）、削除の候補にも表示されません。`redaction_blocked` や `scan_unavailable` など、別の理由で保留中のソースは保留のままです。自動的に削除される場合も 1 つあります。パスがディレクトリなど、通常のファイルではないものに変わると、次のイベントでチャンクが削除されます。

```bash
mm gc orphan-sources
mm gc orphan-sources --apply
mm gc orphan-sources --apply --under ~/notes
```

`mm gc orphan-projects` は、記録された `project_root` がすでに存在しないチャンクを対象にします。デフォルトではプレビューを表示します。ルートごとに確認する場合は `--apply` を、対話なしで削除することを明示する場合は `--apply --yes` を使います。削除を確定する前に、リムーバブルディスクを取り外していないか、対象のルートが一時的にマウントされていないだけではないかを確認してください。

### `mm embedding-reset`

DB に保存された埋め込みのモデルや次元数と、現在の設定との不一致を確認または解消します（通常は、プロバイダーの変更後や再インストール後に使います）。`--mode` で操作を選びます。

```bash
mm embedding-reset                            # --mode status (default): compare DB vs. config
mm embedding-reset --mode apply-current       # reset DB to current config (destructive — deletes all vectors)
mm embedding-reset --mode revert-to-stored    # show recovery guidance without changing settings
```

`apply-current` は、ベクトルのテーブル（`chunks_vec`）を削除し、設定された埋め込みの次元数が 0 より大きければ、その次元数で空のテーブルを作り直します。chunks テーブルは残りますが、ベクトルはすべて削除されます。新しい設定で埋め込みを使う場合は、その後、インデックス化していたファイルまたはディレクトリごとに `mm index --force <source-path>` を実行してください。キーワード検索だけの Minimal プリセットへのリセット後は、復元するベクトルがないため、強制的な再インデックス化は不要です。`revert-to-stored` は案内を表示するだけで、設定も動作中のサーバーも変更しませんが、データベースの作成や初期化を行うことはあります。不一致がなければ、戻すものはないと報告します。不一致があり、保存された埋め込みの情報がそろっている場合は、DB に保存された値と、元に戻す 2 つの方法を表示します。1 つは、`~/.memtomem/config.json` の `embedding` セクションに値を設定し、`MEMTOMEM_*` 環境変数による上書きと埋め込みの方針の設定を確認してから、対象のサーバーを再起動し、`mm embedding-reset` で確かめる方法です。もう 1 つは、動作中の MCP サーバーに、保存された値に戻すよう依頼する方法です。成功すると、そのサーバーだけが切り替わり、`config.json` には書き込みません。デフォルトの `core` と `standard` の[ツールモード](/ja/ltm/mcp-tools/#tool-modes)では `mem_do(action="embedding_reset", params={"mode": "revert_to_stored"})` を呼び出し、`full` モードでは `mem_embedding_reset(mode="revert_to_stored")` も直接使えます。

### `mm purge --matching-excluded`

ソースのパスが、組み込みの認証情報の除外リストまたは `indexing.exclude_patterns` に一致する、インデックス化済みのチャンクを削除します。デフォルトはドライランで、実際に削除するには `--apply` を渡します。保存されたパスが現在は別の場所に解決される場合（インデックス化した後に、ファイルがシンボリックリンクになった場合）は、判定も削除も行わずにスキップし、stderr に表示します。`--json` では `moved` と `moved_sample` で報告します。

```bash
mm purge --matching-excluded          # dry-run — shows what would be removed
mm purge --matching-excluded --apply  # perform the deletion
```

### `mm reset`

DB のすべてのデータ（チャンク、セッション、作業の記録など）を削除し、スキーマを初期化します。埋め込みの設定は残るため、設定し直さずに、再インデックス化だけで内容を戻せます。確認の際に行数が表示されます。省略するには `-y` を渡してください。

```bash
mm reset                             # confirm, then delete
mm reset -y                          # skip prompt
```

`mm embedding-reset --mode apply-current` がチャンクを残し、ベクトルインデックスと保存された埋め込みのメタデータだけをリセットするのに対し、`mm reset` はインデックス全体を削除します。設定ファイルは変更しません。すべてを消去するには、`mm init --fresh` または `mm uninstall` と組み合わせてください。[共有デーモン](#shared-daemon)の動作中は実行を拒否し、停止するコマンド（`mm daemon stop NAME`）を表示します。

### `mm upgrade`

動作中の memtomem-server を停止してから、`uv tool` で再インストールします。`uv tool install --reinstall memtomem` だけでは、ディスク上のファイルが置き換わるだけで、MCP クライアントがすでに読み込んだサーバーは以前のバージョンのまま動作し続けます。このコマンドは、その前後にプロセスの整理を加えたものです。0.7.17 以降は、プロセスの pid ファイルに記録された開始トークンを OS がまだ報告している場合にだけ、シグナルを送ります。古い memtomem が起動したサーバー、デーモン、`mm web` には記録がないため、計画の段階でその名前を示して拒否します（`it would not be signalled`）。これらのプロセスは、CLI を置き換える前に停止するか、置き換えた後に OS のツールで停止してください。再起動が役立つのは、起動元が 0.7.17 以降を実行する場合だけです（古いリリースに固定された MCP エントリは古いサーバーをもう一度起動するため、先に固定するバージョンを変更してください）。それでも、memtomem が開始トークンを読み取れないプラットフォームでは記録されないため、OS のツールで停止してください。Windows の `mm upgrade` は、プロセスを停止しません。確認できるものを含め、サーバーまたは `mm web` が動作中であれば拒否するため、先に自分で停止してください。動作中の[共有デーモン](#shared-daemon)も同じ方法で停止し、接続しているすべてのセッションが終了します。次のセッションが、新しいバージョンのデーモンを起動します。

```bash
mm upgrade                           # reinstall to the latest version (extras auto-detected)
mm upgrade --version 0.8.1          # pin a specific version
mm upgrade --extras all              # name the extras to install (default: auto-detect)
mm upgrade --dry-run                 # print the plan, change nothing
```

extras は、デフォルトで現在の uv-tool のインストールから自動的に検出されるため、`memtomem[all]` を使っている場合は `[all]` が維持されます。uv のインストール記録がない場合や読み取れない場合は、何も検出されません。`--dry-run` の `Extras:` 行を確認し、見つからなかったと表示されたら `--extras` を渡してください。

以前のリリースからアップグレードした後に確認すること:

- **0.6.9 より前から**: メモリディレクトリに対して `mm index` を一度実行してください。すべてのファイルを秘匿化ガードで判定するため、この確認なしにメモリツールが保存した内容は、ブロックされたと報告され、ファイルを修正して再インデックス化するまで保留になります。テキストとコンテキストが変わらないチャンクのベクトルは維持されるため、`--force` は不要です。
- **PKCS#8 形式の秘密鍵**（`BEGIN PRIVATE KEY`、`BEGIN ENCRYPTED PRIVATE KEY`）は、0.6.12 より前の書き込みガードを通過していました。アップグレードしても、保存済みの内容は再スキャンされません。`mm mem rescan --scope <tier> --json` を実行して、鍵を含む保存済みのチャンクを表示し、報告された各ファイルから鍵を取り除いて、`mm index <dir>` を実行してください。もう一度 rescan を実行すると、何も報告されないはずです。まだ報告されるソースは、再インデックス化されていません。削除したファイル、除外されたパス、10 MB を超えるファイル、`mm index` の実行でエラーが報告されたファイルのいずれかです。これらのチャンクを削除する方法は、[セキュリティ情報](https://github.com/memtomem/memtomem/security/advisories/GHSA-pfm2-fmvr-p8c8)にあります。ホスト型のサービスや git の履歴に入った鍵は、更新してください。
- **0.7.0 より前から**: メモリファイルと、Context Gateway のエージェントとコマンドのファイルにある frontmatter は、YAML として読み取られます。再インデックス化の後は、引用符のない ` #` 以降がコメントとして扱われ、警告とともに取り除かれます。また、キーのコロンの後ろには空白が必要です。ハッシュ記号をそのまま使うには、引用符で囲んでください。アップグレード後に、バックアップを取り直してください。エクスポートではバンドル v4 が書き込まれ、完全に復元できるのは 0.7.0 以降だけです。それ以前のインポートは、v4 で追加されたスコープ、プロジェクト、有効期間のフィールドを無視します。
- **0.7.1 より前から**: `namespace="!system"` は、システム用のものを除くすべての名前空間を選ぶようになりました。そのため、`!system` という名前そのものの名前空間（0.7.0 では、`mm index --namespace`、名前空間のルール、直接の `mem_add` で作成できました）は、その名前では選べなくなりました。`mem_search`、`mem_recall`、`mm search`、`mm recall` では、`"!system,work"` のように、これを含むコンマ区切りのリストが拒否されるため、保存したフィルターから取り除いてください。該当する名前空間を `mem_do(action="ns_list")` で探し、`mem_do(action="ns_rename", params={"old": "!system", "new": "<name>"})` で移動してから、その名前を作ったルールまたはフラグを変更してください。0.7.1 では、後の再インデックス化でもう一度書き込まれることがあります。0.7.2 以降は、この名前は拒否またはスキップされます（次の項目）。
- **0.7.2 より前から**: 検索で名前を指定できない名前空間への書き込みは拒否されます。`,` または `*` を含む名前、`!system`、空白だけの名前、エージェント用のツールが拒否するエージェント ID を持つ `agent-runtime:` の名前（`agent-runtime:foo:bar`）が対象です。空の文字列は、引き続き、名前空間の指定がないことを意味します。`mem_add`、`mem_batch_add`、`mem_fetch`、`mem_index`、`mem_import`、Notion と Obsidian のインポーター、`mm index --namespace`、Web の追加とインデックス化のエンドポイントは、書き込む前にこれらの名前を拒否します。この確認は、`mm add --namespace` やセッションと `mem_ns_*` のツールが行う確認より範囲が狭いため、ルールが生成する `claude:-Users-me-project` などの名前は引き続き使えます。インデクサーは、名前空間のルール、フォルダ名（`enable_auto_ns`）、`default_namespace` から得たこれらの名前をスキップし、次のルール、`enable_auto_ns`、`default_namespace` の順に進みます。`default_namespace` も確認に通らなければ、チャンクはタグなし（`default`）で保存されます。`mm config set`、`mem_config`、`mm init --namespace`、`mem_policy_add` もこれらの名前を拒否します。すでに `config.json` または `config.d` の断片にある値は引き続き読み込まれますが、`namespace.rules` はリスト全体として書き込まれるため、これらの方法でルールを編集する前に、該当する項目を修正してください。すでに保存されたライフサイクルポリシーの移動先がこれらの名前の場合、何も移動せず、実行時にエラーを報告します。すでに保存された行の名前は、通常の再インデックス化でも `--force` でも変わりません。空の移動元の名前を拒否する `mem_do(action="ns_rename", ...)` で移動するか、ルールを修正して `mm index --reassign-namespaces` を実行してください。
- **0.7.3 より前から**: [`harvest` ワークフロー](/ja/ltm/project-workflows/#review-coverage)を実行するクライアントの、手書きの MCP 登録、または以前の `mm init --mcp` が書き込んだ MCP 登録には、`env`（OpenCode では `environment`）に `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage` が必要です。設定がないと、このツールが必要になるたびに、ワークフローは書き込む前に停止します。`incremental` と `backfill` モードでは、コミットメッセージを読み取る前、`full` モードでは、コミットメッセージを 1 つ以上全文読み取った後です。`topic` モードと、このツールを最初から公開する `full` ツールモードのサーバーには影響しません。`mm init --mcp kimi` をもう一度実行すると、この変数を含めて Kimi Code のエントリが書き換えられます。`mm init --mcp claude`（または `json`）は、既存の Claude の登録を変更しないため、自分で追加してください（[手動登録](/ja/guides/connect-ai-client/#before-you-connect)を参照）。手動登録も残している Claude プラグインの利用者は、0.7.3 とともにリリースされたプラグインがそのリリースを起動するため、`mm doctor --claude-mcp` を実行し、手動で登録したエントリの起動方法をプラグインに合わせるか、エントリを削除してから、再読み込みして `/mcp` を確認してください。
- **0.7.4 より前から**: 0.7.4 以降がストアを初めて開くと、[`MemtomemBaseStore`](/ja/use-cases/langgraph/#do-not-confuse-the-two-adapters) の記録ファイルは `<root>/records.v2/` に移動します。アップグレードする前に、そのストアで古い memtomem を実行しているすべてのプロセスを停止してください。移動は自動的には元に戻らず、古い memtomem は `records.v2/` を読み取りません。戻すには、アップグレード前に取ったストアのルートのコピーを復元してください。
- **0.7.5 より前から**: `mem_edit` と `PATCH /api/chunks/{id}` は、解決済みの wikilink や統合されたセクションを含むテキストなど、チャンクのソースとは異なるインデックス化済みのテキストの編集を拒否します。書き込む代わりに、チャンクのソーステキストと `base_hash` を含む `edit_base_mismatch` を返します。編集したソーステキストを、その `base_hash` と一緒に送り返してください。`base_hash` を付けた編集は、ソーステキストをそのまま置き換えるため、見出しやヘッダーを含め、残したい行はすべて含めてください。`GET /api/chunks/{id}/source` は、編集前に同じソーステキストと `base_hash` を返し、Web UI のエディターもこれを使います。`base_hash` がない場合、`mem_add` が書き込んだエントリの本文だけを編集すると、以前と同じように、見出しと `> created:` / `> tags:` のヘッダーが維持されます。タグのないエントリでは、インデックス化したテキストに `> created:` 行が表示されます。この行を変更または移動する編集や、新しい本文が `>` で始まる編集は、同じように拒否されます。
- **0.7.5 より前から**: ストアが行を作成するとき、チャンクの `created_at` には常にエントリの `> created:` 行の日付が使われるため、エントリの編集やインデックスの再構築を行っても、書き込んだ日付が維持されます。日付の範囲を指定した参照（`mm recall --since` / `--until`、`mem_recall` の `since` / `until`）、新しい順の並べ替え、重複排除での最も古いコピーの選択、`created_at` に基づく経過日数のポリシーは、この日付に従います。時間による減衰は `updated_at` を使い、変更はありません。`base_hash` のない編集で、新しい内容が独自の `## ` 見出しで始まる場合は、エントリ全体が置き換えられ、ヘッダーがなくなるため、編集した日付になります。日付は、セクションの先頭にある引用ブロックの `> created:` 行からだけ読み取り、ISO 8601 形式の時刻として解析できない値は無視します。保存済みの行の `created_at` は変わらず、この行のないテキストには、以前と同じようにインデックス化した日付が使われます。
- **0.7.5 より前から**: 名前がデフォルト以外の日別ファイルの形式（`{date}--{slug}-{digest}.md`）で、解釈できるファイルは、誰が書き込んだか、空かどうかに関係なく、その名前が示す名前空間に属します。解釈できない名前は、以前と同じように扱われます。明示的な名前空間、エージェントのセッションの関連付け、`mem_ns_set` で設定した現在の名前空間のどれもない状態で、保存済みの行がないこれらのファイルに書き込むと、その名前空間に入ります。別の名前空間を指定した書き込み（`mem_add(file=...)`、`mm add --file`、Web UI の追加）は、ほかの名前空間の混在と同じように拒否され、`allow_namespace_mix=true` / `--allow-namespace-mix` で上書きできます。データベースがなくなった後や別のコンピューターなど、保存済みの行がない状態でこれらのファイルを再インデックス化すると、セッションの関連付けより優先して、その名前空間に戻ります。保存済みの行、明示的な `namespace`、`--reassign-namespaces` は、引き続き優先されます。書き込んだ後に行った名前空間の移動（`mem_ns_rename`、`mem_ns_assign`、アーカイブや昇格のポリシー）はデータベースにしか残らないため、再構築すると、ファイルは名前が示す名前空間に戻ります。データベースを残すか、再構築後に移動をやり直してください。
- **0.7.9 より前から**: Context Gateway の 9 つの書き込みツール（`mem_context_init`、`generate`、`sync`、`pull`、`memory_migrate`、`artifact_migrate`、`artifact_transfer`、`version`、`promote`）は MCP から削除されました。`mm context`（`init`、`generate`、`sync`、`pull`、`memory-migrate`、`migrate`、`copy` / `move`、`version`）で実行してください。ID を指定する `edit` と `delete` は、管理対象のメモリのルート、登録済みのプロジェクト階層、`~/.memtomem/uploads` の外の明示的なパスからインデックス化したチャンクを、`source_unmanaged` で拒否します。`.memtomem`、階層のディレクトリ、`pinned`、またはその下のディレクトリがシンボリックリンクやジャンクションの場合、プロジェクトスコープの `mm pinned` / `mem_pinned_*` による書き込みと削除は拒否されます。`mm web` は、ほかのオリジンからのブラウザの `/api/*` リクエストを拒否します（読み取りも書き込みも `403`。必要な場合は `--trusted-origin <hostname>` を渡します）。既存の環境では、依存関係をもう一度解決するまで `opentelemetry-api` 1.45.1 が残ります（`mm upgrade` / `uv tool upgrade memtomem`、キャッシュを使う `uvx` の起動では `uv cache clean opentelemetry-api && uv cache prune`、仮想環境では `pip install -U opentelemetry-api` を実行し、`1.45.2` 以降になったことを確認してください）。また、`pip install -U filelock` を実行するまで古い `filelock` が残り、macOS/Linux では、`chmod 700 ~/.memtomem/cache/fastembed` を実行するまで既存の `~/.memtomem/cache/fastembed` ディレクトリの権限が以前のまま残ります。
- **0.7.10 より前から**: `mem_export` はファイル名だけを受け取り、`~/.memtomem/exports/` に書き込みます（[よく使うアクション](/ja/ltm/mcp-tools/#common-actions)を参照）。パスを渡すクライアント、プロンプト、ワークフローには `Export refused: output_file must be a file name, not a path` が返されます。`mem_config` では `session_trace.*` を変更できなくなったため、`mm config set` または Web UI を使ってください。`mm context`、`mm mem init`、Web UI の同期は、シンボリックリンクまたはジャンクションのプロジェクトのエントリを拒否します（[Context Gateway](/ja/ltm/context-gateway/) を参照）。書き込みガードには 6 つのルールが追加され、タイトル、タグ、JSON でエスケープされたテキストも確認するため、以前は通っていた書き込み、インデックス化、同期が拒否されることがあります。以前に保存した内容は再スキャンされません。保存済みのメモリのチャンクは `mm mem rescan --scope <tier>` で、Context Gateway のアーティファクトは `mm context rescan --scope <tier>` で、階層ごとに 1 回ずつ監査してください（それぞれのコマンドは、自身のストアだけを対象とします）。memtomem には `opentelemetry-api>=1.45.2` が必要になったため、OpenTelemetry をそれより古いバージョンに固定した環境（API 1.45.1 だけに対応する `opentelemetry-sdk==1.45.1` を含む）では、固定を変更するまで依存関係を解決できません。正確なリリースに固定した MCP エントリ（`memtomem[...]==<version>`）は、固定を変更するまでそのリリースを使い続けます。プラグインや `mm` CLI を更新しても、このエントリは変わりません。
- **0.7.11 より前から**: 既存の `dedup_scan` のスケジュールは、ストア全体を順に処理するようになります（[`mm schedule`](#mm-schedule-add--list--run-now--delete) を参照）。0.7.11 以降のプロセスがストアを初めて開くと、`schedules` テーブルに `job_state` 列が追加されますが、古い memtomem も引き続きそのデータベースを使えます。ポーリングの監視（macOS のデフォルト）では、memtomem の外で行った編集がインデックスに反映されるまでの時間が、書き込みから 5～6 秒ではなく、約 10～15 秒になります。以前の間隔を維持するには、`indexing.watcher_poll_interval_ms` を `1000` に設定し、サーバーを再起動してください。インストール済みパッケージの `memtomem/server/` ディレクトリに置いた `.env` は読み取られなくなったため、`memtomem/` またはその上のディレクトリに移してください。
- **0.7.13 より前から**: extra を指定した要件（`memtomem[all]==…`、`memtomem[onnx]==…`）で `uvx` を実行し、Python のバージョンを指定していない MCP エントリは、uv が 3.12 より古い Python を選ぶと、サーバーの起動前に停止することがあります（`No solution found`）。固定するバージョンを変更するときに、`uvx` のすぐ後ろに `--python 3.12` も追加してください（JSON または TOML の `args` 配列では先頭に `"--python", "3.12"`、OpenCode の `command` 配列では `"uvx"` のすぐ後ろ）。uv が Python をダウンロードしないように設定されている環境では、このエントリを使うコンピューターに Python 3.12 が必要になります。手動登録も残している Claude プラグインの利用者は、プラグインが `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server` を起動するようになったため、`mm doctor --claude-mcp` を実行し、手動で登録したエントリを合わせるか削除してください（[Claude Code](/ja/guides/connect-ai-client/#claude-code) を参照）。
- **0.7.14 より前から**: Web UI の OpenAPI スキーマは `/api/openapi.json` で提供され、ほかの `/api/*` と同じ Host と Origin の確認が適用されます。`/openapi.json` は 404 を返すようになったため、これを読み取るクライアント生成ツールやスクリプトの参照先を変更してください。`/api/docs` は変わりません。
- **0.7.15 より前から**: `update` ワークフローの名前は `harvest` に変わり、別名はありません。`/memtomem:harvest`（Claude Code）、`$memtomem:memtomem-harvest`（Codex CLI）、`/memtomem-harvest`（OpenCode、Cursor）、または `memtomem-harvest` スキル（Kimi Code、Antigravity CLI）を実行してください。手動でコピーしたスキルでは、削除するまで、古い `memtomem-update` フォルダが新しいフォルダの隣に残ります。たとえば、`~/.kimi-code/skills/memtomem-update/` や、Cursor または Antigravity CLI 用にプロジェクトに作成したコピーです。保存済みの項目は引き続き照合されます。`memory-update-item` タグ、`update-item:` キー、`mem_update_coverage` ツールの名前は変わりません。書き込みと `namespace.default_namespace` は、NUL 文字を含む名前空間も拒否します。移動先に NUL 文字を含む保存済みのポリシーは実行を拒否し、既存の行は移行されません。
- **0.7.16 より前から**: MCP の `mem_add` または `mem_batch_add` で `file=` を指定すると、解決後のパスと異なるパスは拒否されます。途中にシンボリックリンク、ジャンクション、`..` があるパスや、macOS の `/tmp`、シンボリックリンクのホームなどの別名が対象です。実際のディレクトリを直接指定してください。`mm add --file` では、独自のパスの確認が引き続き使われます。
- **0.7.17 より前から**: アップグレードする前に、すべての memtomem サーバー、共有デーモン、`mm web` を停止してください。0.7.17 の `mm upgrade`、`mm daemon stop`、`mm web stop` は、pid ファイルに記録された開始トークンを OS がその pid についてまだ報告している場合にだけ、プロセスにシグナルを送ります。0.7.16 以前が起動したプロセスには記録がないため、シグナルを送らずに拒否します。CLI をすでに置き換えた場合は、OS のツールでこれらのプロセスを停止するか、0.7.17 以降を実行する起動元から再起動して（先に MCP エントリの固定を変更します）、トークンを記録できるようにしてください。OS がトークンを報告しない場合は、OS のツールを使ってください。
- **0.7.18 より前から**: `indexing.supported_extensions` のリストを保存したことがない場合、次のスキャンから、コードの拡張子がさらに 17 種類インデックス化され、埋め込みも作成されます。エクスポートした認証情報を含むことが多い `.sh` スクリプトも対象です。以前の範囲を維持するには、アップグレードする前に、`~/.memtomem/config.json` の `indexing` セクションに `"supported_extensions": [".md",".json",".yaml",".yml",".toml",".py",".js",".ts",".tsx",".jsx"]` を追加してください（`mm config set` がこのリストに対応するのは 0.7.18 以降です）。0.7.17 で独自のリストを保存した場合は、その後の設定の保存で `indexing` の値が失われた可能性があるため、`indexing.memory_dirs` にすべてのディレクトリがあるか確認してください。`file:` URI で書いた `storage.sqlite_path` は拒否されるため、絶対パスに変更します。ハードリンクが複数あるメモリファイルは、名前が 1 つになるまで、追記、編集、削除を拒否します。`mem_dedup_remove` は、通常の `mm index <file>` でインデックスの記録を更新するまで、そのソースを拒否します。`read_only_memory_dirs` の同じルートに書き込む memtomem プロセスが複数ある場合は、まとめてアップグレードしてください。
- **0.8.0 より前から**: セキュリティ修正は 0.8.x だけに提供されます。特定のリリースに固定した MCP エントリやプラグインは、更新するまでそのバージョンを起動し続けます。Claude Code の自動化プラグインは、`PATH` の `mm` が、一緒にリリースされたバージョンと完全に一致する場合にだけフックを実行するため、両方をアップグレードしてください。`langchain-memtomem` 0.2.2 以前は 0.8.0 と一緒にインストールできないため、0.2.3 に上げてください。`mem_fetch` は `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` を使わなくなったため、これらのプロキシ経由でしかインターネットに接続できないコンピューターでは接続できません。`SSL_CERT_FILE` と `SSL_CERT_DIR` は引き続き有効です。`project_local` 階層の中にある `project_shared` 階層のノートは、`mm index --force <file>` を一度実行すると編集や削除ができるようになります。`mm init` の質問に順番どおり答えるスクリプトでは、埋め込みのリセットの質問が MCP の登録より前に表示されることに注意してください。プロジェクトが登録されている場合、すでに存在しないディレクトリからのプロジェクト範囲の検索は拒否されます。
- **0.8.1 より前から**: ストアが `kiwipiepy` トークナイザーを使っている場合や、日本語または中国語のノートを含む場合は、キーワードインデックスを一度再構築してください。ストアを開くすべてのプロセスを先にアップグレードしてから、[再構築の手順](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/configuration.md#rebuild-the-keyword-index)に従います。

  `croniter` ライブラリのバージョン 8 は、一部の cron 式を拒否し、別の一部を異なる日付として解釈します。主に、日と曜日または `#` を組み合わせた式が該当します。拒否された式は `mm schedule list` に表示されます。残りの式を確認する方法は[変更履歴](https://github.com/memtomem/memtomem/blob/v0.8.1/CHANGELOG.md)にあります。

  `embedding.base_url` と `llm.base_url` では、ホストの後の `@` を `%40` と書きます。`CLAUDE.md` などの指示ファイルの更新にも `mm context sync --include` を使っていた場合は、`--include` なしでも実行してください。MCP エントリで固定しているバージョンを 0.8.1 に変更し、Claude Code の自動化プラグインと `mm` CLI を一緒にアップグレードします。

0.6.5 以降、データベースはスキーマのバージョン 3 を使います。新しいバージョンのプロセスが初めて開くと移行され、それより前のプログラムは `This database has schema version 3, but this memtomem binary only supports up to 2` と表示して、データを変更せずに終了コード 1 で停止します。MCP エントリなど、以前の `memtomem==` バージョンに固定した独自のサーバーを起動するクライアントも、更新する必要があります。

### `mm uninstall`

プログラムの削除とは別に、`~/.memtomem/` の状態（設定、DB、設定の断片、バックアップ、アップロード）を整理します。`uv tool uninstall memtomem` などのパッケージマネージャーのコマンドは実行ファイルだけを削除するため、再インストールしたときに古い状態が残ります。v0.1.23 以降は、このサブコマンドで整理できます。

```bash
mm uninstall                  # interactive, removes ~/.memtomem state (not collection credentials)
mm uninstall -y               # skip the confirmation prompt
mm uninstall --keep-config    # preserve config.json + config.d/* + backups
mm uninstall --keep-data      # preserve the SQLite DB + ~/.memtomem/memories/
mm uninstall --force          # limited POSIX heuristics only; stop live writers first
```

デフォルトのディレクトリの外に設定した `storage.sqlite_path` も、一覧に含まれます。[ライブ検索コレクション](#mm-collection)の認証情報は OS の認証情報ストアにあり、削除されません。先に接続ごとに `mm collection disconnect <name>` を実行し、プロバイダーの設定で許可を取り消してください。MCP サーバーまたは[共有デーモン](#shared-daemon)の動作中は、開いている WAL ハンドルによってデータが壊れるおそれがあるため、実行を拒否します。先に停止してください（デーモンの場合は `mm daemon stop NAME`。`--force` を付けても、この確認は省略できません）。状態を削除するときは、停止したデーモンのログと古いセッションの記録も削除します。`--force` を付けても、動作中のインスタンスの登録記録、ライフサイクルの保護、信頼できないレジストリの状態、Windows で開いている SQLite データベースの確認は省略できません。外部エディターの MCP エントリ（`~/.claude.json`、`~/.codex/config.toml` など）は**検出して報告**するだけで、変更しません。Antigravity では、CLI の `~/.gemini/config/mcp_config.json`、以前の `~/.gemini/antigravity-cli/mcp_config.json`、IDE の `~/.gemini/antigravity/mcp_config.json`、VS Code 側の `~/Library/Application Support/Antigravity/User/mcp.json` が対象です。最後に、インストール方法に合わせた、プログラムを削除する正確なコマンド（`uv tool uninstall memtomem`、`pip uninstall memtomem` など）を表示します。

> 最初の手順全体は、[クイックスタート](/ja/guides/quickstart/)を参照してください。

<a id="complete-option-index-by-command"></a>
## コマンド別の全オプション

固定したソースにある、公開されている長い形式のオプションです。短い別名と、共通の `--help` フラグは省略しています。引数、デフォルト値、制約は、各コマンドの `--help` で確認してください。

| コマンド | オプション |
|---|---|
| `mm` | `--version` |
| `mm activity` | — |
| `mm activity log` | `--content`, `--json`, `--meta`, `--type` |
| `mm add` | `--allow-namespace-mix`, `--confirm-project-shared`, `--file`, `--force-unsafe`, `--json`, `--namespace`, `--scope`, `--tags`, `--title`, `--yes` |
| `mm agent` | — |
| `mm agent debug-resolve` | `--agent-id`, `--current-agent-id`, `--current-namespace`, `--include-shared`, `--no-include-shared` |
| `mm agent list` | `--json` |
| `mm agent migrate` | `--dry-run`, `--yes` |
| `mm agent register` | `--color`, `--description` |
| `mm agent search` | `--agent-id`, `--format`, `--include-shared`, `--no-include-shared`, `--shared-namespace`, `--top-k` |
| `mm agent share` | `--force-unsafe`, `--target` |
| `mm collection` | — |
| `mm collection connect` | — |
| `mm collection disconnect` | — |
| `mm collection list` | `--json` |
| `mm collection search` | `--json` |
| `mm config` | — |
| `mm config set` | — |
| `mm config show` | `--format`, `--json` |
| `mm config unset` | — |
| `mm context` | — |
| `mm context adopt` | — |
| `mm context copy` | `--apply`, `--as`, `--confirm-project-shared`, `--from`, `--to`, `--to-project`, `--yes` |
| `mm context detect` | `--include` |
| `mm context diff` | `--include`, `--scope` |
| `mm context export` | `--from`, `--no-versions`, `--out` |
| `mm context generate` | `--agent`, `--include`, `--label`, `--on-drop`, `--scope`, `--strict`, `--yes` |
| `mm context import` | `--apply`, `--as`, `--confirm-project-shared`, `--force-unsafe-import`, `--to`, `--to-project`, `--yes` |
| `mm context init` | `--confirm-project-shared`, `--force-unsafe-import`, `--include`, `--only`, `--overwrite`, `--scope` |
| `mm context install` | `--all`, `--force`, `--yes` |
| `mm context memory-migrate` | `--apply`, `--confirm-project-shared`, `--from`, `--to`, `--yes` |
| `mm context migrate` | `--apply`, `--confirm-project-shared`, `--force`, `--from`, `--to`, `--yes` |
| `mm context move` | `--apply`, `--confirm-project-shared`, `--from`, `--to`, `--to-project`, `--yes` |
| `mm context projects` | — |
| `mm context projects add` | `--label` |
| `mm context projects list` | `--json` |
| `mm context projects pause` | — |
| `mm context projects remove` | — |
| `mm context projects resume` | — |
| `mm context pull` | `--apply`, `--confirm-project-shared`, `--diff`, `--force-unsafe-import`, `--from`, `--json`, `--overwrite`, `--scope`, `--yes` |
| `mm context rescan` | `--json`, `--quiet`, `--scope` |
| `mm context seed-validation` | `--force`, `--json` |
| `mm context settings-copy` | `--apply`, `--confirm-project-shared`, `--event`, `--hook-command`, `--json`, `--matcher`, `--to`, `--to-project`, `--yes` |
| `mm context settings-doctor` | `--json`, `--scope` |
| `mm context settings-migrate` | `--apply`, `--confirm-project-shared`, `--from`, `--json`, `--to`, `--yes` |
| `mm context status` | `--all-projects`, `--scope` |
| `mm context sync` | `--all-projects`, `--force-unsafe`, `--include`, `--label`, `--on-drop`, `--runtime`, `--scope`, `--strict`, `--yes` |
| `mm context update` | `--all`, `--dry-run`, `--force`, `--force-head`, `--yes` |
| `mm context version` | — |
| `mm context version create` | `--note`, `--scope` |
| `mm context version delete-label` | `--scope` |
| `mm context version enable` | `--scope` |
| `mm context version list` | `--scope` |
| `mm context version promote` | `--scope`, `--to`, `--version` |
| `mm daemon` | — |
| `mm daemon status` | `--json` |
| `mm daemon stop` | `--grace` |
| `mm doctor` | `--apply`, `--claude-mcp`, `--json`, `--mcp-client`, `--reconcile` |
| `mm embedding-reset` | `--mode`, `--yes` |
| `mm gc` | — |
| `mm gc orphan-projects` | `--apply`, `--yes` |
| `mm gc orphan-sources` | `--apply`, `--under`, `--yes` |
| `mm index` | `--debounce-window`, `--flush`, `--force`, `--force-unsafe`, `--json`, `--namespace`, `--no-recursive`, `--reassign-namespaces`, `--recursive`, `--status` |
| `mm ingest` | — |
| `mm ingest claude-memory` | `--dry-run`, `--source` |
| `mm ingest codex-memory` | `--dry-run`, `--source` |
| `mm ingest gemini-memory` | `--dry-run`, `--source` |
| `mm init` | `--advanced`, `--api-key`, `--auto-ns`, `--db-path`, `--decay`, `--fresh`, `--include-provider`, `--mcp`, `--memory-dir`, `--model`, `--namespace`, `--non-interactive`, `--preset`, `--provider`, `--tokenizer`, `--top-k` |
| `mm mem` | — |
| `mm mem doctor` | `--apply`, `--fix`, `--json` |
| `mm mem init` | `--confirm-project-shared`, `--dry-run`, `--entry-files`, `--json`, `--scope` |
| `mm mem migrate-headers` | `--apply`, `--json` |
| `mm mem rescan` | `--json`, `--quiet`, `--scope`, `--source` |
| `mm mem rescan-files` | `--json` |
| `mm memory` | — |
| `mm memory doctor` | `--apply`, `--fix`, `--json` |
| `mm memory init` | `--confirm-project-shared`, `--dry-run`, `--entry-files`, `--json`, `--scope` |
| `mm memory migrate-headers` | `--apply`, `--json` |
| `mm memory rescan` | `--json`, `--quiet`, `--scope`, `--source` |
| `mm memory rescan-files` | `--json` |
| `mm memory verify` | `--all`, `--exit-code`, `--json`, `--limit`, `--namespace`, `--scope`, `--source-filter`, `--tag-filter` |
| `mm pinned` | — |
| `mm pinned compose` | `--agent`, `--agent-id`, `--max-chars`, `--no-rerank`, `--top-k` |
| `mm pinned delete` | `--agent`, `--agent-id`, `--confirm-project-shared`, `--scope` |
| `mm pinned get` | `--agent`, `--agent-id`, `--scope` |
| `mm pinned list` | `--agent`, `--agent-id`, `--json` |
| `mm pinned set` | `--agent`, `--agent-id`, `--confirm-project-shared`, `--content`, `--description`, `--file`, `--force-unsafe`, `--priority`, `--scope` |
| `mm purge` | `--apply`, `--json`, `--matching-excluded`, `--sample` |
| `mm quality` | — |
| `mm quality cases` | `--format`, `--status` |
| `mm quality compare` | `--fail-on-regression`, `--format`, `--out` |
| `mm quality experiment` | `--as-of`, `--baseline`, `--case`, `--format`, `--out`, `--policy`, `--profile` |
| `mm quality export` | `--case`, `--out` |
| `mm quality gate` | `--comparison-out`, `--format`, `--out`, `--policy` |
| `mm quality import` | `--replace` |
| `mm quality promote` | `--allow-unreplayable-filters`, `--name` |
| `mm quality replay` | `--as-of`, `--case`, `--format`, `--out` |
| `mm quality show` | — |
| `mm quality status` | — |
| `mm recall` | `--format`, `--json`, `--limit`, `--namespace`, `--scope`, `--since`, `--source-filter`, `--tag-filter`, `--until` |
| `mm reset` | `--backup`, `--force`, `--json`, `--yes` |
| `mm review` | — |
| `mm review approve` | `--reason`, `--reviewer` |
| `mm review evidence` | `--top-k` |
| `mm review list` | `--limit`, `--status` |
| `mm review recover` | `--actor`, `--limit`, `--stale-after-minutes` |
| `mm review reject` | `--reason`, `--reviewer` |
| `mm review scan` | — |
| `mm review show` | — |
| `mm schedule` | — |
| `mm schedule add` | `--cron`, `--job`, `--params` |
| `mm schedule delete` | — |
| `mm schedule list` | `--json` |
| `mm schedule run-now` | — |
| `mm search` | `--as-of`, `--format`, `--json`, `--namespace`, `--no-rerank`, `--scope`, `--source-filter`, `--tag-filter`, `--top-k`, `--translate` |
| `mm serve` | `--shared` |
| `mm session` | — |
| `mm session end` | `--auto`, `--json`, `--summary` |
| `mm session events` | `--json` |
| `mm session list` | `--agent-id`, `--json`, `--limit`, `--since` |
| `mm session start` | `--agent-id`, `--auto-end-stale`, `--idempotent`, `--json`, `--namespace`, `--title` |
| `mm session wrap` | `--agent-id`, `--title` |
| `mm setup` | `--agents`, `--memory-dir`, `--no-agents`, `--preset`, `--undo` |
| `mm shell` | — |
| `mm status` | `--format`, `--json` |
| `mm sync-doctor` | — |
| `mm tags` | — |
| `mm tags delete` | `--apply`, `--yes` |
| `mm tags list` | — |
| `mm tags merge` | `--apply`, `--into`, `--yes` |
| `mm tags rename` | `--apply`, `--yes` |
| `mm uninstall` | `--force`, `--keep-config`, `--keep-data`, `--yes` |
| `mm upgrade` | `--dry-run`, `--extras`, `--grace`, `--json`, `--version`, `--yes` |
| `mm version` | — |
| `mm warmup` | — |
| `mm watchdog` | — |
| `mm watchdog history` | `--hours` |
| `mm watchdog run` | `--json` |
| `mm watchdog status` | `--json` |
| `mm web` | `--allow-remote-ui`, `--background`, `--dev`, `--host`, `--log-file`, `--mode`, `--open`, `--port`, `--timeout`, `--trusted-host`, `--trusted-origin` |
| `mm web status` | — |
| `mm web stop` | — |
| `mm why` | `--format`, `--json`, `--namespace`, `--scope`, `--top-k` |
| `mm wiki` | — |
| `mm wiki agent` | — |
| `mm wiki agent commit` | `--canonical`, `--message`, `--vendor` |
| `mm wiki agent diff` | `--vendor` |
| `mm wiki agent lint` | `--vendor` |
| `mm wiki agent new` | `--editor` |
| `mm wiki agent override` | `--editor`, `--force`, `--vendor` |
| `mm wiki agent promote` | `--message`, `--project` |
| `mm wiki command` | — |
| `mm wiki command commit` | `--canonical`, `--message`, `--vendor` |
| `mm wiki command diff` | `--vendor` |
| `mm wiki command lint` | `--vendor` |
| `mm wiki command new` | `--editor` |
| `mm wiki command override` | `--editor`, `--force`, `--vendor` |
| `mm wiki command promote` | `--message`, `--project` |
| `mm wiki init` | `--from` |
| `mm wiki list` | `--type` |
| `mm wiki pull` | — |
| `mm wiki push` | — |
| `mm wiki remote` | — |
| `mm wiki skill` | — |
| `mm wiki skill commit` | `--canonical`, `--message`, `--vendor` |
| `mm wiki skill diff` | `--vendor` |
| `mm wiki skill lint` | `--vendor` |
| `mm wiki skill new` | `--editor` |
| `mm wiki skill override` | `--editor`, `--force`, `--vendor` |
| `mm wiki skill promote` | `--message`, `--project` |
