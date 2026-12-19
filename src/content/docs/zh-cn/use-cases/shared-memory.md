---
title: 在 Codex 中沿用 Claude Code 里做出的决策
description: 用模拟数据测试两个 AI 客户端如何共享同一个 memtomem 存储。在一个客户端保存决策，再到另一个客户端的新会话中检索。
---

**适合**：同时使用多个 AI 客户端（例如 Claude Code 和 Codex）的用户。**形式**：分别用于各客户端的提示词，没有 Notebook 或示例项目。

<a id="the-problem"></a>
## 问题

上午，你和 Claude Code 商定了订单队列的关闭方式。下午，你在 Codex 中继续同一项工作，而它对那次对话一无所知。于是你又得把决定和理由解释或粘贴一遍。

两个客户端连接到同一个 memtomem 存储时，一方保存的决定可以在另一方的新会话中搜索到。客户端之间并没有直接相连，而是读写同一个存储。

本示例使用**模拟数据**，不包含客户评价或实际效率测量结果。

<a id="the-working-example"></a>
## 操作示例

1. 完成[快速上手](/zh-cn/guides/quickstart/)。
2. 按照[连接 AI 客户端](/zh-cn/guides/connect-ai-client/)中的 [Claude Code](/zh-cn/guides/connect-ai-client/#claude-code) 和 [Codex CLI](/zh-cn/guides/connect-ai-client/#codex-cli) 两节连接这两个客户端。
3. 让每个客户端调用 `mem_status`，确认显示的数据库路径与终端中 `mm status` 的路径一致。路径中的 `~` 代表该进程的主目录，请展开成完整路径后再比较。如果不一致，请先查看下文的[找不到决定时](#when-the-decision-does-not-show-up)。
4. 在 Claude Code 中保存一项决定：

   > 使用 memtomem 的 MCP 工具 mem_add 保存这条笔记，标题为 "Queue drain decision"："Order-queue shutdown: drain the order queue for 120 seconds before stopping workers, using the switch QUEUE_DRAIN_WREN31. Reason: stopping workers mid-batch left orders half-charged during the September incident."

5. 打开新的 Codex 会话，提问时不要说出开关名称：

   > 使用 memtomem 的 MCP 工具 mem_search，并设置 output_format="structured"，查找我们决定如何关闭订单队列（order queue shutdown）。列出该决定、理由、开关名称，并原样给出返回的 chunk_id 和 source_file。

6. 检查回答中是否包含 `QUEUE_DRAIN_WREN31`、理由和来源文件。在终端运行 `mm search "order queue shutdown" --format json`，确认其中的 `chunk_id` 与 Codex 显示的一致，且 `source` 与 Codex 的 `source_file` 是同一个文件。同一个文件可能以不同的路径出现，例如 macOS 上的 `/tmp` 和 `/private/tmp`。
7. 再反方向操作一次：在 Codex 中保存另一项决定，然后在 Claude Code 的新会话中查找。

<a id="when-the-decision-does-not-show-up"></a>
## 找不到决定时

- **数据库路径看起来不同**：各客户端启动服务器时的环境可能不同（`HOME`、`MEMTOMEM_*` 变量、配置文件）。请先查看[连接之前](/zh-cn/guides/connect-ai-client/#before-you-connect)。
- **来自智能体会话的记录**：启动会话时如果指定了 `agent_id`，未显式指定命名空间的 `mem_add` 默认写入 `agent-runtime:<id>` 命名空间（保留值 `agent_id="default"` 不绑定智能体），而默认的 `mem_search` 不会读取该命名空间。要与其他智能体共享，请复制到全局共享命名空间 `shared`。完整流程见[多智能体协作](/zh-cn/ltm/multi-agent/)。
- **Codex 非交互运行**：`codex exec` 等非交互运行无法向你询问，因此不会执行需要你批准的 MCP 调用。按工具设置的方法见 [Codex CLI](/zh-cn/guides/connect-ai-client/#codex-cli)。

<a id="what-counts-as-success"></a>
## 怎样才算成功？

- 一个客户端保存的决定，能在另一个客户端的新会话中通过 `mem_search` 找到。
- 返回的 `chunk_id` 和来源文件与终端中的搜索结果一致。
- 两个方向的结果相同。

<a id="where-this-was-verified"></a>
## 验证环境

上述流程在 Claude Code 2.1.331、Codex CLI 0.172.0 和 memtomem 0.7.13（`mm init --preset minimal`）上双向运行过。两个客户端都以非交互方式运行（`claude -p`、`codex exec`），都通过手动 MCP 条目而非插件连接，并且只连接到指向临时存储而非真实存储的 memtomem 条目（`--strict-mcp-config`、`--ignore-user-config`）。所有写入均在用户范围内。

- Claude Code 通过 `mem_add` 保存决定后，CLI 读到的分块 ID 是 `bb684dc1-…`；新的 Codex 会话通过 `mem_search` 返回了相同的分块 ID 和来源文件。
- Codex 通过 `mem_add` 保存决定后，读到的分块 ID 是 `40beac60-…`；新的 Claude Code 会话返回了相同的分块 ID 和来源文件。
- 未按工具设置 `approval_mode` 时，`codex exec` 因 `mem_search` 调用需要批准而没有执行（`status: failed`）。

本演示不涉及并发写入、跨机器同步、项目层存储的共享（`project_shared`、`project_local`）或自动记录对话。Hermes Agent 也可以使用同一个存储；如需在每一轮自动召回，请查看 [Hermes Agent 召回](/zh-cn/use-cases/hermes-agent/)。某一步失败时，请查看[故障排查](/zh-cn/guides/troubleshooting/)。

**下一步**：[跨会话记忆](/zh-cn/ltm/memory-persistence/)或[多智能体协作](/zh-cn/ltm/multi-agent/)。
