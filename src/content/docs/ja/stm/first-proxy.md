---
title: MCP サーバーに STM を追加
description: 付属のデモで STM の動作を確認します。次に MCP サーバーへの接続を STM 経由に切り替え、ログを確認して元の登録に戻します。
---

**所要時間**: 10～15 分

**目標**: STM 経由でツールを 1 回呼び出し、その呼び出しが永続的なメトリクスに残ることを確認し、変更を元に戻す方法を把握します。

<a id="is-stm-the-right-layer"></a>
## STM が適しているか確認する

すでに MCP サーバーがあり、応答の圧縮、キャッシュ、LTM の関連メモリの自動提示が必要な場合に STM を使います。永続メモリの保存と検索に STM は必要ありません。

関連メモリの提示は、LTM ストアの検索方式にも左右されます。デフォルト設定では、Minimal [プリセット](/ja/guides/installation/#preset-choice)のストアで通常のキーワード検索に一致しただけのメモリは提示されません。English または Korean-optimized プリセットを使ってください。[スコアによる絞り込み](/ja/stm/surfacing/#relevance-gating)を参照してください。

`Read`、`Bash`、`apply_patch` など、クライアントの組み込みツールの呼び出しは MCP プロキシを通りません。このガイドでは、実際にプロキシされた MCP のエイリアスを確認します。

<a id="1-install-and-run-the-local-demo"></a>
## 1. ローカルデモをインストールして実行する

```bash
python --version
uv tool install memtomem-stm
mms --version
mms try
```

`mms try` は、付属のツール応答 1 件を直接読み取る場合と STM を経由する場合で、エージェントに届く文字数を比較し、どちらの経路にも最終的な決定とその根拠が含まれていることを確認します。ローカルで動作し、ネットワーク、LTM、クライアントの登録は不要で、設定も変更しません。`mms --version` は動作するのに `try` サブコマンドがない場合は、`uv tool upgrade memtomem-stm` でアップグレードしてください。出力の終わり近くに表示される `mms add --import` は `mms add --from-clients` の別名で、手順 3 では `--validate` を付けて実行します。仕組みと出力例は [CLI リファレンス](/ja/stm/cli/#mms-try)を参照してください。

続いて、付属のデモを STM プロキシに登録します。

```bash
mms init --demo --client auto
mms doctor
```

付属のデモは常に同じ結果を返す読み取り専用のもので、Node.js もネットワークも不要です。`mms doctor` は終了コード 0 なら成功で、WARN があってもかまいません。LTM に関する警告は関連メモリの自動提示だけに関係し、プロキシ、圧縮、キャッシュには影響しません。

クライアントの自動検出で STM が登録されなかった場合は、次のいずれかを実行します。

```bash
mms register --client claude
mms register --client codex
mms register --client auto
```

その他の JSON 形式のクライアントでは、`memtomem-stm` をインストールした環境の Python インタープリターを指定します（または、`mms register --client json` が書き込んだエントリをコピーします。`mms register` は、Python が作業ディレクトリを `sys.path` の先頭に追加しないよう、`<python> -P -m memtomem_stm` の形式で書き込みます）。

```json
{
  "mcpServers": {
    "memtomem-stm": {
      "command": "/path/to/memtomem-stm/python",
      "args": ["-P", "-m", "memtomem_stm"]
    }
  }
}
```

登録後、クライアントを再起動します。

> **0.7.8 より前からアップグレードする場合（`GHSA-2p94-5932-5f3p`）**: 既存のホスト登録はアップグレード後も残るため、Python が `-P` 付きで起動するように更新してください（デフォルト以外のプロキシ設定を登録していた場合は `--config <path>` も渡します）。`.mcp.json` があるプロジェクトでは `mms register --client json --replace-registration`、Claude Code のユーザースコープでは `mms register --client claude --replace-registration`、Codex では `mms register --client codex --replace-registration` を実行します。手動で編集したホスト設定では、`args` の `"-m"` の前に `"-P"` を挿入します。`~/.memtomem/stm_proxy.json` に古いデモの上流サーバーが残っている場合は、`upstream_servers.demo.args` を `["-P", "-m", "memtomem_stm.demo_server"]` に設定してください（`mms init --demo --resume` は既存のエントリを変更しません）。その後、MCP ホストを終了し、macOS/Linux では `mms daemon stop --all` で古いデーモンを停止します（Windows では `--all` を付けても停止信号が送られないため、タスクマネージャーから古いデーモンのプロセスを終了します。OTLP の `endpoint` が 0.7.8 の検証に失敗する場合は、`mms daemon` が設定を読み込むため、先に修正してください）。

<a id="2-call-the-proxied-demo-tool"></a>
## 2. プロキシ経由のデモツールを呼び出す

AI クライアントに依頼します。

```text
Use the memtomem-stm MCP tool demo__demo_search with topic="privacy".
Do not use a built-in file or shell tool.
```

クライアントによっては、完全な名前が `mcp__memtomem-stm__demo__demo_search` と表示されます。`memtomem-stm` のツール一覧に、`demo__` で始まる名前があることを確認してください。

呼び出しの記録が保存されたか確認します。

```bash
mms doctor
mms stats --source mcp
```

次の条件を満たせばデモは完了です。

- `mms doctor` が終了コード 0 で終わる
- クライアントに `memtomem-stm` と `demo__demo_search` が表示される
- 呼び出しが、プライバシーに関する決まった結果を返す
- `mms stats --source mcp` に、その MCP 呼び出しが含まれる

クライアントで圧縮を確認するには、付属の長いスレッドを読むよう依頼してください。STM 0.8.4 以降で新しく実行した `mms init --demo` は、`mms try` と同じ設定を適用します。クライアントはまず目次を受け取り、続いて要求したセクションを受け取ります。

```text
Use the demo__demo_issue_thread tool: what was the final decision?
```

<a id="3-add-a-real-mcp-server"></a>
## 3. 実際の MCP サーバーを追加する

最も安全なのは、既存のクライアント登録を検出し、取り込むものを選ぶ方法です。

```bash
mms add --from-clients --validate
mms list
mms doctor
```

取り込んでも、明示的に prune しない限り、元のクライアント登録は残ります。直接の経路を削除する前に、STM 経由の動作を確認してください。

新しい stdio サーバーは直接登録します。クライアントが組み立てる最終的な名前が MCP の 64 文字の上限に収まるよう、短い接頭辞を使ってください。

```bash
mms add filesystem \
  --command npx \
  --args "-y @modelcontextprotocol/server-filesystem /ABSOLUTE/PROJECT/PATH" \
  --prefix fs \
  --validate
```

クライアントを再起動し、`fs__...` のツールを呼び出すよう依頼してから、もう一度 `mms stats --source mcp` を確認します。クライアントによっては、最終的な名前が `mcp__<server>__<prefix>__<tool>` と表示されます。

<a id="4-remove-the-duplicate-direct-path"></a>
## 4. 重複する直接の経路を削除する

元の MCP サーバーと STM のエイリアスの両方が表示される場合は、適用する前に整理の内容をプレビューします。

```bash
mms prune --all --dry-run
mms prune --all
```

prune した後、クライアントを再起動し、STM の接頭辞が付いた名前でだけツールを呼び出せることを確認します。

<a id="5-restore-the-original-registration"></a>
## 5. 元の登録を復元する

取り込んだサーバーでは、逆の操作をプレビューしてから適用します。

```bash
mms eject SERVER_NAME --dry-run
mms eject SERVER_NAME
```

`mms eject` は、記録しておいたホストのエントリを復元して検証し、その後で初めて STM のエントリを削除します。復元に失敗した場合は STM のエントリが残るため、サーバーが気付かないうちに失われることはありません。

付属のデモには、セットアップ前のホストエントリがありません。代わりに、通常のサーバー削除コマンドで STM から削除します。

```bash
mms remove demo
```

<a id="if-verification-fails"></a>
## 確認に失敗した場合

- **クライアントに STM が表示されない**: `mms register --client ...` を再実行し、クライアントを再起動します。
- **プロキシ経由のツールが表示されない**: `mms health --names` を実行します。接続状態と、組み立てた名前が 64 文字を超えるため除外されたツールが表示されます。
- **ツールが消える**: STM のサーバー名と上流の接頭辞の両方を短くします。最終的に組み立てた名前は 64 文字以内に収める必要があります。
- **メトリクスが空のまま**: クライアントが組み込みツールではなく、MCP のエイリアスを呼び出したことを確認します。
- **LTM の関連メモリの提示だけが失敗する**: `mms health` を実行します。任意の LTM 接続が使えなくても、プロキシは正常に動作することがあります。接続できているのに Minimal プリセットのストアから何も提示されない場合は、[スコアによる絞り込み](/ja/stm/surfacing/#relevance-gating)を参照してください。

<a id="next"></a>
## 次のステップ

- [STM の概要](/ja/stm/overview/)
- [関連メモリの自動提示](/ja/stm/surfacing/)
- [圧縮方式](/ja/stm/compression/)
- [STM CLI リファレンス](/ja/stm/cli/)
- [トラブルシューティング](/ja/guides/troubleshooting/)
