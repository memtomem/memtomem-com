---
title: このドキュメントを MCP で使う
description: llms.txt とローカル MCP サーバー（mcpdoc）を使って、AI エージェントから memtomem のドキュメントを参照します。
---

AI エージェントからこのドキュメントを参照する方法は 3 つあります。一度だけ読む場合、MCP ツールで繰り返し参照する場合、ローカルの memtomem で検索する場合に分けて紹介します。

| 目的 | 使うもの | 成功の目安 |
|---|---|---|
| エージェントに 1 ページまたは全文を渡す | `llms.txt` の URL | クライアントが指定したテキストを取得する |
| エージェントに MCP でドキュメントを検索させる | ローカルの `mcpdoc` サーバー | `list_doc_sources` に続けて `fetch_docs` を呼び出すとページが返る |
| ローカルのメモリインデックスからドキュメントを検索する | `mm index` | `mem_search` が memtomem.com を出典とする結果を返す |

## llms.txt

LLM が読みやすい形式のドキュメントインデックスです。ビルド時に静的に生成されます。

| ファイル | 用途 |
|---|---|
| [`/llms.txt`](https://memtomem.com/llms.txt) | インデックス：全ページと利用できるドキュメントセットの一覧 |
| `/ja/guides/quickstart.md` | 1 ページ分の Markdown。ページの URL 末尾の `/` を `.md` に変えるか、タイトルの下の **Markdown でコピー** を使います |
| [`/llms-full.txt`](https://memtomem.com/llms-full.txt) | ドキュメント全体を 1 つにまとめたファイル |
| [`/llms-small.txt`](https://memtomem.com/llms-small.txt) | コンテキストウィンドウが小さい場合の要約版 |

Claude、ChatGPT、Cursor など、ほとんどのツールはこれらの URL を直接取得できます。

<a id="local-mcp-server-mcpdoc"></a>
## ローカル MCP サーバー（mcpdoc）

[`mcpdoc`](https://github.com/langchain-ai/mcpdoc) は、llms.txt を MCP ツールとして公開するオープンソースの MCP サーバーです。**手元のコンピューターで動作する**ため、ホスティングは不要です。エージェントは `list_doc_sources` と `fetch_docs` のツールを使って memtomem のドキュメントを検索します。

<a id="prerequisite"></a>
### 前提条件

```bash
# install uv (skip if you already have it)
curl -LsSf https://astral.sh/uv/install.sh | sh
```

<a id="run"></a>
### 実行

```bash
uvx --from mcpdoc mcpdoc --urls "memtomem:https://memtomem.com/llms.txt" --transport stdio
```

<a id="connect-claude-code"></a>
### Claude Code を接続する

```bash
claude mcp add memtomem-docs -s user -- \
  uvx --from mcpdoc mcpdoc --urls "memtomem:https://memtomem.com/llms.txt" --transport stdio
```

<a id="cursor--windsurf--antigravity--other-mcp-clients"></a>
### Cursor · Windsurf · Antigravity · その他の MCP クライアント

MCP の設定ファイルに次の内容を追加します。

```json
{
  "mcpServers": {
    "memtomem-docs": {
      "command": "uvx",
      "args": ["--from", "mcpdoc", "mcpdoc", "--urls", "memtomem:https://memtomem.com/llms.txt", "--transport", "stdio"]
    }
  }
}
```

Codex CLI やその他の stdio MCP クライアントにも、同じ `command` と `args` を登録します。

<a id="tell-your-agent-to-use-it"></a>
### エージェントに使い方を伝える

エージェントが自動的にツールを使わない場合は、ルールやシステムプロンプトに 1 行追加します。

> memtomem に関する質問には、MCP サーバー `memtomem-docs` を使ってください。先に `list_doc_sources` を呼び出し、続けて `fetch_docs` で関連ページを読みます。

接続の確認には、両方のツールでの操作が必要です。クライアントの一覧で `memtomem-docs` を確認したら、実際にページを取得してください。

:::note[許可されるドメイン]
mcpdoc にリモートの llms.txt の URL を指定すると、そのドメイン（`memtomem.com`）だけが自動的に許可されます。ローカルファイルを使う場合は、`--allowed-domains` でドメインを明示してください。
:::

<a id="or-remember-it-with-memtomem"></a>
## または memtomem に記憶させる

memtomem 自体もメモリ用の MCP サーバーです。ドキュメントをインデックス化して、ハイブリッド検索を実行できます。

```bash
curl -sL https://memtomem.com/llms-full.txt -o memtomem-docs.md
mm index ./memtomem-docs.md
```

エージェントは `mem_search` で答えを探せるようになります。[ハイブリッド検索](/ja/ltm/hybrid-search/)を参照してください。

<a id="related"></a>
## 関連ページ

- [クイックスタート](/ja/guides/quickstart/)
- [ハイブリッド検索](/ja/ltm/hybrid-search/)
