---
title: STM 环境变量
description: memtomem-stm（STM）的全部环境变量及默认值，以及 MEMTOMEM_STM_ 前缀、双下划线嵌套和解析顺序。
---

memtomem-stm（STM）使用 [pydantic-settings](https://docs.pydantic.dev/latest/concepts/pydantic_settings/)，采用 `env_prefix` + `env_nested_delimiter="__"`。**嵌套设置使用双下划线**：应写 `MEMTOMEM_STM_PROXY__CACHE__ENABLED`，而不是 `MEMTOMEM_STM_PROXY_CACHE_ENABLED`。

解析顺序（优先级从高到低）：CLI 参数 → 环境变量 → 配置文件 → 内置默认值。

本页列出 `memtomem-stm` 0.8.6 的全部配置项。LTM 设置（前缀 `MEMTOMEM_`）见 [LTM 环境变量](/zh-cn/ltm/configuration/)。

<a id="stm-memtomem-stm--prefix-memtomem_stm_"></a>
## STM（memtomem-stm） — 前缀 `MEMTOMEM_STM_`

STM 设置由根字段以及 `PROXY__*`、`SURFACING__*`、`FORMATION__*`、`HOOK__*`、`DAEMON__*` 和 `LANGFUSE__*` 组成。压缩、缓存、指标、自动索引和提取都**位于 `PROXY__` 之下**。

`~/.memtomem/stm_proxy.json` 只用于加载 `ProxyConfig`。根字段、记忆提示、formation、钩子、守护进程和 Langfuse 设置只能来自环境变量或默认值；将这些设置写入 JSON 文件不会生效。`proxy.consumer_model` 是一个例外，系统会用它来计算记忆提示可用的预算。

自 0.8.0 起，以下时限必须是有限的数值；`inf` 和 `nan` 与其他无效值一样无法通过校验：`MEMTOMEM_STM_SURFACING__TIMEOUT_SECONDS`、`MEMTOMEM_STM_PROXY__LOCK_TIMEOUT_SECONDS`、`MEMTOMEM_STM_PROXY__TOOLGRAPH__TIMEOUT_SECONDS`、`MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_TIMEOUT`、LLM 压缩器的 `llm_timeout_seconds`，以及各上游的 `connect_timeout_seconds`、`call_timeout_seconds` 和 `overall_deadline_seconds`。自 0.8.1 起，各上游的 `reconnect_delay_seconds`、`max_reconnect_delay_seconds` 和 `circuit_reset_seconds`，以及 `MEMTOMEM_STM_SURFACING__CIRCUIT_RESET_SECONDS` 也必须是有限值。`MEMTOMEM_STM_PROXY__CONFIG_PATH` 为空时视为未设置，因此服务器与 CLI 一样使用默认路径。

自 0.8.0 起，`mms register` 或 `mms init` 写入的客户端注册还带有 `MEMTOMEM_STM_SERVER_FLAGS`，服务器会用它覆盖 `MEMTOMEM_STM_SURFACING__USE_DAEMON`、`MEMTOMEM_STM_SURFACING__TIMEOUT_SECONDS` 和 `MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT`。因此，只在注册中编辑其中某个变量不会有任何变化；值格式错误或无效时会停止启动。见 [`mms register`](/zh-cn/stm/cli/#mms-register)。

<a id="general"></a>
### 常规

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_DATA_DIR` | 守护进程的握手、所有权锁和后台日志所在的目录。其中还有 `stm-discovery.key`，用作守护进程指纹的密钥：请保留它，因为在守护进程运行时删除或替换它，会让这些进程被视为外来进程。密钥缺失时通过硬链接创建，因此在不支持硬链接的文件系统（FAT、exFAT、某些网络挂载）上，密钥存在之前无法使用守护进程 | `"~/.memtomem"` |
| `MEMTOMEM_STM_LOG_LEVEL` | 日志级别 | `"WARNING"` |
| `MEMTOMEM_STM_LOG_FILE` | 可选的轮转日志文件；文件权限为 `0600`，达到 2 MiB 时轮转，保留三个备份 | `null` |
| `MEMTOMEM_STM_LOG_DEPENDENCIES` | 让 `memtomem_stm` 之外的日志器（MCP SDK、`httpx`、`httpcore`、`urllib3` 等）产生的低于 WARNING 的记录进入服务器和守护进程日志。默认关闭，因为这些日志行包含带查询字符串的上游 URL、MCP 会话 ID、响应标头，以及包括工具参数和结果在内的完整 MCP 消息。在启动时读取。 | `false` |
| `MEMTOMEM_STM_LOG_EXCEPTION_TEXT` | 在服务器和守护进程日志中，连同异常消息一起输出回溯信息。默认情况下，STM 记录栈帧以及每个异常的类和代码，并把消息替换为 `[message withheld]`，因为该文本由上游、LTM 服务器或 LLM 提供商写入，可能引用 URL 查询、工具参数或标头的一部分。在启动时读取。 | `false` |
| `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS` | 设为 `true` 时，公开 `stm_admin` 调度工具及其八个可观测性/管理操作（`proxy_stats`、`proxy_cache_clear`、`proxy_health`、`surfacing_stats`、`selection_stats`、`compression_stats`、`progressive_stats`、`tuning_recommendations`）。设为 false 时，五个面向模型的工具仍然可见。 | `false` |
| `MEMTOMEM_STM_ALWAYS_LOAD_FEEDBACK_TOOL` | 设为 `true` 时，公开 `stm_surfacing_feedback` 时带上 `_meta: {"anthropic/alwaysLoad": true}`。根据 Claude Code 的文档，这一按工具的提示会预先载入该工具的结构，而不是推迟到工具搜索之后。其他工具都没有这一提示；工具搜索处于启用状态时，STM 服务器条目上的 `"alwaysLoad": false` 仍会让它推迟载入。只在服务器启动时读取一次，因此更改后需要重启 | `false` |
| `MEMTOMEM_STM_FORMATION__ENABLED` | 公开需要自行启用的 `stm_memory_propose` 工具。是否公开只由该开关控制；上游 LTM 是否支持先审核后保存的提议，在调用时检查（不兼容的 Core 返回 `formation_unsupported`）。 | `false` |
| `MEMTOMEM_STM_FORMATION__MAX_CONTENT_CHARS` | 待审核候选内容的字符数上限。超出上限的提议会被拒绝 | `2000` |

<a id="proxy"></a>
### 代理

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_PROXY__ENABLED` | 代理流水线的总开关 | `false` |
| `MEMTOMEM_STM_PROXY__CONFIG_PATH` | 代理 JSON 配置的路径 | `"~/.memtomem/stm_proxy.json"` |
| `MEMTOMEM_STM_PROXY__UPSTREAM_SERVERS` | 以 JSON 对象表示的完整上游服务器映射；通常使用文件形式更易于维护 | `{}` |
| `MEMTOMEM_STM_PROXY__DEFAULT_COMPRESSION` | 默认压缩策略 | `"auto"` |
| `MEMTOMEM_STM_PROXY__DEFAULT_MAX_RESULT_CHARS` | 每个响应的字符预算 | `16000` |
| `MEMTOMEM_STM_PROXY__MAX_UPSTREAM_CHARS` | 针对上游响应大小的内存不足（OOM）防护 | `10000000` |
| `MEMTOMEM_STM_PROXY__MIN_RESULT_RETENTION` | 保留下限（0.0–1.0） | `0.65` |
| `MEMTOMEM_STM_PROXY__MAX_DESCRIPTION_CHARS` | 客户端可见的工具描述的上限，包括 `[proxied] ` 前缀。某个上游的实际预算为 `min(server, global)`，因此只提高该值不会放宽更严格的按服务器设置。 | `4000` |
| `MEMTOMEM_STM_PROXY__STRIP_SCHEMA_DESCRIPTIONS` | 从公开的工具中移除嵌套的 JSON 结构描述 | `false` |
| `MEMTOMEM_STM_PROXY__ADVERTISE_CONTEXT_QUERY` | 公开用于相关性评分的可选参数 `_context_query` | `false` |
| `MEMTOMEM_STM_PROXY__HOST_DESCRIPTION_CAP` | 显式设置的宿主描述上限，包括代理前缀和提示。未设置表示未知，因此不会推断宿主的限制。在下次公开工具时应用；要可靠地生效，请重启。 | `null` |
| `MEMTOMEM_STM_PROXY__RECOVER_UPSTREAM_DESCRIPTION` | 同时返回 `description_override` 替换前的原始说明。默认关闭，以免只应看到新说明的用户也能读到原文。 | `false` |
| `MEMTOMEM_STM_PROXY__CONSUMER_MODEL` | 客户端模型标识符，用于确定其上下文窗口预算 | `""` |
| `MEMTOMEM_STM_PROXY__CONTEXT_BUDGET_RATIO` | 经代理的结果可以使用的接收方上下文窗口比例 | `0.05` |
| `MEMTOMEM_STM_PROXY__CHARS_PER_TOKEN` | 估算 token 数时，每个 token 对应的固定字符数 | `3.5` |
| `MEMTOMEM_STM_PROXY__TOKEN_ESTIMATION_MODE` | token 估算模式：`static` 或能识别 Unicode 的 `unicode` | `"static"` |
| `MEMTOMEM_STM_PROXY__DELIVERY_FORMAT` | 分块响应的传递方式：`legacy` 文本，或实验性的 `structured` JSON（见[结构化分块传递](/zh-cn/stm/compression/#structured-chunk-delivery)） | `"legacy"` |

<a id="proxy--cache"></a>
### 代理 → 缓存

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_PROXY__CACHE__ENABLED` | 启用响应缓存 | `true` |
| `MEMTOMEM_STM_PROXY__CACHE__DEFAULT_TTL_SECONDS` | 缓存 TTL | `3600` |
| `MEMTOMEM_STM_PROXY__CACHE__DB_PATH` | 缓存数据库的位置。其行密钥文件为数据库路径加 `.key`（默认为 `proxy_cache.db.key`）：删除或替换它会清空缓存；无法读取时，本次运行会禁用缓存；缺失且无法创建时（该文件系统不支持硬链接），缓存保持禁用 | `"~/.memtomem/proxy_cache.db"` |
| `MEMTOMEM_STM_PROXY__CACHE__MAX_ENTRIES` | 触发缓存淘汰的条目数上限 | `10000` |
| `MEMTOMEM_STM_PROXY__CACHE__TOOL_ANNOTATION_POLICY` | MCP 工具注解如何影响缓存：`conservative`、`strict` 或 `ignore` | `"conservative"` |

响应缓存保存规范的 MCP 内容外层结构，包括 `structuredContent` 和 `_meta`，并用数据库的 `.key` 文件为每一行生成键。使用旧键结构的缓存会清空一次，而不会混用不同版本；升级到 0.8.5 或 0.8.6 时也会清空一次。

<a id="proxy--auto-index-stage-4"></a>
### 代理 → 自动索引（第 4 阶段）

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_PROXY__AUTO_INDEX__ENABLED` | 把工具响应索引到 LTM | `false` |
| `MEMTOMEM_STM_PROXY__AUTO_INDEX__BACKGROUND` | 在后台运行索引，不占用请求路径 | `false` |
| `MEMTOMEM_STM_PROXY__AUTO_INDEX__MIN_CHARS` | 建立索引所需的最小响应长度 | `2000` |
| `MEMTOMEM_STM_PROXY__AUTO_INDEX__MEMORY_DIR` | 输出目录 | `"~/.memtomem/proxy_index"` |
| `MEMTOMEM_STM_PROXY__AUTO_INDEX__NAMESPACE` | 自动索引的记忆所用的命名空间 | `"proxy-{server}"` |

随附的 `mms` 服务器会从 LTM 读取，但按照设计不会写回。因此这些 `auto_index` 和提取字段会作为有效配置接受，但不影响其行为。

<a id="proxy--extraction"></a>
### 代理 → 提取

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_PROXY__EXTRACTION__ENABLED` | 第 4b 阶段 EXTRACT（事实提取） | `false` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__STRATEGY` | 提取策略：`none`、`llm`、`heuristic` 或 `hybrid`。LLM 的回复只有作为完整的 JSON 事实数组才会解析（会去除 Markdown 围栏）；回复夹在叙述文字中、为空，或数组条目全部格式错误时，会回退到启发式提取 | `"llm"` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__PROVIDER` | 提取所用的 LLM 提供商：`openai`、`anthropic` 或 `ollama` | `openai` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__MODEL` | 提取所用的 LLM 模型 | `gpt-4.1-mini` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__API_KEY` | 提取所用的 LLM API 密钥 | `""` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__BASE_URL` | 覆盖提取所用的 LLM 端点 | `""` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__SYSTEM_PROMPT` | 提取所用的系统提示词模板 | 内置模板 |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__MAX_TOKENS` | 提取 LLM 的输出 token 上限 | `500` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__LLM_TIMEOUT_SECONDS` | 提取 LLM 的超时 | `60.0` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM__PRIVACY_SCAN_ENABLED` | 把内容发送给远程提取 LLM 之前先行扫描 | `true` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__MAX_FACTS` | 每个响应最多提取的事实数 | `10` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__MIN_RESPONSE_CHARS` | 提取信息所需的最小响应长度 | `500` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__DEDUP_THRESHOLD` | 所提取事实的相似度阈值 | `0.92` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__MEMORY_DIR` | 所提取事实的输出目录 | `"~/.memtomem/extracted_facts"` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__NAMESPACE` | 所提取事实的命名空间模板 | `"facts-{server}"` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__BACKGROUND` | 在请求路径之外运行提取 | `true` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__MAX_INPUT_CHARS` | 提取时最多考虑的响应文本长度 | `20000` |

<a id="proxy--metrics--feedback--relevance-scorer"></a>
### 代理 → 指标 / 反馈 / 相关性评分器

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_PROXY__METRICS__ENABLED` | 记录调用指标 | `true` |
| `MEMTOMEM_STM_PROXY__METRICS__DB_PATH` | 代理指标的 SQLite 路径 | `"~/.memtomem/proxy_metrics.db"` |
| `MEMTOMEM_STM_PROXY__METRICS__MAX_HISTORY` | 每个来源（`mcp`、`hook`）保留的指标行数，由执行清理的进程按自身的值分批清理，因此某个来源可能会超出该值。`mms hook` 只从自己的环境读取该值和 `METRICS__DB_PATH`，不读取代理配置文件。被清理的行的每日汇总，以及被清理的钩子行的钩子状态，保存在两个汇总表中，该设置不会清理它们 | `10000` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__SCORER` | 评分器后端 | `"bm25"` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_PROVIDER` | 语义相关性评分所用的嵌入提供商 | `"ollama"` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_MODEL` | 相关性嵌入模型 | `"nomic-embed-text"` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_BASE_URL` | 相关性嵌入端点 | `"http://localhost:11434"` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_TIMEOUT` | 相关性嵌入请求的超时 | `10` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__PRIVACY_SCAN_ENABLED` | 使用 `scorer="embedding"` 时，检查上下文查询、章节标题、正文的前 500 个字符以及响应中是否有 API 密钥、密码、提供商令牌、JWT 和私钥；有匹配时，该次评分改用 BM25，不发送任何内容。只有在你信任接收该文本的端点时才设为 `false`；此时非回环端点会记录 WARNING | `true` |
| `MEMTOMEM_STM_PROXY__COMPRESSION_FEEDBACK__ENABLED` | 持久保存 `stm_compression_feedback` | `true` |
| `MEMTOMEM_STM_PROXY__COMPRESSION_FEEDBACK__DB_PATH` | 压缩反馈的 SQLite 路径 | `"~/.memtomem/stm_feedback.db"` |
| `MEMTOMEM_STM_PROXY__COMPRESSION_FEEDBACK__RETENTION_DAYS` | 压缩反馈的保留期 | `90` |
| `MEMTOMEM_STM_PROXY__PROGRESSIVE_READS__ENABLED` | 记录 progressive 传递的读取遥测（通过 `stm_admin(action="progressive_stats")` 和 `mms stats` 的 Progressive delivery 部分显示） | `true` |
| `MEMTOMEM_STM_PROXY__PROGRESSIVE_READS__DB_PATH` | progressive 读取遥测的 SQLite 路径 | `"~/.memtomem/stm_feedback.db"` |
| `MEMTOMEM_STM_PROXY__PROGRESSIVE_READS__RETENTION_DAYS` | progressive 读取遥测的保留期 | `90` |
| `MEMTOMEM_STM_PROXY__LOCK_TIMEOUT_SECONDS` | 获取内部锁的时间上限；超时表示死锁或持有者卡住，而不是上游缓慢 | `30` |

<a id="proxy--tool-exposure"></a>
### 代理 → 工具公开

STM 的内置过滤器决定智能体能看到哪些上游工具。持续失败、元数据中带有凭据（包括紧邻韩文、假名、汉字或带重音的拉丁字母的凭据，标记为 `sensitive_metadata`；仅含电子邮件地址不会导致工具被隐藏），或与另一个工具重名的工具，不会出现在公开的列表中。代理只在启动时评估一次健康状态，因此同一会话中可见的工具列表保持不变。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_PROXY__EXPOSURE__PROFILE` | `strict`（信号规则直接拒绝）/ `review`（在排名中降级而不是拒绝，并记录在遥测中）/ `explore`（关闭信号规则） | `"strict"` |
| `MEMTOMEM_STM_PROXY__EXPOSURE__HEALTH_WINDOW_HOURS` | 判断各工具健康状况时，回溯指标存储的时间窗口 | `24` |
| `MEMTOMEM_STM_PROXY__EXPOSURE__HEALTH_MIN_CALLS` | 判断健康状况之前，窗口内所需的最少调用数；低于该值时假定工具健康 | `5` |
| `MEMTOMEM_STM_PROXY__EXPOSURE__HEALTH_ERROR_RATE_THRESHOLD` | 可归因于上游的错误率达到或超过该值时，工具被标记为不健康 | `0.95` |
| `MEMTOMEM_STM_PROXY__EXPOSURE__REVIEW_RISK_PENALTY` | 在 `review` 配置下，对被信号标记的工具应用的排名降级系数 | `0.5` |

<a id="proxy--selection-telemetry--tool-relevance"></a>
### 代理 → 选择遥测 / 工具相关性

每次经代理的调用以 JSONL 记录一条选择 + 执行条目，并根据该调用的查询信号，用 BM25 对公开的工具集合排名。排名只记录到遥测中，绝不改变工具的公开。自 0.7.9 起，记录为 `schema_version` 2，不再包含 `args_sha256` 和 `candidate_features.query_sha256`；旧版 STM 的 `mms selection replay` 和 `mms selection feedback` 会跳过它们。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_PROXY__SELECTION_TELEMETRY__ENABLED` | 启用每次调用的选择/执行 JSONL 记录 | `false` |
| `MEMTOMEM_STM_PROXY__SELECTION_TELEMETRY__PATH` | JSONL 日志路径 | `"~/.memtomem/stm_selection_log.jsonl"` |
| `MEMTOMEM_STM_PROXY__SELECTION_TELEMETRY__SAMPLE_RATE` | 0.0–1.0。所记录调用的比例 | `1` |
| `MEMTOMEM_STM_PROXY__SELECTION_TELEMETRY__MAX_BYTES` | 日志达到该大小时轮转 | `50000000` |
| `MEMTOMEM_STM_PROXY__SELECTION_TELEMETRY__MAX_BACKUPS` | 保留的轮转文件数（`0` 表示直接清空） | `3` |
| `MEMTOMEM_STM_PROXY__TOOL_RELEVANCE__ENABLED` | 记录每次调用的 BM25 工具排名；只有 `selection_telemetry` 开启时才生效 | `true` |
| `MEMTOMEM_STM_PROXY__TOOL_RELEVANCE__TOP_N` | 每个选择事件记录的排名候选数 | `20` |
| `MEMTOMEM_STM_PROXY__TOOL_RELEVANCE__RANKER` | 排名实现；该版本只有 `bm25`。也可以在代理配置文件中设置为 `tool_relevance.ranker`，每次调用时读取；环境变量优先于文件 | `"bm25"` |

<a id="proxy--tool-graph-eligibility-optional"></a>
### 代理 → 工具图资格检查（可选）

STM 可以向独立的工具图 MCP 服务器查询跨服务器授权和数据流是否符合要求。过滤器会结合查询结果决定显示哪些工具。此功能默认关闭。图服务器只接受查询，STM 不代理它的工具，客户端也看不到这些工具。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ENABLED` | 启用外部工具图资格提供程序 | `false` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__SOURCE` | 策略来源：通过 `stdio` 实时查询，或已签名的 `bundle` 文件 | `"stdio"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__BUNDLE_PATH` | `source=bundle` 时使用的本地策略包路径 | `"~/.memtomem/toolgraph/policy-bundle.json"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__COMMAND` | stdio 工具图 MCP 服务器的启动命令 | `"toolgraph"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ARGS` | 命令参数（JSON 列表） | `["serve"]` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ENV` | 图服务器的额外环境变量（例如 `NEO4J_*`，JSON 对象） | `null` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__AGENT_ID` | 检查授权时使用的身份（已在图中注册） | `"stm-proxy"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__SERVER_NAME_MAP` | 把 STM 的上游名称映射到图服务器身份（JSON 对象） | `{}` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__QUERY_PROFILE` | 查询工具图时使用的配置方案 | `"strict"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ON_UNREACHABLE` | 图无法访问时：`open`（按 STM 自带规则公开）/ `closed`（隐藏所有未经工具图批准的工具） | `"open"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ON_TOOL_NOT_FOUND` | 候选不在图中时：`open` / `closed` | `"open"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ON_AGENT_NOT_FOUND` | `agent_id` 未知时（通常是拼写错误）：`fail_start` / `open` / `closed` | `"fail_start"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__ON_PROTOCOL_ERROR` | 图响应违反约定时：`fail_start` / `open` / `closed` | `"fail_start"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__RISK_PENALTY_SCALE` | 对符合资格但有风险的工具应用的排名降级系数 | `1` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__TIMEOUT_SECONDS` | 单次查询的超时时间 | `5` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__CONSULT_CACHE_ENABLED` | 查询成功后将判定结果缓存到磁盘 | `true` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__CONSULT_CACHE_PATH` | 保存查询结果缓存的 SQLite 数据库路径。密钥文件路径为数据库路径加 `.key`（默认为 `toolgraph_consult.db.key`），行为与响应缓存的密钥文件相同 | `"~/.memtomem/toolgraph_consult.db"` |
| `MEMTOMEM_STM_PROXY__TOOLGRAPH__CONSULT_CACHE_MAX_SCOPES` | 最多缓存的工具集合范围数 | `64` |

带类型的 `backend_unavailable` 结果遵循 `on_unreachable`；未知或格式错误的结果外层结构遵循 `on_protocol_error`。

<a id="per-upstream-upstreamserverconfig"></a>
### 各上游（`UpstreamServerConfig`）

这些字段位于 `~/.memtomem/stm_proxy.json` 中各上游的 `UpstreamServerConfig` 条目（按服务器设置，不通过单独的标量环境变量）。下面列出所有接受的字段。

| 字段 | 说明 | 默认值 |
|---|---|---|
| `command` | stdio 服务器的可执行文件。STM 会去掉 `PATH` 中不是完全限定路径的条目（相对路径、空条目、相对于驱动器或相对于根目录的路径），因此单独的名称必须能通过 `PATH` 中的绝对路径条目解析，否则请使用绝对路径 | `""` |
| `args` | stdio 服务器的参数 | `[]` |
| `env` | 服务器的额外环境变量。除非在此处设置 `env.PATH`，否则服务器继承 STM 清理后的 `PATH`；设置的值会原样使用，因此请让其条目保持为完全限定路径 | `null` |
| `cwd` | 服务器的工作目录 | `null` |
| `prefix` | 组合工具名称时使用的必需命名空间段 | 必需 |
| `transport` | `stdio`、`sse` 或 `streamable_http` | `stdio` |
| `url` | 网络传输的端点 | `""` |
| `headers` | 网络传输的静态标头 | `null` |
| `compression` | 该上游的默认压缩策略 | `auto` |
| `max_result_chars` | 结果的字符预算。省略时，服务器继承全局的 `default_max_result_chars`；任何写明的值都会应用，包括 `8000`。token 预算优先于它 | `8000` |
| `max_result_tokens` | 结果的 token 数上限（可选） | `null` |
| `chars_per_token` | 为该上游单独设置每个 token 的估计字符数（可选） | `null`（继承代理） |
| `token_estimation_mode` | 为该上游指定 token 估算方式，可选 `static` 或 `unicode` | `null`（继承代理） |
| `delivery_format` | 为该上游指定传递格式，可选 `legacy` 或 `structured`（实验性） | `null`（继承代理） |
| `retention_floor` | 压缩后保留比例的下限（可选）；即使全局的 `min_result_retention` 为 `0` 也会应用，显式设为 `0` 则取消该层级的下限 | `null`（继承代理） |
| `llm` | 该上游的 LLM 压缩器设置 | `null` |
| `selective` | selective 压缩器设置 | `null` |
| `hybrid` | hybrid 压缩器设置 | `null` |
| `progressive` | 基于游标的 progressive 传递设置 | `null` |
| `cleaning` | 压缩之前的清理设置 | `null` |
| `tool_overrides` | 按工具的 `ToolOverrideConfig` 映射 | `{}` |
| `auto_index` | 覆盖全局接受的兼容性设置 | `null` |
| `extraction` | 覆盖全局接受的兼容性设置 | `null` |
| `cache` | 覆盖响应缓存 | `null` |
| `cache_ttl_seconds` | 覆盖响应缓存的 TTL | `null` |
| `expose_in_profiles` | 允许显示该上游服务器的配置方案 | `null` |
| `surfacing_enabled` | 该上游的响应是否参与记忆提示。`false` 会关闭该服务器上所有工具的记忆提示。 | `true` |
| `max_retries` | 首次尝试之后的重连/调用重试次数 | `3` |
| `reconnect_delay_seconds` | 初始重连延迟 | `1.0` |
| `max_reconnect_delay_seconds` | 重连退避上限 | `30.0` |
| `connect_timeout_seconds` | 上游连接超时 | `30.0` |
| `call_timeout_seconds` | `session.call_tool()` 每次尝试的超时。超时后会强制重置会话；再次尝试需要工具策略允许安全重放，并且还有剩余的重试/时限预算。 | `90.0` |
| `overall_deadline_seconds` | 所有重试尝试的实际耗时总预算。防止出现 `call_timeout × (max_retries+1)` 的最坏情况。 | `180.0` |
| `circuit_max_failures` | 该上游的熔断器打开之前的失败次数 | `3` |
| `circuit_reset_seconds` | 熔断器打开后的重置间隔 | `60.0` |
| `max_description_chars` | 该上游的工具描述上限；实际预算为 `min(server, global)` | `4000` |
| `strip_schema_descriptions` | 该上游是否移除嵌套的结构描述 | `false` |
| `origin` | 由 `mms add --import`/`mms init` 写入、供 `mms eject` 使用的导入出处块；CLI 的 JSON 输出会对保存的原始条目进行脱敏。 | `null` |

<a id="compression-sub-configs"></a>
#### 压缩子配置

上游以及（在注明之处）每个 `tool_overrides.<tool>` 条目中，都使用同样的子配置结构。TTL 值（`progressive.ttl_seconds`、`selective.pending_ttl_seconds`、`cache_ttl_seconds` 和缓存的 `default_ttl_seconds`）必须是有限值：`inf` 无法通过校验。

| 块 / 字段 | 说明 | 默认值 |
|---|---|---|
| `llm.provider` | `openai`、`anthropic` 或 `ollama` | `openai` |
| `llm.model` | 摘要模型 | `gpt-4.1-mini` |
| `llm.api_key` | 提供商 API 密钥 | `""` |
| `llm.base_url` | 覆盖提供商端点 | `""` |
| `llm.system_prompt` | 包含 `{max_chars}` 的摘要提示词模板 | 内置模板 |
| `llm.max_tokens` | 摘要输出的 token 上限 | `500` |
| `llm.llm_timeout_seconds` | 摘要超时；超时后回退到 `truncate` | `60.0` |
| `llm.privacy_scan_enabled` | 调用远程 LLM 之前先行扫描 | `true` |
| `selective.max_pending` | 进行中的选择记录上限 | `100` |
| `selective.pending_ttl_seconds` | 待选内容的 TTL | `300.0` |
| `selective.json_depth` | JSON 大纲的深度 | `1` |
| `selective.min_section_chars` | 保留章节所需的最少字符数 | `50` |
| `selective.pending_store` | `memory` 或 `sqlite`。使用 `sqlite` 时，如果待保存的响应包含疑似凭据的内容，系统不会将其写入数据库或缓存，而会截断后返回（`truncate_on_sensitive`）或完整返回（`passthrough_on_sensitive`） | `memory` |
| `selective.pending_store_path` | SQLite 待选内容的路径 | `~/.memtomem/pending_selections.db` |
| `hybrid.head_chars` | 优先分配给开头部分的字符数 | `5000` |
| `hybrid.tail_mode` | `toc` 或 `truncate` | `toc` |
| `hybrid.min_toc_budget` | 为目录预留的最少字符数 | `200` |
| `hybrid.min_head_chars` | 为开头部分预留的最少字符数 | `100` |
| `hybrid.head_ratio` | 分配给开头内容的比例 | `0.6` |
| `progressive.chunk_size` | 每个 progressive 分块的字符数 | `4000` |
| `progressive.max_stored` | 待取的 progressive 载荷上限 | `200` |
| `progressive.ttl_seconds` | 待取载荷的 TTL；`0` 表示立即过期 | `1800.0` |
| `progressive.include_structure_hint` | 包含剩余内容的结构元数据 | `true` |
| `cleaning.enabled` | 启用清理阶段 | `true` |
| `cleaning.strip_html` | 移除 HTML 标记 | `true` |
| `cleaning.deduplicate` | 移除重复的内容块 | `true` |
| `cleaning.collapse_links` | 折叠冗长的链接 | `true` |

<a id="per-tool-overrides"></a>
#### 按工具覆盖

每个 `tool_overrides.<tool>` 接受 `compression`、`max_result_chars`、`max_result_tokens`、`chars_per_token`、`token_estimation_mode`、`delivery_format`、`retention_floor`，以及上文的 `llm`、`selective`、`hybrid`、`progressive` 和 `cleaning` 块。它还接受以下所有字段。

| 字段 | 说明 | 默认值 |
|---|---|---|
| `auto_index` | 覆盖所接受的自动索引兼容性配置 | `null` |
| `extraction` | 覆盖所接受的提取兼容性配置 | `null` |
| `cache` | 覆盖缓存 | `null` |
| `cache_ttl_seconds` | 覆盖缓存 TTL | `null` |
| `hidden` | 绝不公开该工具 | `false` |
| `description_override` | 替换公开的描述 | `null` |
| `expose_in_profiles` | 允许显示该工具的配置方案 | `null` |

<a id="surfacing-stage-3"></a>
### 记忆提示（第 3 阶段）

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_SURFACING__ENABLED` | 启用来自 LTM 的记忆提示 | `true` |
| `MEMTOMEM_STM_SURFACING__USE_DAEMON` | 让独立的记忆提示经由共享守护进程，没有私有的回退方式 | `false` |
| `MEMTOMEM_STM_SURFACING__WARMUP_ENABLED` | 在后台预热 LTM 客户端 | `true` |
| `MEMTOMEM_STM_SURFACING__FEEDBACK_DB_PATH` | 记忆提示反馈和去重的 SQLite 路径 | `"~/.memtomem/stm_feedback.db"` |
| `MEMTOMEM_STM_SURFACING__MIN_SCORE` | 采用 RRF 评分时，所有结果默认使用此最低分。单个工具指定的固定阈值或评分尺度检查可以覆盖此设置 | `0.017` |
| `MEMTOMEM_STM_SURFACING__MAX_RESULTS` | 每次调用最多注入的检索记忆数。Core 的 `context_compose` 返回的固定上下文另行加入，不计入该上限 | `3` |
| `MEMTOMEM_STM_SURFACING__MIN_RESPONSE_CHARS` | 响应很小时跳过记忆提示 | `5000` |
| `MEMTOMEM_STM_SURFACING__MIN_QUERY_TOKENS` | 所提取查询的最少 token 数（只有路径的原生钩子查询，例如单独的 `Read`，使用 `max(1, min_query_tokens - 1)`） | `3` |
| `MEMTOMEM_STM_SURFACING__COOLDOWN_SECONDS` | 两次记忆提示之间的最短间隔 | `5` |
| `MEMTOMEM_STM_SURFACING__TIMEOUT_SECONDS` | LTM 记忆提示请求的超时 | `3` |
| `MEMTOMEM_STM_SURFACING__INJECTION_MODE` | 放置位置：`prepend`、`append` 或 `section` | `"append"` |
| `MEMTOMEM_STM_SURFACING__SECTION_HEADER` | `section` 注入模式使用的标题 | `"## Relevant Memories"` |
| `MEMTOMEM_STM_SURFACING__DEFAULT_NAMESPACE` | 工具规则没有覆盖时使用的可选命名空间 | `null` |
| `MEMTOMEM_STM_SURFACING__EXCLUDE_NAMESPACES` | 结果绝不注入的命名空间模式（fnmatch，JSON 列表）。适用于钩子调用和经代理的调用；不排除 Pinned Context。`[]` 表示关闭 | `["claude-plans","codex"]` |
| `MEMTOMEM_STM_SURFACING__PROJECT_SCOPE_FROM_CWD` | 钩子调用带有 `cwd` 且没有固定命名空间时，限定为当前仓库的命名空间 | `true` |
| `MEMTOMEM_STM_SURFACING__EXCLUDE_TOOLS` | 工具名称拒绝列表（JSON 列表） | `[]` |
| `MEMTOMEM_STM_SURFACING__WRITE_TOOL_PATTERNS` | 识别写入工具的匹配模式（JSON 列表）。默认跳过这些工具的记忆提示 | `["*write*","*create*","*delete*","*push*","*send*","*remove*"]` |
| `MEMTOMEM_STM_SURFACING__CONTEXT_TOOLS` | 按工具覆盖 `enabled`、`query_template`、`namespace`、`min_score` 和 `max_results`（JSON 对象） | `{}` |
| `MEMTOMEM_STM_SURFACING__DEDUP_TTL_SECONDS` | 跨会话去重窗口 | `604800` |
| `MEMTOMEM_STM_SURFACING__FEEDBACK_ENABLED` | 接受 `stm_surfacing_feedback` | `true` |
| `MEMTOMEM_STM_SURFACING__MAX_SURFACINGS_PER_MINUTE` | 进程内的记忆提示速率限制 | `15` |
| `MEMTOMEM_STM_SURFACING__CACHE_TTL_SECONDS` | 进程内记忆提示结果缓存的 TTL | `60` |
| `MEMTOMEM_STM_SURFACING__CIRCUIT_MAX_FAILURES` | 打开熔断器之前的 LTM 连续失败次数 | `3` |
| `MEMTOMEM_STM_SURFACING__CIRCUIT_RESET_SECONDS` | 熔断器打开后的重置间隔 | `60` |
| `MEMTOMEM_STM_SURFACING__AUTO_TUNE_ENABLED` | 按工具自动调整阈值；批次为空或只有固定上下文时，`min_score` 保持不变 | `true` |
| `MEMTOMEM_STM_SURFACING__AUTO_TUNE_MIN_SAMPLES` | 开始调整之前所需的最少反馈样本数 | `20` |
| `MEMTOMEM_STM_SURFACING__AUTO_TUNE_SCORE_INCREMENT` | 阈值调整步长 | `0.002` |
| `MEMTOMEM_STM_SURFACING__AUTO_TUNE_SCORE_FLOOR` | 自动调整的默认下界；校验时会放宽，以包含显式设置的 `min_score` | `0.005` |
| `MEMTOMEM_STM_SURFACING__AUTO_TUNE_SCORE_CEILING` | 自动调整的默认上界；校验时会放宽，以包含显式设置的 `min_score`。运行时，上调后的阈值还受该批次可达到的基准值限制（见[反馈循环](/zh-cn/stm/surfacing/#feedback-loop)） | `0.05` |
| `MEMTOMEM_STM_SURFACING__INCLUDE_SESSION_CONTEXT` | 在生成的查询中包含可用的会话上下文 | `true` |
| `MEMTOMEM_STM_SURFACING__FIRE_WEBHOOK` | 让 LTM 为已附加的结果触发配置好的 webhook | `true` |
| `MEMTOMEM_STM_SURFACING__MAX_INJECTION_CHARS` | 注入记忆的总字符上限 | `3000` |
| `MEMTOMEM_STM_SURFACING__CONTEXT_WINDOW_SIZE` | 围绕每条命中请求的相邻 LTM 分块数 | `0` |
| `MEMTOMEM_STM_SURFACING__RESULT_CONTENT_MAX_CHARS` | 每条结构化结果的内容上限 | `500` |
| `MEMTOMEM_STM_SURFACING__PREVIEW_MAX_CHARS` | 每条 compact 预览的内容上限 | `300` |
| `MEMTOMEM_STM_SURFACING__QUERY_RETENTION_DAYS` | 在清空该列之前，反馈数据库保留原始查询文本的天数；`0` 表示关闭清理 | `30` |
| `MEMTOMEM_STM_SURFACING__STATS_RETENTION_DAYS` | 汇总的记忆提示统计的保留期 | `90` |
| `MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT` | 为 `true` 时保存原始查询文本；为 `false` 时保存以反馈数据库的密钥计算的 `hmac-sha256:<16-hex>` 摘要（0.7.9 之前写入的行保留 `sha256:`）。`surface` webhook 的 `query` 带有同样的已存值 | `true` |
| `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_ENABLED` | 每次进入记忆提示流程的调用记录一行 `surfacing_opportunities`，并标明其结果（已附加、跳过及原因、出错、取消）。各行包含参数的形态（参数个数、路径深度，以及常见文件类型的扩展名），绝不包含参数的键或值；`false` 会完全关闭该日志。只有带反馈跟踪器的引擎会写入（守护进程，以及启用 `feedback_enabled` 的代理） | `true` |
| `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_SAMPLE_RATE` | 记忆提示机会日志的采样比例（`0.0`–`1.0`）；被舍弃的行会计入 `stm_admin(action="surfacing_stats")`，但不保存。分到对照组的调用一定会保留，因此 `HOLDOUT_RATE` 大于 `0` 时，即使设为 `0.0` 也可能写入记录 | `1.0` |
| `MEMTOMEM_STM_SURFACING__HOLDOUT_RATE` | 随机扣留的合格注入比例，用于衡量记忆提示是否改变智能体的下一步行为。`[0, 0.5]` 之外的值会截到边界，而不是拒绝。只有同时带有 `tool_use_id` 和 `session_id` 的 Claude Code 钩子调用才合格；代理路径绝不扣留 | `0.0` |
| `MEMTOMEM_STM_SURFACING__FEEDBACK_DEMOTION_ENABLED` | 注入之前，在本地过滤反复收到负面反馈的记忆 | `true` |
| `MEMTOMEM_STM_SURFACING__FEEDBACK_DEMOTION_NEGATIVE_THRESHOLD` | 触发本地降权所需的负面反馈次数（按不同的记忆提示事件计数） | `3` |
| `MEMTOMEM_STM_SURFACING__CONSUMER_MODEL` | 记忆提示专用的接收方模型；为空时继承 `proxy.consumer_model` | `""` |
| `MEMTOMEM_STM_SURFACING__RESULT_FORMAT` | LTM 响应模式：`compact` 或 `structured` | `"structured"` |
| `MEMTOMEM_STM_SURFACING__BLOCK_STYLE` | 记忆块除预览外还包含多少信息：`full` 或 [`compact`](/zh-cn/stm/surfacing/#block-style)（0.8.4） | `"full"` |
| `MEMTOMEM_STM_SURFACING__RERANK` | 查找相关记忆时，向 Core 指定本次调用的重排序方式：`false` 跳过重排序阶段，`true` 请求使用所配置的重排序器，`none` 不发送请求，由 Core 配置决定。仅当 Core 声明支持逐次调用设置重排序时才发送此参数 | `false` |
| `MEMTOMEM_STM_SURFACING__SCALE_GATED_MIN_SCORE` | 如果批次的 `score_scale` 是可识别的非 RRF 尺度，则跳过全局或自动调整的 `min_score`，并暂停对其自动调整。按工具的 `min_score` 仍然应用；不会换算分数 | `true` |
| `MEMTOMEM_STM_SURFACING__LTM_MCP_TRANSPORT` | LTM MCP 传输方式：`stdio`、`sse` 或 `streamable_http` | `"stdio"` |
| `MEMTOMEM_STM_SURFACING__LTM_MCP_COMMAND` | stdio 传输时启动 LTM 服务器的 MCP 命令 | `"memtomem-server"` |
| `MEMTOMEM_STM_SURFACING__LTM_MCP_ARGS` | LTM 命令的参数（JSON 列表） | `[]` |
| `MEMTOMEM_STM_SURFACING__LTM_MCP_URL` | `sse` / `streamable_http` 的 LTM 端点 URL | `""` |
| `MEMTOMEM_STM_SURFACING__LTM_MCP_HEADERS` | 网络 LTM 传输的可选静态标头（JSON 对象） | `null` |

记忆提示只适用于经过 STM 或受支持的宿主钩子的调用。它独立于服务商的记忆功能，不会向绕过代理的其他 MCP 调用添加内容。

<a id="hook--daemon"></a>
### 钩子 / 守护进程

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_HOOK__USE_DAEMON` | 让 `mms hook` 的记忆提示经由常驻的本地守护进程，而不是每次调用都新建进程内路径。`mms hook install` 写入的钩子命令上，显式的 `--use-daemon` 或 `--no-daemon` 优先 | `true` |
| `MEMTOMEM_STM_HOOK__DAEMON_TIMEOUT_SECONDS` | 钩子到守护进程的往返超时 | `2.5` |
| `MEMTOMEM_STM_HOOK__FALLBACK` | 守护进程不可用时的行为：`skip`（跳过记忆提示）或 `cold`（通过进程内路径处理）。守护进程回复 `busy` 或 `expired` 时，两种设置都会跳过记忆提示 | `"skip"` |
| `MEMTOMEM_STM_HOOK__AUTO_SPAWN` | 在首次合格的钩子调用时异步启动守护进程（不等待它） | `true` |
| `MEMTOMEM_STM_HOOK__RECORD_FEEDBACK_EVENTS` | 持久保存钩子的记忆提示反馈/查询事件；默认只保留去重信息，不保存原始查询文本 | `false` |
| `MEMTOMEM_STM_HOOK__METRICS_ENABLED` | 记录只含大小/耗时的钩子指标 | `true` |
| `MEMTOMEM_STM_HOOK__COMPRESSION__ENABLED` | 启用内置的 Bash `updatedToolOutput` 压缩；只适用于以 `--host claude` 注册的钩子 | `false` |
| `MEMTOMEM_STM_HOOK__COMPRESSION__MAX_CHARS` | 替换 Bash 输出时的目标字符预算 | `16000` |
| `MEMTOMEM_STM_HOOK__COMPRESSION__MIN_RETENTION` | 内置 Bash 输出压缩的最小保留比例 | `0.65` |
| `MEMTOMEM_STM_HOOK_SURFACE_TOOLS` | 直接读取、以逗号分隔的规范钩子工具允许列表，独立于嵌套的设置模型。宿主适配器会把 Claude 的 `Read` / `Bash` 等名称映射为 `read` / `shell`。 | `read,grep,glob,shell` |
| `MEMTOMEM_STM_DAEMON__HOST` | 本地守护进程的绑定地址；请只使用回环地址 | `"127.0.0.1"` |
| `MEMTOMEM_STM_DAEMON__ALLOW_NON_LOOPBACK` | 显式允许守护进程绑定到非回环地址 | `false` |
| `MEMTOMEM_STM_DAEMON__IDLE_TIMEOUT_SECONDS` | 守护进程空闲超过该秒数后停止；`0` 表示关闭空闲停止 | `900` |
| `MEMTOMEM_STM_DAEMON__MAX_PENDING_REQUESTS` | 限制已接纳的钩子和独立记忆提示请求数 | `32` |

<a id="langfuse-observability"></a>
### Langfuse（可观测性）

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_LANGFUSE__ENABLED` | 发送 span | `false` |
| `MEMTOMEM_STM_LANGFUSE__PUBLIC_KEY` | Langfuse 公钥 | `""` |
| `MEMTOMEM_STM_LANGFUSE__SECRET_KEY` | Langfuse 密钥 | `""` |
| `MEMTOMEM_STM_LANGFUSE__HOST` | Langfuse 主机 URL | `""` |
| `MEMTOMEM_STM_LANGFUSE__SAMPLING_RATE` | 0.0–1.0 | `1` |

如果未安装 `[langfuse]` 附加组件却设置了 `MEMTOMEM_STM_LANGFUSE__ENABLED=true`，会在启动时引发 `ValueError`（自 v0.1.16 起采用快速失败）。请先安装该附加组件，或保持 `enabled=false`。旧版本只记录一条 WARNING 就关闭追踪，很容易漏掉拼写错误。现在启动时就能发现问题。

<a id="compression-strategies-memtomem_stm_proxy__default_compression"></a>
### 压缩策略（`MEMTOMEM_STM_PROXY__DEFAULT_COMPRESSION`）

| 策略 | 适用于 |
|---|---|
| `auto` | 默认，按内容类型选择 |
| `hybrid` | Markdown（保留结构 + 缩略非必要内容） |
| `selective` | 只保留与查询相关的章节 |
| `progressive` | 大型内容；按游标传递（零损失） |
| `extract_fields` | JSON 字典 |
| `schema_pruning` | 大型 JSON 数组 |
| `skeleton` | API 文档（只保留结构） |
| `llm_summary` | 由 LLM 生成摘要（OpenAI / Anthropic / Ollama） |
| `truncate` | 作为回退方式的截断 |
| `none` | 直通 |

> 完整列表：上游仓库中的 [configuration.md](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/configuration.md)。

<a id="defaults-from-pinned-sources"></a>
## 取自固定版本源代码的默认值

上述默认值是应用初始化预设之前的结构声明值。OTLP 和 Langfuse 需要分别启用。请把环境变量传给 MCP 子进程，然后重新连接。

<a id="stm-additional-settings"></a>
### STM 的其他设置

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STM_DAEMON__MAX_CONCURRENT_LTM_OPS` | LTM 并发操作上限 | `4` |
| `MEMTOMEM_STM_OTLP__ENABLED` | 可选的 OTLP 导出：是否启用 | `false` |
| `MEMTOMEM_STM_OTLP__ENDPOINT` | 可选的 OTLP 导出：端点（即使 OTLP 处于关闭状态，也会用敏感内容模式检查主机/路径） | `""` |
| `MEMTOMEM_STM_OTLP__FLUSH_TIMEOUT_SECONDS` | 可选的 OTLP 导出：刷新超时（秒） | `5` |
| `MEMTOMEM_STM_OTLP__HEADERS` | 可选的 OTLP 导出：标头 | `{}` |
| `MEMTOMEM_STM_OTLP__MAX_EXPORT_BATCH_SIZE` | 可选的 OTLP 导出：每批最多导出的记录数 | `512` |
| `MEMTOMEM_STM_OTLP__MAX_QUEUE_SIZE` | 可选的 OTLP 导出：队列最多容纳的记录数 | `2048` |
| `MEMTOMEM_STM_OTLP__SAMPLING_RATE` | 可选的 OTLP 导出：采样率 | `1` |
| `MEMTOMEM_STM_OTLP__SCHEDULE_DELAY_MS` | 可选的 OTLP 导出：计划延迟（毫秒） | `5000` |
| `MEMTOMEM_STM_OTLP__TIMEOUT_SECONDS` | 可选的 OTLP 导出：超时（秒） | `10` |
| `MEMTOMEM_STM_PARENT_LIVENESS_GRACE_SECONDS` | 父进程存活检查的宽限期（秒） | `900` |
| `MEMTOMEM_STM_PARENT_LIVENESS_POLL_SECONDS` | 父进程存活检查的轮询间隔；0 表示关闭轮询 | `0` |
| `MEMTOMEM_STM_PROXY__EXTRACTION__LLM` | 可选的 LLM 提取配置；null 表示关闭该覆盖 | `null` |
| `MEMTOMEM_STM_PROXY__MAX_UPSTREAM_BYTES` | 解码后的紧凑 JSON 响应的限制，包括元数据、非文本和错误内容；不是传输大小或内存峰值的限制 | `41943040` |
| `MEMTOMEM_STM_PROXY__RELEVANCE_SCORER__EMBEDDING_CACHE_SIZE` | 相关性嵌入缓存的条目上限 | `256` |
| `MEMTOMEM_STM_TEARDOWN_WATCHDOG_SECONDS` | 监视程序允许的最长关停时间（秒） | `60` |

缓存键使用带长度前缀的键分帧和 Unicode 序列化，把缓存的回复与上游的连接设置绑定，并用数据库的 `.key` 文件为每一行生成键。初始化时会丢弃旧的缓存行，因此升级到 0.7.9 后，缓存会清空一次；这不会删除 LTM 中的记忆。
