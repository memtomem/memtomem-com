---
title: マルチエージェント連携
description: 名前空間、セッション、明示的な共有を使い、レビュー済みのメモリをエージェント間で受け渡します。
---

同じローカルストアを使う場合でも、エージェントごとに書き込み先の名前空間を分けられます。作業途中の記録は各エージェントの名前空間に残し、共有したいメモリだけを `shared` にコピーできます。

:::caution[実験的機能]
マルチエージェント用のメモリ機能（`mem_agent_register`、`mem_agent_search`、`mem_agent_share`、および `agent_id` を指定した `mem_session_start` によるエージェントごとのセッションスコープ）は、0.7.0 以降、実験的機能です。動作や形式が、非推奨期間なしに変わることがあります。
:::

<a id="namespace-structure"></a>
## 名前空間の構造

```text
agent-runtime:{agent-id}     # per-agent routing scope
shared                       # cross-agent shared scope
```

名前空間は検索範囲と書き込み先を分ける仕組みです。**認証やアクセス制御には使えません**。同じデータベースを開くプロセスは、信頼できるものに限ってください。

<a id="default-core-mode-workflow"></a>
## デフォルトの Core モードでの手順

デフォルトの MCP では、9 個の Core ツールが公開されます。複数のエージェントを扱う操作には `mem_do` を使います。このモードでは、`mem_agent_*` ツールは直接表示されません。

<a id="step-1-inspect-the-available-actions"></a>
### 手順 1: 利用できるアクションを確認する

```text
mem_do(action="help", params={"category": "multi_agent"})
```

状態を変更せずに、リリース済みのアクション名とパラメーターが返ります。

<a id="step-2-start-an-agent-session"></a>
### 手順 2: エージェントセッションを開始する

```text
mem_do(action="session_start", params={"agent_id": "analyzer"})
```

セッションの名前空間は `agent-runtime:analyzer` になります。セッションが関連付けられている間、`mem_add` と `mem_batch_add` の書き込みはこのスコープに入ります。関連付けのないセッションでは、書き込み先は自動的に変わりません。

<a id="step-3-save-and-search-agent-memory"></a>
### 手順 3: エージェントのメモリを保存して検索する

```text
mem_add(content="The auth module uses short-lived access tokens.")
mem_do(
  action="agent_search",
  params={"query": "auth module tokens", "include_shared": true}
)
```

`include_shared=true` を指定すると、エージェントの名前空間と `shared` を検索します。通常の `mem_search` は従来どおり動作し、検索先が暗黙に変わることはありません。

<a id="step-4-share-a-reviewed-memory"></a>
### 手順 4: レビュー済みのメモリを共有する

追加または検索で返されたチャンク ID を使います。

```text
mem_do(
  action="agent_share",
  params={"chunk_id": "CHUNK_ID", "target": "shared"}
)
```

より広い名前空間にコピーする前に、memtomem は秘密情報に似た値がないか内容をもう一度スキャンします。共有がブロックされると記録が残り、チャンクは公開されません。

<a id="step-5-end-the-session"></a>
### 手順 5: セッションを終了する

```text
mem_do(action="session_end", params={"summary": "Auth analysis complete"})
```

エージェント A が自分のスコープでアイテムを検索でき、デフォルトではほかのエージェントと共有されず、`shared` に明示的に共有した後にだけエージェント B が検索できれば成功です。

<a id="tool-mode-differences"></a>
## ツールモードによる違い

| `MEMTOMEM_TOOL_MODE` | セッション操作 | エージェントの検索と共有 |
|---|---|---|
| `core`（デフォルト） | `mem_do(action="session_start")` / `mem_do(action="session_end")` | `mem_do(action="agent_search")` / `mem_do(action="agent_share")` |
| `standard` | `mem_session_start` / `mem_session_end` を直接呼び出す | `mem_do(action="agent_search")` / `mem_do(action="agent_share")` |
| `full` | セッションツールを直接呼び出す | `mem_agent_search` / `mem_agent_share` を直接呼び出す |

クライアントに表示するツールを増やす必要がなければ、`core` を使ってください。ディスパッチャーからは、full モードの 95 個のツールをすべて表示しなくても、提供中の全アクションを呼び出せます。

<a id="setting-agent_id"></a>
## `agent_id` を設定する

`agent_id` は MCP クライアントから推測されません。セッションの開始時に明示的に渡してください。以降のセッション対応の呼び出しには、この値が引き継がれます。

### Claude Code · Codex

`CLAUDE.md`、`AGENTS.md`、または関連するシステム指示に、次のようなルールを追加します。

> エージェントごとにメモリを分けるよう求められたら、まず `mem_do(action="help", params={"category":"multi_agent"})` を呼び出し、`mem_do(action="session_start", ...)` で名前付きセッションを開始する。共有するのはレビュー済みの出力だけにする。

通常の検索のたびにエージェントセッションを開始しないでください。この手順を使うのは、エージェントごとの振り分けや、エージェント間の明示的な共有が必要な場合だけです。

### LangGraph · CrewAI

```python
from memtomem.integrations.langgraph import MemtomemStore

store = MemtomemStore()
await store.start_agent_session(agent_id="analyzer")
# Subsequent store.search / store.add calls use the analyzer session scope.
```

グラフの各ノードは、それぞれの `agent_id` でセッションを開始できます。ほかのノードに必要な出力だけを公開してください。

<a id="cli-sessions"></a>
### CLI のセッション

```bash
mm session start --agent-id planner
mm session list
mm session end --summary "Planning complete"
```

`start`、`end`、`list`、`events`、`wrap` のオプションは、[`mm session`](/ja/ltm/cli/#mm-session) を参照してください。

<a id="cli-agent-management"></a>
### CLI でのエージェント管理

```bash
mm agent register analyzer --description "Code analysis agent" --color "#534AB7"
mm agent list
mm agent share CHUNK_ID --target shared
```

`mm agent share` も秘密情報のスキャンを実行します。登録、一覧、移行、共有のすべてのオプションは、[CLI リファレンス](/ja/ltm/cli/)に記載しています。

<a id="difference-from-built-in-memory-import"></a>
## 組み込みメモリの取り込みとの違い

`mm ingest claude-memory`、`mm ingest codex-memory`、`mm ingest gemini-memory` は、外部のファイルをソースごとに決まった名前空間に読み込みます。`agent_id` の割り当てやセッションの開始は行いません。[既存コンテンツのインデックス化と取り込み](/ja/ltm/index-and-import/)を参照してください。

<a id="interaction-patterns"></a>
## やり取りのパターン

<a id="human--agent"></a>
### 人 → エージェント

MCP で接続したクライアントに、確定した決定事項の検索や、長く残す結果の明示的な保存を依頼します。メモリの自動提示には、STM プロキシを経由するか、対応するホストのフックが必要です。

<a id="agent--agent"></a>
### エージェント → エージェント

エージェント A は、割り当てられた名前空間で作業し、有用な結果をレビューして、そのチャンクを `shared` に共有します。エージェント B は、自分のスコープと `shared` を検索します。途中の推論は、明示的に公開しない限り共有されません。

<a id="agent--human"></a>
### エージェント → 人

Web UI または CLI の検索で、共有された決定事項と、その出典や名前空間を確認します。モデルの要約だけを信用せず、出典で確認してください。

<a id="next"></a>
## 次のステップ

- [セッションをまたぐメモリ](/ja/ltm/memory-persistence/)
- [既存コンテンツのインデックス化と取り込み](/ja/ltm/index-and-import/)
- [Context Gateway](/ja/ltm/context-gateway/)
- [LTM MCP ツール](/ja/ltm/mcp-tools/)
