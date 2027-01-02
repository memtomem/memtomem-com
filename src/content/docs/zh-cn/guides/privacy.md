---
title: 本地优先与隐私
description: 哪些数据默认保存在本地，memtomem 如何保护敏感信息，启用哪些功能会访问网络。
---

memtomem 默认将记忆和搜索索引保存在本机。只有配置了外部服务或远程连接，记忆内容才可能发往本机以外的地址。这些服务和连接包括远程嵌入、LLM、重排序、远程 MCP/LTM、webhook、Toolgraph 服务器和 Langfuse 追踪。另外，本地 ONNX 模型会通过网络下载模型文件（见[模型下载](#model-downloads)）。

<a id="30-second-boundary-check"></a>
## 30 秒检查哪些数据会发往外部

| 功能 | 默认设置 | 数据会发往本机以外的地址吗？ |
|---|---|---|
| SQLite 存储、BM25 搜索、本地 ONNX 嵌入/重排序 | 本地 | 不会，除非你另行同步或公开这些文件 |
| MCP `stdio`、STM 缓存/指标、回环地址上的 Web UI | 本地 | 不会，但与你选择的上游 MCP 服务器之间的流量，以及指定了已连接集合的 `collection_search` 调用除外（见实时搜索集合一行） |
| 远程 Ollama、兼容 OpenAI 的嵌入/LLM、Cohere 重排序 | 自行启用 | 会，发送到所配置的端点 |
| 远程 MCP/LTM、webhook、Toolgraph、Langfuse | 自行启用 | 会，取决于该集成的配置 |
| 实时搜索集合（`mm collection`、`collection_search`；0.7.16） | 自行启用，按次搜索 | 会：每次搜索指定已连接的集合时，查询会发送到 Notion 或 Slack |
| `mm search --translate en`（0.7.16） | 自行启用，按次搜索 | 所配置的 LLM 端点在远程时会：查询会发送到该端点进行翻译 |

只有在搜索时指定已连接的实时搜索集合，系统才会向相应的服务发送查询：Notion（`mcp.notion.com`）搜索你的工作区，Slack（`slack.com/api`）搜索公共频道的消息。建立连接时也会访问提供商：连接 Notion 时需要登录，并用固定的关键词执行一次测试搜索（`memtomem connection check`），Slack 会检查令牌。如果 Notion 的工作区过滤失效，查询可能会到达与你的工作区相连的来源；memtomem 如果从 Notion 的响应中检测到这种情况，会尽力阻止该连接上的后续搜索，直到你重新连接（见 [`mm collection`](/zh-cn/ltm/cli/#mm-collection)）。集合调用不会进入 memtomem 自身的搜索历史、缓存和 webhook；MCP 客户端、shell 以及任何代理仍各自保留历史。`mm uninstall` 不会删除连接凭据。

<a id="model-downloads"></a>
### 模型下载

[安装脚本](/zh-cn/guides/quickstart/#1-install)会在缺少 uv 时从 GitHub 下载 uv；此外，还会从 PyPI 下载 memtomem 及其依赖，通过 uv 下载 Python 3.12，并从 Hugging Face 下载搜索模型。

本地 ONNX 嵌入和重排序在你的机器上运行，但模型文件来自网络。

- **固定版本的模型**。`fp32` 嵌入模型 `intfloat/multilingual-e5-small` 和 `sentence-transformers/all-MiniLM-L6-v2`，以及多语言重排序器 `onnx-community/gte-multilingual-reranker-base`（0.7.17），都从固定的 Hugging Face 修订版获取：只下载 fastembed 会打开的文件，并用 SHA-256 摘要校验每个运行时文件（GTE 重排序器的下载还包括模型卡和许可证文件，这些不校验）。它们没有 fastembed 的备用 URL。如果该修订版已有经过验证的缓存，加载时不需要连接 Hub；设置 `HF_HUB_OFFLINE=1` 时不会下载任何内容。GTE 重排序器无法加载或未通过校验时，会记录到日志，搜索在不重排序的情况下继续。
- **其他目录内模型**，包括默认的 `rerank.model` `Xenova/ms-marco-MiniLM-L-6-v2`：需要某个模型而缓存中没有其 Hugging Face 快照时，会从 Hugging Face Hub 下载文件。下载失败时，fastembed 可能会改用自己的下载 URL。只通过这种备用方式缓存的模型没有 Hugging Face 快照，因此联网时每次加载都会重新从 Hub 下载，只有失败时才使用备用副本。
- **本地模型文件**。如果 `embedding.onnx_variant` 不是 `fp32`，系统会从 `embedding.onnx_artifact_path` 加载本地导出的嵌入模型文件，无需下载。

获取的只是模型文件（权重、分词器和配置；GTE 重排序器还包括模型卡和许可证文件），不会发送任何记忆内容。memtomem 在这些下载中关闭了 huggingface_hub 的遥测。

- fastembed 模型缓存在 `~/.memtomem/cache/fastembed/`（memtomem 在 macOS 和 Linux 上创建该默认目录时，权限为 `0700`；已有缓存保持原来的权限，直到运行 `chmod 700 ~/.memtomem/cache/fastembed`；自定义的 `MEMTOMEM_FASTEMBED_CACHE` / `FASTEMBED_CACHE_PATH` 路径以及 Windows 权限不变）。可以用 `MEMTOMEM_FASTEMBED_CACHE`（优先检查）或 `FASTEMBED_CACHE_PATH` 更改缓存位置。memtomem 只应用 `.env` 文件中的 `MEMTOMEM_*` 键，因此请在 shell 环境或客户端的 `env` 中设置 `FASTEMBED_CACHE_PATH`。`rerank.provider=local`（sentence-transformers）则使用 Hugging Face 的默认缓存。
- 联网时，`mm warmup` 会提前下载并加载所配置的本地模型。
- 仅关键词模式（`embedding.provider=none`，即 Minimal 预设）不下载嵌入模型。

如需完全在本地运行，请选用 Minimal 预设或本地 ONNX 模型（后者会下载模型文件，见[模型下载](#model-downloads)），让 Web UI 和守护进程保持在回环地址上，并且不要配置可选的远程提供商。

<a id="local-first-defaults"></a>
## 默认存储位置和网络连接

- **存储** — 默认存储是本地 SQLite（`~/.memtomem/`）。MCP 使用 stdio 连接时不会开放网络端口。`mm web` 默认绑定到回环地址。
- **嵌入** — 只用关键词搜索时不需要嵌入服务。内置的 ONNX（fastembed）在本地进行推理，并按[模型下载](#model-downloads)所述下载模型文件。只有手动配置后，系统才会使用 Ollama 或兼容 OpenAI 的服务。
- **重排序** — 启用重排序时，默认提供商是本地 ONNX（fastembed），不需要外部 API。
- **ONNX Runtime 遥测** — 自 1.29 起，官方 ONNX Runtime 构建在 Linux 和 macOS 上默认向 Microsoft 上传遥测数据。自 memtomem 0.6.8 起，导入该包时会设置 `ORT_DISABLE_TELEMETRY=1`，默认关闭服务器、`mm` CLI 和 Web UI 的遥测。若环境中已有该变量，则保留原值。要允许上传，请在导入前设置 `ORT_DISABLE_TELEMETRY=0`。固定到 memtomem 0.8.1 的 Claude Code、Codex、OpenCode、[Antigravity CLI](/zh-cn/guides/connect-ai-client/#antigravity-cli-plugin) 和 [Cursor](/zh-cn/guides/connect-ai-client/#cursor-plugin) 插件，以及按 0.8.1 提交安装的 [Hermes 插件](/zh-cn/guides/connect-ai-client/#hermes-agent)，也会在服务器的启动环境中设置 `ORT_DISABLE_TELEMETRY=1`，Hermes 目录目前固定的提交同样如此。早于 0.6.8 的服务器在导入时不会设置该变量，因此用手动条目启动这类版本时，除非条目自行设置该变量，否则遥测处于开启状态。如果某个程序在导入 memtomem 之前就初始化了 `onnxruntime`，则不在此范围内。在 Windows 上，ONNX Runtime 不读取该变量，而是发出 ETW 事件，Windows 只在有跟踪会话收集时才会记录这些事件。
- **STM 代理** — 默认的客户端传输方式是 stdio。持久化的响应缓存、指标和反馈是 `~/.memtomem/` 下的本地 SQLite 文件；与上游 MCP 服务器和远程 LTM 的通信取决于各自的连接配置。
- **无需账户** — 不需要登录或注册即可使用。
- **可能向外发送数据的可选功能** — 兼容 OpenAI 的嵌入、Cohere 重排序、非回环地址的 Ollama、外部压缩/提取 LLM、远程 MCP/LTM、webhook、Toolgraph 和 Langfuse 可能会把数据传输到所配置的端点；`mm init` 和 `mm status` 会显示所配置的远程嵌入、LLM 和重排序端点，方便核对数据去向。STM 调用外部 LLM 时，`privacy_scan_enabled`（默认开启）会在调用之前检查凭据，命中时改为在本地处理；关闭它会在不扫描的情况下发送上游响应，并在目标为外部时触发启动警告。嵌入相关性评分器有自己的 `relevance_scorer.privacy_scan_enabled`（默认开启）：命中时，该次处理改用 BM25 排序，不发送任何内容。

<a id="filesystem-protection"></a>
## 文件系统保护

数据目录（`~/.memtomem/`）以 `0o700` 权限创建，其中的文件以 `0o600`（仅所有者可读写）写入。另外，存放服务器 pid/锁文件的运行时目录（`$XDG_RUNTIME_DIR/memtomem` 或 `/tmp/memtomem-<uid>`）以 `0o700` 创建；如果该目录对同组或其他用户开放了访问权限，服务器会拒绝启动。

<a id="secret-protection"></a>
## 密钥保护

memtomem 会在多个环节检查内容，防止疑似凭据、令牌或密钥的信息被存入记忆库或共享到更大的范围。

- **LTM 密钥写入防护** — LTM 的写入路径在保存之前会检查 26 种密钥模式，包括 URL 中的密码、`Authorization: Bearer` 标头，以及 `*_TOKEN=` / `*_SECRET=` 赋值。防护还会读取条目写入时附带的标题和标签，以及解析了 JSON 风格转义（`\"`、`\n`、`\t`、`\uXXXX`）之后的文本副本。令牌模式使用 ASCII 单词边界（`[A-Za-z0-9_]`），因此紧邻韩文（包括韩语助词）、日文假名、汉字，或位于带重音拉丁字母之后的令牌也会被发现并拒绝。以前保存的笔记不会自动重新扫描；请按层用 `mm mem rescan --scope <tier>`（已保存的记忆分块）和 `mm context rescan --scope <tier>`（Context Gateway 构件）检查，两者各自只覆盖自己的存储。
- **STM 敏感内容检测** — 包含凭据模式的响应（例如 `sk-…`、`ghp_…`、AWS `AKIA…`、JWT、私钥，包括紧邻韩文、假名、汉字或带重音拉丁字母的凭据）不会进入响应缓存和选择遥测。在 `exposure.profile=strict` 下，元数据匹配凭据模式的上游工具会以 `sensitive_metadata` 的理由排除（电子邮件地址不会导致工具被排除），并且即使 `otlp.enabled=false`，也会对照凭据模式检查 `otlp.endpoint`。外部 LLM 压缩的隐私扫描命中时，改为在本地截断。`stm_compression_feedback` 报告的 `missing` 文本如果被标记，会以占位符代替原文保存。随附的 STM 运行时不会把响应写入 LTM。
- **STM 错误文本摘要** — 异常消息可能会引用 URL 查询、参数或标头的一部分，因此 STM 不保存也不显示它们。
  - **抛出异常的调用**：经代理的调用抛出异常时，MCP 客户端收到的错误、`proxy_metrics.error_message`、`stm_proxy_health` 中的 `startup connect failed` 行以及 `extract_error` / `index_error` 列只给出异常类型（`ConnectError`、`HTTP 401 (HTTPStatusError)`），运行时日志行也是如此。
  - **上游的 `isError` 结果**：仍会原样传给客户端，只有保存的记录行会概括为 `upstream isError (<n> chars)`。
  - **保留的内容**：由 STM 自己生成的失败信息（熔断器打开、响应过大、策略拒绝）保留其消息；记录的回溯保留各帧和每个异常的类名，消息则变为 `[message withheld]`。设置 `MEMTOMEM_STM_LOG_EXCEPTION_TEXT=true` 会在服务器和守护进程日志中恢复完整文本（启动时读取）；钩子和配置失败时的 stderr 行始终不显示该文本。除非设置了 `MEMTOMEM_STM_LOG_DEPENDENCIES`，来自 `memtomem_stm` 之外的日志记录器且低于 WARNING 的记录不会进入日志。
- **索引时排除凭据** — LTM 索引使用内置的凭据拒绝列表（`oauth_creds.json`、`credentials*`、`id_rsa*`、`*.pem`、`*.key`、`.ssh/**` 等）。用户的 `!negation` 模式无法重新启用这些内置模式所排除的文件。
- **共享时重新扫描** — `mem_agent_share` 把记忆复制到更大的命名空间时，脱敏防护会重新扫描，并在共享时阻止形似密钥的内容。
- **Context Gateway** — 写入或移动到 `project_shared` 层（由 git 跟踪）时，一旦检测到密钥就会强制拒绝，也不能用 `--force` 绕过（git 历史是永久的）。`user` 和 `project_local` 层允许在审核后覆盖，但设置同步除外：含有凭据的规范文件 `.memtomem/settings.json` 在任何层都会被拒绝，因为该规范文件由 git 跟踪。

<a id="query-privacy-stm-surfacing"></a>
## 查询隐私（STM 记忆提示）

STM 的记忆提示功能从每次工具调用中提取查询来搜索 LTM。你可以控制查询文本的保留方式。

- `MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT=false` — 不保存原始文本，而是保存使用反馈数据库的密钥计算的 `hmac-sha256:<16-hex>` 摘要（0.7.9 之前写入的行保留其 `sha256:` 摘要）。`surface` webhook 的 `query` 也发送同样的摘要。
- `MEMTOMEM_STM_SURFACING__QUERY_RETENTION_DAYS`（默认 `30`）— 超过指定天数后，清除反馈数据库中保留的原始查询文本。
- **跳过敏感查询（`sensitive_query`）** — 如果查询本身或用于生成查询的原始参数、模板匹配凭据或电子邮件地址的模式（包括紧邻韩文、假名、汉字或带重音拉丁字母的凭据，以及后接助词的电子邮件地址），该次调用会在访问 LTM 之前跳过记忆提示：不运行摘要搜索，不提供任何内容（包括 Pinned Context），不产生 `surfacing_events` 行或 `surface` webhook，只记录一条机会记录（`outcome="sensitive_query"`，需 `opportunities_enabled=true`）。这项检查无法关闭。对于没有配置模板的工具，只要智能体提供的 `context_query` / `_context_query` 本身没有问题，即使另一个参数带有密钥，仍可附上相关记忆。
- **机会日志** — 每次进入记忆提示流程的调用，都会记录其结束方式和参数的形态（参数个数、路径深度、常见文件扩展名），绝不记录键或值。可以用 `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_ENABLED=false` 关闭。
- **调用标识符** — 记忆提示事件会保存宿主的 `tool_use_id`、会话 ID 和智能体 ID，但绝不保存工作目录（`cwd`）。所提供的记忆只以其路径和预览文本的带密钥哈希记录。
- **跳过写入工具** — 对会改变状态的上游工具，自动停用记忆提示。

<a id="no-lock-in"></a>
## 不被锁定

STM 会导入你现有的 MCP 服务器并进行代理，这一过程可以撤销。`mms eject` 把导入的服务器恢复到原宿主 MCP 客户端的配置中，并且只在确认恢复成功之后才删除 STM 条目。

<a id="trust-boundary--best-practices"></a>
## 信任边界与最佳实践

- STM 信任你的本地 AI 客户端和你所配置的上游 MCP 服务器。**请只代理你信任的上游服务器**。
- 可选的记忆提示守护进程绑定到回环地址（`127.0.0.1`），并以每次启动时生成的随机令牌进行身份验证。不要把 `MEMTOMEM_STM_DAEMON__HOST` 指向非回环地址。
- LTM Web UI（`mm web`）默认绑定到 `127.0.0.1`，并以 `403` 拒绝浏览器跨源的 `/api/*` 请求（`GET` 和写入），除非用 `--trusted-origin <hostname>` 显式允许该来源。
- 请通过 [GitHub 安全公告](https://github.com/memtomem/memtomem/security/advisories/new)或 contact@dapada.co.kr 报告漏洞，不要发布到公开 issue。

<a id="related"></a>
## 相关页面

- [LTM 环境变量](/zh-cn/ltm/configuration/)和 [STM 环境变量](/zh-cn/stm/configuration/) — 与隐私相关的全部设置
- [自动附上相关记忆](/zh-cn/stm/surfacing/) — 查询隐私与门控
- [Context Gateway](/zh-cn/ltm/context-gateway/) — 按层阻止密钥
- [多智能体协作](/zh-cn/ltm/multi-agent/) — 共享时的脱敏
