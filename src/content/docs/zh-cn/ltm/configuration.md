---
title: LTM 环境变量
description: memtomem（LTM）的全部环境变量及默认值，以及 MEMTOMEM_ 前缀、双下划线嵌套和解析顺序。
---

memtomem（LTM）使用 [pydantic-settings](https://docs.pydantic.dev/latest/concepts/pydantic_settings/)，采用 `env_prefix` + `env_nested_delimiter="__"`。**嵌套设置使用双下划线**：应写 `MEMTOMEM_EMBEDDING__PROVIDER`，而不是 `MEMTOMEM_EMBEDDING_PROVIDER`。

解析顺序（优先级从高到低）：CLI 参数 → 环境变量 → 配置文件 → 内置默认值。

本页内容覆盖 `memtomem` 0.8.1 的全部配置项。STM 设置（前缀 `MEMTOMEM_STM_`）见 [STM 环境变量](/zh-cn/stm/configuration/)。

<a id="ltm-memtomem--prefix-memtomem_"></a>
## LTM（memtomem） — 前缀 `MEMTOMEM_`

<a id="storage"></a>
### 存储

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_STORAGE__BACKEND` | 存储后端 | `"sqlite"` |
| `MEMTOMEM_STORAGE__SQLITE_PATH` | SQLite 数据库文件路径。自 0.7.18 起拒绝 `file:` URI | `"~/.memtomem/memtomem.db"` |
| `MEMTOMEM_STORAGE__COLLECTION_NAME` | 逻辑集合名称 | `"memories"` |

<a id="embedding"></a>
### 嵌入

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_EMBEDDING__PROVIDER` | `none` / `onnx` / `ollama` / `openai` | `"none"` |
| `MEMTOMEM_EMBEDDING__MODEL` | 所选提供商的模型名称 | `""` |
| `MEMTOMEM_EMBEDDING__DIMENSION` | 向量维度（必须与模型一致） | `0` |
| `MEMTOMEM_EMBEDDING__ONNX_VARIANT` | 本地 ONNX 精度：`fp32`、`int8-arm64`、`int8-avx2`、`int8-avx512` 或 `int8-avx512-vnni`。更改后需要重启，并显式迁移索引。 | `"fp32"` |
| `MEMTOMEM_EMBEDDING__ONNX_ARTIFACT_PATH` | 存放本地导出的量化构件及带校验和的 `manifest.json` 的目录。所有非 `fp32` 变体都必须设置；没有自动回退。 | `""` |
| `MEMTOMEM_EMBEDDING__BASE_URL` | Ollama / 兼容 OpenAI 的端点 | `""` |
| `MEMTOMEM_EMBEDDING__API_KEY` | 付费提供商的 API 密钥 | `""` |
| `MEMTOMEM_EMBEDDING__BATCH_SIZE` | 每个嵌入批次的文本数 | `64` |
| `MEMTOMEM_EMBEDDING__ONNX_BATCH_SIZE` | 每个本地 FastEmbed/ONNX 推理批次的文本数；可在运行时更改 | `8` |
| `MEMTOMEM_EMBEDDING__MAX_SEQUENCE_TOKENS` | 每个本地 ONNX 输入的实际 token 上限；除下文所述的 E5 配置外，`0` 表示恢复为模型的限制。更改后请重启，并强制重新索引已有内容，让向量采用同一策略。 | `1024` |
| `MEMTOMEM_EMBEDDING__ONNX_CPU_MEM_ARENA` | 复用 ONNX 的 CPU 内存分配。需要重启；该开关只影响内存分配器，不需要重新索引。 | `false` |
| `MEMTOMEM_EMBEDDING__MAX_CONCURRENT_BATCHES` | 并行嵌入批次的最大数量 | `4` |
| `MEMTOMEM_EMBEDDING__THREADS` | ONNX Runtime 线程上限（`0` = ORT 默认值） | `4` |
| `MEMTOMEM_EMBEDDING__PROGRESS_THRESHOLD` | 只有当一个文件产生的分块数超过该阈值时，才输出逐分块进度；`0` 表示始终输出 | `32` |

**ONNX E5 配置下实际生效的默认值**。`PROVIDER=onnx` 且没有设置 `MODEL` 时，Core 会选择 `multilingual-e5-small`，并为以下各项中未设置的项填入 `DIMENSION=384`、`MAX_SEQUENCE_TOKENS=512`、`THREADS=2` 和 `ONNX_BATCH_SIZE=4`。上表的默认值列是*声明*的默认值，适用于该配置之外的情况。在该配置下，`DIMENSION` 不是 `384` 或 `MAX_SEQUENCE_TOKENS` 不是 `512` 时，会在启动时拒绝而不是自动调整；如果你显式设置了声明的默认值 `0` 和 `1024`，也同样会被拒绝。

<a id="indexing"></a>
### 索引

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_INDEXING__MEMORY_DIRS` | 由长期运行的 `memtomem-server` 文件监视器在变化时重新索引的目录（JSON 列表）。监视器启动时已存在的文件默认不会索引，请先用 `mm index <dir>` 索引一次，或开启 `MEMTOMEM_INDEXING__STARTUP_BACKFILL`；之后出现或重新创建的根目录会被发现并扫描（0.7.16）。由安装脚本或 `mm setup` 在创建存储时填写；在 `mm init` 中选择纳入 AI 智能体记忆时，也会由它填写。 | `["~/.memtomem/memories"]` |
| `MEMTOMEM_INDEXING__PROJECT_MEMORY_DIRS` | 位于 `.memtomem/memories` 或 `.memtomem/memories.local` 下的项目层记忆根目录 | `[]` |
| `MEMTOMEM_INDEXING__READ_ONLY_MEMORY_DIRS` | memtomem 会索引和搜索、但绝不改写的根目录。不能与可写的根目录重叠。自 0.7.18 起不在其中创建 `.lock` 文件，因此可用于只读挂载。 | `[]` |
| `MEMTOMEM_INDEXING__RETAIN_MISSING_DIRS` | 指定其他工具可能自动清理的目录，例如保存 Claude Code 计划或 Codex 记忆的目录。文件被清理后，已索引的分块可能是唯一的副本。缺失的来源如果位于这类目录，同时也位于某个索引根目录之下，则仍可搜索而不会被隔离，也不会提供清除选项。此设置不会将这些目录添加为索引根目录；因其他原因（`redaction_blocked`、`scan_unavailable`）被隔离的来源仍保持隔离。（JSON 列表，APPEND 合并） | `[]` |
| `MEMTOMEM_INDEXING__SUPPORTED_EXTENSIONS` | 要索引、并允许在 Web UI 上传的文件扩展名（JSON 列表，不区分大小写）。不能使用 `.lock`、`.tmp` 和 `.bak`。0.7.18 在默认值中加入了 17 种代码扩展名 | `[".c",".cjs",".cpp",".cs",".cts",".go",".h",".hpp",".java",".js",".json",".jsx",".kt",".md",".mjs",".mts",".py",".pyi",".rb",".rs",".sh",".swift",".toml",".ts",".tsx",".yaml",".yml"]` |
| `MEMTOMEM_INDEXING__MAX_CHUNK_TOKENS` | 每个分块的最大 token 数 | `512` |
| `MEMTOMEM_INDEXING__MIN_CHUNK_TOKENS` | 合并短分块的阈值 | `128` |
| `MEMTOMEM_INDEXING__AUTO_DISCOVER` | 已弃用的一次性迁移触发器。已有配置会把检测到的提供商目录（受 `read_only_memory_dirs` 保护的目录除外）转换为显式的 `memory_dirs` 并保存，再把该字段改为 `false`；新安装会跳过迁移。新配置请使用 `mm init --include-provider ...`。 | `true` |
| `MEMTOMEM_INDEXING__EXCLUDE_PATTERNS` | 采用 `.gitignore` 语法的模式（JSON 列表），叠加在内置的凭据拒绝列表之上（`oauth_creds.json`、`credentials*`、`id_rsa*`、`*.pem`、`*.key`、`.ssh/**`, ...）。用户的 `!negation` 无法覆盖内置的密钥模式。 | `[]` |
| `MEMTOMEM_INDEXING__INDEX_MASKING_MANIFEST_PATH` | 由所有者审核的遮蔽清单，指明确切的来源路径、内容 SHA-256 值和完整内容块的行范围。来源有变化或清单无效时，回退到正常的隐私防护；被遮蔽的分块为只读。它不会启用自动遮蔽。 | `""` |
| `MEMTOMEM_INDEXING__TARGET_CHUNK_TOKENS` | 按语义依次合并同级短章节时，每个分块的目标 token 数。设为 `0` 可以关闭合并。 | `384` |
| `MEMTOMEM_INDEXING__CHUNK_OVERLAP_TOKENS` | 相邻分块之间重叠的 token 数 | `0` |
| `MEMTOMEM_INDEXING__CHUNK_MODEL_TOKENS` | 检索输入组合后的 token 总数上限，含特殊 token | `8192` |
| `MEMTOMEM_INDEXING__CHUNK_CONTEXT_TOKENS` | 为正文前的标题和描述单独预留的 token 数 | `512` |
| `MEMTOMEM_INDEXING__HARD_MAX_CHUNK_TOKENS` | 正文的 token 数上限。设为 `0` 可关闭硬性预算模式。需要匹配的本地分词器。 | `0` |
| `MEMTOMEM_INDEXING__CHUNK_TOKENIZER_PATH` | 嵌入模型的 `tokenizer.json` 在本地的路径。指定后，硬性预算模式下无需下载模型 | `""` |
| `MEMTOMEM_INDEXING__CHUNK_INPUT_PREFIX` | 模型使用的角色前缀（E5 使用 `passage: `）。前缀也计入输入 token 总数。修改后需重启。 | `""` |
| `MEMTOMEM_INDEXING__ENRICH_CHUNK_CONTEXT` | 把缓存的 LLM 描述加入分块上下文。需要硬性预算模式。 | `false` |
| `MEMTOMEM_INDEXING__STRUCTURED_CHUNK_MODE` | JSON/YAML/TOML 的分块模式：`original` 或 `recursive` | `"original"` |
| `MEMTOMEM_INDEXING__PARAGRAPH_SPLIT_THRESHOLD` | 超过该 token 数时，把较长的叙述文本拆分成段落 | `800` |
| `MEMTOMEM_INDEXING__STARTUP_BACKFILL` | 文件监视器启动时（MCP 服务器或 Web UI），扫描一次当时存在的索引根目录，以纳入其停止期间添加的文件 | `false` |
| `MEMTOMEM_INDEXING__WATCHER_BACKEND` | 监视后端：`auto` 在 macOS 上轮询，在其他系统上使用原生事件；可以用 `native` 或 `polling` 覆盖 | `"auto"` |
| `MEMTOMEM_INDEXING__WATCHER_POLL_INTERVAL_MS` | 轮询后端重新扫描所监视目录的间隔，100–60000 毫秒；原生后端忽略它。间隔越短，越早发现编辑，但每个进行监视的服务器进程在空闲时也会占用更多 CPU。两次扫描之间撤销的更改不会被发现。更改后请重启服务器 | `10000` |
| `MEMTOMEM_INDEXING__WATCHER_DEBOUNCE_MS` | 自动重新索引之前的静默时间，1–30000 毫秒 | `5000` |
| `MEMTOMEM_INDEXING__WATCHER_MAX_WAIT_MS` | 事件收集窗口的最大值，1–30000 毫秒；即使持续编辑也适用 | `30000` |
| `MEMTOMEM_INDEXING__AUTO_SUMMARIZE` | 配置了 LLM 时，为每个来源生成 AI 摘要 | `false` |
| `MEMTOMEM_INDEXING__SUMMARY_LANGUAGE` | AI 来源摘要的输出语言 | `"en"` |
| `MEMTOMEM_INDEXING__SUMMARY_MAX_INPUT_CHARS` | 发送给摘要 LLM 的来源字符数上限 | `3000` |
| `MEMTOMEM_INDEXING__SUMMARY_MAX_TOKENS` | 摘要输出的 token 上限 | `256` |

<a id="namespace-policy-rules"></a>
### 命名空间策略规则

路径通配模式 → 命名空间的映射，在索引时自动为文件打上标签，因此不必在每次 `mem_index` 调用中传入 `namespace=`。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_NAMESPACE__RULES` | `{path_glob, namespace}` 对象的 JSON 列表。使用 `pathspec.GitIgnoreSpec` 模式，不区分大小写。`{parent}` 和 `{ancestor:N}` 占位符会根据匹配的文件路径展开。索引文件时的解析顺序：显式的 `namespace=` 参数 → 其已存行共有的命名空间 → 其每日文件名所声明的命名空间（0.7.5+） → 会话绑定 → 规则（首个匹配） → `enable_auto_ns` → `default_namespace`。自 0.7.2 起，如果规则展开后的命名空间包含 `,` 或 `*`、为 `!system`、为空白，或是智能体工具会拒绝的 `agent-runtime:` 名称，则会像占位符展开为空的规则一样跳过，并继续解析。 | `[]` |
| `MEMTOMEM_NAMESPACE__DEFAULT_NAMESPACE` | 新分块的默认命名空间。自 0.7.2 起，未通过同样检查的值会让分块以无标签方式保存（`default`），`mm config set` 也会拒绝该值 | `"default"` |
| `MEMTOMEM_NAMESPACE__ENABLE_AUTO_NS` | 没有显式命名空间或适用规则时，根据文件的直接上级文件夹派生命名空间 | `false` |

示例（通过 `config.d/namespace.json`，以 APPEND 方式合并）：

```json
{"namespace": {"rules": [
  {"path_glob": "docs/**", "namespace": "docs"},
  {"path_glob": "projects/{parent}/**", "namespace": "proj/{parent}"}
]}}
```

<a id="reranking"></a>
### 重排序

交叉编码器重排序默认完全在本地运行，不需要外部 API。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_RERANK__ENABLED` | 启用对混合检索结果的重排序。`mem_config` 会更改运行中的服务器；使用 `mm config set` 之后，请重启运行中的 MCP 服务器 | `false` |
| `MEMTOMEM_RERANK__PROVIDER` | `fastembed`（本地 ONNX）/ `cohere`（外部 API）/ `local`（sentence-transformers `CrossEncoder`，本地）。`local` 需要另行安装 `sentence-transformers`；memtomem 的附加组件都不包含它。此时 `MEMTOMEM_RERANK__MODEL` 接受 sentence-transformers 模型名称（例如 `cross-encoder/ms-marco-MiniLM-L-6-v2`）。通常建议使用 `fastembed` | `"fastembed"` |
| `MEMTOMEM_RERANK__MODEL` | 模型名称；其形式取决于提供商（fastembed 目录 ID、Cohere Rerank 模型或 sentence-transformers 模型名称）。使用 `fastembed` 处理非英文内容时，请使用 `onnx-community/gte-multilingual-reranker-base`（341 MB；memtomem 会自行向 fastembed 注册它，无需设置；自 0.7.17 起加载固定且经过校验和验证的修订版，见[模型下载](/zh-cn/guides/privacy/#model-downloads)）。`jinaai/jina-reranker-v2-base-multilingual` 仍可使用，但大小为 1.1 GB，且其模型许可证（CC-BY-NC-4.0）不允许商业使用。如果查询中有用其他文字（例如中文）书写的词语，会跳过已知仅支持英文的模型，包括默认模型（0.8.1）。`mm init` 的任何预设都不会开启重排序，因此请同时设置 `MEMTOMEM_RERANK__ENABLED=true` | `"Xenova/ms-marco-MiniLM-L-6-v2"` |
| `MEMTOMEM_RERANK__API_KEY` | 仅在 `provider=cohere` 时需要 | `""` |
| `MEMTOMEM_RERANK__OVERSAMPLE` | 候选池相对 `response_top_k` 的倍数。候选池大小为 `max(response_top_k, min_pool, min(max_pool, int(oversample * response_top_k)))`。 | `2` |
| `MEMTOMEM_RERANK__MIN_POOL` | 下限，重排序器处理的候选数不会低于该值 | `20` |
| `MEMTOMEM_RERANK__MAX_POOL` | 过采样候选池的上限；`top_k` 或 `min_pool` 更大时，以较大者为准 | `200` |
| `MEMTOMEM_RERANK__TOP_K` | 已弃用的旧候选池大小；存在时会迁移到 `min_pool` | `20` |

<a id="search"></a>
### 搜索

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_SEARCH__DEFAULT_TOP_K` | 默认结果数量 | `10` |
| `MEMTOMEM_SEARCH__BM25_CANDIDATES` | BM25 候选池大小 | `50` |
| `MEMTOMEM_SEARCH__DENSE_CANDIDATES` | 稠密向量候选池大小 | `50` |
| `MEMTOMEM_SEARCH__RRF_K` | Reciprocal Rank Fusion（倒数排名融合）常数 | `60` |
| `MEMTOMEM_SEARCH__ENABLE_BM25` | 启用关键词检索器 | `true` |
| `MEMTOMEM_SEARCH__ENABLE_DENSE` | 启用语义向量检索器 | `true` |
| `MEMTOMEM_SEARCH__RRF_WEIGHTS` | `[BM25, Dense]` 的 RRF 权重（JSON 列表，REPLACE 合并） | `[1,1]` |
| `MEMTOMEM_SEARCH__TOKENIZER` | FTS 分词器：`unicode61` 或 `kiwipiepy` | `"unicode61"` |
| `MEMTOMEM_SEARCH__CACHE_TTL` | 搜索结果缓存的 TTL（秒） | `30` |
| `MEMTOMEM_SEARCH__SYSTEM_NAMESPACE_PREFIXES` | 在默认的 `namespace=None` 搜索中隐藏的命名空间前缀（JSON 列表，APPEND 合并）。`namespace="!system"` 显式应用同样的排除，因此也会覆盖活动的会话或智能体命名空间；它只能作为完整的值使用 | `["archive:","agent-runtime:"]` |

<a id="decay-time-based-scoring"></a>
### 时间衰减（基于时间的评分）

对混合检索分数应用的半衰期衰减系数，会逐渐降低较旧分块的优先级。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_DECAY__ENABLED` | 启用基于时间的衰减加权 | `false` |
| `MEMTOMEM_DECAY__HALF_LIFE_DAYS` | 以天计的半衰期，每经过一个周期，分块的贡献减半 | `30` |

<a id="mmr-diversity-rerank"></a>
### MMR（多样性重排序）

最大边际相关性（Maximal Marginal Relevance）重排序。它减少排在前面的结果之间的重复，加入不同角度的内容；在时间衰减和分数加权之后运行。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_MMR__ENABLED` | 启用 MMR 多样性重排序 | `false` |
| `MEMTOMEM_MMR__LAMBDA_PARAM` | 0.0–1.0。`0.0` = 多样性最大，`1.0` = 相关性最大 | `0.7` |

<a id="access-frequency-boost"></a>
### 访问（频率加权）

基于频率的系数，提升经常被访问的分块。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_ACCESS__ENABLED` | 启用访问频率加权 | `false` |
| `MEMTOMEM_ACCESS__MAX_BOOST` | 分数系数上限（必须 `>= 1.0`） | `1.5` |

<a id="importance-metadata-boost"></a>
### 重要性（元数据加权）

根据分块的元数据特征（标签、大小、位置等）得出、叠加在搜索分数之上的系数。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_IMPORTANCE__ENABLED` | 启用重要性加权 | `false` |
| `MEMTOMEM_IMPORTANCE__MAX_BOOST` | 分数系数上限（必须 `>= 1.0`） | `1.5` |
| `MEMTOMEM_IMPORTANCE__WEIGHTS` | 重要性特征的权重向量（JSON 列表，REPLACE 合并） | `[0.3,0.2,0.3,0.2]` |

<a id="query-expansion"></a>
### 查询扩展

用相关标签、标题或 LLM 生成的词语扩充原始查询，以提高召回率。`strategy=llm` 使用下文的 LLM 部分。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_QUERY_EXPANSION__ENABLED` | 启用查询扩展 | `false` |
| `MEMTOMEM_QUERY_EXPANSION__MAX_TERMS` | 最多附加的词语数 | `3` |
| `MEMTOMEM_QUERY_EXPANSION__STRATEGY` | `tags` / `headings` / `both` / `llm` | `"tags"` |

<a id="context-window"></a>
### 上下文窗口

由小到大的检索：返回每条搜索命中前后 ±N 个相邻分块，有助于在长文档中恢复零散的上下文。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_CONTEXT_WINDOW__ENABLED` | 启用上下文窗口扩展 | `false` |
| `MEMTOMEM_CONTEXT_WINDOW__WINDOW_SIZE` | 每条命中的 ±N 个相邻分块（`0`–`10`） | `2` |

<a id="llm-summarisation--query-expansion-backend"></a>
### LLM（摘要 · 查询扩展后端）

由 `query_expansion.strategy=llm`、整合摘要和其他基于 LLM 的功能共用的 LLM 后端。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_LLM__ENABLED` | 启用基于 LLM 的功能 | `false` |
| `MEMTOMEM_LLM__PROVIDER` | `ollama` / `openai` / `anthropic` / 兼容端点 | `"ollama"` |
| `MEMTOMEM_LLM__MODEL` | 模型名称。空 = 提供商各自的默认值 | `""` |
| `MEMTOMEM_LLM__BASE_URL` | 端点 URL | `"http://localhost:11434"` |
| `MEMTOMEM_LLM__API_KEY` | 付费提供商的 API 密钥 | `""` |
| `MEMTOMEM_LLM__MAX_TOKENS` | 生成 token 上限 | `1024` |
| `MEMTOMEM_LLM__TIMEOUT` | 请求超时（秒） | `60` |

<a id="tool-exposure"></a>
### 工具公开

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_TOOL_MODE` | `core`（9 个名称，包括 `mem_do`）/ `standard`（39）/ `full`（当前的 98 个工具，没有已弃用的别名） | `core` |
| `MEMTOMEM_EXTRA_TOOLS` | 在 `MEMTOMEM_TOOL_MODE` 之外单独公开的已注册工具名称，以逗号分隔，例如 `mem_update_coverage`。在服务器启动时读取；未知名称会记录到日志并忽略 | `""` |

### Web UI

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_WEB__MODE` | `prod`（标准的 Simple/Advanced 页面，包括 Settings 下的 Namespaces）/ `dev`（另外加入维护者页面：Sessions、Search Runs、Quality Lab、Working Memory、Procedures、Health Report、Redaction）。启动时可以用 `mm web --mode` 和 `mm web --dev` 覆盖。 | `prod` |
| `MEMTOMEM_WEB__HOST` | `mm web` 的绑定地址；可用 `--host` 覆盖 | `127.0.0.1` |
| `MEMTOMEM_WEB__PORT` | `mm web` 的绑定端口；可用 `--port` 覆盖 | `8080` |
| `MEMTOMEM_WEB__CSRF_ENFORCE` | 在会更改数据的 Web UI 端点上强制进行 CSRF 防护。只应在紧急回退时关闭。 | `true` |

<a id="lifecycle-policies--webhooks"></a>
### 生命周期策略与 webhook

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_POLICY__ENABLED` | 运行 PolicyScheduler（auto_archive / auto_promote / auto_expire / auto_tag） | `false` |
| `MEMTOMEM_POLICY__SCHEDULER_INTERVAL_MINUTES` | 调度器的运行间隔 | `60` |
| `MEMTOMEM_POLICY__MAX_ACTIONS_PER_RUN` | 每次按计划运行策略时的累计操作上限 | `100` |
| `MEMTOMEM_WEBHOOK__ENABLED` | 启用记忆事件的出站 webhook | `false` |
| `MEMTOMEM_WEBHOOK__URL` | webhook 目标 URL | `""` |
| `MEMTOMEM_WEBHOOK__EVENTS` | 要发送的事件类型（JSON 列表，APPEND 合并） | `["add","delete","search"]` |
| `MEMTOMEM_WEBHOOK__SECRET` | HMAC 签名密钥 | `""` |
| `MEMTOMEM_WEBHOOK__TIMEOUT_SECONDS` | HTTP 超时 | `10` |
| `MEMTOMEM_WEBHOOK__ALLOW_PRIVATE_HOSTS` | 允许发送到本机或局域网内的接收方。关闭时，URL 的主机不能解析为私有、回环、链路本地或保留地址；该检查在打开套接字时进行，而不仅在启动时进行。 | `false` |
| `MEMTOMEM_WEBHOOK__PROXY` | 显式的正向代理（`http://` 或 `https://`）。webhook 绝不使用环境中的 `HTTP(S)_PROXY`；设置代理后，由代理连接接收方，地址策略也由代理负责执行。 | `""` |

<a id="consolidation-schedule"></a>
### 整合计划

定期把近似重复的记忆分组，并压缩为归档摘要的后台任务。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_CONSOLIDATION_SCHEDULE__ENABLED` | 运行整合调度器 | `false` |
| `MEMTOMEM_CONSOLIDATION_SCHEDULE__INTERVAL_HOURS` | 调度间隔（小时） | `24` |
| `MEMTOMEM_CONSOLIDATION_SCHEDULE__MIN_GROUP_SIZE` | 进行整合的最小分组大小 | `3` |
| `MEMTOMEM_CONSOLIDATION_SCHEDULE__MAX_GROUPS` | 每次运行处理的最大分组数 | `10` |

<a id="warmup"></a>
### 预热

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_WARMUP__ENABLED` | MCP 服务器启动时，在后台任务中预先加载本地嵌入/重排序模型。远程提供商会跳过。 | `false` |

<a id="health-watchdog"></a>
### 健康监视

后台任务定期执行健康检查和自动维护。来源缺失时，系统会将其隔离并从搜索结果中隐藏，保留已索引的分块（同时位于索引根目录和 `indexing.retain_missing_dirs` 之下的来源仍可搜索，除非因其他原因被隔离）；要清除其分块，需要显式运行 `mm gc orphan-sources --apply`。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_HEALTH_WATCHDOG__ENABLED` | 运行健康监视 | `false` |
| `MEMTOMEM_HEALTH_WATCHDOG__HEARTBEAT_INTERVAL_SECONDS` | 心跳间隔 | `60` |
| `MEMTOMEM_HEALTH_WATCHDOG__DIAGNOSTIC_INTERVAL_SECONDS` | 诊断检查间隔 | `300` |
| `MEMTOMEM_HEALTH_WATCHDOG__DEEP_INTERVAL_SECONDS` | 深度扫描间隔 | `3600` |
| `MEMTOMEM_HEALTH_WATCHDOG__MAX_SNAPSHOTS` | 快照保留上限 | `1000` |
| `MEMTOMEM_HEALTH_WATCHDOG__ORPHAN_CLEANUP_THRESHOLD` | 缺失来源数量达到此阈值时，自动维护任务会将其隔离（不删除分块） | `10` |
| `MEMTOMEM_HEALTH_WATCHDOG__AUTO_MAINTENANCE` | 执行自动维护 | `true` |

<a id="scheduler"></a>
### 调度器

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_SCHEDULER__ENABLED` | 为已注册的维护任务启用 cron 调度 | `false` |
| `MEMTOMEM_SCHEDULER__MAX_CONCURRENT_JOBS` | 同时运行的计划任务的最大数量 | `1` |
| `MEMTOMEM_SCHEDULER__DEFAULT_TIMEZONE` | 计划所用的时区；Phase A 支持 `utc` | `"utc"` |
| `MEMTOMEM_SCHEDULER__RUNNER_TIMEOUT_SECONDS` | 单次计划任务运行的超时 | `300` |

<a id="session-summary"></a>
### 会话摘要

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_SESSION_SUMMARY__AUTO` | 添加的分块足够多时，在 `mem_session_end` 时自动生成 LLM 摘要 | `true` |
| `MEMTOMEM_SESSION_SUMMARY__MIN_CHUNKS` | 运行自动摘要所需的最少分块数 | `5` |
| `MEMTOMEM_SESSION_SUMMARY__MAX_SUMMARY_TOKENS` | 输出 token 上限 | `500` |
| `MEMTOMEM_SESSION_SUMMARY__MAX_INPUT_CHARS` | 组合后的输入超过该大小时，跳过自动摘要 | `60000` |
| `MEMTOMEM_SESSION_SUMMARY__MAX_SUMMARY_LINKS` | 摘要到来源分块的链接数上限 | `50` |
| `MEMTOMEM_SESSION_SUMMARY__EXPANSION_LOOKUP_TOP_K` | 用于补救搜索的会话摘要分块数 | `3` |
| `MEMTOMEM_SESSION_SUMMARY__EXPANSION_SCORE_THRESHOLD` | 进行补救扩展所需的最低摘要分数 | `0.3` |
| `MEMTOMEM_SESSION_SUMMARY__EXPANSION_RESCUE_WEIGHT` | 补救所得源文件命中的 RRF 输入权重 | `0.5` |

<a id="session-tracing"></a>
### 会话追踪

把会话命令的执行情况追踪到 JSONL 文件，也可以选择发送到 Langfuse。默认关闭。`payload_mode` 默认为 `metadata`，不记录载荷正文；`redacted` 保留遮蔽密钥后的正文，`full` 保留完整正文。自 0.7.10 起，这些设置无法通过 MCP 更改：`mem_config` 和 `mem_do(action="config")` 仍可读取，但会拒绝更改，并给出终端命令 `mm config set session_trace.<field> <value>`。`mm config set` 和 Web UI 的 `PATCH /api/config` 仍可更改。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_SESSION_TRACE__ENABLED` | 启用会话执行追踪 | `false` |
| `MEMTOMEM_SESSION_TRACE__JSONL_ENABLED` | 写入 JSONL 输出目标 | `true` |
| `MEMTOMEM_SESSION_TRACE__JSONL_PATH` | JSONL 输出文件路径 | `"~/.memtomem/traces/session-traces.jsonl"` |
| `MEMTOMEM_SESSION_TRACE__LANGFUSE_ENABLED` | 把追踪发送到 Langfuse 输出目标 | `false` |
| `MEMTOMEM_SESSION_TRACE__LANGFUSE_PUBLIC_KEY` | Langfuse 公钥 | `""` |
| `MEMTOMEM_SESSION_TRACE__LANGFUSE_SECRET_KEY` | Langfuse 密钥 | `""` |
| `MEMTOMEM_SESSION_TRACE__LANGFUSE_HOST` | Langfuse 主机 URL | `""` |
| `MEMTOMEM_SESSION_TRACE__SAMPLING_RATE` | 0.0–1.0。所记录会话的比例 | `1` |
| `MEMTOMEM_SESSION_TRACE__PAYLOAD_MODE` | `metadata`（无正文）/ `redacted`（遮蔽密钥后的正文）/ `full`（完整正文） | `"metadata"` |
| `MEMTOMEM_SESSION_TRACE__MAX_PAYLOAD_CHARS` | 追踪中保留的载荷字符数上限 | `10000` |

设置 `langfuse_enabled=true` 时，需要安装 `langfuse` 附加组件，并同时设置公钥和密钥，否则启动校验会失败。

<a id="logging"></a>
### 日志

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_LOG_LEVEL` | `DEBUG` / `INFO` / `WARNING` / `ERROR`。适用于 MCP 服务器，自 0.8.0 起也适用于 `mm web` | `INFO` |
| `MEMTOMEM_LOG_FORMAT` | 日志格式：`text` 或 `json`。适用于 MCP 服务器，自 0.8.0 起也适用于 `mm web` | — |

<a id="hooks--context-gateway"></a>
### 钩子 / Context Gateway

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_HOOKS__TARGET_SCOPE` | 由 memtomem 管理的 Claude Code 设置钩子的范围：`user`、`project_shared` 或 `project_local` | `"user"` |
| `MEMTOMEM_CONTEXT_GATEWAY__KNOWN_PROJECTS_PATH` | Context Gateway 的 Web UI 项目注册表 | `"~/.memtomem/known_projects.json"` |
| `MEMTOMEM_CONTEXT_GATEWAY__EXPERIMENTAL_CLAUDE_PROJECTS_SCAN` | 把 `~/.claude/projects/<encoded>` 目录名解码为项目根目录并扫描（包括未经验证的候选） | `false` |
| `MEMTOMEM_CONTEXT_GATEWAY__AUTO_DISPLAY_CONFIGURED_PROJECTS` | 只有当扫描到的项目根目录带有可识别的运行时标记（`.claude`/`.gemini`/`.codex`/`.agents`/`.kimi`/`.memtomem`）时，才自动显示该项目 | `true` |

写入用户层前，必须明确允许向主机写入。配置中没有 `USER_TIER_ENABLED` 配置字段。

<a id="maintenance"></a>
### 维护

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_MAINTENANCE__EXPERIMENTAL_DUPLICATE_BRIEF` | 实验性。设为 `true` 时，`mem_dedup_scan` 会在候选对的每个成员下打印存储中关于它的信息（标题、命名空间、范围、标签、有效期窗口、只读标志、在来源中的位置、关系和链接），并用一行指明两个成员不同的字段。扫描选择和排列候选对的方式不变，也不更改任何内容；每对的输出约为原来的三倍。请在 `config.json` 中或用该变量设置；`mm config set` 和 `mem_config` 不能更改它 | `false` |

<a id="advanced--operator-paths"></a>
### 高级 / 运维路径

这些进程级变量不属于分层的 `config.json` / `config.d` 模型。

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_WIKI_PATH` | 更改 wiki 的存储位置 | `~/.memtomem-wiki` |
| `MEMTOMEM_FASTEMBED_CACHE` | 更改 ONNX / FastEmbed 模型缓存（先于 `FASTEMBED_CACHE_PATH` 检查）。在 macOS/Linux 的默认路径新建时，权限为 `0700` | `~/.memtomem/cache/fastembed` |
| `MEMTOMEM_INDEX_DEBOUNCE_QUEUE` | 更改文件监视器的防抖队列文件 | 状态目录 |

<a id="embedding-provider-comparison"></a>
### 嵌入提供商比较

| 提供商 | GPU | 费用 | 说明 |
|---|---|---|---|
| `onnx` | 不需要 | 免费 | 通过 fastembed 内置。使用默认模型时，首次运行约 490 MB |
| `ollama` | 不需要 | 免费 | 需要 Ollama。`ollama pull nomic-embed-text` |
| `openai` | 不需要 | 付费 | 需要 API 密钥 |

> 完整列表：上游仓库中的 [configuration.md](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/configuration.md)。

<a id="defaults-from-pinned-sources"></a>
## 取自固定版本源代码的默认值

上述默认值是应用初始化预设之前的结构声明值。`mm init` 可能会更改提供商、维度和记忆目录。OTLP 和 Langfuse 需要分别启用。请把环境变量传给 MCP 子进程，然后重新连接。

<a id="core-additional-settings"></a>
### Core 的其他设置

| 变量 | 说明 | 默认值 |
|---|---|---|
| `MEMTOMEM_ENTITY_BOOST__ENABLED` | 启用按查询实体的分数加权 | `false` |
| `MEMTOMEM_ENTITY_BOOST__MAX_BOOST` | 实体分数系数的最大值 | `1.5` |
| `MEMTOMEM_ENTITY_BOOST__MIN_CONFIDENCE` | 实体置信度的最小值 | `0` |
| `MEMTOMEM_ENTITY_BOOST__QUERY_ENTITY_TYPES` | 用于匹配查询的实体类型 | `["date","person","technology"]` |
| `MEMTOMEM_INDEXING__EXTRACT_ENTITIES` | 索引时提取实体 | `true` |
| `MEMTOMEM_MEMORY__AUTHOR` | 在用 [`--entry-files`](/zh-cn/ltm/cli/#mm-mem-init--rescan--rescan-files) 设置的仓库中，共享记忆的 `author:` 标签所用的名称。为空时使用 `git config user.name`（0.8.1） | `""` |
| `MEMTOMEM_RERANK__TIMEOUT_S` | 重排序器超时（秒） | `30` |
