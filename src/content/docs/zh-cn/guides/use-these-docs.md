---
title: 使用本文档
description: 用 llms.txt 和本地 MCP 服务器（mcpdoc）让 AI 智能体读取 memtomem 文档。
---

智能体可以直接读取英文文档，也可以通过 MCP 工具反复查阅，或在本地 memtomem 索引中搜索。下表列出了这三种方式的用法。

| 需求 | 使用的工具 | 如何确认结果 |
|---|---|---|
| 让智能体读取一页或全部文档 | `llms.txt` URL | 客户端取得所请求的文本 |
| 让智能体通过 MCP 搜索文档 | 本地 `mcpdoc` 服务器 | 先后调用 `list_doc_sources` 和 `fetch_docs` 后返回页面 |
| 从本地记忆索引中搜索文档 | `mm index` | `mem_search` 返回来自 memtomem.com 的来源 |

## llms.txt

便于 LLM 读取的文档索引，在构建时静态生成。

| 文件 | 用途 |
|---|---|
| [`/llms.txt`](https://memtomem.com/llms.txt) | 索引，列出所有页面和可用的文档集 |
| `/zh-cn/guides/quickstart.md` | 单个页面的 Markdown。将页面网址末尾的 `/` 换成 `.md`，或点击标题下方的**复制为 Markdown** |
| [`/llms-full.txt`](https://memtomem.com/llms-full.txt) | 把全部文档合并为一个文件 |
| [`/llms-small.txt`](https://memtomem.com/llms-small.txt) | 适合较小上下文窗口的精简版 |

Claude、ChatGPT、Cursor 等大多数工具都可以直接读取这些 URL。

<a id="local-mcp-server-mcpdoc"></a>
## 本地 MCP 服务器（mcpdoc）

[`mcpdoc`](https://github.com/langchain-ai/mcpdoc) 是一个开源 MCP 服务器，把 llms.txt 以 MCP 工具的形式提供出来。它**在你的机器上运行**，无需托管；智能体通过其中的 `list_doc_sources` 和 `fetch_docs` 工具查找 memtomem 文档。

<a id="prerequisite"></a>
### 准备工作

```bash
# install uv (skip if you already have it)
curl -LsSf https://astral.sh/uv/install.sh | sh
```

<a id="run"></a>
### 运行

```bash
uvx --from mcpdoc mcpdoc --urls "memtomem:https://memtomem.com/llms.txt" --transport stdio
```

<a id="connect-claude-code"></a>
### 连接 Claude Code

```bash
claude mcp add memtomem-docs -s user -- \
  uvx --from mcpdoc mcpdoc --urls "memtomem:https://memtomem.com/llms.txt" --transport stdio
```

<a id="cursor--windsurf--antigravity--other-mcp-clients"></a>
### Cursor · Windsurf · Antigravity · 其他 MCP 客户端

请把以下内容加入 MCP 配置文件。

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

Codex CLI 和其他 stdio MCP 客户端注册相同的 `command` / `args` 即可。

<a id="tell-your-agent-to-use-it"></a>
### 告诉智能体使用这些工具

如果智能体没有主动使用这些工具，请在它的规则或系统提示词中加入一行：

> 遇到 memtomem 相关问题时，请使用 `memtomem-docs` MCP 服务器：先调用 `list_doc_sources`，再用 `fetch_docs` 阅读相关页面。

在客户端列表中找到 `memtomem-docs` 后，还需要成功调用两个工具并获取页面，才能确认连接正常。

:::note[允许的域名]
让 mcpdoc 指向远程 llms.txt URL 时，它只会自动允许该域名（`memtomem.com`）。要使用本地文件，请用 `--allowed-domains` 显式指定域名。
:::

<a id="or-remember-it-with-memtomem"></a>
## 或者用 memtomem 记住文档

memtomem 本身就是记忆 MCP 服务器，因此可以为文档建立索引并进行混合检索：

```bash
curl -sL https://memtomem.com/llms-full.txt -o memtomem-docs.md
mm index ./memtomem-docs.md
```

之后，智能体就能用 `mem_search` 查找答案。请参阅[混合检索](/zh-cn/ltm/hybrid-search/)。

<a id="related"></a>
## 相关页面

- [快速上手](/zh-cn/guides/quickstart/)
- [混合检索](/zh-cn/ltm/hybrid-search/)
