---
title: LTM 概览
description: 了解 memtomem：面向 AI 智能体的 MCP 原生长期记忆服务器。
---

[LTM 交互演示](/zh-cn/ltm/)

<a id="what-is-memtomem"></a>
## 什么是 memtomem？

memtomem 为 AI 智能体提供**跨会话、跨智能体持续保留的记忆**。它作为本地 MCP 服务器运行。MCP 是 AI 工具连接外部工具和数据的标准协议，智能体通过已有的工具调用方式就能访问 memtomem，检索过去的信息。

<a id="use-it-when"></a>
## 适用场景

- **每次新会话都要重新解释昨天的决策** — memtomem 解决“每个新会话都从零开始”的问题。完整流程请参阅[跨会话记忆](/zh-cn/ltm/memory-persistence/)。
- **希望智能体能够检索笔记或文档** — 用 `mm index ~/notes` 索引存放 Markdown 或结构化文件的文件夹，所有通过 MCP 连接的智能体就都能查询其中的内容。
- **多个智能体需要共享同一份知识** — Claude Code、Cursor、Codex CLI 以及其他 MCP 客户端可以共用一个记忆存储。

<a id="get-started"></a>
## 开始使用

先按照[快速上手](/zh-cn/guides/quickstart/)安装 memtomem，并验证存储与检索，再按照[连接 AI 客户端](/zh-cn/guides/connect-ai-client/)注册客户端。连接完成后，继续阅读[跨会话记忆](/zh-cn/ltm/memory-persistence/)。

<a id="core-concepts"></a>
## 核心概念

- **混合检索** — 通过 RRF 融合 BM25 关键词检索与稠密向量检索，既能找到精确的标识符，也能找到含义相近的内容。请参阅[混合检索](/zh-cn/ltm/hybrid-search/)。
- **命名空间** — 包括各智能体的路由范围（`agent-runtime:{id}`）和用于跨智能体共享知识的 `shared` 范围。命名空间用于组织检索，不是访问控制边界。请参阅[多智能体协作](/zh-cn/ltm/multi-agent/)。
- **生命周期策略** — `auto_archive` / `auto_expire` / `auto_promote` / `auto_tag` 由后台调度器运行，自动对记忆进行归档、过期处理、提升和打标签。

<a id="architecture"></a>
## 架构

```
AI Agent (Claude Code, Cursor, Antigravity CLI, …)
    ↕  MCP protocol
memtomem server
    ↕
SQLite (FTS5 + sqlite-vec)
```

memtomem 是本地优先的 MCP 服务器。SQLite 存储和 ONNX 嵌入都在你的电脑上处理，不需要 GPU 或账号。可选的远程嵌入、重排序、LLM 和可观测性服务会连接你配置的端点。

<a id="relationship-to-stm"></a>
## 与 STM 的关系

| | LTM (memtomem) | STM (memtomem-stm) |
|---|---|---|
| **作用** | 持久存储与检索 | 实时代理与压缩 |
| **是否必需** | 是（核心） | 可选 |
| **工作方式** | 智能体在需要时调用 `mem_search` | 可以在经由 STM 代理或受支持钩子的调用中注入相关记忆 |

默认只使用 LTM。如果需要节省 token 的响应和主动注入记忆，可以在前面添加 [memtomem-stm](/zh-cn/stm/overview/) 作为代理。

<a id="package-info"></a>
## 软件包信息

| | |
|---|---|
| **PyPI** | [`memtomem`](https://pypi.org/project/memtomem/) |
| **最新版本** | `0.7.17` |
| **CLI** | `mm` |
| **许可证** | Apache 2.0 |
| **GitHub** | [memtomem/memtomem](https://github.com/memtomem/memtomem) |

<a id="next-steps"></a>
## 后续步骤

- [快速上手](/zh-cn/guides/quickstart/) — 用 10 分钟完成安装并验证第一条记忆
- [跨会话记忆](/zh-cn/ltm/memory-persistence/) — 在会话 A 中保存，在会话 B 中找回
- [混合检索](/zh-cn/ltm/hybrid-search/) — 检索引擎的工作原理
- [多智能体协作](/zh-cn/ltm/multi-agent/) — 命名空间设计与共享工作流
- [Context Gateway](/zh-cn/ltm/context-gateway/) — 只需定义一次智能体、技能和命令，即可在项目与运行环境之间同步、移动或复制
- [MCP 工具](/zh-cn/ltm/mcp-tools/) — 完整的工具参考
- [CLI 参考](/zh-cn/ltm/cli/) — `mm` 命令参考
- [使用场景 · 用编程智能体找回过去的决策](/zh-cn/use-cases/vibe-coding/)
