---
title: LTM の概要
description: memtomem は、AI エージェントが過去の記録を検索できるローカルの長期記憶サーバーです。接続には MCP を使います。
---

[LTM をブラウザで試す](/ja/ltm/)

<a id="what-is-memtomem"></a>
## memtomem とは

memtomem はローカルで動作する MCP サーバーです。**新しいセッションや別のエージェントからも、過去の記録を検索できます**。検索には普段と同じツール呼び出しを使います。

<a id="use-it-when"></a>
## 役に立つ場面

- **前のセッションで決めたことを何度も説明している** — 決定事項と理由を保存しておくと、次のセッションで検索できます。手順は[セッションをまたぐメモリ](/ja/ltm/memory-persistence/)を参照してください。
- **ノートやドキュメントをエージェントから検索したい** — `mm index ~/notes` で Markdown や構造化ファイルのフォルダを指定すると、MCP で接続したすべてのエージェントから検索できます。
- **複数のエージェントで同じ知識を共有したい** — Claude Code、Cursor、Codex CLI、その他の MCP クライアントが 1 つのメモリストアを共有します。

<a id="get-started"></a>
## はじめに

[クイックスタート](/ja/guides/quickstart/)で memtomem をインストールし、保存と検索を確認します。続いて[AI クライアントを接続](/ja/guides/connect-ai-client/)でクライアントを登録してください。接続できたら、[セッションをまたぐメモリ](/ja/ltm/memory-persistence/)に進みます。

<a id="core-concepts"></a>
## 基本概念

- **ハイブリッド検索** — BM25 のキーワード検索と密ベクトル検索の結果を RRF で統合し、識別子の完全一致と、質問に関連する箇所の両方を探します。[ハイブリッド検索](/ja/ltm/hybrid-search/)を参照してください。
- **名前空間** — エージェントごとの書き込み先スコープ（`agent-runtime:{id}`）と、エージェント間で知識を共有する `shared` スコープがあります。名前空間で検索範囲を絞れますが、アクセス権は制限できません。[マルチエージェント連携](/ja/ltm/multi-agent/)を参照してください。
- **ライフサイクルポリシー** — `auto_archive` / `auto_expire` / `auto_promote` / `auto_tag` をバックグラウンドで実行し、メモリのアーカイブ、期限切れ処理、昇格、タグ付けを自動化します。

<a id="architecture"></a>
## アーキテクチャ

```
AI Agent (Claude Code, Cursor, Antigravity CLI, …)
    ↕  MCP protocol
memtomem server
    ↕
SQLite (FTS5 + sqlite-vec)
```

memtomem はローカルファーストの MCP サーバーとして動作します。SQLite ストレージと ONNX 埋め込みは手元のコンピューター内で完結し、GPU もアカウントも不要です。任意で使うリモートの埋め込み、リランク、LLM、可観測性の各プロバイダーは、設定したエンドポイントに接続します。

<a id="relationship-to-stm"></a>
## STM との関係

| | LTM (memtomem) | STM (memtomem-stm) |
|---|---|---|
| **役割** | 永続的な保存と検索 | リアルタイムのプロキシと圧縮 |
| **必須か** | はい（中核） | 任意 |
| **動作** | エージェントが必要に応じて `mem_search` を呼び出す | STM プロキシまたは対応するフックを経由する呼び出しに、関連メモリを挿入できる |

標準の構成は LTM のみです。トークンを節約した応答と関連メモリの自動挿入が必要な場合は、前段のプロキシとして [memtomem-stm](/ja/stm/overview/) を追加してください。

<a id="package-info"></a>
## パッケージ情報

| | |
|---|---|
| **PyPI** | [`memtomem`](https://pypi.org/project/memtomem/) |
| **最新リリース** | `0.7.17` |
| **CLI** | `mm` |
| **ライセンス** | Apache 2.0 |
| **GitHub** | [memtomem/memtomem](https://github.com/memtomem/memtomem) |

<a id="next-steps"></a>
## 次のステップ

- [クイックスタート](/ja/guides/quickstart/) — 10 分でインストールし、最初のメモリを確認します
- [セッションをまたぐメモリ](/ja/ltm/memory-persistence/) — セッション A で保存し、セッション B で呼び出します
- [ハイブリッド検索](/ja/ltm/hybrid-search/) — 検索エンジンの仕組みを説明します
- [マルチエージェント連携](/ja/ltm/multi-agent/) — 名前空間の設計と共有の流れを説明します
- [Context Gateway](/ja/ltm/context-gateway/) — エージェント、スキル、コマンドを一度定義し、プロジェクトやランタイムの間で同期、移動、コピーします
- [MCP ツール](/ja/ltm/mcp-tools/) — ツールの完全なリファレンスです
- [CLI リファレンス](/ja/ltm/cli/) — `mm` コマンドのリファレンスです
- [活用例 · コーディングエージェントで過去の決定を呼び出す](/ja/use-cases/vibe-coding/)
