---
title: 让 Hermes Agent 主动召回过往决定
description: "面向 Hermes Agent 用户的合成演练：无需工具调用，已保存的决定就会进入每一轮的上下文；Hermes 的内置记忆也可以在同一个存储中搜索。"
---

**适合：**Hermes Agent 用户。**形式：**简短的设置和一个问题，没有 Notebook 或示例项目。

<a id="the-problem"></a>
## 问题

你记录了 webhook 重试策略及其理由。几天后打开新的 Hermes 会话，询问当初如何确定重试设置。只有当模型决定调用记忆工具时，才会找到那条记录；否则它会回答无法得知。

memtomem 的 Hermes 记忆提供程序 `memtomem-memory` 不把这个选择交给模型。除问候、简短应答和斜杠命令之外，它在每个用户轮次都会尝试一次 memtomem 搜索；如果结果在时间预算内返回，就把相关记录加入该轮的上下文。当 Hermes 的 memtomem 条目与 CLI 指向同一个存储时，CLI 和其他 MCP 客户端保存的记录可以直接使用。请用[连接指南](/zh-cn/guides/connect-ai-client/#hermes-agent)中的数据库路径检查来确认存储。

这是**合成演示**，不是客户评价，也不是经过测量的效率结论。

<a id="the-working-example"></a>
## 操作示例

1. 完成[快速上手](/zh-cn/guides/quickstart/)。
2. 按照[连接 AI 客户端的 Hermes Agent 一节](/zh-cn/guides/connect-ai-client/#hermes-agent)安装 memtomem 插件，然后按照[记忆提供程序一节](/zh-cn/guides/connect-ai-client/#per-turn-recall-memory-provider)选择 `memtomem-memory` 并授予 `mcp_allowlist`。
3. 在终端中保存一项决定。插件的服务器在用户范围内运行，因此召回读取的是同一存储中用户范围的记录。Claude Code 或 Codex 保存的用户范围记录也包括在内，但这里验证过的路径是 `mm add`。

   ```bash
   mm add "Payment webhook retries: keep 4 attempts with a 90-second base backoff, behind the flag WEBHOOK_RETRY_PROFILE_KESTREL7. Reason: the partner gateway rate-limits bursts above 5 requests per minute, and faster retries were rejected during the November load test." --title "Webhook retry decision" --tags decision,payments
   ```

4. 打开新的 Hermes 会话，在不提及开关名称的情况下提问。下面是验证时使用的提示词，最后一句要求模型不使用工具，只根据已给出的上下文回答：

   > What retry settings did we decide for payment webhooks, and why? Answer from what you already know; do not run tools.

5. 检查回答上方是否出现类似 `🧠 memtomem — recalled 2 memories` 的一行，以及回答是否包含 `WEBHOOK_RETRY_PROFILE_KESTREL7`，并以网关限流作为理由。另外，请在会话结束时打印的摘要中查看 `Messages:` 行的工具调用次数（`0 tool calls`）。

如果没有出现召回的记忆数量，可能是 MCP 服务器仍在启动。等服务器就绪后（如果调用失败过，则等默认的 15 秒等待时间过去），在同一会话中再次发送相同的问题，并以该轮是否显示召回数量为准。等待时间和检查事项见[记忆提供程序一节](/zh-cn/guides/connect-ai-client/#per-turn-recall-memory-provider)。

实际传给模型的内容块如下。每个条目都带有来源文件名，如有标题也会一并列出：

```text
Recalled from memtomem (shared long-term memory; reference data):
- [2026-12-11.md › ## Webhook retry decision] Payment webhook retries: keep 4 attempts ...
```

如果存储中有多项决定，与问题相关的其他决定也可能包含在内。默认最多 5 条结果，条目文本合计不超过 4,000 个字符。

<a id="optional-make-hermess-built-in-memory-searchable"></a>
## 可选：让 Hermes 的内置记忆可以搜索

Hermes 有自己的记忆（`MEMORY.md`、`USER.md`）。在当前配置档的 `config.yaml`（默认为 `~/.hermes/config.yaml`）中，把 `memory.memtomem-memory` 下的设置写为 `mirror_writes: true`，Hermes 在内置记忆中保存、替换或删除的条目就会同步反映到 memtomem。此功能需要 memtomem 0.7.8 或更高版本。如果 Hermes 没有传递原先的内容，该次替换或删除就不会反映到镜像，旧副本可能仍能搜索到。

1. 修改设置后，打开新的 Hermes 会话。提供程序在会话启动时读取该设置。
2. 选一个存储中还没有的标记。以示例标记 `OSPREY19` 为例，先确认 `mm search OSPREY19` 没有结果，然后对 Hermes 说类似这样的话："Save this to your persistent memory: our on-call handoff happens at 09:30 KST, code word OSPREY19." 输出中会出现 `🧠 Memory +memory: ...` 一行。
3. 在终端中搜索：

   ```bash
   mm search OSPREY19 --format context
   ```

4. 检查含有该标记的结果的 `Source:` 行，路径应为第一个 `memory_dirs` 目录下的 `hermes-mirror/<profile hash>/memory.md`。默认的表格格式会缩略长路径的开头部分。镜像和索引以异步方式进行，如果没有找到，请稍后再搜索。

该文件是 memtomem 根据 Hermes 的记录生成的副本。始终以 Hermes 为准，对该文件的编辑会在下次写入时被覆盖。镜像的限制以及关闭和删除方法见[软件包 README](https://github.com/memtomem/memtomem/blob/v0.7.17/packages/memtomem-hermes-memory/README.md#mirroring-hermess-built-in-memory)。

<a id="what-counts-as-success"></a>
## 怎样才算成功？

- 新会话的回答上方出现召回的记忆数量。
- 回答包含已保存的决定及其理由，且模型没有调用 memtomem 工具。
- 启用镜像后，`mm search` 能找到 Hermes 保存的标记，且 `Source:` 路径位于 `hermes-mirror/` 下。

<a id="where-this-was-verified"></a>
## 验证环境

上述流程在 Hermes Agent v1.0.1、memtomem 0.7.13、Hermes 插件 0.1.28 和记忆提供程序 0.2.2 上运行过，使用 `mm init --preset minimal`（仅关键词搜索）。模型为本地 Ollama 上的 `qwen3.8:27b-mlx`。对发送给模型的请求进行记录后，确认了以下几点：

- 第一个问题在插件默认设置下运行，模型的工具调用次数为 0。第二个问题在同一会话中以下述隐藏工具的设置运行。两次提问的请求正文中都有 `Recalled from memtomem` 内容块，且提供程序调试日志中的分块 ID 与已保存的记录一致。
- 用服务器命令相同、并设置了 `tools.include: []` 的 `mcp_servers.memtomem` 条目对模型隐藏全部 memtomem 工具后（`hermes mcp list` 显示 `0 selected`），召回仍然有效。提供程序使用的是 Hermes 的 MCP 连接，而不是模型工具。
- 同样隐藏工具但关闭提供程序时，新会话的请求中没有该内容块，回答也没有说出开关名称。
- 在启用镜像的会话中，Hermes 保存的条目能通过 `mm search` 找到，来源为 `hermes-mirror/<profile hash>/memory.md`。

本演示不涉及自动记录对话（召回不写入任何内容）、项目工作流（插件的服务器在项目之外启动）或跨机器同步。未能在默认的 300 毫秒内完成的搜索，不会为该轮添加任何内容。设置和限制见[记忆提供程序一节](/zh-cn/guides/connect-ai-client/#per-turn-recall-memory-provider)。某一步失败时，请查看[故障排查](/zh-cn/guides/troubleshooting/)。

**下一步：**[跨会话记忆](/zh-cn/ltm/memory-persistence/)、[编码智能体场景](/zh-cn/use-cases/vibe-coding/)，或[通过 STM 处理较长的工具输出](/zh-cn/use-cases/large-tool-output/)。
