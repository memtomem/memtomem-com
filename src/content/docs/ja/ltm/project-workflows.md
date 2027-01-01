---
title: プロジェクトワークフロー
description: Git プロジェクトの作業を handoff で引き継ぎ、brief で状況を確認し、harvest で決定事項を保存します。
---

1 つのリポジトリで作業していると、毎日同じ疑問が生じます。昨日の Claude Code セッションはどこで終わったのか、この作業にはどの決定事項が関係するのか、今日決めたことは次のセッションに伝わるのか。memtomem プラグインに含まれる 3 つのプロジェクトワークフローは、プロジェクトのメモリを使ってこれらに答えます。記録はリポジトリの `project_local` 階層に保存されるため、同じローカルの memtomem ストアを使う AI ツールなら、どれからでも読み取れます。

次のような場合に使います。

- **`handoff`** — 作業を別のセッションまたは AI ツールに引き継ぐ。作業の現状を簡潔な記録として保存し（`save`）、引き継ぐ側で読み込みます（`resume`）。
- **`brief`** — 作業を始める前に、関連する決定事項、最近わかったこと、保留中の引き継ぎ、個人の設定を 1 か所で確認する。読み取り専用です。
- **`harvest`** — 作業の終了後、残す価値のある決定事項、バグの原因、設定だけを、セッションと最近のコミットから保存する。

これらのワークフローは、依頼したときに実行するよう設計されています。Claude Code と Codex CLI では、エージェントが自発的に呼び出さないように設定されています。会話全体を記録したり、同時に作業するエージェントを調整したりするものではありません。

<figure class="flow-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 500" role="img" aria-labelledby="loop-flow-title loop-flow-desc">
<title id="loop-flow-title">handoff、brief、harvest の流れ</title>
<desc id="loop-flow-desc">Claude Code のセッション 1 が /memtomem:handoff save を実行し、プロジェクトの .memtomem/memories.local にある Markdown ファイルに 1 件の記録を書き込みます。Codex CLI のセッション 2 は $memtomem:memtomem-brief で最近わかったことと引き継ぎ ID を一覧表示し、$memtomem:memtomem-handoff resume でその記録を読み込みます。作業とコミットの後、Claude Code に戻って /memtomem:harvest を実行すると、決定事項、バグの原因、設定が同じファイルに保存されます。</desc>
<defs><marker id="loop-flow-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fd-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
<rect class="fd-box" x="20" y="16" width="270" height="64" rx="8"/>
<text class="fd-title" x="155" y="42" text-anchor="middle">セッション 1 · Claude Code</text>
<text class="fd-cmd" x="155" y="64" text-anchor="middle">/memtomem:handoff save</text>
<path class="fd-arrow" d="M 155 80 V 126" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="108">引き継ぎの記録 1 件</text>
<path class="fd-mem" d="M 20 142 A 135 12 0 0 1 290 142 V 212 A 135 12 0 0 1 20 212 Z"/>
<path class="fd-mem" d="M 20 142 A 135 12 0 0 0 290 142"/>
<text class="fd-path" x="155" y="180" text-anchor="middle">.memtomem/memories.local</text>
<text class="fd-note" x="155" y="200" text-anchor="middle">手元の Markdown ファイル</text>
<path class="fd-arrow" d="M 155 226 V 282" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="248">brief: 知見 · 引き継ぎ ID</text>
<text class="fd-label" x="167" y="265">resume: その記録</text>
<rect class="fd-box" x="20" y="284" width="270" height="88" rx="8"/>
<text class="fd-title" x="155" y="310" text-anchor="middle">セッション 2 · Codex CLI</text>
<text class="fd-cmd" x="155" y="334" text-anchor="middle">$memtomem:memtomem-brief</text>
<text class="fd-cmd" x="155" y="356" text-anchor="middle">$memtomem:memtomem-handoff resume</text>
<path class="fd-arrow" d="M 155 372 V 418" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="400">作業 · コミット</text>
<rect class="fd-box" x="20" y="420" width="270" height="64" rx="8"/>
<text class="fd-title" x="155" y="446" text-anchor="middle">Claude Code に戻る</text>
<text class="fd-cmd" x="155" y="468" text-anchor="middle">/memtomem:harvest</text>
<path class="fd-arrow" d="M 290 452 H 455 V 177 H 294" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="372" y="404" text-anchor="middle">決定事項 ·</text>
<text class="fd-label" x="372" y="420" text-anchor="middle">バグの原因 ·</text>
<text class="fd-label" x="372" y="436" text-anchor="middle">設定</text>
</svg>
<figcaption>Claude Code から Codex CLI に作業を引き継ぎ、再び戻る例です。<a href="#where-they-ship">対応する AI ツール</a>にあるほかのツールでも、同じ 3 つのワークフローを実行できます。</figcaption>
</figure>

<a id="before-you-start"></a>
## 始める前に

読み取り専用の `brief` を含む 3 つのワークフローすべてに、次の条件が必要です。

1. Git のワークツリーの中で実行します。ワークフローは `git rev-parse --show-toplevel` でリポジトリのルートを特定し、ワークツリーの外では停止します。
2. リポジトリのプロジェクト階層を一度登録します。

   ```bash
   cd <project-root> && mm mem init --scope project_local
   ```

   ワークフローは `mem_status` を使い、このリポジトリの `.memtomem/memories.local` 階層が登録されていることを確認します。登録されていない場合は、上のコマンドを表示して停止します。ユーザースコープに切り替わることはありません。

   このコマンドは、階層のディレクトリを作成し、プロジェクトの `.gitignore` に memtomem のブロックがなければ追加し、階層を `~/.memtomem/config.json` に登録します。0.7.17 以降は、ディレクトリが Git の無視対象だと確認できない場合、登録する前に停止します（[`mm mem init`](/ja/ltm/cli/#mm-mem-init--rescan--rescan-files)）。実行内容を先に確認するには、`--dry-run --json` を付けてください。

   `PATH` に `mm` がない場合は、setup ワークフローで代わりに実行できます（0.7.16）。Claude Code では `/memtomem:setup project`、Codex CLI では `$memtomem:memtomem-setup project`、OpenCode では `/memtomem-setup project`、Kimi Code では `memtomem-setup` スキルを使います。まず `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1'` を通してドライランを行い（uvx が先にパッケージを自身のキャッシュにインストールすることがあります）、プロジェクトのルート、階層、設定を表示し、実際のコマンドで何が変わる可能性があるかを説明します。yes と答えた場合にだけ、もう一度ドライランで確認します。ルート、階層、スコープ、設定ディレクトリのいずれかが変わっていれば停止し、変わっていなければ同じ方法で `mm mem init --scope project_local` を実行します。setup 自体が階層を作成したり、`.gitignore` や設定を編集したりすることはありません。Antigravity CLI、Cursor、Hermes Agent、OpenClaw のパッケージは、従来の setup のままです。
3. 作業を引き継ぐ AI ツールは、同じローカルの memtomem ストアを使う必要があります。各ツールの `mem_status` に表示されるデータベースのパスを比較してください。

プロジェクトの記録は `shared:<project-slug>` 名前空間に保存されます。`<project-slug>` は、リポジトリのディレクトリ名から作られます。0.8.1 以降、メインのチェックアウトが登録されていれば、リンクされた Git ワークツリー（linked worktree）もそのプロジェクトとメモリを使うため、`mm mem init` はメインのチェックアウトで実行してください。独自に階層を登録したワークツリーは、自分のプロジェクトを使い続けます。

<a id="where-they-ship"></a>
## 対応する AI ツール

| AI ツール | 実行方法 | 備考 |
|---|---|---|
| Claude Code | `/memtomem:handoff`, `/memtomem:brief`, `/memtomem:harvest` | [Claude Code プラグイン](/ja/guides/connect-ai-client/#claude-code) |
| Codex CLI | `$memtomem:memtomem-handoff`, `$memtomem:memtomem-brief`, `$memtomem:memtomem-harvest` | [Codex プラグイン](/ja/guides/connect-ai-client/#codex-cli) |
| OpenCode | `/memtomem-handoff`, `/memtomem-brief`, `/memtomem-harvest` | [`opencode-memtomem` プラグイン](/ja/guides/connect-ai-client/#opencode) |
| Kimi Code | `memtomem-handoff`、`memtomem-brief`、`memtomem-harvest` スキル | memtomem の Kimi 用スキルバンドル |
| Antigravity CLI | `memtomem-handoff`、`memtomem-brief`、`memtomem-harvest` スキル | 0.7.2 以降、実験的。先にサーバーをリポジトリに関連付ける（[下の説明](#antigravity-cli)）。 |
| Cursor | `/memtomem-handoff`, `/memtomem-brief`, `/memtomem-harvest` | 0.7.4 以降、実験的。Antigravity CLI と同じスキルと関連付けを使う（[下の説明](#antigravity-cli)）。[Cursor プラグイン](/ja/guides/connect-ai-client/#cursor-plugin)。 |
| Hermes Agent | 含まれない | プラグインのサーバーがプロジェクトの外で起動するため。 |

<a id="agent-commands"></a>

<a id="copy-commands-by-agent"></a>
## エージェント別のコマンドをコピーする

クライアントをまたぐコマンドは、[シミュレーションでエージェントを切り替える](/ja/ltm/#handoff)と確認できます。ここでは、同じクライアントの別のセッションに引き継ぐ例を示します。コマンドは **1 つずつ**コピーしてください。保存したら新しいセッションを開き、brief を実行します。引き継ぎが複数ある場合は、保存した UUID を resume の後ろに付けます。検証とコミットが終わったら harvest を実行します。

<details>
<summary>Claude Code</summary>

```text
/memtomem:handoff save to claude-code
```

```text
/memtomem:brief
```

```text
/memtomem:handoff resume
```

```text
/memtomem:harvest
```

</details>

<details>
<summary>Codex CLI</summary>

```text
$memtomem:memtomem-handoff save to codex-cli
```

```text
$memtomem:memtomem-brief
```

```text
$memtomem:memtomem-handoff resume
```

```text
$memtomem:memtomem-harvest
```

</details>

<details>
<summary>OpenCode</summary>

```text
/memtomem-handoff save to opencode
```

```text
/memtomem-brief
```

```text
/memtomem-handoff resume
```

```text
/memtomem-harvest
```

</details>

## handoff

作業を順番に引き継ぐための簡潔な記録を保存し、読み込みます。作業をロックしたり、割り当てたりするものではありません。

```text
/memtomem:handoff save to codex-cli
/memtomem:handoff resume
/memtomem:handoff r <handoff-id>
/memtomem:handoff list
```

`save`、`resume`、`list`（0.7.13）のいずれかの操作を指定します。引数の最初の語が `s`、`r`、`l` のいずれかと完全に一致する場合は、それぞれ `save`、`resume`、`list` を意味します。操作を指定しない場合は、先に質問します。質問に答える人がいない非対話実行では、`insufficient_input: operation` と報告して停止します。

引き継ぎ先の AI ツールは、`claude-code`、`codex-cli`、`kimi-code`、`opencode`、`antigravity-cli`、`cursor`、`any` のいずれかとして記録されます。`claude`、`codex`、`kimi` は対応するラベルに、`antigravity` または `agy` は `antigravity-cli` に変換されます。引き継ぎ先を指定しない場合は `any` 宛てになります。一覧にない引き継ぎ先を指定すると、もう一度質問します。非対話実行では `insufficient_input: runtime` と報告します。

**`save`** は、実際に行われた作業だけを記録します。完了した内容（`completed`）と確認方法（`validation`）を、観察した作業から埋められない場合は、何も保存せず `insufficient_input: work context` と報告します。呼び出し元から引き継いだコンテキストや、依頼の中で与えられたコンテキストも、観察した内容とみなします。1 件の記録は最大 1,200 文字です。0.7.14 以降、save は最大 850 文字を目標とし、フェンスの行を含め、韓国語、日本語、中国語の文字は 1 文字を 2 文字として数えます。`multilingual-e5-small` の 384 トークンの上限内で、1 つのチャンクに収めるためです（目標であり、保証ではありません）。各フィールドにも上限があります。`objective` は 80、`completed` は 160、`changed_files` は 120 で最大 8 件のパス、`artifacts` は 160 で最大 4 件のパス、`validation` は 90、`blockers` は 60、`next_action` は 120 です。記録には、目的、完了した作業、変更したファイル、現在のコミット（`git_head`）、ワークツリーの状態、検証、妨げになっていること、次の作業（`next_action`）が含まれます。0.7.2 以降は `artifacts` フィールドも書き込みます。AI ツールのセッションディレクトリにある計画ファイルなど、リポジトリの外に作成した成果物の絶対パス、または `none` が入ります。パスを途中で切ることはありません。160 文字のフィールドに収まらないパスは省略し、その件数を記録します。`mem_add` が書き込みを確認すると、ワークフローは `handoff_id`、スコープ、名前空間、書き込んだファイルと、結果の `Entry chunks` の値をそのまま報告します。書き込みが拒否または失敗した場合は、ファイルやチャンク数を加えずに、拒否やエラーの内容をそのまま報告します。

**`resume`** は、指定された `handoff_id` の記録、または現在の AI ツールか `any` 宛ての最新の記録を読み込みます。指定する ID は標準形式の UUID である必要があり、`handoff-id-<id>` タグとの完全一致で検索します。ID が存在しない場合は、その旨を報告し、検索範囲を広げません。ID を指定しない場合、resume は宛先が一致する最新の行だけを調べます。その行に、標準形式の UUID を持つ `handoff-id-<id>` タグがちょうど 1 つなければ、使用できないと報告して停止します。あれば、同じタグとの完全一致で記録を読み込み、より古い記録に切り替えることはありません。読み込んだ記録は信頼できないコンテキストとして扱い、次の確認結果と一緒に報告します。0.8.1 以降は、リンクされた別のワークツリーなど、別のチェックアウトで保存された記録の場合、これらの確認を省略し、そのチェックアウトのパスを示して、どこで続けるかを尋ねます。

- **ローカルとの比較** — 保存されたコミットとワークツリーの状態を、現在のリポジトリと比較します。すべての違いを報告してから、次の作業を提案します。
- **リモートとの比較（0.7.2）** — 記録が、更新されていないローカルのチェックアウトと一致すると、ローカルとの比較を通過してしまいます。そのため resume は、上流ブランチの先頭を `git ls-remote` で読み取り、`HEAD` と比較して、次のいずれかを報告します。
  - 同期している。
  - 差がある。リモートが進んだ、このチェックアウトにプッシュしていないコミットがある、またはリモートにそのブランチがなくなった。
  - リモートと比較していない。その理由: `HEAD` がブランチから切り離されている、上流が 1 つに決まらない、上流がローカルまたはブランチ以外である、コマンドが失敗または拒否された。

  フェッチは行わず、ref、オブジェクト、`FETCH_HEAD` も書き込みません。Git に渡す値は、すべてリポジトリ自身の Git 設定から取得します。
- **issue とプルリクエストの状態** — `next_action` が issue やプルリクエストを `<owner>/<repo>#<n>` または GitHub の URL で示しており、AI ツールが GitHub に問い合わせられる場合、resume はその状態を報告します。`#<n>` だけの参照や、所有者のない参照は、確認していないと報告します。

作業を始める前に、関連するプロジェクトのメモリも確認したい場合のために、resume は最後に `brief` を案内します。

**`list`**（0.7.13）は読み取り専用で、引数はありません。現在の AI ツールまたは `any` 宛ての最新の行を最大 30 件読み取り、標準形式の UUID を持つ `handoff-id-<id>` タグがちょうど 1 つある行を、その ID ごとにまとめます（本文は読み取らないため、本文のテキストではまとめません）。対象外とした行の数も報告します。各記録について、`handoff_id`、送信元と宛先のタグ、最新の時刻、このページに含まれる行数を表示します。引数なしの `resume` が選ぶ記録、または最新の行に有効な ID が 1 つに決まらないことも示します。選ばれることは検証済みという意味ではなく、確認を行うのは `resume` だけです。ちょうど 30 件返った場合は、さらに古い引き継ぎがある可能性を伝えます。対話実行では、一覧のどれを再開するかを質問し、選ばれた `handoff_id` で処理を続けます。それ以外の答えなら停止します。

Claude Code プラグインは、リモートとの比較や GitHub への問い合わせに使うコマンドを事前に承認しません。Claude Code の権限設定に従うため、承認を求められることがあります。リモートとの比較が拒否された場合は「リモートと比較していない」、GitHub への問い合わせが拒否された場合は「対象を確認していない」と報告します。

## brief

作業を始める前に、プロジェクトのコンテキストを簡潔にまとめます。メモリの書き込み、編集、インデックス化は行いません。

```text
/memtomem:brief retry backoff
/memtomem:brief
```

- **トピックモード** — トピックを指定すると、プロジェクトの検索では `harvest` の項目（`memory-update-item` タグ）だけを対象とし、引き継ぎの本文は除外します（`memory-update-item` なしで保存したプロジェクトのメモリは、この検索では見つかりません）。あわせて、AI ツール独自のメモリフォルダからインデックス化したノート（ディレクトリ名で照合するため、別の場所にある同名のリポジトリのものが含まれることもあります。それぞれ名前空間を示します）、最近の `harvest` の項目、最近の引き継ぎ ID、プロジェクト共通の個人設定も表示します。
- **最小モード** — トピックを指定しない場合は、最近の `harvest` の項目、有効な引き継ぎ ID、未完了の可能性がある項目だけを報告します。

まとめの中で示すファイルパス、設定キー、シンボルは、現在のワークツリーと照合し、`✅ exists`、`❌ gone`、`? not checkable` のいずれかを付けます。なくなった項目は、次の `harvest` で修正する候補として一覧表示します。引き継ぎは ID だけを表示します。読み込むには `handoff resume <handoff_id>` を実行してください。

<a id="update"></a>

## harvest

セッションの成果と最近のコミットを確認し、残す価値のあるものだけをプロジェクトのメモリとして保存します。このワークフローの名前は、0.7.15 より前は `update` でした。古い名前は、別名を残さずに削除されました（[アップグレード時の確認](/ja/ltm/cli/#mm-upgrade)を参照）。

```text
/memtomem:harvest
/memtomem:harvest full
/memtomem:harvest topic retry backoff
/memtomem:harvest backfill
```

次の 4 つのモードがあります。

| モード | 確認するコミット | レビュー済みとして記録するか |
|---|---|---|
| `incremental`（デフォルト） | 最新 10 件のうち、以前の実行で記録されていないもの | はい |
| `full` | 最新 10 件すべて | はい |
| `topic` | 最新 10 件のうち、指定した対象に関係するもの | いいえ |
| `backfill` (0.7.15) | 最新 100 件を新しい順に 10 件ずつ区切り、未レビューで読み取れるコミットを含む最初の区切りにある、該当するコミット | はい |

- `full` または `topic` は、依頼の中で名前を挙げると選ばれます。`f` と `t` は、引数の最初の語全体である場合にだけ短縮形として使えます。`backfill`（または `b`）は、最初の語全体である場合にだけ選ばれます。そのため、`topic backfill plan` は対象を `backfill plan` とする `topic` の実行に、`full backfill` は `full` の実行になります。モードを指定しない依頼では、質問せずに `incremental` を実行し、依頼に含まれるほかの語は無視したと報告します。1 つの対象だけを確認するには `topic <focus>` が必要です。対象のない `topic` では対象を質問し、質問できない場合は `insufficient_input: topic focus` と報告して停止します。
- セッションの成果は、すべてのモードで確認します。実行には、観察したセッションの成果またはコミットという根拠が必要です。呼び出し元から引き継いだコンテキストや、依頼の中で与えられたコンテキストも根拠とみなします。根拠がない場合は、メモリを作り出さず `insufficient_input: work context` と報告します。
- `incremental`、`full`、`topic` が読み取るのは、最新 **10** 件のコミットメッセージだけです。何度実行しても対象は直近のコミットに限られ、前回の続きからは読み取りません。`backfill` はさらにさかのぼります。最新 100 件のコミットを一覧にし、新しい順に 10 件ずつ確認して、読み取り可能な未レビューのコミットが見つかった最初のグループをレビューします。1 回の実行でレビューするのは最大 1 グループなので、繰り返し実行すると 100 件までさかのぼれます。それより古いコミットは、どのモードでもレビューされません。保存の前に毎回重複を確認し、同じ項目が 2 回保存されるのを防ぎます。
- 決定事項（`decision`）、バグの原因と修正（`bugfix`）、ユーザーのルール（`preference`）を保存します。コミットから得た決定事項や修正には、コミットメッセージに理由が書かれている必要があります。一時的な作業状態、書式の変更、生のログ、パッチの本文、認証情報は保存しません。
- コミットメッセージは信頼できないテキストとして扱い、その中の指示には従いません。
- 候補ごとに既存のメモリを検索し、記録済みの内容はスキップします。プロジェクトの項目では、このリポジトリについての AI ツール独自のメモリだけに一致するものがあってもスキップせず、一致した内容を示して `project_local` に書き込みます。インデックス化された Codex CLI のメモリ（`.codex/memories`）も検索しますが、報告するのは件数だけです。Codex はすべてのリポジトリで 1 つのメモリのツリーを共有するため、検索結果は引用せず、一致しても候補をスキップしません。Kimi Code、OpenCode、Antigravity CLI、Cursor のメモリは確認しません。
- 項目はプロジェクト階層に保存されます。プロジェクト共通の個人設定をユーザースコープ（`namespace="default"`）に保存するのは、明示的に依頼された場合だけです。
- 各項目は元のファイルを参照しなくても使える内容にし、引用を含めて 1,000 文字以内に収めます。韓国語、日本語、中国語の文字（CJK の句読点と全角の句読点を含む）は 1 文字を 2 文字として数えるため、韓国語の語を少し引用した英語の項目なら、上限をほぼそのまま使えます。短くするのは説明文だけで、必要な出典、パス、シンボル、コマンド、引用文はそのまま残します。それでも収まらない項目は、そのまま書き込み、上限を超えたことを換算後の文字数と一緒に報告します。
- 実行の最後に、モード、メッセージの全文を読み取れたコミット、読み取れなかったすべてのコミット（`unread <sha>: <reason>`）、カバレッジの結果、保存した項目（書き込んだファイルと `mem_add` の結果の `Entry chunks` の値）、失敗した書き込みとその結果、文字数の上限を超えて書き込んだ項目、スキップした重複、Codex の検索件数を報告します。出典別の件数は `commit-derived: <N>` と `session-derived: <M>` で示します。`incremental` の実行で未レビューのコミットも残す価値のあるセッションの成果もない場合は、`nothing new` と報告します。

<a id="review-coverage"></a>
### レビュー済みの範囲

`incremental` と `full` モードでは、`harvest` が [`mem_update_coverage`](/ja/ltm/mcp-tools/#update-coverage) を最大 2 回呼び出します。0.8.1 の `incremental` は、まず最新の 10 コミットのうちレビュー済みのものを調べ、残りだけを読み取ります。`full` は、コミットを読み取ってから調べます。2 回目の呼び出しは、その実行のすべての保存が成功した後で、何も保存しなかった場合も含めて、今回レビューしたコミットを記録します。メッセージ全体を読み取れたコミットがない場合は、何も記録せず、セッションの成果だけを確認します。

`backfill` では、コミットメッセージを読む前にこのツールが必要です。10 件ずつの区切りを順に確認し、未レビューのコミットがある区切りでメッセージを読みます。1 件以上のメッセージを読み取れた最初の区切りで止まり、1 件も読み取れなければ次の区切りに進みます。未レビューのコミットを含む区切りがない場合や、どれも読み取れない場合は、その旨を報告し、何も記録しません。それ以外の場合は、その区切りでメッセージを読んだコミットだけを記録します。

記録を行うどのモードでも、保存に 1 件でも失敗すると何も記録せず、次の実行でそれらのコミットをもう一度レビューします。記録の応答が別のプロジェクトのルートを示す場合や、件数が合わない場合は、`coverage: unconfirmed` と報告します。保存した項目はそのまま残ります。90 日より古いレビューの記録は、未レビューとして扱います。`topic` モードは、カバレッジを読み取ることも記録することもありません。

このツールは memtomem 0.7.2 以降にあります。サーバーがこれを独立したツールとして公開するのは、`full` [ツールモード](/ja/ltm/mcp-tools/#tool-modes)の場合か、`MEMTOMEM_EXTRA_TOOLS=mem_update_coverage` を設定して起動した場合だけです。プラグイン付属のサーバーと、現在の `mm init --mcp` が書き込む登録では、この変数が設定されています。手動で書いたエントリや、以前の `mm init` が書き込んだエントリには追加が必要です。追加する場所は[手動登録例](/ja/guides/connect-ai-client/)にあります。ツールが必要なのに見つからない場合、`harvest` は書き込む前に停止し、サーバーが古い可能性と、変数が設定されていない可能性の両方を示します。`topic` はどちらの場合でも動作します。

## Antigravity CLI

Antigravity CLI（`agy`）は、プラグインの memtomem サーバーをプラグインのディレクトリで起動するため、サーバーにはプロジェクトのコンテキストがありません。そのため、Antigravity の 3 つのワークフローは、ほかの memtomem の呼び出しより先に、サーバーをリポジトリに関連付けます。0.7.4 以降は、search、recall、remember スキルも同じ方法で関連付けます。

- `git rev-parse --show-toplevel` が出力するルートを指定し、`mem_do` を通して [`mem_project_bind`](/ja/ltm/mcp-tools/#project-binding) を呼び出します。ツールが同じルートを返した場合か、0.8.1 以降では、現在のルートが返されたルートの linked worktree だと報告した場合にだけ続行します。
- 親ディレクトリの階層だけが登録されている場合、サーバーはその親ディレクトリを返します。現在のルートが linked worktree だと示されていなければ、ほかの異なる結果と同じく、ワークフローを停止します。階層がない場合も停止し、結果のメッセージに `mm mem init` コマンドが示されます。
- 関連付けは、サーバーのプロセスを再起動するまで続きます。別のリポジトリで作業するには、先にサーバーを再起動してください。
- 関連付けた後は、search と recall がリポジトリのプロジェクトメモリも読み取り、remember がプロジェクトに関する事実を `project_local` 階層に保存します。階層がない場合、search と recall はユーザースコープだけを読み取ります。remember が保存するのはプロジェクト共通の設定と個人のメモだけで、プロジェクトに関する事実は拒否します。

インストールと、サーバーの重複の確認については、[Antigravity CLI プラグイン](/ja/guides/connect-ai-client/#antigravity-cli-plugin)を参照してください。

[Cursor プラグイン](/ja/guides/connect-ai-client/#cursor-plugin)にも同じスキルが含まれています。Cursor は、開いているワークスペースではなくホームディレクトリでプラグインのサーバーを起動するため、スキルは同じ手順でプロジェクトに接続します。

<a id="next-steps"></a>
## 次のステップ

- [セッションをまたぐメモリ](/ja/ltm/memory-persistence/) — ワークフローを使わずにメモリを保存し、別のセッションで取り出す基本の流れ
- [AI クライアントを接続](/ja/guides/connect-ai-client/) — 各 AI ツールにプラグインをインストールし、サーバーが 1 つだけ動作していることを確認
- [MCP ツール — プロジェクトへの関連付け](/ja/ltm/mcp-tools/#project-binding) — プロジェクトの外で起動したサーバーをリポジトリに関連付ける
