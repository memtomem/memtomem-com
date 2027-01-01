---
title: 压缩策略
description: 介绍 10 种压缩策略、自动选择策略的规则，以及如何根据查询分配可用的字符数或 token 数。
---

> 第一次接触？请先阅读 [STM 概览](/zh-cn/stm/overview/)，了解完整流程。

经由 STM 的每个 MCP 工具响应，在到达智能体之前都会经过压缩检查。直接调用上游会绕过 STM。经由 STM 的响应超出所配置的预算时，STM 会按内容类型选择方法进行压缩。

**例外：带注解的多文本块响应**。成功（非 `isError`）的响应包含多个文本块，且其中任何一个带有元数据（`annotations` 或 `_meta`）时，STM 会保留各块的边界，而不是把整个响应当作一个字符串压缩。每个文本块单独清理，原始文本以 `max_upstream_chars` 为上限，清理后的文本截短到该工具的字符预算（`max_result_chars`；设置了 token 预算时为 `max_result_tokens`），且不应用保留下限。块元数据、非文本内容、`structuredContent` 和 `_meta` 都会保留，响应不经压缩、记忆提示或缓存直接返回（指标中的策略为 `none→metadata_bypass`）。要接收更多内容，请提高该工具的预算；如果 `max_upstream_chars` 的限制更低，也要一并提高。在[结构化传递](#structured-chunk-delivery)下，带有上游 `structuredContent` 或非文本内容的成功响应也走同一条路径。

自 0.8.1 起，在 `legacy` 传递下，如果响应只有文本块、所有块的 `annotations` 相同，且没有 `_meta` 和 `structuredContent`，则不适用此例外。STM 会合并这些块，并照常进行压缩、记忆提示和缓存。

对于返回 `str` 的工具，Python MCP SDK 会把文本复制到 `structuredContent.result`。自 0.8.1 起，`legacy` 传递也会把压缩后的文本放入该副本，因此完整正文不会再次到达智能体。这类响应不会缓存。如果工具的输出 schema 不是 SDK 的默认形式，或压缩后的文本并没有更短，则保留上游文本；全部条件见[上游指南](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/compression.md#the-sdks-text-copy-in-structuredcontent)。要让某个工具的文本保持不变，请为它设置 `compression: none`。

memtomem-stm 会按内容类型自动压缩 MCP 工具响应，以节省 token。它共提供 10 种策略：8 种针对内容类型的压缩器，加上 `auto` 选择器和 `none` 直通，在保留智能体所需信息的同时缩减响应。如果不确定选哪种，请保持 `auto`，它会从即时响应类策略中为每个响应选择合适的压缩器。STM 各页面描述的是默认的 `legacy` 传递方式；实验性的结构化格式见[结构化分块传递](#structured-chunk-delivery)。

<a id="compression-strategies"></a>
## 压缩策略

| 策略 | 适用内容 | 行为 |
|---|---|---|
| **truncate** | 短文本 | 按长度截断（默认的回退方式） |
| **hybrid** | Markdown | 保留结构 + 缩略次要章节 |
| **selective** | 大型结构化数据 | 分两步：先返回 TOC，再按需取得选中的章节 |
| **progressive** | 大型内容 | 按游标依次传递所保留的来源 |
| **extract_fields** | JSON 字典 | 保留顶层结构和有代表性的嵌套值（自 0.8.4 起，省略的字符串显示为 `"..."`） |
| **schema_pruning** | JSON 数组 | 保留结构的递归采样 |
| **skeleton** | API 文档 | 保留标题和各节开头的内容行 |
| **llm_summary** | 复杂文本 | 由 LLM 生成摘要（OpenAI/Anthropic/Ollama），有超时限制（默认 60s） |
| **auto** | 所有类型 | 分析内容并自动选择最合适的策略 |
| **none** | — | 不压缩，原样传递 |

在 `selective` 的 TOC 中，每个 Markdown 章节都保留其标题行。标题遵循 Markdown 规则：代码围栏内的 `#` 行不是标题，标题最多可以缩进三个空格，结尾的 `#` 序列不属于键（`## Title ##` 的键为 `Title`）。JSON TOC 条目会报告每个值的实际类型，例如 `number`、`boolean` 或 `null`。

<a id="auto-selection-logic"></a>
## 自动选择逻辑

`auto` 策略（默认）会分析内容，选出最合适的策略：

| 内容类型 | 选择的策略 |
|---|---|
| 已在预算之内 | `none` |
| 大型 JSON 数组，或包含大型数组的字典 | `schema_pruning` |
| 嵌套的 JSON 字典 | `extract_fields` |
| 包含 HTTP 端点的 API 文档 | `skeleton` |
| 大型结构化 Markdown / 代码较多的文本 | `hybrid` |
| 其他文本或简单 JSON | `truncate` |

`selective`、`progressive` 和 `llm_summary` 只能自行启用。它们会改变交互方式或增加外部延迟，因此 `auto` 不会选择它们。

嵌套超过 512 层的 JSON 不按 JSON 处理。识别 JSON 的压缩路径会回退到文本处理，因此这类响应会像其他文本一样压缩，而不会让调用失败。

<a id="query-aware-budget-allocation"></a>
## 根据查询分配预算

压缩时会考虑智能体当前的查询，让相关章节获得更多 token 预算。`selective` / `hybrid` / `schema_pruning` / `skeleton` 策略还会按与当前查询的 BM25 相关性为目录条目排序。这里使用的确定性 BM25 分数会由选择遥测记录下来，供离线分析（见[配置](/zh-cn/stm/configuration/)）。

预算可以用 `max_result_chars` 或 `max_result_tokens` 表示。token 预算使用 `chars_per_token` 和 `token_estimation_mode`（`static` 或能识别 Unicode 的 `unicode`），`consumer_model` 和 `context_budget_ratio` 则可以根据接收模型的上下文窗口限制结果。按上游和按工具设置的值会覆盖代理的默认值。

<a id="json-safety"></a>
## JSON 安全

识别 JSON 的各层级会在压缩后重新序列化为严格的 JSON。`NaN`、`Infinity` 和 `-Infinity` 等非有限值会在输出 JSON 之前映射为 `null`，因此下游解析器不会收到 Python 扩展标记。随着预算缩小，JSON 各层级会逐级精简。在 legacy 传递下，文档说明的例外是单独使用的 `selective`：它会先缩短每个条目的预览，但在章节数非常多时，即使预览为零，TOC 外层结构仍可能超出预算，因为去除条目会破坏选择约定。

<a id="zero-information-loss-progressive-delivery"></a>

<a id="progressive-delivery"></a>
## progressive 传递

`progressive` 策略依次传递所保留的内容，并受下述恢复边界的限制：

1. 第一个响应传递目录（TOC）和第一个分块
2. 智能体调用 `stm_proxy_read_more(key, offset)` → 按游标传递后续分块
3. 可以依次查看完整内容

使用 legacy 格式时，每个 progressive 分块都以标准页脚 `\n---\n[progressive: chars=<n>]` 结尾，智能体必须以完整的 `PROGRESSIVE_FOOTER_TOKEN` 字符串（由 `memtomem_stm.proxy.progressive` 导出）作为分隔符。如果只用 `\n---\n` 分隔，当内容包含 Markdown 分隔线或 YAML 围栏时，可能丢失部分字节，且不会收到警告。

progressive 传递中每个响应的后续读取率和覆盖率，以及主存储失败时降级为直通的情况，由 `stm_admin(action="progressive_stats")` 报告（见 [MCP 工具](/zh-cn/stm/mcp-tools/)）。[`mms stats`](/zh-cn/stm/cli/#mms-stats) 从磁盘读取同样的遥测，并增加 **Progressive delivery** 部分，比较产生的字符数与实际传递的字符数（`--json`：`progressive`）。

响应缓存保留规范的 MCP 外层结构，包括 `content`、`structuredContent` 和 `_meta`。使用旧键结构的缓存会清空一次，而不会混用不同版本；升级到 0.8.5 或 0.8.6 时也会清空一次。上游结果如果只是引用了 STM 的 progressive 页脚（`\n---\n[progressive: chars=`），仍会缓存，除非其中还带有 `stm_proxy_read_more(key="…")` 调用。

<a id="structured-chunk-delivery"></a>
## 结构化分块传递

:::caution[实验性]
结构化分块传递（`delivery_format: "structured"`）自 0.7.0 起处于实验阶段，默认关闭。它可以使用并经过测试，但实际使用还不够多，行为尚未定型，因此这里的变动可能会比默认的 `legacy` 传递更大。
:::

可以在全局（`MEMTOMEM_STM_PROXY__DELIVERY_FORMAT`）、某个上游或某个 `tool_overrides` 条目中设置 `delivery_format: "structured"`，以最接近的设置为准。progressive、selective 或 hybrid 的键会保持其发布时的格式；后续读取工具可以在每次调用时用 `response_format`（`legacy` 或 `structured`）覆盖。

- **载荷**：对于符合条件的纯文本响应，STM 会在文本块中放入带版本的 JSON 外层结构；后续读取则同时在文本和 `structuredContent` 中返回它。请从 `stm.payload` 读取内容和控制字段。对于 progressive 读取，请按原样连接各个 `content` 字段，并把每次的 `next_offset` 不加修改地传回；上述页脚规则只适用于 legacy 传递，正文文本中可能包含页脚标记。偏移量和限制以 Unicode 码点计。
- **原生载荷**：带有上游 `structuredContent` 或非文本内容的成功（非 `isError`）响应会原样保留这些内容。每个文本块单独清理，文本总量以该工具的字符预算为上限；该响应跳过压缩、记忆提示、索引和缓存，也没有后续读取键。
- **预算**：字符预算涵盖序列化后的 MCP 结果，包括 JSON 转义；后续读取时还包括两种表示形式。可选的记忆提示和索引补充内容在这项检查之后加入，因此最终结果可能更大。`selective` 和 `hybrid` 对直通响应也应用这一序列化结果预算（返回 TOC、progressive 传递或 `budget_exceeded`，而不会返回超出预算的成功结果）。无法容纳全部键的 TOC 会回退到 progressive 传递；预算小到连一个字符的内容都无法传递时，返回 `budget_exceeded`。如果待选存储失败，`selective` 和 `hybrid` 会降级为更短、符合预算的截断结果或 `budget_exceeded`；`progressive` 会降级为考虑边界的截断结果，且没有后续读取键（都无法容纳时为 `budget_exceeded`），而不是全文直通；`legacy` 传递保持不变。结构化的 selective 和 TOC 模式的 hybrid 传递不会为了满足 `retention_floor` 而放宽预算，因为它们的键能让来源保持可取回。
- **选择**：选中的章节不会被截断；如果所选的键超出已保存的预算，请减少键的数量，或使用 `response_format: "legacy"`。
- **记忆提示**：记忆位于 `stm.supplements.surfacing` 而不是响应文本中，因此包括 `prepend` 在内的所有 `injection_mode` 都可以使用。
- **缓存与统计**：响应缓存的键包含传递格式。`mms stats` 在单独的 `Structured delivery:` 行报告结构化调用（`--json`：`compression.structured_delivery`），计算 legacy 模式的节省比例和调优器的保留率时，都会排除这些调用。

外层结构的字段和错误代码见上游的[结构化分块传递参考](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/compression.md#structured-chunk-delivery)。

<a id="fallback-ladder"></a>
## 回退层级

保留下限（`MEMTOMEM_STM_PROXY__MIN_RESULT_RETENTION`，默认 `0.65`）用于防止过度压缩。输出低于下限时，会自动启用三级回退：

```
progressive → hybrid → truncate
```

每一级都会检查下限，满足时就使用该策略的输出。如果按工具设置的 `max_result_chars` 会让丢弃的内容超出下限允许的范围，则在截断之前把字符预算提高到 `len(response) * min_result_retention`。

- **最小值的舍入**：最小值向上取整到整个字符，并传给纯文本截断。截断只在达到或超过该值的位置选择句子或单词边界，否则在预算处截断。这适用于 `truncate` 策略、未配置 LLM 的 `llm_summary`、schema-pruning 和 skeleton 的纯文本回退、存储错误时的降级，以及最后的截断层级。
  - 以前，截断后的纯文本哪怕只比下限少几个字符，也会改用 progressive 传递。现在会调整截断位置，一次返回满足最低保留要求的文本。
  - 仍然达不到下限的结果（例如结构性截断）与以前一样进入回退。
- **包含长字符串的 JSON 对象**：对于有两个或更多键的 JSON 对象，只要其余内容都能放入预算，`truncate` 就可以保留所有键，只截短顶层的长字符串。自 0.8.6 起，这也适用于包含嵌套对象或数组的对象，嵌套的值会完整保留；0.8.5 只适用于扁平对象。其他情况下，可能会按位置截断文本。确切规则见[上游指南](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/compression.md#truncate-on-a-json-object-with-long-strings)。
- **内容相同的 JSON**：自 0.8.5 起，如果低于下限的结果与原响应是相同的 JSON（例如只去掉了缩进或 `\uXXXX` 转义），则原样发送，不使用回退策略。
- **显式的 `retention_floor`**：工具的 `retention_floor` 覆盖服务器的设置，服务器的设置覆盖全局层级；`null` 表示继承，显式设为 `0` 表示该级别不使用下限。即使 `min_result_retention: 0`，显式的 `retention_floor` 也会生效（但不适用于上文带注解的多文本块例外）。例如，设为 `1.0` 的工具会完整保留内容，而不会截短到字符预算。

`llm_summary` 策略有自己的**超时保护**：在服务器或工具的 `llm` 配置块中，通过 `llm_timeout_seconds` 设置超时时间（默认 `60` 秒）。即使 LLM 端点响应缓慢或无响应，代理也不会一直等待；超时后 STM 回退到 `truncate`，智能体仍会收到长度受限的响应。如果摘要为空或只有空白，压缩器会回退到截断后的原文；该结果达到保留下限时记录为 `llm_summary→llm_empty_fallback`，否则与其他结果一样由保留保护替换（例如 `llm_summary→progressive_fallback`）。由于端点已经应答，空摘要不计为熔断器失败。Anthropic 响应会读取所有文本块，而不只是第一个。

<a id="compression-budget-tuning"></a>
## 调整压缩预算

智能体的反馈会自动调整各工具的压缩预算：

- 智能体报告**信息丢失** → 提高该工具的保留比例
- 智能体报告**响应过长** → 降低保留比例

这一反馈循环由 `stm_compression_feedback` 工具驱动；累积的反馈和各工具的调整可以通过 `stm_admin(action="compression_stats")` 查看（见 [MCP 工具](/zh-cn/stm/mcp-tools/)）。

<a id="recovery-boundaries"></a>
## 恢复边界

progressive 传递保留的是应用上游限制并清理后的来源，而不是原始响应不限大小的逐字节副本。待选内容默认保存在内存中，SQLite 持久化需要自行启用。使用 `pending_store: "sqlite"` 时，如果本应保存的 `selective`、`hybrid` 或 `progressive` 响应匹配 STM 的凭据模式，则不会写入 `pending_selections.db`：它会在不缓存的情况下，以考虑边界的截断结果（SELECTIVE/HYBRID，`truncate_on_sensitive`）或清理后的完整响应（PROGRESSIVE，`passthrough_on_sensitive`）返回。电子邮件地址不会触发此行为。条目按各自的 TTL 过期；`progressive.ttl_seconds: 0` 会立即过期，只传递第一个分块并附上过期说明。过期的 ID 会返回错误，不会自动重新从上游获取。重复原来的只读调用是另一项显式操作；不要仅仅为了取回内容而重放写入操作。

缓存键使用带长度前缀的键分帧和 Unicode 序列化，并把缓存的回复与上游的连接设置（URL、标头、传输方式、命令）绑定，因此编辑这些设置后不会再重放旧连接的回复；每一行的键都是用数据库旁的密钥文件计算的 HMAC（密钥文件路径为数据库路径加 `.key`，默认为 `proxy_cache.db.key`）。初始化时会丢弃旧的缓存行（保留指标和反馈），因此升级到 0.7.9 后，响应缓存和工具图查询缓存会清空一次；请重启正在运行的代理，避免旧版本的进程继续写入没有密钥的行。这不会删除 LTM 中的记忆。
