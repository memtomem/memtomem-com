---
title: LTM の MCP ツール
description: MCP クライアントで使える memtomem のツールと呼び出し方を紹介します。
---

memtomem は LTM の機能を MCP ツールとして公開します。初めて使う場合は、デフォルトの `core` モードのままにしてください。一覧にはよく使うツールだけが表示されます。他の操作は `mem_do` から呼び出せます。

<a id="tool-modes"></a>
## ツールモード

モードは、MCP クライアントの設定で `MEMTOMEM_TOOL_MODE` に指定します。

| モード | 公開されるツール | 適した場面 |
|---|---|---|
| `core`（デフォルト） | `mem_do` を含む合計 9 個 | 一般的なエージェント向け |
| `standard` | `mem_do` を含む 39 個 | よく使う管理ツールを直接表示したい場合 |
| `full` | 現在の 98 個のツール | デバッグやドキュメントの作成を行う場合、または大きなツール一覧を適切に扱えるクライアントを使う場合 |

次の例は、MCP だけを手動で接続する場合のものです。クライアントのプラグインがすでに memtomem を提供している場合は、追加する前に [AI クライアントを接続](/ja/guides/connect-ai-client/)で、そのクライアントでの共存ルールを確認してください。

例:

```json
{
  "mcpServers": {
    "memtomem": {
      "command": "memtomem-server",
      "env": { "MEMTOMEM_TOOL_MODE": "core" }
    }
  }
}
```

モードに加えて、登録済みのツールを個別に公開するには、`MEMTOMEM_EXTRA_TOOLS` にコンマ区切りで指定します（例: `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`）。サーバーを起動する環境に設定してください。サーバーは起動時に読み込むため、変更したら再起動が必要です。サーバーに登録されていない名前は、ログに記録して無視します。プラグイン付属のサーバーと、`mm init --mcp` が書き込む登録では、[`harvest` ワークフロー](/ja/ltm/project-workflows/#review-coverage)のために `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage` が設定されています。このワークフローを使うクライアントを手動で登録する場合も、同じ設定が必要です。

<a id="core-mode"></a>
## Core モード

`core` モードでは、日常のメモリ作業に必要なツールがエージェントに表示されます。

| ツール | 用途 |
|---|---|
| `mem_status` | サーバー、ストレージ、埋め込み、インデックスの状態を確認する |
| `mem_stats` | インデックスの統計を返す |
| `mem_add` | 新しいメモリを保存する |
| `mem_search` | インデックス化したメモリをハイブリッド検索する（0.7.8 以降、サーバーの処理時間の上限を `deadline_ms` で任意に指定できる） |
| `mem_recall` | 最近のメモリ、または日付で絞り込んだメモリを閲覧する |
| `mem_index` | ファイルまたはディレクトリをインデックス化する |
| `mem_list` | インデックス化したメモリ / ソースを一覧表示する。1 ページの件数は `limit`（1～500、デフォルト 50）。次のページを表示するには、前のページの "More:" 行にある `cursor` を渡す |
| `mem_read` | インデックス化したソースファイルを読み取る |
| `mem_do` | Core 以外のすべてのアクションを名前で呼び出す |

やりたいことを自然な言葉でエージェントに伝えてください。通常は適切な Core ツールを選びます。

## `mem_do`

`mem_do` から、残りのすべてのアクションを使えます。`action` と、任意の `params` を指定します。

```text
mem_do(action="help")
mem_do(action="help", params={"category": "context"})
mem_do(action="help", params={"action": "dedup_scan"})
mem_do(action="schedule_list")
mem_do(action="context_diff", params={"scope": "project_shared"})
mem_do(action="version")
```

MCP クライアントから `mem_do(action="help")` を使うと、インストール済みのバージョンのアクション一覧を確認できます。help に指定できるのは、`category`（使い方の注意を含む分類全体）または `action`（1 つのアクションのパラメーター）だけで、それ以外のキーは拒否されます。

v0.8.1 のレジストリには、現在 98 個のツールと 96 個の `mem_do` アクションがあります。0.8.1 で `mem_why`（[`mm why`](/ja/ltm/cli/#mm-why-question)）、`mem_verify_code`（[`mm memory verify`](/ja/ltm/cli/#mm-memory-verify)）、`surface` アクションが追加されました。`surface` はクライアントのフック用で、個別のツールはありません。0.8.0 で `mem_entity_graph` が追加されました（[エンティティグラフ](#entity-graph)）。0.7.16 で `collection_list` と `collection_search` のアクション、0.7.15 で `mem_decision_record`、0.7.11 で `mem_dedup_remove` が追加されました。0.7.9 では、Context Gateway の 9 つの書き込みツールが MCP から削除されました（代わりに `mm context` で実行します。読み取り専用の `context_detect`、`context_diff`、`context_compose` は残っています）。0.7.8 で `hermes_mirror_apply` アクション、0.7.2 で `mem_update_coverage`（[カバレッジの更新](#update-coverage)）、0.7.1 で `mem_project_bind`（[プロジェクトへの関連付け](#project-binding)）が追加されました。Pinned Context には `mem_pinned_list/get/set/delete` と `mem_context_compose`、レビューを先に行うメモリ候補の作成には `mem_formation_scan` と `mem_candidate_propose/list/review/recover/evidence` があります。full モードには、Quality Lab で同じ条件の処理を再現する `mem_quality_replay` も含まれます。ID を指定する `edit` と `delete` は、管理対象のメモリのルート、登録済みのプロジェクト階層、`~/.memtomem/uploads` のいずれにも含まれない明示的なパスからインデックス化したチャンクを、`source_unmanaged` で拒否します（0.7.9）。

`mem_do(action="version")` は、サーバーのバージョン、対応機能の一覧、秘密情報を含まない `runtime_profile` を返します。プロファイルには、実際に使われている埋め込み / リランクの実行環境と、足りない任意の依存関係が示されます。

`mem_candidate_propose` は、永続メモリではなく、プライバシースキャン済みの保留中のレビュー項目を作成します。`content`、`source`、`source_ref`、`idempotency_key` が必要です。承認された候補だけが、通常の書き込み経路に進みます。同じキーと同じ内容をもう一度送ると、元の保留中の候補が返ります。同じキーで内容が異なる場合は拒否されます。


`mem_candidate_evidence` は、候補を、呼び出し元のスコープにあるインデックス化済みのメモリと比較します。ほかの保留中の候補や Pinned Context とは比較しません。矛盾の可能性を示すラベルは参考情報であり、事実の判定でも、自動的な承認や却下でもありません。

## OpenCode

公開プラグインまたは手動のローカルサーバーで memtomem を OpenCode に登録する方法と、両方を設定した場合にどちらのサーバーが動作するかは、[AI クライアントを接続](/ja/guides/connect-ai-client/#opencode)で説明しています。ツールの公開に関係するのは、次の 2 点です。

- 公開プラグインはサーバーを `core` モードで起動し、デフォルトで `memtomem_mem_do` を拒否します。そのため、`mem_do` を通すアクションを使うには、先に権限の変更が必要です。[プラグインの権限](/ja/guides/connect-ai-client/#opencode)を参照してください。
- 手動で登録したサーバーでは、`opencode.json` を開き、`mcp` 内の該当するサーバーの `environment` キーに `MEMTOMEM_TOOL_MODE` を設定します。OpenCode が使うのは `env` ではなく `environment` です。

<a id="common-actions"></a>
## よく使うアクション

| 分類 | 例 |
|---|---|
| `namespace` | `ns_list`, `ns_set`, `ns_assign`, `ns_update`, `ns_rename`, `ns_delete` |
| `tags` | `tag_list`, `tag_rename`, `tag_merge`, `tag_delete`, `auto_tag` |
| `sessions` | `session_start`, `session_end`, `session_list`, `project_bind` |
| `scratch` | `scratch_set`, `scratch_get`, `scratch_promote` |
| `context`, `pinned` | `context_detect`、`context_diff`（`context`）、`context_compose`（`pinned`）。書き込みは 0.7.9 で `mm context` に移動 |
| `maintenance` | `dedup_scan`, `dedup_merge`, `dedup_remove`, `decay_scan`, `decay_expire`, `cleanup_orphans` |
| `coverage` | `update_coverage` |
| `data`, `importers` | `export`, `import` (`data`); `import_obsidian`, `import_notion`, `ingest` (`importers`) |
| `analytics` | `quality_replay`, `activity`, `timeline`, `eval`, `reflect` |
| `decisions` | `decision_record`（0.7.15）: 1 つの決定（エージェントが示した選択肢、推奨とその理由、ユーザーの選択）を、このプロジェクトの `project_local` 階層の `shared:<project>` に記録する |
| `collections` | `collection_list`、`collection_search`（0.7.16。[下の説明](#live-search-collections)を参照） |
| `entity` | `entity_scan`、`entity_search`、`entity_graph`（0.8.0。[下の説明](#entity-graph)を参照） |

最初の列は、`mem_do(action="help", params={"category": "coverage"})` のように、`mem_do` の help に指定する分類名です。

0.7.10 以降、`export`（`mem_export`）の `output_file` にはパスではなくファイル名だけを指定し、`~/.memtomem/exports/` に書き込みます。結果には完全なパスが示されます。名前に使えるのは、ASCII の英数字、`.`、`_`、`-` です（最大 64 文字。先頭のハイフン、末尾のドット、Windows のデバイス名は不可）。たとえば `backup.json` です。`~/backup.json` のようなパスは拒否され、何もエクスポートされません。`exports` ディレクトリがシンボリックリンクまたはジャンクションの場合も同じです。`import` には引き続きパスを指定します。Web UI のエクスポートとインポートは変わりません。

<a id="entity-graph"></a>
## エンティティグラフ

`mem_entity_graph`（0.8.0）は、あるエンティティが何とつながっているか、または 2 つのエンティティがどうつながっているかを示します。同じチャンクに両方が出てくるエンティティ同士をつなぎ、つながりごとに根拠となるチャンクを示します。

```text
mem_do(action="entity_graph", params={"entity": "Redis"})
mem_do(action="entity_graph", params={"entity": "Redis", "connect_to": "Postgres"})
mem_do(action="entity_graph", params={"entity": "Redis", "neighbor_types": ["decision"], "as_of": "2026-Q3"})
```

- `entity` には正確な値を指定します。大文字と小文字は区別しません。同じ値が複数の種類（`person`、`date`、`decision`、`action_item`、`technology`、`concept`）で保存されている場合は、`entity_type` も指定します。
- `connect_to` を省略すると、つながりの強い順に隣接するエンティティを表示します。件数は `limit`（デフォルト 15、最大 100）で指定し、`neighbor_types` で種類を絞り込みます。
- `connect_to` を指定すると、2 つのエンティティを結ぶ経路のうち、見つかった最短のものを返します。長さの上限は `max_hops`（デフォルト 3、最大 4）です。
- `namespace`、`scope`、`as_of` は検索と同じ規則に従います。`valid_to` で期限切れにしたノートは、`as_of` が有効期間に含まれる場合を除いて対象外です。
- 呼び出すたびにエンティティのインデックスから計算するため、再構築は不要です。エンティティの抽出が完了していないと表示された場合は、`mem_do(action="entity_scan")` を実行してください。

<a id="live-search-collections"></a>
## ライブ検索コレクション

`collection_list` と `collection_search`（0.7.16、分類 `collections`）は、[`mm collection`](/ja/ltm/cli/#mm-collection) の検索を MCP から実行します。`mem_do` のアクションとしてだけ使え、独立したツールはないため、`full` モードや `MEMTOMEM_EXTRA_TOOLS` でも個別には公開されません。

```text
mem_do(action="collection_list")
mem_do(action="collection_search", params={"collection": "slack", "query": "release approval"})
```

- memtomem へのローカルの stdio 接続が必要です。直接接続でも、同じユーザーの共有デーモン経由でもかまいません。HTTP または SSE の接続では拒否されます。
- 先に `mm collection connect` で各プロバイダーに接続します。macOS と Linux では、MCP サーバーが動作する環境に `collections` extra もインストールしてください。
- プラグイン付属のサーバーが起動する `memtomem[onnx]` には、この extra が含まれていません。そのため、macOS と Linux では、`mm` CLI に extra がある場合でも、`collection_search` は `keyring_unavailable` を返します。その環境でプラグインを使う場合は、代わりに CLI からコレクションを検索してください（`mm collection search`。`[all]` でのインストールに含まれています）。
- 検索のたびにクエリを Notion または Slack に送り、最大 10 件の一致を JSON で返します。Notion の検索範囲のルールとエラーコードは、[`mm collection`](/ja/ltm/cli/#mm-collection) を参照してください。

<a id="duplicate-warning"></a>
## 重複の警告

`mem_add` はノートを書き込んだ後、その書き込みで作成したチャンクの保存済みベクトルを、デフォルトの検索対象となる名前空間の既存のチャンクと比較します。`archive:*` などのシステムの名前空間は対象外で、使用中のセッションの名前空間によって範囲が狭まることはありません。十分に近い既存のチャンクがあると、結果の末尾に `⚠ Similar memories found:` と最大 3 件が表示され、それぞれの保存ベクトルの類似度が、パーセントではなく `(dense 0.97)` のように示されます。どちらの場合もノートは保存されます。0.7.2 以降は、検索ではなく保存済みのベクトルを使うため、書き込んだノート自体が報告されることはなくなり、リランカーの有無にかかわらず同じように動作します。

- 内容をコピーした場合や言い換えた場合、保存済みベクトルの類似度がしきい値に達すると警告が表示されることがあります。スコアはタイトルを含むエントリ全体と埋め込みモデルに左右されます。しきい値は、モデル間の調整が終わるまで暫定的なものです。警告がなくても、ノートが重複していないとは限りません。
- その書き込みで作成したチャンクは除外します。同じファイルの以前のエントリと新しいノートを結合したチャンクも含みます。
- テンプレートを展開した後の内容が 20 文字以下の場合と、ベクトルのないストア（キーワード検索のみ）では、確認を省略します。

整理するには、`mem_do(action="dedup_scan")` で候補の組を一覧表示します。1 回の呼び出しで、最大 `max_scan` 個（デフォルト 500）のチャンクを、チャンク ID の順にスキャンします。チャンクが残っている場合は、出力の最後の行に `continue with after="<chunk-id>"` のような、続きに使う値が表示されます。`reached the end of the store` と表示されるまで、その値を渡して繰り返してください。

```text
mem_do(action="dedup_scan", params={"after": "<chunk-id>"})
```

1 つの候補群にある組が `limit`（デフォルト 50、最大 500）を超えると、省略された件数が最後の行に表示されます。`limit` を大きくして、同じ位置をもう一度スキャンしてください。1 つの候補群に含まれる組が 500 組を超える場合、1 回の呼び出しですべてを表示することはできません。0.7.14 以降は、同じ `after` と一緒に渡す次の `offset` が最後の行に表示されます。現在の候補群について最後の行が求める操作（より大きな `limit`、または次の `offset`）を、どちらも求められなくなるまで繰り返し、その後で初めて、`offset` を付けずに次の `after` に進みます。ページがつながるのは、各スキャンが同じ一覧を返す場合だけです。完全なコピーの順序は安定していますが、ベクトルの候補数の境界にある、近い組の順序は保証されません。また、段階的なスキャンは、ストア全体を 1 回でスキャンするのと同じではありません。完全なコピー（内容のハッシュが同じもの）は、同じ候補群の中でだけ組になります。別の候補群にあるコピーは、近い内容の検索でしか見つからず、キーワード検索のみのストアではこの検索は行われません。確認した組は、次のどちらかの方法で処理します。

```text
mem_do(action="dedup_merge", params={"keep_id": "<chunk-id>", "delete_ids": ["<chunk-id>"], "dry_run": false})
mem_do(action="dedup_remove", params={"remove_id": "<chunk-id>", "keep_id": "<chunk-id>"})
```

- `dedup_merge` は、インデックスの行だけを削除します。ファイルにはテキストが残るため、次のインデックス化で元に戻ります。`"dry_run": false` を指定しない場合は、統合結果のプレビューだけが表示されます。
- `dedup_remove`（0.7.11）は、`remove_id` に対応する行をファイルから削除し、ファイルを再インデックス化します。ファイルが存在するチャンクに対する `mem_delete` と同じ動作です。組の両方のファイルが存在する必要があります。ソースファイルがないチャンクを削除するには、`mem_delete(chunk_id=...)` を使います。0.7.14 以降、これはそのインデックスの行だけを削除し、同じファイルのほかのチャンクには触れません。その他の拒否条件（`project_shared` の確認、memtomem が管理していないソース、読み取り専用に設定されたソース）は変わりません。`dedup_remove` は書き込む前に、両方のチャンクを確認します。それぞれのファイルと保存済みの行が、そのファイルの最後のインデックス記録と一致し、2 つが別々のファイルにあり、どちらのファイルにも別のハードリンク名がないことが条件です。0.8.1 以降は、内容やコンテキストが異なる組と、`--entry-files` で設定したリポジトリの共有メモリも拒否します。0.7.17 以前からアップグレードした場合は、`mm index <file>` を一度実行して記録を更新してください。拒否された場合は、該当するチャンクと理由が表示され、何も削除されません。確認に必要な記録は、通常の `mm index <file>` で書き込まれます。`mm index --force`、メモリの書き込み時の再インデックス化、`indexing.enrich_chunk_context` または `indexing.auto_summarize` を有効にしたインデックス化では書き込まれません。この確認は、2 つの内容が同じ意味だと保証するものではないため、先に両方を読んでください。`remove_id` が `project_shared` のチャンクの場合は、呼び出しに `"confirm_project_shared": true` も必要です。

<a id="project-binding"></a>
## プロジェクトへの関連付け

プロジェクトのコンテキストは、サーバーの作業ディレクトリから決まります。Hermes Agent や Antigravity CLI のプラグインがプラグインのディレクトリで起動するように、ホストが別の場所で stdio サーバーを起動すると、`project_local` が解決されません。`mem_project_bind`（0.7.1）は、そのようなサーバーを、階層が登録されたプロジェクトに固定します。

```text
mem_do(action="project_bind", params={"project_root": "/absolute/path/to/project"})
```

関連付けの後は、検索、呼び出し、追加、ID を指定した読み取りと編集、Pinned Context など、プロジェクトのコンテキストを使うメモリツールが、そのプロジェクトを使います。`mem_list` は引き続きストア全体を対象とし、Context Gateway の `context_*` アクションとヘルスウォッチドッグは、引き続き作業ディレクトリを使います。

- stdio サーバーでだけ使えます。streamable HTTP では、1 つのコンテキストを複数のクライアントが共有するためです。
- `project_root` は、階層が登録されたプロジェクト内の絶対パスである必要があります（`mm mem init --scope project_local`）。0.8.1 以降は、そのプロジェクトの linked worktree 内の絶対パスも使えます。それ以外の場合、呼び出しは拒否されます。
- 関連付けは MCP セッションごとに一度だけ行われ、変更できません。独立した stdio サーバーは 1 つのセッションだけを扱うため、別のプロジェクトに関連付けるには再起動が必要です。[共有デーモン](/ja/ltm/cli/#shared-daemon)では、クライアントの接続ごとに独立したセッションと関連付けがあるため、デーモンを停止しなくても、新しい接続で別のプロジェクトに関連付けられます。サーバーの作業ディレクトリがすでに別の登録済みプロジェクトの中にある場合は拒否されます。
- 後から階層の登録を解除しても、読み取りは関連付けたプロジェクトを対象とし続け、階層への追加は拒否されます。Pinned Context は、サーバーを再起動するまで再確認されません。それまでは、`mem_status` が `bound_project_unregistered` という警告を表示します。サーバーを再起動するか、`mm mem init` で階層をもう一度登録してください。

0.7.2 以降、Antigravity CLI プラグインのプロジェクトワークフロー（`handoff`、`brief`、`harvest`）は、実行したリポジトリにサーバーを関連付けます。[プロジェクトワークフロー](/ja/ltm/project-workflows/#antigravity-cli)を参照してください。関連付けた後、Antigravity の `remember` ワークフローは、プロジェクトに関する事実をリポジトリの `project_local` 階層に保存し、階層が登録されていない場合は拒否します。Hermes Agent プラグインのワークフローはプロジェクトへの関連付けを行わず、`remember` ワークフローは常にユーザースコープに保存します。

<a id="update-coverage"></a>
## カバレッジの更新

`mem_update_coverage`（0.7.2）は、最近のコミットのレビューですでに読み終えたコミット SHA の集合を、プロジェクトごとに保持します。位置を示すカーソルではなく、集合です。このツールは `coverage` に分類されるため（0.7.16 以降。以前は `maintenance`）、デフォルトのモードでは `mem_do` を通して使います。

```text
mem_do(action="update_coverage", params={"shas": ["<40-hex sha>", "<40-hex sha>"]})
mem_do(action="update_coverage", params={"shas": ["<40-hex sha>"], "record": true, "run_id": "<uuid>"})
```

- `shas` には、40 文字の小文字の完全な SHA を、重複なしで 1～10 個指定します。サーバーが確認するのは形式だけで、`git` は実行しません。
- `record=false`（デフォルト）では、指定した SHA のうち、レビューの記録がないもの、または記録が 90 日より古いもの（0.7.15）を、指定した順に返します。
- `record=true` では、SHA をレビュー済みとして記録し、`run_id`（標準形式の小文字の UUID。必須）を実行元の情報として保存します。メッセージ全体を読んだコミットだけを、その実行の最後の `mem_add` が終わった後に記録してください。1 つのトピックに限定したレビューでは何も記録しません。記録すると、90 日より古い行も削除されます。
- プロジェクトのコンテキストが必要です。階層を登録したプロジェクトの中でサーバーを起動するか、[`mem_project_bind`](#project-binding) で関連付けてください。
- カバレッジは SQLite データベースにだけ保存されます。JSON のエクスポートには含まれず、インポートで追加も削除もされません。そのため、そのプロジェクトのカバレッジがないストアにバンドルを復元すると、それらのコミットはもう一度レビューされます。
- このツールは読み取り専用ではないと示されているため、キャッシュを行うプロキシが以前の応答を再利用することはありません。
- Core 0.8.1 と一緒にリリースされたプラグインの `harvest` ワークフロー（0.7.15 より前は `update`）は、`incremental`、`full`、`backfill` モードで、`mem_do` ではなくツール名を直接使ってこれを呼び出します。[レビュー済みの範囲](/ja/ltm/project-workflows/#review-coverage)を参照してください。

<a id="when-to-change-modes"></a>
## モードを変更する場面

次の場合は `core` のままにします。

- エージェント用に memtomem をセットアップしている。
- プロンプトやツール一覧の負担を抑えたい。
- どのモードが必要かわからない。

MCP クライアントが `mem_do` 経由よりもツールの直接の呼び出しに適している場合は、`standard` を使います。

テスト、ドキュメントの作成、すべてのツールの手動での確認には、`full` を使います。`full` は、意図的に多数のツールを公開します。

<a id="cli-mirrors"></a>
## 対応する CLI コマンド

よく使う MCP の操作のほとんどには、対応する CLI コマンドがあります。

| MCP | CLI |
|---|---|
| `mem_status` | `mm status` |
| `mem_add` | `mm add` |
| `mem_search` | `mm search` |
| `mem_index` | `mm index` |
| `mem_do(action="context_diff")` | `mm context diff` |
| `mem_do(action="schedule_list")` | `mm schedule list` |

エージェントが適切なツールを呼び出せない場合は、CLI コマンドを一度自分で実行し、同じ操作をするようエージェントに依頼してください。

<a id="mcp-resources"></a>
## MCP リソース

ツールのほかに、memtomem は読み取り専用のデータを MCP リソースとして提供します。どれも JSON を返します。

| URI | 内容 |
|---|---|
| `memtomem://sources` | 表示できるソースファイルの最初のページ（`mem_list` のデフォルトと同じ 50 件）とチャンク数 |
| `memtomem://sources{?cursor,limit,namespace}` | 以降のページ。`limit` は 1～500（デフォルト 50）。`mem_list` と同じく、システムの名前空間だけにあるファイルは `namespace` を指定した場合にだけ表示される |
| `memtomem://namespaces` | 名前空間とそのチャンク数 |
| `memtomem://tags` | 呼び出し元のプロジェクトの範囲で見えるタグとその件数 |
| `memtomem://stats` | 現在のインデックスの統計 |
| `memtomem://chunks/{chunk_id}` | UUID で指定した 1 つのチャンク。`mem_read` と同じく、別のプロジェクトの ID は見つからないものとして扱われる |

ソースのページは `{"sources": [...], "page_size": N, "next": ...}` の形です。`next` は次のページの完全な URI で、最後のページでは `null` です。

<a id="full-mode-tool-names"></a>
## full モードのツール名

full モードの現在の 98 個の名前です。core モードでデフォルトで公開される 9 個のツールとは異なります。

<!-- upstream-tool-names:start -->
- `mem_activity`
- `mem_add`
- `mem_add_redaction_stats`
- `mem_agent_register`
- `mem_agent_search`
- `mem_agent_share`
- `mem_ask`
- `mem_auto_tag`
- `mem_batch_add`
- `mem_candidate_evidence`
- `mem_candidate_list`
- `mem_candidate_propose`
- `mem_candidate_recover`
- `mem_candidate_review`
- `mem_cleanup_orphans`
- `mem_config`
- `mem_conflict_check`
- `mem_consolidate`
- `mem_consolidate_apply`
- `mem_context_compose`
- `mem_context_detect`
- `mem_context_diff`
- `mem_decay_expire`
- `mem_decay_scan`
- `mem_decision_record`
- `mem_dedup_merge`
- `mem_dedup_remove`
- `mem_dedup_scan`
- `mem_delete`
- `mem_do`
- `mem_edit`
- `mem_embedding_reset`
- `mem_entity_graph`
- `mem_entity_scan`
- `mem_entity_search`
- `mem_eval`
- `mem_expand`
- `mem_export`
- `mem_fetch`
- `mem_formation_scan`
- `mem_import`
- `mem_import_notion`
- `mem_import_obsidian`
- `mem_importance_scan`
- `mem_index`
- `mem_link`
- `mem_list`
- `mem_ns_assign`
- `mem_ns_delete`
- `mem_ns_get`
- `mem_ns_list`
- `mem_ns_rename`
- `mem_ns_set`
- `mem_ns_update`
- `mem_pinned_delete`
- `mem_pinned_get`
- `mem_pinned_list`
- `mem_pinned_set`
- `mem_policy_add`
- `mem_policy_delete`
- `mem_policy_list`
- `mem_policy_run`
- `mem_procedure_list`
- `mem_procedure_save`
- `mem_project_bind`
- `mem_quality_replay`
- `mem_read`
- `mem_recall`
- `mem_reflect`
- `mem_reflect_save`
- `mem_related`
- `mem_reset`
- `mem_schedule_delete`
- `mem_schedule_list`
- `mem_schedule_register`
- `mem_schedule_run_now`
- `mem_scratch_get`
- `mem_scratch_promote`
- `mem_scratch_set`
- `mem_search`
- `mem_search_feedback`
- `mem_search_history`
- `mem_search_suggest`
- `mem_session_end`
- `mem_session_list`
- `mem_session_start`
- `mem_stats`
- `mem_status`
- `mem_tag_delete`
- `mem_tag_list`
- `mem_tag_merge`
- `mem_tag_rename`
- `mem_timeline`
- `mem_unlink`
- `mem_update_coverage`
- `mem_verify_code`
- `mem_watchdog`
- `mem_why`
<!-- upstream-tool-names:end -->
