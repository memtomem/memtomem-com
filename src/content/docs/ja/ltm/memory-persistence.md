---
title: セッションをまたぐメモリ
description: あるセッションでメモリを保存し、次のセッションで呼び出します。memtomem の基本の流れを 5 分以内で体験できます。
---

AI エージェントは、以前の会話全体を引き継がずに新しいセッションを始めます。memtomem を接続すると、そのツールで明示的に書き込んだ内容が**ディスクに保存**され、同じストアと名前空間に接続した後のセッションやエージェントから検索できます。このチュートリアルでは、その流れを最初から最後まで確認します。

<a id="prerequisites"></a>
## 前提条件

[クイックスタート](/ja/guides/quickstart/)でローカルメモリをインストールして初期化し、[AI クライアントを接続](/ja/guides/connect-ai-client/)して `mem_status` を確認します。クイックスタートだけでは MCP クライアントは登録されません。具体的なコーディングの演習には、[再試行ポリシーのシナリオ](/ja/use-cases/vibe-coding/)を使ってください。

<a id="session-a-save-a-memory"></a>
## セッション A: メモリを保存する

最初のエージェントセッションで、普段の言葉で伝えます。

> **「これを覚えておいて。今四半期はチームの migration を一時停止する。理由は legal review の完了待ち。」**

エージェントは内部で `mem_add` を呼び出します。結果には Markdown のパス、名前空間、インデックス化したチャンク数、ソースファイルが表示されるため、書き込まれた内容を確認できます。`- Chunks indexed` は、ファイル全体を再インデックス化した件数です。0.7.11 以降は `- Entry chunks` も表示され、新しいエントリの行が含まれるインデックス済みチャンクの数を示します（チャンクの範囲から件数を判定できない場合は `unknown`）。

エージェントが書き込みツールを選ばない場合は、クライアントに応じて明示的に指示します。

```text
Claude Code: /memtomem:remember 今四半期はチームの migration を一時停止する。理由は legal review の完了待ち。
Codex CLI: $memtomem-remember を使って保存: 今四半期はチームの migration を一時停止する。理由は legal review の完了待ち。
その他の MCP クライアント: この内容で mem_add を呼び出し、書き込んだ出典のパスを表示してください。
```

CLI から同じ結果を確実に得る方法もあります。

```bash
mm add "今四半期はチームの migration を一時停止する。理由は legal review の完了待ち。" --tags migration,decision
```

CLI で確認するには、次を実行します。

```bash
mm search "migration"
```

保存したエントリが先頭に表示されるはずです。`mm web` を実行して、ダッシュボードで確認することもできます。

<a id="end-the-session"></a>
## セッションを終了する

エージェントを完全に終了します。Claude Code ではターミナルを終了し、Claude Desktop ではアプリを終了してください。memtomem サーバーは次のツール呼び出しで自動的に起動するため、手動で再起動する必要はありません。

<a id="session-b-recall-the-memory"></a>
## セッション B: メモリを呼び出す

新しいセッションを開始して質問します。

> **「チームの migration は今どうなっている？前のセッションで話したと思うけど。」**

エージェントは MCP ツールの説明に従って `mem_search` を呼び出し、セッション A のエントリを見つけます。「legal review の完了待ち」という理由も一緒に返ります。

会話の内容だけから答えた場合や、メモリ検索を呼び出さない場合は、明示的に依頼します。

```text
Claude Code: /memtomem:search migration legal review
Codex CLI: Use $memtomem-search to find "migration legal review" and show the source.
Other MCP clients: Call mem_search for "migration legal review" and show the source path.
```

新しいセッションが memtomem の出典から決定事項と理由の両方を返せば成功です。出典のないもっともらしい回答は、この確認では十分ではありません。

<a id="what-just-happened"></a>
## 何が起きたのか

```
Session A:  agent → mem_add("migration paused, legal review") → Markdown source
                                                               → SQLite indexes
            (BM25 FTS5 index + optional vector index updated together)

Session B:  agent → mem_search("migration status") → hybrid search
                                                   → same chunk ranked at top
```

永続的な原本は Markdown で、検索はローカルの SQLite インデックスに対して行われます。セッション間の同期手順は必要ありません。検索結果の順位付けについては、[ハイブリッド検索](/ja/ltm/hybrid-search/)を参照してください。

<a id="common-pitfalls"></a>
## よくある問題

- **エージェントが `mem_search` を呼び出さない。** ツールの自動選択に任せず、上に示した Claude、Codex、MCP 向けの明示的な指示を使ってください。
- **結果が空になる。** `mm status` を実行し、サーバーへの接続と名前空間の一覧を確認します。セッション A と B が別々の名前空間を使っている可能性があります。デフォルトは `mm init` で設定した名前空間です。
- **クライアントによって結果が違う。** 各クライアントの `mem_status` に表示されるデータベースのパスを比較します。プロジェクトローカルのメモリでは、両方のセッションが同じプロジェクトルートを開いているかどうかも確認してください。
- **`mem_add` が「Similar memories found」と表示する。** ノートは保存されています。この警告には、内容がほぼ同じ既存のメモリが一覧表示されます。確認し、本当に重複していれば統合してください。表示される条件と統合の方法は、[重複の警告](/ja/ltm/mcp-tools/#duplicate-warning)で説明しています。

<a id="next-steps"></a>
## 次のステップ

- [ハイブリッド検索](/ja/ltm/hybrid-search/) — 目的の結果が見つからないときの調整方法
- [STM の概要](/ja/stm/overview/) — 頼まなくてもメモリが挿入されるようにするには、STM プロキシを追加します。導入は元に戻せます（`mms eject` で元のホスト MCP 設定を復元）
- [マルチエージェント連携](/ja/ltm/multi-agent/) — 複数のエージェントでメモリを共有するための名前空間の設計
