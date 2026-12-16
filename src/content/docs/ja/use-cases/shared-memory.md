---
title: Claude Code で決めたことを Codex で続ける
description: 複数の AI クライアントを使う人向けに、一方のクライアントが保存した決定事項を、同じ memtomem ストアを使う別のクライアントの新しいセッションから検索する手順を、合成データで紹介します。
---

**対象**: Claude Code と Codex など、複数の AI クライアントを使う人。**形式**: 各クライアント用のプロンプト。ノートブックやサンプルプロジェクトはありません。

<a id="the-problem"></a>
## 課題

午前中、Claude Code と相談して注文キューの停止方法を決めました。午後は同じ作業を Codex で続けますが、Codex はその会話を知りません。決定事項と理由をもう一度説明するか、貼り付けることになります。

両方のクライアントを同じ memtomem ストアに接続すると、一方が保存した決定事項を、もう一方の新しいセッションから検索できます。クライアント同士がつながるわけではなく、どちらも同じストアを読み書きします。

これは**合成データによるデモ**です。顧客の体験談でも、生産性を測定した結果でもありません。

<a id="the-working-example"></a>
## 実際に試す例

1. [クイックスタート](/ja/guides/quickstart/)を完了します。
2. [AI クライアントを接続](/ja/guides/connect-ai-client/)の [Claude Code](/ja/guides/connect-ai-client/#claude-code) と [Codex CLI](/ja/guides/connect-ai-client/#codex-cli) のセクションに従って、両方のクライアントを接続します。
3. 各クライアントで `mem_status` を呼び出し、表示されるデータベースのパスがターミナルの `mm status` と一致することを確認します。パスの `~` はそのプロセスのホームディレクトリを表すため、ホームディレクトリを展開したパスで比べてください。異なる場合は、先に下の[決定事項が見つからない場合](#when-the-decision-does-not-show-up)を確認します。
4. Claude Code から決定事項を保存します。

   > memtomem の MCP ツール mem_add を使い、次のノートを「Queue drain decision」というタイトルで保存してください。「注文キュー（order queue）の停止手順: ワーカーを止める前に order queue を 120 秒間ドレインする。スイッチは QUEUE_DRAIN_WREN31。理由: 9 月の障害で、バッチの途中でワーカーを止めたため、一部だけ請求済みの注文が残った。」

5. 新しい Codex スレッドを開き、スイッチの名前を出さずに質問します。

   > memtomem の MCP ツール mem_search を output_format="structured" で使い、注文キュー（order queue）の停止方法をどう決めたか調べてください。決定事項、理由、スイッチの名前と、返された chunk_id と source_file をそのまま示してください。

6. 回答に `QUEUE_DRAIN_WREN31`、理由、ソースファイルが含まれていることを確認します。ターミナルで `mm search "order queue shutdown" --format json` を実行し、`chunk_id` が Codex の表示と一致すること、`source` が Codex の `source_file` と同じファイルであることを確認してください。macOS の `/tmp` と `/private/tmp` のように、同じファイルが異なるパスで表示されることもあります。
7. 逆方向も試します。Codex から別の決定事項を保存し、新しい Claude Code セッションで検索します。

<a id="when-the-decision-does-not-show-up"></a>
## 決定事項が見つからない場合

- **データベースのパスが異なる**: クライアントごとに、異なる環境（`HOME`、`MEMTOMEM_*` の環境変数、設定ファイル）でサーバーを起動している可能性があります。まず[接続する前に](/ja/guides/connect-ai-client/#before-you-connect)を確認してください。
- **エージェントセッションの記録**: 名前付きの `agent_id` で開始したセッションでは、名前空間を明示しない `mem_add` の呼び出しは、デフォルトで `agent-runtime:<id>` の名前空間に書き込まれます（予約済みの `agent_id="default"` はエージェントを関連付けません）。デフォルトの `mem_search` は、この名前空間を検索しません。ほかのエージェントと共有するには、グローバルな共有名前空間 `shared` にコピーします。全体の流れは[マルチエージェント連携](/ja/ltm/multi-agent/)を参照してください。
- **Codex の非対話実行**: `codex exec` などの非対話実行では確認を求められないため、承認が必要な MCP 呼び出しは実行されません。ツールごとの設定は [Codex CLI](/ja/guides/connect-ai-client/#codex-cli) を参照してください。

<a id="what-counts-as-success"></a>
## 成功の条件

- 一方のクライアントが保存した決定事項を、もう一方のクライアントの新しいセッションで `mem_search` が見つける。
- 見つかった結果の `chunk_id` とソースファイルが、ターミナルの検索結果と一致する。
- どちらの方向でも同じ結果になる。

<a id="where-this-was-verified"></a>
## 検証した環境

上の流れは、Claude Code 2.1.331、Codex CLI 0.172.0、memtomem 0.7.13（`mm init --preset minimal`）を使い、両方向で動作を確認しました。どちらのクライアントも非対話（`claude -p`、`codex exec`）で実行し、プラグインではなく手動の MCP エントリで接続しました。接続先は、実際のストアではなく一時ストアを指す memtomem エントリだけです（`--strict-mcp-config`、`--ignore-user-config`）。書き込みはすべてユーザースコープで行いました。

- Claude Code の `mem_add` が保存した決定事項を、CLI ではチャンク `bb684dc1-…` として読み取りました。新しい Codex セッションの `mem_search` も、同じチャンク ID とソースファイルを返しました。
- Codex の `mem_add` が保存した決定事項をチャンク `40beac60-…` として読み取りました。新しい Claude Code セッションも、同じチャンク ID とソースファイルを返しました。
- ツールごとの `approval_mode` を設定しない場合、`mem_search` の呼び出しには承認が必要なため、`codex exec` では実行されませんでした（`status: failed`）。

このデモは、同時書き込み、コンピューター間の同期、プロジェクト階層のストレージ（`project_shared`、`project_local`）の共有、会話の自動取得を示すものではありません。Hermes Agent も同じストアを使えます。ターンごとの呼び出しについては、[Hermes Agent のメモリ自動呼び出し](/ja/use-cases/hermes-agent/)を参照してください。手順に失敗した場合は、[トラブルシューティング](/ja/guides/troubleshooting/)を参照してください。

**次のステップ**: [セッションをまたぐメモリ](/ja/ltm/memory-persistence/)または[マルチエージェント連携](/ja/ltm/multi-agent/)
