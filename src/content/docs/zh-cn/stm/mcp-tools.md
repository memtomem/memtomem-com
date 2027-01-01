---
title: STM MCP 工具
description: STM 向模型提供 5 个工具。你还可以通过 stm_admin 执行 8 项监控和诊断操作，或按需启用生成候选记忆的工具。
---

想了解代理节省了多少、清除过期缓存或调整记忆提示的内容时，可以通过 MCP 使用 memtomem-stm 的**控制工具**。除了代理上游 MCP 工具之外，它还提供 **5** 个面向模型的工具、`stm_admin` 调度工具，以及需要自行启用的记忆提议工具 `stm_memory_propose`。

<a id="advertising-observability-tools"></a>
## 公开可观测性工具

五个面向模型的工具默认公开。可观测性和管理功能不是单独的工具，而是**同一个 `stm_admin` 调度工具上的八项操作**；在设置 `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS=true` 之前，该调度工具不会出现在 MCP 列表中。要公开 `stm_memory_propose`，请另行设置 `MEMTOMEM_STM_FORMATION__ENABLED=true`。是否公开只由这个标志决定；上游 LTM 是否支持先审核后保存的提议，则在调用时检查，不兼容的 Core 会返回 `{"ok": false, "reason": "formation_unsupported"}`。

| 类别 | 默认公开 | 启用标志后公开 |
|---|---|---|
| **面向模型（5）** | `stm_proxy_select_chunks`、`stm_proxy_read_more`、`stm_proxy_describe_tool`、`stm_surfacing_feedback`、`stm_compression_feedback` | — |
| **可观测性 / 管理（1 个工具，8 项操作）** | — | `stm_admin`（`MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS`） |
| **记忆提议（自行启用）** | — | `stm_memory_propose`（`MEMTOMEM_STM_FORMATION__ENABLED`） |

<a id="working-with-a-compressed-response"></a>
## 使用压缩后的响应

### `stm_proxy_select_chunks`

从先前调用返回的 `selective` / `hybrid` TOC 中选取特定章节。

| 参数 | 类型 | 必需 | 说明 |
|---|---|---|---|
| `key` | string | 是 | 先前响应中的 TOC 键 |
| `sections` | string[] | 是 | 要展开的 TOC 条目的确切键，不是内部分块 ID 或显示标签。没有与有效键匹配的条目时，结构化传递返回 `no_matching_sections`，legacy 传递返回列出可用键的消息 |
| `response_format` | string | 否 | `legacy` 或 `structured`（实验性）；省略时使用该键保存时的格式（见[结构化传递](/zh-cn/stm/compression/#structured-chunk-delivery)） |

### `stm_proxy_read_more`

读取 `progressive` 响应的下一个分块。

| 参数 | 类型 | 必需 | 说明 |
|---|---|---|---|
| `key` | string | 是 | progressive 响应的键 |
| `offset` | integer | 否 | 继续读取的字符偏移量（默认 `0`） |
| `limit` | integer | 否 | 本轮返回的字符数。在结构化传递下以 Unicode 码点计，并可能为了符合序列化结果的预算而缩短 |
| `response_format` | string | 否 | `legacy` 或 `structured`（实验性）；省略时使用该键保存时的格式 |

两个工具都声明了共用的 `ContinuationOutput` 输出结构。选择键的 TTL 只在选择成功时续期。

> 在 legacy 传递下，智能体应以规范的 `PROGRESSIVE_FOOTER_TOKEN`（`\n---\n[progressive: chars=`）作为分隔，而不是只用 `\n---\n`，后者会与 Markdown 分隔线或 YAML 围栏冲突。

### `stm_proxy_describe_tool`

分页读取已注册工具的完整元数据，不执行上游工具。当宿主的描述长度限制截断了智能体所看到的工具说明时，可以用它取回完整内容。请传入 STM 的 `{prefix}__{tool}` 名称，**不要**带宿主添加的 `mcp__server__` 前缀。

| 参数 | 类型 | 必需 | 说明 |
|---|---|---|---|
| `name` | string | 是 | STM 的 `{prefix}__{tool}` 名称 |
| `part` | string | 否 | `description`（默认；实际生效的说明，已应用覆盖设置）、`input_schema` 或 `upstream_description` |
| `offset` | integer | 否 | 继续读取的字符偏移量（默认 `0`） |
| `limit` | integer | 否 | 每页字符数，1–16000（默认 `4000`） |
| `generation` | string | 否 | 上一页返回的续读令牌 |

每一页都包含 `text`、`format`、`total_chars`、`generation` 和 `next_offset`。继续读取时，请使用相同的 `name`、`part` 和 `generation`，并把 `next_offset` 作为下一次的 `offset`；`next_offset` 为 null 表示读取完成，`generation` 发生变化则表示元数据已改变，请去掉 `generation`，从偏移量 `0` 重新开始。要取回参数说明和示例，请显式选择 `input_schema`：先连接各页的 `text`，再解析 JSON。`limit` 是上限而不是保证值，16384 字节的整体结果预算可能会缩短某一页。

`upstream_description` 返回被 `description_override` 替换的原文，只有当运维人员设置了 `MEMTOMEM_STM_PROXY__RECOVER_UPSTREAM_DESCRIPTION=true` 并配置了覆盖时才可用。它默认关闭：覆盖的目的就是决定模型看到什么说明，如果再把原文交还给同一个读者，覆盖就失去了意义。

<a id="feedback"></a>
## 反馈

### `stm_surfacing_feedback`

为附上的记忆评分，供自动调优器调整阈值。在默认的 `full` [记忆块样式](/zh-cn/stm/surfacing/#block-style)下，每条附上的记忆都有自己的 `memory_id`，因此可以逐条评分；标为 `not_relevant` 或 `already_known` 的记忆会在下一次记忆提示时失效，且只影响该条记忆。

| 参数 | 类型 | 必需 | 说明 |
|---|---|---|---|
| `surfacing_id` | string | 是 | 记忆提示页脚中的 ID |
| `rating` | string | 否 | `helpful` / `partially_helpful` / `not_relevant` / `already_known`（单次评分方式） |
| `memory_id` | string | 否 | 单次评分所针对的具体记忆 |
| `ratings` | object[] | 否 | 按记忆批量反馈，每项包含 `memory_id` 和 `rating`（不能与单次评分字段同时使用） |

### `stm_compression_feedback`

报告因压缩而缺失的信息。这些反馈用于改进后续压缩，无法恢复本轮缺失的内容。可用 `stm_admin(action="compression_stats")` 查看累计报告。

| 参数 | 类型 | 必需 | 说明 |
|---|---|---|---|
| `server` | string | 是 | 上游服务器名称 |
| `tool` | string | 是 | 上游工具名称，不是客户端一侧的 `prefix__tool` 名称；如果报告的工具没有在该代理中注册，会被拒绝 |
| `missing` | string | 是 | 智能体需要但没有得到的内容。被隐私筛查标记的文本会保存为 `[not stored: withheld by the privacy screen]`，回复中也会说明 |
| `kind` | string | 否 | 类别提示 |
| `trace_id` | string | 否 | Langfuse 追踪 ID（如有） |

<a id="observability-and-admin--stm_admin"></a>
## 可观测性与管理 — `stm_admin`

八项可观测性功能原先是八个单独的 MCP 工具，现在是同一个调度工具上的操作。因此启用可观测性后，在智能体的工具目录中只占一个位置，而不是八个。

| 参数 | 类型 | 必需 | 说明 |
|---|---|---|---|
| `action` | string | 是 | 操作名称；用 `help` 列出每项操作的参数 |
| `params` | object | 否 | 操作的参数，例如 `{"tool": "mem_search"}` |

对应的 CLI 命令是 `mms stats`、`mms health` 和 `mms tune`。

| 操作 | 参数 | 报告内容 |
|---|---|---|
| `proxy_stats` | — | token 节省量、缓存命中、各工具的调用历史；有实时样本时还有 `Stage latency` 行：每次调用的清理 + 压缩 + 记忆提示总时间的 p50/p95/p99，包含 LTM 查询，但不含上游获取时间。Core 的搜索提示只显示数量（`last: N hint(s)`），不显示文本。 |
| `proxy_health` | — | 上游连接状态和代理健康状况。对每个上游，报告**发现**了多少工具以及实际**公开**了多少，因此可以一眼看出资格过滤造成的差额。还会显示记忆提示熔断器的状态；启用外部工具图资格提供程序时，也显示其状态。`startup connect failed` 行和反馈数据库错误只显示异常类型（例如 `ConnectError`、`DatabaseError (SQLITE_CORRUPT)`），不显示消息。 |
| `proxy_cache_clear` | `server`、`tool` | 清除缓存。不带过滤条件时，同时清空 SQLite 响应缓存和内存中的记忆提示缓存；带过滤条件（`server` 和/或 `tool`）时只清除响应缓存，因为记忆提示缓存以查询哈希为键，没有服务器或工具维度。仅在启动时使用的工具图查询缓存不受影响。 |
| `surfacing_stats` | `tool`、`since`、`limit` | `events_total`、`distinct_tools`、`total_feedback`、各工具明细、评分分布、有用率 % 以及可配置的近期记录。`since` 是 ISO-8601 时间戳；`limit` 默认为 `10`，设为 `0` 时不显示近期记录。有可统计的内容时，还会加入 `Withheld:`（对照组事件，不计入上述数字）和 `Opportunities:`（已保存的机会记录行、本进程因采样而舍弃的数量，以及 `by decision` 明细）。正常跳过的原因包括 `empty_render`（没有可附加的记忆）、`sensitive_query`（查询或原始参数在访问 LTM 之前匹配了凭据或电子邮件模式）、`upstream_disabled` 和 `cancelled`（调用在做出决定之前取消）。健康判定把 `empty_render` 计为已完成的搜索，不计入 `cancelled`。STM 不认识的 `score_scale` 显示为 `unrecognized`；重排序器只显示为 `reranker reported`，不显示模型 ID。不在 STM 自身词汇表中的评分或决定计入 `other`。 |
| `selection_stats` | — | 工具选择与执行的遥测。需要 `proxy.selection_telemetry.enabled = true`，让代理写入 JSONL 日志；该操作把日志读回并汇总为：事件数、按排序器版本的选择数、按服务器和工具的选择数、执行成功/错误及延迟百分位数，以及资格硬过滤的拒绝原因统计。还会显示本进程写入路径的计数器（写入的事件 / 因采样舍弃 / 因脱敏丢弃 / 写入错误）。只汇总当前日志；会注明已轮转的备份，但不解析。 |
| `compression_stats` | `tool` | 各工具的压缩反馈数量。不符合 MCP 工具名语法的名称合并计入 `(unrecognized)`。 |
| `progressive_stats` | `tool` | 经 progressive 压缩的调用中，每个响应的后续读取率和覆盖率。每个初始分块和每次后续 `stm_proxy_read_more` 都是 `progressive_reads` 中的一行；汇总时按缓存键合并，因此有五次后续读取的响应与没有后续读取的响应权重相同。报告总读取数、总响应数、后续读取率、平均提供字符数、平均总字符数、平均覆盖率和各工具明细，以及主要的 `PROGRESSIVE` 存储路径失败并降级为不缓存的全文直通的次数，因此底层存储出现故障时不会毫无迹象。还会报告已记录的初始和后续载荷字符数，以及没有创建/后续标记的旧读取事件数；这些数量不含页脚和记忆提示的内容，重复读取会重复计算。 |
| `tuning_recommendations` | `since_hours`、`tool` | 根据近期反馈，给出各工具的自动调优建议。`since_hours` 默认为 `24.0`，且必须大于 0；`"inf"` 读取所有保留的行。空的 `tool` 不匹配任何工具；省略它则分析全部工具。 |

对于 STM 自身工具中可接受 `null` 的文本参数（例如 `tool`），传入的字符串会原样作为值使用，因此 `"tool": "null"` 表示名为 `null` 的工具。不指定值时，请省略该参数，或传入 JSON `null`。

<a id="proxied-upstream-tools"></a>
## 经代理的上游工具

已注册的上游 MCP 服务器的工具以 `{prefix}__{tool}` 的形式通过 STM 代理。例如：

```bash
mms add filesystem --command npx \
  --args "-y @modelcontextprotocol/server-filesystem ~/projects" \
  --prefix fs
# filesystem's read_file becomes fs__read_file
```

STM 不会一对一地公开所有上游工具，而是在公开时进行资格过滤。已断开连接的服务器的工具、元数据包含形似凭据字符串的工具，以及名称冲突的工具不会提供给智能体；`stm_admin(action="proxy_health")` 中发现数与公开数的对比会显示这一差额。名称不符合 MCP 工具名语法（`[A-Za-z0-9._-]`，1–128 个字符）的工具完全不会被代理，这与 64 字符的预算无关；`proxy_health` 会把它计为已发现，并为该服务器添加一行 `not proxied`。

经代理的工具的**标题**，即 MCP 工具选择界面（例如 Claude Code 的 `/mcp`）显示的 `annotations.title` 字段，会自动加上 `[{server}]` 前缀以标明来源：`filesystem` 服务器的 `Read file` 工具显示为 `[filesystem] Read file`。它与调用工具时使用的 `{prefix}__{tool}` 名称无关，并且只在上游工具提供 `annotations.title` 时适用。

智能体调用 `fs__read_file` 时，随附的代理会运行 **CLEAN → COMPRESS → SURFACE**，返回压缩后的响应和附上的记忆，不会把响应写回 LTM。例外是带注解的多文本块响应，以及在实验性的结构化传递方式下带有上游 `structuredContent` 或非文本内容的成功响应（见[压缩策略](/zh-cn/stm/compression/)）。

> 工作机制详见[自动附上相关记忆](/zh-cn/stm/surfacing/)和[压缩策略](/zh-cn/stm/compression/)。
