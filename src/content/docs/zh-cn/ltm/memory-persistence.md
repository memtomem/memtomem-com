---
title: 跨会话记忆
description: 用不到 5 分钟保存一条记忆，再开一个会话，检查能否找到这条记录。
---

新会话通常无法读取之前的完整对话。用 memtomem 工具写入的内容会**保存在磁盘上**。其他会话或智能体只要连接到同一个存储并使用相同的命名空间，就能检索这些记录。下面先保存一条记忆，再到新会话中查找它。

<a id="prerequisites"></a>
## 准备工作

请先完成[快速上手](/zh-cn/guides/quickstart/)，安装并初始化本地记忆，然后[连接 AI 客户端](/zh-cn/guides/connect-ai-client/)并确认 `mem_status`。仅完成快速上手并不会注册 MCP 客户端。想做具体的编码练习，请使用[重试策略场景](/zh-cn/use-cases/vibe-coding/)。

<a id="session-a-save-a-memory"></a>
## 会话 A：保存记忆

在第一个智能体会话中，用自然语言说：

> **“记住这件事：我们团队本季度暂停了迁移。理由：正在等待法务审核。”**

智能体会在内部调用 `mem_add`。结果会列出 Markdown 路径、命名空间、已索引的分块数和来源文件，便于你确认写入了什么。`- Chunks indexed` 统计的是整个文件重新索引的分块数；自 0.7.11 起，`- Entry chunks` 还会报告新条目所在的行落入多少个已索引分块（无法根据分块范围确定数量时为 `unknown`）。

如果智能体没有选用写入工具，请使用适合你的客户端的显式方式：

```text
Claude Code: /memtomem:remember Our team paused the migration this quarter because legal review is pending.
Codex CLI: Use $memtomem:memtomem-remember to save: our team paused the migration this quarter because legal review is pending.
Other MCP clients: Call mem_add with that content and show the written source path.
```

CLI 方式同样可以得到确定的结果：

```bash
mm add "Our team paused the migration this quarter because legal review is pending" --tags migration,decision
```

用 CLI 验证：

```bash
mm search "migration paused"
```

刚刚保存的条目应出现在最前面。你也可以运行 `mm web`，在仪表板中直观浏览。

<a id="end-the-session"></a>
## 结束会话

请完全关闭智能体。使用 Claude Code 时退出终端，使用 Claude Desktop 时退出应用。memtomem 服务器会在下一次工具调用时自动重新启动，无需手动重启。

<a id="session-b-recall-the-memory"></a>
## 会话 B：召回记忆

启动新的会话并提问：

> **“我们团队的迁移进展如何？我记得在之前的会话中讨论过。”**

智能体会根据 MCP 工具说明调用 `mem_search`，找出会话 A 中的条目，包括“正在等待法务审核”这一理由。

如果它只根据当前对话回答，或没有调用记忆搜索，请明确要求：

```text
Claude Code: /memtomem:search migration legal review
Codex CLI: Use $memtomem:memtomem-search to find "migration legal review" and show the source.
Other MCP clients: Call mem_search for "migration legal review" and show the source path.
```

新会话从 memtomem 的来源同时返回决定及其理由，才算成功。没有来源的看似合理的回答，不足以通过这项验证。

<a id="what-just-happened"></a>
## 刚才发生了什么

```
Session A:  agent → mem_add("migration paused, legal review") → Markdown source
                                                               → SQLite indexes
            (BM25 FTS5 index + optional vector index updated together)

Session B:  agent → mem_search("migration status") → hybrid search
                                                   → same chunk ranked at top
```

持久保存的来源是 Markdown，检索则使用本地 SQLite 索引，不需要跨会话的同步步骤。搜索引擎如何为结果排序，见[混合检索](/zh-cn/ltm/hybrid-search/)。

<a id="common-pitfalls"></a>
## 常见问题

- **智能体没有调用 `mem_search`**。 不要依赖自动选择工具，请使用上文针对 Claude、Codex 或 MCP 的显式指令。
- **结果为空**。 运行 `mm status`，确认服务器连接和命名空间列表。会话 A 和会话 B 可能使用了不同的命名空间；默认值由 `mm init` 设定。
- **不同客户端的结果不一致**。 比较各客户端 `mem_status` 中的数据库路径。对于项目本地记忆，还要确认两个会话打开的是同一个项目根目录。
- **`mem_add` 报告 "Similar memories found"**。笔记已保存。该警告列出了与之几乎相同的已有记忆，请先核对，确认重复后再合并。有关警告的触发条件和合并步骤，见[重复警告](/zh-cn/ltm/mcp-tools/#duplicate-warning)。

<a id="next-steps"></a>
## 下一步

- [混合检索](/zh-cn/ltm/hybrid-search/) — 搜索没有命中时如何调整
- [STM 概览](/zh-cn/stm/overview/) — 如果希望无需提问就注入记忆，可以添加 STM 代理。采用后可以撤销（`mms eject` 会恢复原来的宿主 MCP 配置）。
- [多智能体协作](/zh-cn/ltm/multi-agent/) — 在多个智能体之间共享记忆的命名空间设计
