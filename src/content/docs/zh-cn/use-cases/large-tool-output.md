---
title: 只读取长 MCP 响应中需要的章节，并附上相关决定
description: "面向 STM 用户的合成运维手册演练：18,000 个字符的工具响应以目录形式返回，只取需要的章节，相关的过往决定会自动附上。"
---

**适合**：已在使用 MCP 服务器的智能体用户。**形式**：设置命令、一个简短的示例 MCP 服务器和两次工具调用。

<a id="the-problem"></a>
## 问题

文档搜索类 MCP 工具会返回一整页运维手册。在 18,000 个字符中，你只需要末尾的回滚步骤这一节，其余内容却同样占用上下文。上个月做出的决定“回滚之前先暂停账本导出”并不在手册里，只存在于 memtomem 中，因此智能体如果不另行搜索，就会遗漏它。

memtomem-stm（STM）是位于 MCP 服务器和智能体之间的代理。对于使用 `selective` 压缩的服务器，它会把长响应转换成目录（TOC），然后只发送智能体选中的章节。当响应足够长时，它还会在 memtomem（LTM）中查找与该工具调用相关的记忆，并附在末尾，这称为主动呈现（surfacing）。

这是**合成演示**，不是客户评价，也不是经过测量的 token 节省结论。

<a id="the-working-example"></a>
## 操作示例

1. 完成[快速上手](/zh-cn/guides/quickstart/)，但初始化时用 `mm init --preset english --non-interactive --mcp skip` 代替其中的 Minimal 预设。各预设的比较见[选择预设](/zh-cn/guides/installation/#preset-choice)。在验证运行中，仅关键词搜索的 Minimal 预设对最相关的结果也只给出 0.0164 分，低于主动呈现的默认阈值（`min_score` 0.017），因此没有附上任何内容。如果要更改已用 Minimal 创建的存储，请先阅读[安装](/zh-cn/guides/installation/)。
2. 按照[把 STM 接入 MCP 服务器](/zh-cn/stm/first-proxy/)安装 STM，并注册到 AI 客户端。该指南把带有 LTM 警告的运行也算作成功，但本场景需要 LTM 链接，请用 `mms health` 确认。该命令使用 CLI 的设置和环境运行，因此还要检查客户端启动 STM 时的 `PATH`、LTM 命令和存储是否与之一致。连接选项见 [LTM 传输](/zh-cn/stm/surfacing/#ltm-transport)。
3. 把下面的示例服务器保存为 `docs_fixture.py`。这就是验证时使用的服务器：它只有一个只读工具，把八个章节的运维手册作为单个 Markdown 文本块返回，并在最后一节的末尾放置一个标记。

   ```python
   """Read-only MCP server that returns one long Markdown runbook (needs mcp>=2)."""
   from mcp.server.mcpserver import MCPServer
   from mcp.types import ToolAnnotations

   mcp = MCPServer("docs-fixture")
   SECTIONS = ["Service overview", "Ownership and escalation", "Dashboards", "Deploy procedure",
               "Scaling", "Known alerts", "Data retention", "Rollback procedure"]


   def section(title: str) -> str:
       steps = " ".join(f"{title}, step {i}: record the owner, the expected duration and the "
                        f"dashboard to watch before moving on." for i in range(1, 21))
       last = " Last step: roll back with the gate ROLLBACK_GATE_TERN58." if title == SECTIONS[-1] else ""
       return f"## {title}\n\n{steps}{last}\n"


   @mcp.tool(annotations=ToolAnnotations(read_only_hint=True), structured_output=False)
   def search_docs(query: str) -> str:
       """Search the operations docs and return the best-matching page in full."""
       return "# Billing service runbook\n\n" + "\n".join(section(t) for t in SECTIONS)


   if __name__ == "__main__":
       mcp.run()
   ```

   用该文件的绝对路径，以 `selective` 压缩方式把它添加到 STM：

   ```bash
   mms add docs --command uv --args "run --no-project --with mcp==2.3.0 python '/ABSOLUTE/PATH/docs_fixture.py'" --prefix docs --compression selective --validate
   ```

   如果改用你自己的服务器，它必须像示例一样以文本形式返回较长的 Markdown 页面。响应包含多个文本块，且其中任何一个带有 `annotations` 或 `_meta` 时，会跳过压缩和主动呈现。Python MCP SDK 默认会为返回 `str` 的工具在 `structuredContent` 中附上正文副本（上文的 `structured_output=False` 就是为了避免这一点）；在默认的传递格式下，该副本仍会与 TOC 一起到达智能体。

   STM 在启动时连接新添加的上游服务器，因此添加之后请重启 AI 客户端。

4. 把相关的决定保存到 memtomem：

   ```bash
   mm add "Billing rollback decision: before rolling back the billing service, pause the nightly ledger export with EXPORT_PAUSE_PLOVER5. Reason: a rollback during an export produced duplicate invoices in October." --title "Billing rollback decision" --tags decision,billing
   ```

5. 让智能体以 `query="billing rollback"` 调用 `docs__search_docs`。

使用你自己的服务器时，请选用其实际响应中的章节标题，并保存一项与工具调用的查询相符的决定。主动呈现的查询由工具参数构成，而不是由响应正文构成。

第一个响应不是正文，而是目录。每个章节都有标题（`key`）、大小和开头部分的预览：

```text
{"type": "toc", "selection_key": "592ced31231646cf", "total_chars": 17875, "ttl_seconds_remaining": 300,
 "entries": [{"key": "Service overview", "size": 2253, ...}, ..., {"key": "Rollback procedure", "size": 2350, ...}],
 "hint": "Call stm_proxy_select_chunks(key='592ced31231646cf', sections=[...]) to retrieve."}
```

目录下方会以 `<surfaced-memories>` 块附上已保存的决定：

```text
<surfaced-memories>
## Relevant Memories
...
- **memories/2026-12-11.md** [default] `9e71e01c-...` [weak]: Billing rollback decision: before rolling back the billing service, pause the nightly ledger export ...
</surfaced-memories>
```

智能体按照 TOC 的 `hint` 调用 `stm_proxy_select_chunks(key="592ced31231646cf", sections=["Rollback procedure"])`，只会收到回滚这一节。请使用你自己的 TOC 返回的 `selection_key`。默认情况下，选择键只保存在内存中，在同一个 STM 进程内默认有效 300 秒，每次成功选择都会续期。

<a id="when-each-part-applies"></a>
## 各部分何时生效

- **压缩**：清理后的响应在字符预算之内时（默认最多 16,000 个字符），不会转换成 TOC。
- **主动呈现**：默认只有清理后的响应不少于 5,000 个字符时（`min_response_chars`），才会自动尝试。智能体显式传入 `_context_query` 参数时，只跳过这项长度检查。搜索查询来自 `query` 或 `path` 等工具参数；默认少于 3 个词时（`min_query_tokens`），会加入工具名称中的词。示例中的 `billing rollback` 会加上 `search docs`。如果查询仍然太短，则不进行搜索。已经附上的记忆，在跨会话去重窗口内（默认 7 天）不会再次附上。
- **缓存**：带有后续调用所需键的响应（例如目录）不会缓存。以相同参数重复的简短只读调用可以由缓存提供。

全部设置见[压缩策略](/zh-cn/stm/compression/)和[主动呈现相关记忆](/zh-cn/stm/surfacing/)。对于没有章节结构、需要按顺序阅读的长文本，请参阅 `progressive` 传递方式，它使用基于偏移量的 `stm_proxy_read_more`。

<a id="what-counts-as-success"></a>
## 怎样才算成功？

- 第一个响应是 `"type": "toc"` 目录而不是正文，且完整的 MCP 结果（包括 `structuredContent`）不包含最后一节预览之后的内容（示例服务器中为 `ROLLBACK_GATE_TERN58`）。
- 其下方的 `<surfaced-memories>` 块包含已保存的决定。
- `stm_proxy_select_chunks` 的响应包含所选章节的正文。
- 在 `mms stats` 中，该工具所在行压缩后的字符数（`COMP`）少于压缩前（`ORIG`）。`COMP` 只统计第一个响应，且不含附上的记忆块。

<a id="where-this-was-verified"></a>
## 验证环境

上述流程在 memtomem-stm 0.7.10 和 memtomem 0.7.13（English 预设）上运行过，使用的是上文的一项决定和示例服务器。工具调用由 MCP 客户端脚本发出，而不是 LLM 智能体。下表统计的是文本块的字符数。

| 步骤 | 字符数 |
|---|---|
| 直接调用示例服务器的响应 | 17,876 |
| STM 传递的第一个响应（TOC 1,740 + 附上的记忆块） | 2,536 |
| 用 `stm_proxy_select_chunks` 取得的回滚章节 | 2,350 |

- `ROLLBACK_GATE_TERN58` 没有出现在第一个完整的 MCP 结果中，只出现在选择响应中。附上的记忆块中的分块 ID 与已保存的决定一致。
- 在更早的运行中，保持 Python MCP SDK（`mcp` 2.3.0）默认设置的服务器还会在 `structuredContent` 中放入正文副本；STM 只把文本块转换成了 TOC，并原样传递了该副本。
- 同一存储改用 Minimal 预设（仅关键词搜索）时，STM 跳过了主动呈现（`no_results_score`）。
- 在更早的一次运行中，另外加入了一个简短的状态工具，第二次调用由缓存提供，而 TOC 响应没有缓存（`stm_admin` 的 `proxy_stats`：`Cache hits: 1`、`Unstorable: 1`）。

本演示并不证明实际工作中能节省多少 token，也不证明智能体总能选对章节，或所呈现的记忆总是相关。某一步失败时，请查看[故障排查](/zh-cn/guides/troubleshooting/)。

**下一步**：[STM 概览](/zh-cn/stm/overview/)、[Hermes Agent 召回](/zh-cn/use-cases/hermes-agent/)，或[跨客户端共享记忆](/zh-cn/use-cases/shared-memory/)。
