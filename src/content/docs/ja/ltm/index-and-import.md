---
title: 既存コンテンツのインデックス化と取り込み
description: ノートや Claude、Codex、Gemini/Antigravity の組み込みメモリを検索対象に加えます。取り込み結果の確認方法と元に戻す手順も紹介します。
---

**所要時間**: 10 分

**目標**: 小さなソースを 1 つ取り込み、既知の語句を検索して、返された出典のパスを確認します。

先に[クイックスタート](/ja/guides/quickstart/)を完了してください。

<a id="choose-the-right-operation"></a>
## 適切な操作を選ぶ

| ソース | 使うコマンド | 動作 |
|---|---|---|
| ノート、ドキュメント、コード、Obsidian の保管庫、Notion からエクスポートしたファイル | `mm index PATH` | 選んだファイルまたはディレクトリを、元の場所のままインデックス化する |
| Claude Code の自動メモリのディレクトリ | `mm ingest claude-memory` | `claude-memory:<slug>` に読み取り専用のスナップショットを作成する |
| Codex のメモリのディレクトリ | `mm ingest codex-memory` | `codex-memory:<slug>` に読み取り専用のスナップショットを作成する |
| Gemini または Antigravity の `GEMINI.md` | `mm ingest gemini-memory` | `gemini-memory:<slug>` に読み取り専用のスナップショットを作成する |

どちらの操作も、元のファイルを削除したり書き換えたりしません。バックグラウンドでの監視も開始しません。変更を取り込みたいときに、もう一度実行してください。

<a id="path-a-index-a-notes-or-code-folder"></a>
## 方法 A: ノートまたはコードのフォルダをインデックス化する

認証情報や個人データを含まない小さなディレクトリから始めます。エディターで `memtomem-demo-notes/deployment.md` を作成し、次の内容を入力します。

```markdown
# Deployment decision

Use blue-green deployment. Run the smoke suite before traffic cutover.
```

インデックス化して確認します。

```bash
mm index ./memtomem-demo-notes
mm status
mm search "smoke suite traffic cutover"
```

結果にこの文と、末尾が `memtomem-demo-notes/deployment.md` の出典パスが含まれていれば成功です。

1 文を編集してから、同じインデックスコマンドをもう一度実行します。変更のないチャンクはスキップされ、変更されたチャンクだけが更新されます。

```bash
mm index ./memtomem-demo-notes
mm search "smoke suite traffic cutover"
```

JSON、YAML、TOML と、Python、JavaScript、TypeScript、Go、Rust、Java、C、C++、C#、Kotlin、Swift、Ruby、シェルのソースコードにも、同じ `mm index` の手順を使います。デフォルトの拡張子は [`indexing.supported_extensions`](/ja/ltm/configuration/) にあります。対応形式とインデックス用フラグの一覧は、[LTM CLI リファレンス](/ja/ltm/cli/#mm-index-path)にあります。

<a id="path-b-import-built-in-ai-memory"></a>
## 方法 B: AI の組み込みメモリを取り込む

インストールスクリプトまたは `mm setup` でストアを作成した場合、そのときに見つかった Claude Code と Codex のフォルダはすでにインデックス化されています。先に `mm status` の `User sources` を確認してください。`mm ingest` は、これらのファイルのコピーを別に追加します。

必ず先にプレビューしてください。例のパスは、実際に手元にあるソースのパスに置き換えます。

### Claude Code

```bash
mm ingest claude-memory --source ~/.claude/projects/PROJECT_SLUG/memory/ --dry-run
mm ingest claude-memory --source ~/.claude/projects/PROJECT_SLUG/memory/
mm search "KNOWN_PHRASE_FROM_CLAUDE_MEMORY" --namespace claude-memory:PROJECT_SLUG
```

ソースには `~/.claude/projects/` も指定できます。この場合、複数のプロジェクトのメモリディレクトリが検出されます。

### Codex CLI

```bash
mm ingest codex-memory --source ~/.codex/memories/ --dry-run
mm ingest codex-memory --source ~/.codex/memories/
mm search "KNOWN_PHRASE_FROM_CODEX_MEMORY"
```

<a id="gemini-or-antigravity"></a>
### Gemini または Antigravity

```bash
mm ingest gemini-memory --source ~/.gemini/GEMINI.md --dry-run
mm ingest gemini-memory --source ~/.gemini/GEMINI.md
mm search "KNOWN_PHRASE_FROM_GEMINI_MEMORY"
```

`--dry-run` では、チャンク数を変えずにファイルの一覧だけが表示されます。適用コマンドは、内容をソースごとの名前空間にインデックス化します。もう一度適用すると、ハッシュが同じ内容はスキップされます。

<a id="verify-before-you-continue"></a>
## 次に進む前に確認する

取り込んだソースごとに、次の手順を実行します。

1. ソースから、特徴的で機密性のない語句をコピーします。
2. その語句をそのまま検索します。
3. 結果に、想定した名前空間と出典の絶対パスが含まれていることを確認します。
4. 同じ取り込みをもう一度実行し、変更のないファイルがスキップされることを確認します。

検索結果が空の場合は、次を実行します。

```bash
mm status
mm search "EXACT_PHRASE_FROM_THE_FILE"
```

Minimal プリセットはキーワード検索を使うため、最初の確認では、ソースに実際に含まれる語で検索してください。セマンティック検索は、後から English または Korean-optimized プリセットで `mm init` を再実行して追加できます。

<a id="safety-boundaries"></a>
## 安全対策と制限事項

- API キー、トークン、パスワード、秘密鍵、個人データ、生の会話ログはインデックス化しないでください。
- 認証情報を除外する組み込みルールは、ユーザーの除外パターンで打ち消そうとしても有効なままです。
- `mm ingest` は、明示的に実行する読み取り専用のスナップショットです。プラグインのインストール、MCP の接続、STM の有効化だけでは実行されません。
- `indexing.memory_dirs`、登録済みのプロジェクト階層、Web UI のアップロード先（`~/.memtomem/uploads`）のいずれにも含まれない明示的なパスからインデックス化したファイルは、検索できます。ただし、MCP（`mem_edit`、`mem_delete`、`mem_do` の `edit`/`delete`）や Web UI のチャンク用ルートから ID を指定して編集・削除しようとしても、これらの外部ファイルの書き換えや削除は拒否されます（`source_unmanaged`）。
- 取り込みを適用する前に、`--dry-run` の出力でパスと件数を確認してください。
- 任意のプロバイダーのうち、別のサービスに内容を送る可能性があるものは、[ローカルファーストとプライバシー](/ja/guides/privacy/)で確認してください。

<a id="next"></a>
## 次のステップ

- [AI クライアントを接続](/ja/guides/connect-ai-client/)
- [ハイブリッド検索](/ja/ltm/hybrid-search/)
- [マルチエージェント連携](/ja/ltm/multi-agent/)
- [トラブルシューティング](/ja/guides/troubleshooting/)
