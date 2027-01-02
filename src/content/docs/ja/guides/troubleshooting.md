---
title: トラブルシューティング
description: Python の準備や初期化から検索、MCP クライアント、Web UI、STM の設定まで、問題の原因を手順ごとに切り分けます。
---

失敗した手順から読み始めてください。各対処法の最後に、再試行するコマンドまたはガイドのセクションを示します。

<a id="1-environment-and-installation"></a>
## 1. 環境とインストール

<a id="python-is-too-old-or-missing"></a>
### Python が古い、または見つからない

```bash
python --version
uv python find 3.12
```

memtomem には Python 3.12 以降が必要です。pipx または pip の場合は `python --version` で確認します（Windows では `py --version` を試してください）。このサイトで `--python 3.12` を指定している `uv tool install` と `uvx` のコマンドは、Python 3.12 で動作します。uv は見つかった 3.12 を使い、なければデフォルトで自動的にダウンロードします。uv による Python のダウンロードが設定で禁止されている場合（`python-downloads = "never"` または `"manual"`）やオフラインの場合、新しいバージョンの Python しかないコンピューターでは、`No interpreter found for Python 3.12` と表示されて停止します。その場合は、先に Python 3.12 をインストールするか（`uv python install 3.12` は `"manual"` ならダウンロードできますが、`"never"` ではできません）、コマンドの `3.12` を手元の Python のバージョンに変更してください（例: `--python 3.13`）。その後、[クイックスタート → インストールして初期化する](/ja/guides/quickstart/#2-run-setup)をやり直します。

### `uv: command not found`

[公式インストールガイド](https://docs.astral.sh/uv/getting-started/installation/)に従って `uv` をインストールし、ターミナルを開き直して確認します。

```bash
uv --version
```

### `mm: command not found` / `mms: command not found`

実行ファイルのディレクトリが `PATH` に含まれていない可能性があります。使ったインストーラーに応じたコマンドを実行し、ターミナルを開き直してください。

```bash
uv tool update-shell
```

pipx の場合は `pipx ensurepath` を使います。その後、`mm --version` または `mms --version` をもう一度実行してください。

<a id="mm---version-prints-an-old-version"></a>
### `mm --version` が古いバージョンを表示する

```bash
uv tool install 'memtomem[all]' --refresh
mm --version
```

<a id="2-initialization"></a>
## 2. 初期化

<a id="the-setup-wizard-is-unclear-or-a-model-download-fails"></a>
### セットアップで何を選べばよいかわからない、またはモデルをダウンロードできない

ダウンロードが不要で、結果が一定の基本構成に戻します。

```bash
mm init --preset minimal --non-interactive --mcp skip
mm status
```

Minimal は BM25 だけを使い、埋め込みモデルをダウンロードしません。この手順が動作してから、English (Recommended) または Korean-optimized のセマンティック検索を追加してください。

インストールスクリプトまたは `mm setup` で、セマンティック検索が無効である（`Semantic search is off`）と表示された場合は、一緒に表示されたコマンドを実行してください。インストールスクリプトや `mm setup` を再実行しても、キーワード検索だけのストアのままです。

<a id="configuration-or-database-is-not-created"></a>
### 設定またはデータベースが作成されない

`mm status` を実行し、表示される設定とデータベースのパスを確認します。現在のユーザーが親ディレクトリに書き込めることと、`~/.memtomem/` の所有者が別のアカウントでないことを確認してください。そのうえで初期化をやり直します。最初の復旧手段としてディレクトリやデータベースを削除しないでください。

<a id="3-ltm-write-and-search"></a>
## 3. LTM の書き込みと検索

<a id="what-mm-status-should-show"></a>
### `mm status` の正常な表示

正常な出力には、ストレージとデータベースのパス、埋め込みプロバイダー、インデックスの件数が含まれます。最初に追加またはインデックス化するまでは、チャンク数が 0 でも正常です。

```bash
mm status
mm status --json
```

<a id="mm-add-cannot-write"></a>
### `mm add` が書き込めない

1. `mm status` でデータベースとメモリのパスを確認します。
2. 現在のユーザーがそれらのディレクトリの所有者で、書き込みできることを確認します。
3. 機密性のない短い文でもう一度試します。
4. プロジェクトローカルの階層を使う場合は、対象の Git プロジェクトのルートから実行します。

[クイックスタート → メモリの保存と検索を確認する](/ja/guides/quickstart/#3-verify-a-memory-round-trip)に戻ります。

<a id="mm-search-returns-no-results"></a>
### `mm search` の結果が空になる

- 追加またはインデックス化の後、`mm status` に 1 件以上のチャンクが表示されることを確認します。
- Minimal プリセットでは、保存したソースに実際に含まれる語で検索します。
- 名前空間を使った場合は、同じ名前空間を指定するか、エージェント用の検索手順を使います。
- 外部ファイルの場合は、`mm index` または取り込みの後に、返されるソースの件数が変わったことを確認します。

```bash
mm search "EXACT_WORDS_FROM_THE_SOURCE"
```

ソースの確認と再実行の手順は、[既存コンテンツのインデックス化と取り込み](/ja/ltm/index-and-import/)を参照してください。MCP で ID を指定したチャンクの編集や削除（`mem_edit`、`mem_delete`、`mem_do` の `edit`/`delete`）、または Web UI のチャンク用ルートが `source_unmanaged` を返す場合、そのチャンクは、`indexing.memory_dirs`（`MEMTOMEM_INDEXING__MEMORY_DIRS`）、登録済みのプロジェクト階層、`~/.memtomem/uploads` のいずれにも含まれない明示的なパスからインデックス化したファイルのものです。外部ファイルを直接編集または削除し、インデックスを作り直してください。

<a id="4-plugin-and-mcp-connection"></a>
## 4. プラグインと MCP の接続

<a id="the-client-does-not-support-plugin-commands"></a>
### クライアントがプラグインのコマンドに対応していない

このサイトで説明している公式プラグインの手順は、Claude Code と Codex に対応しています。ほかのクライアントは `/plugin` や `codex plugin` を認識しないことがあります。その場合は、[AI クライアントを接続](/ja/guides/connect-ai-client/)にある MCP だけの設定を使ってください。

<a id="the-agent-cannot-see-memtomem-tools"></a>
### エージェントに memtomem のツールが表示されない

- MCP だけを手動で登録する場合は `memtomem-server` を指定してください。`memtomem` と `mm` は CLI です。公式プラグインは、バージョンを固定した独自の起動コマンドを使うことがあります。
- 設定を変更したら、クライアントを再起動するか、新しいセッションを開きます。
- Claude Code のセッションでは `/mcp` を、Codex では `codex mcp list` を実行します。OpenCode では、`mcp.memtomem` というキーが正確に設定されているか確認します。
- クライアントに `mem_status` の呼び出しを明示的に依頼します。

<a id="claude-automation-does-nothing-after-a-plugin-update"></a>
### プラグインを更新した後、Claude の自動化が動作しない

[任意の自動化プラグイン](/ja/guides/connect-ai-client/#optional-automation-plugin)は、`mm --version` が、検証済みの Core リリースと完全に一致する場合にだけフックを実行します。プラグインを更新しても CLI はアップグレードされません。CLI をアップグレードしてバージョンを確認し、新しい Claude Code セッションを開始してください。

```bash
mm upgrade --version 0.8.1
mm --version
```

スキップされたフックは `~/.claude/memtomem-automation/hook.log` に記録されます。Claude Code が `$CLAUDE_PLUGIN_DATA/hook.log` の変数を設定している場合は、そちらに記録されます。フックを実行するには、Claude Code がフックに渡す `PATH` に `uv` が含まれている必要もあります。

<a id="a-gui-client-cannot-find-memtomem-server"></a>
### GUI クライアントが `memtomem-server` を見つけられない

GUI アプリは、ターミナルとは異なる `PATH` で起動することがあります。インストールされた実行ファイルを探します。

```bash
command -v memtomem-server
```

その絶対パスを `command` に設定し、アプリを完全に再起動します。Windows では `where memtomem-server` を使ってください。

<a id="plugin-commands-or-tools-appear-twice"></a>

<a id="mcp-servers-or-tools-appear-twice"></a>
### MCP サーバーやツールが 2 回表示される

重複するのは MCP サーバーの名前空間とツールで、プラグインのスラッシュコマンドやスキルが重複するとは限りません。クライアントに応じて対処してください。

- **Claude Code**: `/mcp` を実行します。プラグインの起動コマンドは `uvx --python 3.12 --from memtomem[onnx]==0.8.1 memtomem-server` です。手動で指定したコマンドと引数がこれと完全に一致すればサーバーは 1 つだけ起動し、コマンドが異なれば `mcp__memtomem__mem_*` と `mcp__plugin_memtomem_memtomem__mem_*` の両方が動作します。`claude mcp remove memtomem` でプラグインを残すか、`/plugin uninstall memtomem@memtomem` で手動で登録したサーバーを残します。手動登録のコマンドと引数をプラグインと同じにすれば、プラグインのコマンドも残せます。
- **Codex**: `codex mcp list` を実行します。`[mcp_servers.memtomem]` はプラグインより優先され、サーバーは 1 つだけ起動します。`[mcp_servers.memtomem-local]` のような別の名前では両方が起動するため、`memtomem` に変更するか、削除してプラグインのサーバーを使います。
- **OpenCode**: 手動で登録する場合は、キーを `mcp.memtomem` にしてください。プラグインのサーバーを使う場合は、手動で追加した設定を削除します。`mcp."memtomem-local"` のような別のキーでは両方が起動します。
- **Antigravity CLI**: プラグインのサーバー名は `memtomem_memtomem` なので、手動で登録した `memtomem` とプラグインのサーバーが両方とも起動します。`agy mcp remove memtomem` で手動で登録したエントリを削除するか、残す場合は `mm doctor --mcp-client agy --reconcile keep-manual --apply` でプラグインのサーバーを無効にします。

手動で登録したエントリを残すと、そちらが優先されます。プラグインのコマンドとスキルは、そのサーバーに接続し、手動で指定した環境変数を使います。`topic` モード以外でプラグインの [`harvest` ワークフロー](/ja/ltm/project-workflows/#review-coverage)を使うには、[手動登録例](/ja/guides/connect-ai-client/#before-you-connect)のように、そのエントリに `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage` が必要です。これがないと、カバレッジの呼び出しが必要な場合に`harvest` は書き込む前に停止します。

Claude Code、Codex、Antigravity CLI では、`mm doctor --mcp-client claude`（または `codex`、`agy`）で、手動登録とプラグインの併用でサーバーが 2 つ起動するかどうかを確認できます。`--reconcile keep-manual` または `keep-plugin` は修正をプレビューし、`--apply` で適用します。編集したファイルのバックアップは残ります。[`mm doctor`](/ja/ltm/cli/#additional-diagnostics-and-review) を参照してください。

登録を変更したら、新しいセッションを開始します。両方を使う場合の選択肢は、[AI クライアントを接続](/ja/guides/connect-ai-client/)にまとめています。

<a id="two-clients-return-different-memories"></a>
### 2 つのクライアントが異なるメモリを返す

両方のクライアントで `mem_status` を呼び出し、データベースのパスを比較します。プロジェクトローカルのメモリでは、プロジェクトのルートとスコープも一致している必要があります。パッケージのバージョンが同じでも、データベースが異なれば内容は共有されません。

## 5. Web UI

<a id="the-browser-does-not-open-or-the-page-is-unavailable"></a>
### ブラウザが開かない、またはページを表示できない

```bash
mm web --open
mm web status
```

デフォルトのサーバーはループバックにバインドします。バックグラウンドの Web UI のログは `~/.memtomem/logs/web.log` にあります。[運用と API](/ja/ltm/operations/) で説明している対策なしに、公開インターフェースにバインドしないでください。

<a id="6-stm-proxy"></a>
## 6. STM プロキシ

<a id="the-proxy-does-nothing"></a>
### プロキシが動作しない

```bash
mms status
mms health
mms doctor
```

`mms add` または `mms init` で、プロキシを有効にして上流サーバーを追加しておく必要があります。`mms doctor` は、FAIL の項目がなければ終了コード 0 を返します。WARN があってもかまいません。`memtomem-stm` を 0.7.8 以降にアップグレードしたら、既存の登録を更新し、`<python> -m memtomem_stm` のエントリに `-P` が含まれるようにしてください（`mms register --client json --replace-registration`、`mms register --client claude --replace-registration`、`mms register --client codex --replace-registration`、独自の設定ファイルには `--config <path>`、手動で登録したエントリと `upstream_servers.demo.args` では `"-m"` の前に `"-P"`）。古いデーモンも停止します（macOS/Linux では `mms daemon stop --all`、Windows ではタスクマネージャー）。`otlp.endpoint` が認証情報の検出パターンに一致すると、`otlp.enabled=false` の場合でも、起動と `mms daemon` は直ちに失敗します。

<a id="proxied-tools-go-missing-64-character-limit"></a>
### プロキシ経由のツールが消える（64 文字の上限）

クライアントでの最終的な名前は `mcp__<server>__<prefix>__<tool>` になることがあります。64 文字を超えると、ツールが公開されないことがあります。STM のサーバー名と上流の `--prefix` を短くしてから `mms health --names` を実行し、組み立てた名前が報告されなくなったことを確認してください。これとは別に、名前が MCP のツール名の文法（`[A-Za-z0-9._-]`、1～128 文字）に合わない上流ツールは、長さに関係なくプロキシされません。`mms health` がその件数を報告します。この場合は、上流サーバー側で名前を変更する必要があります。また、`exposure.profile=strict` では、メタデータが認証情報のパターンに一致するツールも `sensitive_metadata` として非公開になり、`stm_admin(action="proxy_health")` に一覧表示されます（ハングル、かな、漢字、アクセント付きラテン文字に直接隣接するトークンも対象です。メールアドレスだけでは非公開になりません）。

<a id="mms-stats---source-mcp-stays-empty"></a>
### `mms stats --source mcp` が空のままになる

クライアントが、STM の MCP エイリアスではなく組み込みツールを使った可能性があります。表示されている `<prefix>__<tool>` の名前を明示して呼び出すよう依頼し、もう一度統計を確認してください。

<a id="surfacing-is-not-firing"></a>
### 関連メモリが提示されない

`mms health` で任意の LTM 接続が connected と表示され、LTM サーバーが `mem_search` を公開している必要があります。LTM だけが使えない場合でも、プロキシ、圧縮、キャッシュは動作することがあります。

Minimal プリセット（キーワード検索のみ）で作成したストアでは、デフォルトの `min_score` によって通常の検索結果が除外されます。[スコアによる絞り込み](/ja/stm/surfacing/#relevance-gating)を参照してください。

接続できているのに何も挿入されない場合は、0.7.7 と 0.7.8 で追加された 4 つの絞り込みを確認してください。

- **リポジトリのスコープ**: 名前空間を固定していない Claude Code の組み込みツール呼び出し（`mms hook`）は、デフォルトで、`cwd` を含むリポジトリの名前空間と `default` だけを検索します。これが適用されるのは、Claude Code にそのリポジトリのプロジェクトディレクトリがある場合だけです。ない場合は、すべての名前空間を検索します。
- **除外される名前空間**: `claude-plans` と `codex` から取得した結果は、フック経由でもプロキシ経由でも、デフォルトでは挿入されません。Pinned Context は対象外です。
- **短いクエリ**: クエリが `min_query_tokens` トークンに満たない組み込みツールの呼び出しは、検索されずにスキップされます（0.7.8 以降、`Read` だけの呼び出しなど、パスのみのネイティブフックのクエリでは `max(1, min_query_tokens - 1)`）。
- **機密性のあるクエリ（`sensitive_query`）**: 0.7.8 以降では、クエリ（または、クエリの元になった生の引数やテンプレート）が認証情報やメールアドレスのパターンに一致すると、LTM に送る前に処理が止まり、Pinned Context を含めて何も届きません。

最初の 2 つを無効にする方法は、[リポジトリと名前空間による範囲の指定](/ja/stm/surfacing/#scoping-by-repository-and-namespace)にあります。

<a id="restore-the-original-mcp-registration"></a>
### 元の MCP 登録を復元する

先にプレビューします。

```bash
mms eject SERVER_NAME --dry-run
mms eject SERVER_NAME
```

復元前後の確認手順は、[MCP サーバーに STM を追加](/ja/stm/first-proxy/)を参照してください。

<a id="7-logs-and-files"></a>
## 7. ログとファイル

- LTM と STM の MCP ログは、デフォルトで stderr に出力され、起動元のクライアントが記録するか破棄します。
- LTM のログの詳しさは `MEMTOMEM_LOG_LEVEL` で調整します。0.8.0 以降は `mm web` にも適用されます。
- STM のログを、ローテーションするファイルに出力するには、`MEMTOMEM_STM_LOG_FILE` を設定します。
- バックグラウンドの Web UI のログは `~/.memtomem/logs/web.log` にあります。

デフォルトのデータベースと設定のパスは、[ファイルの保存場所](/ja/guides/installation/#file-locations)を参照してください。

リリース済みのすべての設定は、[LTM の環境変数](/ja/ltm/configuration/)と [STM の環境変数](/ja/stm/configuration/)にあります。
