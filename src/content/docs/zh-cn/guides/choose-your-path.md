---
title: 选择你的路径
description: 从你想用 memtomem 完成的任务出发：从保存第一条记忆，到 STM 代理和团队共享。
---

你不必一次用上 memtomem 的全部功能。先选定当前需要的结果，走通一条路径，等确实有用时再添加下一层。

<a id="start-here"></a>
## 从这里开始

| 我想…… | 从这里开始 | 完成的标志 |
|---|---|---|
| 选定 System 1 阈值 | [比较 s1ops 策略](/zh-cn/use-cases/s1ops/) | 对照了分流错误与复核工作量 |
| 试用编码智能体场景 | [编码决定与来源召回](/zh-cn/use-cases/vibe-coding/) | 检索到已保存的理由和 ADR 来源 |
| 为 LangGraph 添加记忆 | [无需模型的入门 Notebook](/zh-cn/use-cases/langgraph/) | 两个韩文 Notebook 在没有 API 密钥的情况下都打印出六项 PASS 检查 |
| 确认记忆的保存和搜索有效 | [快速上手](/zh-cn/guides/quickstart/) | `mm search` 返回刚刚添加的记忆 |
| 在新的 AI 会话中召回决定 | [跨会话记忆](/zh-cn/ltm/memory-persistence/) | 新会话返回已保存的理由和来源 |
| 连接 Claude Code、Codex 或其他 MCP 客户端 | [连接 AI 客户端](/zh-cn/guides/connect-ai-client/) | 客户端能够调用 `mem_status` |
| 搜索已有的笔记、文档、代码或 AI 内置记忆 | [为已有内容建立索引和导入](/zh-cn/ltm/index-and-import/) | 搜索已知短语时返回其来源路径 |
| 添加响应压缩或主动呈现相关记忆 | [把 STM 接入 MCP 服务器](/zh-cn/stm/first-proxy/) | `mms stats --source mcp` 中出现一次经代理的调用 |
| 区分个人、智能体和共享记忆 | [多智能体协作](/zh-cn/ltm/multi-agent/) | 一个智能体共享经过审核的记忆，另一个智能体将其检索出来 |
| 跨运行时维护技能和命令 | [Context Gateway](/zh-cn/ltm/context-gateway/) | 预览过的 Store 版本已推送到选定的运行时 |
| 了解本地存储与外部服务的边界 | [本地优先与隐私](/zh-cn/guides/privacy/) | 清楚哪些已启用的集成可能把数据发送到设备之外 |
| 诊断或运维已有安装 | [故障排查](/zh-cn/guides/troubleshooting/)和[运维与 API](/zh-cn/ltm/operations/) | 健康检查通过，或指明了具体的恢复步骤 |

<a id="ltm-or-stm"></a>
## LTM 还是 STM？

请从 **LTM**（`memtomem`）开始。它持久保存记忆，并按需搜索。只有当 MCP 工作流需要响应压缩、缓存或主动呈现相关记忆时，再添加 **STM**（`memtomem-stm`）。

| 需求 | LTM | STM |
|---|---:|---:|
| 跨会话保存决定 | 是 | 否 |
| 搜索笔记、文档和代码 | 是 | 否 |
| 多个 AI 客户端共用一个本地存储 | 是 | 否 |
| 压缩 MCP 工具响应 | 否 | 是 |
| 为经代理的调用附上相关的 LTM 记忆 | 提供记忆 | 负责呈现 |
| 首次成功设置是否必需 | 是 | 否 |

STM 不能取代 LTM，随附的 STM 服务器也不会把经代理的响应写入持久的 LTM 记忆。两个软件包各自独立运行，启用主动呈现时通过 MCP 通信。

<a id="what-does-not-happen-automatically"></a>
## 哪些事情不会自动发生

安装插件或注册 MCP 服务器**不会**自动：

- 为整个项目建立索引；
- 在后台监视所有文件；
- 导入 Claude Code、Codex 或 Gemini/Antigravity 的全部记忆；
- 保存完整对话或每一次工具响应；
- 在不同计算机之间同步数据库。

需要其中某项结果时，请使用相应的索引、导入、保存或同步流程。

长期有效的项目规则请放在 `CLAUDE.md`、`AGENTS.md` 或相应运行时的指令文件中。今后需要检索的决定、发现和可重复的流程，请放入 memtomem。
