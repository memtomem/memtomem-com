---
title: LTM CLI 参考
description: 用于管理 memtomem LTM 服务器的 mm CLI 命令。
---

`mm` 命令随 `memtomem` 软件包一同安装，可用来配置服务、搜索记忆、建立索引、跟踪会话和跨项目同步上下文。运行 `mm --help` 可查看完整命令列表，运行 `mm --version` 可查看已安装的版本（`mm version` 子命令也可以）。

> 本页针对 memtomem v0.8.1。命令按功能分组，但这是一份完整的参考，可以从上到下浏览。

<a id="complete-command-index"></a>
## 完整命令索引

这里完整保留当前的顶层命令。详细的任务流程见下文；要查看已安装的 0.8.1 程序接受的选项类型，请使用 `mm <command> --help`。

| 分组 | 命令 |
|---|---|
| 设置 / 数据 | `init`、`setup`、`config`、`add`、`index`、`ingest`、`mem`、`memory` |
| 检索 / UI | `search`、`recall`、`why`、`collection`、`tags`、`pinned`、`shell`、`web`、`serve` |
| 运行时上下文 | `context`、`wiki`、`sync-doctor` |
| 协作 | `session`、`activity`、`agent`、`review` |
| 评估 / 运维 | `status`、`doctor`、`quality`、`warmup`、`watchdog`、`schedule`、`daemon` |
| 生命周期 | `gc`、`embedding-reset`、`purge`、`reset`、`upgrade`、`uninstall`、`version` |

下面列出所有命令组的子命令。

| 分组 | 子命令 |
|---|---|
| `activity` | `log` |
| `agent` | `debug-resolve`, `list`, `migrate`, `register`, `search`, `share` |
| `collection` | `connect`, `disconnect`, `list`, `search` |
| `config` | `set`, `show`, `unset` |
| `context` | `adopt`, `copy`, `detect`, `diff`, `export`, `generate`, `import`, `init`, `install`, `memory-migrate`, `migrate`, `move`, `projects`, `pull`, `rescan`, `seed-validation`, `settings-copy`, `settings-doctor`, `settings-migrate`, `status`, `sync`, `update`, `version` |
| `context projects` | `add`, `list`, `pause`, `remove`, `resume` |
| `context version` | `create`, `delete-label`, `enable`, `list`, `promote` |
| `daemon` | `status`, `stop` |
| `gc` | `orphan-projects`, `orphan-sources` |
| `ingest` | `claude-memory`, `codex-memory`, `gemini-memory` |
| `mem` | `doctor`, `init`, `migrate-headers`, `rescan`, `rescan-files` |
| `memory` | `doctor`, `init`, `migrate-headers`, `rescan`, `rescan-files`, `verify` |
| `pinned` | `compose`, `delete`, `get`, `list`, `set` |
| `quality` | `cases`, `compare`, `experiment`, `export`, `gate`, `import`, `promote`, `replay`, `show`, `status` |
| `review` | `approve`, `evidence`, `list`, `recover`, `reject`, `scan`, `show` |
| `schedule` | `add`, `delete`, `list`, `run-now` |
| `session` | `end`, `events`, `list`, `start`, `wrap` |
| `tags` | `delete`, `list`, `merge`, `rename` |
| `watchdog` | `history`, `run`, `status` |
| `web` | `status`, `stop` |
| `wiki` | `agent`, `command`, `init`, `list`, `pull`, `push`, `remote`, `skill` |
| `wiki agent/command/skill` | `commit`, `diff`, `lint`, `new`, `override`, `promote` |

单独运行 `mm web` 会启动 UI；`status` 和 `stop` 用于管理它。

<a id="additional-diagnostics-and-review"></a>
## 其他诊断与审核

```bash
mm doctor --json
mm doctor --mcp-client claude
mm doctor --mcp-client claude --reconcile keep-manual
mm doctor --mcp-client claude --reconcile keep-manual --apply
mm agent debug-resolve --agent-id alice
mm review evidence CANDIDATE_ID --top-k 5
mm context seed-validation --help
mm context version --help
mm context settings-doctor --json
```

`doctor` 诊断运行时配置，并列出机器上的 memtomem 服务器进程。使用 `--mcp-client claude`、`agy` 或 `codex` 时，它会检查手动注册的 MCP 服务器是否会和该客户端的 memtomem 插件一起启动，导致服务器重复运行（`--claude-mcp` 仍是 Claude 检查的别名）。在该模式下，通过时以 `0` 退出，有重复风险时为 `1`，检查不完整时为 `2`。`--reconcile keep-manual` 保留手动注册和插件的技能，并停用插件随附的服务器；`--reconcile keep-plugin` 则移除手动添加的条目。这两种方式默认都只预览更改。即使修复方案有效，预览也可能以 `1` 退出。`--apply` 执行编辑：它会在原文件旁以 `<filename>.mm-backup-*` 保存权限为私有的备份（备份可能含有凭据），以原子方式替换该文件，然后再次运行检查。应用对 Claude 的编辑之前，请关闭所有 Claude 会话；更新或重新安装插件可能会恢复其随附的服务器，因此之后请重新运行检查。格式错误或被遮盖的配置、多个手动注册以及受管策略，会报告为需要人工审核，绝不会自动编辑。`agent debug-resolve` 说明搜索范围。`review evidence` 把候选与已索引的记忆比较，但绝不批准候选。仅使用 BM25 或稠密向量尚未索引的存储，可能会报告证据不可用。`seed-validation` 会写入用于校验的上下文构件；选择运行之前，请先查看其帮助。`settings-doctor --json` 报告级别最高的 `status`，可能为 `duplicates`、`malformed`、`incomplete`、`advisory`、`clean`。`advisory` 表示仅有的发现是可能无法在另一台机器上运行的钩子命令；`clean` 表示所有检查项都为空。`duplicates` 和 `malformed` 以 1 退出，其余以 0 退出，因此只在 `clean` 时通过的脚本，也应接受 `advisory`，或读取具体发现。如果 memtomem 无法搜索设置文件所在的目录，就会跳过该文件并列为 `unreadable`；此时若没有重复项，也没有格式错误的匹配器，状态则为 `incomplete`。

自 0.8.0 起，`mm doctor` 还会读取 Claude 用户和本地设置、`./.mcp.json`、Kimi Code 和 Codex 中手动注册的 memtomem 条目。如果某个条目的 `MEMTOMEM_EXTRA_TOOLS` 没有列出 `mem_update_coverage`，它会给出 `mcp-update-coverage` 警告和应添加的内容，因此 `--json` 可能报告 `"status": "warn"`。退出码不变。

如果 memtomem 的 Claude 插件来自本地目录 marketplace，或无法读取 `known_marketplaces.json`，`mm doctor --mcp-client claude` 会以 `2` 退出，并拒绝 `--reconcile`。`mm init --mcp claude` 也会以 `2` 退出。

<a id="setup"></a>
## 设置

在 v0.8.1 中，`-y` 会被接受但不起作用。脚本必须显式传入 `--non-interactive`。要在重置嵌入后恢复搜索，请按照 [`mm init`](#mm-init) 下恢复列表的第 3 步操作。

### `mm init`

运行交互式设置向导，配置嵌入提供商、数据库路径、分词器、重排序器和默认命名空间。

启动时，设置向导提供**预设选择**（Minimal / English (Recommended) / Korean-optimized），会应用一组精选的嵌入、分词器和命名空间默认值。按 Enter 会选择当前环境能够完成的选项：除非可以导入 `onnx` 附加组件，否则预设提示默认为 Minimal；`claude` CLI 不在 `PATH` 中时，MCP 注册提示默认为 Skip（0.7.8）。配置远程推理端点时，会提示记忆文本和查询将发送到该端点（0.7.6）。任何预设都不会开启重排序器：请用 `mm config set rerank.enabled true`，或在 Advanced 向导的重排序器步骤中添加。自 0.8.1 起，`claude` CLI 位于 `PATH` 中时，连接步骤默认选择 Claude Code 插件；在脚本中可用 `--mcp plugin` 选择它。最后，向导会询问是否为找到的笔记建立索引；没有笔记时，则询问是否写入第一条笔记。`--non-interactive` 不会索引任何内容。

如果 `mm init` 发现所选的 ONNX 模型不可用，它会设置关键词搜索，并打印以后开启语义搜索的命令。如果存储中已有向量，它会停止，不更改任何设置（0.8.1）。

以预设重新运行 `mm init` 时，除非使用 `--fresh`，否则 `config.json` 中已有的 `rerank` 部分保持不变。自 0.8.1 起，ONNX 预设或 `--provider onnx` 也会保留你已配置的 ONNX 模型，除非用 `--model` 指定其他模型。传入 `--preset <name> --non-interactive` 可以在没有提示的情况下运行，传入 `--advanced` 则强制运行完整的 10 步向导。

```bash
mm init                              # interactive setup with preset picker
mm init --non-interactive            # auto-accept; behaves as `--preset minimal --non-interactive`
mm init --preset korean --non-interactive   # apply Korean preset non-interactively
mm init --preset english --non-interactive   # English preset, no prompts
mm init --advanced                   # skip picker, run full 10-step wizard
mm init --fresh                      # bulk-clean accumulated config, then re-run wizard
```

应用预设时（无论来自选择界面、`--preset` 还是 `--non-interactive`），`~/.memtomem/config.json` 中的 `storage.sqlite_path` 都会设回默认的 `~/.memtomem/memtomem.db`。如果存储在其他位置，请在同一条命令中传入 `--db-path <db-file>`。写入配置后，如果该路径存在数据库，`mm init` 会检查它与新设置的嵌入是否不匹配。不匹配时，请按以下顺序恢复：

1. 检查实际生效的设置。`MEMTOMEM_STORAGE__SQLITE_PATH` 和 `MEMTOMEM_EMBEDDING__PROVIDER` 等环境变量会在运行时覆盖 `~/.memtomem/config.json`。运行下面的命令之前，请确认 `mm config show` 打印的是 `mm init` 所检查数据库的 `sqlite_path`，以及 `mm init` 所设的嵌入 `provider`、`model` 和 `dimension`，并更正任何不同的覆盖值。
2. 完成向量索引（`chunks_vec`）到新设置的重置。交互式向导会在保存配置之后、注册 MCP 服务器之前提议当场重置，并显示将删除多少个已存向量。如果你拒绝了，或以 `--non-interactive` 运行，请运行 `mm embedding-reset --mode apply-current` 并确认（在脚本中，`--yes` 会跳过确认）。重置会保留分块表，并删除向量。自 0.8.0 起，向导的重置也会更新已存的嵌入策略，之后无需再次重置。如果是用 0.7.18 或更早版本的向导重置的，请运行 `mm embedding-reset`；如果仍报告不匹配，请运行 `mm embedding-reset --mode apply-current`。
3. 恢复搜索。如果新设置使用嵌入，请对每个曾经索引的文件或目录运行 `mm index --force <source-path>`。重置为仅关键词的 Minimal 预设后，没有需要恢复的向量，因此不需要强制重新索引。如果更改预设时也更换了分词器，请按下文所述检查关键词索引。

更改预设还可能更换关键词搜索的分词器（`search.tokenizer`）：Korean-optimized 使用 `kiwipiepy`，Minimal 和 English 使用 `unicode61`。自 0.8.0 起，只要分词器或所选数据库发生变化，无论嵌入是否不匹配，`mm init` 都会重建当前数据库的关键词（全文）索引。自 0.8.1 起，如果存储中的记录显示索引是由其他分词器写入的，它也会重建索引。如果它报告重建已完成，就不需要另外运行命令。

如果 `mm init` 提示重建失败或已回退到其他分词器，或者分词器是用 0.7.18 或更早版本更换的，请手动重建。先确认 `mm config show` 打印的是你的数据库的 `sqlite_path` 和新的 `search.tokenizer`，并更正任何不同的覆盖值。然后以新的分词器运行 `mm config set search.tokenizer <tokenizer>`（使用 `kiwipiepy` 时，需要已安装 `korean` 附加组件）。即使该值已经设置好，它也会用所有已存分块重建该数据库的关键词索引，并指明所用的分词器。如果 `mm init` 报告了嵌入不匹配，请在第 2 步之后运行：把 Minimal 存储切换到使用嵌入的预设后，重置之前无法打开该存储来重建，此时 `mm init` 会按顺序打印这两条命令。第 3 步的强制重新索引，只会对所重新索引来源的分块重新分词。请重启已在运行的 memtomem 服务器，让它们使用新的分词器搜索。

`--fresh` 会把向导未涉及的规范设置重置为内置默认值。它会保留自定义键、凭据、端点和用户维护的列表。自 0.8.1 起，它还会保留写保护设置；如果选择 ONNX 且没有指定其他模型，也会保留已配置的 ONNX 模型。配置文件有效时，只有在确实删除了键时才会写入备份。

### `mm setup`

无需回答任何问题，就能把刚安装的软件包设置为可以搜索的记忆（0.8.1）。它会创建存储，为 Claude Code 和 Codex 等的记忆文件建立索引，没有这类文件时写入第一条笔记，连接本机上的编码智能体，最后执行一次真实的搜索。如果该搜索没有结果，则以 1 退出。

```bash
mm setup                             # store, memories, agents, check
mm setup --preset minimal            # keyword search, no model download
mm setup --no-agents                 # leave agent settings alone
mm setup --undo                      # remove the entries it added to agent settings
```

已有的存储会保留其设置，已经连接 memtomem 的智能体不会改动。对于通过智能体自身命令建立的连接，`--undo` 会打印需要运行的命令。要自行选择设置，请使用 `mm init`。

<a id="running-the-mcp-server"></a>
### 运行 MCP 服务器

memtomem 的 MCP 服务器以 `memtomem-server` 控制台脚本的形式提供。通常不需要手动启动，你的 MCP 客户端（Claude Desktop、Claude Code、Cursor 等）会根据其配置文件自动启动它。各客户端的注册步骤见[连接 AI 客户端](/zh-cn/guides/connect-ai-client/)。

要筛选服务器公开的工具，请在客户端的 MCP 配置中设置 `MEMTOMEM_TOOL_MODE`（`core` / `standard` / `full`）。默认为 `core`（8 个 Core 工具 + `mem_do` 路由工具，共 9 个）；`full` 公开当前的 98 个工具，不包含已弃用的别名。各模式和工具目录见 [MCP 工具](/zh-cn/ltm/mcp-tools/)页面。

自 v0.1.25 起，仅进行 MCP 握手不再创建 `~/.memtomem/memtomem.db`：数据库在首次工具调用时打开，服务器的 pid/flock 文件移到了 `$XDG_RUNTIME_DIR/memtomem/server.pid`（在没有该目录的平台上为 `$TMPDIR/memtomem-$UID/`）。已连接但从未调用工具的客户端不会改动主目录。

<a id="shared-daemon"></a>
#### 共享守护进程

`memtomem-server --shared NAME`（0.7.11，POSIX，需自行启用）让多个客户端会话共用一个引擎。首个请求 `NAME` 的会话会启动后台守护进程，之后请求同一名称的会话会加入它；此时各客户端的 `memtomem-server` 只负责把消息转给守护进程。请把该选项加到客户端已有的启动参数中。对于启动 `mm serve` 的客户端，`mm serve --shared NAME` 作用相同。`--shared` 只支持 stdio。不使用它时，一切不变。

只有当守护进程在以下各项上与会话一致时，会话才会加入：应用 `.env` 之后的 `MEMTOMEM_*` 和 `LANGFUSE_*` 变量（名称、值和顺序）、工具模式和额外工具、`HOME`、存储路径以及已安装的软件包。如果会话不一致、使用相对的配置路径或无法共享的存储，或在 Windows 上运行，则由独立服务器提供服务，其 `mem_status` 显示 `Shared daemon: NAME not joined (<reason>)`。已加入的会话使用守护进程当前的配置。没有会话达到 600 秒后，守护进程退出。`memtomem-server --daemon NAME [--idle-timeout S]` 以该 shell 的环境在前台运行守护进程，`--idle-timeout 0` 则让它持续运行。

```bash
mm daemon status              # every daemon; exit 0 if one runs (or cannot be verified), 3 if none, 1 if they cannot be listed
mm daemon status main --json  # {"daemons": [...], "count": N}
mm daemon stop main           # SIGTERM, then SIGKILL if still running after --grace seconds (default 5)
mm daemon stop                # every running daemon
```

自 0.7.17 起，`mm daemon stop`（与 `mm web stop` 和 `mm upgrade` 一样）只有在操作系统仍报告 pid 文件所记录的启动标记时，才向守护进程发送信号；由 0.7.16 或更早版本启动的守护进程没有记录标记，会被拒绝且不发送信号（见[升级检查](#mm-upgrade)）。停止守护进程，或守护进程崩溃，会结束连接到它的所有会话：各会话的 `memtomem-server` 以状态 1 退出，客户端会启动新的服务器还是需要重新连接或重启，取决于客户端。`mm doctor` 增加了 `shared-daemons` 检查。加入原因、需要一致的内容和各项限制，见上游的[共享守护进程指南](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/shared-daemon.md)。

### `mm config show / set / unset`

`mm config show` 显示当前配置，并遮蔽 API 密钥。`--json`（或 `--format json`）以机器可读的 JSON 输出完整配置。`mm config set <key> <value>` 在内置默认值之上写入用户覆盖值；`mm config unset <keys...>` 移除这些覆盖值，让字段恢复为内置默认值（或 `config.d/*.json` 片段解析出的值）。

```bash
mm config show                       # human-readable table
mm config show --json                # JSON for scripting
mm config set search.default_top_k 20
mm config set rerank.model bge-reranker-base
mm config unset indexing.memory_dirs
mm config unset rerank.model search.default_top_k
```

`mm config unset` 是幂等的：移除不存在的键时不做任何事，也不给出提示。它适合清除 `indexing.memory_dirs` 中来自其他机器的过时路径，或遮盖了 `config.d` 片段的单个字段。

<a id="search--recall"></a>
## 搜索与召回

### `mm search <query>`

从命令行搜索知识库。

```bash
mm search "how does the auth middleware work"
mm search "deployment config" --namespace project-x --top-k 5
mm search "캐시 무효화" --translate en   # also search the English translation (CLI only)
```

`--top-k` / `-k` 限制结果数（默认 10）。其他过滤选项：`--source-filter` / `-s`、`--tag-filter` / `-t`、`--namespace` / `-n`、`--as-of`（时间点界限，`YYYY-MM-DD` / `YYYY-QN`）和 `--format`（`table` / `json` / `plain` / `context` / `smart`）；`--json` 是 `--format json` 的简写。在 JSON 行中，`content` 包含整个分块，`content_preview` 包含其前 200 个字符。

`--translate en`（0.7.16）还会以同样的过滤条件，搜索由所配置的 LLM 翻译成英文的查询；该搜索有结果时，用倒数排名融合合并两个排名。查询会发送到所配置的 LLM 端点；该端点为远程时，查询会离开本机（见[隐私](/zh-cn/guides/privacy/)）。没有 LLM，或翻译失败、超时（`MEMTOMEM_LLM__TIMEOUT`）或为空时，命令会给出警告，并显示原查询的结果；如果翻译在统一大小写和空白之后与查询相同，则不再搜索。只有原始搜索会记入搜索历史。该选项只存在于 `mm search`，`mem_search` 没有。

### `mm why <question>`

查找代码为什么这样写（0.8.1）。它会搜索你的记忆，然后引用最多三个提交消息与问题匹配的提交。请在仓库中运行。在运行 `mm init` 之前，它只根据 Git 历史回答。

```bash
mm why "why does the loader read its settings first"
mm why "what breaks if I drop the retry in fetch" --format context   # Markdown for a prompt
```

历史是按词搜索的，因此请在问题中写出函数、文件、选项或错误的名称。提交消息描述的是写入当时的情况，请与现在的代码核对。[Ask why](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/why.md) 列出了该命令读取和保留的内容。

### `mm collection`

实时搜索集合（0.7.16）直接搜索一个已连接的应用，而不是本地索引：Notion（你的工作区）或 Slack（公共频道消息）。在 macOS 和 Linux 上，请在运行它的每个环境中安装 `collections` 附加组件，CLI 和 MCP 服务器都需要（`[all]` 包含它）；在 Windows 上，memtomem 通过已随附安装的 `pywin32` 使用 Credential Manager。插件随附的 MCP 服务器不包含该附加组件，见[实时搜索集合](/zh-cn/ltm/mcp-tools/#live-search-collections)。凭据保存在操作系统的凭据存储中（macOS Keychain、Windows Credential Manager，或登录密钥环已解锁的 Linux Secret Service），每个提供商一个账户。

```bash
mm collection connect notion          # browser sign-in (PKCE) from a terminal
mm collection connect slack           # paste a user OAuth token with search:read.public
mm collection list --json
mm collection search notion "deployment checklist"
mm collection search slack "release approval" --json
mm collection disconnect slack        # removes the local credential only
```

- 每次搜索都会把查询发送给该提供商，并按提供商的顺序返回最多十条匹配，附上原始 URL。它不经过本地索引、搜索历史、重排序、缓存和 webhook；客户端、shell 和任何代理仍会保留各自的历史。
- Notion 搜索限定在你的工作区内。如果连接的工具会搜索工作区之外，memtomem 会在发送查询之前拒绝该连接（`unsupported_scope`）；但如果工作区过滤失效，Notion AI 搜索仍可能触及连接到你工作区的来源。memtomem 从 Notion 的回答中检测到这种情况时，会阻止该连接，但这只是尽力而为。一旦有回答来自 Notion 之外，在你重新连接之前，后续搜索也会返回 `unsupported_scope`。自 0.8.0 起，你的 CLI 和 MCP 进程中的 Notion 搜索会逐个运行；请重启由旧版本启动的服务器，让它们也遵循这一顺序。[Core 参考](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/reference/data-config-cli.md#live-search-collections)列出了每种情况。
- 搜索失败时以非零退出，并给出 `not_connected`、`reauth_required`、`permission_denied` 或 `rate_limited` 等错误代码；传入 `--json` 可以得到机器可读的结果。`busy` 表示另一次搜索或凭据更改仍在进行，请稍后重试。`runtime_unavailable` 表示 memtomem 无法使用其运行时目录。在 Windows 上，`credential_conflict` 表示该凭据条目属于另一个用户名。
- `disconnect` 移除本地凭据；请在提供商的设置中撤销授权。`mm uninstall` 不会移除这些凭据。
- 在 MCP 中，同样的搜索是本地 stdio 连接上的 `mem_do` 操作，见[实时搜索集合](/zh-cn/ltm/mcp-tools/#live-search-collections)。

### `mm tags list / rename / delete / merge`

整理分块上的标签，相当于 Web UI 的 Tags 标签页。每个会更改数据的子命令默认只做试运行；传入 `--apply` 才会实际写入。

```bash
mm tags list                                 # tags in use and how often
mm tags rename ops infra                      # dry-run preview
mm tags rename ops infra --apply              # perform the rename
mm tags delete deprecated --apply             # drop a tag (chunks stay indexed)
mm tags merge py python --into python --apply # fold several tags into one
```

没有 `--apply` 时，每条命令会先显示受影响的分块数和示例。`delete` 只移除标签，分块本身仍留在索引中。

### `mm recall`

按时间顺序浏览近期的记忆分块。与 `mm search` 不同，它不需要查询，而是按日期范围、来源路径或命名空间筛选。

```bash
mm recall                                    # most recent 20 chunks (default table)
mm recall --since 2026-04 --limit 50
mm recall --source-filter "postmortems/" --format json
mm recall --namespace project-x --format plain
```

`--format` 可选 `table`（默认，便于阅读）、`json`（脚本）或 `plain`（文本管道）；`--json` 是 `--format json` 的简写。JSON 行带有 `id`、`source`、`content`（整个分块）、`content_preview`（其前 200 个字符）和 `created_at`。日期参数接受 `YYYY`、`YYYY-MM`、`YYYY-MM-DD` 和 ISO 日期时间。

### `mm web`

启动 Web UI，在浏览器中搜索和管理记忆。

启动后，`mm web` 会在 `http://127.0.0.1:8080` 打开界面。Simple 模式显示 **Home、Search、Sources、Gateway、Index 和 Settings**。Gateway 包含 Overview、Projects、Skills、Commands、Subagents、MCP Servers、Hooks 和 Wiki；各行使用 **Push** 和先预览的 **Pull** 操作。Settings 包含 Config、Namespaces 和 Reset Database。

标题栏中的 **Advanced** 开关会显示 Tags 和 Timeline，以及 Dedup、Age-out 和 Export/Import 设置。传入 `--dev`（或设置 `MEMTOMEM_WEB__MODE=dev`）可以加入维护者页面：**Sessions、Search Runs、Quality Lab、Working Memory、Procedures、Health Report、Redaction**。

自 0.7.9 起，`/api/*` 会拒绝来自其他来源的浏览器请求，包括另一个回环端口，`GET` 读取和写入都返回 `403`。既不发送 `Origin` 也不发送 `Referer` 标头的非浏览器工具会通过这项检查。自 0.7.10 起，这类工具的 `GET /api/search` 仍会返回结果，但不会记录（没有访问计数、搜索历史，也没有用于反馈的 `query_run_id`），并且不使用结果缓存和查询扩展缓存，除非它在 `X-Memtomem-CSRF` 标头中发送 `GET /api/session` 返回的 `csrf` 值。`--trusted-origin <hostname>` 接受主机名（不是端口），并允许来自该主机任意端口的请求（例如 `mm web --trusted-origin localhost`）。

```bash
mm web                               # default: http://localhost:8080 (prod tier)
mm web --port 9000
mm web --open                        # also open the URL in your default browser
mm web --dev                         # shortcut for --mode dev
mm web --mode dev                    # expose opt-in maintainer pages
```

### `mm shell`

启动交互式 REPL，在同一个提示符下搜索、添加、召回、查看标签数和索引统计。适合在没有 MCP 客户端的终端中浏览记忆，或在安装后快速检查数据库。

```bash
mm shell
mm> search deployment checklist
mm> ask summarize last week's migration rollback decision
mm> add "new fact I just learned"
mm> stats
mm> quit
```

没有命令的纯文本会作为隐式的 `search` 处理。用 Ctrl+D 或 `quit` / `exit` / `q` 退出。

<a id="adding--indexing"></a>
## 添加与索引

### `mm add`

添加一条记忆并建立索引。没有 `--file` 时，内容会追加到所选层的记忆目录（`user` 层为 `indexing.memory_dirs` 的第一项）下当天的每日文件：默认命名空间为 `<today-UTC>.md`，其他命名空间为 `<today-UTC>--<slug>-<digest>.md`。在用 [`--entry-files`](#mm-mem-init--rescan--rescan-files) 设置的仓库中，`project_shared` 写入会改为创建新文件，并且不接受 `--file`。

```bash
mm add "apply tree-sitter AST parser to hallway-door PR"
mm add "API timeout policy" --title "API timeout" --tags "ops,api"
mm add "postmortem summary" --file postmortems/2026-04-auth.md
```

通过 `--tags` 传入的标签，会在建立索引后立即合并到所追加文件的分块元数据中；分块器不会从正文解析标签文本，因此合并是显式进行的。`--file` 只接受相对于当前范围记忆目录的路径，并拒绝 `..` 部分；自 0.7.9 起，即使使用 `--confirm-project-shared`，它也会拒绝解析到另一个已注册记忆层的路径（例如嵌套在 `~/.memtomem/memories/` 中的 `project_shared` 层），请改为在该层所属的项目中用 `--scope` 写入。如果目标已含有另一个命名空间的条目，追加会被拒绝；自 0.7.5 起，如果其名称是非默认的每日文件名，且解码为另一个命名空间，追加也会被拒绝；`--allow-namespace-mix` 可以覆盖。无法解码的名称（例如 slug 被截断的名称）仍按原来的方式路由。

自 0.7.15 起，如果条目会留下未闭合的代码围栏，写入也会被拒绝，因为它会把之后的条目并入同一个代码块；如果 `.memtomem` 或层目录是符号链接或目录联接，项目层的写入会被拒绝。自 0.7.17 起，如果文件已经超过索引器读取的大小，或追加后会超过，追加会被拒绝（`source_too_large`）：条目会留在磁盘上却无法搜索，因此请拆分文件并为各部分建立索引。同样的限制适用于 `mem_add`、`mem_batch_add`、`mm agent share`、`mm review approve` 和 Web UI；如果编辑或删除（`mem_edit`、`mem_delete`、`dedup_remove`）会把之后的条目并入围栏，或会改写已超过或将超过限制的文件，也会以同样方式拒绝。

自 0.7.18 起，如果文件有多个硬链接名称，写入会被拒绝（`source_hard_linked`）。请只保留一个名称，删除其他名称，然后用保留的名称重试。读取、索引和搜索不受影响。

如果条目正文以自己的 `## ` 标题开头，0.8.0 及更高版本会把 `> created:` 和 `> tags:` 行写在该标题下方。已写入的条目不会更改；[`mm mem migrate-headers`](#mm-mem-init--rescan--rescan-files) 可以移动它们的头部。

### `mm index <path>`

一次性命令，用磁盘上已有的文件**初始化**索引。可以放心重新运行：分块带有内容哈希，没有变化的文件会跳过。

```bash
mm index .                           # index current directory
mm index ~/docs/architecture         # index a specific directory
mm index README.md                   # index a single file
```

`indexing.memory_dirs` 中列出的路径由文件监视器监视；长期运行的 `memtomem-server`（和 Web UI）会启动它，除非启动时嵌入出现故障。监视器会重新索引它启动之后的更改。启动时已存在的文件默认不会索引：请用 `mm index <dir>`（或 `mem_index(path="<dir>")`）索引一次，或设置 `MEMTOMEM_INDEXING__STARTUP_BACKFILL=true`，在启动时扫描当时存在的根目录。每次启动还会检查一次已索引的文件，并隐藏后来被符号链接替换的文件的分块。自 0.7.16 起，启动之后出现，或被删除后重新创建的根目录，会自动发现并扫描，无需手动索引。

如果暂时无法索引某项更改（例如另一个进程持有该文件的锁，或嵌入服务返回临时错误），监视器会重试。自 0.8.0 起，服务器停止时仍在等待的更改会被记录下来，并在下次启动时重试。

使用 watchdog 7.0（全新安装时解析到的版本）时，在 Linux 原生后端和轮询后端（macOS 的默认方式）上，即使只修改文件权限或所有者，索引器也会收到变更通知。因此，对已索引的笔记执行 `chmod 000` 后，笔记会被隔离，不再出现在搜索结果中。如果监视器无法启动（例如原生 FSEvents 流打开失败），服务器仍能响应工具调用，但收不到实时文件事件：对已索引文件的启动检查仍会运行，`mem_status` 会显示 `watcher_unavailable` 警告，并附上错误和解决方法：把 `indexing.watcher_backend` 设为 `"polling"`（或关闭其他 `memtomem-server` 会话），然后重启服务器。`mm status` 不运行监视器，因此不会显示该警告。

### `mm ingest`

把其他 AI 工具的记忆汇总到 memtomem。必须指定 `--source` 路径；重新运行时，会根据内容哈希进行增量处理。

```bash
mm ingest claude-memory --source ~/.claude/projects/    # import Claude Code memories
mm ingest gemini-memory --source ~/.gemini/GEMINI.md    # import Antigravity CLI GEMINI.md
mm ingest codex-memory --source ~/.codex/memories/      # import Codex CLI memories
```

### `mm mem init / rescan / rescan-files`

管理项目记忆的信任设置，明确授权使用项目记忆。你也可以审查已保存的内容，审查过程不会写入新记忆。

```bash
mm mem init --scope project_local
mm mem init --scope project_local --dry-run --json   # report what init would do; writes nothing
mm mem init --scope project_shared --confirm-project-shared
mm mem init --scope project_shared --entry-files --confirm-project-shared   # one file per shared memory
mm mem rescan --scope user [--source PATH] [--json] [--quiet]
mm mem rescan-files --json
mm mem migrate-headers [--apply]     # preview by default
```

`init` 需要能识别项目根目录的标记。所选记忆层的注册是原子操作。对于 `project_local`，如果项目的 `.gitignore` 中还没有 memtomem 配置块，系统会先补上，再创建记忆层目录。自 0.7.17 起，系统还会运行 `git check-ignore`，确认该目录已被 Git 忽略。若没有匹配的忽略规则、该层中已有文件被 Git 跟踪，或无法完成检查（找不到 `git` 或 20 秒内未收到响应），注册就会中止。已创建的 `.gitignore` 内容块和层目录会保留，先前的注册也保持不变。先前已注册、但其层未被 Git 忽略的项目，下次运行时会被拒绝。`--dry-run`（0.7.16）报告项目根目录、层目录、配置文件、该层是否已注册、`.gitignore` 内容块的状态和首个拒绝原因，不写入任何内容；对于 `project_local`，它不会询问 Git，因此可能在实际运行会停止的情况下报告已就绪。`--json` 需要 `--dry-run`。

`--entry-files`（0.8.1）会把仓库设置为每条共享记忆一个文件，这样在不同分支上新添加的记忆可以无冲突地合并。请提交它对 `.memtomem/shared-memory.json`、`.gitignore` 和 `.gitattributes` 所做的更改。共享该仓库的每个人都应使用 0.8.1 或更高版本。见 [Share project memory through git](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/team-shared-memory.md)。

`migrate-headers`（0.8.1）列出 `> created:` 和 `> tags:` 行位于 `## ` 标题上方的旧条目。`--apply` 会把这些行移到标题下方，并重新索引文件。

`rescan` 是只读的，发现隐私问题时以 1 退出；范围始终需要显式指定。`rescan-files` 审计历史上导入、获取的文件和会话文件。

## Context Gateway

`mm context` 把规范的智能体、技能、命令和 MCP 服务器定义保存在 Store 中，并同步到各 AI 运行时。层用 `--scope user`、`--scope project_shared` 或 `--scope project_local` 指定。层规则和工作流见 [Context Gateway 指南](/zh-cn/ltm/context-gateway/)，全部选项见[完整选项索引](#complete-option-index-by-command)。

```bash
mm context detect --include agents,skills,commands   # runtime files memtomem can see
mm context init --include agents,skills,commands --scope project_shared --confirm-project-shared   # seed the Store from runtime files
mm context sync --include agents,skills,commands --scope project_shared   # push Store copies out to runtimes
mm context diff --include agents,skills,commands --scope project_shared   # compare Store and runtime copies
mm context pull skills reviewer --from claude --diff   # preview one runtime artifact entering the Store

mm context copy skills my-skill --to-project ~/work/other-app   # transfer across projects or tiers (preview)
mm context move commands deploy --to project_shared --confirm-project-shared --apply

mm context projects add ~/work/app-a                # register a project (also list / pause / resume / remove)
mm context sync --include agents,skills,commands --all-projects   # the same in every eligible project
mm context status --all-projects                    # read-only: which projects drifted

mm context export skills deploy-check --out deploy-check.json   # pack a bundle for another machine
mm context import deploy-check.json --to user                    # land a bundle (preview)
```

不带 `--include` 时，`mm context sync` 会根据 `.memtomem/context.md` 重新生成 `CLAUDE.md`、`AGENTS.md` 等现有的指令文件，并替换其内容。自 0.8.1 起，带 `--include` 运行时不会改动这些文件。

`pull`、`move`、`copy` 和 `import` 默认只预览；传入 `--apply` 才会写入。把 `pull`、`move` 或 `copy` 应用到 **Project (shared)** 时会要求确认；在非交互运行中，请传入 `--confirm-project-shared`，因为仅传入 `--yes` 会被拒绝。`mm context sync` 在把设置文件写到项目之外前，以及在 `--all-projects` 推送之前，也会询问；`--yes` 会跳过这些提示。

<a id="wiki--a-canonical-artifact-library"></a>
## Wiki — 规范构件库

在主机全局的 wiki（`~/.memtomem-wiki/`）中收集技能、智能体和命令的规范版本，并按需安装到项目中。wiki 是普通的 git 仓库，因此更改会记录为独立的提交，并通过 remote/push/pull 备份和跨机器同步，不需要单独的同步工具。

```bash
mm wiki init                          # create ~/.memtomem-wiki/ (skills/ agents/ commands/)
mm wiki init --from git@host:me/wiki  # clone an existing wiki from a git URL
mm wiki list                          # list the skills / agents / commands you hold
mm wiki list --type skills

mm wiki remote git@host:me/wiki       # configure the backup remote (origin)
mm wiki push                          # back up to the remote
mm wiki pull                          # restore on another machine
```

每种构件（`skill` / `agent` / `command`）都有一个子命令组，用于生成按运行时的覆盖内容，以及对其进行 diff、lint 和提交。dev 模式浏览器界面中的 Commit 按钮作用相同，因此不需要直接使用 git。

```bash
mm wiki skill override my-skill --vendor claude --editor   # seed an override from canonical content
mm wiki skill diff my-skill --vendor claude                # diff against the canonical render
mm wiki skill lint my-skill                                # validate it is installable (usable as a CI gate)
mm wiki skill commit my-skill --vendor claude              # record as an isolated commit
```

用 `mm context install <type> <name>` 安装收集到的构件。

<a id="sessions--multi-agent"></a>
## 会话与多智能体

### `mm pinned`

管理持久的 Pinned Context 内容块；组合时，它们位于检索到的记忆之前。完整的命令组为 `list`、`get`、`set`、`delete` 和 `compose`。

```bash
mm pinned list
mm pinned get <key>
mm pinned set <key> --content "Keep reviews evidence-first"
mm pinned delete <key>
mm pinned compose
```

确切的范围、遮盖、幂等和组合规则见 [Pinned Context](/zh-cn/ltm/pinned-context/)。

### `mm review`

生成并裁定先审核后保存的记忆候选。批准之前，任何内容都不会持久保存。

```bash
mm review scan <session-id>
mm review list --status pending
mm review show <candidate-id>
mm review approve <candidate-id> --reviewer alice
mm review reject <candidate-id> --reviewer alice --reason "not durable"
mm review recover --stale-after-minutes 15 --actor alice
```

### `mm session`

管理智能体会话：start、end、list、events 和 wrap。会话把活动事件归为一组，并与智能体运行时关联。

```bash
mm session start --agent-id claude-code --title "refactor auth"
mm session list --json                           # scriptable list output
mm session events <session-id> --json            # event timeline as JSON
mm session wrap -- <command...>                  # auto start/end around a command
mm session end --auto --json                     # summarize from events, print a JSON ack
```

`mm session end --json` 成功时打印 `{"ok": true, "session_id": ..., "summary": ..., "event_count": N}`；没有活动会话或存储失败时，打印 `{"ok": false, "reason": ...}` 并以退出代码 1 结束。没有会话时，`mm session events --json` 打印 `{"error": "no_session"}`，也以 1 退出。

当前会话 ID 保存在 `~/.memtomem/.current_session` 中，因此 `mm activity log` 和其他命令会自动使用它。

### `mm activity log`

向当前会话记录活动事件（工具调用、决定、错误、子智能体生命周期）。默认不输出任何内容，避免钩子调用方失败；`--json` 会输出供脚本使用的确认结构。

```bash
mm activity log --type tool_call --content "ran tests"
mm activity log --type decision --content "picked strategy X" --meta '{"k":"v"}' --json
```

使用 `--json` 时，写入成功会在 stdout 返回 `{"ok": true, ...}`，失败则返回 `{"ok": false, "reason": ...}`。没有活动会话（`no_active_session`）时不做任何事，并以 0 退出；`--meta` 格式错误（`invalid_meta`）或写入失败（`write_failed`）时以 1 退出。没有 `--json` 时，缺少会话或写入失败不会在 stdout 打印任何内容，并以 0 退出。

### `mm agent register / list / share`

对应 MCP `mem_agent_*` 工具的 CLI 命令：注册智能体、查看注册表，以及在范围之间复制分块。

```bash
mm agent register planner --description "Planning subagent" --color "#6c5ce7"
mm agent list                        # registered agents + the shared namespace
mm agent list --json
mm agent share <chunk-id>                          # copy into the shared namespace
mm agent share <chunk-id> --target agent-runtime:reviewer
```

`mm agent register` 创建 `agent-runtime:{agent_id}` 命名空间；用相同的 ID 重新注册只会更新元数据。`agent_id` 必须符合 `[A-Za-z0-9._-]`，不符合允许模式的 ID 会被拒绝。

`--color` 接受 `#` 后跟 3、4、6 或 8 个十六进制数字，空字符串会清除颜色；5 位或 7 位的值会报错并被拒绝，不会创建或更改命名空间元数据。`--description` 由写入防护扫描，且不能用 `--force-unsafe` 绕过。如果描述在凭据名称之后紧跟 `:` 或 `=`，例如 `api_key: see the vault`，即使其中没有凭据，也不会保存，命令以非零退出。MCP 工具 `mem_agent_register` 和 `mem_ns_update` 以及 Web UI 的命名空间编辑器应用同样的检查；Web UI 对被拒绝的描述返回 403 `redaction_blocked`。

`mm agent share` 是**复制**，而不是引用链接。新分块会得到新的 UUID，来源的更新不会传过来；出处只通过副本上的 `shared-from=<source-uuid>` 标签记录。

<a id="diagnostics"></a>
## 诊断

### `mm status`

MCP `mem_status` 工具在终端中的对应命令。可以用作安装后的基本检查：确认程序能运行、配置能解析、数据库可以访问，并且嵌入配置一致，而无需启动 MCP 客户端。它介于 `mm config show`（仅配置）和 `mm watchdog status`（定期快照）之间。

```bash
mm status                            # indexing stats + config summary (mem_status's report, from config)
mm status --json                     # machine-readable, for scripts / `jq` pipelines
```

在 v0.1.25 中加入；`--json` / `--format json` 在 v0.3.4 中加入。连接 MCP 客户端之前，可以用它以一行命令检查数据库是否能打开，以及其中有多少条目。

当 `search.tokenizer` 为 `kiwipiepy`，但找不到 `kiwipiepy` 软件包，或进程已回退到 `unicode61` 时，`mm status` 和 `mem_status` 都会列出 `tokenizer_fallback` 警告。回退期间索引的行采用了不同的分词方式，因此韩文关键词搜索可能会漏掉它们。请在运行 memtomem 的所有位置安装 `korean` 附加组件，重启其服务器，然后重建关键词索引。自 0.7.17 起，如果运行中的服务器后端所用的分词器仍与 `search.tokenizer` 不同（更改尚未在该服务器中生效），`mem_status` 会改为报告 `tokenizer_switch_pending` 并指明两个值，当前后端的任何 Kiwi 回退也包含在其中；请再次把该设置应用到该服务器。`mm status` 根据配置构建其后端，因此不会显示该警告。配置了远程嵌入、重排序或 LLM 端点时，两者还会报告当前的远程端点，并去除其中的凭据（0.7.6）。 自 0.8.0 起，`User sources` 下的第一行始终是写入新记忆的目录。

### `mm sync-doctor`

对当前的私有记忆同步仓库运行六项只读检查。失败时以非零退出，警告则不会。

```bash
mm sync-doctor
```

### `mm warmup`

预先加载本地嵌入/重排序模型，让**首次**查询不必承担一次性的模型加载时间。这是可选的；不使用时，模型会在首次使用时按需加载。

```bash
mm warmup                            # load models now (one-shot)
```

要在 MCP 服务器启动时自动预热，请设置 `MEMTOMEM_WARMUP__ENABLED=true`。远程提供商（Ollama / OpenAI / Cohere）会跳过，因为没有需要在本地预先加载的内容。

### `mm memory doctor`

检查记忆存储的一致性，报告磁盘上的笔记文件夹、索引文件和可搜索数据库三者之间的差异（例如服务器关闭时添加而从未索引的文件，或失效的索引链接）。默认只报告问题，不修改数据。

```bash
mm memory doctor                     # inspect every memory_dir (read-only)
mm memory doctor ~/notes             # scope to one configured memory_dir
mm memory doctor --fix               # preview removal of broken index links (dry-run)
mm memory doctor --fix --apply       # actually remove broken links
```

`--fix` 只删除指向磁盘上已不存在的文件的索引行。默认只预览更改，同时传入 `--apply` 才会执行删除。发现错误时退出码为 1，适合在 CI 中使用。被隔离的缺失来源报告为 `held_source`，属于警告，如果只有此类警告，退出码为 0。由 `indexing.retain_missing_dirs` 保持可搜索的缺失来源，报告为 info 级别的 `archived_source`。

`dangling_wikilink` 仅供参考。链接可能指向尚未创建的笔记，也可能仍在使用旧名称。这类链接不会导致检查失败，`--fix` 也不会删除它们。

自 0.7.15 起，它还会检查 frontmatter。`frontmatter_invalid`（警告，以 0 退出）标记开头的 frontmatter 块不是有效 YAML，或其根不是映射的 Markdown 文件：memtomem 逐行读取 frontmatter，因此仍会索引该文件，但 YAML 读取器读取同一文件时得不到任何键。`frontmatter_truncated`（仅供参考）标记后面直接跟有 `#` 注释的顶层 `name` 或 `description`，YAML 读取器看到的内容可能比预期少；请给该值加上引号。

### `mm memory verify`

检查记忆所引用的代码是否仍然存在（0.8.1）。它从最新的记忆中读取 `src/a.py:10-20` 这样的引用，并与仓库中的当前代码核对。它不会更改任何记忆或仓库文件。

```bash
mm memory verify                     # newest 50 memories; lists what needs attention
mm memory verify --all --limit 200   # more memories, and the ones with nothing wrong
mm memory verify --exit-code         # exit 1 when a memory is stale
```

`gone`、`moved` 和 `symbol gone` 算作过时，`changed` 不算。[Check cited code](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/reference/organization-maintenance.md#check-cited-code--mm-memory-verify) 说明了每种状态。

### `mm quality`

管理确定性的检索评估用例，重放用例、比较报告，并执行质量门禁。搜索运行和标签也可以在 dev 模式 Web UI 的 Search Runs 和 Quality Lab 页面中使用。

```bash
mm quality cases
mm quality replay --out baseline.json
mm quality compare baseline.json candidate.json
mm quality gate baseline.json candidate.json --policy policy.json
```

`mm quality gate` 需要 `--policy`，即一个已提交的门禁策略 JSON 文件。候选通过时以 0 退出，违反策略时以 1 退出（仍会先打印判定），输入无效时以 2 退出。

### `mm watchdog`

定期健康检查的命令组。可以读取后台调度器留下的快照，也可以按需运行一次全部检查。

```bash
mm watchdog status                           # latest results summary
mm watchdog status --json                    # JSON output
mm watchdog run                              # run all checks now
mm watchdog history db_size --hours 48       # 48h trend for a specific check
```

调度器只有在开启 `health_watchdog.enabled` 时才会在后台运行（由 MCP 服务器驱动）。即使调度器关闭，也可以随时用 `mm watchdog run` 进行一次性的离线检查。

### `mm schedule add / list / run-now / delete`

注册、查看或运行 cron 定时任务，包括压缩整理数据、降低记忆的重要性评分、清理失效链接和扫描重复项等。

```bash
mm schedule add --cron "0 3 * * *" --job dedup_scan
mm schedule add --cron "0 */6 * * *" --job importance_decay --params '{"max_age_days": 90}'
mm schedule list
mm schedule list --json
mm schedule run-now <sched-id>       # fire immediately, out of band
mm schedule delete <sched-id>
```

`--cron` 是 UTC 的 cron 表达式：标准的 5 个字段，在已安装的 croniter 支持时，还可以有第 6 个字段（秒）和第 7 个字段（年）。自 0.7.14 起，`mm schedule add` 和 `mem_schedule_register` 会拒绝不匹配任何日期的 5 字段表达式（`invalid cron expression: '0 0 30 2 *' matches no date croniter can find: …`）；带有随机字段（`R`、`H`）或 6、7 个字段的表达式不进行这项查找，先前保存的行保持不变。判定取决于已安装的 croniter。`--params` 是任务专用参数的 JSON 字典；自 0.7.9 起，注册时会拒绝所选任务的未知参数键（任务不接受参数时，则拒绝任何键）。调度依附于健康监视循环，因此只有 `scheduler.enabled` 和 `health_watchdog.enabled` 都开启时，已注册的任务才会触发。

`mm schedule list --json` 返回每个计划的完整记录。除 `last_run_status`、`last_run_error` 和 `last_run_result` 外，还包括 `state`（对于在多次运行之间继续的任务，即 `dedup_scan`，表示下次运行的起点；其他任务为 `null`）、`params_error`（无法读取已存 `params` 的原因，或 `null`）和 `cron_error`（表达式可以调度时为 `null`；否则为调度器无法调度该行的原因，`mm schedule list` 会标为 `automatic runs blocked`；检查得不出结论时为 `unchecked: …`）。即使某行的 cron 表达式阻止自动运行，`mm schedule run-now` 仍会运行它。无法读取已存参数的计划绝不会以任务的默认值运行：无论来自调度器还是 `run-now`，每次运行都会在任务开始之前记录为 `error`，并附上 `invalid params: <reason>`。自 0.7.11 起，`dedup_scan` 计划会逐步遍历存储：每次运行扫描上次完成的运行所扫描候选池之后的候选池，到达存储末尾后从头开始。

<a id="maintenance--lifecycle"></a>
## 维护与生命周期

### `mm gc orphan-sources`

在索引中查找源文件已不存在的记录。默认只预览；传入 `--apply` 会永久删除孤立的来源记录及其分块。孤立来源按其所属的已配置记忆目录分组，不属于任何根目录的来源单独分组；`--apply` 只有在你确认后才删除各组，`--yes` 会跳过这些提示。`--under DIR`（可重复）将范围限定为指定目录，因此 `--apply --yes` 只会删除这些目录下的孤立记录及其分块。来源按其索引时的路径匹配，因此后来变为符号链接的文件按链接所在位置匹配；`DIR` 本身会被解析。

文件监视、定时压缩整理和健康维护任务发现来源缺失时，只会将其**隔离**，不会自动删除。被隔离的来源会从搜索中隐藏，同时保留其分块以便恢复。要删除这些分块，请先用 `mm gc orphan-sources` 审核，再以 `--apply` 运行。通过 MCP 时，`cleanup_orphans` 只有在同时传入 `dry_run=false` 和 `confirm_purge=true` 时才会清除，并可以用 `under` 缩小扫描范围。同时位于索引根目录和 `indexing.retain_missing_dirs` 之下的缺失来源是例外：系统会解除因来源缺失而采取的隔离措施，因此仍可搜索（在 `mm status` 中为 `Archived:`），也不会提供清除选项。因其他原因（例如 `redaction_blocked` 或 `scan_unavailable`）被隔离的来源仍保持隔离。仍有一种情况会自动删除：如果路径现在是目录或其他非常规文件，其分块会在该路径的下一次事件时删除。

```bash
mm gc orphan-sources
mm gc orphan-sources --apply
mm gc orphan-sources --apply --under ~/notes
```

`mm gc orphan-projects` 处理另一种情况：所记录的 `project_root` 已不存在的分块。它默认只预览；用 `--apply` 可以逐个根目录确认，用 `--apply --yes` 则显式进行非交互删除。确认之前，请检查可移动或暂时未挂载的根目录。

### `mm embedding-reset`

检查或解决数据库中保存的嵌入模型/维度与当前配置之间的不匹配（通常在更换提供商或重新安装之后）。`--mode` 选择要执行的操作。

```bash
mm embedding-reset                            # --mode status (default): compare DB vs. config
mm embedding-reset --mode apply-current       # reset DB to current config (destructive — deletes all vectors)
mm embedding-reset --mode revert-to-stored    # show recovery guidance without changing settings
```

`apply-current` 会删除向量表（`chunks_vec`）；如果配置的嵌入维度大于零，则以该维度重新创建空表。分块表会保留，但所有向量都会删除：新设置使用嵌入时，之后请对每个曾经索引的文件或目录运行 `mm index --force <source-path>`。重置为仅关键词的 Minimal 预设后，没有需要恢复的向量，因此不需要强制重新索引。`revert-to-stored` 只打印指引：它不更改任何设置，也不影响运行中的服务器，但仍可能创建或初始化数据库。没有不匹配时，它会报告没有需要还原的内容。存在不匹配且已存的嵌入标识完整时，它会打印数据库所保存的嵌入值和两种恢复方式：一是在 `~/.memtomem/config.json` 的 `embedding` 部分设置这些值，检查是否有 `MEMTOMEM_*` 环境变量覆盖并核实嵌入策略设置，然后重启受影响的服务器，并用 `mm embedding-reset` 确认；二是请求某个运行中的 MCP 服务器还原为已存的值，成功时只切换该服务器，不写入 `config.json`。在默认的 `core` 和 `standard` [工具模式](/zh-cn/ltm/mcp-tools/#tool-modes)下，该调用为 `mem_do(action="embedding_reset", params={"mode": "revert_to_stored"})`；`full` 模式还直接列出 `mem_embedding_reset(mode="revert_to_stored")`。

### `mm purge --matching-excluded`

移除来源路径匹配内置凭据拒绝列表或你的 `indexing.exclude_patterns` 的已索引分块。默认只做试运行，传入 `--apply` 才会实际删除。如果已存路径现在解析到其他位置（文件在索引之后变为符号链接），则既不判断也不删除：它会被跳过并列在 stderr 中，使用 `--json` 时则在 `moved` 和 `moved_sample` 中报告。

```bash
mm purge --matching-excluded          # dry-run — shows what would be removed
mm purge --matching-excluded --apply  # perform the deletion
```

### `mm reset`

删除数据库中的全部数据（分块、会话、活动日志等），并重新初始化结构。嵌入配置会保留，重新索引即可填充数据，无需重新配置。确认提示会显示行数；传入 `-y` 可以跳过。

```bash
mm reset                             # confirm, then delete
mm reset -y                          # skip prompt
```

`mm embedding-reset --mode apply-current` 会保留分块，只重置向量索引和已存的嵌入元数据；`mm reset` 则删除整个索引。它不改动配置文件；要彻底清除，请与 `mm init --fresh` 或 `mm uninstall` 搭配使用。有[共享守护进程](#shared-daemon)运行时，它会拒绝执行，并指明用于停止的命令（`mm daemon stop NAME`）。

### `mm upgrade`

停止运行中的 memtomem-server，然后通过 `uv tool` 重新安装。单独运行 `uv tool install --reinstall memtomem` 只会替换磁盘上的文件，已由 MCP 客户端加载的服务器会继续运行旧版本，因此该命令在其前后加入了进程清理步骤。自 0.7.17 起，只有在操作系统仍报告该进程的 pid 文件所记录的启动标记时，它才会发送信号；由较早的 memtomem 启动的服务器、守护进程或 `mm web` 没有记录标记，因此执行计划会拒绝并指明它（`it would not be signalled`）。请在替换 CLI 之前停止这类进程，或在之后用操作系统工具停止。只有当其启动方式现在运行 0.7.17 或更高版本时，重启才可能有帮助（仍固定为较早发布版的 MCP 条目会再次启动旧服务器，因此请先更改其固定版本）；即便如此，在 memtomem 无法读取启动标记的平台上也不会记录，请用操作系统工具停止这类进程。在 Windows 上，`mm upgrade` 不会停止任何进程：只要有服务器或 `mm web` 在运行，即使它能够核实，也会拒绝执行，因此请先自行停止它们。运行中的[共享守护进程](#shared-daemon)以同样方式停止，这会结束连接到它的所有会话；下一个会话会以新版本启动守护进程。

```bash
mm upgrade                           # reinstall to the latest version (extras auto-detected)
mm upgrade --version 0.8.1          # pin a specific version
mm upgrade --extras all              # name the extras to install (default: auto-detect)
mm upgrade --dry-run                 # print the plan, change nothing
```

默认会根据当前的 uv-tool 安装自动检测附加组件，因此 `memtomem[all]` 用户会保留 `[all]`。如果 uv 的安装记录缺失或无法读取，则检测不到任何附加组件；请检查 `--dry-run` 的 `Extras:` 行，显示未找到时请传入 `--extras`。

从较早的发布版升级后的检查：

- **从 0.6.9 之前的版本升级**：请对记忆目录运行一次 `mm index`。它会用脱敏防护检查每个文件，因此以前由记忆工具未经该检查而保存的内容，会报告为已阻止并隔离，直到文件清理并重新索引为止。文本和上下文没有变化的分块会保留其向量，因此不需要 `--force`。
- **PKCS#8 形式的私钥**（`BEGIN PRIVATE KEY`、`BEGIN ENCRYPTED PRIVATE KEY`）在 0.6.12 之前能通过写入防护，而升级不会重新扫描已保存的内容。请运行 `mm mem rescan --scope <tier> --json`，列出带有密钥的已存分块，从所报告的每个文件中删除密钥，再运行 `mm index <dir>`。然后重新运行 rescan，它应不再报告任何内容。仍被报告的来源没有重新索引：可能是已删除的文件、被排除的路径、超过 10 MB 的文件，或 `mm index` 运行时报错的文件。[安全公告](https://github.com/memtomem/memtomem/security/advisories/GHSA-pfm2-fmvr-p8c8)列出了移除这些分块的方法。请轮换任何已进入托管服务或 git 历史的密钥。
- **从 0.7.0 之前的版本升级**：记忆文件以及 Context Gateway 智能体和命令文件中的 frontmatter 按 YAML 读取。重新索引后，没有加引号的 ` #` 后缀会视为注释，删除并给出警告；键的冒号之后需要空格；要使用字面的井号，请加引号。升级后请重新备份：导出现在写入 v4 包，只有 0.7.0 或更高版本才能完整恢复，因为较早的导入会忽略 v4 新增的范围、项目和有效期字段。
- **从 0.7.1 之前的版本升级**：`namespace="!system"` 现在选择系统命名空间之外的所有命名空间，因此字面名称为 `!system` 的命名空间（在 0.7.0 中可能通过 `mm index --namespace`、命名空间规则或直接的 `mem_add` 产生）无法再用该名称选择。在 `mem_search`、`mem_recall`、`mm search` 和 `mm recall` 中，包含它的逗号列表（例如 `"!system,work"`）会被拒绝，请从已保存的过滤条件中去掉它。请用 `mem_do(action="ns_list")` 查找这样的命名空间，用 `mem_do(action="ns_rename", params={"old": "!system", "new": "<name>"})` 移动它，然后更改产生它的规则或参数。在 0.7.1 中，之后的重新索引可能会再次写入它；自 0.7.2 起，该名称会被拒绝或跳过（见下一项）。
- **从 0.7.2 之前的版本升级**：写入时会拒绝搜索无法按名称找到的命名空间：包含 `,` 或 `*`、为 `!system`、只含空白，或智能体 ID 会被智能体工具拒绝的 `agent-runtime:` 名称（`agent-runtime:foo:bar`）。空字符串仍表示没有指定命名空间。`mem_add`、`mem_batch_add`、`mem_fetch`、`mem_index`、`mem_import`、Notion 和 Obsidian 导入工具、`mm index --namespace` 以及 Web 的添加和索引路由，会在写入之前拒绝这样的名称。该检查比 `mm add --namespace` 以及会话和 `mem_ns_*` 工具所用的检查更宽松，因此由规则生成的 `claude:-Users-me-project` 等名称仍可使用。索引器会跳过来自命名空间规则、文件夹名（`enable_auto_ns`）或 `default_namespace` 的这类名称，依次转到下一条规则、`enable_auto_ns`、`default_namespace`；`default_namespace` 未通过检查时，分块以无标签方式保存（`default`）。`mm config set`、`mem_config`、`mm init --namespace` 和 `mem_policy_add` 会拒绝这样的名称。`config.json` 或 `config.d` 片段中已有的值仍会载入，但 `namespace.rules` 作为整个列表写入，因此在通过这些方式编辑规则之前，请先修正这类条目。已保存的、以这类名称为目标的生命周期策略，运行时不会移动任何内容，并会报告错误。已保存在这类名称下的行，在普通或 `--force` 重新索引后仍保留该名称：请用 `mem_do(action="ns_rename", ...)` 移动（它会拒绝空的来源名称），或修正规则并运行 `mm index --reassign-namespaces`。
- **从 0.7.3 之前的版本升级**：对于运行 [`harvest` 工作流](/zh-cn/ltm/project-workflows/#review-coverage)的客户端，手写的 MCP 注册或由较早的 `mm init --mcp` 写入的注册，需要在其 `env` 中设置 `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`（OpenCode 为 `environment`）。没有它时，工作流在需要该工具时会在写入之前停止：在 `incremental` 和 `backfill` 模式下，是在读取任何提交消息之前；在 `full` 模式下，是在完整读取至少一条提交消息之后。`topic` 模式以及 `full` 工具模式的服务器（本来就公开该工具）不受影响。重新运行 `mm init --mcp kimi` 会以该变量重写 Kimi Code 条目；`mm init --mcp claude`（或 `json`）会保留已有的 Claude 注册不变，因此请自行添加（见[手动注册](/zh-cn/guides/connect-ai-client/#before-you-connect)）。同时保留手动注册的 Claude 插件用户：随 0.7.3 发布的插件启动的是该发布版，因此请运行 `mm doctor --claude-mcp`，让手动添加的条目的启动方式与插件一致，或移除该条目，然后重新加载并检查 `/mcp`。
- **从 0.7.4 之前的版本升级**：0.7.4 或更高版本首次打开 [`MemtomemBaseStore`](/zh-cn/use-cases/langgraph/#do-not-confuse-the-two-adapters) 的存储时，会把其记录文件移到 `<root>/records.v2/`。升级之前，请停止在该存储上运行较早 memtomem 的所有进程。这一移动不会自动撤销，较早的 memtomem 也不读取 `records.v2/`；要退回旧版本，请恢复升级之前所做的存储根目录副本。
- **从 0.7.5 之前的版本升级**：如果所编辑的已索引文本不是分块的来源文本（例如 wikilink 已解析或章节已合并的文本），`mem_edit` 和 `PATCH /api/chunks/{id}` 会拒绝编辑。它们不会写入，而是返回 `edit_base_mismatch`，并附上分块的来源文本和 `base_hash`；请把编辑后的来源文本连同该 `base_hash` 一起发回。带有 `base_hash` 的编辑会原样替换来源文本，因此请保留其中想留下的每一行，包括标题和头部。`GET /api/chunks/{id}/source` 可以在编辑之前返回同样的来源文本和 `base_hash`，Web UI 的编辑器就使用它。没有 `base_hash` 时，对 `mem_add` 所写条目仅编辑正文，仍会像以前一样保留其标题和 `> created:` / `> tags:` 头部。对于没有标签、已索引文本中显示 `> created:` 行的条目，如果编辑会更改或移动该行，或新正文以 `>` 开头，也会以同样方式拒绝。
- **从 0.7.5 之前的版本升级**：存储创建行时，分块的 `created_at` 取自其条目的 `> created:` 行，因此编辑条目或重建索引都会保留条目写入的日期。按日期范围召回（`mm recall --since` / `--until`，`mem_recall` 的 `since` / `until`）、从新到旧的排序、去重时对最早副本的选择，以及基于 `created_at` 的时效策略，都遵循该日期。时间衰减读取 `updated_at`，没有变化。没有 `base_hash` 的编辑，如果新内容以自己的 `## ` 标题开头，会替换整个条目并去掉头部，因此该条目的日期为编辑日期。日期只从位于章节开头的引用块中的 `> created:` 行读取，无法解析为 ISO 8601 时间的值会忽略。已保存的行保留其 `created_at`；没有该行的文本，与以前一样以索引运行的时间为日期。
- **从 0.7.5 之前的版本升级**：名称形如非默认每日文件（`{date}--{slug}-{digest}.md`）且能够解码的文件，属于其名称所编码的命名空间，无论由谁写入，也无论是否为空；无法解码的名称仍按以前的方式路由。如果写入这类没有已存行的文件时，没有显式的命名空间、智能体会话绑定，也没有用 `mem_ns_set` 设置当前命名空间，则写入该命名空间。以另一个命名空间写入该文件（`mem_add(file=...)`、`mm add --file`、Web UI 的添加）会像其他命名空间混用一样被拒绝；`allow_namespace_mix=true` / `--allow-namespace-mix` 可以覆盖。数据库丢失后或在另一台机器上，对这类没有已存行的文件重新索引时，会先于会话绑定把它放回该命名空间；已存行、显式的 `namespace` 和 `--reassign-namespaces` 仍然优先。写入之后进行的命名空间移动（`mem_ns_rename`、`mem_ns_assign`、归档和提升策略）只存在于数据库中，因此重建会让这些文件回到其名称中的命名空间：请保留数据库，或在重建之后重新执行这些移动。
- **从 0.7.9 之前的版本升级**：九个 Context Gateway 写入工具（`mem_context_init`、`generate`、`sync`、`pull`、`memory_migrate`、`artifact_migrate`、`artifact_transfer`、`version`、`promote`）已从 MCP 中移除，请用 `mm context` 运行（`init`、`generate`、`sync`、`pull`、`memory-migrate`、`migrate`、`copy` / `move`、`version`）。对于以显式路径索引、且不在受管理的记忆根目录、已注册的项目层和 `~/.memtomem/uploads` 之内的分块，按 ID 的 `edit` 和 `delete` 会以 `source_unmanaged` 拒绝；如果 `.memtomem`、层目录、`pinned` 或其下的目录是符号链接或目录联接，项目范围的 `mm pinned` / `mem_pinned_*` 写入和删除会被拒绝；`mm web` 会拒绝浏览器跨源的 `/api/*` 请求（读取和写入都返回 `403`；需要时请传入 `--trusted-origin <hostname>`）。已有环境在重新解析依赖之前，还会保留 `opentelemetry-api` 1.45.1（请运行 `mm upgrade` / `uv tool upgrade memtomem`；对于缓存的 `uvx` 启动，运行 `uv cache clean opentelemetry-api && uv cache prune`；在虚拟环境中运行 `pip install -U opentelemetry-api`，并确认版本为 `1.45.2` 或更高）；在运行 `pip install -U filelock` 之前会保留较旧的 `filelock`；在 macOS/Linux 上，已有的 `~/.memtomem/cache/fastembed` 目录在运行 `chmod 700 ~/.memtomem/cache/fastembed` 之前会保留原来的权限。
- **从 0.7.10 之前的版本升级**：`mem_export` 只接受文件名，并写入 `~/.memtomem/exports/`（见[常用操作](/zh-cn/ltm/mcp-tools/#common-actions)）；传入路径的客户端、提示词或工作流会得到 `Export refused: output_file must be a file name, not a path`。`mem_config` 不再更改 `session_trace.*`，请使用 `mm config set` 或 Web UI。`mm context`、`mm mem init` 和 Web UI 的同步会拒绝属于符号链接或目录联接的项目条目（见 [Context Gateway](/zh-cn/ltm/context-gateway/)）。写入防护新增六条规则，并且还会读取标题、标签和经 JSON 转义的文本，因此以前能通过的写入、索引或同步可能会被拒绝；较早保存的内容不会重新扫描：请用 `mm mem rescan --scope <tier>` 审计已存的记忆分块，用 `mm context rescan --scope <tier>` 审计 Context Gateway 构件，每一层各运行一次（每条命令只涵盖自己的存储）。memtomem 现在要求 `opentelemetry-api>=1.45.2`，因此把 OpenTelemetry 固定为更低版本的环境（包括 `opentelemetry-sdk==1.45.1`，它要求 API 恰好为 1.45.1）在更改该固定版本之前无法再解析依赖。固定为确切发布版的 MCP 条目（`memtomem[...]==<version>`）在你更改固定版本之前，会继续提供该发布版；更新插件或 `mm` CLI 不会改动它。
- **从 0.7.11 之前的版本升级**：已有的 `dedup_scan` 计划会开始遍历存储（见 [`mm schedule`](#mm-schedule-add--list--run-now--delete)），首个打开存储的 0.7.11 或更高版本的进程会在其 `schedules` 表中添加 `job_state` 列；较早的 memtomem 可以继续使用该数据库。在轮询监视器（macOS 的默认方式）下，在 memtomem 之外进行的编辑，会在写入后约 10 至 15 秒进入索引，而不是 5 至 6 秒；要保持原来的间隔，请把 `indexing.watcher_poll_interval_ms` 设为 `1000` 并重启服务器。放在已安装软件包的 `memtomem/server/` 目录中的 `.env` 不再读取，请把它移到 `memtomem/` 或其上级目录。
- **从 0.7.13 之前的版本升级**：如果 MCP 条目以带附加组件的需求（`memtomem[all]==…`、`memtomem[onnx]==…`）运行 `uvx`，且没有指定 Python，当 uv 选择早于 3.12 的 Python 时，可能会在服务器启动之前停止（`No solution found`）。更改其固定版本时，请同时在 `uvx` 之后紧接着加入 `--python 3.12`（在 JSON 或 TOML 的 `args` 数组中，把 `"--python", "3.12"` 放在最前面；在 OpenCode 的 `command` 数组中，紧接在 `"uvx"` 之后）。如果 uv 配置为绝不下载 Python，则该条目要求机器上已有 Python 3.12。同时保留手动注册的 Claude 插件用户：插件现在启动 `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server`，因此请运行 `mm doctor --claude-mcp`，让手动添加的条目与其一致，或移除该条目（见 [Claude Code](/zh-cn/guides/connect-ai-client/#claude-code)）。
- **从 0.7.14 之前的版本升级**：Web UI 在 `/api/openapi.json` 提供其 OpenAPI 结构，并与 `/api/*` 的其余部分应用相同的 Host 和 Origin 检查；`/openapi.json` 现在返回 404，因此请更改读取它的客户端生成器或脚本。`/api/docs` 没有变化。
- **从 0.7.15 之前的版本升级**：`update` 工作流改名为 `harvest`，没有别名：请运行 `/memtomem:harvest`（Claude Code）、`$memtomem:memtomem-harvest`（Codex CLI）、`/memtomem-harvest`（OpenCode、Cursor）或 `memtomem-harvest` 技能（Kimi Code、Antigravity CLI）。手动复制的技能集会在新文件夹旁保留旧的 `memtomem-update` 文件夹，直到你将其删除，例如 `~/.kimi-code/skills/memtomem-update/`，或为 Cursor 或 Antigravity CLI 制作的项目级副本。它已保存的条目仍能匹配：`memory-update-item` 标签、`update-item:` 键和 `mem_update_coverage` 工具的名称不变。写入和 `namespace.default_namespace` 还会拒绝包含 NUL 字符的命名空间，目标中含有该字符的已存策略会拒绝运行；已有的行不会迁移。
- **从 0.7.16 之前的版本升级**：带有 `file=` 的 MCP `mem_add` 或 `mem_batch_add`，会拒绝与其解析结果不同的路径：路径中任何位置有符号链接、目录联接或 `..`，或 macOS 的 `/tmp`、链接形式的主目录等别名。请直接写出目标目录。`mm add --file` 保留自己的路径检查。
- **从 0.7.17 之前的版本升级**：升级之前，请停止所有 memtomem 服务器、共享守护进程和 `mm web`。0.7.17 的 `mm upgrade`、`mm daemon stop` 和 `mm web stop`，只有在进程的 pid 文件记录了启动标记，且操作系统仍为该 pid 报告此标记时，才会发送信号；由 0.7.16 或更早版本启动的进程没有写入标记，因此会被拒绝，不发送信号。如果 CLI 已经替换，请用操作系统工具停止这些进程，或用运行 0.7.17 或更高版本的启动方式重启它们（请先更改 MCP 条目的固定版本），让它们能够记录标记；操作系统不报告标记时，请使用操作系统工具。
- **从 0.7.18 之前的版本升级**：如果从未保存过 `indexing.supported_extensions` 列表，下次扫描会多索引并嵌入 17 种代码扩展名，其中包括常含有导出凭据的 `.sh` 脚本。要保留以前的范围，请在升级之前，在 `~/.memtomem/config.json` 的 `indexing` 部分加入 `"supported_extensions": [".md",".json",".yaml",".yml",".toml",".py",".js",".ts",".tsx",".jsx"]`（`mm config set` 从 0.7.18 起才支持此列表）。如果用 0.7.17 保存过自定义列表，请检查 `indexing.memory_dirs` 是否仍包含所有目录：之后保存其他设置时，`indexing` 的值可能已丢失。以 `file:` URI 书写的 `storage.sqlite_path` 会被拒绝，请改用绝对路径。有多个硬链接的记忆文件在只剩一个名称之前，会拒绝追加、编辑和删除。在用普通的 `mm index <file>` 更新来源的索引回执之前，`mem_dedup_remove` 会拒绝该来源。如果有多个 memtomem 进程写入 `read_only_memory_dirs` 中的同一根目录，请一起升级。
- **从 0.8.0 之前的版本升级**：只有 0.8.x 会获得安全修复。固定到某个确切版本的 MCP 条目和插件，在你更新之前会继续启动该版本。Claude Code 自动化插件只有在 `PATH` 中的 `mm` 与其发布时对应的版本完全一致时才运行钩子，因此请同时升级两者。`langchain-memtomem` 0.2.2 及更早版本无法与 0.8.0 一起安装，请升级到 0.2.3。`mem_fetch` 不再使用 `HTTP_PROXY`、`HTTPS_PROXY` 或 `ALL_PROXY`，因此在只能通过此类代理上网的机器上无法连接；`SSL_CERT_FILE` 和 `SSL_CERT_DIR` 仍然有效。如果 `project_shared` 层嵌套在 `project_local` 层之内，其中的笔记需要先运行一次 `mm index --force <file>`，才能编辑或删除。按顺序回答 `mm init` 提示的脚本，需要注意嵌入重置的提问现在出现在 MCP 注册之前。只要注册了任何项目，在已不存在的目录中运行项目范围的搜索就会被拒绝。
- **从 0.8.1 之前的版本升级**：如果存储使用 `kiwipiepy` 分词器，或包含日文或中文笔记，请重建一次关键词索引。请先升级所有会打开该存储的进程，再按照[重建步骤](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/configuration.md#rebuild-the-keyword-index)操作。

  `croniter` 库的第 8 版会拒绝某些 cron 表达式，并把另一些解释为不同的日期，主要是同时使用日期（几号）与星期或 `#` 的表达式。`mm schedule list` 会标出被拒绝的表达式。[更新日志](https://github.com/memtomem/memtomem/blob/v0.8.1/CHANGELOG.md)说明了如何检查其余的表达式。

  在 `embedding.base_url` 和 `llm.base_url` 中，请把主机之后的 `@` 写成 `%40`。如果你此前依靠 `mm context sync --include` 更新 `CLAUDE.md` 等指令文件，请再运行一次不带 `--include` 的命令。把 MCP 条目中固定的版本改为 0.8.1，并同时升级 Claude Code 自动化插件和 `mm` CLI。

自 0.6.5 起，数据库使用结构版本 3。首个打开它的新版进程会进行迁移；此后，较早的程序会以 `This database has schema version 3, but this memtomem binary only supports up to 2` 和退出代码 1 停止，不会改动数据。任何启动自己的服务器、且固定为较早 `memtomem==` 版本的客户端（例如 MCP 条目），也都需要升级。

### `mm uninstall`

清理 `~/.memtomem/` 中的状态（配置、数据库、片段、备份、上传文件），与移除程序分开进行。`uv tool uninstall memtomem` 等软件包管理器命令只移除可执行文件，重新安装时会留下过时的状态；自 v0.1.23 起，该子命令弥补了这一点。

```bash
mm uninstall                  # interactive, removes ~/.memtomem state (not collection credentials)
mm uninstall -y               # skip the confirmation prompt
mm uninstall --keep-config    # preserve config.json + config.d/* + backups
mm uninstall --keep-data      # preserve the SQLite DB + ~/.memtomem/memories/
mm uninstall --force          # limited POSIX heuristics only; stop live writers first
```

默认目录之外的自定义 `storage.sqlite_path` 值也包括在清单中。[实时搜索集合](#mm-collection)的凭据保存在操作系统的凭据存储中，不会移除：请先对每个连接运行 `mm collection disconnect <name>`，并在提供商的设置中撤销授权。MCP 服务器或[共享守护进程](#shared-daemon)仍在运行时，该命令会拒绝执行（打开的 WAL 句柄可能导致损坏），请先停止它们（守护进程用 `mm daemon stop NAME`，`--force` 不能绕过这一步）。删除状态时，它还会移除已停止守护进程的日志和过时的会话条目。`--force` 不能绕过实例注册表中仍在运行的证据、生命周期屏障、不受信任的注册表状态，或 Windows 上打开的 SQLite 数据库。外部编辑器的 MCP 条目（`~/.claude.json`、`~/.codex/config.toml` 等）只会**检测并报告**，绝不修改。对于 Antigravity，这包括 CLI 的 `~/.gemini/config/mcp_config.json`、较旧的 `~/.gemini/antigravity-cli/mcp_config.json`、IDE 的 `~/.gemini/antigravity/mcp_config.json`，以及其 VS Code 一侧的 `~/Library/Application Support/Antigravity/User/mcp.json`。最后，它会打印适合你的安装方式的确切程序移除命令（`uv tool uninstall memtomem`、`pip uninstall memtomem` 等），供你继续操作。

> 完整的入门流程见[快速上手](/zh-cn/guides/quickstart/)。

<a id="complete-option-index-by-command"></a>
## 按命令列出的完整选项索引

取自固定版本源代码的公开长选项。省略了短别名和通用的 `--help` 参数。参数、默认值和限制请查看各命令的 `--help`。

| 命令 | 选项 |
|---|---|
| `mm` | `--version` |
| `mm activity` | — |
| `mm activity log` | `--content`, `--json`, `--meta`, `--type` |
| `mm add` | `--allow-namespace-mix`, `--confirm-project-shared`, `--file`, `--force-unsafe`, `--json`, `--namespace`, `--scope`, `--tags`, `--title`, `--yes` |
| `mm agent` | — |
| `mm agent debug-resolve` | `--agent-id`, `--current-agent-id`, `--current-namespace`, `--include-shared`, `--no-include-shared` |
| `mm agent list` | `--json` |
| `mm agent migrate` | `--dry-run`, `--yes` |
| `mm agent register` | `--color`, `--description` |
| `mm agent search` | `--agent-id`, `--format`, `--include-shared`, `--no-include-shared`, `--shared-namespace`, `--top-k` |
| `mm agent share` | `--force-unsafe`, `--target` |
| `mm collection` | — |
| `mm collection connect` | — |
| `mm collection disconnect` | — |
| `mm collection list` | `--json` |
| `mm collection search` | `--json` |
| `mm config` | — |
| `mm config set` | — |
| `mm config show` | `--format`, `--json` |
| `mm config unset` | — |
| `mm context` | — |
| `mm context adopt` | — |
| `mm context copy` | `--apply`, `--as`, `--confirm-project-shared`, `--from`, `--to`, `--to-project`, `--yes` |
| `mm context detect` | `--include` |
| `mm context diff` | `--include`, `--scope` |
| `mm context export` | `--from`, `--no-versions`, `--out` |
| `mm context generate` | `--agent`, `--include`, `--label`, `--on-drop`, `--scope`, `--strict`, `--yes` |
| `mm context import` | `--apply`, `--as`, `--confirm-project-shared`, `--force-unsafe-import`, `--to`, `--to-project`, `--yes` |
| `mm context init` | `--confirm-project-shared`, `--force-unsafe-import`, `--include`, `--only`, `--overwrite`, `--scope` |
| `mm context install` | `--all`, `--force`, `--yes` |
| `mm context memory-migrate` | `--apply`, `--confirm-project-shared`, `--from`, `--to`, `--yes` |
| `mm context migrate` | `--apply`, `--confirm-project-shared`, `--force`, `--from`, `--to`, `--yes` |
| `mm context move` | `--apply`, `--confirm-project-shared`, `--from`, `--to`, `--to-project`, `--yes` |
| `mm context projects` | — |
| `mm context projects add` | `--label` |
| `mm context projects list` | `--json` |
| `mm context projects pause` | — |
| `mm context projects remove` | — |
| `mm context projects resume` | — |
| `mm context pull` | `--apply`, `--confirm-project-shared`, `--diff`, `--force-unsafe-import`, `--from`, `--json`, `--overwrite`, `--scope`, `--yes` |
| `mm context rescan` | `--json`, `--quiet`, `--scope` |
| `mm context seed-validation` | `--force`, `--json` |
| `mm context settings-copy` | `--apply`, `--confirm-project-shared`, `--event`, `--hook-command`, `--json`, `--matcher`, `--to`, `--to-project`, `--yes` |
| `mm context settings-doctor` | `--json`, `--scope` |
| `mm context settings-migrate` | `--apply`, `--confirm-project-shared`, `--from`, `--json`, `--to`, `--yes` |
| `mm context status` | `--all-projects`, `--scope` |
| `mm context sync` | `--all-projects`, `--force-unsafe`, `--include`, `--label`, `--on-drop`, `--runtime`, `--scope`, `--strict`, `--yes` |
| `mm context update` | `--all`, `--dry-run`, `--force`, `--force-head`, `--yes` |
| `mm context version` | — |
| `mm context version create` | `--note`, `--scope` |
| `mm context version delete-label` | `--scope` |
| `mm context version enable` | `--scope` |
| `mm context version list` | `--scope` |
| `mm context version promote` | `--scope`, `--to`, `--version` |
| `mm daemon` | — |
| `mm daemon status` | `--json` |
| `mm daemon stop` | `--grace` |
| `mm doctor` | `--apply`, `--claude-mcp`, `--json`, `--mcp-client`, `--reconcile` |
| `mm embedding-reset` | `--mode`, `--yes` |
| `mm gc` | — |
| `mm gc orphan-projects` | `--apply`, `--yes` |
| `mm gc orphan-sources` | `--apply`, `--under`, `--yes` |
| `mm index` | `--debounce-window`, `--flush`, `--force`, `--force-unsafe`, `--json`, `--namespace`, `--no-recursive`, `--reassign-namespaces`, `--recursive`, `--status` |
| `mm ingest` | — |
| `mm ingest claude-memory` | `--dry-run`, `--source` |
| `mm ingest codex-memory` | `--dry-run`, `--source` |
| `mm ingest gemini-memory` | `--dry-run`, `--source` |
| `mm init` | `--advanced`, `--api-key`, `--auto-ns`, `--db-path`, `--decay`, `--fresh`, `--include-provider`, `--mcp`, `--memory-dir`, `--model`, `--namespace`, `--non-interactive`, `--preset`, `--provider`, `--tokenizer`, `--top-k` |
| `mm mem` | — |
| `mm mem doctor` | `--apply`, `--fix`, `--json` |
| `mm mem init` | `--confirm-project-shared`, `--dry-run`, `--entry-files`, `--json`, `--scope` |
| `mm mem migrate-headers` | `--apply`, `--json` |
| `mm mem rescan` | `--json`, `--quiet`, `--scope`, `--source` |
| `mm mem rescan-files` | `--json` |
| `mm memory` | — |
| `mm memory doctor` | `--apply`, `--fix`, `--json` |
| `mm memory init` | `--confirm-project-shared`, `--dry-run`, `--entry-files`, `--json`, `--scope` |
| `mm memory migrate-headers` | `--apply`, `--json` |
| `mm memory rescan` | `--json`, `--quiet`, `--scope`, `--source` |
| `mm memory rescan-files` | `--json` |
| `mm memory verify` | `--all`, `--exit-code`, `--json`, `--limit`, `--namespace`, `--scope`, `--source-filter`, `--tag-filter` |
| `mm pinned` | — |
| `mm pinned compose` | `--agent`, `--agent-id`, `--max-chars`, `--no-rerank`, `--top-k` |
| `mm pinned delete` | `--agent`, `--agent-id`, `--confirm-project-shared`, `--scope` |
| `mm pinned get` | `--agent`, `--agent-id`, `--scope` |
| `mm pinned list` | `--agent`, `--agent-id`, `--json` |
| `mm pinned set` | `--agent`, `--agent-id`, `--confirm-project-shared`, `--content`, `--description`, `--file`, `--force-unsafe`, `--priority`, `--scope` |
| `mm purge` | `--apply`, `--json`, `--matching-excluded`, `--sample` |
| `mm quality` | — |
| `mm quality cases` | `--format`, `--status` |
| `mm quality compare` | `--fail-on-regression`, `--format`, `--out` |
| `mm quality experiment` | `--as-of`, `--baseline`, `--case`, `--format`, `--out`, `--policy`, `--profile` |
| `mm quality export` | `--case`, `--out` |
| `mm quality gate` | `--comparison-out`, `--format`, `--out`, `--policy` |
| `mm quality import` | `--replace` |
| `mm quality promote` | `--allow-unreplayable-filters`, `--name` |
| `mm quality replay` | `--as-of`, `--case`, `--format`, `--out` |
| `mm quality show` | — |
| `mm quality status` | — |
| `mm recall` | `--format`, `--json`, `--limit`, `--namespace`, `--scope`, `--since`, `--source-filter`, `--tag-filter`, `--until` |
| `mm reset` | `--backup`, `--force`, `--json`, `--yes` |
| `mm review` | — |
| `mm review approve` | `--reason`, `--reviewer` |
| `mm review evidence` | `--top-k` |
| `mm review list` | `--limit`, `--status` |
| `mm review recover` | `--actor`, `--limit`, `--stale-after-minutes` |
| `mm review reject` | `--reason`, `--reviewer` |
| `mm review scan` | — |
| `mm review show` | — |
| `mm schedule` | — |
| `mm schedule add` | `--cron`, `--job`, `--params` |
| `mm schedule delete` | — |
| `mm schedule list` | `--json` |
| `mm schedule run-now` | — |
| `mm search` | `--as-of`, `--format`, `--json`, `--namespace`, `--no-rerank`, `--scope`, `--source-filter`, `--tag-filter`, `--top-k`, `--translate` |
| `mm serve` | `--shared` |
| `mm session` | — |
| `mm session end` | `--auto`, `--json`, `--summary` |
| `mm session events` | `--json` |
| `mm session list` | `--agent-id`, `--json`, `--limit`, `--since` |
| `mm session start` | `--agent-id`, `--auto-end-stale`, `--idempotent`, `--json`, `--namespace`, `--title` |
| `mm session wrap` | `--agent-id`, `--title` |
| `mm setup` | `--agents`, `--memory-dir`, `--no-agents`, `--preset`, `--undo` |
| `mm shell` | — |
| `mm status` | `--format`, `--json` |
| `mm sync-doctor` | — |
| `mm tags` | — |
| `mm tags delete` | `--apply`, `--yes` |
| `mm tags list` | — |
| `mm tags merge` | `--apply`, `--into`, `--yes` |
| `mm tags rename` | `--apply`, `--yes` |
| `mm uninstall` | `--force`, `--keep-config`, `--keep-data`, `--yes` |
| `mm upgrade` | `--dry-run`, `--extras`, `--grace`, `--json`, `--version`, `--yes` |
| `mm version` | — |
| `mm warmup` | — |
| `mm watchdog` | — |
| `mm watchdog history` | `--hours` |
| `mm watchdog run` | `--json` |
| `mm watchdog status` | `--json` |
| `mm web` | `--allow-remote-ui`, `--background`, `--dev`, `--host`, `--log-file`, `--mode`, `--open`, `--port`, `--timeout`, `--trusted-host`, `--trusted-origin` |
| `mm web status` | — |
| `mm web stop` | — |
| `mm why` | `--format`, `--json`, `--namespace`, `--scope`, `--top-k` |
| `mm wiki` | — |
| `mm wiki agent` | — |
| `mm wiki agent commit` | `--canonical`, `--message`, `--vendor` |
| `mm wiki agent diff` | `--vendor` |
| `mm wiki agent lint` | `--vendor` |
| `mm wiki agent new` | `--editor` |
| `mm wiki agent override` | `--editor`, `--force`, `--vendor` |
| `mm wiki agent promote` | `--message`, `--project` |
| `mm wiki command` | — |
| `mm wiki command commit` | `--canonical`, `--message`, `--vendor` |
| `mm wiki command diff` | `--vendor` |
| `mm wiki command lint` | `--vendor` |
| `mm wiki command new` | `--editor` |
| `mm wiki command override` | `--editor`, `--force`, `--vendor` |
| `mm wiki command promote` | `--message`, `--project` |
| `mm wiki init` | `--from` |
| `mm wiki list` | `--type` |
| `mm wiki pull` | — |
| `mm wiki push` | — |
| `mm wiki remote` | — |
| `mm wiki skill` | — |
| `mm wiki skill commit` | `--canonical`, `--message`, `--vendor` |
| `mm wiki skill diff` | `--vendor` |
| `mm wiki skill lint` | `--vendor` |
| `mm wiki skill new` | `--editor` |
| `mm wiki skill override` | `--editor`, `--force`, `--vendor` |
| `mm wiki skill promote` | `--message`, `--project` |
