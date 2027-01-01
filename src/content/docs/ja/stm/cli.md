---
title: STM の CLI リファレンス
description: memtomem-stm の mms コマンド一覧。初期設定と登録、関連メモリの提示、フック、診断、プロジェクトとホストの管理、失敗時の --json 出力を確認できます。
---

`mms` コマンドは、`memtomem-stm` v0.8.6 パッケージと一緒にインストールされます。以下はトップレベルのコマンド一覧です。インストール済みのバージョンの正確なオプションは `mms <command> --help` で、実行中のバージョンは `mms --version`（または `mms version`）で確認してください。

STM への取り込みは元に戻せます。上流サーバーを STM プロキシの背後に移しても、元の登録は保存されます。期待した結果にならなければ、`mms eject` でホストの元の MCP クライアント設定に戻せます。

<a id="commands"></a>

<a id="setup--registration"></a>
## セットアップと登録

### `mms init`

常に同じ結果で最初の動作を確認するには、付属の読み取り専用デモを作成し、検出したクライアントを登録して、全体の診断を実行します。

```bash
mms init --demo --client auto
mms doctor
```

選択用のフラグを指定しない場合、ウィザードはまず既存の MCP クライアントの設定からサーバーを探し、選んだものを取り込みます（複数選択できます。プロジェクトローカルのエントリを対象にするには `--allow-project-configs` が必要です）。何も選ばなければ、設定を書き込まずに終了します。対象のエントリが 1 つもない場合にだけ、上流サーバーを手動で 1 つ入力するよう求めます。その後、任意で接続を確認し、プロキシの設定を書き込み、クライアントへの登録を案内します。`--demo` は検出を省略します。現在選べるクライアントは `auto`、`claude`、`codex`、`json`、`skip` です。`--mcp claude|json|skip` は互換用の書き方として残っており、両方のフラグを渡すとエラーになります。

| オプション | 説明 |
|---|---|
| `--config PATH` | プロキシ設定のパス（デフォルト `~/.memtomem/stm_proxy.json`） |
| `--no-validate` | 任意の接続確認を省略する |
| `--client auto\|claude\|codex\|json\|skip` | 現在のクライアント登録の方法を選ぶ |
| `--mcp claude\|json\|skip` | 以前の登録方法の、互換用の書き方 |
| `--resume` | プロキシの設定がすでにある場合に、クライアントの登録を続ける |
| `--demo` | 付属の、常に同じ結果を返す読み取り専用サーバーを設定する。0.8.4 以降は、`demo_issue_thread` に [`mms try`](#mms-try) と同じ設定を適用し、最後にクライアントで試すリクエストを表示する |
| `--freshness live\|balanced\|reuse` | キャッシュした応答の鮮度を指定するプリセット（デフォルト `balanced`） |
| `--allow-project-configs` | プロジェクトローカルの MCP 設定を検出することを承認する |
| `--replace-registration` | 選んだクライアントの既存の登録を置き換える |
| `--save-unverified` | 任意の接続確認に失敗しても保存する |
| `--json` | 結果を 1 つの JSON 文書として出力する |
| `--prune-originals` | セットアップに成功したら、取り込んだサーバーのホストへの直接の登録を削除する。[次の場合](#when-init-keeps-the-originals)を除く |
| `--lang en\|ko` | トークン数の上限に使う言語プリセット。`ko` は CJK 用の比率と上限を書き込む |

`--lang ko` は、韓国語 / CJK 用のトークン換算のデフォルト値として、`chars_per_token=1.85`、`default_max_result_chars=8500`、サーバーごとの `max_result_tokens=2000` を書き込みます。TTY でない環境で `--lang` を省略した場合は `en` になります。

`mms init` は通常、設定がすでにあると中止します。中断した登録を続けるには `--resume`、上流サーバーを追加するには `mms add`、プロキシの設定を変えずに別のホストを登録するには `mms register` を使います。

<a id="when-init-keeps-the-originals"></a>
#### init が元の登録を残す場合

0.8.6 以降の `mms init` は、次の場合、`--prune-originals` の有無にかかわらず、取り込んだサーバーの元の登録を削除しません。

- クライアントへの登録を省略した場合
- `mms` という名前の既存の登録を維持した場合
- 既存の `memtomem-stm` エントリを維持したが、それがこの設定を読み取る STM だと確認できない場合。Claude Code と `.mcp.json` では、`uvx memtomem-stm` のようなラッパーは STM と認識されません。Codex では、エントリがこの設定を読み取るかどうかだけを確認し、名前が同じなら STM とみなします。

この設定で STM を登録した後、同じディレクトリで `mms prune --all --config <path> --dry-run` を実行すると、削除できるエントリを確認できます。エントリを確認する基準は、上流リポジトリの [CLI ドキュメント](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#register)を参照してください。

取り込んだサーバー自体の名前が `memtomem-stm` の場合、その登録を置き換えると、`--prune-originals` を指定していなくても、元の登録はクライアントから削除されます。STM は `~/.memtomem/pruned_upstreams.json` へのバックアップを試み、できなければ警告します。

### `mms try`

自分のサーバーを STM 経由にする前に、STM が長いツール応答をどう処理するかを確認できます。`mms try` には引数もオプションもなく、設定も変更しません。

```bash
mms try
```

STM に付属する issue のスレッド（5 つの段階のコメントと最終的な決定からなる架空のデータ）を使い、ローカルの MCP セッションを実行します。

1. 付属のデモサーバーの `demo_issue_thread` ツールを直接呼び出します。
2. 同じツールを STM 経由で呼び出します。selective 圧縮、2,000 文字の上限を使い、応答キャッシュと関連メモリの提示は無効にします。最初の応答に最終的な決定とその根拠が含まれていない場合は、エージェントと同じように、`stm_proxy_select_chunks` で `Final decision` セクションを取得します。
3. 直接の応答と STM の応答の両方に決定とその根拠が含まれていることを確認し、文字数を表示します。
4. 関連メモリの提示を有効にして、STM 経由でスレッドをもう一度読みます。LTM サーバーの代わりに付属のサンプルサーバーを使い、STM が追加したサンプルのメモリを表示します。この実行は文字数の比較に含まれません（0.8.4）。

memtomem-stm 0.8.6 での実行例です。

```text
What was the final decision?
Trial settings: selective compression with a configured budget of 2,000 characters
Direct MCP: 10,036 text characters
STM: 1,494 text characters including follow-up responses
Follow-up calls: 1
Ship the SQLite cache with a one-hour TTL. The replay returned identical results on all 120 read-only requests.
In a separate run, STM added this bundled example memory to the issue response:
Earlier decision: cache TTLs above one hour served stale issue data in the March incident, so one hour is the ceiling.
New setup? See this in your client: mms init --demo --client auto
Try your own MCP: mms add --import
Defaults for a server you add: auto compression with a configured budget of 16,000 characters, unless your config sets another.
```

最後の行は、自分で追加するサーバーのデフォルト（`auto` 圧縮、16,000 文字の上限）を示します。付属のスレッドはこの上限に収まるため、デフォルトのままでは圧縮されません。

すべてのサーバーがローカルの stdio サブプロセスとして動作するため、ネットワーク、自分の LTM、クライアントの登録は必要ありません。比較用のプロキシの設定と、サブプロセスのユーザー状態（SQLite ストアとローカルの鍵）は、一時的なホームディレクトリに置かれ、コマンドの終了時に削除されます。サブプロセスには、このディレクトリが `HOME` として渡され、MCP SDK のデフォルトのシステム変数も渡されますが、手元の `MEMTOMEM_STM_*` の設定は渡されません。実行は 30 秒で停止します。最後の応答にメモリのブロックがない場合も失敗します。失敗すると終了コード 1 で終わり、`Error: Local comparison failed (<reason>).` と表示されます。理由には、メッセージではなく例外の種類またはコードだけが示されます。自分のサーバーを STM 経由にするには、[`mms add --import`](#bulk-import-from-mcp-clients) に進んでください。

### `mms register`

`mms init` の後に、MCP クライアントへの登録をもう一度実行します。初回に `skip` を選んだ場合や、クライアントの再インストール後に登録し直す場合に使います。

```bash
mms register --client auto           # detected supported client
mms register --client claude         # Claude Code
mms register --client codex          # Codex
mms register --client json           # write .mcp.json in cwd
mms register --client skip           # print manual registration hints
```

すべてのオプションは、`--config`、`--client auto|claude|codex|json|skip`、互換用の `--mcp claude|json|skip`（両方を渡すとエラー）、`--replace-registration`、`--json` です。繰り返し実行しても安全で、置き換えを指定しない限り、選んだクライアントの既存の登録は維持されます。

0.8.5 以降は、`mms` という名前で登録されたサーバーも STM の登録とみなします。この登録は維持され、`--replace-registration` を指定しても変更せずに終了コード 1 で終わります。そのサーバーが STM でない場合は、`mms register --client skip` で手動の登録手順を確認してください。

`.mcp.json` のエントリを置き換えると、リモートサーバーへの接続に使うフィールド（`url`、`headers`、`headersHelper`、`oauth`、`"stdio"` 以外の `type`）は削除されます。`env` が残るのは、元のエントリがコマンドのある stdio のエントリだった場合だけです。`mms init` が取り込んだエントリでない限りコピーは残らないため、必要な内容は先に保存してください。

既存の登録の確認に 15 秒以内に応答がない場合、古い登録を削除できない場合、`claude mcp add` がタイムアウトした場合も、2 つ目の登録を追加せずに終了コード 1 で終わります。`.mcp.json` に登録するのは、`claude` CLI がない場合か、`claude mcp add` がエラーを返した場合だけです。

`mms register` または `mms init` が書き込む登録には、関連メモリの提示の設定が 2 通りの形で含まれます。古いリリースが読み取る通常の変数 `MEMTOMEM_STM_SURFACING__USE_DAEMON`、`MEMTOMEM_STM_SURFACING__TIMEOUT_SECONDS`、`MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT` と、この 3 つをまとめた JSON オブジェクトの `MEMTOMEM_STM_SERVER_FLAGS` です。サーバーは、同じフィールドを設定するほかの環境変数の書き方よりも、この JSON オブジェクトを優先します。そのため、通常の変数だけを編集しても何も変わりません。`MEMTOMEM_STM_SERVER_FLAGS` の中の値も編集するか（この 3 つの変数だけをすべて含み、値が文字列の JSON オブジェクトである必要があります）、`--replace-registration` を付けて登録をやり直し、管理されたデフォルト値を書き込んでください。`MEMTOMEM_STM_SERVER_FLAGS` の形式または値が無効な場合、サーバーは起動時に終了コード 1 で停止し、変数名を示す行を表示します。0.8.0 より前に書き込まれた登録には、通常の変数だけが含まれます。

`mms register` は `<python> -P -m memtomem_stm` を書き込み（`mms init --demo` は `args: ["-P", "-m", "memtomem_stm.demo_server"]` を書き込み）、信頼できない作業ディレクトリを Python が `sys.path` の先頭に追加しないようにします（`GHSA-2p94-5932-5f3p`）。0.7.8 より前からアップグレードする場合は、`mms register --client json --replace-registration`（プロジェクトごとの `.mcp.json`）、`mms register --client claude --replace-registration`、`mms register --client codex --replace-registration` で既存の登録を更新してください（デフォルト以外の設定を使っている場合は、同じ `--config <path>` も渡します）。手動で編集したホスト設定では `"-m"` の前に `"-P"` を挿入し、`stm_proxy.json` の `upstream_servers.demo.args` は `["-P", "-m", "memtomem_stm.demo_server"]` に変更します（`mms init --demo --resume` は既存のエントリを変更しません）。

### `mms add <name>`

STM を通してプロキシする上流の MCP サーバーを登録します。

```bash
mms add filesystem --command filesystem-server --prefix fs
mms add github --command github-mcp --args "--token $GH_TOKEN" --prefix gh
mms add remote-api --transport streamable_http --url https://example/mcp --prefix api
mms add filesystem --command filesystem-server --prefix fs --validate
```

| フラグ | 説明 |
|------|-------------|
| `--command` | 実行するコマンド（stdio 接続） |
| `--args` | 空白で区切った引数 |
| `--prefix` | ツールの名前空間（`--from-clients` を使わない場合は必須）。ツールは `{prefix}__{tool}` として表示される |
| `--transport` | `stdio`（デフォルト）、`sse`、`streamable_http` |
| `--url` | `sse` / `streamable_http` のエンドポイントの URL |
| `--env KEY=VALUE` | 上流のプロセスに渡す環境変数（繰り返し指定可能） |
| `--header KEY=VALUE` | `sse` / `streamable_http` の平文のヘッダー（繰り返し指定可能。設定ファイルの権限は `0600`） |
| `--compression` | `auto`（デフォルト）、`none`、`truncate`、`selective`、`hybrid` |
| `--max-chars` | サーバーごとの文字数の上限。デフォルトでは省略され、何も書き込まず、モデルに応じた全体の上限（`default_max_result_chars`、デフォルト 16,000）を引き継ぐ。固定するには値を渡す |
| `--validate` | 保存する前にサーバーを確認する（MCP の initialize と list-tools） |
| `--timeout` | `--validate` を指定した場合の確認のタイムアウト（秒、デフォルト `10`） |
| `--json` | 結果を 1 つの JSON 文書として出力する |

<a id="bulk-import-from-mcp-clients"></a>
#### MCP クライアントからの一括取り込み

`mms add --from-clients`（別名 `--import`）は、Claude Desktop、Claude Code、プロジェクトの `.mcp.json` ファイルに登録されたサーバーを検出し、`mms init` と同じ検出と TUI の手順で、STM プロキシの設定（`stm_proxy.json`）に取り込みます。このプロキシの設定にすでに登録されているサーバーはスキップします（ホストの設定を `~/.mms/registry.toml` にコピーする [`mms import`](#mms-import) とは別のコマンドです）。

```bash
mms add --from-clients               # interactive bulk import
mms add --import                     # alias
mms add --from-clients --prune       # also remove the direct registration from each source client
```

取り込み後は同じサーバーに 2 通りの方法で接続できます。元のクライアントから直接接続する方法と、STM プロキシの名前空間を使う方法です。直接接続では、圧縮、キャッシュ、LTM の関連メモリの提示は使えません。取り込んだ各エントリには、元のクライアントの種類と元の登録のコピーも記録されるため、いつでも [`mms eject`](#mms-eject-name) で復元できます。

`--prune`（または TTY で表示される対話形式の確認。デフォルトは **No**）は、Claude Code のスコープごとに `claude mcp remove` を呼び出し、Claude Desktop の JSON をアトミックに書き換えて、二重の登録を解消します。削除する各エントリは、先に `~/.memtomem/pruned_upstreams.json` にバックアップされるため、整理も元に戻せます。TTY でない環境で `--prune` を指定しない場合は、削除手順だけが表示されます。取り込みは成功し、警告に手動で削除するためのコマンドが表示されます。

対話形式でサーバーを 1 つだけ取り込む場合は、先にプレビュー（`Preview: add <name> as <prefix>__… in <config>.`）を表示し、ターミナルでは `Save this upstream to STM?` と尋ねます（デフォルトは yes）。スクリプトからの実行を含め、`--json` なしで 1 つのサーバーを保存すると、次の手順が表示されます。`mms register --client claude|codex --config <config>` とクライアントの再起動、読み取り専用の `<prefix>__` ツールを 1 回呼び出すようクライアントに依頼するプロンプト、サーバーの MCP 呼び出し回数が増えたことを確認する `mms stats --week --source mcp --config <config>` です。元に戻すコマンドは、`--prune` を指定するか確認画面で削除を承認して、クライアントへの直接登録を削除したかどうかで変わります。削除していなければ `mms remove --config <config> -- <name>`、1 つでも削除していれば `mms eject --dry-run …`、続けて `mms eject … -- <name>` です。`remove` は、削除した登録を復元しません。取り込めるサーバーが見つからない場合は、Codex 専用の手順を案内します。`mms import --from codex` で Codex の stdio の定義をプレビューし、`--apply` でレジストリに追加し、プロジェクトに目印がまだなければ `mms project init` を実行し、`mms project enable` で選択して `mms project route` をプレビューします。

これらのコマンドに含まれるパスやサーバー名を出力の文字エンコーディングで表せない場合は、代わりに `# copy/paste hint unavailable: …` が表示されます（[出力の文字エンコーディング](#output-encoding)を参照）。

`NAME` / `--prefix` / `--command` / `--args` / `--url` / `--env` / `--header` / `--transport` / `--compression` / `--max-chars` とは同時に使えません。`--prune` には `--from-clients` / `--import` が必要です。 0.8.6 以降は、`--prefix=` のような空の値も同時に使ったものとみなし、終了コード 2 で終わります。

STM 自身とその LTM サーバーのエントリは、取り込みの候補に表示されません。0.8.6 以降は、`memtomem-server.exe` のような Windows の実行ファイル名も対象です。その場合、別のクライアントに同じ名前で登録された別のサーバーが、代わりに候補になることがあります。スクリプトで `--select NAME --prune` を実行すると、そのサーバーが取り込まれ、Claude Code、Claude Desktop、`.mcp.json` にある登録が削除されるため、先に取り込み元を確認してください。Cursor のエントリは削除されず、手動で編集する手順が表示されます。

<a id="host-discovery"></a>
#### ホストの検出

`mms init`、`mms add --from-clients`、`mms prune` は、Claude Code と同じ方法でその設定を読み取ります。`CLAUDE_CONFIG_DIR` が絶対パスなら `$CLAUDE_CONFIG_DIR/.claude.json`、それ以外は `~/.claude.json` を読み取り、その中のリポジトリのルートのプロジェクトエントリを使うため、サブディレクトリからもルートに登録されたサーバーが見つかります。リンクされたワークツリーやサブモジュールの中、または `.git` がシンボリックリンクの場合は、プロジェクトエントリを取り込みの対象として読み取りません。ただし、このような場所で、`mms init` が Claude Code に維持した `memtomem-stm` の登録を確認するときは、ほかのプロジェクトのエントリも見ることがあります。それらは、元の登録の削除を止めることしかありません。Claude Code がどのファイルを読み取るか STM が判断できない場合（相対パスまたは空の `CLAUDE_CONFIG_DIR`、設定済みの `CLAUDE_CODE_CUSTOM_OAUTH_URL`、Claude Code の設定ディレクトリにある以前の `.config.json` など）は、Claude Code のユーザーとプロジェクトのサーバーを読み取らず、その旨を表示します。`<cwd>/.mcp.json` は引き続き読み取ります。`mms import`、`mms host`、`mms eject` も同じルールに従います。

`mms import` と `mms host` は、Codex のユーザー設定を `$CODEX_HOME/config.toml` から、`CODEX_HOME` が未設定または空の場合は `~/.codex/config.toml` から読み取ります。`CODEX_HOME` が相対パスの場合や、パスに `.` または `..` の要素がある場合は、Codex の設定を読み取りません。

`mms init`、`mms add --from-clients`、`mms prune` は、STM を通らないサーバーの名前も、取り込まずに表示します。

- **Claude Code プラグインのサーバー**: `PATH` に `claude` がある場合、現在のディレクトリで `claude plugin list --json` を実行し、有効なプラグインが登録する各 MCP サーバーを、`/mcp` と同じ形式（`plugin:<plugin>:<server>`）で一覧表示します。STM はこれらのサーバーをプロキシしません。STM 経由にするには、`mms add … --validate` で追加してから、プラグイン側のサーバーを無効にしてください。`--json` では、行が `plugin_bypass` に入り、`/mcp` で無効にしたサーバーを確認できなかった理由が `plugin_bypass_disables_unread` に入ります（`"no_key"`、`"no_config"`、または理由が記録されていない場合は `null`）。共通の書き込みガードによるエンベロープ（`config_env_rejected`、設定のロックのエラー）には、どちらのキーも含まれません。`mms init` の結果の文書では、検出の前にセットアップが止まると、両方が `null` になります。
- コマンドの検出対象外にある **Codex の登録**: 名前だけを表示します（`--json`: `codex_extra_servers`。一覧を取得できなかった場合は `null`）。

`mms import` と `mms host status|scan|sync` は、これらの JSON フィールドは使わずに、同じサーバーを stderr に表示します。プラグインのサーバーを取り込むことも削除することもありません。`mms doctor` は WARN の行として報告します。ホストの CLI によるこれらの一覧の取得は任意で、ネットワークにリクエストを送ることがあります。省略するには `MMS_NO_HOST_PROBE=1` を設定してください。

<a id="numbers-stm-cannot-write"></a>
#### STM が書き込めない数値

0.8.6 以降の `mms` は、数値が `Infinity`、`-Infinity`、`NaN` として書き込まれることになる JSON の設定を書き込みません。これらは正しい JSON ではないためです。浮動小数点の範囲を超える数値も該当します。たとえば、STM は `1e400` を無限大として読み取ります。ファイルは元のまま残ります。STM のプロキシの設定と、`mms` が直接書き込むクライアントのファイルが対象です。値を手動で修正してから、コマンドをもう一度実行してください。各コマンドが確認する内容は、上流リポジトリの [CLI ドキュメント](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#numbers-stm-cannot-write)を参照してください。

### `mms list`

登録済みのすべての上流サーバーを、サーバーごとに一覧表示します。

```bash
mms list                             # human-readable
mms list --json                      # scriptable JSON
```

表の **ORIGIN** 列には、各上流サーバーの取り込み元が表示されます。値は元のクライアントの種類（`mcp-json`、`claude-user`、`claude-project`、`claude-desktop`）で、`mms add` で手動で追加したエントリは `-` です。末尾の `*` は、ホスト側の元の登録を削除し、STM の背後にだけ残っているエントリを示します。`mms eject <name>` で復元できます。v0.1.32 以降は **SURFACING** 列もあり、サーバーごとの `mms surfacing` の切り替えの状態を確認できます。

**SOURCE** 列は、各サーバーの定義がどこから来たかを `file`、`env`、`file+env` で示します。環境だけで定義されたサーバーにも行があります。**COMPRESSION** は、ファイルの値ではなく、解決後のサーバーのデフォルトを示します。`compression` を省略したサーバーは `default_compression` を引き継ぎ、`MEMTOMEM_STM_PROXY__*` の環境変数による上書きが適用されます。ファイルの検証に失敗した場合は、起動時に実際に使われる、環境 / デフォルト値による構成が表示されます。`unknown` が表示されるのは、環境が起動時に拒否される場合など、実行時の設定を組み立てられないときだけです。サーバーが 1 つ以上ある表の最後には `COMPRESSION shows the resolved server default; tool overrides may differ.` と表示され、ツールごとに明示した `compression` について、`"server"/"tool": strategy (tool override)` の行が 1 行ずつ続きます。表では URL のユーザー情報、クエリ文字列、フラグメントを取り除き、環境が関係する行（`env`、`file+env`）の引数は `[args hidden]` と表示します。サーバーごとの `max_result_chars` は、ツールごとの上書きがあると誤解を招くため、列がありません。`--json` または設定ファイルで確認してください。

上流サーバーがなく、実行時の設定が有効な場合、`mms list` は `No upstream servers configured.` に続けて ``Run `mms add` (or `mms init`) to register an upstream.`` と表示します。ファイルまたはプロキシの環境の検証に失敗した場合は、上流サーバーを追加しても解決しないため、この案内を省略します。

スクリプトでは、表を解析せずに `--json` を読み取ってください。`servers` は引き続きファイルの内容を示し、`effective_servers`、`server_sources`、`effective_compression`（キーはサーバー名で、`strategy`、`source`（`server` または `global`）、`tool_overrides` を含む）は実行時の内容を示します。実行時の設定を組み立てられない場合だけでなく、有効な設定にサーバーがない場合も、これらは `{}` になります。空だからといって、設定に失敗したとは限りません。失敗したかどうかは `config_valid` と `config_error` で確認してください。`effective_servers` の各エントリには、サーバーの解決後の `delivery_format` と、`tool_overrides` のエントリがある各ツールの解決後の形式を示す `tool_delivery_overrides` も含まれます。

### `mms status`

プロキシがセットアップ済みで、正しい設定を指しているかを確認します。サーバーごとの表示ではなく、設定の概要です。

```bash
mms status
mms status --json                    # scriptable JSON
```

v0.1.32 以降の `status` は概要だけを表示します。設定のパス、`enabled` フラグ、スキーマの検証の警告、`Servers: N (P host-pruned)` です。サーバーごとの詳細（圧縮方式、関連メモリの提示の状態）は `mms list` に移りました。`status --json` は、秘密情報を伏せた完全な `servers` を維持し、`server_count` / `pruned_count` と、`effective_server_count`（環境の解析の失敗によって起動できない場合は `null`）を追加します。`enabled` フィールドは、起動時の解析に成功する限り、環境による上書きを適用した後の実行時の値を示します。

通常の出力の最後には、次に行う操作が表示されます。ファイルのエラーでは ``Run `mms config validate` to fix the proxy file.``、環境が原因でサーバーが起動できない場合（例: `MEMTOMEM_STM_PROXY=[]`）は `Fix the runtime configuration named in the warning above first.`、サーバーが設定されている場合は `mms list` と `mms health` の案内、それ以外は `mms add` の案内です。`--json` には、この行は含まれません。

`Tuning` の行は、環境による上書きも反映し、`mms tune` が読み取るメトリクスのデータベースでサンプルが十分にあるツールの数を示します。該当するツールがない場合や、この設定を読み込めない場合は表示されません。

`list` と `status` は、サーバーの起動時と同じ方法で設定を検証するため、起動時に拒否される環境変数があると、設定は無効と表示されます。`config_error` は、値を含めずに、各エラーの場所と種類のコードを報告します。場所には環境変数名やヘッダー名などのキーが含まれることがありますが、値は含まれません。ファイルのエラーの詳細は、`mms config validate` で確認してください。

### `mms remove <name>`

登録済みの上流サーバーを削除します。

```bash
mms remove filesystem                # confirmation prompt
mms remove filesystem -y             # skip confirmation
```

取り込んだサーバーを削除すると、`mms eject` の案内が表示され、ホストの元の登録を失わずに復元できます。

### `mms prune`

`mms init` または `mms add --import` で上流サーバーを登録した後、元の MCP クライアント（Claude Code、Claude Desktop、プロジェクトの `.mcp.json`）に残っている直接のエントリを削除します。ツールの呼び出しが STM プロキシの経路だけを通るようになり、圧縮、キャッシュ、LTM の関連メモリの提示が適用されます。明示的に実行した場合にだけ動作するコマンドです。

```bash
mms prune --all                      # every dual-registered upstream
mms prune filesystem github          # specific names
mms prune --all --dry-run            # show what would be pruned, no writes
mms prune --all -y                   # skip the confirm prompt (CI)
```

各エントリは、削除する前に `~/.memtomem/pruned_upstreams.json` にバックアップされるため、元に戻せます。クライアントの元の登録を復元するには [`mms eject`](#mms-eject-name) を使ってください。上流サーバーのエントリは、STM のプロキシの設定（デフォルトは `~/.memtomem/stm_proxy.json`）に残ります。エントリに `origin` のメタデータがある場合、削除に成功すると、削除した元の登録ごとの状態がそこに記録されます。

0.8.6 以降の STM は、Claude Desktop のエントリを削除する直前に読み直します。バックアップした内容と一致しなければ、エントリをそのまま残して失敗と報告し、`mms prune` は終了コード 1 で終わります。`claude mcp remove` で削除するエントリには、この確認はありません。

`mms prune` は、STM 自身の登録だと認識したエントリを削除しません。`uv run python -m memtomem_stm` のようなラッパーで起動する STM は削除されることがあるため、先に `--dry-run` で確認してください。どのエントリを同じサーバーと判断するかは、上流リポジトリの [CLI ドキュメント](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#prune)を参照してください。

### `mms eject <name>`

`prune` の逆の操作です。取り込んだ上流サーバーをホストの元の MCP クライアント設定に復元し、復元を検証してから、STM のエントリを削除します。STM プロキシを試して、合わなければ安全に元に戻せます。複数の名前を一度に指定できます。

```bash
mms eject filesystem                 # restore to host config, then remove the STM entry
mms eject filesystem github          # several at once
mms eject filesystem --dry-run       # preview what would be restored
mms eject filesystem --keep          # restore to host but keep the STM entry (dual registration)
mms eject filesystem --yes           # non-interactive — skip the confirm prompt
```

取り込み時に記録したホストのエントリを元の場所にそのまま書き戻し、ホストの設定と照合して復元を検証した後にだけ、STM のエントリを削除します。どこかの段階で失敗しても、サーバーは少なくとも 1 か所に登録されたままです。最悪の場合でも、二重に登録されるだけで、失われることはありません。

`claude mcp add-json` による復元（復元先が `claude-user` と `claude-project` の場合）では、エントリの `env` と `headers` の値が `claude` のコマンドライン引数に表示されるため、[`mms import`](#mms-import) と同じ秘密情報の判定で確認します。TTY では該当するエントリごとに確認を求めます。`--json` を含む TTY でない実行では `--allow-argv-secrets` が必要で、`--yes` でこの確認を省略することはできません。0.7.10 以降、判定の対象となる値が増えたため、以前は通っていた復元用のスクリプトでも、このフラグが必要になることがあります。復元に失敗すると、手動で復元するためのコマンドが stderr と `--json` の `failed[].hint` に表示されます。秘密情報を含む内容全体が埋め込まれているため、ホストの設定自体と同じように扱ってください。

復元先のホストの設定を読み取れない場合や形式が正しくない場合、Claude Code のプロジェクトエントリが、リンクされたワークツリー、サブモジュール、シンボリックリンクの `.git` の背後で記録された場合、`eject` は `--force` を付けても拒否します。復元先が Claude Code の場合は、Claude Code がどの設定ファイルを読み取るか STM が判断できないときも拒否します（[ホストの検出](#host-discovery)）。これらの場合は、`stm_proxy.json` の `upstream_servers.<name>.origin.original` から手動でエントリを復元してください。

取り込み時の元のエントリの記録がない場合、`eject` は STM のエントリからクライアントのエントリを作ります。このとき、stdio のエントリの `command` が文字列でなければ拒否するため、先に `stm_proxy.json` のそのフィールドを修正してください。

| フラグ | 説明 |
|------|-------------|
| `--to TARGET` | 取り込み元の記録がないエントリの復元先（`claude-user` / `claude-project[:PATH]` / `mcp-json[:PATH]` / `claude-desktop`）。記録があるエントリでは無視される |
| `--keep` | ホストに復元するが、STM のエントリも残す（二重の登録） |
| `--force` | 内容の異なる、ホストの同名のエントリを上書きする |
| `--allow-argv-secrets` | `env` または `headers` に秘密情報と判定された値を含む、`claude mcp add-json` による復元を許可する（コマンドライン引数はプロセスの一覧に表示される）。TTY 以外では必須で、`--yes` には含まれない |
| `--accept-schema-loss` | 復元したホストのエントリの構造が元と一致しない場合でも、STM からの削除を続ける（デフォルトでは STM のエントリを残して失敗する）。検証でホストの設定を読み取れない場合や、エントリが見つからない場合は、このフラグを付けても STM のエントリを残す |
| `--dry-run` | 計画を表示する。書き込みは行わない |
| `--yes` / `-y` | 確認を省略する（スクリプト / CI / TTY 以外） |

<a id="surfacing--hooks"></a>
## 関連メモリの提示とフック

### `mms surfacing <server> [on|off]`

1 つの上流サーバーについて、関連メモリの自動提示を切り替えます。状態の引数を省略すると、現在の値を表示します。

```bash
mms surfacing filesystem             # show current state
mms surfacing filesystem off         # disable surfacing for this upstream
mms surfacing filesystem on          # re-enable
```

`surfacing_enabled` は、共有のプロキシの設定（`stm_proxy.json`）に書き込まれます。動作中のプロキシは再起動せずに読み込み直します。フラグはクライアントごとの環境ではなく共有の設定にあるため、この `mms` を通してプロキシするすべての MCP クライアントに同じ範囲が適用されます。仕組みは[関連メモリの自動提示](/ja/stm/surfacing/)を参照してください。

### `mms hook`

対応するホストの組み込みツールの呼び出しを、STM の関連メモリの提示につなぎます。Claude Code と互換性のあるホストは、これを `PostToolUse` フックとして呼び出します。JSON のペイロードが stdin に届き、`mms hook` は、提示するメモリを `additionalContext` に含められるフックの出力を表示します。Bash の出力の圧縮は別の機能で、Claude 専用です。`MEMTOMEM_STM_HOOK__COMPRESSION__ENABLED=1` で明示的に有効にし、フックのコマンドに `--host claude` を明示した場合にだけ出力を置き換えます。`mms hook` だけの場合はホストを自動判別しますが、Claude と Codex を区別できないため、出力を置き換えることはありません。0.7.10 以降、自動判別で Claude のアダプターに送られ、圧縮の対象になるはずだった呼び出し（圧縮処理の前のすべての確認を通過した Bash の結果）では、出力をそのまま渡しつつ、stderr に警告を表示し、最上位の `systemMessage` としても返します。

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Read|Grep|Glob|WebFetch|Bash",
        "hooks": [{ "type": "command", "command": "mms hook --host claude" }]
      }
    ]
  }
}
```

`mms hook install --host claude --apply` は、`--host claude` とデーモン、タイムアウト、クエリテキストの明示的なフラグを付けた同等のハンドラーを、Claude Code のユーザー設定（`$CLAUDE_CONFIG_DIR/settings.json`、なければ `~/.claude/settings.json`）に書き込みます。プロジェクトやローカルの設定には書き込みません。インストールとアンインストールが管理するのは、install が書き込むハンドラーだけです。具体的には、`hooks.PostToolUse[i].hooks[j]` にある `command` ハンドラーで、`args` キーがなく、`shell` がないか `"bash"` で、コマンドの行が `memtomem-stm hook --host claude` と完全に一致するものです。単独でも、`uv run --directory <absolute dir>` の後でもよく、その後ろには何もないか、install が書き込む順序で設定の語が続くものに限ります。install はこのハンドラーをその場で更新し、デーモン、タイムアウト、クエリテキストの設定を維持します。環境変数の接頭部分や、管理対象外のハンドラーから設定を読み取ることはありません。管理対象のハンドラーがほかにもあれば、更新するハンドラーに統合します。引き継ぐ設定に違いがある場合は、`--apply` の有無に関係なく拒否し、0 以外の終了コードで終わります。設定は変更せず、ハンドラーの場所と設定名をエラーに示しますが、値は示しません。設定の違いは `--daemon` / `--no-daemon` と `--surfacing-timeout` で解消でき、`--inherit-runtime-env` を使うと、設定の語のない 1 つのハンドラーに統合されます。それ以外の場合は、1 つを残して手動で削除してください。`mms hook --host claude` や `MEMTOMEM_STM_HOOK__COMPRESSION__ENABLED=1 mms hook` のように、STM のフックに見えるだけのハンドラーは、どちらのコマンドも変更せず、テキストではなく場所だけを表示します。install はその隣に自身のハンドラーを追加するため、古いハンドラーが不要なら手動で削除してください。`inf` や `nan` のような、フックが守れない期限は拒否します。すべてのホストの正確な照合ルールは、上流リポジトリの [CLI ドキュメント](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#install--uninstall--per-host-registration)にあります。既存の登録に `--host claude` を追加するには、手動で編集してください。

フックは常に終了コード 0 で終わります。関連メモリの提示や圧縮に失敗した場合や、デーモンに障害が発生した場合は、ホストのツールの出力をそのまま渡します。

Claude Code は長い Bash 出力をファイルに保存し、モデルにはプレビューを渡します。0.8.2 以降、フックはこのような出力を変更せず、`mms stats` では `host_persisted` として数えます。

| オプション | 説明 |
|---|---|
| `--host HOST` | ホストのアダプター。デフォルトの `auto` は、Cursor と Kimi のペイロードと、空でない Codex の `turn_id` を認識し、それ以外は Claude として扱う。認識できない値や値のない指定では、警告を表示して `auto` に戻る。出力の置き換えには、明示的な `claude` が必要。`mms hook install` と `uninstall` では `--host` が必須で、`claude`、`codex`、`cursor`、`kimi` のいずれかを指定する |
| `--use-daemon` / `--no-daemon` | この呼び出しでのデーモンの経路を上書きする |
| `--surfacing-timeout-seconds N` | LTM の検索の期限を上書きする。デーモン経由の場合も適用される |
| `--daemon-timeout-seconds N` | フックとデーモンの往復のタイムアウトを上書きする |
| `--persist-query-text` / `--no-persist-query-text` | この呼び出しでの、クエリテキストの保存の設定を上書きする |

0.8.0 以降、これらのフラグは、同じ設定を環境で指定するあらゆる書き方（変数の別の綴り、JSON ブロック内の大文字と小文字の違い、`null` ブロック）より優先されます。フックが起動するデーモンは、これらを `MEMTOMEM_STM_HOOK_FLAGS` で受け取り、この変数を読み取るのは `mms daemon run --detached` だけです。`--use-daemon` も `--no-daemon` も指定しない場合、経路は `hook.use_daemon`（`MEMTOMEM_STM_HOOK__USE_DAEMON`）に従います。

`mms hook install` と `mms hook uninstall` は、ホストのホームを示す変数（`CLAUDE_CONFIG_DIR`、`CODEX_HOME`、`KIMI_CODE_HOME`）が絶対パスの場合、その下の設定ファイルを使います。変数が相対パスの場合や、パスに `.` または `..` の要素がある場合、`CLAUDE_CONFIG_DIR` または `KIMI_CODE_HOME` が空の場合は、ホストがどのファイルを読み取るか STM が判断できないため、ホストのフックの設定を読み取りも変更もせず、エラーで終了します。空の `CODEX_HOME` は `~/.codex` を意味します。

### `mms daemon`

`mms hook` が使う、関連メモリの提示用のローカルデーモンを管理します。デーモンモードはデフォルトで有効（`MEMTOMEM_STM_HOOK__USE_DAEMON=1`）で、条件を満たす最初のフックの呼び出しで自動的に起動するため、通常は手動で起動する必要はありません。

```bash
mms daemon status                    # show whether the warm daemon is running
mms daemon status --json             # scriptable status
mms daemon start                     # start it explicitly
mms daemon stop                      # stop the daemon for this config
mms daemon stop --all                # also stop daemons under other config fingerprints
mms daemon restart                   # stop this config, then start it once
mms daemon run                       # foreground long-lived server loop
```

デーモンは現在の設定で LTM への MCP セッションを 1 つ開き、次の呼び出しに備えて接続を維持します。フックのコマンドにデーモン用のフラグがない場合に、従来どおり毎回プロセス内で処理するには、`MEMTOMEM_STM_HOOK__USE_DAEMON=0` を設定します（コマンドに明示的な `--use-daemon` または `--no-daemon` がある場合は、そちらが優先されます。`mms hook install` は、`--inherit-runtime-env` を指定しない限りこれを書き込みます）。デーモンが使えないときに、プロセス内の処理に切り替えるには `MEMTOMEM_STM_HOOK__FALLBACK=cold` を設定します。デーモンの応答が `busy` または `expired` の場合は、どちらの設定でも、その呼び出しの提示をスキップします。設定のフィンガープリントが異なるデーモンは、別の STM プロセスが使っている可能性があります。たとえば、MCP から起動したサーバーとシェルやフックとで `MEMTOMEM_STM_*` の値が異なる場合です。`--all` で停止する前に、`mms daemon status` で確認してください。

フックとデーモンの間のプロトコルのバージョンは、デーモンのフィンガープリントに含まれ、0.7.0 以降は v9 です。リリースのアップグレードに関する注意にプロトコルの変更が記載されている場合は、アップグレードの**前に**、STM を実行する MCP ホストを終了し、古いビルドで `mms daemon stop` を実行してください。新しいビルドは、古いビルドが起動したデーモンに接続できません。また、保留中の SQLite ストアを共有するプロセスは、同じバージョンで動作している必要があります。0.7.9 へのアップグレードではプロトコル v9 のままですが、フィンガープリントに `<data_dir>/stm-discovery.key` の鍵を使うようになります。そのため、以前のビルドが起動したデーモンは `foreign` として表示され、`mms daemon stop` や `restart` では操作できず、フックはその隣に新しいデーモンを起動します。macOS/Linux では `mms daemon stop --all` で停止し、Windows では一覧に表示されたプロセスを終了してください。その後、古い `stm-daemon-*.json` と `.lock` のファイルは削除できますが、`stm-discovery.key` は残してください。プロトコルのバージョンが変わらない場合でも、アップグレード後は MCP ホストを終了し、古いデーモンを停止して、動作中のプロセスに新しいコードと `-P` の起動フラグを反映させます（macOS/Linux では `mms daemon stop --all`。Windows では `--all` を付けても停止信号が送られないため、タスクマネージャーから古いデーモンのプロセスを終了します。`mms daemon` は設定を読み込むため、OTLP の `endpoint` が無効な場合は先に修正してください）。全手順は、上流リポジトリの[アップグレード手順書](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/guides/operations.md#upgrading)にあります。`idle_timeout_seconds=0` に固定したデーモンは、アイドル状態でも停止しないため、`mms daemon stop --all` で停止してください。Windows ではこのコマンドで終了できないため、代わりにタスクマネージャーからプロセスを終了します。

0.8.4 では、新しい設定 `surfacing.block_style` が含まれるため、フィンガープリントが再び変わります。0.8.3 以前が起動したデーモンには接続できなくなるので、MCP ホストを再起動し、同じ方法で古いデーモンを停止してください。デフォルトの設定では、アップグレード後の最初の対象となるフック呼び出しが新しいデーモンを起動し、その呼び出し自体は関連メモリを返しません。

`start`、`stop`、`status`、`restart` では `--hook-command claude` を使えます。登録済みのフックのコマンドのオプション（`--surfacing-timeout-seconds`、`--[no-]persist-query-text` など）は、フックが組み立てる設定に影響し、そのうち 2 つはデーモンのフィンガープリントに含まれます。そのため、シェルから `mms daemon` だけを実行すると、フックが使うデーモンとは別のデーモンを操作することがあります（デフォルトのインストールでは `--no-persist-query-text` が書き込まれます）。このオプションを付けると、`mms hook install --host claude` が Claude Code のユーザー設定に書き込んだ STM のフックのコマンドのオプションを、フックと同じように適用します。`start` が起動するデーモンにも、それらが渡されます。操作の対象は、`mms doctor` がフックのデーモンの経路で確認するデーモンです。`status` は、そのコマンドに `--use-daemon` / `--no-daemon` がある場合、それに基づいてフックがデーモンを使うかどうかを報告します。このオプションを使った実行のメッセージが `stop --all` を勧めることはありません。それは、フック自身のものを含め、`data_dir` の下で接続を受け付けているすべてのデーモンを対象とするためです。設定に install が管理する STM のフックのコマンドがない場合、2 つ以上ある場合、フックを実行する可能性があるが読み取れないコマンドがある場合、設定を読み取れない場合は、何もせずに終了コード 1 で終わります。フックのコマンドを読み取らない Windows では、常に同じ結果になります。それ以外の設定はシェルの環境から取得するため、Claude Code が異なる環境、作業ディレクトリ、STM のバージョンで実行するフックは、別のデーモンを使うことがあります。

`mms daemon stop` が終了コード 0 で終わるのは、対象のデーモンがすべて終了した場合、動作中のデーモンがない場合、見つかった記録が古かった場合だけです。それ以外の場合は、理由を stderr に表示して終了コード 1 で終わります。たとえば、5 秒待ってもデーモンが稼働中に保持するロックが解放されない場合、pid にシグナルを送れない場合、Windows で、シグナルによる代替手段が必要なデーモンがまだ接続を待ち受けている場合です。`--all` は合計で最大 10 秒待ち、終了時に、ハンドシェイクのないデーモンがまだロックを保持しているか、そのロックを確認できない場合は、終了コード 1 で終わります。`data_dir` が存在しても一覧を取得できない場合は、ほかの構成のデーモンを 1 つも停止せず、終了コード 1 で終わります。`stm-discovery.key` を読み取れない、または形式が正しくない場合、`start`、`stop`、`restart`、`status` は終了コード 1 で終わります。`mms daemon restart` は、停止の段階が成功した後にだけ、代わりのデーモンを起動します。

ハンドシェイクがなく、デーモンがロックを保持しているか、ロックの状態を確認できない場合、`mms daemon status` はこの設定のデーモンを `starting` または `unknown` と報告します。`mms daemon status --json` は、設定のフィンガープリントが異なる動作中のデーモンを `foreign` のエントリとして一覧表示します。各エントリには `fingerprint`、`pid`、`host`、`port`、`idle_shutdown_seconds`、`exits_when_idle` が含まれ、認証トークンは含まれません。`exits_when_idle` は、アイドル時に停止するデーモンでは `true`、停止しないデーモンでは `false`（`idle_shutdown_seconds` は `null`）です。ハンドシェイクに情報がない場合や、デーモンが書き込むはずのない値がある場合は `null` です。エントリには `listening` と `lock` も含まれます。ハンドシェイクなしでロックを保持しているほかのデーモンは、`handshake_absent: true` と `pid` の `null` で示されます（テキスト出力では `pid=?`）。鍵を読み取れない場合、`status --json` は `"state": "unknown"` と `error` を報告します。鍵がなく `data_dir` を走査できない場合は、以前のビルドの `"stale"` の代わりに `"unknown"` を報告します。記録を読み取れないほかのデーモンは、ロックが保持されているか、ロックを確認できない間だけ表示され、`handshake_unreadable: true` が設定され、`pid`、`host`、`port`、`idle_shutdown_seconds`、`exits_when_idle` は `null` になります。`data_dir` が存在しても一覧を取得できない場合、`foreign` は `null` になり、`foreign_error` にエラーのクラス名が入ります。`queue` オブジェクトと、テキスト出力の `queue:` 行は `pre_auth_evictions` を報告します。デーモンは、まだ認証されていない接続を最大 64 件保持し、それを超えると最も古い接続を切断して、切断した件数をここに表示します。

<a id="diagnostics--tuning"></a>
## 診断と調整

### `mms health`

登録済みのすべての上流サーバーを確認し、MCP の接続状態を報告します。出力の形式は `status` / `list` と同じです。

```bash
mms health                           # human-readable
mms health --json                    # scriptable JSON
mms health --timeout 5               # per-server connect timeout (seconds)
mms health --names                   # also flag tools whose proxied name overflows the 64-char MCP limit
```

`--names` を使うと、登録後に気付かないうちに消えた上流ツールを見つけられます。組み立てた `mcp__<server>__<prefix>__<tool>` という名前が MCP の 64 文字の上限を超えると、このようなことが起こります。

確認するサーバーは、ファイルのエントリに環境による上書き（`MEMTOMEM_STM_PROXY` / `MEMTOMEM_STM_PROXY__UPSTREAM_SERVERS…`）を適用したもので、`mms doctor` が確認するものと同じです。環境だけで定義された上流サーバーも確認し、`--json` の `servers` に表示します。`command` など、環境で上書きしたフィールドには、環境の値を使います。実行時の設定、または上書きを適用した結果の検証に失敗すると、`health` はファイルで宣言されたサーバーを確認します。その場合も、ファイルの `upstream_servers` はオブジェクトである必要があり、`null` やリストの場合は、確認の前に終了コード 1 で終わります。`"bad": 7` のようにオブジェクトでないサーバーのエントリは、スキップして無効な設定として報告し、`health` は終了コード 0 で終わります。

`health` は、上流サーバーごとの**サーキットブレーカー**の行も表示します。v0.1.32 以降、サーキットブレーカーはデフォルトで有効です。呼び出しが 3 回続けて失敗すると、その上流サーバーのツールは約 60 秒間、呼び出しのたびに再試行や期限を使い切る代わりに、`circuit_open` で直ちに失敗します。キャッシュされた応答は引き続き返され、ほかの上流サーバーには影響しません。常に再試行する以前の動作に戻すには、`stm_proxy.json` の上流サーバーに `circuit_max_failures: 0` を設定してください。

`health` と `doctor` は、サーバーの起動時と同じ方法で設定を検証します。`MEMTOMEM_STM_PROXY='[1]'` のように起動時に拒否される環境では、`health` が `config_valid: false` を報告します。エラーのテキストでは、拒否された値と例外メッセージを省略し、一部のフィールドを伏せます。

- 設定のエラーには、場所と種類だけを表示します。
- 確認の失敗には、URL、引数、ヘッダーが含まれる可能性のある例外のテキストではなく、例外の種類（`ConnectError`、`HTTP 401 (HTTPStatusError)`、`MCPError -32602 (Invalid params)`）を表示します。`mms add --validate` と取り込みの検証も同じです。元のメッセージを確認するには、サーバーのコマンドを実行するか、エンドポイントに直接接続してください。
- URL からは、クエリ文字列とフラグメントを取り除きます。
- フィードバックまたはメトリクスの DB の SQLite エラーは、`DatabaseError (SQLITE_CORRUPT)` のように表示します。
- stdio の LTM サーバーの起動引数は `<command> [args hidden]` と表示します。`--json` では、`surfacing.ltm_server.args` に引数ごとに 1 つの `<REDACTED>` が入るため、スクリプトから数えられます。値を確認するには、`MEMTOMEM_STM_SURFACING__LTM_MCP_ARGS` を直接読み取ってください。

`--json` には、`doctor` が表示するものと同じ行を持つ `surfacing.runtime_profile_checks` も含まれます。

### `mms doctor`

ステータス、接続状態、設定の確認を、1 つの PASS/WARN/FAIL の報告にまとめて実行します。デフォルトでは読み取りだけを行い、状態を変更することも LTM を検索することもありません。FAIL があれば終了コード 1、WARN だけなら 0 で終わります。

```bash
mms doctor
mms doctor --json --timeout 5
mms doctor --measure-ltm             # five read-only searches through an already-running daemon
```

オプション: `--config`、`--json`、`--timeout`、`--measure-ltm`。測定のために、停止しているデーモンを起動することはありません。

起動時に拒否される環境変数があると、`config schema` の確認が FAIL になり、`doctor` は終了コード 1 で終わります。自動提示の判定ログに集計対象の記録がある場合は、参考情報として `surfacing opportunities` も表示されます。アップグレード後のプロセスが `stm_feedback.db` を開くまで、`doctor` は新しいテーブルがないと報告します。エラーの表示は [`mms health`](#mms-health) と同じです。WARN の行には、STM の外にある Codex の MCP 登録（`codex_extra_servers`）と、STM を通らない Claude Code プラグインのサーバー（`plugin_bypass`）も表示されます。これらの一覧は `MMS_NO_HOST_PROBE=1` で省略できます。0.7.10 以降、`hook registration` 行（`--json` では `"id": "hook_registration"`）は、Claude Code のユーザー設定にある `PostToolUse` ハンドラーを読み取ります。STM のフックのコマンドに `--host claude` がない場合、フックを実行しない場合、通常の語だけで構成されていないため確認できない場合（引用符、`$HOME` または `~`、別のランチャー。Windows では、シェル形式のすべてのコマンド）に、コマンドのテキストではなく場所を示して WARN を表示します。設定ファイルを読み取れない場合は、理由を示す WARN になります。この行が表示されるのは、STM のフックと思われるハンドラーがファイルにある場合と、ファイルを読み取れない場合だけです。そのため、以前は通っていた構成でも WARN が表示されることがありますが、終了コードは変わりません。`next:` 行の案内に従って手動で編集してください。`mms hook install --apply` は使いません。install が置き換えるのは自身が書き込む形式のハンドラーだけで、`mms hook` や `NAME=value mms hook` など、ほかの STM のフックの行は、追加するハンドラーの隣にそのまま残ります。PASS は、この行が認識したコマンドだけを対象とするため、ラッパースクリプト経由で実行するフックは見落とすことがあります。プロジェクト、ローカル、管理対象の Claude Code 設定は読み取りません。

0.8.4 以降の `doctor` は、`mms` という名前で登録された STM も見つけます。クライアントの CLI が応答しない場合は、登録の有無を判断できないと表示します。確認した stdio サーバーが失敗した場合、stderr は最後の 20 行までしか表示しません。共有デーモンを使う場合は、見つからない LTM コマンドの名前も示します。

0.8.6 以降の `compression tuning` の確認は、環境による上書きも反映し、`mms tune` が読み取るメトリクスのデータベースに、サンプルが十分にあるツールがあるかを調べます。実行時の設定を利用できない場合は、確認しなかったと表示します。

0.8.0 以降、Claude Code のユーザー設定に、`mms hook install` が管理するハンドラーがちょうど 1 つあり、STM のフックを実行する可能性のあるものがほかにない場合、doctor はそのコマンドのフラグを適用して、フックと同じ設定を再現します。`ltm server` 行は、その設定で使われる経路を確認し、新しい `env overrides` 行は、設定を再現できるかどうかを報告します。案内には `mms daemon start --hook-command claude` が示されることがあります。それ以外の場合、doctor は自身の環境だけを読み取り、その理由を表示します。ホストではなく自身の環境を読み取るため、結果がフックと異なることがあります。`--config` を指定した場合、独立したデーモンに関する案内では、そのファイルを使ってデーモンのコマンドを実行する方法が示されます（Windows では、`MEMTOMEM_STM_PROXY__CONFIG_PATH` を自分で設定します）。各行の条件は、上流リポジトリの [CLI ドキュメント](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#doctor)にあります。

### `mms config validate`

環境による上書きを適用せず、JSON ファイルを書かれたとおりに厳密に検証します。ファイルがない場合、解析やスキーマのエラー、不明なキーがある場合は、0 以外の終了コードで終わります。

```bash
mms config validate
mms config validate --config ./stm_proxy.json --json
```

### `mms stats`

ストアの作成や移行を行わずに、保存された圧縮と関連メモリの提示の統計を読み取ります。圧縮、progressive 配信、関連メモリの提示の合計は、全期間ではなく、まだ残っている行を対象とします（キャッシュのブロックは例外で、下で説明します）。圧縮の行は、出所（`mcp`、`hook`）ごとに `proxy.metrics.max_history` に近づくように、削除を行うプロセスの値に従ってまとめて削除されます。そのため、出所ごとの行数がこの設定の値を超えることがあります。progressive の読み取りと関連メモリの提示の行は、保存期間が過ぎると削除されます。`mms hook` は、`metrics.db_path` と `metrics.max_history` をプロキシの設定ファイルからではなく、自身の環境から取得します。フックの行の保存先を変更するには、フックの環境にも `MEMTOMEM_STM_PROXY__METRICS__DB_PATH` を設定してください。設定しないと、`--source hook` は、フックが書き込んでいないファイルを読み取ります。

```bash
mms stats [--config PATH] [--tool TOOL] [--source mcp|hook] [--all-time | --week] [--json]
```

CLI が確認できるのは、ディスクに保存されたメトリクスだけです。プロセス内の実行中のカウンターは、可観測性の MCP ツールで確認できます。

- **圧縮の測定**: 圧縮の統計は、関連メモリを添える前の最初の応答テキストを測定し、続きの `stm_proxy_read_more` の読み取りは含みません。
  - 明示的な `progressive` の応答が分割されると、最初のチャンクとフッターが行に記録されるため、これらのツールでは削減率が高く表示されます。
  - `mms stats` は、この集計方法になる前に記録された、成功した MCP の行について警告します。
  - `--json` の概要には、`initial_response_calls`、`unclassified_mcp_calls`、`measurement` の説明が追加されます。
  - `Context query supplied on N of M observed live MCP responses` という行は、残っている実際の MCP の行のうち、クエリの出所が記録されたもの（M）の中で、エージェントの `_context_query` 引数があったもの（N）を数えます。M が 0 の場合、`--source hook` の場合、`--all-time` の場合は表示されません（`--json`: `compression.context_query`）。
  - 実験的な [structured 配信](/ja/stm/compression/#structured-chunk-delivery)を使った呼び出しは、別の `Structured delivery:` 行で数えられ（呼び出し数、シリアライズ後の基本の文字数、測定した MCP のバイト数。`--json`: `compression.structured_delivery`）、削減率には含まれません。
- **`--all-time`**: 圧縮、progressive 配信、関連メモリの提示のブロックを、全期間の合計に切り替えます。関連メモリの提示の障害は、7 日間の範囲のままです。`--json` では、各ブロックの範囲が `compression_scope`、`progressive_scope`、`surfacing_scope`（`retained` または `all_time`）に示されます。progressive と関連メモリの提示の全期間の合計は、残っている行と、0.8.0 以降のプロセスが作成する集計を組み合わせたものです。それより前に削除された行は含まれず、集計がないか確認に失敗したブロックでは、全期間の合計を報告しません。フックのステータスの件数は、集計を信頼できない場合、残っている行の値に戻ります（テキスト出力には `(retained rows)` と表示されます）。条件は[上流リポジトリの CLI ドキュメント](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats)にあります。圧縮の全期間の合計は、残っている行と、削除されたすべての行の日別の集計（日、出所、サーバー、ツールごと）を残す `proxy_metrics_daily` テーブルを合わせたものです。このテーブルは、0.7.7 以降でメトリクスを書き込むプロセス（MCP サーバー、`mms hook`、`mms tune`）が、メトリクスのデータベースを初めて開いたときに作成されます。それより前に削除された行は復元できず、**Incomplete before** 行に時期と件数が表示されます。0.7.10 以降の書き込みプロセスが初めてデータベースを開くと、`proxy_metrics` に `hook_compression_status` 列も追加され、削除された行のフックのステータスを残す、削除の対象にならない 2 つ目のテーブル `proxy_metrics_hook_status_daily` が作成されます。同じファイルを共有する古い STM が書き込む行は、`not recorded` と表示されます。
- **`--week`**: 報告を、現在の UTC の日付とその前の 6 日間の、ツールごとの概要に置き換えます。プロキシした MCP ツールごとに、呼び出し回数、最初のテキストで節約した文字数、キャッシュで省略した上流の呼び出し回数、続きの `read_more` / `select_chunks` の回数を表示し、その後に `mms hook` のツールごとの記録を表示します。`--tool` と `--source` で絞り込めますが、`--all-time` と組み合わせると使い方のエラーになります。節約した文字数は最初の応答だけを対象とし、集計方法が対応している呼び出しだけを数えるため、呼び出し回数より少ない呼び出しの値になることがあります。STM が計算できない値は `n/a`（`--json` では `null`）と表示され、0 という意味ではありません。MCP の利用がない場合は、記録を作る方法として、読み取り専用の呼び出しを STM 経由で行って再実行するよう案内し、上流サーバーが設定されていなければ、先に `mms add --import` を案内します。`--json` では、独自の文書（`start_utc`、`through_utc`、`mcp`、`hook`、`available`、`errors` と、設定の状態、絞り込みの条件）を出力します。各フィールドと、`n/a` になる条件は、上流リポジトリの [CLI ドキュメント](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats)にあります。
- **キャッシュ**: `Proxy / Cache` ブロックは、応答キャッシュの検索（ヒット、ミス、保存対象外）、保存できる検索でのヒット率、キャッシュから返した文字数を、日別の `proxy_cache_daily` テーブルから報告します。このテーブルは削除されず、0.7.11 以降の書き込みプロセスが作成した時点から数えます。`proxy.enabled`、`proxy.cache.enabled`、`proxy.metrics.enabled` のいずれかが false の場合は `Not collecting` と表示します。キャッシュの対象はプロキシしたツールだけなので、`--source hook` ではこのブロックを省略します。`--json` では `cache` です。保存できる検索が 1 件もない場合、ヒット率は `n/a (no storable lookups)` になります。
- **圧縮の履歴のリセット**: 消去するのは圧縮の履歴だけで、キャッシュ、progressive 配信、関連メモリの提示の履歴は残ります（それらのテーブルは、上流リポジトリの [CLI ドキュメント](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats)を参照）。1 つのトランザクションの中で、`proxy_metrics` を先にして、両方のテーブルの行を削除します: `BEGIN IMMEDIATE; DELETE FROM proxy_metrics; DELETE FROM proxy_metrics_daily; COMMIT;`。逆の順序にすると、削除する行の集計が日別のテーブルに再び書き込まれます。トランザクションを使うのは、2 つの文の間に別のプロセスが書き込むのを防ぐためです。`proxy_metrics_daily` の行を削除すると、3 つ目のトリガーによって、同じ日、サーバー、ツールのフックのステータスの行も削除されます。そのため、このトリガーがあれば、同じ文で `proxy_metrics_hook_status_daily` もリセットされます。書き込むトリガーがある間は、どちらの日別テーブルにも `DROP` を実行しないでください。削除処理が `no such table` で毎回失敗し、それを引き起こした書き込みも取り消され、起動時の照合も失敗します。
- **出所ごとの行**: プロキシした MCP ツールと `mms hook` の両方の行がある場合、圧縮のブロックの合計の下に、それぞれの削減率を示す `mcp` 行と `hook` 行が表示されます。すべての行が structured 配信の場合など、テキストの文字数がない出所には、代わりに `no text ratio` と表示されます。`--json` では `compression_by_source` に入り、`--source` を指定した場合は `null` です。0.7.10 以降、`mms hook` は、行の `server` にホストを `builtin:<host>`（`builtin:claude`、`builtin:codex` など）として記録します。アップグレード前に書き込まれた行は `builtin` のままなので、1 つのツールに両方が表示されることがあり、`server = 'builtin'` というクエリは新しいフックの行に一致しません。追加の情報がある場合、`hook` 行はホストごとに分かれます。出力を置き換えられないホスト（Codex、Cursor、Kimi）には `measured only` と表示し、ホストのない行は `(host not recorded)` にまとめます。出力を置き換えられる各ホストには、圧縮の段階の判定ごとに行数を示す `status:` 行が付きます（例: `compressed`、`below_threshold`、`--host claude` のない登録での `replacement_not_requested`）。0.8.5 以降は、各件数の後ろに、その呼び出しの元の文字数が `(N chars)` として表示されます。`--json` では `hook_by_host` と `hook_status` が追加されます。ツールごとの表のサーバー列の幅は 14 文字です。
- **progressive 配信**: ページに分けた応答について、生成した文字数とエージェントに届いた文字数を比べます。記録されたすべての読み取りを数えるため、繰り返し読み取ると比率が 100% を超えることがあります。`--tool` では絞り込めますが、`--source` では絞り込めません。`--all-time` を指定しない限り、残っている最も古い行までを対象とし、`--json` では `progressive` として表示されます。
- **設定の状態**: 通常の報告の `Config :` 行と、どちらの `--json` の文書にもある `config_status` は、`ok`、`missing`、`invalid`、または `MEMTOMEM_STM_PROXY` ブロックが拒否された場合の `env_rejected` になります（[`config_env_rejected`](#--json-failure-documents) を参照）。
- **無効な設定ファイル**: この場合、`mms stats` は、組み込みのデフォルト値ではなく、サーバーが環境から組み立てる設定を読み取ります。環境変数で場所を変更したデータベースがあれば、それを読み取り、`Enabled` / `Servers` 行（`--json` では `enabled` / `servers`）には環境の値が表示されます。
- **エラーの件数**: プロキシ自身の呼び出し処理が記録した `lock_timeout` と `internal_error` の行を、エラーとして数えます。アップグレード前に記録された行は書き換えられません。
- **関連メモリの提示:**
  - 実際に表示したイベントだけを、提示として数えます。
  - 効果測定のためにメモリを提示しなかった呼び出しは `withheld (holdout)` 行に、自動提示の判定ログは `opportunities` 行に表示されます。集計対象の記録がない行は表示されません。
- **関連メモリの提示で増えた文字数**: `surfacing added` 行は、提示した関連メモリが MCP の呼び出し、キャッシュのヒット、フックの呼び出しに追加した文字数を示します（0.8.4）。アップグレード前に記録された呼び出しには値がありません。`--json` では `mcp_surfacing`、`hook_surfacing`、`cache` の `surfacing` です。
- **ツールごとの行**: 表と `by_tool` は、両方の出所を通してサーバーとツールごとに行をまとめるため、フックのツールはホストのラベルごとに 1 回ずつ表示されます。0.8.5 以降、削減がなかった MCP の行の下には、その呼び出しで記録された圧縮方式を示す `strategy:` 行が表示されます（`--json` では `mcp_strategies`）。
- **ツールごとの `tuner_calls`**: 残っている行を対象とする `--json` では、ツールの `calls` が一致するすべての行を、`tuner_calls` が自動調整に使う行を数えます。メタデータによる処理の省略が記録された行は、自動調整のプロファイルから除外されるため、`tuner_calls` にも含まれません。`compression_strategy` 列のないデータベースでは、すべての行を数えます。全期間の `by_tool` のエントリには `tuner_calls` がありません。
- **不明な値**: STM の定義にない評価や提示の判定は、`other` に数えます。
- **`--json` のエラー**: ブロックの `error` フィールド（`compression`、`progressive`、`surfacing`、`cache`。`--week` では `errors` オブジェクト）にあるストアのエラーは、`DatabaseError (SQLITE_CORRUPT)` のような種類で示されます。

### `mms tune`

既存のメトリクスとフィードバックのストアから求めた、ツールごとの圧縮の推奨をプレビューまたは適用します。

```bash
mms tune [--config PATH] [--since-hours 24] [--tool TOOL] [--json]
mms tune --apply [--yes]
```

デフォルトはプレビューです。`--apply` は、日時付きのバックアップを作成し、設定のロックの中で、承認された `tool_overrides` を書き込みます。動作中のプロキシはそれを読み込み直します。`mms stats` とは異なり、tune は、すでにあるストアに対して、繰り返しても安全なスキーマの移行を実行することがあります。

`--since-hours` は 0 より大きい値にする必要があります。保持されている行をすべて読み取るには `inf` を指定します。その場合、`--json` の `since_hours` は `null` になります。0.8.6 以降、0、負の数、`nan` は使い方のエラー（終了コード 2）です。

`--tool ""` のような空のフィルターに一致するツールはありません。すべてを分析するには `--tool` を省略してください。特に、`mms tune --apply --yes --tool ""` は上書きを何も書き込みません。

現在の設定から決まる方式が `none` のツールでは、その経路が上限を読み取らないため、`max_result_chars` は推奨されません。明示的な `progressive` のツールで推奨されるのは、実験的な [structured 配信](/ja/stm/compression/#structured-chunk-delivery)（`delivery_format: "structured"`）の場合だけです。この場合、上限はシリアライズ後の各フレームに適用され、`missing_example` のフィードバックに基づいて引き上げが推奨されます。引き上げを推奨するのは、`current` に示される現在の上限を超える場合だけです。3 件以上の報告のうち最も多いフィードバックが `missing_example` のツールでは、引き下げを推奨しません。`token_estimation_mode: "unicode"` でサーバーのトークン数の上限を引き継ぐツールでは、上限は推奨されません。比率に基づく推奨は、現在の集計方法で記録された行だけを使うため、古い行しかないツールでは、新しい呼び出しが蓄積されるまで推奨は表示されません。

### `mms selection replay`

機密情報を除いた選択テレメトリを再生し、リスクに応じて一定の規則で決まるペナルティを評価します。推奨設定はプレビューにのみ表示し、プロキシの設定は変更しません。デコードしたテキストが STM の機密内容のパターンに一致する `--dataset` は拒否されます（`dataset matched sensitive-content patterns`、終了コード 1）。

```bash
mms selection replay [--config PATH] [--log FILE] [--dataset FILE]
                     [--active-only] [--no-telemetry]
                     [--output-dir DIR] [--json]
```

### `mms selection feedback`

選択テレメトリに対する、運用者による修正を記録します。書き込むのはフィードバックで、プロキシの設定ではありません。

```bash
mms selection feedback --selection-id SELECTION_ID --operator-override --yes
mms selection feedback --last --user-corrected --yes
```

絞り込みと出力のオプション: `--config`、`--log`、`--active-only`、`--server`、`--tool`、`--json`。明示的な否定のフラグは `--no-operator-override` と `--no-user-corrected` です。

<a id="project-management-w1"></a>

<a id="projects--hosts"></a>
## プロジェクトとホスト

`.mms/project.toml` の目印ファイルを使うと、ディレクトリごとに有効にする MCP を指定できます。たとえば、GitHub MCP は仕事用のリポジトリでだけ、ファイルシステムの MCP は個人のプロジェクトでだけ有効にできます。プロジェクトの目印は `~/.mms/projects.toml` に登録されるため、どこから `mms` を実行しても、有効な MCP の組み合わせは変わりません。

### `mms project init [PATH]`

`<path>/.mms/project.toml` を作成し、プロジェクトのインデックスに追加します。デフォルトは現在のディレクトリです。

```bash
mms project init                     # create .mms/project.toml in cwd
mms project init ~/work/billing      # create in another directory
mms project init --name acme         # override directory-basename name
mms project init --force             # overwrite an existing marker
```

### `mms project show [NAME]`

検出した（または名前を指定した）プロジェクトで有効な MCP の一覧と、目印ファイルのパスを表示します。

```bash
mms project show
mms project show acme
mms project show --json
```

初期化済みのプロジェクトに有効な MCP がない場合、テキスト出力に、プロジェクトの中で `mms project enable <mcp>` を実行する案内が表示されます。不明な `NAME` を指定すると失敗し、`mms project list` が案内されます。

### `mms project list`

登録済みのプロジェクトを一覧表示します。現在のディレクトリのプロジェクトには `*` が付きます。

```bash
mms project list
mms project list --json
mms project list --prune             # drop entries with missing markers or non-directory roots
```

登録済みのプロジェクトの設定が 1 つでも壊れている場合、`--prune` は中止し、インデックスを変更しません。

### `mms project enable / disable <mcps...>`

プロジェクトの `mcp.enabled` の一覧に MCP の名前を追加または削除します。対象は現在のディレクトリから自動的に検出します。変更するには `--project <name>` を渡してください。

```bash
mms project enable filesystem github
mms project disable github
mms project enable filesystem --project acme
```

`enable` は、すでにレジストリにある MCP だけを受け付けます。レジストリが空の場合は、わかりやすいエラーを表示して失敗します。`disable` は、レジストリの状態に関係なく動作します。

### `mms project route`

検出したプロジェクトで有効な、レジストリの MCP を、STM の設定に追加する変更をプレビューまたは適用します。

```bash
mms project route
mms project route --project acme --config ~/.memtomem/stm_proxy.json --apply
mms project route --json
```

オプションは `--project`、`--config`、`--apply`、`--json` です。経路は追加されるだけで、既存のエントリは残り、競合は報告してスキップします。元のホストの設定を削除することはありません。

<a id="importing-host-configs-w1"></a>

### `mms import`

ホストの MCP クライアント（Claude Code、Claude Desktop、Cursor など）の MCP の定義を検出し、`~/.mms/registry.toml` にコピーします。これはプロジェクトの管理に使うレジストリに登録するもので、上流サーバーをプロキシの設定に取り込む [`mms add --from-clients`](#bulk-import-from-mcp-clients) とは、対象のファイルも目的も異なります。**デフォルトは `--plan`** で、実際に書き込むには `--apply` を渡します。

```bash
mms import --plan                    # default: show what would be imported (secrets redacted)
mms import --apply                   # write to the registry
mms import --from claude-code --plan # restrict source (claude-code / cursor / codex / claude-desktop / all)
mms import --plan --show-imported    # reveal secret values in the plan output (use carefully)
mms import --apply --allow-project-configs  # also register entries from project config files
```

`--apply` は、現在のディレクトリの下にあるプロジェクトの設定ファイル（`<cwd>/.mcp.json`、`<cwd>/.cursor/mcp.json`、または信頼済みの Codex プロジェクトの `<cwd>/.codex/config.toml`）で見つかった新しいエントリを、`--allow-project-configs` がない限り拒否します。これらのファイルは、チェックアウトしたリポジトリに含まれている可能性があるためです。該当するエントリが 1 つでもあると、何も書き込まずに全体の適用を拒否します。`--plan` は、`--apply` にこのフラグが必要になるという警告だけを表示します。`mms import --help` の最後には、例と 2 つの注意が表示されます。このコマンドが書き込むのは、`mms add` が書き込むプロキシの設定ではなく `~/.mms/registry.toml` であること、プロジェクトの設定のエントリでは `--apply` に `--allow-project-configs` が必要なことです。

最初に取り込んだ定義が優先されます。同じ名前で定義が異なる場合は競合と表示してスキップし、定義が同じ場合は変更しません。

`mms import` と `mms host sync` は、STM 自身とその LTM サーバーのエントリを追加しません。0.8.6 以降は、`mms.exe` のような Windows の実行ファイル名も対象です。すでにレジストリにあるエントリはそのまま残ります。

`--plan` は、秘密情報と判定された `env` の値を、理由とともに `<REDACTED>` と表示します。判定には、キー（`*TOKEN*`、`*KEY*`、`*SECRET*`、`*PASSWORD*`、`*PASS*`、`*AUTH*`、`*CREDENTIAL*`、`*API_KEY*`、0.7.10 以降は `*COOKIE*`、`*BEARER*`、`*DSN*`）、値の形式（0.7.10 以降、パスワードを含む URL、JWT、`Bearer ` の後ろも含む既知のプロバイダーのトークン、PEM の秘密鍵のヘッダー、`password=` / `api_key=` のラベル）、または base64 や 16 進数に似た長い文字列を使います。`mms host sync` と `mms eject` も同じ判定を使います。`mms import` が確認しなかったホストの設定は、stderr の `Note:` 行に表示されます。結果が空の場合は、確認しなかった設定の数も表示されます。

### `mms gateway`

任意の Toolgraph のポリシーの取得元を確認し、設定します。

```bash
mms gateway status [--config PATH] [--json]
mms gateway mode strict|review|explore [--config PATH] [--bundle PATH] [--apply|--dry-run]
mms gateway explain server::tool [--config PATH] [--json]
```

`mode` はデフォルトでプレビューを表示します。`--apply` はバンドルの取得元を有効にし、Toolgraph の問い合わせ用プロファイルを STM の公開設定に合わせて同時に更新します（変更は一括で適用されます）。`explain` は、バンドルによる判定結果を 1 件表示します。

`status` と `explain` は、サーバーの起動時と同じく、ファイルに `MEMTOMEM_STM_*` の環境を適用します。ただし、ファイルのスキーマの検証に失敗した場合は、サーバーが環境とデフォルト値で起動できるときでも、`config_invalid` と報告します。`--json` の文書には、環境で設定された gateway のフィールドが示されます（`env_overrides`）。`mode` は、表示または書き込むフィールドを環境が上書きしている場合、stderr に警告を表示します。`--apply` の後は、サーバーがバンドルを使えなくなるような、バンドルのパスとプロファイルの問題も警告します。このような問題があると、`strict` では、プロキシを有効にしたサーバーは起動を拒否します。それぞれの結果と条件は、上流リポジトリの [gateway CLI リファレンス](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/reference/cli-gateway.md)にあります。macOS と Linux では、別のユーザーがバンドルのファイルを置き換えられる場合にも `status` が警告します（`--json` では `provenance_warnings`、0.8.1）。

### `mms host`

プロジェクトのレジストリの元になる、ホストの MCP 設定を確認し、差異を解消します。

```bash
mms host scan [--from claude-code|cursor|codex|claude-desktop|all] [--json]
mms host status [--json]
mms host sync [--plan|--apply] [--json] [--yes] [--force] [--allow-project-configs]
```

`scan` は、ホストを基準にした読み取り専用の一覧です。`--from` でホストを 1 つ指定して何も見つからない場合、テキスト出力は、すべてのホストを確認するために `--from` なしで再実行するよう案内します。`status` は、レジストリを基準に差異を比較します。`sync` はデフォルトでプレビューを表示し、新しいエントリの追加、どのホストにもないエントリの削除、補助ファイルの基準値の補完を行います。STM が確認できなかった設定を、空とはみなしません。Claude Code のどの設定やプロジェクトエントリが使われているか判断できない場合や、そのファイルまたは `<cwd>/.mcp.json` が存在するが、読み取り可能な JSON オブジェクトではない場合、基準値がそこに由来するレジストリのエントリは `not_inspected` となり、別のホストに同名のエントリが見つかっても維持されます。`status --json` では、該当する行に `reason` が付き、`summary.not_inspected` に数えられます。`scan --json` は、スキップした設定を `not_inspected` の下に表示し、`sync --json` は `plan.not_inspected` と `summary.not_inspected` に含めます。変更されたホストの定義を採用するには `--apply --force` が必要です（`--force` だけではプレビューになります）。変更を行う JSON の実行には `--yes` が必要です。0.7.9 以降、差異のハッシュは、`~/.mms/import_state.toml.key` の鍵を使った `hmac-sha256:<16-hex>` です。書き込みを行う最初の `--apply` が鍵を作成するまで、`current_hash` は `null` です。この書き込みによって `~/.mms/import_state.toml` は `schema_version = 2` に移行し、0.7.8 では読み取れなくなります（戻すには、ファイルを削除し、古いビルドで `mms host sync --apply` を実行します）。鍵を失ったか置き換えた場合、その鍵で記録された行は、`--apply` でもう一度記録するまで `no_baseline` になります。鍵を読み取れない、または形式が正しくない場合、`host status`、`host sync`、書き込みを行う `--apply` は終了コード 1 で終わります。鍵がない場合はハードリンクを使って作成します。ハードリンクに対応していないファイルシステムでは、鍵の作成が必要な `mms host sync --apply` または `mms import --apply` は、書き込む前に終了コード 1 で終わります。`--allow-project-configs` は、プロジェクトローカルで検出したエントリを明示的に承認します。`--plan` のプレビューは、追加するエントリの、秘密情報と判定された `env` の値を `<REDACTED>` と表示します（[`mms import`](#mms-import) を参照）。`host sync` には `--show-imported` がないため、`--apply` の前に `mms import --plan --show-imported` で値を確認してください。

<a id="operational-statistics"></a>
## 運用の統計

プロキシ、関連メモリの提示、選択、圧縮の動作を実行中に確認できるように、STM は 1 つの `stm_admin` ツールに 8 つの可観測性アクション（`proxy_stats`、`proxy_cache_clear`、`proxy_health`、`surfacing_stats`、`selection_stats`、`compression_stats`、`progressive_stats`、`tuning_recommendations`）をまとめています。`stm_admin` はデフォルトでは `tools/list` に表示されません。公開するには `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS=true` を設定します。[MCP ツール](/ja/stm/mcp-tools/)を参照してください。

<a id="running-the-proxy-server"></a>
## プロキシサーバーの実行

プロキシサーバーは、パイプ接続の stdio で `memtomem-stm`、`memtomem-stm-proxy`、または `mms` だけのコマンドから起動できます。通常は手動で起動する必要はなく、登録済みの MCP クライアントが起動します。対話形式のターミナルで `mms` だけを実行すると、代わりに CLI のヘルプが表示されます。

<a id="--json-failure-documents"></a>
## `--json` の失敗時の出力

`add`、`remove`、`prune`、`eject`、`list`、`status`、`health`、`tune`、`gateway`、`project route` など、多くの `--json` コマンドは、操作に失敗すると、stdout に 1 つの JSON 文書を出力します。人が読むためのエラーは、引き続き stderr に表示されます。この形式を使うコマンドと失敗の種類の正確な一覧は、上流リポジトリの CLI ドキュメントにあります。

```json
{"action": "add", "ok": false, "error": "<code>", "message": "...", "path": "..."}
```

`error` には固定の識別子が入り、コマンドによっては `path` や `stores` などのフィールドが追加されます。操作の失敗は終了コード 1、承認が得られず拒否された場合（`confirmation_required`、`project_config_ack_required`）は 2 です。

| 分類 | コード | 発生する条件 |
|---|---|---|
| 設定の読み取り | `config_unreadable`, `config_invalid` | ファイルを読み取れない / UTF-8、JSON、JSON オブジェクトのいずれかではない、または検証に失敗した |
| 設定の書き込み | `config_lock_timeout`, `config_lock_unavailable`, `config_write_failed` | 書き込みロックがタイムアウトした / ロックファイルを作成または開けない / 適用前のバックアップまたはアトミックな置き換えに失敗したか、設定に [STM が書き込めない数値](#numbers-stm-cannot-write)がある（その書き込みではファイルは変わらないが、複数回保存するコマンドでは、それより前の保存がすでに適用されていることがある） |
| 拒否された環境 | `config_env_rejected` | `MEMTOMEM_STM_PROXY` ブロックが、有効な JSON でない、オブジェクトでも `null` でもない、または入れ子が深すぎる場合は拒否され、サーバーは起動を拒否する。`--config` の有無に関係なく、プロキシの設定を書き込むコマンドも拒否し、`mms tune` はプレビューも拒否する。例外は上流リポジトリの CLI ドキュメントにある |
| Claude Code の設定ファイル | `config_path_is_claude_config` | `--config` が `~/.claude.json` など Claude Code 自体の設定ファイルの場合、プロキシの設定を書き込むコマンドは拒否する（0.8.1）。別のパスを使う |
| `~/.mms` の状態（`mms host`、`mms project`、`mms import`） | `mms_lock_timeout`, `mms_lock_unavailable`, `mms_state_write_failed`, `mms_schema_mismatch`, `mms_state_invalid` | 状態のロックがタイムアウトした、または使えない / 書き込みに失敗した / スキーマのバージョンが一致しない / 状態ファイルが壊れている |
| メトリクスのストア（`mms tune`） | `store_invalid` | SQLite が、メトリクスまたはフィードバックのデータベースファイルを開けない、または読み取れない（`stores` に表示） |

`add`、`gateway explain`、`project route`、`selection feedback` など、コマンドごとのコードは、上流リポジトリの [CLI ドキュメント](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md)を参照してください。

次の場合は、この形式を使いません。

- 呼び出し方が正しくない場合（不明なフラグ、引数の不足）は、Click の使い方のエラーを stderr に表示し、終了コード 2 で終わり、stdout は空です。設定の書き込みロックと、拒否された環境の確認は、コマンド自身の確認より前に行われます。そのため、ロックが競合している場合や `MEMTOMEM_STM_PROXY` ブロックが拒否された場合、変更を行うコマンドは、その終了コード 1 のエラーを先に報告します。たとえば、通常は使い方のエラーになる `mms tune --json --apply` が、stderr に通常のエラーを表示し、stdout は空のまま終了コード 1 で終わります。一方、`mms add --from-clients --json` は `config_env_rejected` の JSON を出力します。
- `mms doctor --json` と `mms config validate --json` は、失敗した場合も、それぞれ独自の結果の文書（`status` と `checks`、`status` と `errors`）を出力します。
- `mms list`、`mms status`、`mms health` は、設定ファイルがない場合に `{"error": "config_not_found", "path": ...}` だけを出力し、終了コード 0 で終わります。
- `mms tune --json` はプレビュー専用で、設定のロックの失敗は通常のテキストで表示します。
- `mms init` と `mms register` は、`config_path`、`servers`、`client` を含む結果の文書を出力します。セットアップ自体が失敗した場合、その `error` には `setup_failed` または書き込みの失敗のコードが入ります。`mms init` はセットアップの開始前に設定の書き込みロックを取得するため、そこでのロックの失敗（`config_lock_timeout`、`config_lock_unavailable`）には、代わりに標準の形式を使います。
- `mms stats --json` は、ストアのエラーを各ブロックの `error` フィールド（`compression`、`progressive`、`surfacing` と、`--source hook` の場合は `null` になる `cache`）で報告します。[`mms stats`](#mms-stats) を参照してください。`--week` では、テーブルをキーとする `errors` オブジェクトに入ります。

<a id="output-encoding"></a>
## 出力の文字エンコーディング

0.8.6 以降、stdout が UTF-8 でない場合は出力が変わります。Windows で出力を cp1252 や cp949 でリダイレクトする場合などです。

- **`--json` の文書**: ASCII 文字だけを使います。ASCII 以外の文字は `\uXXXX` にエスケープされますが、JSON として読み取った値は同じです。
- **テキスト出力**: そのエンコーディングにない文字だけをエスケープします。ただし、stdout のエンコーディングが ASCII と報告される場合は、UTF-8 で出力します。
- **コピーして使うコマンド**: エスケープしません。パスや名前をエスケープすると、別のファイルやサーバーを指してしまうためです。エンコーディングで表せない場合は、代わりに `# copy/paste hint unavailable: …` を表示します。stderr に表示するコマンドにも同じルールを適用します。

UTF-8 の出力を維持するには、`PYTHONUTF8=1` を設定します。ただし、`PYTHONIOENCODING` で別のエンコーディングを指定している場合は、そちらが使われます。

<a id="example-workflow"></a>
## 作業例

```bash
# 1. First-time setup — registers one upstream + your MCP client in one go
mms init --demo --client auto

# 2. Add more upstreams (manually, or bulk-import from existing client configs)
mms add filesystem --command filesystem-server --prefix fs --validate
mms add --from-clients

# 3. Verify connectivity
mms status
mms health

# 4. (Optional) turn off surfacing for one upstream
mms surfacing filesystem off

# 5. (Optional) back out — restore an upstream to its original host config
mms eject filesystem

# 6. (Optional) re-register with Claude Code after reinstalling the client
mms register --client claude
```

MCP クライアントは、個々の上流サーバーの代わりに `memtomem-stm` に接続するようになりました。すべての上流ツールをプロキシ経由で使え、関連メモリの自動提示、応答の圧縮、progressive 配信が適用されます。デフォルト設定では、Minimal プリセットのストアの、通常のキーワード検索の結果は添えられません。[スコアによる絞り込み](/ja/stm/surfacing/#relevance-gating)を参照してください。

> セットアップの詳細は[インストール](/ja/guides/installation/)、関連メモリの提示の仕組みは[関連メモリの自動提示](/ja/stm/surfacing/)を参照してください。

<a id="complete-option-index-by-command"></a>
## コマンド別の全オプション

固定したソースにある、公開されている長い形式のオプションです。短い別名と、共通の `--help` フラグは省略しています。引数、デフォルト値、制約は、各コマンドの `--help` で確認してください。

| コマンド | オプション |
|---|---|
| `mms` | `--version` |
| `mms add` | `--all`, `--allow-project-configs`, `--args`, `--command`, `--compression`, `--config`, `--env`, `--from-clients`, `--header`, `--import`, `--json`, `--max-chars`, `--prefix`, `--prune`, `--save-unverified`, `--select`, `--timeout`, `--transport`, `--url`, `--validate` |
| `mms config` | — |
| `mms config validate` | `--config`, `--json` |
| `mms daemon` | — |
| `mms daemon restart` | `--hook-command` |
| `mms daemon run` | `--detached`, `--foreground` |
| `mms daemon start` | `--hook-command` |
| `mms daemon status` | `--hook-command`, `--json` |
| `mms daemon stop` | `--all`, `--hook-command` |
| `mms doctor` | `--config`, `--json`, `--measure-ltm`, `--timeout` |
| `mms eject` | `--accept-schema-loss`, `--allow-argv-secrets`, `--config`, `--dry-run`, `--force`, `--json`, `--keep`, `--to`, `--yes` |
| `mms gateway` | — |
| `mms gateway explain` | `--config`, `--json` |
| `mms gateway mode` | `--apply`, `--bundle`, `--config`, `--dry-run` |
| `mms gateway status` | `--config`, `--json` |
| `mms health` | `--config`, `--json`, `--names`, `--timeout` |
| `mms hook` | `--daemon-timeout-seconds`, `--host`, `--no-daemon`, `--no-persist-query-text`, `--persist-query-text`, `--surfacing-timeout-seconds`, `--use-daemon` |
| `mms hook install` | `--apply`, `--daemon`, `--host`, `--inherit-runtime-env`, `--no-daemon`, `--surfacing-timeout` |
| `mms hook uninstall` | `--apply`, `--host` |
| `mms host` | — |
| `mms host scan` | `--from`, `--json` |
| `mms host status` | `--json` |
| `mms host sync` | `--allow-project-configs`, `--apply`, `--force`, `--json`, `--plan`, `--yes` |
| `mms import` | `--allow-project-configs`, `--apply`, `--from`, `--plan`, `--show-imported` |
| `mms init` | `--allow-project-configs`, `--client`, `--config`, `--demo`, `--freshness`, `--json`, `--lang`, `--mcp`, `--no-validate`, `--prune-originals`, `--replace-registration`, `--resume`, `--save-unverified` |
| `mms list` | `--config`, `--json` |
| `mms project` | — |
| `mms project disable` | `--project` |
| `mms project enable` | `--project` |
| `mms project init` | `--force`, `--name` |
| `mms project list` | `--json`, `--prune` |
| `mms project route` | `--apply`, `--config`, `--json`, `--project` |
| `mms project show` | `--json` |
| `mms prune` | `--all`, `--config`, `--dry-run`, `--json`, `--yes` |
| `mms register` | `--client`, `--config`, `--json`, `--mcp`, `--replace-registration` |
| `mms remove` | `--config`, `--json`, `--yes` |
| `mms selection` | — |
| `mms selection feedback` | `--active-only`, `--config`, `--json`, `--last`, `--log`, `--no-operator-override`, `--no-user-corrected`, `--operator-override`, `--selection-id`, `--server`, `--tool`, `--user-corrected`, `--yes` |
| `mms selection replay` | `--active-only`, `--config`, `--dataset`, `--json`, `--log`, `--no-telemetry`, `--output-dir` |
| `mms stats` | `--all-time`, `--config`, `--json`, `--source`, `--tool`, `--week` |
| `mms status` | `--config`, `--json` |
| `mms surfacing` | `--config` |
| `mms try` | — |
| `mms tune` | `--apply`, `--config`, `--json`, `--since-hours`, `--tool`, `--yes` |
| `mms version` | — |
