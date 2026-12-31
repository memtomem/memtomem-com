---
title: 把 STM 接入 MCP 服务器
description: 先用内置示例验证 STM 代理，再让客户端通过 STM 调用自己的 MCP 服务器。查看调用记录后，恢复原来的注册配置。
---

**预计用时**：10–15 分钟

**目标**：通过 STM 调用一个工具，在已保存的统计数据中查到这次调用，并了解如何撤销更改。

<a id="is-stm-the-right-layer"></a>
## STM 适合当前需求吗？

如果已有 MCP 服务器，想要压缩或缓存响应，或在响应中自动附上 LTM 的相关记忆，可以使用 STM。仅保存和搜索长期记忆时，无需安装 STM。

记忆提示还取决于 LTM 存储的搜索方式。在默认设置下，来自 Minimal [预设](/zh-cn/guides/installation/#preset-choice)存储的普通关键词命中不会附在响应中，因此请使用 English 或 Korean-optimized 预设。见[分数过滤](/zh-cn/stm/surfacing/#relevance-gating)。

调用 `Read`、`Bash` 或 `apply_patch` 等客户端内置工具时，请求不会经过 MCP 代理。本指南使用 MCP 工具别名来验证代理能否正常转发请求。

<a id="1-install-and-run-the-local-demo"></a>
## 1. 安装并运行本地演示

```bash
python --version
uv tool install memtomem-stm
mms --version
mms try
```

`mms try` 会比较直接读取和通过 STM 读取同一个随附工具响应时，到达智能体的字符数，并检查两条路径是否都包含最终决定及其依据。它在本地运行，不需要网络、LTM 或客户端注册，也不更改任何配置。如果 `mms --version` 可用但没有 `try` 子命令，请用 `uv tool upgrade memtomem-stm` 升级。输出末尾附近的 `mms add --import` 是 `mms add --from-clients` 的别名，第 3 步会加上 `--validate` 运行它。其工作方式和输出示例见 [CLI 参考](/zh-cn/stm/cli/#mms-try)。

然后把随附的演示注册到 STM 代理：

```bash
mms init --demo --client auto
mms doctor
```

随附的演示结果确定、只读，且不需要 Node.js 或网络。`mms doctor` 以 0 退出即为成功，允许出现 WARN。LTM 警告只涉及记忆提示，与代理、压缩或缓存无关。

如果自动检测客户端没有注册 STM，请选择一种方式：

```bash
mms register --client claude
mms register --client codex
mms register --client auto
```

对于其他基于 JSON 的客户端，请使用安装了 `memtomem-stm` 的环境中的 Python 解释器（或复制 `mms register --client json` 写入的条目；`mms register` 写入 `<python> -P -m memtomem_stm`，避免 Python 把工作目录放到 `sys.path` 的最前面）：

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

注册后请重启客户端。

> **从 0.7.8 之前的版本升级（`GHSA-2p94-5932-5f3p`）**：升级会保留已有的宿主注册，请更新它们，让 Python 以 `-P` 启动（如果注册的是非默认的代理配置，还要传入 `--config <path>`）：在有 `.mcp.json` 的项目中运行 `mms register --client json --replace-registration`，Claude Code 用户范围运行 `mms register --client claude --replace-registration`，Codex 运行 `mms register --client codex --replace-registration`；手动编辑的宿主配置，请在 `args` 中把 `"-P"` 插入到 `"-m"` 之前。如果 `~/.memtomem/stm_proxy.json` 中还有旧的演示上游，请把 `upstream_servers.demo.args` 设为 `["-P", "-m", "memtomem_stm.demo_server"]`（`mms init --demo --resume` 不会更改已有条目）。然后退出 MCP 宿主，并在 macOS/Linux 上用 `mms daemon stop --all` 停止旧的守护进程（在 Windows 上，`--all` 不会向它们发送信号，请在任务管理器中结束旧的守护进程；如果 OTLP `endpoint` 未通过 0.7.8 的检查，请先修正，因为 `mms daemon` 会加载该配置）。

<a id="2-call-the-proxied-demo-tool"></a>
## 2. 调用经代理的演示工具

请向 AI 客户端提问：

```text
Use the memtomem-stm MCP tool demo__demo_search with topic="privacy".
Do not use a built-in file or shell tool.
```

客户端可能显示完整的组合名称 `mcp__memtomem-stm__demo__demo_search`。重要的是，该工具出现在 `memtomem-stm` 之下，并带有 `demo__` 前缀。

检查统计数据中是否记录了这次调用：

```bash
mms doctor
mms stats --source mcp
```

满足以下条件时，演示就完成了：

- `mms doctor` 以 0 退出；
- 客户端列出 `memtomem-stm` 和 `demo__demo_search`；
- 调用返回确定的隐私相关结果；
- `mms stats --source mcp` 中有这次 MCP 调用。

要在客户端中查看压缩效果，请让它读取更长的随附讨论串。在 STM 0.8.4 或更高版本中新运行的 `mms init --demo` 会应用与 `mms try` 相同的设置：客户端先收到目录，再收到它所请求的章节。

```text
Use the demo__demo_issue_thread tool: what was the final decision?
```

<a id="3-add-a-real-mcp-server"></a>
## 3. 添加真实的 MCP 服务器

最稳妥的方式是找出已有的客户端注册，再从中选择要导入的服务器：

```bash
mms add --from-clients --validate
mms list
mms doctor
```

除非你显式清理，否则导入不会改动原来的客户端注册。删除直连路径之前，请先验证 STM 路径。

新的 stdio 服务器可以直接注册。请使用较短的前缀，让客户端最终组合的名称不超过 MCP 的 64 字符限制：

```bash
mms add filesystem \
  --command npx \
  --args "-y @modelcontextprotocol/server-filesystem /ABSOLUTE/PROJECT/PATH" \
  --prefix fs \
  --validate
```

重启客户端，让它调用一个 `fs__...` 工具，然后再次查看 `mms stats --source mcp`。客户端可能把最终名称显示为 `mcp__<server>__<prefix>__<tool>`。

<a id="4-remove-the-duplicate-direct-path"></a>
## 4. 清理重复的直连路径

如果原来的 MCP 服务器和 STM 别名同时出现，请先预览再执行清理：

```bash
mms prune --all --dry-run
mms prune --all
```

清理后重启客户端，确认该工具只能通过 STM 前缀访问。

<a id="5-restore-the-original-registration"></a>
## 5. 恢复原来的注册

对于导入的服务器，请预览并执行反向操作：

```bash
mms eject SERVER_NAME --dry-run
mms eject SERVER_NAME
```

`mms eject` 会先恢复记录下来的宿主条目并加以验证，然后才删除 STM 条目。如果恢复失败，STM 条目会保留，服务器不会在没有提示的情况下丢失。

随附的演示在设置之前没有宿主条目，请改用普通的服务器删除命令把它从 STM 中移除：

```bash
mms remove demo
```

<a id="if-verification-fails"></a>
## 如果验证失败

- **客户端中没有 STM**：重新运行 `mms register --client ...`，然后重启客户端。
- **没有列出经代理的工具**：运行 `mms health --names`。它会报告连接状态，并列出因组合名称超过 64 个字符而省略的工具。
- **某个工具消失**：缩短 STM 服务器名称和上游前缀，最终组合的名称不能超过 64 个字符。
- **指标一直为空**：确认客户端调用的是 MCP 别名，而不是内置工具。
- **只有 LTM 记忆提示失败**：运行 `mms health`；即使可选的 LTM 链接不可用，代理也可以正常工作。如果链接正常，但 Minimal 预设的存储没有附上任何记忆，见[分数过滤](/zh-cn/stm/surfacing/#relevance-gating)。

<a id="next"></a>
## 下一步

- [STM 概览](/zh-cn/stm/overview/)
- [自动附上相关记忆](/zh-cn/stm/surfacing/)
- [压缩策略](/zh-cn/stm/compression/)
- [STM CLI 参考](/zh-cn/stm/cli/)
- [故障排查](/zh-cn/guides/troubleshooting/)
