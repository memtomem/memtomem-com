---
title: 故障排查
description: 按操作步骤排查 Python 环境、初始化、搜索、MCP 客户端、Web UI 和 STM 的常见问题。
---

请从失败的那一步开始。每种解决方法的结尾都给出要重试的命令或指南章节。

<a id="1-environment-and-installation"></a>
## 1. 环境与安装

<a id="python-is-too-old-or-missing"></a>
### Python 版本过旧或缺失

```bash
python --version
uv python find 3.12
```

memtomem 需要 Python 3.12 或更高版本；使用 pipx 或 pip 时，请用 `python --version` 检查（在 Windows 上可以试试 `py --version`）。本站带有 `--python 3.12` 的 `uv tool install` 和 `uvx` 命令在 Python 3.12 上运行：uv 会使用已有的 3.12，默认在没有时下载。如果不允许 uv 下载 Python（配置中为 `python-downloads = "never"` 或 `"manual"`）或处于离线状态，而机器上只有更新的 Python，命令会以 `No interpreter found for Python 3.12` 停止。请先安装 Python 3.12（`uv python install 3.12` 在 `"manual"` 下可以下载，在 `"never"` 下不行），或把命令中的 `3.12` 改成你已有的 Python，例如 `--python 3.13`。然后重试[快速上手 → 运行设置](/zh-cn/guides/quickstart/#2-run-setup)。

### `uv: command not found`

请按照[官方安装指南](https://docs.astral.sh/uv/getting-started/installation/)安装 `uv`，重新打开终端并确认：

```bash
uv --version
```

### `mm: command not found` / `mms: command not found`

可执行文件所在目录可能不在 `PATH` 中。请运行与你的安装工具对应的命令，然后重新打开终端：

```bash
uv tool update-shell
```

使用 pipx 时，请运行 `pipx ensurepath`。然后重试 `mm --version` 或 `mms --version`。

<a id="mm---version-prints-an-old-version"></a>
### `mm --version` 打印的是旧版本

```bash
uv tool install 'memtomem[all]' --refresh
mm --version
```

<a id="2-initialization"></a>
## 2. 初始化

<a id="the-setup-wizard-is-unclear-or-a-model-download-fails"></a>
### 设置向导难以理解或模型下载失败

请回到不下载模型、结果确定的基线：

```bash
mm init --preset minimal --non-interactive --mcp skip
mm status
```

Minimal 只使用 BM25，不下载嵌入模型。确认关键词搜索可用后，再切换到 English (Recommended) 或 Korean-optimized 预设来启用语义搜索。

如果安装脚本或 `mm setup` 提示语义搜索已关闭（`Semantic search is off`），请运行它一并输出的命令。重新运行安装脚本或 `mm setup` 不会改变仅支持关键词搜索的存储。

<a id="configuration-or-database-is-not-created"></a>
### 没有创建配置或数据库

运行 `mm status`，查看它报告的配置和数据库路径。确认当前用户能写入上级目录，且 `~/.memtomem/` 不属于其他账户。然后重试初始化，不要一开始就靠删除目录或数据库来恢复。

<a id="3-ltm-write-and-search"></a>
## 3. LTM 写入与搜索

<a id="what-mm-status-should-show"></a>
### `mm status` 应当显示什么

正常的输出包括存储和数据库路径、嵌入提供商以及索引计数。首次添加或建立索引之前，分块数为零是正常的。

```bash
mm status
mm status --json
```

<a id="mm-add-cannot-write"></a>
### `mm add` 无法写入

1. 从 `mm status` 中查看数据库和记忆路径。
2. 确认当前用户拥有这些目录，并能写入。
3. 用一个简短且不含敏感信息的句子重试。
4. 如果涉及项目本地层，请在目标 Git 项目的根目录中运行。

返回[快速上手 → 验证记忆的保存与检索](/zh-cn/guides/quickstart/#3-verify-a-memory-round-trip)。

<a id="mm-search-returns-no-results"></a>
### `mm search` 没有返回结果

- 添加或建立索引后，确认 `mm status` 显示至少一个分块。
- 使用 Minimal 预设时，请搜索在已保存来源中原样出现的词语。
- 如果使用了命名空间，请传入相同的命名空间，或使用面向智能体的搜索流程。
- 对于外部文件，请确认运行 `mm index` 或导入后，返回的来源数量有变化。

```bash
mm search "EXACT_WORDS_FROM_THE_SOURCE"
```

来源检查和重复运行检查见[为已有内容建立索引和导入](/zh-cn/ltm/index-and-import/)。如果通过 MCP 按 ID 编辑或删除分块（`mem_edit`、`mem_delete`，或 `mem_do` 的 `edit`/`delete`），或使用 Web UI 的分块路由时返回 `source_unmanaged`，说明该分块来自以显式路径索引的文件，且不在 `indexing.memory_dirs`（`MEMTOMEM_INDEXING__MEMORY_DIRS`）、已注册的项目层和 `~/.memtomem/uploads` 的任何一处之内；请直接编辑或删除该外部文件，然后重新索引。

<a id="4-plugin-and-mcp-connection"></a>
## 4. 插件与 MCP 连接

<a id="the-client-does-not-support-plugin-commands"></a>
### 客户端不支持插件命令

Claude Code 和 Codex 有本站所述的官方插件安装方式。其他客户端可能不识别 `/plugin` 或 `codex plugin`，请改用[连接 AI 客户端](/zh-cn/guides/connect-ai-client/)中只注册 MCP 的配置。

<a id="the-agent-cannot-see-memtomem-tools"></a>
### 智能体看不到 memtomem 工具

- 只注册 MCP 的手动添加的条目必须使用 `memtomem-server`；`memtomem` 和 `mm` 是 CLI。官方插件可能使用自己固定版本的启动命令。
- 更改配置后，重启客户端或打开新会话。
- 在 Claude Code 会话中运行 `/mcp`；在 Codex 中运行 `codex mcp list`；在 OpenCode 中确认键名是否为 `mcp.memtomem`。
- 明确要求客户端调用 `mem_status`。

<a id="claude-automation-does-nothing-after-a-plugin-update"></a>
### 更新插件后 Claude 自动化没有反应

[可选的自动化插件](/zh-cn/guides/connect-ai-client/#optional-automation-plugin)只在 `mm --version` 报告的版本恰好是其经过审核的 Core 版本时才运行钩子，而更新插件并不会升级 CLI。请升级 CLI 并确认版本，然后启动新的 Claude Code 会话：

```bash
mm upgrade --version 0.8.1
mm --version
```

每次跳过的钩子都会记录到 `~/.claude/memtomem-automation/hook.log`；Claude Code 设置了相应变量时，则记录到 `$CLAUDE_PLUGIN_DATA/hook.log`。此外，Claude Code 运行钩子时使用的 `PATH` 中还必须有 `uv`。

<a id="a-gui-client-cannot-find-memtomem-server"></a>
### 图形界面客户端找不到 `memtomem-server`

图形界面应用启动时的 `PATH` 可能与终端不同。请查找已安装的可执行文件：

```bash
command -v memtomem-server
```

把该绝对路径用作配置中的 `command`，然后完全重启应用。在 Windows 上，请使用 `where memtomem-server`。

<a id="plugin-commands-or-tools-appear-twice"></a>

<a id="mcp-servers-or-tools-appear-twice"></a>
### MCP 服务器或工具出现两次

重复的是 MCP 服务器命名空间和工具，插件的斜杠命令或技能不一定重复。请根据客户端处理：

- **Claude Code**：运行 `/mcp`。插件的启动命令是 `uvx --python 3.12 --from memtomem[onnx]==0.8.1 memtomem-server`；手动指定的命令和参数与之完全一致时只运行一个服务器，命令不同则 `mcp__memtomem__mem_*` 和 `mcp__plugin_memtomem_memtomem__mem_*` 都会运行。可以用 `claude mcp remove memtomem` 保留插件，或用 `/plugin uninstall memtomem@memtomem` 保留手动服务器。手动注册时使用与插件完全相同的命令和参数，也能继续使用插件命令。
- **Codex**：运行 `codex mcp list`。`[mcp_servers.memtomem]` 优先于插件，只运行一个服务器。`[mcp_servers.memtomem-local]` 等不同名称会让两个都运行；请改名为 `memtomem`，或删除它以使用插件的服务器。
- **OpenCode**：手动注册时，键名必须是 `mcp.memtomem`。要使用插件的服务器，请删除手动添加的配置。`mcp."memtomem-local"` 等不同的键会导致两个服务器同时启动。
- **Antigravity CLI**：插件的服务器名为 `memtomem_memtomem`，因此手动注册的 `memtomem` 条目总会与它同时运行。请用 `agy mcp remove memtomem` 删除手动添加的条目；或者保留它，并用 `mm doctor --mcp-client agy --reconcile keep-manual --apply` 停用插件的服务器。

手动注册的服务器优先。保留它时，插件的命令和技能会连接到这个服务器，并使用手动配置的环境变量。在 `topic` 模式之外使用插件的 [`harvest` 工作流](/zh-cn/ltm/project-workflows/#review-coverage)时，该条目需要 `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`，如[手动注册](/zh-cn/guides/connect-ai-client/#before-you-connect)所示；没有它，只要需要调用 coverage，`harvest` 就会在写入之前停止。

对于 Claude Code、Codex 和 Antigravity CLI，`mm doctor --mcp-client claude`（或 `codex`、`agy`）会报告手动注册和插件是否会启动两个服务器。`--reconcile keep-manual` 或 `keep-plugin` 预览修复方案，`--apply` 执行修复，并保留所编辑文件的备份。见 [`mm doctor`](/zh-cn/ltm/cli/#additional-diagnostics-and-review)。

更改注册后，请启动新会话。关于并存的全部选项，见[连接 AI 客户端](/zh-cn/guides/connect-ai-client/)。

<a id="two-clients-return-different-memories"></a>
### 两个客户端返回不同的记忆

请在两个客户端中调用 `mem_status`，比较数据库路径。项目本地记忆还要求项目根目录和范围相同。仅仅软件包版本一致，并不会让不同的数据库共享内容。

## 5. Web UI

<a id="the-browser-does-not-open-or-the-page-is-unavailable"></a>
### 浏览器没有打开或页面无法访问

```bash
mm web --open
mm web status
```

默认服务器绑定到回环地址。后台 Web UI 的日志位于 `~/.memtomem/logs/web.log`。在没有采取[运维与 API](/zh-cn/ltm/operations/)所述控制措施的情况下，不要绑定到公共网络接口。

<a id="6-stm-proxy"></a>
## 6. STM 代理

<a id="the-proxy-does-nothing"></a>
### 代理没有任何作用

```bash
mms status
mms health
mms doctor
```

必须先用 `mms add` 或 `mms init` 启用代理并添加上游服务器。没有 FAIL 检查时，`mms doctor` 以 0 退出，允许出现 WARN。把 `memtomem-stm` 升级到 0.7.8 或更高版本后，请更新已有注册，使 `<python> -m memtomem_stm` 条目包含 `-P`（`mms register --client json --replace-registration`、`mms register --client claude --replace-registration`、`mms register --client codex --replace-registration`；自定义配置文件用 `--config <path>`；手写条目和 `upstream_servers.demo.args` 中把 `"-P"` 放在 `"-m"` 之前），并停止旧的守护进程（macOS/Linux 用 `mms daemon stop --all`，Windows 用任务管理器）。如果 `otlp.endpoint` 匹配敏感凭据模式，即使 `otlp.enabled=false`，启动过程和 `mms daemon` 也会立即失败。

<a id="proxied-tools-go-missing-64-character-limit"></a>
### 经代理的工具缺失（64 字符限制）

客户端中的最终名称可能是 `mcp__<server>__<prefix>__<tool>`。超过 64 个字符时，该工具可能不会提供给客户端。请使用更短的 STM 服务器名称和上游 `--prefix`，然后运行 `mms health --names`，确认不再报告该组合名称。另外，如果上游工具的名称不符合 MCP 工具名语法（`[A-Za-z0-9._-]`，1–128 个字符），无论长短都不会被代理，`mms health` 会报告此类工具的数量；该名称必须在上游服务器中修改。在 `exposure.profile=strict` 下，元数据匹配凭据模式的工具（包括紧邻韩文、日文假名、汉字或带重音拉丁字母的令牌；电子邮件地址不会导致工具被排除）也会以 `sensitive_metadata` 的理由排除，并列在 `stm_admin(action="proxy_health")` 中。

<a id="mms-stats---source-mcp-stays-empty"></a>
### `mms stats --source mcp` 一直为空

客户端使用的可能是内置工具，而不是 STM 的 MCP 别名。请让它明确调用可见的 `<prefix>__<tool>` 名称，然后再次查看统计。

<a id="surfacing-is-not-firing"></a>
### 没有自动附上相关记忆

`mms health` 必须报告可选的 LTM 链接已连接，且 LTM 服务器必须提供 `mem_search`。如果只有 LTM 不可用，代理、压缩和缓存仍可正常工作。

对于用 Minimal 预设（仅关键词搜索）创建的存储，默认的 `min_score` 会滤掉普通的搜索命中。见[分数过滤](/zh-cn/stm/surfacing/#relevance-gating)。

如果链接已连接，但调用仍没有注入任何内容，请检查 0.7.7 和 0.7.8 中新增的四项过滤：

- **仓库范围**：默认情况下，没有固定命名空间的 Claude Code 内置工具调用（`mms hook`）只搜索其 `cwd` 所在仓库的命名空间和 `default`。只有当 Claude Code 为该仓库建有项目目录时才适用；否则会搜索所有命名空间。
- **排除的命名空间**：默认情况下，无论是钩子调用还是经代理的调用，都不会注入从 `claude-plans` 和 `codex` 检索到的结果。Pinned Context 不受此限制。
- **过短的查询**：如果内置工具调用的查询少于 `min_query_tokens` 个词元（在 0.7.8+ 中，对于只含路径的原生钩子查询，例如单独的 `Read`，为 `max(1, min_query_tokens - 1)`），会直接跳过而不搜索。
- **敏感查询（`sensitive_query`）**：在 0.7.8+ 中，如果查询（或在查询由其派生时的原始参数/模板）匹配凭据或电子邮件模式，记忆提示会在访问 LTM 之前停止，不提供任何内容，包括 Pinned Context。

前两项的关闭方法见[按仓库和命名空间限定范围](/zh-cn/stm/surfacing/#scoping-by-repository-and-namespace)。

<a id="restore-the-original-mcp-registration"></a>
### 恢复原来的 MCP 注册

请先预览：

```bash
mms eject SERVER_NAME --dry-run
mms eject SERVER_NAME
```

恢复前后的验证方法见[把 STM 接入 MCP 服务器](/zh-cn/stm/first-proxy/)。

<a id="7-logs-and-files"></a>
## 7. 日志与文件

- LTM 和 STM 的 MCP 日志默认写入 stderr，由启动它们的客户端收集或丢弃。
- 用 `MEMTOMEM_LOG_LEVEL` 调整 LTM 日志的详细程度。自 0.8.0 起也适用于 `mm web`。
- 用 `MEMTOMEM_STM_LOG_FILE` 启用 STM 的滚动文件日志。
- 后台 Web UI 的日志位于 `~/.memtomem/logs/web.log`。

默认的数据库和配置路径见[文件位置](/zh-cn/guides/installation/#file-locations)。

所有已发布的设置见 [LTM 环境变量](/zh-cn/ltm/configuration/)和 [STM 环境变量](/zh-cn/stm/configuration/)。
