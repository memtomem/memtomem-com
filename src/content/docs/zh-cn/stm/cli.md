---
title: STM CLI 参考
description: memtomem-stm 的 mms 命令参考，包括安装与注册、记忆提示与钩子、诊断、项目和宿主管理，以及命令失败时的 --json 输出。
---

`mms` 命令随 `memtomem-stm` v0.8.6 软件包一同安装。下文列出了全部顶层命令。运行 `mms <command> --help` 可查看已安装版本支持的选项，运行 `mms --version`（或 `mms version`）可查看运行时版本。

STM 的导入可以撤销。把上游置于 STM 代理之后时，会保留其原始注册，因此如果结果不符合预期，`mms eject` 会把它恢复到原来的宿主 MCP 客户端配置。

<a id="commands"></a>

<a id="setup--registration"></a>
## 设置与注册

### `mms init`

要以确定的方式完成首次成功运行，请创建随附的只读演示，注册检测到的客户端，然后运行端到端诊断：

```bash
mms init --demo --client auto
mms doctor
```

没有选择参数时，向导会先在已有的 MCP 客户端配置中查找服务器，并导入你选中的服务器（可以选多个；项目本地的条目需要 `--allow-project-configs`）。一个也不选时，会退出而不写入配置；只有在没有符合条件的条目时，才会要求手动输入一个上游。随后它会选择性地探测连接，写入代理配置，并提供客户端注册。`--demo` 会跳过查找。当前的客户端选项为 `auto`、`claude`、`codex`、`json` 和 `skip`；`--mcp claude|json|skip` 仍是兼容写法，同时传入两个参数会报错。

| 选项 | 说明 |
|---|---|
| `--config PATH` | 代理配置路径（默认 `~/.memtomem/stm_proxy.json`） |
| `--no-validate` | 跳过可选的连接探测 |
| `--client auto\|claude\|codex\|json\|skip` | 选择当前的客户端注册流程 |
| `--mcp claude\|json\|skip` | 旧注册流程的兼容写法 |
| `--resume` | 代理配置已存在时，继续进行客户端注册 |
| `--demo` | 配置随附的、结果确定的只读服务器。自 0.8.4 起，还会为 `demo_issue_thread` 应用 [`mms try`](#mms-try) 的设置，并在最后给出可在客户端中尝试的请求 |
| `--freshness live\|balanced\|reuse` | 响应缓存的新鲜度预设（默认 `balanced`） |
| `--allow-project-configs` | 确认允许查找项目本地的 MCP 配置 |
| `--replace-registration` | 替换所选客户端的已有注册 |
| `--save-unverified` | 可选的连接探测失败时仍保存 |
| `--json` | 输出一个 JSON 结果文档 |
| `--prune-originals` | 设置成功后，移除已导入的宿主直接注册，但[以下情况](#when-init-keeps-the-originals)除外 |
| `--lang en\|ko` | token 预算的语言预设；`ko` 写入针对 CJK 的比例和限制 |

`--lang ko` 写入韩文 / CJK 的 token 等价默认值：`chars_per_token=1.85`、`default_max_result_chars=8500`，以及按服务器的 `max_result_tokens=2000`。省略 `--lang` 时，非 TTY 调用方默认为 `en`。

如果配置已存在，`mms init` 通常会中止。请用 `--resume` 继续中断的注册阶段，用 `mms add` 添加更多上游。要注册另一个宿主，请用 `mms register`。这个命令不会更改代理配置。

<a id="when-init-keeps-the-originals"></a>
#### init 保留原始注册的情况

自 0.8.6 起，在以下情况中，无论是否指定 `--prune-originals`，`mms init` 都不会移除已导入服务器的原始注册：

- 跳过了客户端注册；
- 保留了以 `mms` 为名的已有注册；
- 保留了已有的 `memtomem-stm` 条目，但无法确认它是读取此配置的 STM。在 Claude Code 和 `.mcp.json` 中，`uvx memtomem-stm` 这样的包装命令不会被识别为 STM。在 Codex 中，只检查该条目是否读取此配置，名称相同就视为 STM。

用此配置注册 STM 之后，在同一目录运行 `mms prune --all --config <path> --dry-run`，即可查看哪些条目可以移除。条目的确认标准见上游的 [CLI 文档](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#register)。

如果导入的服务器本身名为 `memtomem-stm`，替换该注册时，即使没有指定 `--prune-originals`，原始注册也会从客户端移除。STM 会尝试将其备份到 `~/.memtomem/pruned_upstreams.json`，无法备份时会发出警告。

### `mms try`

在把自己的服务器接入 STM 之前，先看看 STM 如何处理较长的工具响应。`mms try` 不接受参数或选项，也不更改任何配置。

```bash
mms try
```

它针对 STM 随附的一个 issue 讨论串（模拟数据：五个阶段的评论和一项最终决定），运行本地 MCP 会话：

1. 直接调用随附演示服务器的 `demo_issue_thread` 工具。
2. 通过 STM 调用同一个工具，使用 selective 压缩和 2,000 个字符的限制，并关闭响应缓存和记忆提示。如果首个响应不包含最终决定及其依据，它会像智能体那样，用 `stm_proxy_select_chunks` 请求 `Final decision` 章节。
3. 检查直接响应和 STM 响应是否都包含该决定及其依据，然后打印字符数。
4. 开启记忆提示，再次通过 STM 读取该讨论串。这次用随附的示例服务器代替 LTM 服务器，并打印 STM 添加的示例记忆。此次运行不计入字符数比较（0.8.4）。

在 memtomem-stm 0.8.6 上运行一次的输出为：

```text
What was the final decision?
Trial settings: selective compression with a configured budget of 2,000 characters
Direct MCP: 10,036 text characters
STM: 1,494 text characters including follow-up responses
Follow-up calls: 1
Ship the SQLite cache with a one-hour TTL. The replay returned identical results on all 120 read-only requests.
In a separate run, STM added this bundled example memory to the issue response:
Earlier decision: cache TTLs above one hour served stale issue data in the March incident, so one hour is the ceiling.
New setup? See this in your client: mms init --demo --client auto
Try your own MCP: mms add --import
Defaults for a server you add: auto compression with a configured budget of 16,000 characters, unless your config sets another.
```

最后一行是你自行添加的服务器的默认设置：`auto` 压缩，预算为 16,000 个字符。随附的讨论串没有超出该预算，因此在默认设置下 STM 不会压缩它。

所有服务器都作为本地 stdio 子进程运行，因此不需要网络、你自己的 LTM 或客户端注册。比较所用的代理配置和子进程的用户状态（SQLite 存储和本地密钥），位于命令结束时会删除的临时主目录中。子进程以该目录作为 `HOME`，并使用 MCP SDK 的默认系统变量，而不是你的 `MEMTOMEM_STM_*` 设置。运行在 30 秒后停止。如果最后的响应没有记忆块，也会失败。失败时以 1 退出，并显示 `Error: Local comparison failed (<reason>).`，其中的原因是异常的类型或代码，绝不是其消息。要接入自己的服务器，请继续阅读 [`mms add --import`](#bulk-import-from-mcp-clients)。

### `mms register`

在 `mms init` 之后重新运行 MCP 客户端注册流程。如果第一次选择了 `skip`，或在重新安装客户端后想重新注册，可以使用它。

```bash
mms register --client auto           # detected supported client
mms register --client claude         # Claude Code
mms register --client codex          # Codex
mms register --client json           # write .mcp.json in cwd
mms register --client skip           # print manual registration hints
```

完整选项为 `--config`、`--client auto|claude|codex|json|skip`、兼容写法 `--mcp claude|json|skip`（同时传入两者会报错）、`--replace-registration` 和 `--json`。可以放心重新运行；除非要求替换，否则会保留所选客户端的已有注册。

自 0.8.5 起，以 `mms` 为名注册的服务器也算作 STM 的注册。它会被保留；指定 `--replace-registration` 时，命令以 1 退出，不更改它。如果该服务器不是 STM，请用 `mms register --client skip` 查看手动注册步骤。

替换 `.mcp.json` 中的条目时，会移除用于连接远程服务器的字段（`url`、`headers`、`headersHelper`、`oauth`，以及不是 `"stdio"` 的 `type`）。只有原条目是带有命令的 stdio 条目时，才会保留 `env`。除非该条目由 `mms init` 导入，否则不会留下副本，因此仍需要的内容请先保存。

如果查询在 15 秒内没有得到答复、旧注册无法移除，或 `claude mcp add` 超时，命令也会以 1 退出，不会添加第二个注册。只有在缺少 `claude` CLI 或 `claude mcp add` 返回错误时，才会改为写入 `.mcp.json`。

`mms register` 或 `mms init` 写入的注册会以两种形式携带记忆提示策略：一是较早发布版读取的普通变量 `MEMTOMEM_STM_SURFACING__USE_DAEMON`、`MEMTOMEM_STM_SURFACING__TIMEOUT_SECONDS` 和 `MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT`；二是 `MEMTOMEM_STM_SERVER_FLAGS`，即由这三项组成的 JSON 对象，服务器会用它覆盖同一字段的其他环境变量写法。以 JSON 对象为准，因此只编辑某个普通变量不会有任何变化：请同时编辑 `MEMTOMEM_STM_SERVER_FLAGS` 中的值（它必须仍是恰好包含这三个变量的 JSON 对象，三者齐全、没有其他内容，且值为字符串），或以 `--replace-registration` 重新注册，再次写入受管理的默认值。`MEMTOMEM_STM_SERVER_FLAGS` 格式错误或无效时，服务器会在启动时以 1 退出，并用一行指明该变量。0.8.0 之前写入的注册只有普通变量。

`mms register` 写入 `<python> -P -m memtomem_stm`（`mms init --demo` 写入 `args: ["-P", "-m", "memtomem_stm.demo_server"]`），避免 Python 把不受信任的工作目录加到 `sys.path` 开头（`GHSA-2p94-5932-5f3p`）。从 0.7.8 之前的版本升级时，请用 `mms register --client json --replace-registration`（针对各项目的 `.mcp.json`）、`mms register --client claude --replace-registration` 或 `mms register --client codex --replace-registration` 刷新已有注册（使用非默认配置时，请传入相同的 `--config <path>`），在手动编辑过的宿主配置中把 `"-P"` 插入 `"-m"` 之前，并把 `stm_proxy.json` 中的 `upstream_servers.demo.args` 更新为 `["-P", "-m", "memtomem_stm.demo_server"]`（`mms init --demo --resume` 会保留已有条目不变）。

### `mms add <name>`

注册要通过 STM 代理的上游 MCP 服务器。

```bash
mms add filesystem --command filesystem-server --prefix fs
mms add github --command github-mcp --args "--token $GH_TOKEN" --prefix gh
mms add remote-api --transport streamable_http --url https://example/mcp --prefix api
mms add filesystem --command filesystem-server --prefix fs --validate
```

| 参数 | 说明 |
|------|-------------|
| `--command` | 可执行命令（stdio 传输） |
| `--args` | 以空格分隔的参数 |
| `--prefix` | 工具命名空间（除非使用 `--from-clients`，否则必需）；工具显示为 `{prefix}__{tool}` |
| `--transport` | `stdio`（默认）、`sse` 或 `streamable_http` |
| `--url` | `sse` / `streamable_http` 的端点 URL |
| `--env KEY=VALUE` | 转发给上游进程的环境变量（可重复） |
| `--header KEY=VALUE` | `sse` / `streamable_http` 的明文标头（可重复；配置文件权限为 `0600`） |
| `--compression` | `auto`（默认）、`none`、`truncate`、`selective`、`hybrid` |
| `--max-chars` | 按服务器设置的字符预算。默认省略，因此不写入任何内容，服务器继承考虑模型的全局预算（`default_max_result_chars`，默认 16,000）；传入值可以固定预算 |
| `--validate` | 保存之前探测服务器（MCP initialize + list-tools） |
| `--timeout` | 设置 `--validate` 时的探测超时（秒，默认 `10`） |
| `--json` | 输出一个 JSON 结果文档 |

<a id="bulk-import-from-mcp-clients"></a>
#### 从 MCP 客户端批量导入

`mms add --from-clients`（别名 `--import`）查找在 Claude Desktop、Claude Code 和项目 `.mcp.json` 文件中注册的服务器，并导入 STM 代理配置（`stm_proxy.json`），复用 `mms init` 的查找 + TUI 流程。已在该代理配置中注册的服务器会跳过。（这与 [`mms import`](#mms-import) 是不同的命令，后者把宿主配置复制到 `~/.mms/registry.toml`。）

```bash
mms add --from-clients               # interactive bulk import
mms add --import                     # alias
mms add --from-clients --prune       # also remove the direct registration from each source client
```

导入成功后，同一服务器会通过两条路径公开：直接来自来源客户端，以及通过 STM 的代理命名空间；直接路径会绕过压缩、缓存和 LTM 记忆提示。每个导入的条目还会记录其出处，即来源客户端的类型和原始注册的副本，因此可以随时用 [`mms eject`](#mms-eject-name) 恢复。

`--prune`（或 TTY 中显示的交互式确认提示，默认为 **No**）会消除双重注册：它针对每个 Claude Code 范围调用 `claude mcp remove`，并以原子方式重写 Claude Desktop 的 JSON。每个被移除的条目都会先备份到 `~/.memtomem/pruned_upstreams.json`，因此这一清理也可以撤销。没有 `--prune` 的非 TTY 调用方只会得到提示：导入仍会成功，警告中会打印手动移除命令。

在交互模式下只导入一个服务器时，命令会先显示预览（`Preview: add <name> as <prefix>__… in <config>.`），在终端中还会询问 `Save this upstream to STM?`（默认为是）。保存单个服务器时，只要没有指定 `--json`，即使从脚本运行也会打印后续步骤：运行 `mms register --client claude|codex --config <config>` 并重启客户端；一条提示词，让客户端进行一次只读的 `<prefix>__` 工具调用；以及运行 `mms stats --week --source mcp --config <config>`，确认该服务器的 MCP 调用数增加。撤销命令取决于直接注册是否确实被移除（通过 `--prune` 或接受提示）：没有移除时为 `mms remove --config <config> -- <name>`；移除了任一来源时，先运行 `mms eject --dry-run …`，再运行 `mms eject … -- <name>`，因为 `remove` 不会恢复被移除的注册。找不到可导入的服务器时，它会改为指向仅适用于 Codex 的方式：用 `mms import --from codex` 预览 Codex 的 stdio 定义，用 `--apply` 加入注册表；项目还没有标记时，运行 `mms project init`；然后用 `mms project enable` 选择它，并用 `mms project route` 预览。

如果输出编码无法表示这些命令中的路径或服务器名称，则会改为打印 `# copy/paste hint unavailable: …`（见[输出编码](#output-encoding)）。

不能与 `NAME` / `--prefix` / `--command` / `--args` / `--url` / `--env` / `--header` / `--transport` / `--compression` / `--max-chars` 一起使用。`--prune` 需要 `--from-clients` / `--import`。自 0.8.6 起，`--prefix=` 这样的空值也算作同时使用，命令以 2 退出。

STM 自身及其 LTM 服务器的条目不会列为可导入项；自 0.8.6 起，`memtomem-server.exe` 这样的 Windows 可执行文件名也包括在内。此时，另一个客户端中同名的其他服务器可能会取而代之。在脚本中运行 `--select NAME --prune` 会导入那个服务器，并移除它在 Claude Code、Claude Desktop 或 `.mcp.json` 中的注册，因此请先确认来源。对于 Cursor 条目，则不会移除，而是显示手动编辑步骤。

<a id="host-discovery"></a>
#### 查找宿主配置

`mms init`、`mms add --from-clients` 和 `mms prune` 按照 Claude Code 的方式读取其配置：`CLAUDE_CONFIG_DIR` 为绝对路径时读取 `$CLAUDE_CONFIG_DIR/.claude.json`，否则读取 `~/.claude.json`；在其中读取仓库根目录的项目条目，因此子目录也能找到在根目录注册的服务器。在链接的工作树、子模块中，或 `.git` 为符号链接时，不会读取任何项目条目用于导入。不过在这些位置，`mms init` 检查它在 Claude Code 中保留的 `memtomem-stm` 注册时，也可能查看其他项目的条目；这些条目只可能阻止移除原始注册。STM 无法判断 Claude Code 读取哪个文件时（例如 `CLAUDE_CONFIG_DIR` 为相对路径或为空、设置了 `CLAUDE_CODE_CUSTOM_OAUTH_URL`，或 Claude Code 的配置目录中有旧的 `.config.json`），不读取 Claude Code 的用户或项目服务器，并打印一条说明；仍会读取 `<cwd>/.mcp.json`。`mms import`、`mms host` 和 `mms eject` 遵循同样的规则。

`mms import` 和 `mms host` 从 `$CODEX_HOME/config.toml` 读取 Codex 的用户配置；`CODEX_HOME` 未设置或为空时，读取 `~/.codex/config.toml`。`CODEX_HOME` 为相对路径，或包含 `.` 或 `..` 路径部分时，不读取任何 Codex 配置。

`mms init`、`mms add --from-clients` 和 `mms prune` 还会列出绕过 STM 的服务器，但不导入它们：

- **Claude Code 插件服务器**：`claude` 位于 `PATH` 中时，它们会在当前目录运行 `claude plugin list --json`，并按 `/mcp` 显示的形式（`plugin:<plugin>:<server>`）列出已启用插件注册的每个 MCP 服务器。STM 不代理这些服务器。要让其中某个服务器经由 STM，请用 `mms add … --validate` 添加它，然后停用插件自带的副本。`--json` 在 `plugin_bypass` 中给出这些行，`plugin_bypass_disables_unread` 说明为何无法检查在 `/mcp` 中停用的服务器（`"no_key"`、`"no_config"`，没有记录原因时为 `null`）；共用写入防护返回的外层结构（`config_env_rejected`、配置锁错误）不带这两个键；设置在查找之前停止时，`mms init` 的结果文档把两者都设为 `null`。
- 命令查找范围之外的 **Codex 注册**，只列出名称（`--json`：`codex_extra_servers`，无法取得列表时为 `null`）。

`mms import` 和 `mms host status|scan|sync` 会在 stderr 打印同样的服务器，但没有这些 JSON 字段，也绝不导入或移除插件的服务器；`mms doctor` 则以 WARN 行报告。这些宿主 CLI 的列表查询是可选的，可能会发出网络请求；设置 `MMS_NO_HOST_PROBE=1` 可以跳过。

<a id="numbers-stm-cannot-write"></a>
#### STM 无法写入的数值

自 0.8.6 起，如果 JSON 配置中的某个数值会被写成 `Infinity`、`-Infinity` 或 `NaN`，`mms` 会拒绝写入，因为它们不是有效的 JSON。超出浮点数范围的数值也包括在内，例如 STM 会把 `1e400` 读取为无穷大。文件保持原样。这适用于 STM 的代理配置，以及由 `mms` 直接写入的客户端文件。请手动更正该值，然后重新运行命令。各命令的检查范围见上游的 [CLI 文档](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#numbers-stm-cannot-write)。

### `mms list`

列出所有已注册的上游服务器，即按服务器的视图。

```bash
mms list                             # human-readable
mms list --json                      # scriptable JSON
```

表中的 **ORIGIN** 列报告每个上游的导入来源。其值为来源客户端的类型（`mcp-json`、`claude-user`、`claude-project`、`claude-desktop`）；用 `mms add` 手动添加的条目显示 `-`。末尾的 `*` 表示该条目在宿主中的原始注册已移除，现在只存在于 STM 之后；`mms eject <name>` 可以恢复它。自 v0.1.32 起，表中还有 **SURFACING** 列，显示按服务器的 `mms surfacing` 开关状态。

**SOURCE** 列报告每个服务器定义的来源：`file`、`env` 或 `file+env`；只在环境中定义的服务器也有对应的行。**COMPRESSION** 显示解析后的服务器默认值，而不是文件中的值：省略 `compression` 的服务器继承 `default_compression`，并应用 `MEMTOMEM_STM_PROXY__*` 环境变量覆盖。文件未通过校验时，表中显示启动时实际使用的环境/默认回退值；只有在无法构建任何运行时配置时（例如环境会被启动拒绝），才会出现 `unknown`。至少有一个服务器的表以 `COMPRESSION shows the resolved server default; tool overrides may differ.` 结尾，其后针对每个显式的工具级 `compression` 各有一行 `"server"/"tool": strategy (tool override)`。表中会去除 URL 的用户信息、查询字符串和片段，并把受环境影响的行（`env`、`file+env`）的参数显示为 `[args hidden]`。按服务器的 `max_result_chars` 没有对应的列，因为工具覆盖可能让它产生误导；请从 `--json` 或配置文件中读取。

没有上游服务器而运行时配置有效时，`mms list` 会打印 `No upstream servers configured.`，然后打印 ``Run `mms add` (or `mms init`) to register an upstream.``。文件或代理环境未通过校验时，不显示这条提示，因为添加上游并不能解决该问题。

脚本应读取 `--json`，而不要解析表格。其 `servers` 映射仍描述文件，而 `effective_servers`、`server_sources` 和 `effective_compression`（以服务器名称为键，包含 `strategy`、`source`（`server` 或 `global`）和 `tool_overrides`）描述运行时视图。无法构建运行时配置时，它们为 `{}`；实际配置中确实没有服务器时也是如此，因此空映射本身并不表示配置失败，请读取 `config_valid` 和 `config_error` 来判断。每个 `effective_servers` 条目还带有该服务器解析后的 `delivery_format`，以及 `tool_delivery_overrides`，即每个有 `tool_overrides` 条目的工具解析后的格式。

### `mms status`

回答“代理是否已设置，并指向正确的配置？”。这是配置摘要，而不是按服务器的视图。

```bash
mms status
mms status --json                    # scriptable JSON
```

自 v0.1.32 起，`status` 是一份摘要：配置路径、`enabled` 标志、结构校验警告（如果有），以及 `Servers: N (P host-pruned)`。按服务器的详细信息（压缩策略、记忆提示状态）移到了 `mms list`。`status --json` 保留经过脱敏的完整 `servers` 映射，并增加 `server_count` / `pruned_count` 以及 `effective_server_count`（环境解析失败而无法启动时为 `null`）。只要启动解析成功，其 `enabled` 字段报告的就是应用环境变量覆盖之后的运行时值。

普通输出的最后一行会提示下一步操作。配置文件出错时显示 ``Run `mms config validate` to fix the proxy file.``；环境配置导致服务器无法启动时（例如 `MEMTOMEM_STM_PROXY=[]`）为 `Fix the runtime configuration named in the warning above first.`；已配置服务器时指向 `mms list` 和 `mms health`；其他情况为 `mms add` 提示。`--json` 不带有这一行。

`Tuning` 行显示 `mms tune` 所读取的指标数据库中样本充足的工具数量，并应用环境变量覆盖。没有样本充足的工具，或无法加载该配置时，不会显示这一行。

`list` 和 `status` 按照服务器启动的方式校验配置，因此会被启动拒绝的环境变量会让配置标记为无效。`config_error` 报告每个错误的位置和类型代码，不含值；位置可能指明某个键，例如环境变量或标头的名称，但绝不包含其值。文件错误的详细信息，请运行 `mms config validate` 查看。

### `mms remove <name>`

移除已注册的上游服务器。

```bash
mms remove filesystem                # confirmation prompt
mms remove filesystem -y             # skip confirmation
```

移除导入的服务器时，会提示使用 `mms eject`，以便恢复原来的宿主注册，而不致丢失。

### `mms prune`

通过 `mms init` 或 `mms add --import` 注册上游后，该命令会移除来源 MCP 客户端（Claude Code、Claude Desktop、项目 `.mcp.json`）中保留的直接条目，让工具调用只经由 STM 代理这一条路径，从而应用压缩、缓存和 LTM 记忆提示。它需要你显式运行。

```bash
mms prune --all                      # every dual-registered upstream
mms prune filesystem github          # specific names
mms prune --all --dry-run            # show what would be pruned, no writes
mms prune --all -y                   # skip the confirm prompt (CI)
```

每个条目在移除之前都会备份到 `~/.memtomem/pruned_upstreams.json`，因此该操作可以撤销；请用 [`mms eject`](#mms-eject-name) 恢复原来的客户端注册。上游条目仍保留在 STM 的代理配置中（默认为 `~/.memtomem/stm_proxy.json`）；条目带有 `origin` 元数据时，成功的移除会在该元数据中记录每个已移除来源的状态。

自 0.8.6 起，STM 会在移除 Claude Desktop 条目之前立即重新读取它。如果内容与备份不一致，该条目会保留原处并报告为失败，`mms prune` 以 1 退出。通过 `claude mcp remove` 移除的条目没有这项检查。

`mms prune` 不会移除它识别为 STM 自身注册的条目。通过 `uv run python -m memtomem_stm` 这样的包装命令启动的 STM 仍可能被移除，因此请先用 `--dry-run` 检查。哪些条目会被视为同一服务器，见上游的 [CLI 文档](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#prune)。

### `mms eject <name>`

`prune` 的反向操作。它把导入的上游恢复到原来的宿主 MCP 客户端配置，并且只有在验证恢复成功后才移除 STM 条目。这样就可以先试用 STM 代理，不符合预期时再安全退出。可以一次恢复多个名称。

```bash
mms eject filesystem                 # restore to host config, then remove the STM entry
mms eject filesystem github          # several at once
mms eject filesystem --dry-run       # preview what would be restored
mms eject filesystem --keep          # restore to host but keep the STM entry (dual registration)
mms eject filesystem --yes           # non-interactive — skip the confirm prompt
```

它会把导入时保存的原始条目写回宿主配置，确认恢复成功后才删除 STM 条目。即使某一步失败，服务器也至少在一处保留注册信息，最多只会出现重复注册。

通过 `claude mcp add-json` 进行的恢复（目标为 `claude-user` 和 `claude-project`），会用与 [`mms import`](#mms-import) 相同的密钥分类器检查条目的 `env` 和 `headers`，因为这些值会出现在 `claude` 的 argv 中。在 TTY 中，每个这样的条目都会要求确认；非 TTY 运行（包括 `--json`）需要 `--allow-argv-secrets`，`--yes` 绝不会绕过该关卡。自 0.7.10 起，分类器会识别更多的值，因此以前能通过的恢复脚本现在可能需要该参数。恢复失败时，会在 stderr 和 `--json` 的 `failed[].hint` 中打印包含完整载荷（包括密钥）的手动恢复命令；请像对待宿主配置本身一样对待该输出。

如果目标宿主配置无法读取或格式错误，或者 Claude Code 项目条目是在链接的工作树、子模块中或 `.git` 为符号链接时记录的，即使使用 `--force`，`eject` 也会拒绝。STM 无法判断 Claude Code 读取哪个配置文件时，目标为 Claude Code 的恢复也会被拒绝（见[查找宿主配置](#host-discovery)）。在这些情况下，请根据 `stm_proxy.json` 中的 `upstream_servers.<name>.origin.original` 手动恢复该条目。

如果没有导入时保存的原始条目，`eject` 会根据 STM 条目生成客户端条目。此时，如果 stdio 条目的 `command` 不是字符串，它会拒绝恢复；请先在 `stm_proxy.json` 中更正该字段。

| 参数 | 说明 |
|------|-------------|
| `--to TARGET` | 没有记录出处的条目的恢复目标（`claude-user` / `claude-project[:PATH]` / `mcp-json[:PATH]` / `claude-desktop`）。有出处记录的条目会忽略它 |
| `--keep` | 恢复到宿主，但保留 STM 条目（双重注册） |
| `--force` | 覆盖标识不同的同名宿主条目 |
| `--allow-argv-secrets` | 允许 `env` 或 `headers` 带有被归类为密钥的值的 `claude mcp add-json` 恢复（argv 在进程列表中可见）；在 TTY 之外必需，且 `--yes` 不包含它 |
| `--accept-schema-loss` | 即使恢复后的宿主条目与原始条目在结构上不一致，也继续移除 STM 条目（默认保留 STM 条目并失败）。如果验证时无法读取宿主配置，或在其中找不到条目，即使使用该参数也会保留 STM 条目 |
| `--dry-run` | 打印执行计划，不写入 |
| `--yes` / `-y` | 跳过确认提示（脚本 / CI / 非 TTY） |

<a id="surfacing--hooks"></a>
## 记忆提示与钩子

### `mms surfacing <server> [on|off]`

开启或关闭某个上游服务器的记忆提示功能。省略状态参数时，命令会显示当前设置。

```bash
mms surfacing filesystem             # show current state
mms surfacing filesystem off         # disable surfacing for this upstream
mms surfacing filesystem on          # re-enable
```

`surfacing_enabled` 写入共享的代理配置（`stm_proxy.json`）。运行中的代理会热重载它，无需重启；由于该标志位于共享配置而不是各客户端的环境中，通过该 `mms` 代理的每个 MCP 客户端都使用同一范围。具体原理见[自动附上相关记忆](/zh-cn/stm/surfacing/)。

### `mms hook`

让 STM 为支持的宿主应用提供记忆提示，适用于内置工具调用。Claude Code 和兼容宿主以 `PostToolUse` 钩子的形式调用它：JSON 载荷从 stdin 传入，`mms hook` 打印的钩子输出可以通过 `additionalContext` 返回相关记忆。Bash 输出压缩是单独的功能，只适用于 Claude，并需要用 `MEMTOMEM_STM_HOOK__COMPRESSION__ENABLED=1` 自行启用；只有钩子命令传入显式的 `--host claude` 时，才会替换输出。单独的 `mms hook` 会自动检测宿主，无法区分 Claude 和 Codex，且绝不替换输出。自 0.7.10 起，如果自动检测把调用交给 Claude 适配器，并且压缩本应尝试处理（通过压缩器运行之前所有检查的 Bash 结果），钩子仍会让输出原样通过，但会在 stderr 打印警告，并以顶层的 `systemMessage` 返回它。

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Read|Grep|Glob|WebFetch|Bash",
        "hooks": [{ "type": "command", "command": "mms hook --host claude" }]
      }
    ]
  }
}
```

`mms hook install --host claude --apply` 会把等价的处理程序写入 Claude Code 的用户设置（`$CLAUDE_CONFIG_DIR/settings.json`，否则为 `~/.claude/settings.json`），而不是项目或本地设置；其命令会传入 `--host claude` 以及显式的守护进程、超时和查询文本参数。install 和 uninstall 只管理由 install 写入的处理程序：位于 `hooks.PostToolUse[i].hooks[j]` 的 `command` 处理程序，没有 `args` 键，没有 `shell` 键或其值为 `"bash"`，其命令行恰好为 `memtomem-stm hook --host claude`，可以单独出现，也可以位于 `uv run --directory <absolute dir>` 之后，其后没有内容，或只有按 install 写入顺序排列的设置词。install 会就地更新该处理程序，并保留其守护进程、超时和查询文本设置；它绝不从环境变量前缀或不归它管理的处理程序中读取设置。归它管理的其他处理程序会合并到所更新的处理程序；如果它们在 install 会沿用的某项设置上不同，则会拒绝：无论有没有 `--apply`，都以非零退出，配置保持原样，错误中指明处理程序的位置和设置名称，但绝不包含其值。`--daemon` / `--no-daemon` 和 `--surfacing-timeout` 可以确定这些设置的差异，`--inherit-runtime-env` 则把它们合并为一个没有设置词的处理程序；否则请手动移除，只保留一个。仅仅看起来像 STM 钩子的处理程序，例如 `mms hook --host claude` 或 `MEMTOMEM_STM_HOOK__COMPRESSION__ENABLED=1 mms hook`，两条命令都会保留，并打印其位置，绝不打印其文本；install 会在旁边加入自己的处理程序，因此如果旧的不应继续注册，请手动移除。install 会拒绝钩子无法遵守的时限，例如 `inf` 或 `nan`。每种宿主的确切匹配规则见上游的 [CLI 文档](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#install--uninstall--per-host-registration)。要在已有注册中加入 `--host claude`，请手动编辑。

钩子始终以 0 退出。如果记忆提示、守护进程或压缩失败，宿主工具的输出会原样通过。

Claude Code 会把较长的 Bash 输出保存到文件，并向模型提供预览。自 0.8.2 起，钩子不更改这类输出，`mms stats` 将其计为 `host_persisted`。

| 选项 | 说明 |
|---|---|
| `--host HOST` | 宿主适配器。`auto`（默认）识别 Cursor 和 Kimi 的载荷以及非空的 Codex `turn_id`，其他情况回退到 Claude；无法识别或没有给出值时，会发出警告并回退到 `auto`。替换输出需要显式的 `claude`。`mms hook install` 和 `uninstall` 必须指定 `--host`，可选 `claude`、`codex`、`cursor` 或 `kimi` |
| `--use-daemon` / `--no-daemon` | 覆盖该次调用是否经由守护进程 |
| `--surfacing-timeout-seconds N` | 覆盖 LTM 搜索时限，经由守护进程时也适用 |
| `--daemon-timeout-seconds N` | 覆盖钩子到守护进程的往返超时 |
| `--persist-query-text` / `--no-persist-query-text` | 覆盖这次可移植钩子调用的查询文本保留设置 |

自 0.8.0 起，这些参数优先于环境变量为同一设置给出的所有形式（变量的另一种写法、JSON 块中大小写不同的变体、`null` 块），由钩子启动的守护进程会通过 `MEMTOMEM_STM_HOOK_FLAGS` 接收它们，只有 `mms daemon run --detached` 会读取该变量。没有 `--use-daemon` 或 `--no-daemon` 时，路径遵循 `hook.use_daemon`（`MEMTOMEM_STM_HOOK__USE_DAEMON`）。

宿主的主目录变量（`CLAUDE_CONFIG_DIR`、`CODEX_HOME` 或 `KIMI_CODE_HOME`）为绝对路径时，`mms hook install` 和 `mms hook uninstall` 使用其下的配置文件。变量为相对路径，或包含 `.` 或 `..` 路径部分，或 `CLAUDE_CONFIG_DIR` 或 `KIMI_CODE_HOME` 为空时，STM 无法判断宿主读取哪个文件，因此命令会报错退出，不读取也不更改宿主的钩子配置。`CODEX_HOME` 为空表示 `~/.codex`。

### `mms daemon`

管理 `mms hook` 使用的本地记忆提示守护进程。守护进程模式默认开启（`MEMTOMEM_STM_HOOK__USE_DAEMON=1`），并在第一次符合条件的钩子调用时自动启动，因此通常不需要手动启动。

```bash
mms daemon status                    # show whether the warm daemon is running
mms daemon status --json             # scriptable status
mms daemon start                     # start it explicitly
mms daemon stop                      # stop the daemon for this config
mms daemon stop --all                # also stop daemons under other config fingerprints
mms daemon restart                   # stop this config, then start it once
mms daemon run                       # foreground long-lived server loop
```

守护进程为当前配置保持一个预热的 LTM MCP 会话。对于没有守护进程参数的钩子命令，设置 `MEMTOMEM_STM_HOOK__USE_DAEMON=0` 可以强制使用旧的冷启动进程内钩子路径（如果命令上有显式的 `--use-daemon` 或 `--no-daemon`，则由它决定；除非使用 `--inherit-runtime-env`，否则 `mms hook install` 会写入该参数）；如果希望在守护进程不可用时采用冷启动回退，请设置 `MEMTOMEM_STM_HOOK__FALLBACK=cold`。守护进程回复 `busy` 或 `expired` 时，两种设置都会让该次调用跳过记忆提示。配置指纹不同的守护进程，可能属于 `MEMTOMEM_STM_*` 环境不同的运行中 STM 进程（由 MCP 启动的服务器，与你的 shell 或钩子不同），因此在用 `--all` 停止之前，请先查看 `mms daemon status`。

钩子↔守护进程的协议版本是守护进程指纹的一部分；自 0.7.0 起为 v9。如果某个发布版的升级说明提到协议有变化，请在升级**之前**退出运行 STM 的 MCP 宿主，并用旧版本运行 `mms daemon stop`：新版本无法访问旧版本启动的守护进程，并且共用待选 SQLite 存储的进程必须运行同一版本。升级到 0.7.9 时仍使用协议 v9，但指纹以 `<data_dir>/stm-discovery.key` 为密钥，因此由较早版本启动的守护进程会列为 `foreign`：`mms daemon stop` 和 `restart` 无法再访问它，钩子会在旁边启动新的守护进程。在 macOS/Linux 上请用 `mms daemon stop --all` 停止它，在 Windows 上请结束所列的进程；之后可以删除旧的 `stm-daemon-*.json` 和 `.lock` 文件，但请保留 `stm-discovery.key`。即使协议版本没有变化，升级后也请退出 MCP 宿主并停止旧的守护进程，让运行中的进程采用新代码和 `-P` 启动参数（在 macOS/Linux 上用 `mms daemon stop --all`；在 Windows 上 `--all` 不会向它们发送信号，因此请在任务管理器中结束旧的守护进程；由于 `mms daemon` 会载入配置，请先修正无效的 OTLP `endpoint`）。完整步骤见上游的[升级手册](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/guides/operations.md#upgrading)。以 `idle_timeout_seconds=0` 固定的守护进程绝不会因空闲而退出：请用 `mms daemon stop --all` 停止它。在 Windows 上该命令无法终止它，因此请在任务管理器中结束该进程。

0.8.4 的指纹再次改变，因为它包含新的 `surfacing.block_style` 设置。由 0.8.3 或更早版本启动的守护进程将无法再访问，因此请重启 MCP 宿主，并用同样的方法停止旧的守护进程。在默认设置下，升级后首次符合条件的钩子调用会启动新的守护进程，该次调用本身不返回记忆。

`start`、`stop`、`status` 和 `restart` 接受 `--hook-command claude`。已注册钩子命令的选项（`--surfacing-timeout-seconds`、`--[no-]persist-query-text`, …）决定它所构建的设置，其中两项会进入守护进程指纹，因此从 shell 中单独运行的 `mms daemon` 命令，所针对的守护进程可能与钩子的不同（默认安装写入 `--no-persist-query-text`）。使用该选项时，命令会像钩子一样，应用 `mms hook install --host claude` 写入 Claude Code 用户设置的 STM 钩子命令的选项，由 `start` 启动的守护进程也会收到这些选项。它针对的是 `mms doctor` 在钩子的守护进程路径上探测的守护进程；如果该命令带有 `--use-daemon` / `--no-daemon`，`status` 会据此报告钩子是否使用守护进程。这类运行的消息绝不会建议 `stop --all`，因为它针对 `data_dir` 下所有接受连接的守护进程，包括钩子自身的。以下情况会以 1 退出且不执行操作：设置中没有由 install 管理的 STM 钩子命令、有多个，或有一个可能运行钩子但无法读取；无法读取设置；以及在 Windows 上（始终如此，因为那里不读取钩子命令）。其余设置仍来自 shell 的环境，因此如果 Claude Code 以不同的环境、工作目录或 STM 版本运行钩子，它仍可能使用另一个守护进程。

如果目标守护进程已全部停止、没有守护进程在运行，或只找到了过期记录，`mms daemon stop` 的退出码为 0。否则以 1 退出，并在 stderr 给出原因：例如等待 5 秒后守护进程仍未释放生命周期锁、无法向 pid 发送信号，或在 Windows 上，需要信号回退的守护进程仍在监听。`--all` 总共最多等待 10 秒；等待结束时，如果某个在没有握手信息的情况下列出的守护进程仍持有锁，或无法检查其锁，则以 1 退出；`data_dir` 存在但无法列出时，不会停止任何外来守护进程，并以 1 退出。`stm-discovery.key` 无法读取或格式错误时，`start`、`stop`、`restart` 和 `status` 以 1 退出。`mms daemon restart` 只有在停止步骤成功后才会启动替代的守护进程。

未收到握手信息，且守护进程仍持有生命周期锁或无法检查锁状态时，`mms daemon status` 把该配置的守护进程报告为 `starting` 或 `unknown`。`mms daemon status --json` 把以不同配置指纹运行的守护进程列为 `foreign` 条目。每个条目带有 `fingerprint`、`pid`、`host`、`port`、`idle_shutdown_seconds` 和 `exits_when_idle`，绝不包含身份验证令牌。`exits_when_idle` 对空闲时会关闭的守护进程为 `true`，对绝不关闭的为 `false`（`idle_shutdown_seconds` 为 `null`），握手信息没有说明或含有任何守护进程都不会写入的值时为 `null`。条目还带有 `listening` 和 `lock`。没有握手信息但持有锁的外来守护进程，会以 `handshake_absent: true` 和 `pid` 为 `null` 列出（文本输出中为 `pid=?`）。密钥无法读取时，`status --json` 报告 `"state": "unknown"` 并附上 `error`；`data_dir` 无法遍历且没有密钥时，报告 `"unknown"`，而较早的版本报告 `"stale"`。记录无法读取的外来守护进程，只有在其锁被持有或无法检查时才会列出，此时 `handshake_unreadable: true`，且 `pid`、`host`、`port`、`idle_shutdown_seconds` 和 `exits_when_idle` 设为 `null`。`data_dir` 存在但无法列出时，`foreign` 为 `null`，`foreign_error` 指明错误类。`queue` 对象和文本输出的 `queue:` 行报告 `pre_auth_evictions`：守护进程最多保留 64 个尚未通过身份验证的连接，超过后会断开最早的连接并在此计数。

<a id="diagnostics--tuning"></a>
## 诊断与调优

### `mms health`

探测每个已注册的上游服务器，并报告 MCP 连接状态。输出格式与 `status` / `list` 一致。

```bash
mms health                           # human-readable
mms health --json                    # scriptable JSON
mms health --timeout 5               # per-server connect timeout (seconds)
mms health --names                   # also flag tools whose proxied name overflows the 64-char MCP limit
```

如果上游工具因组合后的 `mcp__<server>__<prefix>__<tool>` 名称超过 MCP 的 64 个字符限制，而在注册后没有提示就消失，可以用 `--names` 找到它。

系统会先应用环境变量（`MEMTOMEM_STM_PROXY` / `MEMTOMEM_STM_PROXY__UPSTREAM_SERVERS…`）中的设置，再探测服务器。探测范围与 `mms doctor` 一致。仅在环境变量中定义的上游服务器也会接受探测，并列入 `--json` 的 `servers`；被环境覆盖的字段（例如 `command`）以环境中的值探测。运行时配置或叠加后的映射未通过校验时，`health` 探测文件中声明的服务器。文件中的 `upstream_servers` 仍必须是对象：`null` 或列表会在任何探测之前以 1 退出。不是对象的单个服务器条目（例如 `"bad": 7`）会跳过，并报告为无效配置，`health` 以 0 退出。

`health` 还会为每个上游显示**熔断器**行。自 v0.1.32 起，熔断器默认开启：连续 3 次调用失败后，该上游的工具会在约 60s 内以 `circuit_open` 快速失败，而不是每次调用都耗尽全部重试/时限预算；缓存的响应继续提供，其他上游不受影响。要恢复以前始终重试的行为，请在 `stm_proxy.json` 中为上游设置 `circuit_max_failures: 0`。

`health` 和 `doctor` 按照服务器启动的方式校验配置：会被启动拒绝的环境，例如 `MEMTOMEM_STM_PROXY='[1]'`，在 `health` 中报告为 `config_valid: false`。其错误文本省略被拒绝的值和异常消息，并对少数字段进行脱敏：

- 配置错误只显示位置和类型。
- 探测失败显示为异常类型（`ConnectError`、`HTTP 401 (HTTPStatusError)`、`MCPError -32602 (Invalid params)`），而不是异常文本，因为后者可能会引用 URL、参数或标头。`mms add --validate` 和导入校验也是如此。要查看底层消息，请直接运行服务器命令或访问端点。
- URL 会去除查询字符串和片段。
- 来自反馈或指标数据库的 SQLite 错误显示为 `DatabaseError (SQLITE_CORRUPT)` 等形式。
- stdio LTM 服务器的启动参数显示为 `<command> [args hidden]`。在 `--json` 中，`surfacing.ltm_server.args` 为每个参数各放一个 `<REDACTED>`，因此脚本仍可以计数；要查看具体值，请直接读取 `MEMTOMEM_STM_SURFACING__LTM_MCP_ARGS`。

`--json` 还带有 `surfacing.runtime_profile_checks`，与 `doctor` 打印的行相同。

### `mms doctor`

把状态、健康和配置检查合并为一份 PASS/WARN/FAIL 报告。默认是被动检查，绝不编辑状态，也不搜索 LTM；FAIL 以 1 退出，只有 WARN 时以 0 退出。

```bash
mms doctor
mms doctor --json --timeout 5
mms doctor --measure-ltm             # five read-only searches through an already-running daemon
```

选项：`--config`、`--json`、`--timeout` 和 `--measure-ltm`。测量绝不会启动未运行的守护进程。

如果存在启动时不接受的环境变量，`config schema` 检查结果为 FAIL，`doctor` 以 1 退出。记忆提示的机会日志中有可统计的记录时，还会显示仅供参考的 `surfacing opportunities` 检查。在升级后的进程打开 `stm_feedback.db` 之前，`doctor` 会把新表报告为缺失。错误的显示方式与 [`mms health`](#mms-health) 相同。WARN 行还会列出 STM 之外的 Codex MCP 注册（`codex_extra_servers`）和绕过 STM 的 Claude Code 插件服务器（`plugin_bypass`）；`MMS_NO_HOST_PROBE=1` 会跳过这些列表查询。自 0.7.10 起，`hook registration` 行（在 `--json` 中为 `"id": "hook_registration"`）会读取 Claude Code 用户设置中的 `PostToolUse` 处理程序；如果 STM 钩子命令缺少 `--host claude`、没有运行钩子，或因命令格式复杂而无法检查（引号、`$HOME` 或 `~`、其他启动程序；在 Windows 上为所有 shell 形式的命令），则报告 WARN，只给出位置，绝不包含命令文本。设置文件无法读取时，报告指明原因的 WARN。只有当文件含有类似 STM 的处理程序或无法读取时，才会出现该行，因此以前通过的设置现在可能会报告 WARN；退出代码不变。请按 `next:` 行的提示手动编辑配置，不要运行 `mms hook install --apply`：install 只替换符合自己写入形式的处理程序，并在加入的处理程序旁保留其他所有 STM 钩子行，例如 `mms hook` 或 `NAME=value mms hook`。PASS 只涵盖该行能识别的命令，因此可能会漏掉通过包装脚本调用的钩子。不读取项目、本地和受管的 Claude Code 设置。

自 0.8.4 起，`doctor` 也能找到以 `mms` 为名注册的 STM。如果客户端 CLI 没有响应，它会说明无法确定注册情况。被探测的 stdio 服务器失败时，报告最多显示其 stderr 的最后 20 行。使用共享守护进程时，它还会指出找不到的 LTM 命令。

自 0.8.6 起，`compression tuning` 检查会在 `mms tune` 所读取的指标数据库中查找样本充足的工具，并应用环境变量覆盖；运行时配置不可用时，会说明未进行检查。

自 0.8.0 起，如果 Claude Code 的用户设置恰好含有一个由 `mms hook install` 管理的处理程序，且没有其他可能运行 STM 钩子的内容，doctor 会像钩子一样，应用该命令的参数来构建钩子的设置：此时 `ltm server` 行检查该构建所选的路径，新的 `env overrides` 行报告设置能否构建，建议中也可能给出 `mms daemon start --hook-command claude`。否则，doctor 只读取自己的环境，并说明原因。它读取的是自己的环境，而不是宿主的环境，因此结果可能与钩子不同。使用 `--config` 时，其关于独立守护进程的建议会说明如何以该文件运行守护进程命令（在 Windows 上，需要自行设置 `MEMTOMEM_STM_PROXY__CONFIG_PATH`）。各行的条件见上游的 [CLI 文档](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#doctor)。

### `mms config validate`

严格检查 JSON 文件本身的写法，不叠加环境变量。文件缺失、解析/结构错误和未知键都以非零退出。

```bash
mms config validate
mms config validate --config ./stm_proxy.json --json
```

### `mms stats`

读取已保存的压缩和记忆提示统计数据，不会创建或迁移存储。压缩、分段传递（progressive）和记忆提示只统计仍保留的记录（缓存除外，详见下文）。压缩行按来源（`mcp`、`hook`）分批清理到 `proxy.metrics.max_history`，以执行清理的进程所用的值为准，因此某个来源可能会超出该配置的值；progressive 读取和记忆提示的行在各自的保留期后过期。`mms hook` 从自己的环境读取 `metrics.db_path` 和 `metrics.max_history`，绝不读取代理配置文件，因此要移动钩子的行，请在钩子的环境中也设置 `MEMTOMEM_STM_PROXY__METRICS__DB_PATH`；否则 `--source hook` 读取的文件并不是钩子写入的文件。

```bash
mms stats [--config PATH] [--tool TOOL] [--source mcp|hook] [--all-time | --week] [--json]
```

CLI 只能看到保存在磁盘上的指标；进程内的实时计数器仍可以通过可观测性 MCP 工具查看。

- **压缩测量**：压缩统计测量的是记忆提示之前的初始响应文本，不包括后续的 `stm_proxy_read_more` 读取。
  - 显式的 `progressive` 响应分块时，其行记录的是第一个分块加页脚，因此这些工具的节省百分比会上升。
  - 对于在采用这种计算方式之前记录的成功 MCP 行，`mms stats` 会给出警告。
  - `--json` 摘要增加 `initial_response_calls`、`unclassified_mcp_calls` 和 `measurement` 说明。
  - `Context query supplied on N of M observed live MCP responses` 行统计在保留的、记录了查询来源的实时 MCP 行中（M），有多少带有智能体提供的 `_context_query` 参数（N）。M 为零时、使用 `--source hook` 时以及使用 `--all-time` 时，不显示该行（`--json`：`compression.context_query`）。
  - 使用实验性[结构化传递](/zh-cn/stm/compression/#structured-chunk-delivery)的调用在单独的 `Structured delivery:` 行统计（调用数、序列化后的基础字符数、测得的 MCP 字节数；`--json`：`compression.structured_delivery`），不计入节省比例。
- **`--all-time`**：显示压缩、分段传递（progressive）和记忆提示的历史累计值。记忆提示故障仍只统计最近 7 天。`--json` 在 `compression_scope`、`progressive_scope` 和 `surfacing_scope` 中给出各部分的范围（`retained` 或 `all_time`）。progressive 和记忆提示的全部时间总计，由保留的行与 0.8.0 或更高版本的进程所安装的汇总合并而成，因此不包括在此之前清除的行；汇总缺失或未通过检查的部分，不报告全部时间总计。钩子状态计数的汇总不可信时，会回退到保留的行（此时文本输出标为 `(retained rows)`）；条件见[上游 CLI 文档](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats)。压缩的全部时间总计为保留的行加上 `proxy_metrics_daily` 表，该表保存每个已删除行的每日汇总（按日期、来源、服务器和工具）。该表在 0.7.7 或更高版本的指标写入方（MCP 服务器、`mms hook` 或 `mms tune`）首次打开指标数据库时安装；在此之前清理的行无法恢复，**Incomplete before** 行会报告时间和数量。0.7.10 或更高版本的写入方首次打开数据库时，还会在 `proxy_metrics` 中添加 `hook_compression_status` 列，以及第二个绝不清理的表 `proxy_metrics_hook_status_daily`，用于保留被清理行的钩子状态；共用该文件的较早 STM 仍会写入行，这些行读取为 `not recorded`。
- **`--week`**：把报告替换为当前 UTC 日期及之前六天的按工具摘要：针对每个经代理的 MCP 工具，显示调用数、节省的初始文本字符数、缓存避免的上游调用数，以及 `read_more` / `select_chunks` 后续调用数，然后按工具显示 `mms hook` 的观测结果。可以用 `--tool` 和 `--source` 筛选；与 `--all-time` 一起使用属于用法错误。节省的字符数只统计初始响应，并且只来自其计算方式支持该统计的调用，因此涵盖的调用可能少于调用数。STM 无法计算的数值显示为 `n/a`（在 `--json` 中为 `null`），这并不等于零。没有 MCP 活动时，报告会说明如何产生活动：通过 STM 进行一次只读调用，然后重新运行；没有配置上游时，先运行 `mms add --import`。`--json` 打印自己的文档（`start_utc`、`through_utc`、`mcp`、`hook`、`available`、`errors`，以及配置状态和筛选条件）。各字段及其为 `n/a` 的情况见上游的 [CLI 文档](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats)。
- **缓存**：`Proxy / Cache` 部分根据绝不清理的每日表 `proxy_cache_daily`，报告响应缓存的查找次数（命中、未命中、不可存储）、可存储查找的命中率，以及由缓存提供的字符数；该表从 0.7.11 或更高版本的写入方创建它时开始计数。`proxy.enabled`、`proxy.cache.enabled` 或 `proxy.metrics.enabled` 为 false 时，报告 `Not collecting`。`--source hook` 会省略该部分，因为只有经代理的工具才会缓存。`--json`：`cache`。 如果没有任何可存储的查找，命中率显示为 `n/a (no storable lookups)`。
- **重置压缩历史**：这只清除压缩历史；缓存、progressive 传递和记忆提示保留各自的历史（这些表见上游的 [CLI 文档](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats)）。请在一个事务中删除两个表的行，先删除 `proxy_metrics`：`BEGIN IMMEDIATE; DELETE FROM proxy_metrics; DELETE FROM proxy_metrics_daily; COMMIT;`。如果顺序相反，正在删除的行会重新填入每日表；使用事务可以防止另一个进程在两条语句之间写入。删除 `proxy_metrics_daily` 的行时，第三个触发器还会删除同一日期、服务器和工具的钩子状态行，因此只要该触发器存在，同样的语句也会重置 `proxy_metrics_hook_status_daily`。只要还有向每日表写入的触发器，就不要 `DROP` 任何一个每日表：否则每次清理都会以 `no such table` 失败，并回滚触发它的写入，启动时的对账也会失败。
- **按来源的行**：同时存在经代理的 MCP 工具和 `mms hook` 的行时，压缩部分会在汇总下打印 `mcp` 行和 `hook` 行，各有自己的节省比例；没有文本字符的来源（例如所有行都是结构化传递）改为显示 `no text ratio`。`--json` 以 `compression_by_source` 给出它们，指定 `--source` 时为 `null`。自 0.7.10 起，`mms hook` 在行的 `server` 中把宿主记录为 `builtin:<host>`（`builtin:claude`、`builtin:codex`, …）；升级之前写入的行仍为 `builtin`，因此同一工具可能两者都有，以 `server = 'builtin'` 进行的查询也不再匹配新的钩子行。按宿主拆分能提供更多信息时，`hook` 行会按宿主拆分：无法替换输出的宿主（Codex、Cursor、Kimi）标为 `measured only`，没有宿主的行归为 `(host not recorded)`，能够替换输出的每个宿主会有一行 `status:`，按压缩阶段的决定统计其行数（例如 `compressed`、`below_threshold`，或注册中没有 `--host claude` 时的 `replacement_not_requested`）。自 0.8.5 起，每个计数后会以 `(N chars)` 显示这些调用的原始字符数。`--json` 增加 `hook_by_host` 和 `hook_status`。按工具的表中，server 列宽为 14 个字符。
- **Progressive 传递**：该部分比较为分页响应产生的字符数与传递给智能体的字符数。每次记录的读取都会计入，因此重复读取可能让比例超过 100%。它会应用 `--tool` 筛选，但不应用 `--source`；除非指定 `--all-time`，否则以保留的最早一行结尾；在 `--json` 中为 `progressive`。
- **配置状态**：普通报告的 `Config :` 行以及两种 `--json` 文档中的 `config_status`，值为 `ok`、`missing`、`invalid`，或在 `MEMTOMEM_STM_PROXY` 块被拒绝时为 `env_rejected`（见 [`config_env_rejected`](#--json-failure-documents)）。
- **无效的配置文件**：此时 `mms stats` 读取的是服务器根据环境构建的配置，而不是内置默认值。它会读取由环境变量移动的数据库，`Enabled` / `Servers` 行（在 `--json` 中为 `enabled` / `servers`）报告环境中的值。
- **错误计数**：由代理自身的调用路径记录的 `lock_timeout` 和 `internal_error` 行计为错误。升级之前记录的行不会改写。
- **记忆提示**：
  - 只统计实际显示过的记忆提示。
  - 分到对照组、未附加记忆的调用显示在单独的 `withheld (holdout)` 行，机会日志显示在 `opportunities` 行。没有记录可供统计时，相应的行会隐藏。
- **记忆提示增加的字符数**：`surfacing added` 行显示记忆提示为 MCP 调用、缓存命中和钩子调用增加的字符数（0.8.4）。升级之前记录的调用没有该值。`--json`：`mcp_surfacing`、`hook_surfacing`，以及 `cache` 中的 `surfacing`。
- **按工具的行**：表和 `by_tool` 按服务器和工具对两个来源的行分组，因此钩子工具会针对每个宿主标签各出现一次。 自 0.8.5 起，没有节省字符的 MCP 行下方会有一行 `strategy:`，列出其调用所记录的策略（`--json`：`mcp_strategies`）。
- **按工具的 `tuner_calls`**：在保留行模式的 `--json` 中，工具的 `calls` 统计所有匹配的行，`tuner_calls` 统计自动调优器使用的行。标记为元数据直通的行会从调优器的数据中剔除，因此不计入 `tuner_calls`。没有 `compression_strategy` 列的数据库会统计所有行。全部时间的 `by_tool` 条目没有 `tuner_calls`。
- **未知的值**：STM 自身词汇之外的评分或记忆提示决定，计入 `other`。
- **`--json` 错误**：各部分 `error` 字段中的存储错误（`compression`、`progressive`、`surfacing`、`cache`；使用 `--week` 时为 `errors` 对象）显示为其类型，例如 `DatabaseError (SQLITE_CORRUPT)`。

### `mms tune`

根据已有的指标和反馈存储，预览或应用按工具的压缩建议。

```bash
mms tune [--config PATH] [--since-hours 24] [--tool TOOL] [--json]
mms tune --apply [--yes]
```

默认只预览。`--apply` 会创建带时间戳的备份，并在配置锁的保护下写入所接受的 `tool_overrides`；运行中的代理会热重载它们。与 `mms stats` 不同，tune 可能会对已存在的存储运行幂等的结构迁移。

`--since-hours` 必须大于 0。要读取所有保留的行，请使用 `inf`；此时 `--json` 中的 `since_hours` 为 `null`。自 0.8.6 起，0、负数和 `nan` 属于用法错误（退出码 2）。

`--tool ""` 这样的空筛选条件不匹配任何工具；要分析全部工具，请省略 `--tool`。特别是，`mms tune --apply --yes --tool ""` 不会写入任何覆盖。

如果工具的策略（根据当前配置解析）为 `none`，则不会得到 `max_result_chars` 建议，因为该路径不读取预算。显式使用 `progressive` 的工具，只有在实验性的[结构化传递](/zh-cn/stm/compression/#structured-chunk-delivery)（`delivery_format: "structured"`）下才会得到建议，此时预算限制每个序列化帧：根据 `missing_example` 反馈建议提高预算。只有当建议值超过当前预算（显示为 `current`）时才会提出；如果在三份或更多报告中，工具的主要反馈是 `missing_example`，则不会建议降低。在 `token_estimation_mode: "unicode"` 下继承服务器 token 预算的工具，不会得到预算建议。基于比例的建议只读取以当前计算方式记录的行，因此只有旧行的工具在积累新的调用之前不会得到建议。

### `mms selection replay`

重放经过清理的选择遥测，并评估确定性的风险惩罚。建议只是预览，绝不更新代理配置。解码后的文本匹配 STM 敏感内容模式的 `--dataset` 会被拒绝（`dataset matched sensitive-content patterns`，以 1 退出）。

```bash
mms selection replay [--config PATH] [--log FILE] [--dataset FILE]
                     [--active-only] [--no-telemetry]
                     [--output-dir DIR] [--json]
```

### `mms selection feedback`

为选择遥测记录操作人员的更正；这会写入反馈，而不是代理配置。

```bash
mms selection feedback --selection-id SELECTION_ID --operator-override --yes
mms selection feedback --last --user-corrected --yes
```

筛选和输出选项：`--config`、`--log`、`--active-only`、`--server`、`--tool`、`--json`。显式的否定参数为 `--no-operator-override` 和 `--no-user-corrected`。

<a id="project-management-w1"></a>

<a id="projects--hosts"></a>
## 项目与宿主

`.mms/project.toml` 标记可以按目录限定处于活动状态的 MCP。例如，只在工作仓库中使用 GitHub MCP，只在个人项目中使用 filesystem。项目标记的索引位于 `~/.mms/projects.toml`，因此无论从哪里运行 `mms`，活动集合都保持一致。

### `mms project init [PATH]`

创建 `<path>/.mms/project.toml`，并加入项目索引。默认为 cwd。

```bash
mms project init                     # create .mms/project.toml in cwd
mms project init ~/work/billing      # create in another directory
mms project init --name acme         # override directory-basename name
mms project init --force             # overwrite an existing marker
```

### `mms project show [NAME]`

显示检测到的（或指定的）项目所启用的 MCP 列表和标记路径。

```bash
mms project show
mms project show acme
mms project show --json
```

已初始化的项目没有启用任何 MCP 时，文本输出会提示在项目中运行 `mms project enable <mcp>`。未知的 `NAME` 会失败，并指向 `mms project list`。

### `mms project list`

列出已索引的项目。当前 cwd 所属的项目标有 `*`。

```bash
mms project list
mms project list --json
mms project list --prune             # drop entries with missing markers or non-directory roots
```

如果任何已索引项目的配置损坏，`--prune` 会中止，并保持索引不变。

### `mms project enable / disable <mcps...>`

在项目的 `mcp.enabled` 列表中添加或移除 MCP 名称。目标根据 cwd 自动检测；传入 `--project <name>` 可以覆盖。

```bash
mms project enable filesystem github
mms project disable github
mms project enable filesystem --project acme
```

`enable` 只接受已在注册表中的 MCP；注册表为空时，会以明确的错误失败。`disable` 则不受注册表状态影响。

### `mms project route`

预览或把检测到的项目所启用的注册表 MCP 加入 STM 配置。

```bash
mms project route
mms project route --project acme --config ~/.memtomem/stm_proxy.json --apply
mms project route --json
```

选项为 `--project`、`--config`、`--apply` 和 `--json`。接入只会增加条目：已有条目保留，冲突会报告并跳过，绝不移除来源宿主配置中的条目。

<a id="importing-host-configs-w1"></a>

### `mms import`

在宿主 MCP 客户端（Claude Code、Claude Desktop、Cursor 等）中查找 MCP 定义，并复制到 `~/.mms/registry.toml`。这会填充项目管理使用的注册表；它的目标文件和用途都不同于 [`mms add --from-clients`](#bulk-import-from-mcp-clients)，后者把上游导入代理配置。**默认为 `--plan`**，传入 `--apply` 才会实际写入。

```bash
mms import --plan                    # default: show what would be imported (secrets redacted)
mms import --apply                   # write to the registry
mms import --from claude-code --plan # restrict source (claude-code / cursor / codex / claude-desktop / all)
mms import --plan --show-imported    # reveal secret values in the plan output (use carefully)
mms import --apply --allow-project-configs  # also register entries from project config files
```

除非指定 `--allow-project-configs`，否则 `--apply` 会拒绝在当前目录的项目配置文件（`<cwd>/.mcp.json`、`<cwd>/.cursor/mcp.json`，或受信任的 Codex 项目的 `<cwd>/.codex/config.toml`）中发现的新条目，因为仓库检出可能自带这些文件。只要有一个这样的条目，就会在写入任何内容之前拒绝整个操作。`--plan` 只会警告 `--apply` 需要该参数。`mms import --help` 的末尾有示例和两条说明：该命令写入 `~/.mms/registry.toml`，而不是 `mms add` 写入的代理配置；对于项目配置条目，`--apply` 需要 `--allow-project-configs`。

以首次导入为准：名称相同而定义不同的条目会标为冲突并跳过；定义相同的条目保持不变。

`mms import` 和 `mms host sync` 不会添加 STM 自身及其 LTM 服务器的条目；自 0.8.6 起，`mms.exe` 这样的 Windows 可执行文件名也包括在内。已在注册表中的条目会保留。

`--plan` 把每个归类为密钥的 `env` 值显示为 `<REDACTED>`，并附上原因。值按其键分类（`*TOKEN*`、`*KEY*`、`*SECRET*`、`*PASSWORD*`、`*PASS*`、`*AUTH*`、`*CREDENTIAL*`、`*API_KEY*`，以及自 0.7.10 起的 `*COOKIE*`、`*BEARER*`、`*DSN*`），或按其形式分类（自 0.7.10 起，包括带密码的 URL、JWT、可识别的提供商令牌（位于 `Bearer ` 之后的也包括在内）、PEM 私钥头部，或 `password=` / `api_key=` 标签），或归为类似 base64 或十六进制的长字符串。`mms host sync` 和 `mms eject` 使用同样的分类器。`mms import` 没有检查的宿主配置来源，会在 stderr 的 `Note:` 行中指明；结果为空时，会说明有多少来源未检查。

### `mms gateway`

查看和配置可选的 Toolgraph 策略来源。

```bash
mms gateway status [--config PATH] [--json]
mms gateway mode strict|review|explore [--config PATH] [--bundle PATH] [--apply|--dry-run]
mms gateway explain server::tool [--config PATH] [--json]
```

`mode` 默认只预览。`--apply` 启用策略包来源，并以原子方式让 Toolgraph 查询配置与 STM 的公开配置一致；`explain` 报告策略包中的一项决定。

`status` 和 `explain` 与服务器启动时采用相同的优先级：`MEMTOMEM_STM_*` 环境变量会覆盖文件中的设置。如果文件未通过结构校验，即使服务器仍能凭环境变量和默认值启动，这两个命令也会报告 `config_invalid`。`--json` 输出会列出由环境变量设置的网关字段（`env_overrides`）。环境覆盖了 `mode` 所显示或写入的字段时，它会在 stderr 给出警告；`--apply` 之后，它会对可能让服务器无法使用策略包的包路径和配置问题给出警告：在 `strict` 下，启用了代理的服务器此时会拒绝启动。各结果及其条件见上游的[网关 CLI 参考](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/reference/cli-gateway.md)。 在 macOS 和 Linux 上，如果其他用户可以替换策略包文件，`status` 也会给出警告（`--json` 中为 `provenance_warnings`，0.8.1）。

### `mms host`

查看并协调为项目注册表提供内容的宿主 MCP 配置。

```bash
mms host scan [--from claude-code|cursor|codex|claude-desktop|all] [--json]
mms host status [--json]
mms host sync [--plan|--apply] [--json] [--yes] [--force] [--allow-project-configs]
```

`scan` 是以宿主为准的只读清单；`--from` 指定了一个宿主而没有找到任何内容时，文本输出会建议去掉 `--from` 重新运行，以检查所有宿主。`status` 是以注册表为准的差异比较。`sync` 默认只预览，会加入新条目、移除所有宿主中都不存在的条目，并补齐附属的基准记录。STM 无法检查的来源不会视为空：如果 STM 无法判断正在使用哪个 Claude Code 配置或项目条目，或者该文件或 `<cwd>/.mcp.json` 存在但不是可读取的 JSON 对象，则基准来自该来源的注册表条目为 `not_inspected` 并保留，即使在另一个宿主找到同名条目也是如此。`status --json` 为这样的行给出 `reason`，并计入 `summary.not_inspected`；`scan --json` 在 `not_inspected` 下列出跳过的来源；`sync --json` 在 `plan.not_inspected` 和 `summary.not_inspected` 中给出它们。采用已更改的宿主定义需要 `--apply --force`（只有 `--force` 时仅进行预览）；会更改数据的 JSON 运行需要 `--yes`。自 0.7.9 起，差异哈希为以 `~/.mms/import_state.toml.key` 计算的 `hmac-sha256:<16-hex>`：在首次写入的 `--apply` 创建密钥之前，`current_hash` 为 `null`；该次写入会把 `~/.mms/import_state.toml` 移到 `schema_version = 2`，0.7.8 无法读取它（要退回旧版本，请删除该文件，并用较早的版本运行 `mms host sync --apply`）。如果密钥丢失或被替换，用它标记的行会显示为 `no_baseline`，直到 `--apply` 重新标记；密钥无法读取或格式错误时，`host status`、`host sync` 和会写入的 `--apply` 以 1 退出。密钥缺失时通过硬链接创建，因此在不支持硬链接的文件系统上，需要创建密钥的 `mms host sync --apply` 或 `mms import --apply` 会在写入之前以 1 退出。`--allow-project-configs` 显式确认允许使用在项目本地发现的条目。`--plan` 预览会把将要加入的条目中归类为密钥的 `env` 值显示为 `<REDACTED>`（见 [`mms import`](#mms-import)）；`host sync` 没有 `--show-imported`，因此在 `--apply` 之前，请用 `mms import --plan --show-imported` 查看这些值。

<a id="operational-statistics"></a>
## 运行统计

要在运行时检查代理、记忆提示、选择和压缩的行为，可以使用 STM 在单个 `stm_admin` 工具中提供的八个可观测性操作（`proxy_stats`、`proxy_cache_clear`、`proxy_health`、`surfacing_stats`、`selection_stats`、`compression_stats`、`progressive_stats`、`tuning_recommendations`）。`stm_admin` 默认不出现在 `tools/list` 中；要公开它，请设置 `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS=true`。见 [MCP 工具](/zh-cn/stm/mcp-tools/)。

<a id="running-the-proxy-server"></a>
## 运行代理服务器

代理服务器可以用 `memtomem-stm`、`memtomem-stm-proxy` 或单独的 `mms` 命令，通过管道 stdio 运行。通常不需要手动启动，由已注册的 MCP 客户端启动。在交互式终端中单独运行 `mms` 时，会显示 CLI 帮助。

<a id="--json-failure-documents"></a>
## 命令失败时的 `--json` 输出

许多 `--json` 命令，例如 `add`、`remove`、`prune`、`eject`、`list`、`status`、`health`、`tune`、`gateway` 和 `project route`，在操作失败时会将 JSON 格式的错误信息写入 stdout，并将供人阅读的错误提示写入 stderr。具体哪些命令在哪些情况下采用这种格式，请查阅上游 CLI 文档。

```json
{"action": "add", "ok": false, "error": "<code>", "message": "...", "path": "..."}
```

`error` 为稳定的标识符，有些命令还会增加 `path` 或 `stores` 等字段。操作失败时，退出码为 1。缺少必要的确认时（`confirmation_required`、`project_config_ack_required`），退出码为 2。

| 类别 | 代码 | 出现情况 |
|---|---|---|
| 读取配置 | `config_unreadable`、`config_invalid` | 无法读取文件 / 文件不是 UTF-8、JSON 或 JSON 对象，或未通过校验 |
| 写入配置 | `config_lock_timeout`、`config_lock_unavailable`、`config_write_failed` | 写入锁超时 / 无法创建或打开锁文件 / 应用之前的备份或原子替换失败，或者配置中有 [STM 无法写入的数值](#numbers-stm-cannot-write)（该次写入会让文件保持原样，但多次保存的命令可能已经应用了较早的保存） |
| 环境被拒绝 | `config_env_rejected` | 单独的 `MEMTOMEM_STM_PROXY` 块不是有效的 JSON、不是对象或 `null`，或嵌套过深时会被拒绝，服务器在该环境下拒绝启动。写入代理配置的命令无论有没有 `--config` 也会拒绝，`mms tune` 会拒绝预览；例外情况见上游 CLI 文档 |
| Claude Code 配置文件 | `config_path_is_claude_config` | 如果 `--config` 是 Claude Code 自己的配置文件（例如 `~/.claude.json`），写入代理配置的命令会拒绝（0.8.1）。请使用其他路径 |
| `~/.mms` 状态（`mms host`、`mms project`、`mms import`） | `mms_lock_timeout`、`mms_lock_unavailable`、`mms_state_write_failed`、`mms_schema_mismatch`、`mms_state_invalid` | 状态锁超时或不可用 / 写入失败 / 结构版本不一致 / 状态文件损坏 |
| 指标存储（`mms tune`） | `store_invalid` | SQLite 无法打开或读取指标或反馈数据库文件（列在 `stores` 中） |

`add`、`gateway explain`、`project route`、`selection feedback` 等命令专用的代码，见上游的 [CLI 文档](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md)。

以下情况不使用该外层结构：

- 格式错误的调用（未知参数、缺少参数）会在 stderr 打印 Click 的用法错误，以 2 退出，stdout 为空。配置写入锁和环境拒绝检查在命令自身的检查之前运行，因此在锁争用或 `MEMTOMEM_STM_PROXY` 块被拒绝时，会更改数据的命令会先报告以 1 退出的该错误：例如，通常属于用法错误的 `mms tune --json --apply`，此时会以 1 退出，在 stderr 给出纯文本错误，stdout 为空；而 `mms add --from-clients --json` 会打印 `config_env_rejected` 外层结构。
- `mms doctor --json` 和 `mms config validate --json` 打印各自的结果文档（`status` 与 `checks`，以及 `status` 与 `errors`），失败时也是如此。
- 配置文件缺失时，`mms list`、`mms status` 和 `mms health` 只打印 `{"error": "config_not_found", "path": ...}`，并以 0 退出。
- `mms tune --json` 只能预览，配置锁失败仍以纯文本报告。
- `mms init` 和 `mms register` 打印带有 `config_path`、`servers` 和 `client` 的结果文档；设置本身失败时，其 `error` 为 `setup_failed` 或写入失败代码。`mms init` 在设置开始之前获取配置写入锁，因此那里的锁失败（`config_lock_timeout`、`config_lock_unavailable`）改为使用标准的外层结构。
- `mms stats --json` 在各部分的 `error` 字段中报告存储错误（`compression`、`progressive`、`surfacing` 和 `cache`，其中 `cache` 在 `--source hook` 下为 `null`），见 [`mms stats`](#mms-stats)；使用 `--week` 时，在以表为键的 `errors` 对象中报告。

<a id="output-encoding"></a>
## 输出编码

自 0.8.6 起，如果 stdout 不是 UTF-8，输出会有所不同，例如在 Windows 上以 cp1252 或 cp949 重定向输出时：

- **`--json` 文档**：只使用 ASCII 字符。非 ASCII 字符会转义为 `\uXXXX`，解析后的值不变。
- **文本输出**：只转义该编码中没有的字符。但如果 stdout 报告的编码是 ASCII，则以 UTF-8 输出。
- **供复制的命令**：不转义，因为转义后的路径或名称会指向另一个文件或服务器。编码无法表示时，会改为打印 `# copy/paste hint unavailable: …`。stderr 上的命令遵循同样的规则。

设置 `PYTHONUTF8=1` 可以保持 UTF-8 输出，除非 `PYTHONIOENCODING` 指定了其他编码。

<a id="example-workflow"></a>
## 示例工作流

```bash
# 1. First-time setup — registers one upstream + your MCP client in one go
mms init --demo --client auto

# 2. Add more upstreams (manually, or bulk-import from existing client configs)
mms add filesystem --command filesystem-server --prefix fs --validate
mms add --from-clients

# 3. Verify connectivity
mms status
mms health

# 4. (Optional) turn off surfacing for one upstream
mms surfacing filesystem off

# 5. (Optional) back out — restore an upstream to its original host config
mms eject filesystem

# 6. (Optional) re-register with Claude Code after reinstalling the client
mms register --client claude
```

MCP 客户端现在通过 `memtomem-stm` 访问各个上游服务器。代理支持自动附上相关记忆、压缩响应和分段传递（progressive）。在默认设置下，Minimal 预设存储中的普通关键词匹配结果不会附在响应中，详见[分数过滤](/zh-cn/stm/surfacing/#relevance-gating)。

> 设置的详细信息见[安装](/zh-cn/guides/installation/)，记忆提示的工作原理见[自动附上相关记忆](/zh-cn/stm/surfacing/)。

<a id="complete-option-index-by-command"></a>
## 按命令列出的完整选项索引

取自固定版本源代码的公开长选项。省略了短别名和通用的 `--help` 参数。参数、默认值和限制请查看各命令的 `--help`。

| 命令 | 选项 |
|---|---|
| `mms` | `--version` |
| `mms add` | `--all`, `--allow-project-configs`, `--args`, `--command`, `--compression`, `--config`, `--env`, `--from-clients`, `--header`, `--import`, `--json`, `--max-chars`, `--prefix`, `--prune`, `--save-unverified`, `--select`, `--timeout`, `--transport`, `--url`, `--validate` |
| `mms config` | — |
| `mms config validate` | `--config`, `--json` |
| `mms daemon` | — |
| `mms daemon restart` | `--hook-command` |
| `mms daemon run` | `--detached`, `--foreground` |
| `mms daemon start` | `--hook-command` |
| `mms daemon status` | `--hook-command`, `--json` |
| `mms daemon stop` | `--all`, `--hook-command` |
| `mms doctor` | `--config`, `--json`, `--measure-ltm`, `--timeout` |
| `mms eject` | `--accept-schema-loss`, `--allow-argv-secrets`, `--config`, `--dry-run`, `--force`, `--json`, `--keep`, `--to`, `--yes` |
| `mms gateway` | — |
| `mms gateway explain` | `--config`, `--json` |
| `mms gateway mode` | `--apply`, `--bundle`, `--config`, `--dry-run` |
| `mms gateway status` | `--config`, `--json` |
| `mms health` | `--config`, `--json`, `--names`, `--timeout` |
| `mms hook` | `--daemon-timeout-seconds`, `--host`, `--no-daemon`, `--no-persist-query-text`, `--persist-query-text`, `--surfacing-timeout-seconds`, `--use-daemon` |
| `mms hook install` | `--apply`, `--daemon`, `--host`, `--inherit-runtime-env`, `--no-daemon`, `--surfacing-timeout` |
| `mms hook uninstall` | `--apply`, `--host` |
| `mms host` | — |
| `mms host scan` | `--from`, `--json` |
| `mms host status` | `--json` |
| `mms host sync` | `--allow-project-configs`, `--apply`, `--force`, `--json`, `--plan`, `--yes` |
| `mms import` | `--allow-project-configs`, `--apply`, `--from`, `--plan`, `--show-imported` |
| `mms init` | `--allow-project-configs`, `--client`, `--config`, `--demo`, `--freshness`, `--json`, `--lang`, `--mcp`, `--no-validate`, `--prune-originals`, `--replace-registration`, `--resume`, `--save-unverified` |
| `mms list` | `--config`, `--json` |
| `mms project` | — |
| `mms project disable` | `--project` |
| `mms project enable` | `--project` |
| `mms project init` | `--force`, `--name` |
| `mms project list` | `--json`, `--prune` |
| `mms project route` | `--apply`, `--config`, `--json`, `--project` |
| `mms project show` | `--json` |
| `mms prune` | `--all`, `--config`, `--dry-run`, `--json`, `--yes` |
| `mms register` | `--client`, `--config`, `--json`, `--mcp`, `--replace-registration` |
| `mms remove` | `--config`, `--json`, `--yes` |
| `mms selection` | — |
| `mms selection feedback` | `--active-only`, `--config`, `--json`, `--last`, `--log`, `--no-operator-override`, `--no-user-corrected`, `--operator-override`, `--selection-id`, `--server`, `--tool`, `--user-corrected`, `--yes` |
| `mms selection replay` | `--active-only`, `--config`, `--dataset`, `--json`, `--log`, `--no-telemetry`, `--output-dir` |
| `mms stats` | `--all-time`, `--config`, `--json`, `--source`, `--tool`, `--week` |
| `mms status` | `--config`, `--json` |
| `mms surfacing` | `--config` |
| `mms try` | — |
| `mms tune` | `--apply`, `--config`, `--json`, `--since-hours`, `--tool`, `--yes` |
| `mms version` | — |
