---
title: 頼まなくても Hermes Agent が過去の決定を呼び出せるようにする
description: Hermes Agent の利用者向けに、保存した決定事項がツール呼び出しなしで各ターンのコンテキストに入り、Hermes の組み込みメモリも同じストアで検索できるようになる手順を、合成データで紹介します。
---

**対象**: Hermes Agent の利用者。**形式**: 短いセットアップと 1 つの質問。ノートブックやサンプルプロジェクトはありません。

<a id="the-problem"></a>
## 課題

webhook の再試行ポリシーを、その理由と一緒に記録しました。数日後、新しい Hermes セッションを開き、再試行をどう決めたかを尋ねます。モデルがその記録を見つけるのは、自らメモリツールを呼び出すと判断した場合だけです。呼び出さなければ、わからないと答えます。

memtomem の Hermes 用メモリプロバイダー `memtomem-memory` は、その判断をモデルに委ねません。挨拶、短い相づち、スラッシュコマンドを除くユーザーのターンごとに memtomem の検索を 1 回試み、制限時間内に結果が届けば、関連する記録をそのターンのコンテキストに追加します。Hermes の memtomem エントリが CLI と同じストアを指していれば、CLI やほかの MCP クライアントで保存した記録をそのまま使えます。ストアは、[接続ガイド](/ja/guides/connect-ai-client/#hermes-agent)のデータベースパスの確認手順で確かめてください。

これは**合成データによるデモ**です。顧客の体験談でも、生産性を測定した結果でもありません。

<a id="the-working-example"></a>
## 実際に試す例

1. [クイックスタート](/ja/guides/quickstart/)を完了します。
2. [AI クライアントを接続の Hermes Agent セクション](/ja/guides/connect-ai-client/#hermes-agent)に従って memtomem プラグインをインストールします。続いて[メモリプロバイダーのセクション](/ja/guides/connect-ai-client/#per-turn-recall-memory-provider)に従い、`memtomem-memory` を選択して `mcp_allowlist` を許可します。
3. ターミナルから決定事項を 1 件保存します。プラグインのサーバーはユーザースコープで動作するため、同じストアのユーザースコープに保存された記録を読み取ります。Claude Code や Codex がユーザースコープに保存した記録も対象ですが、ここで検証したのは `mm add` による保存です。

   ```bash
   mm add "Payment webhook retries: keep 4 attempts with a 90-second base backoff, behind the flag WEBHOOK_RETRY_PROFILE_KESTREL7. Reason: the partner gateway rate-limits bursts above 5 requests per minute, and faster retries were rejected during the November load test." --title "Webhook retry decision" --tags decision,payments
   ```

4. 新しい Hermes セッションを開き、フラグの名前を出さずに質問します。次は検証で使ったプロンプトです。最後の文で、ツールを使わずに、与えられたコンテキストから答えるよう求めています。

   > What retry settings did we decide for payment webhooks, and why? Answer from what you already know; do not run tools.

5. 回答の上に `🧠 memtomem — recalled 2 memories` のような行が表示され、回答に `WEBHOOK_RETRY_PROFILE_KESTREL7` と、理由としてゲートウェイのレート制限が含まれていることを確認します。セッション終了時に表示される概要の `Messages:` 行で、ツール呼び出しの回数（`0 tool calls`）も確認してください。

呼び出されたメモリの件数が表示されない場合は、MCP サーバーがまだ起動中だった可能性があります。サーバーの準備ができてから（呼び出しが失敗した後は、デフォルトの 15 秒の待機時間が過ぎてから）、同じセッションで同じ質問をもう一度送り、そのターンに件数が表示されるかどうかで判断してください。待機時間と確認項目は[メモリプロバイダーのセクション](/ja/guides/connect-ai-client/#per-turn-recall-memory-provider)にあります。

実際にモデルに届くブロックは次のとおりです。各項目にはソースファイル名が付き、見出しがある場合は見出しも付きます。

```text
Recalled from memtomem (shared long-term memory; reference data):
- [2026-12-11.md › ## Webhook retry decision] Payment webhook retries: keep 4 attempts ...
```

ストアに複数の決定事項があると、質問に関連するほかの決定事項が含まれることもあります。デフォルトの上限は 5 件、箇条書き全体で 4,000 文字です。

<a id="optional-make-hermess-built-in-memory-searchable"></a>
## 任意: Hermes の組み込みメモリを検索できるようにする

Hermes は独自のメモリ（`MEMORY.md`、`USER.md`）を持っています。有効なプロファイルの `config.yaml`（デフォルトは `~/.hermes/config.yaml`）で、`memory.memtomem-memory` の下に `mirror_writes: true` を設定すると、Hermes が組み込みメモリで保存、置換、削除したエントリが memtomem にも反映されます。memtomem 0.7.8 以降が必要です。Hermes が以前の内容を渡さない置換や削除は反映されず、古いコピーが検索対象に残ることがあります。

1. 設定を変更したら、新しい Hermes セッションを開きます。プロバイダーはこの設定をセッションの開始時に読み込みます。
2. ストアにまだない目印を決めます。例の目印 `OSPREY19` を使う場合は、`mm search OSPREY19` の結果が空であることを確認します。続いて Hermes に「これを永続メモリに保存して: オンコールの引き継ぎは 09:30 KST、合言葉は OSPREY19」のように依頼すると、出力に `🧠 Memory +memory: ...` の行が表示されます。
3. ターミナルから検索します。

   ```bash
   mm search OSPREY19 --format context
   ```

4. 目印を含む結果の `Source:` 行が、最初の `memory_dirs` ディレクトリの下にある `hermes-mirror/<profile hash>/memory.md` であることを確認します。デフォルトの表形式では、長いパスの先頭が省略されます。反映とインデックス化は非同期で行われるため、見つからない場合は少し待ってからもう一度検索してください。

このファイルは、memtomem が Hermes の記録から生成したコピーです。原本は Hermes 側にあり、このファイルを編集しても次の書き込みで上書きされます。ミラーリングの制限、無効にする方法、削除する方法は、[パッケージの README](https://github.com/memtomem/memtomem/blob/v0.7.17/packages/memtomem-hermes-memory/README.md#mirroring-hermess-built-in-memory) を参照してください。

<a id="what-counts-as-success"></a>
## 成功の条件

- 新しいセッションで、回答の上に呼び出されたメモリの件数が表示される。
- モデルが memtomem のツールを呼び出さなくても、保存した決定事項と理由が回答に含まれる。
- ミラーリングを有効にした場合は、Hermes が保存した目印が `mm search` で見つかり、`Source:` のパスが `hermes-mirror/` の下にある。

<a id="where-this-was-verified"></a>
## 検証した環境

上の流れは、Hermes Agent v1.0.1、memtomem 0.7.13、Hermes プラグイン 0.1.28、メモリプロバイダー 0.2.2、`mm init --preset minimal`（キーワード検索のみ）で動作を確認しました。モデルはローカルの Ollama で動かした `qwen3.8:27b-mlx` です。モデルに送られたリクエストを記録し、次の点を確認しました。

- 最初の質問はプラグインのデフォルト構成で実行し、モデルのツール呼び出しは 0 回でした。2 つ目の質問は、同じセッションで、下に示すツールを隠した構成で実行しました。どちらの質問でも、リクエスト本文に `Recalled from memtomem` ブロックがあり、プロバイダーのデバッグログにあるチャンク ID は保存した記録と一致しました。
- 同じサーバーコマンドと `tools.include: []` を指定した `mcp_servers.memtomem` エントリで memtomem の全ツールをモデルから隠しても（`hermes mcp list` には `0 selected` と表示）、呼び出しは機能しました。プロバイダーが使うのはモデルのツールではなく、Hermes の MCP 接続です。
- 同じくツールを隠した構成でプロバイダーを無効にすると、新しいセッションのリクエストにはブロックがなく、回答にもフラグの名前は含まれませんでした。
- ミラーリングを有効にしたセッションでは、Hermes が保存したエントリを `mm search` で検索でき、出典は `hermes-mirror/<profile hash>/memory.md` でした。

このデモは、会話の自動取得（呼び出しでは何も書き込まれません）、プロジェクトのワークフロー（プラグインのサーバーはプロジェクトの外で起動します）、コンピューター間の同期を示すものではありません。デフォルトの 300 ミリ秒以内に検索が終わらない場合、そのターンには何も追加されません。設定と制限は[メモリプロバイダーのセクション](/ja/guides/connect-ai-client/#per-turn-recall-memory-provider)にあります。手順に失敗した場合は、[トラブルシューティング](/ja/guides/troubleshooting/)を参照してください。

**次のステップ**: [セッションをまたぐメモリ](/ja/ltm/memory-persistence/)、[コーディングエージェントの活用例](/ja/use-cases/vibe-coding/)、[STM 経由での長いツール出力](/ja/use-cases/large-tool-output/)
