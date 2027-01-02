---
title: AI クライアントを接続
description: Claude Code、Codex CLI、Cursor、Windsurf、Claude Desktop、Gemini CLI、Kimi Code、OpenCode、Hermes Agent、Antigravity を memtomem に接続します。
---

**所要時間**: 5～10 分

**目標**: クライアントを 1 つ接続し、`mem_status` を呼び出して、CLI と同じデータベースを使っていることを確認します。

<a id="before-you-connect"></a>
## 接続する前に

[クイックスタート](/ja/guides/quickstart/)を完了してから、次を実行します。

```bash
mm status
```

表示されたデータベースのパスを控えておきます。後でクライアントの結果と比較します。

<a id="connect-every-agent-at-once"></a>
### すべてのエージェントを一度に接続する

[`mm setup`](/ja/ltm/cli/#mm-setup)（0.8.1）は、次のエージェントのうちコンピューターで見つかったものをすべて接続します: Claude Code、Codex CLI、Cursor、Antigravity CLI、OpenCode、Kimi Code、Hermes Agent、OpenClaw。接続の前に、設定済みのメモリフォルダをもう一度インデックス化します。

```bash
mm setup
```

エージェントごとに結果を 1 行ずつ表示します。

- `connected` または `already connected`: 下のインストールコマンドを飛ばし、エージェントで新しいセッションを開始してから、[接続を確認する](#verify-the-connection)に進みます。
- `tools only`: プラグインをインストールできなかったため、メモリツールは使えますが、ワークフローのスキルは使えません。
- `failed`: 対処法が同じ行に表示されます。
- `not installed`: エージェントが見つかりませんでした。

接続を解除するには、`mm setup --undo` を実行します。`mm setup` が設定ファイルに書き込んだエントリは自動的に削除されますが、その後に編集されたエントリは残ります。エージェント自身のコマンドで接続した場合は、手動で実行する削除用のコマンドを表示します。

<a id="connect-one-client"></a>
### クライアントを 1 つだけ接続する

プラグインを使わずに MCP サーバーを手動で登録する場合は、`memtomem-server` コマンドを使います。`memtomem` と `mm` はターミナル用の CLI なので、MCP サーバーのコマンドには使わないでください。公式プラグインは、バージョンを固定した独自の起動コマンドを使うことがあります。

memtomem の [`harvest` ワークフロー](/ja/ltm/project-workflows/#harvest)を使うクライアント（Claude Code、Codex CLI、OpenCode、Kimi Code、Antigravity CLI）では、以下の手動登録用の設定例に `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage` も設定しています。これは設定項目ではなく、`topic` モード以外のワークフローに必要な 1 つのツールを公開するための変数です。サーバーが起動時に、設定より先に読み取るため、`~/.memtomem/config.json` では指定できません。その他の設定は、引き続きこのファイルから読み込まれます。ほかのクライアントのエントリでは省略しています。[Cursor プラグイン](#cursor-plugin)もこのワークフローを使いますが、付属のサーバーにはすでにこの変数が設定されています。

下からクライアントを **1 つ**選びます。プラグインのほかに MCP サーバーを手動でも登録している場合は、次の表でサーバーが重複して起動するかどうかを確認してください。

| クライアント | エントリの照合方法 | 結果 |
|---|---|---|
| Claude Code | コマンドと引数の完全一致 | 一致すればサーバーは 1 つだけ起動し、異なれば両方が起動する |
| Codex CLI | サーバー名 | 手動で登録した `memtomem` が優先される。名前が異なれば両方が起動する |
| OpenCode | `mcp` キー | 手動で登録した `mcp.memtomem` が優先される。キーが異なれば両方が起動する |
| Hermes Agent | サーバー名 | 手動で登録した `mcp_servers.memtomem` が優先される。名前が異なれば両方が起動する |
| Antigravity CLI | サーバー名 | プラグインのサーバー名は `memtomem_memtomem` なので、手動で登録した `memtomem` エントリとは一致せず、両方が起動する |
| Cursor | 照合しない | プラグインは手動で登録した `memtomem` エントリとは別にサーバーを追加するため、両方が起動する |

## Claude Code

公式プラグインの使用を推奨します。Core 0.8.1 と一緒にリリースされたプラグインはバージョン 0.5.58 で、Core 0.8.1 を含みます。

```text
/plugin marketplace add memtomem/memtomem
/plugin install memtomem@memtomem
/reload-plugins
```

`/reload-plugins` を使えない場合は、新しい Claude Code セッションを開始します。続いて、次を実行してください。

```text
/memtomem:status
/memtomem:remember Remember this confirmed decision: release smoke tests run before cutover.
/memtomem:search release smoke tests
```

ステータスには `mm status` と同じデータベースのパスが表示され、検索では保存した文が出典のパスとともに返るはずです。

以前に手動でサーバーを登録した場合は、続ける前に `/mcp` を実行してください。Claude Code 2.1.218 はコマンドと引数の完全一致で照合し、環境変数は比較しません。プラグインが使うコマンドと引数は次のとおりです。

```text
uvx --python 3.12 --from memtomem[onnx]==0.8.1 memtomem-server
```

コマンドと引数が一致すると、手動登録が優先され、サーバーは 1 つだけ起動します。ツールは `mcp__memtomem__mem_*` という名前で表示されます。下の例のように `memtomem-server` だけを指定すると、コマンドが異なるため、サーバーが 2 つ起動します。ツールは `mcp__memtomem__mem_*` と `mcp__plugin_memtomem_memtomem__mem_*` の両方の名前で表示されます。

`/memtomem:setup` は、この名前空間の重複を報告し、対処方法を示しますが、登録を自動的に削除することはありません。使いたい構成を選んでください。

- **プラグインを残す（推奨）**: `claude mcp remove memtomem` で手動で登録したエントリを削除します。ユーザースコープのエントリを削除する場合は `-s user` を付けます。プロジェクトのエントリは `.mcp.json` から削除してください。
- **手動で登録したサーバーだけを残す**: `/plugin uninstall memtomem@memtomem` を実行します。
- **手動で登録したサーバーでプラグインのコマンドを使う**: プラグインを残したまま、次の例のように同じコマンドと引数でサーバーを手動登録します。

  ```bash
  claude mcp add memtomem -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage -- uvx --python 3.12 --from "memtomem[onnx]==0.8.1" memtomem-server
  ```

  手動で登録した設定が優先され、そこに指定した環境でサーバーが起動します。そのため、`topic` モード以外でプラグインの `harvest` ワークフローを使うには、この変数が必要です。

  手動で登録した設定を残し、プラグイン付属のサーバーの起動を止めることもできます。`mm doctor --mcp-client claude --reconcile keep-manual` でプレビューし、すべての Claude セッションを閉じてから、`--apply` を付けてもう一度実行します。プラグインを更新または再インストールすると付属のサーバーが復元されることがあるため、その後で `mm doctor --mcp-client claude` をもう一度実行してください。バックアップと終了コードについては、[`mm doctor`](/ja/ltm/cli/#additional-diagnostics-and-review) を参照してください。 プラグインをローカルディレクトリのマーケットプレイスからインストールした場合、`mm doctor` は確認できず、`--reconcile` を拒否します。重複したエントリを自分で削除し、`claude mcp list` で確認してください。

  プラグインは `korean` extra なしでサーバーを起動します。ストアで `kiwipiepy` トークナイザーを使っている場合は、[エージェントのプラグインでの韓国語キーワード検索（英語）](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/korean-keyword-search.md)に従ってください。

プラグインのコマンドやスキルを使わず、MCP だけを設定する場合は、Claude Code の登録スコープを 1 つ選びます。

| スコープ | コマンド | 利用できる範囲 |
|---|---|---|
| ローカル | `claude mcp add memtomem -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage -- memtomem-server` | 現在のプロジェクトとユーザー |
| ユーザー | `claude mcp add memtomem -s user -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage -- memtomem-server` | このユーザーのすべてのプロジェクト |
| プロジェクト | プロジェクトのルートの `.mcp.json` をコミットする | 信頼を承認したチームメンバー |

`-e` は `--` より前に置く必要があります。それより後ろは、すべてサーバーのコマンドとして扱われます。

```json
{
  "mcpServers": {
    "memtomem": {
      "command": "memtomem-server",
      "args": [],
      "env": {"MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}
    }
  }
}
```

<a id="optional-automation-plugin"></a>
### 任意の自動化プラグイン

`memtomem-automation` は、頼まなくてもメモリを検索し、ファイルをインデックス化したい場合に、明示的に追加する別の Claude Code プラグインです。基本のプラグインの後にインストールしてください。Core 0.8.1 と一緒にリリースされたバージョンは 0.3.34 です。

```text
/plugin install memtomem-automation@memtomem
```

フックは `uv` を通して動作し、`mm` CLI を呼び出します。そのため、Claude Code がフックを実行する `PATH` に両方が含まれている必要があります。フックのディスパッチャーは、uv が最初に見つけた Python で動作します。古いシステムの Python でも、3.8 以降であれば使えますが、`mm` 自体には 3.12 が必要です。フックは次の処理を行います。

- 前後の空白を除いて 20 文字を超えるプロンプトは、最初の 500 文字で検索し（`mm search`、上位 3 件）、結果を会話のコンテキストに追加します。
- Write または Edit で変更されたファイルは、対応する種類で、ビルド、キャッシュ、依存関係のディレクトリの外にあれば、インデックス化の待ち行列に追加します。
- 応答が終了すると、待ち行列を処理します。

エピソードセッションの開始や終了は行いません。無効にするには、`/plugin uninstall memtomem-automation@memtomem` でアンインストールしてください。基本のプラグインは引き続き動作します。

フックが動作するのは、`mm --version` が、プラグインの検証に使われた 0.8.1 と完全に一致する場合だけです。プラグインを更新しても CLI はアップグレードされません。プラグインを更新するたびに `mm` もアップグレードし、バージョンを確認してから、新しい Claude Code セッションを開始してください。

```bash
mm upgrade --version 0.8.1
mm --version
```

`mm upgrade` は、既存の `uv tool` インストールから検出した extras を維持します。先に `mm upgrade --dry-run` の `Extras:` 行を確認してください（[`mm upgrade`](/ja/ltm/cli/#mm-upgrade) を参照）。そのようなインストールがない場合は、`uv tool install --python 3.12 'memtomem[all]==0.8.1'` を実行します（uv が見つけるかダウンロードできる Python 3.12 が必要です。[クイックスタート](/ja/guides/quickstart/#1-install)を参照）。extras のない `memtomem==0.8.1` には、`mm init` の English と Korean プリセットが使う ONNX の依存関係が含まれていないため、インデックス化を行わず、不足を報告します。バージョンが異なる場合や `mm` がない場合、フックはすべてのプロンプトと編集をスキップします。セッションの開始時に、プラグインは見つかったバージョンを Claude に伝え、スキップのたびに `~/.claude/memtomem-automation/hook.log` に記録します（Claude Code が設定している場合は `$CLAUDE_PLUGIN_DATA/hook.log`）。

## Codex CLI

公式プラグインをインストールします。

```bash
codex plugin marketplace add memtomem/memtomem
codex plugin add memtomem@memtomem
```

新しい Codex スレッドを開始し、次のように依頼します。

```text
Use $memtomem:memtomem-status to show the current memory database path.
Use $memtomem:memtomem-remember to save this confirmed decision: release smoke tests run before cutover.
Use $memtomem:memtomem-search to find "release smoke tests" and show the source.
```

Codex は、プラグインに含まれるスキルの名前の前にプラグイン名を付けます。自分で `~/.agents/skills` にコピーしたスキルは、`$memtomem-status` のような短い名前のままです。

MCP だけを設定する場合は、`~/.codex/config.toml` に次の内容を追加します。

```toml
[mcp_servers.memtomem]
command = "memtomem-server"
args = []
env = { MEMTOMEM_EXTRA_TOOLS = "mem_update_coverage" }
supports_parallel_tool_calls = true
```

`codex exec` などの非対話実行では確認を求められないため、承認が必要な MCP 呼び出しは実行されません。非対話実行で memtomem の呼び出しを許可するには、上のエントリの下に、ツールごとに 1 つずつテーブルを追加します。

```toml
[mcp_servers.memtomem.tools.mem_search]
approval_mode = "approve"

[mcp_servers.memtomem.tools.mem_add]
approval_mode = "approve"
```

これらのテーブルは上のエントリを拡張するもので、その `command` 行が必要です。ほかに必要なツールがあれば、同じ形式のテーブルを追加してください。`approve` を設定すると、対話セッションでも、通常のツールごとの承認確認が省略されます。

ファイルを変更したら Codex を再起動します。

Codex は、MCP サーバーを名前で照合します。プラグインもインストールされている場合は、手動で追加した `[mcp_servers.memtomem]` セクションが優先され、サーバーは 1 つだけ起動します。そのため、`topic` モード以外でプラグインの `memtomem-harvest` スキルを使うには、上の `env` 行がこのセクションに必要です。プラグインが指定するバージョンのサーバーに切り替えるには、このセクションを削除してください。このセクション名を `[mcp_servers.memtomem-local]` に変更しないでください。異なる名前は重複とみなされないため、サーバーが 2 つ起動します。実際に使われるエントリは `codex mcp list` で確認できます。

<a id="json-based-mcp-clients"></a>
## JSON で設定する MCP クライアント

下のクライアント別のセクションに指定がない限り、次のサーバーエントリを使います。

```json
{
  "mcpServers": {
    "memtomem": {
      "command": "memtomem-server",
      "args": []
    }
  }
}
```

| クライアント | 設定の場所 | 編集した後 |
|---|---|---|
| Cursor | `~/.cursor/mcp.json` | Cursor を再起動 |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` | Windsurf を再起動 |
| macOS の Claude Desktop | `~/Library/Application Support/Claude/claude_desktop_config.json` | アプリを終了して開き直す |
| Windows の Claude Desktop | `%APPDATA%\Claude\claude_desktop_config.json` | アプリを終了して開き直す |
| Gemini CLI | `~/.gemini/settings.json` | CLI を再起動。新しく設定する場合は Antigravity CLI を推奨 |
| Kimi Code | `~/.kimi-code/mcp.json`、または `$KIMI_CODE_HOME` の下の `mcp.json` | Kimi Code を再起動 |

Kimi Code は `harvest` ワークフローを使うため、エントリの `"args"` の隣に `"env": {"MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}` も必要です。セットアップウィザードは、これを含むエントリを書き込みます。

```bash
mm init --mcp kimi
```

このコマンドは設定をやり直すためのものです。自分で追加した環境変数を含めて、`mcpServers.memtomem` エントリ全体が置き換えられます。バージョンを更新するには、既存のエントリを直接編集してください。`command` が `uvx` のエントリは、固定したリリースをそのまま起動します。固定したバージョンを変更し、`args` に Python の指定なしで extra（`memtomem[all]`、`memtomem[onnx]`）がある場合は、`args` の先頭に `"--python", "3.12"` を追加してください。`mm init` が常設のインストールから書き込む、`-m memtomem.server` でインストール済みのインタープリターを実行するエントリは、その環境にある memtomem を使います。その環境の memtomem をアップグレードし（`uv tool` でインストールした場合は `mm upgrade`）、Kimi Code を再起動してください。

memtomem が Kimi のエントリを書き込むのは、現在の Kimi Code のホームだけです。以前の `~/.kimi/mcp.json`（または `$KIMI_SHARE_DIR` の下）に残っている memtomem のエントリは更新されず、`mm uninstall` も報告するだけなので、自分で削除してください。

## Cursor

MCP だけを設定する場合は、[JSON で設定する MCP クライアント](#json-based-mcp-clients)の汎用エントリを `~/.cursor/mcp.json` またはプロジェクトの `.cursor/mcp.json` に追加し、Cursor を再起動します。

<a id="cursor-plugin"></a>
### Cursor プラグイン

Cursor プラグインには、バージョンを固定した memtomem MCP サーバーと、[Antigravity CLI プラグイン](#antigravity-cli-plugin)と同じ 9 つのメモリスキルが含まれています。3 つの[プロジェクトワークフロー](/ja/ltm/project-workflows/)（handoff、brief、harvest）もその一部です。Core 0.7.4 以降の**実験的**な機能で、構成やスキルは、非推奨期間なしに変わることがあります。必要なものは次のとおりです。

- プラグインの検証に使われた Cursor 3.27.22 以降。
- Cursor が MCP サーバーを起動する `PATH` にある `uv`。プラグインは `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server` でサーバーを起動します。
- Python 3.12。uv が見つけられない場合は、初回の起動時にダウンロードします。uv による Python のダウンロードが禁止されている場合（`python-downloads = "never"` または `"manual"`）やオフラインの場合、サーバーは起動しません。先に Python 3.12 をインストールするか（`uv python install 3.12` は `"manual"` なら動作しますが、`"never"` では動作しません）、プラグインを使わずに、手元の Python で memtomem をインストールし、`memtomem-server` を手動で登録してください。

プラグインが Cursor Marketplace に掲載されるまでは、0.8.1 のリリースからローカルプラグインとしてインストールします。Cursor がシンボリックリンクのローカルプラグインを読み込むのは、リンク先が `~/.cursor/plugins/local` の中にある場合だけなので、ディレクトリをコピーします。

```bash
git clone --branch v0.8.1 --depth 1 https://github.com/memtomem/memtomem.git memtomem-v0.8.1 &&
  mkdir -p ~/.cursor/plugins/local &&
  cp -R memtomem-v0.8.1/packages/memtomem-cursor-plugin ~/.cursor/plugins/local/memtomem
```

**Developer: Reload Window** を実行し、**Customize** に memtomem MCP サーバーと 9 つのスキルが表示されていることを確認します。Cursor Enterprise のチームでは、先に管理者がローカルプラグインのインポートを許可する必要があります。`main` ではなく、リリースのタグをクローンしてください。バージョンを上げた直後の `main` は、まだ PyPI にない memtomem のリリースを指定していることがあり、その場合はサーバーの起動に失敗します。

コピーは、クローンに成功した場合にだけ行われます。`memtomem-v0.8.1` がすでに存在するとクローンが失敗し、何もコピーされないため、先にディレクトリを削除するか、名前を変更してください。更新するには、新しいリリースのタグを同じ方法で別のディレクトリにクローンし、インストール済みのコピーを置き換えます。`~/.cursor/plugins/local/memtomem` を削除し、新しいクローンの `packages/memtomem-cursor-plugin` をそこにコピーして、ウィンドウを再読み込みしてください。クローンはコピーのためだけに必要なので、残しておきたくなければ、インストール後に削除してかまいません。既存の `~/.cursor/plugins/local/memtomem` の上にコピーすると、新しいバンドルが古いバンドルの中に入り、古い方が有効なままになります。プラグインを削除するには `~/.cursor/plugins/local/memtomem` を削除します。メモリは `~/.memtomem` に残ります。

Cursor は、開いているワークスペースではなくホームディレクトリでプラグインのサーバーを起動するため、サーバーは**ユーザースコープ**で始まります。スキルは、Antigravity CLI のスキルと同じ方法で、サーバーをリポジトリに関連付けます。関連付けには、リポジトリに登録済みの階層が必要で（`mm mem init --scope project_local`）、サーバーを再起動するまで続きます。関連付けた後は、search と recall がリポジトリのプロジェクトメモリも読み取り、remember がプロジェクトに関する事実を `project_local` 階層に保存します。階層がない場合や Git リポジトリの外では、search と recall はユーザースコープのメモリだけを読み取ります。remember が保存するのはプロジェクト共通の設定と個人のメモだけで、プロジェクトに関する事実は拒否します。3 つのプロジェクトワークフローは停止します。関連付けの手順では、Cursor のターミナルで `git rev-parse --show-toplevel` を実行します。Cursor が取り込む Claude Code のフックを含め、シェルコマンドをブロックする Cursor のフックがあると、スキルは関連付けの前に停止します。remember、index、setup と 3 つのプロジェクトワークフローは、`/skill-name` で呼び出した場合にだけ実行されます。`~/.memtomem/config.json` のストレージのパスは、絶対パスか `~` で始まるパスにしてください。相対パスはホームディレクトリを基準に解決され、別のストアが開きます。

プラグインは、`~/.cursor/mcp.json` やプロジェクトの `.cursor/mcp.json` に手動で登録した `memtomem` エントリを置き換えないため、サーバーが 2 つ起動します。`mem_status` に表示されるデータベースのパスを比較してから手動で登録したエントリを削除すれば、サーバーは 1 つだけ起動します。詳しくは[プラグインの README](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-cursor-plugin/README.md) を参照してください。

## OpenCode

公開されている `opencode-memtomem@0.3.50` プラグインは Core 0.8.1 を含み、バージョンを固定した MCP サーバー、コマンド、スキルを提供します。OpenCode は単数形の `plugin` キーを使い、`opencode plugin add` コマンドはないため、`opencode.json` に追加します。

```json
{
  "plugin": ["opencode-memtomem@0.3.50"]
}
```

MCP ツールだけを使う場合は、次のように設定します。

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "memtomem": {
      "type": "local",
      "command": ["uvx", "--python", "3.12", "--isolated", "--from", "memtomem[all]==0.8.1", "memtomem-server"],
      "enabled": true,
      "timeout": 60000,
      "environment": {"MEMTOMEM_TOOL_MODE": "core", "MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}
    }
  }
}
```

OpenCode は、`mcp` キーに同名ルールを適用します。既存の `mcp.memtomem` エントリはプラグインのデフォルトより優先され、サーバーは 1 つだけ起動します。プラグインは自身のエントリを追加せずにこのエントリを使うため、`topic` モード以外でプラグインの `harvest` コマンドを使うには、上の `MEMTOMEM_EXTRA_TOOLS` の値が必要です。プラグインのサーバーを使うには、このエントリを削除してください。`mcp."memtomem-local"` のような異なるキーは重複とみなされないため、サーバーが 2 つ起動します。

プラグインは、memtomem のツールのデフォルトの権限も `permission` に統合します。検索、呼び出し、ステータス、統計、一覧、読み取りのツールは許可され、`mem_add` や `mem_index` を含むその他のツールは毎回確認を求め、`memtomem_mem_do` は拒否されます。プラグインのサーバーは `core` モードで動作するため、このルールを変更するまで、`mem_do` を通すアクションは使えません。同じキーに自分でルールを設定すると、そのキーのプラグインのデフォルトだけが置き換わり、ほかのデフォルトは残ります。`memtomem_*` のようなワイルドカードを設定しても、正確な名前のデフォルトはなくなりません。ディスパッチャーを許可するには、正確なキーを設定してください。

```json
{
  "permission": {"memtomem_mem_do": "ask"}
}
```

`permission` が文字列の場合は、このルールを指定できません。`"ask"` や `"allow"` にしても、プラグインは `memtomem_mem_do` を拒否します。OpenCode の `--auto` モードは `ask` の判定を承認し、エージェントごとの権限は全体の設定を上書きすることがあるため、書き込みツールを使う前に両方を確認してください。

## Hermes Agent

公式のプラグインパッケージは、memtomem MCP サーバーと 6 つのメモリスキル（index、recall、remember、search、setup、status）を提供します。必要なものは次のとおりです。

- Hermes Agent 0.21.5 以降。
- Hermes の環境での MCP サポート（`hermes-agent[mcp]`）。これがないと、Hermes はスキルを読み込みますが MCP サーバーは起動せず、理由は debug レベルのログにだけ残ります。
- `PATH` にある `uv`。下の 0.8.1 のコミットでインストールした場合、プラグインは `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server` でサーバーを起動します。カタログからインストールした場合は、カタログが固定しているコミットのリリースを起動するため、古いことがあります。
- Python 3.12。uv が見つけられない場合は、初回の起動時にダウンロードします。uv による Python のダウンロードが禁止されている場合（`python-downloads = "never"` または `"manual"`）やオフラインの場合、サーバーは起動しません。先に Python 3.12 をインストールするか（`uv python install 3.12` は `"manual"` なら動作しますが、`"never"` では動作しません）、プラグインを使わずに、手元の Python で memtomem をインストールし、`memtomem-server` を手動で登録してください。

Hermes のプラグインカタログからインストールします。

```bash
hermes plugins install memtomem --enable
```

カタログはレビュー済みのコミットに固定されているため、エントリが更新されるまで、最新リリースより遅れることがあります。特定のリリースに自分で固定するには、Git リポジトリからインストールします。Hermes の `--ref` には 40 文字の完全なコミット SHA が必要で、タグ名は拒否されます。0.8.1 の場合は次のとおりです。

```bash
hermes plugins install "https://github.com/memtomem/memtomem#packages/memtomem-hermes-plugin" --ref 282aa20628630f31eb76e3edd43617f21def6023 --enable
```

ほかのリリースのコミットは `git ls-remote --exit-code https://github.com/memtomem/memtomem "refs/tags/v<version>" "refs/tags/v<version>^{}"` で調べられます。2 行表示された場合は、`^{}` で終わる行の SHA を使ってください。プラグインがすでにインストールされている場合は、`--force --ref <new-commit-sha>` で再インストールします。

新しい Hermes セッションを開始し、memtomem のステータスを尋ね、データベースのパスが `mm status` と一致することを確認します。プラグインのサーバーは `onnx` extra だけで起動し、韓国語トークナイザーを含みません。ストアの設定が `search.tokenizer: kiwipiepy`（`mm init` の Korean-optimized プリセット）の場合、ステータスに `tokenizer_fallback` の警告が表示されます（トークナイザーの切り替えがそのサーバーでまだ有効になっていない間は `tokenizer_switch_pending`）。この状態では、助詞や語尾の付いた韓国語のクエリで、異なる方法でインデックス化されたノートが見つかりません。修復するには、ストアを開くすべての memtomem プロセスに `korean` extra を追加してから、キーワードインデックスを再構築します。[プラグインの README にある韓国語キーワード検索の手順](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-hermes-plugin/README.md#korean-keyword-search)に、順番どおりに従ってください。

このパッケージは memtomem を**ユーザースコープ**で実行します。サーバーはプラグインのディレクトリで起動するため、プロジェクトのコンテキストがなく、インデックス化するパスは絶対パスで指定する必要があります。プロジェクトが必要な[プロジェクトワークフロー](/ja/ltm/project-workflows/)（handoff、brief、harvest）は含まれていません。付属のワークフローが自らプロジェクトへの関連付け（[`mem_project_bind`](/ja/ltm/mcp-tools/#project-binding)、0.7.1 で追加）を行うことはなく、`remember` ワークフローは常にユーザースコープに保存します。`~/.memtomem/config.json` のストレージのパスは、絶対パスか `~` で始まるパスにしてください。相対パスはプラグインのディレクトリを基準に解決され、別のストアが開きます。

MCP だけを設定する場合は、次のエントリを `~/.hermes/config.yaml` に追加し、新しいセッションを開始します。

```yaml
mcp_servers:
  memtomem:
    command: memtomem-server
    args: []
```

どちらの方法でも、Hermes が MCP サーバーに渡すのは、許可された少数の環境変数と、Hermes に設定した外部の秘密情報ソースの変数だけです。シェルでエクスポートした `MEMTOMEM_*` はサーバーに引き継がれません。memtomem は起動時に、プラグインや起動時のディレクトリではなく、インストールされた場所から上に向かって `.env` ファイルを探し、読み込みます（`uvx` で起動した場合、通常は `~/.env`）。ただし、`PYTHON_DOTENV_DISABLED=1` が設定されている場合は読み込みません。プラグインはこの変数を設定するため、付属のサーバーには `.env` の設定が反映されません。この変数を指定せずに手動で登録したサーバーではファイルが読み込まれ、その中の `MEMTOMEM_*` の設定だけが適用されます。プラグインのエントリは `HF_HUB_DISABLE_IMPLICIT_TOKEN=1` も設定し、インストールする `onnx` extra は `huggingface-hub` 1.20 以上を必要とします。そのため、Hugging Face からのモデルのダウンロードには、保存済みの `hf auth login` のトークンも `HF_TOKEN` も使いません。利用制限のあるモデルや非公開のモデルを使うには、この変数を指定せずに手動で登録したサーバーを使い、`env:` の下に `HF_TOKEN` を設定してください。データベースのパスが `mm status` と異なる場合は、まずこれらの違いを確認します。手動で登録したエントリでは、必要な値を `env:` の下に設定できます。

Hermes は、MCP サーバーを名前で照合します。プラグインも有効な場合は、`config.yaml` の `mcp_servers.memtomem` エントリが優先され、サーバーは 1 つだけ起動します。プラグインのサーバーに切り替えるには、このエントリを削除してください。`mcp_servers.memtomem-local` のような異なる名前は重複とみなされないため、サーバーが 2 つ起動します。`hermes mcp list` に表示されるのは `config.yaml` のエントリだけで、プラグインのサーバーは表示されません。

<a id="per-turn-recall-memory-provider"></a>
### ターンごとの呼び出し（メモリプロバイダー）

`memtomem-memory` は Hermes のメモリプロバイダーです。会話のターンごとに関連するメモリを探し、そのターンのコンテキストに追加する Hermes プラグインです。挨拶、短い相づち、スラッシュコマンドを除くユーザーのターンごとに、モデルのツール呼び出しなしで、Hermes 自身の MCP 接続を使い、`memtomem` という名前の MCP エントリに `mem_search(record=False, rerank=False)` を 1 回呼び出します。デフォルトでは、見出しを除く箇条書きの合計 4,000 文字以内で、最大 5 件を追加します。memtomem 0.7.8 以降では、`namespace="!system"`（セッションの名前空間が開いている間も、システム以外のすべての名前空間を検索）と、サーバー側の処理時間を制限する `deadline_ms`（`rpc_timeout_seconds` から 1 秒を引いた値）も渡します。300 ミリ秒以内に終わらない検索は、そのターンでは使いません。呼び出し自体は何も書き込まず（`record=False` では、アクセス回数もクエリの履歴も記録しません）、プロバイダーが独自のサーバーを起動することもありません。`memory.memtomem-memory` の下で `mirror_writes: true` を明示的に有効にすると（デフォルトは無効、memtomem 0.7.8 以降が必要）、Hermes の組み込みの `MEMORY.md` / `USER.md` での保存、置換、削除を、`mem_do(action="hermes_mirror_apply")` を通して memtomem に反映し、最初の `memory_dirs` ディレクトリの下に `hermes-mirror/<profile hash>/<target>.md` を生成します。

必要なものは次のとおりです。

- memtomem **0.6.8 以降**（`mirror_writes` には **0.7.8 以降**）を実行する `memtomem` エントリ（上のプラグインまたは `mcp_servers.memtomem`）。プロバイダーは、structured 出力で、0.6.8 で追加された `"recorded": false` を返さないサーバーを拒否します。Hermes のカタログが現在固定しているリリースは、どちらの最低条件も満たしています。カタログのプラグインがそれより古いリリースに固定されていると、呼び出し（または反映）は無効のままです。その場合は、上の 0.8.1 のコミットでプラグインをインストールするか、十分に新しいリリースを実行する手動で登録したエントリを使ってください。
- そのエントリの `trust: full` の設定。`trust` の値がないエントリは `full` として扱われます。

プロバイダーも、Hermes のプラグインカタログに掲載されています。プラグインのエントリと同じく、カタログはレビュー済みのコミットに固定されているため、最新リリースより遅れることがあります。

```bash
hermes plugins install memtomem-memory
```

プラグインと同じリリースに固定するには、代わりに 0.8.1 のコミットでインストールします。

```bash
hermes plugins install "https://github.com/memtomem/memtomem#packages/memtomem-hermes-memory" --ref 282aa20628630f31eb76e3edd43617f21def6023
```

`--enable` は不要で、インストール時に有効化するかどうかを尋ねられた場合は、どちらを答えてもかまいません。メモリプロバイダーは、`memory.provider` に指定すると有効になります。ただし、`hermes plugins disable` によって `plugins.disabled` に入ったプロバイダーは例外で、`hermes plugins enable memtomem-memory` を実行した後にだけ Hermes が読み込みます。

続いて、`~/.hermes/config.yaml`（またはプロファイルの `config.yaml`）でプロバイダーを選び、`memtomem` MCP エントリへのアクセスを許可してから、新しいセッションを開始します。

```yaml
memory:
  provider: memtomem-memory
plugins:
  entries:
    memtomem-memory:
      mcp_allowlist: [memtomem]
```

`hermes memory setup memtomem-memory` は、Hermes の組み込みメモリを反映するかどうかを質問し（デフォルトは no）、`memory.provider` と `memory.memtomem-memory.mirror_writes` を書き込みますが、`mcp_allowlist` は書き込みません。`hermes config set plugins.entries.memtomem-memory.mcp_allowlist '[memtomem]'` で許可を設定する場合は、角かっこを省略しないでください。省略すると、Hermes は文字列の `memtomem` を保存するため、何も許可されません。

プロバイダーは、モデルが使う memtomem のツールと、接続、呼び出しの待ち行列、サーキットブレーカーを共有します。そのため、Hermes のプロセス全体で、MCP のエントリ名ごとに同時に送る呼び出し（メモリの検索と反映の書き込みの合計）は最大 1 件です。失敗した後は、15 秒、60 秒、300 秒と間隔を空けて再試行します。設定（`budget_ms`、`top_k`、`mirror_writes` など）と詳しい動作は、[パッケージの README](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-hermes-memory/README.md) を参照してください。

## Antigravity

Antigravity IDE と Antigravity CLI（`agy`）は、別々のファイルを使います。

- IDE 組み込みの Gemini エージェント: `~/.gemini/antigravity/mcp_config.json`。上の汎用の `mcpServers` エントリを使います。
- IDE の VS Code 側の連携: `~/Library/Application Support/Antigravity/User/mcp.json`。その連携の `servers` スキーマを使います。
- Antigravity CLI: `~/.gemini/config/mcp_config.json`。

Antigravity CLI では、`agy` にエントリを書き込ませるのが最も簡単です。

```bash
agy mcp add -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage memtomem memtomem-server
```

`-e` などのフラグは、サーバー名より前に置く必要があります。

ファイルを自分で編集する場合は、次のエントリを `~/.gemini/config/mcp_config.json` に追加します。

```json
{
  "mcpServers": {
    "memtomem": {
      "type": "stdio",
      "command": "memtomem-server",
      "args": [],
      "env": {"MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}
    }
  }
}
```

以前の `~/.gemini/antigravity-cli/mcp_config.json` は読み込まれなくなりました。memtomem のエントリがある場合は、`~/.gemini/config/mcp_config.json` に移すか、`agy mcp add` で追加し直してから `agy mcp list` を実行し、CLI がサーバーを認識していることを確認してください。

編集したら、エージェントセッションを再起動します。Antigravity は、別にインストールした VS Code の MCP エントリを引き継ぎません。

<a id="antigravity-cli-plugin"></a>
### Antigravity CLI プラグイン

Antigravity CLI プラグインには、バージョンを固定した memtomem MCP サーバーと 9 つのメモリスキルが含まれています。6 つの基本スキル（index、recall、remember、search、setup、status）と、0.7.2 で追加された 3 つの[プロジェクトワークフロー](/ja/ltm/project-workflows/)（handoff、brief、harvest）です。0.7.0 以降の**実験的**な機能で、構成やスキルは、非推奨期間なしに変わることがあります。必要なものは次のとおりです。

- Antigravity CLI（`agy`）1.4.7 以降。
- `PATH` にある `uv`。プラグインは `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server` でサーバーを起動します。
- Python 3.12。uv が見つけられない場合は、初回の起動時にダウンロードします。uv による Python のダウンロードが禁止されている場合（`python-downloads = "never"` または `"manual"`）やオフラインの場合、サーバーは起動しません。先に Python 3.12 をインストールするか（`uv python install 3.12` は `"manual"` なら動作しますが、`"never"` では動作しません）、プラグインを使わずに、手元の Python で memtomem をインストールし、`memtomem-server` を手動で登録してください。

0.8.1 のリリースをインストールします。

```bash
agy plugin install https://github.com/memtomem/memtomem/tree/v0.8.1/packages/memtomem-antigravity-plugin
```

プラグインは `~/.gemini/config/plugins/memtomem` にコピーされます。新しい `agy` セッションを開始すると読み込まれます。更新するには、`agy plugin uninstall memtomem` を実行してからもう一度インストールします。メモリは `~/.memtomem` に残ります。

プラグインのサーバーは**ユーザースコープ**で始まります。`agy` がプラグインのディレクトリで起動するため、プロジェクトのコンテキストがなく、インデックス化するパスは絶対パスで指定する必要があります。0.7.4 以降、6 つのスキル（search、recall、remember と 3 つのプロジェクトワークフロー）は、先にサーバーを作業中のリポジトリに関連付けます。`git rev-parse --show-toplevel` が出力するルートを指定し、`mem_do` を通して [`mem_project_bind`](/ja/ltm/mcp-tools/#project-binding) を呼び出し、ツールが同じルートを返した場合か、0.8.1 以降では、現在のルートが返されたルートの linked worktree だと報告した場合にだけ続行します。親ディレクトリの階層だけが登録されていると、サーバーはその親ディレクトリを返します。この場合も、その他の異なる結果の場合も、プロジェクトワークフローは停止します。リポジトリには登録済みの階層が必要です（`mm mem init --scope project_local`）。関連付けはサーバーのプロセスを再起動するまで続くため、別のリポジトリで作業するには、先に再起動が必要です。関連付けた後は、search と recall がユーザースコープのメモリとリポジトリのプロジェクトメモリを一緒に読み取り、remember がプロジェクトに関する事実をリポジトリの `project_local` 階層に、プロジェクト共通の設定をユーザースコープに保存します。登録済みの階層がない場合や Git リポジトリの外では、search と recall はユーザースコープのメモリだけを読み取ります。remember は、プロジェクト共通の設定と個人のメモをユーザースコープに保存しますが、プロジェクトに関する事実はそこに保存せずに拒否します。index、status、setup は関連付けを行いません。`~/.memtomem/config.json` のストレージのパスは、絶対パスか `~` で始まるパスにしてください。相対パスはプラグインのディレクトリを基準に解決され、別のストアが開きます。

`agy` ではプラグインのサーバー名が `memtomem_memtomem` になるため、手動で登録した `memtomem` エントリは置き換えられず、サーバーが 2 つ起動します。どちらか 1 つを残してください。`agy mcp remove memtomem` で手動で登録したエントリを削除すれば、サーバーは 1 つだけ起動します。手動で登録したエントリとプラグインのスキルを残すには、`mm doctor --mcp-client agy --reconcile keep-manual` でプレビューし、`--apply` で適用します（`keep-plugin` は、代わりに手動で登録したエントリを削除します）。プラグインを更新すると付属のサーバーが復元されることがあるため、再インストールした後はもう一度確認してください。`agy mcp list` に表示されるのは手動で登録したエントリだけで、プラグインのサーバーは表示されません。プラグインは `agy plugin list` に表示されます。どちらかを削除する前に、`mem_status` に表示されるデータベースのパスを比較してください。詳しくは[プラグインの README](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-antigravity-plugin/README.md) を参照してください。

<a id="verify-the-connection"></a>
## 接続を確認する

クライアントに次のように依頼します。

```text
Call mem_status and show the database path, embedding provider, and chunk count.
```

次の条件を満たせば、セットアップは完了です。

- 有効な memtomem のサーバーまたはツールの名前空間が 1 つだけである。
- デフォルトの 9 個の Core ツール、またはプラグインのガイド付きワークフローがクライアントに表示される。
- `mem_status` が成功する。
- データベースのパスが `mm status` と一致する。
- 新しいセッションで、保存したメモリが出典のパスとともに見つかる。

サーバーが 2 つ動作していても、`mem_status` が成功し、データベースのパスが一致することがあります。最初の条件は、Claude Code では `/mcp`、Codex では `codex mcp list`、OpenCode では正確な `mcp.memtomem` キーで確認してください。Antigravity CLI では、`agy plugin list` と `agy mcp list` の両方を確認します。Hermes Agent では、`hermes plugins list --enabled` のプラグインと、`config.yaml` にあるすべての `mcp_servers` エントリを確認します。

<a id="if-it-does-not-work"></a>
## うまく動作しない場合

1. `mm status` を実行し、インストールの問題とクライアントの問題を切り分けます。
2. MCP だけを手動で登録した場合は、設定したコマンドが `memtomem-server` であることを確認します。公式プラグインは、バージョンを固定した独自のコマンドを使うことがあります。
3. 上の Claude Code、Codex、OpenCode、Hermes Agent、Antigravity CLI の照合ルールに従い、有効なサーバーを 1 つだけにします。
4. プラグインをインストールしたら、クライアントを再起動するか、新しいセッションを開きます。
5. GUI から起動したクライアントが手動のコマンドを見つけられない場合は、`command -v memtomem-server` を実行し、その実行ファイルの絶対パスを設定に使います。
6. データベースのパスや名前空間が異なる場合は、[トラブルシューティング](/ja/guides/troubleshooting/)に進みます。

クライアントのプラグインをインストールしても、プロジェクトのインデックス化、組み込みメモリの取り込み、ファイルの監視、会話全体の保存は行われません。これらを明示的に実行するには、[既存コンテンツのインデックス化と取り込み](/ja/ltm/index-and-import/)を参照してください。

<a id="next"></a>
## 次のステップ

- [セッションをまたぐメモリ](/ja/ltm/memory-persistence/)
- [既存コンテンツのインデックス化と取り込み](/ja/ltm/index-and-import/)
- [LTM MCP ツール](/ja/ltm/mcp-tools/)
- [LTM の運用と API](/ja/ltm/operations/)
