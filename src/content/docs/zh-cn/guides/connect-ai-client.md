---
title: 连接 AI 客户端
description: 将 Claude Code、Codex CLI、Cursor、Windsurf、Claude Desktop、Gemini CLI、Kimi Code、OpenCode、Hermes Agent 或 Antigravity 连接到 memtomem。
---

**预计用时**：5–10 分钟

**目标**：连接一个客户端，调用 `mem_status`，并确认它与 CLI 使用同一个数据库。

<a id="before-you-connect"></a>
## 连接之前

请先完成[快速上手](/zh-cn/guides/quickstart/)，然后运行：

```bash
mm status
```

记下显示的数据库路径，稍后要与客户端的结果对照。

<a id="connect-every-agent-at-once"></a>
### 一次连接所有智能体

[`mm setup`](/zh-cn/ltm/cli/#mm-setup)（0.8.1）会连接它在你的电脑上找到的以下智能体：Claude Code、Codex CLI、Cursor、Antigravity CLI、OpenCode、Kimi Code、Hermes Agent 和 OpenClaw。连接之前，它会重新索引已配置的记忆文件夹。

```bash
mm setup
```

它会为每个智能体输出一行结果：

- `connected` 或 `already connected`：跳过下方的安装命令，在该智能体中新建会话，然后前往[验证连接](#verify-the-connection)。
- `tools only`：插件未能安装，因此该智能体可以使用记忆工具，但没有工作流技能。
- `failed`：该行会说明解决方法。
- `not installed`：没有找到该智能体。

要断开连接，请运行 `mm setup --undo`。它会移除 `mm setup` 写入设置文件的条目，但之后被修改过的条目会保留。对于通过智能体自身命令建立的连接，它会输出需要你自行运行的移除命令。

<a id="connect-one-client"></a>
### 只连接一个客户端

不使用插件、手动注册 MCP 服务器时，请使用 `memtomem-server` 命令。`memtomem` 和 `mm` 是终端 CLI，不能用作 MCP 服务器命令。官方插件可能自带固定版本的启动命令。

对于运行 memtomem [`harvest` 工作流](/zh-cn/ltm/project-workflows/#harvest)的客户端（Claude Code、Codex CLI、OpenCode、Kimi Code、Antigravity CLI），下方的手动配置示例还设置了 `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`。这个环境变量会让客户端看到该工作流在 `topic` 模式之外需要的工具。服务器在启动时、读取任何配置之前就会读取它，因此无法在 `~/.memtomem/config.json` 中设置。其他设置仍来自该文件。其余客户端的条目不包含这个变量。[Cursor 插件](#cursor-plugin)也运行该工作流，其随附的服务器已经设置了这个变量。

选择**一个**客户端。如果已安装插件，又手动注册了 MCP 服务器，请对照下表检查客户端会如何处理这两项配置。有些客户端会同时启动两个服务器。

| 客户端 | 条目的匹配方式 | 结果 |
|---|---|---|
| Claude Code | 命令和参数完全一致 | 完全一致时只启动一个服务器，否则两个都会启动 |
| Codex CLI | 服务器名称 | 手动注册的 `memtomem` 优先；名称不同则两个都运行 |
| OpenCode | `mcp` 键 | 手动注册的 `mcp.memtomem` 优先；键不同则两个都运行 |
| Hermes Agent | 服务器名称 | 手动注册的 `mcp_servers.memtomem` 优先；名称不同则两个都运行 |
| Antigravity CLI | 服务器名称 | 插件的服务器名为 `memtomem_memtomem`，手动注册的 `memtomem` 条目不会与之匹配，因此两个都运行 |
| Cursor | 不检查重复项 | 即使已手动注册 `memtomem`，插件仍会添加服务器，两个服务器都会启动 |

## Claude Code

推荐使用官方插件。随 Core 0.8.1 发布的插件版本为 0.5.58，内含 Core 0.8.1：

```text
/plugin marketplace add memtomem/memtomem
/plugin install memtomem@memtomem
/reload-plugins
```

如果无法使用 `/reload-plugins`，请启动新的 Claude Code 会话。然后运行：

```text
/memtomem:status
/memtomem:remember Remember this confirmed decision: release smoke tests run before cutover.
/memtomem:search release smoke tests
```

状态中的数据库路径应与 `mm status` 相同，搜索应返回已保存的句子及其来源路径。

如果以前手动注册过服务器，请先运行 `/mcp` 再继续。Claude Code 2.1.218 比较的是完整的命令和参数，不比较环境变量。插件使用以下命令和参数：

```text
uvx --python 3.12 --from memtomem[onnx]==0.8.1 memtomem-server
```

命令和参数完全一致时，只运行一个服务器，手动注册的配置优先。工具显示在 `mcp__memtomem__mem_*` 下。下面的示例只指定了 `memtomem-server`，与插件的启动命令不同，两个服务器都会运行。工具会同时出现在 `mcp__memtomem__mem_*` 和 `mcp__plugin_memtomem_memtomem__mem_*` 下。

`/memtomem:setup` 会报告这种重复的命名空间，并列出可行的处理方法，但不会自动删除任何注册。请选择你想要的设置：

- **保留插件（推荐）**：用 `claude mcp remove memtomem` 删除手动添加的条目。删除用户范围的条目时加上 `-s user`；项目条目请从 `.mcp.json` 中删除。
- **只保留手动服务器**：运行 `/plugin uninstall memtomem@memtomem`。
- **在手动注册的服务器上使用插件命令**：保留已安装的插件，按下面的示例手动注册服务器，确保命令和参数与插件完全一致：

  ```bash
  claude mcp add memtomem -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage -- uvx --python 3.12 --from "memtomem[onnx]==0.8.1" memtomem-server
  ```

  服务器优先使用手动配置的环境变量。在 `topic` 模式之外使用插件的 `harvest` 工作流时，请在手动配置中加入这个变量。

  你也可以保留现有的手动添加的条目，改为停用插件随附的服务器：先用 `mm doctor --mcp-client claude --reconcile keep-manual` 预览，关闭所有 Claude 会话，再加上 `--apply` 重新运行。更新或重新安装插件可能会恢复其随附的服务器，因此之后请再运行一次 `mm doctor --mcp-client claude`。备份和退出码见 [`mm doctor`](/zh-cn/ltm/cli/#additional-diagnostics-and-review)。 如果插件是从本地目录 marketplace 安装的，`mm doctor` 无法检查它，并会拒绝 `--reconcile`；请自行删除重复的条目，并用 `claude mcp list` 确认。

  插件启动的服务器不含 `korean` 附加组件。如果你的存储使用 `kiwipiepy` 分词器，请参阅[智能体插件的韩文关键词搜索（英文）](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/korean-keyword-search.md)。

如果不需要插件的命令和技能，只设置 MCP，请选择一种 Claude Code 注册范围：

| 范围 | 命令 | 可见性 |
|---|---|---|
| 本地 | `claude mcp add memtomem -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage -- memtomem-server` | 当前项目和当前用户 |
| 用户 | `claude mcp add memtomem -s user -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage -- memtomem-server` | 该用户的所有项目 |
| 项目 | 提交项目根目录下的 `.mcp.json` | 团队成员批准信任后可用 |

`-e` 必须放在 `--` 之前，其后的全部内容都是服务器命令。

```json
{
  "mcpServers": {
    "memtomem": {
      "command": "memtomem-server",
      "args": [],
      "env": {"MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}
    }
  }
}
```

<a id="optional-automation-plugin"></a>
### 可选的自动化插件

`memtomem-automation` 是另一个需要自行选择启用的 Claude Code 插件，适合希望不经请求就检索记忆、索引文件的用户。请在安装基础插件之后安装。随 Core 0.8.1 发布的版本为 0.3.34：

```text
/plugin install memtomem-automation@memtomem
```

它的钩子通过 `uv` 运行并调用 `mm` CLI，因此两者都必须位于 Claude Code 运行钩子时使用的 `PATH` 中。钩子调度程序使用 uv 找到的第一个 Python，可能是较旧的系统 Python；它需要 Python 3.8 或更高版本，而 `mm` 本身需要 3.12。这些钩子的作用如下：

- 去除首尾空白后超过 20 个字符的提示词，会用其前 500 个字符进行搜索（`mm search`，取前 3 条），并把结果作为上下文加入对话；
- 由 Write 或 Edit 修改的文件，只要类型受支持，且不在构建、缓存或依赖目录下，就会加入索引队列；
- 一次响应结束时，处理队列中的文件。

它不会开始或结束情景会话。要关闭它，请用 `/plugin uninstall memtomem-automation@memtomem` 卸载，基础插件不受影响。

只有当 `mm --version` 报告的版本恰好是 0.8.1（即该插件经过审核的版本）时，钩子才会运行；更新插件并不会升级 CLI。每次更新插件后，请同时升级 `mm` 并确认版本，然后启动新的 Claude Code 会话：

```bash
mm upgrade --version 0.8.1
mm --version
```

`mm upgrade` 会保留从现有 `uv tool` 安装中检测到的附加组件；请先查看 `mm upgrade --dry-run` 的 `Extras:` 行（见 [`mm upgrade`](/zh-cn/ltm/cli/#mm-upgrade)）。如果没有这样的安装，请运行 `uv tool install --python 3.12 'memtomem[all]==0.8.1'`（需要 uv 能找到或下载 Python 3.12，见[快速上手](/zh-cn/guides/quickstart/#1-install)）：只有基础包的 `memtomem==0.8.1` 缺少 `mm init` 的 English 和 Korean 预设所用的 ONNX 依赖，会报告依赖缺失而不建立索引。如果是其他版本，或根本没有 `mm`，钩子会跳过所有提示词和编辑；会话启动时，插件会告诉 Claude 找到的是哪个版本，每次跳过都会记录到 `~/.claude/memtomem-automation/hook.log`（Claude Code 设置了相应变量时为 `$CLAUDE_PLUGIN_DATA/hook.log`）。

## Codex CLI

安装官方插件：

```bash
codex plugin marketplace add memtomem/memtomem
codex plugin add memtomem@memtomem
```

启动新的 Codex 会话，然后提问：

```text
Use $memtomem:memtomem-status to show the current memory database path.
Use $memtomem:memtomem-remember to save this confirmed decision: release smoke tests run before cutover.
Use $memtomem:memtomem-search to find "release smoke tests" and show the source.
```

Codex 会在插件所含技能的名称前加上插件名。你自己复制到 `~/.agents/skills` 的技能仍使用短名称，例如 `$memtomem-status`。

如果只设置 MCP，请在 `~/.codex/config.toml` 中加入：

```toml
[mcp_servers.memtomem]
command = "memtomem-server"
args = []
env = { MEMTOMEM_EXTRA_TOOLS = "mem_update_coverage" }
supports_parallel_tool_calls = true
```

`codex exec` 等非交互运行无法向你询问，因此不会执行需要批准的 MCP 调用。要在其中允许 memtomem 调用，请在上面的条目之下为每个工具添加一个表：

```toml
[mcp_servers.memtomem.tools.mem_search]
approval_mode = "approve"

[mcp_servers.memtomem.tools.mem_add]
approval_mode = "approve"
```

这些表是对该条目的扩展，需要其中的 `command` 行。运行中需要其他工具时，请添加同样的表。`approve` 也会让交互式会话跳过平常的逐工具批准检查。

修改文件后，请重启 Codex。

Codex 按名称匹配 MCP 服务器。如果同时安装了插件，手动添加的 `[mcp_servers.memtomem]` 部分优先，只运行一个服务器；因此在 `topic` 模式之外使用插件的 `memtomem-harvest` 技能时，该部分需要上面的 `env` 行。删除该部分，就会改用插件固定版本的服务器。请勿将手动添加的配置节改名为 `[mcp_servers.memtomem-local]`：名称不同就不会去重，两个服务器都会运行。请用 `codex mcp list` 查看实际生效的配置。

<a id="json-based-mcp-clients"></a>
## 基于 JSON 的 MCP 客户端

除非下文针对具体客户端另有说明，否则请使用这个服务器条目：

```json
{
  "mcpServers": {
    "memtomem": {
      "command": "memtomem-server",
      "args": []
    }
  }
}
```

| 客户端 | 配置位置 | 编辑之后 |
|---|---|---|
| Cursor | `~/.cursor/mcp.json` | 重启 Cursor |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` | 重启 Windsurf |
| macOS 上的 Claude Desktop | `~/Library/Application Support/Claude/claude_desktop_config.json` | 退出并重新打开应用 |
| Windows 上的 Claude Desktop | `%APPDATA%\Claude\claude_desktop_config.json` | 退出并重新打开应用 |
| Gemini CLI | `~/.gemini/settings.json` | 重启 CLI；新设置建议优先使用 Antigravity CLI |
| Kimi Code | `~/.kimi-code/mcp.json`，或 `$KIMI_CODE_HOME` 下的 `mcp.json` | 重启 Kimi Code |

Kimi Code 会运行 `harvest` 工作流，因此它的条目还要在 `"args"` 旁保留 `"env": {"MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}`。设置向导会写入包含它的条目：

```bash
mm init --mcp kimi
```

重新运行该命令是重新配置，而不是升级：它会替换整个 `mcpServers.memtomem` 条目，包括你添加的环境变量。要升级已有条目，请直接在原处编辑。`command` 为 `uvx` 的条目会启动它所固定的确切版本：请修改固定的版本号；如果 `args` 指定了附加组件（`memtomem[all]`、`memtomem[onnx]`）而没有指定 Python，请在 `args` 开头加上 `"--python", "3.12"`。以 `-m memtomem.server` 运行已安装解释器的条目（`mm init` 从持久安装写入的就是这种）使用该环境中现有的 memtomem：请在该环境中升级 memtomem（`uv tool` 安装请用 `mm upgrade`），然后重启 Kimi Code。

memtomem 只把 Kimi 条目写入当前的 Kimi Code 主目录。留在旧的 `~/.kimi/mcp.json`（或 `$KIMI_SHARE_DIR` 下）的 memtomem 条目不会更新，`mm uninstall` 也只会报告它，请自行删除。

## Cursor

只注册 MCP 时，请把[基于 JSON 的 MCP 客户端](#json-based-mcp-clients)中的通用条目写入 `~/.cursor/mcp.json` 或项目的 `.cursor/mcp.json`，然后重启 Cursor。

<a id="cursor-plugin"></a>
### Cursor 插件

Cursor 插件内含版本固定的 memtomem MCP 服务器，以及 [Antigravity CLI 插件](#antigravity-cli-plugin)所提供的九个记忆技能，其中包括三个[项目工作流](/zh-cn/ltm/project-workflows/)（handoff、brief、harvest）。自 Core 0.7.4 起，它处于**实验阶段**：布局和技能可能随时变更，不保证提供弃用过渡期。它需要：

- Cursor 3.27.22 或更高版本，即验证该插件时使用的版本；
- Cursor 启动 MCP 服务器时所用的 `PATH` 中有 `uv`。插件用 `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server` 启动服务器；
- Python 3.12。如果 uv 找不到，会在首次启动时下载。如果不允许 uv 下载 Python（`python-downloads = "never"` 或 `"manual"`）或处于离线状态，服务器不会启动：请先安装 Python 3.12（`uv python install 3.12` 在 `"manual"` 下有效，在 `"never"` 下无效），或者不用插件，用已有的 Python 安装 memtomem，并手动注册 `memtomem-server`。

在插件上架 Cursor Marketplace 之前，请从 0.8.1 版本以本地插件的形式安装。只有当符号链接解析到 `~/.cursor/plugins/local` 之内时，Cursor 才会加载以符号链接形式存在的本地插件，因此请复制目录：

```bash
git clone --branch v0.8.1 --depth 1 https://github.com/memtomem/memtomem.git memtomem-v0.8.1 &&
  mkdir -p ~/.cursor/plugins/local &&
  cp -R memtomem-v0.8.1/packages/memtomem-cursor-plugin ~/.cursor/plugins/local/memtomem
```

运行 **Developer: Reload Window**，然后在 **Customize** 中确认列出了 memtomem MCP 服务器及其九个技能。在 Cursor Enterprise 团队中，需要先由管理员允许导入本地插件。请克隆发布标签而不是 `main`：刚升级版本号时，`main` 固定的 memtomem 版本可能还没有发布到 PyPI，服务器会因此无法启动。

只有克隆成功后才会执行复制；如果 `memtomem-v0.8.1` 已存在，克隆会失败且不复制任何内容，请先删除或重命名该目录。更新时，以同样方式把新版本的标签克隆到单独的目录，再替换已安装的副本：删除 `~/.cursor/plugins/local/memtomem`，把新克隆中的 `packages/memtomem-cursor-plugin` 复制到该位置，然后重新加载窗口。克隆只用于复制，插件安装后如不想保留，可以删除。直接复制到已有的 `~/.cursor/plugins/local/memtomem` 上，会把新包嵌套在旧包里，生效的仍是旧包。要移除插件，请删除 `~/.cursor/plugins/local/memtomem`，你的记忆仍保留在 `~/.memtomem`。

Cursor 在你的主目录而不是打开的工作区中启动插件的服务器，因此服务器最初处于**用户范围**。技能会像 Antigravity CLI 的技能那样，把服务器绑定到你的仓库。绑定需要仓库中有已注册的层（`mm mem init --scope project_local`），并持续到服务器重启为止。绑定后，search 和 recall 还会读取该仓库的项目记忆，remember 会把项目事实保存到该仓库的 `project_local` 层。没有已注册的层，或不在 Git 仓库中时，search 和 recall 只读取用户范围的记忆，remember 只保存跨项目偏好和个人笔记并拒绝项目事实，三个项目工作流会停止。绑定步骤在 Cursor 的终端中运行 `git rev-parse --show-toplevel`，因此如果有阻止 shell 命令的 Cursor 钩子（包括 Cursor 导入的 Claude Code 钩子），技能会在绑定之前停止。remember、index、setup 和三个项目工作流只在你用 `/skill-name` 调用时运行。`~/.memtomem/config.json` 中的存储路径必须是绝对路径或以 `~` 开头；相对路径会以主目录为基准解析，从而打开另一个存储。

插件不会取代 `~/.cursor/mcp.json` 或项目 `.cursor/mcp.json` 中手动注册的 `memtomem` 条目，两个服务器都会运行。要让 Cursor 只运行一个服务器，请先比较 `mem_status` 报告的数据库路径，再删除手动添加的配置，只保留插件的服务器。详情见[插件 README](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-cursor-plugin/README.md)。

## OpenCode

已发布的 `opencode-memtomem@0.3.50` 插件内含 Core 0.8.1，提供版本固定的 MCP 服务器以及命令和技能。OpenCode 使用单数形式的 `plugin` 键，没有 `opencode plugin add` 命令，因此请把它加入 `opencode.json`：

```json
{
  "plugin": ["opencode-memtomem@0.3.50"]
}
```

只使用 MCP 工具时：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "memtomem": {
      "type": "local",
      "command": ["uvx", "--python", "3.12", "--isolated", "--from", "memtomem[all]==0.8.1", "memtomem-server"],
      "enabled": true,
      "timeout": 60000,
      "environment": {"MEMTOMEM_TOOL_MODE": "core", "MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}
    }
  }
}
```

OpenCode 对 `mcp` 键采用同名规则。已有的 `mcp.memtomem` 条目优先于插件的默认条目，只运行一个服务器；插件会保留该条目，不再添加自己的条目，因此在 `topic` 模式之外使用插件的 `harvest` 命令时，该条目需要上面的 `MEMTOMEM_EXTRA_TOOLS` 值。删除该条目就会使用插件的服务器。`mcp."memtomem-local"` 等名称不同的键不会去重，两个服务器都会运行。

插件还会把默认的 memtomem 工具权限合并到 `permission`。允许 search、recall、status、stats、list 和 read 工具；包括 `mem_add` 和 `mem_index` 在内的其他工具每次都会询问；`memtomem_mem_do` 则被拒绝。由于插件服务器以 `core` 模式运行，在你更改该规则之前，经由 `mem_do` 的操作都不可用。为同一个键设置的规则会取代插件对该键的默认值，其他默认值保持不变；`memtomem_*` 之类的通配符不会去除按确切名称设置的默认值。要允许该调度工具，请设置它的确切键：

```json
{
  "permission": {"memtomem_mem_do": "ask"}
}
```

字符串形式的 `permission` 值无法表达这条规则：设为 `"ask"` 或 `"allow"` 时，插件仍会拒绝 `memtomem_mem_do`。OpenCode 的 `--auto` 模式会批准 `ask` 的决定，智能体级别的权限也可能覆盖全局设置，因此使用写入工具之前请检查这两者。

## Hermes Agent

官方插件包提供 memtomem MCP 服务器和六个记忆技能（index、recall、remember、search、setup、status）。它需要：

- Hermes Agent 0.21.5 或更高版本；
- Hermes 环境中的 MCP 支持（`hermes-agent[mcp]`）。没有它时，Hermes 会加载技能，但不会启动 MCP 服务器，而且只在调试级别记录原因；
- `PATH` 中有 `uv`。按下文的 0.8.1 提交安装时，插件用 `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server` 启动服务器。从目录安装时，启动的是目录所固定提交对应的版本，可能更旧；
- Python 3.12。如果 uv 找不到，会在首次启动时下载。如果不允许 uv 下载 Python（`python-downloads = "never"` 或 `"manual"`）或处于离线状态，服务器不会启动：请先安装 Python 3.12（`uv python install 3.12` 在 `"manual"` 下有效，在 `"never"` 下无效），或者不用插件，用已有的 Python 安装 memtomem，并手动注册 `memtomem-server`。

从 Hermes 插件目录安装：

```bash
hermes plugins install memtomem --enable
```

目录固定的是经过审核的提交，因此在目录条目更新之前，可能落后于最新版本。要自行固定到特定版本，请从 Git 仓库安装。Hermes 的 `--ref` 接受完整的 40 位提交 SHA，不接受标签名。对于 0.8.1：

```bash
hermes plugins install "https://github.com/memtomem/memtomem#packages/memtomem-hermes-plugin" --ref 282aa20628630f31eb76e3edd43617f21def6023 --enable
```

其他版本的提交可以用 `git ls-remote --exit-code https://github.com/memtomem/memtomem "refs/tags/v<version>" "refs/tags/v<version>^{}"` 查询。如果打印出两行，请使用以 `^{}` 结尾的那一行的 SHA。如果插件已安装，请用 `--force --ref <new-commit-sha>` 重新安装。

启动新的 Hermes 会话，询问 memtomem 的状态，并确认数据库路径与 `mm status` 一致。插件的服务器启动时只带 `onnx` 附加组件，不含韩语分词器：如果存储设置为 `search.tokenizer: kiwipiepy`（`mm init` 的 Korean-optimized 预设），状态中会出现 `tokenizer_fallback` 警告（如果分词器切换在该服务器中尚未生效，则为 `tokenizer_switch_pending`），带有助词或词尾的韩文查询会漏掉以另一种方式索引的笔记。修复方法是先为每个打开该存储的 memtomem 进程提供 `korean` 附加组件，再重建关键词索引；请依次执行[插件 README 中的韩文关键词搜索步骤](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-hermes-plugin/README.md#korean-keyword-search)。

该软件包在**用户范围**运行 memtomem。服务器在插件目录中启动，因此没有项目上下文，传给索引操作的路径必须是绝对路径。需要项目的[项目工作流](/zh-cn/ltm/project-workflows/)（handoff、brief、harvest）不包含在内。随附的工作流不会自行绑定项目（[`mem_project_bind`](/zh-cn/ltm/mcp-tools/#project-binding)，0.7.1 新增），`remember` 工作流始终保存到用户范围。`~/.memtomem/config.json` 中的存储路径必须是绝对路径或以 `~` 开头。相对路径会以插件目录为基准解析，从而打开另一个存储。

只设置 MCP 时，请把以下条目加入 `~/.hermes/config.yaml`，然后启动新会话：

```yaml
mcp_servers:
  memtomem:
    command: memtomem-server
    args: []
```

无论采用哪种方式，Hermes 只会把一小份允许列表中的环境变量，以及你在 Hermes 中配置的外部密钥源中的变量传给 MCP 服务器。在 shell 中导出的 `MEMTOMEM_*` 设置不会传到服务器。除非设置了 `PYTHON_DOTENV_DISABLED=1`，memtomem 会在启动时自行读取 `.env` 文件，并从其安装位置（而不是插件目录或启动目录）向上查找（通过 `uvx` 启动时通常是 `~/.env`）。插件的服务器条目设置了该变量，因此 `.env` 文件不会影响插件的服务器。没有该变量的手动添加的条目仍会读取该文件，但只应用其中的 `MEMTOMEM_*` 设置。插件条目还设置了 `HF_HUB_DISABLE_IMPLICIT_TOKEN=1`，其 `onnx` 附加组件要求 `huggingface-hub` 为 1.20 或更高版本，因此从 Hugging Face 下载模型时，既不使用 `hf auth login` 保存的令牌，也不使用 `HF_TOKEN`。对于受限或私有模型，请使用不带该变量的手动添加的条目，并在 `env:` 下设置 `HF_TOKEN`。如果数据库路径与 `mm status` 不同，请先检查这些差异。手动添加的条目可以在 `env:` 下设置所需的值。

Hermes 按名称解析 MCP 服务器。如果同时启用了插件，`config.yaml` 中的 `mcp_servers.memtomem` 条目优先，只运行一个服务器。删除该条目就会改用插件的服务器。`mcp_servers.memtomem-local` 等不同的名称不会去重，两个服务器都会运行。`hermes mcp list` 只显示 `config.yaml` 中的条目，不显示插件的服务器。

<a id="per-turn-recall-memory-provider"></a>
### 逐轮召回（记忆提供程序）

`memtomem-memory` 是为 Hermes 提供记忆的插件，负责查找相关记忆并加入当前对话的上下文。每当用户发送消息（问候、简短回复和斜杠命令除外），插件就会通过 Hermes 的 MCP 连接，向名为 `memtomem` 的 MCP 条目发起一次 `mem_search(record=False, rerank=False)` 调用，无需模型调用工具。默认最多加入五条结果，结果条目合计不超过 4,000 个字符（不含标题）。在 memtomem 0.7.8 或更高版本上，它还会传入 `namespace="!system"`（即使打开了会话命名空间，也会搜索所有非系统命名空间）和 `deadline_ms`（`rpc_timeout_seconds` 减 1 秒），以限制服务器端的处理时间。未能在 300 毫秒内完成的搜索不会用于该轮。召回本身不写入任何内容（`record=False` 不记录访问次数或查询历史），提供程序也不会启动自己的服务器。如果在 `memory.memtomem-memory` 下设置 `mirror_writes: true`（默认关闭，需要 memtomem 0.7.8 或更高版本），它会通过 `mem_do(action="hermes_mirror_apply")` 把对 Hermes 内置文件 `MEMORY.md` 和 `USER.md` 的保存、替换和删除操作同步到 memtomem，并在第一个 `memory_dirs` 目录下生成 `hermes-mirror/<profile hash>/<target>.md`。

它需要：

- 一个 `memtomem` 条目（上文的插件或 `mcp_servers.memtomem`），运行 memtomem **0.6.8 或更高版本**（使用 `mirror_writes` 时为 **0.7.8 或更高版本**）。如果服务器的结构化输出没有返回 `"recorded": false`（0.6.8 新增的键），提供程序会拒绝使用该服务器。Hermes 目录目前固定的版本满足这两项最低要求。如果目录插件固定的版本低于其中某项要求，召回（或镜像）会保持关闭；此时请按上文的 0.8.1 提交安装插件，或使用运行足够新版本的手动添加的条目；
- 该条目设置为 `trust: full`。没有 `trust` 值的条目按 `full` 处理。

提供程序也列在 Hermes 插件目录中。与插件条目一样，目录固定的是经过审核的提交，因此可能落后于最新版本：

```bash
hermes plugins install memtomem-memory
```

要固定到与插件相同的版本，请改为按 0.8.1 提交安装：

```bash
hermes plugins install "https://github.com/memtomem/memtomem#packages/memtomem-hermes-memory" --ref 282aa20628630f31eb76e3edd43617f21def6023
```

它不需要 `--enable`，对安装过程中的启用提示作何回答都可以：只要 `memory.provider` 指定了该记忆提供程序，它就会生效。例外是被 `hermes plugins disable` 放入 `plugins.disabled` 的提供程序；只有运行 `hermes plugins enable memtomem-memory` 之后，Hermes 才会加载它。

然后在 `~/.hermes/config.yaml`（或你的配置档的 `config.yaml`）中选择该提供程序，授予它访问 `memtomem` MCP 条目的权限，并启动新会话：

```yaml
memory:
  provider: memtomem-memory
plugins:
  entries:
    memtomem-memory:
      mcp_allowlist: [memtomem]
```

`hermes memory setup memtomem-memory` 会询问是否镜像 Hermes 的内置记忆（默认为否），并写入 `memory.provider` 和 `memory.memtomem-memory.mirror_writes`，但不写入 `mcp_allowlist`。如果用 `hermes config set plugins.entries.memtomem-memory.mcp_allowlist '[memtomem]'` 设置授权，请保留方括号：没有方括号时，Hermes 存储的是字符串 `memtomem`，不会授予任何权限。

提供程序与模型自身的 memtomem 工具共用连接、调用队列和熔断器。因此，在整个 Hermes 进程中，对每个 MCP 条目名称一次最多发送一个调用（召回和镜像写入合并计算）；调用失败后，会依次等待 15 秒、60 秒和 300 秒再重试。有关设置（`budget_ms`、`top_k`、`mirror_writes` 等）和其他行为，见[软件包 README](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-hermes-memory/README.md)。

## Antigravity

Antigravity IDE 和 Antigravity CLI（`agy`）使用不同的文件。

- IDE 内置的 Gemini 智能体：`~/.gemini/antigravity/mcp_config.json`，使用上文通用的 `mcpServers` 条目。
- IDE 中 VS Code 一侧的集成：`~/Library/Application Support/Antigravity/User/mcp.json`，使用该集成的 `servers` 结构。
- Antigravity CLI：`~/.gemini/config/mcp_config.json`。

对于 Antigravity CLI，最快的方法是让 `agy` 写入条目：

```bash
agy mcp add -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage memtomem memtomem-server
```

`-e` 等参数必须放在服务器名称之前。

要自行编辑文件，请把以下条目加入 `~/.gemini/config/mcp_config.json`：

```json
{
  "mcpServers": {
    "memtomem": {
      "type": "stdio",
      "command": "memtomem-server",
      "args": [],
      "env": {"MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}
    }
  }
}
```

旧的 `~/.gemini/antigravity-cli/mcp_config.json` 已不再读取。如果其中有 memtomem 条目，请移到 `~/.gemini/config/mcp_config.json`，或用 `agy mcp add` 重新添加，然后运行 `agy mcp list`，确认 CLI 能看到该服务器。

编辑后请重启智能体会话。Antigravity 不会继承另行安装的 VS Code 中的 MCP 条目。

<a id="antigravity-cli-plugin"></a>
### Antigravity CLI 插件

Antigravity CLI 插件内含版本固定的 memtomem MCP 服务器和九个记忆技能：六个基础技能（index、recall、remember、search、setup、status），以及自 0.7.2 起提供的三个[项目工作流](/zh-cn/ltm/project-workflows/)（handoff、brief、harvest）。自 0.7.0 起，它处于**实验阶段**：布局和技能可能随时变更，不保证提供弃用过渡期。它需要：

- Antigravity CLI（`agy`）1.4.7 或更高版本；
- `PATH` 中有 `uv`。插件用 `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server` 启动服务器；
- Python 3.12。如果 uv 找不到，会在首次启动时下载。如果不允许 uv 下载 Python（`python-downloads = "never"` 或 `"manual"`）或处于离线状态，服务器不会启动：请先安装 Python 3.12（`uv python install 3.12` 在 `"manual"` 下有效，在 `"never"` 下无效），或者不用插件，用已有的 Python 安装 memtomem，并手动注册 `memtomem-server`。

安装 0.8.1 版本：

```bash
agy plugin install https://github.com/memtomem/memtomem/tree/v0.8.1/packages/memtomem-antigravity-plugin
```

插件会复制到 `~/.gemini/config/plugins/memtomem`。启动新的 `agy` 会话即可加载。更新时，请运行 `agy plugin uninstall memtomem` 后重新安装；你的记忆仍保留在 `~/.memtomem`。

插件的服务器在**用户范围**启动。`agy` 在插件目录中启动它，因此没有项目上下文，传给索引操作的路径必须是绝对路径。自 0.7.4 起，六个技能（search、recall、remember 和三个项目工作流）会先把服务器绑定到你正在使用的仓库：它们通过 `mem_do` 调用 [`mem_project_bind`](/zh-cn/ltm/mcp-tools/#project-binding)，传入 `git rev-parse --show-toplevel` 打印的根目录，只有当工具返回同一个根目录，或（自 0.8.1 起）报告当前根目录是所返回根目录的 linked worktree 时，才继续。只有上级目录的层已注册时，服务器会返回上级目录，项目工作流会因此停止；返回其他任何结果时也会停止。仓库需要有已注册的层（`mm mem init --scope project_local`）。绑定持续到服务器进程重启为止，因此要在另一个仓库中工作，需要先重启。绑定后，search 和 recall 会同时读取用户范围的记忆和该仓库的项目记忆，remember 会把项目事实保存到该仓库的 `project_local` 层，把跨项目偏好保存到用户范围。没有已注册的层，或不在 Git 仓库中时，search 和 recall 只读取用户范围的记忆；remember 仍会把跨项目偏好和个人笔记保存到用户范围，但会拒绝项目事实，而不是保存到那里。index、status 和 setup 不进行绑定。`~/.memtomem/config.json` 中的存储路径必须是绝对路径或以 `~` 开头；相对路径会以插件目录为基准解析，从而打开另一个存储。

`agy` 把插件的服务器命名为 `memtomem_memtomem`，因此它不会取代手动注册的 `memtomem` 条目，两个服务器都会运行。要想只运行一个服务器，可以用 `agy mcp remove memtomem` 删除手动添加的配置；也可以保留手动添加的条目和插件的技能，先运行 `mm doctor --mcp-client agy --reconcile keep-manual`，再加上 `--apply`（`keep-plugin` 则改为删除手动添加的条目）。更新插件可能会恢复随附的服务器，因此重新安装后请再次检查。`agy mcp list` 只显示手动注册的条目，不显示插件的服务器；`agy plugin list` 会显示插件。删除任一配置前，请先比较 `mem_status` 报告的数据库路径。详情见[插件 README](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-antigravity-plugin/README.md)。

<a id="verify-the-connection"></a>
## 验证连接

请向客户端提问：

```text
Call mem_status and show the database path, embedding provider, and chunk count.
```

满足以下条件时，设置就完成了：

- 只有一个 memtomem 服务器或工具命名空间处于活动状态；
- 客户端提供九个默认的 Core 工具，或插件的引导式工作流；
- `mem_status` 调用成功；
- 其数据库路径与 `mm status` 一致；
- 在新会话中能够找到已保存的记忆及其来源路径。

即使有两个服务器处于活动状态，`mem_status` 也可能成功，数据库路径也可能一致。要验证第一个条件，请在 Claude Code 中使用 `/mcp`，在 Codex 中使用 `codex mcp list`，在 OpenCode 中确认键名是否为 `mcp.memtomem`。在 Antigravity CLI 中，请同时检查 `agy plugin list` 和 `agy mcp list`。在 Hermes Agent 中，请同时检查 `hermes plugins list --enabled` 中的插件和 `config.yaml` 中的每个 `mcp_servers` 条目。

<a id="if-it-does-not-work"></a>
## 如果无法正常工作

1. 运行 `mm status`，区分是安装问题还是客户端问题。
2. 对于只注册 MCP 的手动添加的条目，确认配置的命令是 `memtomem-server`；官方插件可能使用自己固定版本的命令。
3. 按照上文 Claude Code、Codex、OpenCode、Hermes Agent 或 Antigravity CLI 的匹配规则处理，只保留一个活动服务器。
4. 安装插件后，重启客户端或打开新会话。
5. 如果从图形界面启动的客户端找不到手动配置的命令，请运行 `command -v memtomem-server`，并在配置中使用该可执行文件的绝对路径。
6. 如果数据库路径或命名空间不同，请继续查看[故障排查](/zh-cn/guides/troubleshooting/)。

安装客户端插件不会为项目建立索引、导入内置记忆、监视文件或保存完整对话。这些显式操作请参阅[为已有内容建立索引和导入](/zh-cn/ltm/index-and-import/)。

<a id="next"></a>
## 下一步

- [跨会话记忆](/zh-cn/ltm/memory-persistence/)
- [为已有内容建立索引和导入](/zh-cn/ltm/index-and-import/)
- [LTM MCP 工具](/zh-cn/ltm/mcp-tools/)
- [LTM 运维与 API](/zh-cn/ltm/operations/)
