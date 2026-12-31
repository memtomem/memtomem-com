---
title: 自动附上相关记忆
description: 了解 STM 如何在每次工具调用时筛选相关记忆，以及如何根据反馈自动调整筛选条件。
---

memtomem-stm 根据经过代理的 MCP 工具调用，在 LTM 中查找相关记忆并**自动附在响应中**。这项功能称为记忆提示（surfacing）。智能体无需另行搜索。对于支持此功能的 Claude Code 内置工具，`mms hook` 会处理 `PostToolUse` 事件，通过 `additionalContext` 提供相关记忆。

:::note[仅关键词搜索的存储]
使用 Minimal [预设](/zh-cn/guides/installation/#preset-choice)的存储只支持关键词搜索。普通匹配结果的分数低于默认的 `min_score`，因此不会附在响应中。要使用默认阈值，请改用支持向量搜索的 English 或 Korean-optimized 预设。详见[分数过滤](#relevance-gating)。
:::

<a id="how-it-works"></a>
## 工作原理

智能体调用 MCP 工具时，STM 代理会运行以下流程：

```
Tool call → Size check → Context extraction → Relevance gate → LTM search → Result filtering → Inject into response
```

比 `min_response_chars` 短的响应会跳过记忆提示，除非调用带有显式的 `_context_query`；熔断器打开期间，所有调用也会跳过。相关性门控在调用 LTM 之前运行：它会跳过匹配 `exclude_tools` 或 `write_tool_patterns` 的工具、在 `context_tools` 中关闭的工具、超出速率限制的调用，以及与近期查询过于相似的查询（见[安全机制](#safety-mechanisms)）。结果过滤作用于 LTM 返回的内容。

不需要修改智能体代码，但调用必须经过 STM 或受支持的宿主钩子。直接调用上游 MCP 服务器会绕过 STM。对于 Claude Code 内置工具，请把 `mms hook --host claude` 注册为宿主钩子（见 [`mms hook`](/zh-cn/stm/cli/#mms-hook)）；它默认使用已预热的本地守护进程，因此重复的钩子调用不必每次承担 LTM 冷启动的开销。

| 调用方式 | 如何附上相关记忆 |
|---|---|
| 经由 `memtomem-stm` 的 MCP 服务器 | 注入代理响应 |
| 受支持的 Claude Code `PostToolUse` 事件 | `mms hook` → `additionalContext` |
| 直接调用上游 MCP 服务器 | 不附加记忆 |
| 上述路径之外的提供商原生记忆 | 不会自动读取或索引 |

<a id="5-level-context-extraction"></a>

<a id="context-extraction"></a>
## 上下文提取

STM 需要先有搜索查询，才能向 LTM 请求记忆。设置了按工具的查询模板时，以模板为准；否则使用智能体提供的非空 `_context_query`。两者都没有时，STM 会把调用参数中有用的值合并成一个查询；对于经代理的调用，如果仅靠参数达不到 `min_query_tokens`（默认 `3`），还会加入工具名称。仍低于该下限的查询会跳过记忆提示。因此，`fs__read_file(path=...)` 这类只有路径的调用也可能提供足够的搜索词。

| 步骤 | 来源 | 说明 |
|---|---|---|
| 1 | 针对工具的查询模板 | 与工具名称对应的预定义查询模式。设置了模板时，它是唯一的来源 |
| 2 | `_context_query` 参数 | 智能体传入的显式搜索查询 |
| 3 | 合并后的调用参数 | 把有用的参数值合并成一个查询。路径和搜索模式可以拆分成词（`/src/auth/jwt_handler.py` → `src auth jwt handler py`），较长的文本取其第一句，`query` 和 `name` 等键也接受较短的值。确切规则见[上游指南](https://github.com/memtomem/memtomem-stm/blob/v0.8.5/docs/surfacing.md#how-context-extraction-works) |
| 4 | 工具名称 | 参数词元少于 `min_query_tokens` 时加入（仅限经代理的调用） |

自 0.7.7 起，通过 `mms hook` 到达的 Claude Code 内置工具调用会跳过第 4 步。它们根据调用参数（路径和 shell 命令）构成查询，剩余词元少于 `min_query_tokens` 时跳过记忆提示。例外是只由路径参数词元构成的查询（例如单独的 `Read`），只需 `max(1, min_query_tokens - 1)` 个词元（默认 `3` 时为 `2`）：用内置 `Read` 读取 `tests/test_server_tools.py`（`server tools`）或 `/etc/hosts`（`etc hosts`）会进行记忆提示，读取 `CHANGELOG.md`（`CHANGELOG`）则不会。规则见[上游指南](https://github.com/memtomem/memtomem-stm/blob/v0.8.5/docs/surfacing.md#how-context-extraction-works)。

代理接受 `_context_query`，但只有在 `MEMTOMEM_STM_PROXY__ADVERTISE_CONTEXT_QUERY=true` 时，才会把它加入公开的上游工具结构。默认为 `false`，因此不会要求普通智能体生成这个私有提示。

<a id="relevance-gating"></a>

<a id="result-filtering"></a>
## 结果过滤

通过[相关性门控](#how-it-works)后，STM 会搜索 LTM 并过滤返回的内容：

1. **LTM 搜索** — 用混合检索查找候选记忆。为了保持低延迟，记忆提示默认要求 Core 跳过重排序阶段（`MEMTOMEM_STM_SURFACING__RERANK=false`）。`true` 要求使用 Core 所配置的重排序器；`none` 不发送任何要求，由 Core 自身的配置决定。该值只发送给声明支持按次重排序的 Core；较旧的 Core 遵循自己的配置。
2. **分数过滤** — 去除低于 `min_score` 的结果，这是 RRF 尺度上的阈值。当 `scale_gated_min_score=true`（默认）时，如果 Core 报告的 `score_scale` 是已知的非 RRF 尺度（例如重排序器分数），则不对该批结果应用全局或自动调优的 `min_score`，因为 RRF 阈值在该尺度上没有意义；检索到的记忆数量仍受 `max_results` 限制。按工具设置的 `context_tools.<tool>.min_score` 始终适用。`score_scale` 缺失或无法识别时，保留该过滤。分数本身不会重新换算。

   在 Core 的默认 RRF 设置下，每个结果列表给单条结果增加的分数最多为 `1/61`（约 0.0164），低于默认的 `0.017`，因此通常只有关键词搜索和向量搜索都找到的结果才能通过筛选。Minimal 预设的存储没有嵌入，常规搜索结果只来自一个关键词列表，分数达不到阈值。要使用记忆提示，请改用 English 或 Korean-optimized 预设。已有存储还需要重建向量（见 [`mm init`](/zh-cn/ltm/cli/#mm-init)）；之后请重启 AI 客户端和正在运行的守护进程（见 [`mms daemon`](/zh-cn/stm/cli/#mms-daemon)），让它们采用新设置。也可以调低 [`min_score`](/zh-cn/stm/configuration/#surfacing-stage-3)，让分数达到该值的关键词命中通过。
3. **排除命名空间** — 去除命名空间匹配 `exclude_namespaces` 模式的检索结果。Pinned Context 不受影响。
4. **去重** — 防止会话内以及跨会话（7 天）重复

<a id="injection-modes"></a>
## 注入模式

`MEMTOMEM_STM_SURFACING__INJECTION_MODE` 控制如何把相关记忆放入响应。progressive 传递会把大响应拆成多个分块，后续的 `stm_proxy_read_more` 调用依赖连续的偏移量：

| 模式 | 行为 |
|---|---|
| `append`（默认） | 把记忆附在响应之后。保持 progressive 传递的偏移量不变，在后续读取路径上也能使用。 |
| `prepend` | 把记忆作为标头放在前面。在 legacy progressive 传递中会跳过，因为它会使 `stm_proxy_read_more` 的偏移量移位。 |
| `section` | 把记忆放在专门的章节中。在 progressive 后续读取时触发记忆提示。 |

在实验性的[结构化传递](/zh-cn/stm/compression/#structured-chunk-delivery)下，记忆位于单独的 `stm.supplements.surfacing` 字段，响应文本保持不变，因此包括 `prepend` 在内的所有模式都适用。

<a id="model-aware-defaults"></a>
## 随模型调整的默认值

STM 会根据智能体的上下文窗口大小自动调整以下默认值：

| 上下文窗口 | 压缩 | 注入大小 | 结果数量 |
|---|---|---|---|
| ≤ 32K | 高压缩 | 小 | 少 |
| 32K – 200K | 默认 | 中 | 默认 |
| > 200K | 低压缩 | 大 | 多 |

<a id="feedback-loop"></a>
## 反馈循环

提示区会标出每条记忆的相关性等级（`[weak]` / `[related]` / `[strong]`）。各提供商的原始分数不可直接比较，因此系统将 `[min_score, top]` 区间等分为三档。对于标记为 `rrf` 的结果，上限为 `sum(rrf_weights) / (rrf_k + 1)`，根据处理该次搜索的 Core 会话的 `runtime_profile` 计算。如果该配置信息缺失、无效或不是双分支（BM25 + 稠密）融合，或旧的守护进程没有提供该标记，则回退到 `2/61` 基准（约 0.033）。没有 `score_scale` 标记的结果（compact 格式、较旧的 Core），或标签无法被 STM 识别的结果，沿用 `[min_score, 1.0]` 区间。标记为已知非 RRF 尺度（例如重排序器 logits）的结果没有等级标签，因为这些分数不适用上述区间。在默认的[记忆块样式](#block-style)下，每条记忆还带有自己的 `memory_id`（反引号中的标识），智能体可以为整个事件评分，也可以逐条评分：

- 整个事件：`stm_surfacing_feedback(surfacing_id=..., rating="helpful")`
- 特定记忆：`stm_surfacing_feedback(surfacing_id=..., ratings=[{"memory_id": ..., "rating": "not_relevant"}])`

自动调优器根据智能体的评分，分别调整各个工具的相关性阈值。

- **helpful** → 保持或降低该工具的 `min_score`
- **partially_helpful** → 计为中性依据
- **not_relevant** → 提高 `min_score`（过滤更严格）
- **already_known** → 计为负面反馈，并用于本地降权和去重

上调后的 `min_score` 不会超过 `min(auto_tune_score_ceiling, max(batch reference, min_score))`，因此高于批次基准的已配置 `min_score` 会保留，不会降低。批次基准会向下舍入到 Core 发送分数时的精度：

- `rrf` 结果：其 `score_ceiling` 标记（没有有效标记时为 `2/61`），保留 4 位小数（`2/61` → `0.0327`）。
- 没有 `score_scale`，或标签无法被 STM 识别的结果：`2/61`，保留 2 位小数（`0.03`）。
- 空批次或只有固定内容的批次（没有检索到 LTM 记忆）不改变 `min_score`；已知的非 RRF 尺度不施加额外上限。

已保存的调整值不会改写：如果某个工具先前已调到上限之上，从下一次搜索起按上限过滤，而 `stm_admin(action="surfacing_stats")` 仍显示保存的值。这适用于代理；`hook.record_feedback_events` 开启时也适用于守护进程。

把单条记忆评为 `not_relevant` 或 `already_known`，会在下一次缓存命中时只让该条记忆失效，即只把这些记忆排除在注入之外，而不是排除整个事件。

<a id="block-style"></a>
## 记忆块样式

`MEMTOMEM_STM_SURFACING__BLOCK_STYLE`（0.8.4）设置记忆块除预览外还包含多少信息。默认的 `full` 会显示评分列表和每条记忆的 `memory_id`。`compact` 更短：

```
_surfacing_id: 0123456789abcdef_
> Rate: `stm_surfacing_feedback(surfacing_id='0123456789abcdef', rating='helpful')`

- **notes/auth_notes.md** [strong]: OAuth2 implementation uses PKCE flow...
```

- 用一行可复制的评分调用代替评分列表。记忆不带 ID，因此智能体为整个块评分。
- [按仓库限定搜索范围](#scoping-by-repository-and-namespace)时，来自已搜索命名空间的记忆不带命名空间标记。其他标记写作 `[ns:<namespace>]`。
- 以 YAML frontmatter 开头的记忆，从其 `description:` 行和正文生成预览。

该设置是守护进程指纹的一部分，因此请在钩子、守护进程以及共用它们的所有宿主中设置相同的值。

<a id="scoping-surfacing-per-upstream"></a>
## 按上游限定记忆提示

记忆提示默认适用于所有上游，但可以针对单个上游持久地关闭（或重新开启）。如果第三方服务器的调用从不匹配 LTM 记忆（只会增加延迟），或敏感上游的请求上下文不应成为 LTM 查询，这会很有用：

```bash
mms surfacing <server>          # show current state
mms surfacing <server> off      # disable surfacing for this upstream
mms surfacing <server> on       # re-enable
```

该设置以按上游的 `surfacing_enabled` 标志（默认 `true`）写入共用的代理配置（`stm_proxy.json`），因此通过这个 `mms` 代理的所有 MCP 客户端都使用相同的范围。运行中的代理会热加载该设置，无需重启；`mms list` 在 SURFACING 列中显示实际生效的状态。已关闭的上游的调用会在搜索 LTM 之前跳过，并在 `stm_admin(action="surfacing_stats")` 中计为正常跳过（`upstream_disabled`）。

如需按工具或用跨服务器的通配模式限定范围，请设置 `MEMTOMEM_STM_SURFACING__EXCLUDE_TOOLS`（匹配 `server__tool` 模式）。

<a id="scoping-by-repository-and-namespace"></a>
## 按仓库和命名空间限定范围

自 0.7.7 起，通过 `mms hook` 到达的 Claude Code 内置工具调用，只搜索宿主 `cwd` 所在仓库的范围。当 `project_scope_from_cwd` 开启（默认 `true`）且没有固定命名空间时，STM 只搜索以下命名空间，而不是全部：

- `claude:<slug>`：该仓库的每个 git 工作树以及 `cwd` 本身
- `shared:<repository directory name>`（名称包含 `,` 或 `*` 时不加入）
- `default`

只有当 Claude Code 为其中某个工作树建有项目目录时，该范围才适用；否则调用仍使用不限范围的搜索。`default_namespace` 或 `context_tools.<tool>.namespace` 优先。经代理的调用不限定范围。

`exclude_namespaces` 适用于所有调用，无论是否限定范围，也无论是钩子还是代理：命名空间匹配其中某个 fnmatch 模式的检索结果不会注入，来自该命名空间的上下文窗口相邻分块也不会注入。即使设为 `["*"]`，Pinned Context 也不受影响。默认值会去除 `claude-plans`（先前会话的计划）和 `codex`（另一个宿主的索引）。

```bash
# Inject plans and codex memories again, and search every namespace from hooks
export MEMTOMEM_STM_SURFACING__EXCLUDE_NAMESPACES='[]'
export MEMTOMEM_STM_SURFACING__PROJECT_SCOPE_FROM_CWD=false
```

<a id="safety-mechanisms"></a>
## 安全机制

STM 采用以下措施保护隐私并保证记忆提示功能稳定运行。

- **熔断器**（三种状态：closed / open / half-open） — 连续失败 `circuit_max_failures` 次（默认 `3`）后打开，经过 `circuit_reset_seconds`（默认 `60s`）后转为半开。格式错误的 LTM 响应计为失败：`{}`、没有 `results` 的回复、结构不对的条目，或只有空白的回复（`{"results": []}` 是正常的空结果）
- **记忆提示超时** — 每次调用的硬性上限为 `3s`。如果调用到达时 LTM 连接仍在启动，会在该时限内等待，然后使用所连接的 Core 支持的上下文组合方式
- **速率限制** — 所有工具合计上限为 `15 calls / minute`
- **跳过写入工具** — 跳过名称（单独或以 `server__tool` 形式）匹配 `write_tool_patterns` 的工具，用于有副作用的工具（写入、删除文件）
- **跳过敏感查询** — 查询匹配凭据或电子邮件模式的调用（包括紧邻韩文、假名、汉字或带重音拉丁字母的凭据，以及后接助词的电子邮件地址）会在访问 LTM 之前跳过记忆提示（`surfacing_stats` 中的 `sensitive_query`，不进行摘要搜索）。查询来自 `query_template` 或参数时，会先检查原始参数（以及服务器、工具和模板字符串）；对于没有模板的工具，智能体提供的查询（`context_query` / `_context_query`）按原样使用，通过检查后仍可附上相关记忆。被跳过的调用不提供任何内容（包括 Pinned Context），不写入 `surfacing_events` 行，不触发 webhook，也没有关闭开关
- **查询冷却** — 提取的查询与最近 5 秒内出现过的查询的 Jaccard 相似度 `> 0.95` 时，跳过记忆提示
- **跨会话去重** — 默认 TTL 为 `604800s`（7 天），由 `MEMTOMEM_STM_SURFACING__DEDUP_TTL_SECONDS` 设置
- **注入大小上限** — 默认每次注入 `3000 chars`
- **本地反馈降权** — 多次被评为 `not_relevant` 或 `already_known` 的记忆，一旦达到 `feedback_demotion_negative_threshold`（默认 `3` 个不同事件），就会在注入之前过滤掉
- **查询文本隐私** — `query_retention_days` 默认在 30 天后清除持久化的原始查询文本；`persist_query_text=false` 则保存使用反馈数据库的密钥计算的 `hmac-sha256:` 摘要，而不保存原始查询（0.7.9 之前写入的行保留 `sha256:`，两种摘要不能相互比较）
- **机会日志** — 带有反馈跟踪器的引擎（守护进程，以及开启 `feedback_enabled` 的代理）会为每次进入记忆提示流程的调用写入一行 `surfacing_opportunities`：结束方式、参数的形态（参数个数、路径深度，以及常见文件类型的扩展名）和所提取查询的摘要。不保存任何参数键或值。每行约 320 字节，并按 `stats_retention_days` 删除；可以用 `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_ENABLED=false` 关闭，或用 `opportunities_sample_rate` 只保留一部分（分入对照组的调用始终保留）
- **调用标识符** — 钩子把宿主的 `session_id`、`cwd`、`tool_use_id` 和 `agent_id` 传给守护进程，从不写入日志。`surfacing_events` 行保存 `tool_use_id`、`host_session_id` 和 `host_agent_id`，从不保存 `cwd`。对于已提供的记忆，只记录其来源路径和预览文本的带密钥哈希值，每次安装使用独立的密钥
- **对照组** — `holdout_rate` 高于默认的 `0.0` 时，系统会从经过守护进程且符合记忆提示条件的 Claude Code 钩子调用中随机选取一部分作为对照组，用于评估提示效果。对照组只记录调用，原样返回工具响应，不附加记忆。通过代理转发的调用不参与分组

<a id="ltm-transport"></a>
## LTM 传输

STM 通过 MCP 与 LTM 通信。默认传输方式会以 stdio 启动 `memtomem-server`，也可以通过 `sse` 或 `streamable_http` 连接到长期运行的 LTM 服务：

```bash
export MEMTOMEM_STM_SURFACING__LTM_MCP_TRANSPORT=streamable_http
export MEMTOMEM_STM_SURFACING__LTM_MCP_URL=https://ltm.example/mcp
export MEMTOMEM_STM_SURFACING__LTM_MCP_HEADERS='{"Authorization":"Bearer ..."}'
```

LTM 响应由记忆提示引擎直接使用，不经过代理的压缩和缓存流程。

STM 通过请求 `_meta` 中的 `com.memtomem/trace_id` 把追踪 ID 发送给 LTM 和上游服务器（自 0.8.3 起；更早的版本通过 `_trace_id` 参数发送）。

记忆提示和 progressive 传递路径中贯穿同一个 `trace_id`，因此可以在 Langfuse（或任何 OpenTelemetry 风格的追踪工具）中把后续读取与初始分块关联起来。

<a id="eligibility-and-observability"></a>
## 适用条件与可观测性

自动长度检查使用压缩之前、清理之后的来源：默认少于 5,000 个字符时跳过记忆提示。显式的 `_context_query` 只绕过这项长度检查，不会绕过已关闭的记忆提示、相关性阈值或后端可用性。要在工具结构中出现该查询参数，需要自行启用。

可观测性工具默认隐藏。请在 MCP 子进程的环境中设置 `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS=true`，然后重新连接。即使汇总统计已保存，也不能据此判断每次调用的追踪记录是否已导出。要向 Langfuse 或 OTLP 导出数据，需要分别启用相应的选项。
