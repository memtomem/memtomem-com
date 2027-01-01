---
title: Context Gateway
description: エージェント、スキル、コマンドを一度定義し、複数の AI ランタイムに同期します。
---

Context Gateway を使うと、Claude Code で作成したスキルを Codex や Cursor で使ったり、複数のプロジェクトで同じコマンドを共有したりできます。原本は **Store**（`.memtomem/` またはユーザーの Store）で管理します。選んだランタイムに反映するには **Push** を使います。ランタイム側の変更はプレビューで確認してから **Pull** で取り込めます。

LTM 0.3.0 以降は、プロジェクトや保存先の階層をまたいでアーティファクトを移動、コピーできます。複数のプロジェクトを一括で同期したり、原本となる Wiki を作成したりすることもできます。

<a id="what-it-solves"></a>
## どんなときに使うか

AI ランタイムは、コンテキストをそれぞれ異なる場所と形式で保存します。

| ランタイム | ランタイムのファイル例 |
|---|---|
| Claude Code | `.claude/agents/*.md`, `.claude/skills/*/SKILL.md`, `.claude/commands/*.md` |
| Codex CLI | `.agents/skills/*/SKILL.md`, `.codex/agents/*` |
| Antigravity CLI | `.gemini/agents/*`, `.gemini/skills/*`, `.gemini/commands/*` |
| その他の MCP クライアント / フレームワーク | エージェント定義の置き場所はランタイムによって異なる |

正本がないと、ランタイムごとのコピーの内容が次第にずれていきます。Context Gateway では、正本のファイルを一度編集し、各 AI ランタイムのパスに同期します。

<a id="first-workflow"></a>
## 最初の手順

プロジェクトのルートで実行します。

```bash
mm context detect --include agents,skills,commands
mm context init --include agents,skills,commands --scope project_shared --confirm-project-shared
mm context sync --include agents,skills,commands --scope project_shared
mm context diff --include agents,skills,commands --scope project_shared
```

| コマンド | 用途 |
|---|---|
| `detect` | memtomem が認識できる、既存のランタイムのファイルを表示する |
| `init` | `.memtomem/` の下に正本のファイルを作成する |
| `sync` | `.memtomem/context.md` から `CLAUDE.md` などの既存の指示ファイルを再生成する。`--include` を指定すると、代わりに指定した種類を各ランタイムのパスに Push する。エージェント、スキル、コマンドは、`--runtime` で対象を限定できる |
| `diff` | 正本とランタイムのコピーが一致しているかを表示する |

移動 / コピー、複数プロジェクト、バージョンを含むすべてのコマンドは、[CLI リファレンス](/ja/ltm/cli/)を参照してください。`mm context sync`、`mm mem init`、Web UI のプロジェクトスコープの同期は、リンク先がどこであっても、`.claude` や `.claude/skills` など、シンボリックリンクまたはジャンクションになっているプロジェクトの項目を通して書き込みません。プロジェクトスコープの同期では、`<entry> is a symbolic link or junction inside the project` と表示してそのランタイムをスキップし、残りを処理してから終了コード 1 で終わります。設定の同期は例外で、リンクされた `.claude` をたどり、プロジェクトの外に書き込む前に確認を求めます。意図的にこれらをリンクしているプロジェクトでは、リンクを通常のディレクトリまたはファイルに置き換える必要があります。

<a id="canonical-tiers"></a>
## 正本の階層

Context Gateway は、メモリの書き込みと同じ 3 つの階層を使います。UI にはわかりやすいラベル（User / Project (shared) / Project (local)）が表示されます。下のスコープ値は CLI のフラグに指定する値です。

| 階層（CLI のスコープ） | UI のラベル | 正本の場所 | 適した用途 |
|---|---|---|---|
| `user` | User | `~/.memtomem/<artifact>/...` | 複数のプロジェクトで使い回す個人用のエージェント、スキル、コマンド |
| `project_shared` | Project (shared) | `<project>/.memtomem/<artifact>/...` | Git にコミットしてチームで共有するプロジェクトのコンテキスト |
| `project_local` | Project (local) | `<project>/.memtomem/<artifact>.local/...` | 1 つのチェックアウトだけで使う非公開の下書き |

`user` 階層は、プロジェクトをまたいで使い回す個人用のライブラリで、ファイルはホームディレクトリに置かれます。Web UI でプロジェクトの外に書き込むユーザー Store の操作を行うと、正確なパスを示す "Write outside the project?" ダイアログが開き、承認した後にだけ書き込みます。CLI のユーザー階層には、このダイアログはありません。`mm context sync` は、プロジェクトの外に設定ファイルを書き込む前に確認を求め、`--yes` を付けるとその確認を省略します。`mm context init` と `mm context sync` は、ユーザー階層のエージェント、スキル、コマンドを確認なしで書き込みます。

`project_local` の正本ファイルは Git の対象外で、ランタイムのエージェント / スキル / コマンドのパスには同期されません。

`project_shared` は Git で追跡されるため、秘密情報を置かないでください。0.3.0 では、秘密情報を検出すると、同期と転送による `project_shared` への書き込みは必ず拒否され、`--force` で回避することはできません（Git の履歴は永続的なため）。`user` と `project_local` の階層では確認後に許可できますが、`project_shared` ではどの場合も拒否されます。設定の同期はさらに厳格です。正本の `.memtomem/settings.json` は、対象の階層に関係なく Git で追跡されるため、認証情報を含む場合はどの階層でも拒否され、`--force-unsafe` も使えません。正本から秘密情報を取り除き、`mm context sync --include=settings` をもう一度実行してください。

<a id="common-recipes"></a>
## よく使う手順

<a id="share-a-project-agent-with-the-team"></a>
### プロジェクトのエージェントをチームで共有する

```bash
mm context init --include agents --scope project_shared --confirm-project-shared
mm context sync --include agents --scope project_shared
```

生成された `.memtomem/agents/` のファイルを確認してからコミットします。

<a id="keep-a-personal-skill-across-projects"></a>
### 個人のスキルを複数のプロジェクトで使う

```bash
mm context init --include skills --scope user
mm context sync --include skills --scope user
```

正本のスキルを `~/.memtomem/skills/` の下に書き込み、対応するユーザーレベルのランタイムのパスに同期します。

<a id="draft-locally-before-sharing"></a>
### 共有する前にローカルで下書きする

```bash
mm context init --include agents --scope project_local
mm context diff --include agents --scope project_local
```

`project_local` の正本ファイルは Git の対象外で、ランタイムのパスには同期されません。下書きができたら、`mm context move` で `project_shared` に移動し、`mm context sync --include agents --scope project_shared` を実行します。

<a id="pull-existing-runtime-files-into-the-store"></a>
### ランタイムにあるファイルを Store に取り込む（Pull）

エージェントやスキルをランタイムに直接作成した場合は、Store に Pull します。アーティファクトを 1 つだけ Pull する場合は、デフォルトでプレビューが表示され、取得元のランタイムを選べます。

```bash
mm context detect --include agents,skills
mm context pull skills reviewer --from claude
mm context pull skills reviewer --from claude --diff
mm context pull skills reviewer --from claude --scope project_shared --apply
```

`project_shared` への Pull を適用するときは、確認が求められます。非対話実行では `--confirm-project-shared` を渡してください。`--yes` だけでは拒否されます。

Store にすでにそのアーティファクトがある場合は `--overwrite` を付けます。memtomem は置き換える前に、現在の Store の内容をバージョン履歴に記録します。生成されたファイルは、コミットする前に確認してください。最初の検出には、セクション単位の一括 Pull と `mm context init` も使えます。ただし、複数のランタイムに同じアーティファクトがある場合は、名前を指定した Pull が最も明確です。

<a id="move-or-copy-across-projects-and-tiers"></a>
## プロジェクトや階層をまたいで移動またはコピーする

0.3.0 では一方向のモデルを超えて、正本のアーティファクト 1 つ（`agents` / `commands` / `skills`）を階層間またはプロジェクト間で移動、コピーする転送機能を追加しました。

```bash
# Move one skill to the user tier (source is cleaned up)
mm context move skills my-skill --to user

# Copy to another project (source untouched, can be renamed)
mm context copy agents reviewer --to-project <project> --as reviewer-v2
```

- `move` は元のアーティファクトを移し、不要になったランタイムのコピーも削除します。
- `copy` は元のアーティファクトに触れず、`--as` でコピーの名前を変更できます。
- すべての転送は、デフォルトではドライランのプレビューです。実行するには `--apply` を渡します。
- 転送先に同じ名前がある場合は必ず拒否され、`--force` で回避することはできません。
- `project_shared` への転送では、秘密情報のスキャンが行われ、適用時に確認が求められます。非対話実行では `--confirm-project-shared` を渡してください。`--yes` だけでは拒否されます。
- `user` または `project_shared` への転送に成功すると、次に実行する `mm context sync` コマンドが表示されます。

0.7.9 以降、Context Gateway の書き込み操作（`init`、`generate`、`sync`、`pull`、`copy` / `move`、移行、`version`）は MCP から使えません。ツールの引数がターミナルでの確認の代わりになるのを防ぐためです。`mm context` で実行してください（Web UI では、対応するルートのある操作を引き続き使えます）。読み取り専用の `context_detect`、`context_diff`、`context_compose` は、引き続き MCP から使えます。

<a id="carry-an-artifact-to-another-machine"></a>
## アーティファクトを別のコンピューターに移す

`mm context export` は、正本のアーティファクト 1 つを、絶対パスもホスト名も含まない 1 つの JSON ファイルのバンドルにまとめます。`mm context import` は、そのバンドルを正本の Store に取り込みます。同僚にアーティファクトを渡す場合に使ってください。ファイルがすでにこのコンピューターにある場合は、`mm context pull` または `mm context init` を使います。

```bash
mm context export skills deploy-check --out deploy-check.json
mm context import deploy-check.json --to user            # preview (the default)
mm context import deploy-check.json --to user --apply    # write
```

バンドルは外部から来たファイルなので、取り込み先の階層に関係なく、すべてのエントリがスキャンされます。外部のファイルに置き場所を決めさせないため、`--to` は必須です。エクスポートでは、どの階層でも秘密情報を検出すると拒否され、強制するフラグはありません。渡したファイルは、プッシュしたコミットと同じく取り消せないためです。インポートでは、確認後に `--force-unsafe-import` を使うと、秘密情報に見える値を `user` または `project_local` に取り込めます。`project_shared` への取り込みでは、このフラグの有無に関係なく、秘密情報に見える値は必ず拒否されます。

<a id="manage-multiple-projects"></a>
## 複数のプロジェクトを管理する

複数のプロジェクトを登録すると、共有アーティファクトをまとめて同期したり、すべてのプロジェクトのずれを一度に確認したりできます。複数プロジェクトの操作は、すべて `project_shared` 階層を対象とします。

```bash
mm context projects list
mm context projects add <path>
mm context projects pause <selector>
mm context projects resume <selector>

# Bulk-sync every eligible project (one lock window)
mm context sync --include agents,skills,commands --all-projects

# Read-only check of which projects drifted
mm context status --all-projects
```

一時停止中のプロジェクトと、同期に登録していないプロジェクトはスキップされます。1 つのプロジェクトが失敗しても、一括処理は中断されません。Web UI では、プロジェクトを同期の対象にする操作は **Activate**（"Project activated for sync"）と表示されます。

<a id="mcp-server-definitions"></a>
## MCP サーバーの定義

エージェント / スキル / コマンドのほかに、MCP サーバーの定義も管理できます。正本の定義を `.memtomem/mcp-servers/<name>.json` に置き、プロジェクトの `.mcp.json` に同期します。

```bash
# Sync canonical MCP server definitions into .mcp.json (opt-in)
mm context sync --include=mcp-servers

# Copy a definition to another project
mm context copy mcp-servers <name> --to-project <project>
```

`mcp-servers` の同期は、明示的に指定した場合にだけ行われます（`mm context sync` だけでは `.mcp.json` に触れません）。秘密情報の確認も同じように適用されるため、`env` ブロックに直接書かず、`${VAR}` の参照を使ってください。v1 が対応するのは、`project_shared` 階層の stdio サーバーだけです。

<a id="version-snapshots"></a>
## バージョンのスナップショット

エージェントとコマンドには、移動できるラベル（production / staging など）付きのバージョン履歴を持たせられます。

```bash
mm context version create agents reviewer --note "initial version"
mm context version promote agents reviewer --label production
mm context version list agents reviewer
```

ラベルが指すバージョンを同期に使うよう設定できます。すべてのフラグは [CLI リファレンス](/ja/ltm/cli/)を参照してください。

<a id="canonical-wiki"></a>
## 正本となる Wiki

再利用するアーティファクトを、ホスト全体で共有する Wiki（`~/.memtomem-wiki/`）に一度だけ作成し、`mm context install` でプロジェクトにインストールします。各アーティファクトは独立した Git コミットとして保存され、`remote`/`push`/`pull` でバックアップや端末間の同期ができます。

```bash
mm wiki init
mm wiki skill commit my-skill --canonical
mm wiki remote <url>
mm wiki push
```

ブラウザでも編集できます。保存済みの変更をまだコミットしていない場合は、ナビゲーションにバッジが表示されます。

<a id="conversion-loss-handling"></a>
## 変換で失われる情報の扱い

変換先のランタイムがフィールドを正確に表現できない場合、memtomem は失われる情報を次のように分類します。

| 重大度 | 動作 |
|---|---|
| `ignore` | 対応していないフィールドをスキップする |
| `warn` | 処理を続けるが、警告を表示する |
| `error` | 変換を中止する |

## Web UI

```bash
mm web --open
```

Web UI では、**Gateway** の下に Context Gateway があり、Overview、Projects、Skills、Commands、Subagents、MCP Servers、Hooks、Wiki の各画面を使えます。各行は CLI と同じ Store モデルに基づきます。

- **Push** は、確認後に Store のコピーを 1 つ以上のランタイムに送ります。
- **Pull** は、ランタイムのコピーを Store に入れる前にプレビューします。候補が競合する場合は、取得元を明示的に選びます。

プロジェクトと階層のフィルター、対象ランタイムの指定、ずれの状態、複数プロジェクトの有効化は、詳細グリッドで確認できます。Pull した後は Store を原本として扱い、そこで編集し、確認した版を Push してください。

<a id="next"></a>
## 次のステップ

- [CLI リファレンス](/ja/ltm/cli/) — `mm context` と `mm wiki` の全コマンド
- [MCP ツール](/ja/ltm/mcp-tools/) — `mem_do` から使う読み取り専用のコンテキスト操作
- [マルチエージェント連携](/ja/ltm/multi-agent/) — 複数のエージェントで使うメモリの名前空間
