---
title: Context Gateway
description: 统一管理智能体、技能和命令，并将它们同步到多个 AI 运行环境。
---

通过 Context Gateway，你可以在 Codex 和 Cursor 中使用为 Claude Code 编写的技能，也可以让多个项目共用一组命令。原件保存在 **Store**（`.memtomem/` 或用户 Store）中。用 **Push** 将它们同步到指定的运行环境。要将运行环境中的修改导回 Store，请先预览，再用 **Pull** 导入。

从 LTM 0.3.0 起，你可以跨项目和存储层移动或复制构件，批量同步多个项目，并在 Context Gateway 中编写作为同步来源的 Wiki。

<a id="what-it-solves"></a>
## 解决的问题

各 AI 运行时保存上下文的位置和格式各不相同：

| 运行时 | 运行时文件示例 |
|---|---|
| Claude Code | `.claude/agents/*.md`、`.claude/skills/*/SKILL.md`、`.claude/commands/*.md` |
| Codex CLI | `.agents/skills/*/SKILL.md`、`.codex/agents/*` |
| Antigravity CLI | `.gemini/agents/*`、`.gemini/skills/*`、`.gemini/commands/*` |
| 其他 MCP 客户端 / 框架 | 智能体定义的位置因运行时而异 |

没有规范层时，各运行时的副本会逐渐出现差异。使用 Context Gateway，只需编辑一次规范文件，再同步到各 AI 运行时的路径。

<a id="first-workflow"></a>
## 第一个工作流

在项目根目录中运行：

```bash
mm context detect --include agents,skills,commands
mm context init --include agents,skills,commands --scope project_shared --confirm-project-shared
mm context sync --include agents,skills,commands --scope project_shared
mm context diff --include agents,skills,commands --scope project_shared
```

| 命令 | 用途 |
|---|---|
| `detect` | 显示 memtomem 能看到的已有运行时文件 |
| `init` | 在 `.memtomem/` 下创建规范文件 |
| `sync` | 根据 `.memtomem/context.md` 重新生成 `CLAUDE.md` 等现有的指令文件。使用 `--include` 时，改为把指定的类型 Push 到各运行时路径。对于智能体、技能和命令，可用 `--runtime` 限定目标 |
| `diff` | 显示规范副本与运行时副本是否仍然一致 |

移动/复制、多项目和版本等全部命令，见 [CLI 参考](/zh-cn/ltm/cli/)。如果项目条目是符号链接或目录联接（例如链接形式的 `.claude` 或 `.claude/skills`），无论指向哪里，`mm context sync`、`mm mem init` 和 Web UI 的项目范围同步都不会通过它写入：项目范围的同步会打印 `<entry> is a symbolic link or junction inside the project`，跳过该运行时，完成其余运行时，然后以 1 退出。设置同步是例外：它仍会跟随链接形式的 `.claude`，并在写入项目之外前询问。如果项目有意使用这种链接，需要把它换成普通目录或文件。

<a id="canonical-tiers"></a>
## 规范层

Context Gateway 使用与记忆写入相同的三个层。UI 显示易读的标签（User / Project (shared) / Project (local)），下表中的范围值是 CLI 参数值：

| 层（CLI 范围） | UI 标签 | 规范文件位置 | 适用场景 |
|---|---|---|---|
| `user` | User | `~/.memtomem/<artifact>/...` | 在多个项目中复用的个人智能体、技能和命令 |
| `project_shared` | Project (shared) | `<project>/.memtomem/<artifact>/...` | 提交到 git、由团队共享的项目上下文 |
| `project_local` | Project (local) | `<project>/.memtomem/<artifact>.local/...` | 某个检出副本中的私人草稿 |

`user` 层是在多个项目中复用的个人库，文件位于你的主目录。在 Web UI 中，如果 User Store 的操作会写入项目之外，会打开 "Write outside the project?" 对话框，列出确切路径，并且只在批准后写入。CLI 对用户层没有这样的对话框：`mm context sync` 在把设置文件写到项目之外前会询问，`--yes` 会跳过该询问。`mm context init` 和 `mm context sync` 写入用户层的智能体、技能和命令时不会询问。

`project_local` 的规范文件会被 git 忽略，不会同步到运行时的智能体/技能/命令路径。

`project_shared` 由 git 跟踪，因此不要把密钥放在其中。在 0.3.0 中，检测到密钥时，同步和传输会强制拒绝写入 `project_shared`，也不能用 `--force` 覆盖（因为 git 历史是永久的）。`user` 和 `project_local` 层允许在审核后覆盖，而 `project_shared` 在任何情况下都会拒绝。设置同步更为严格：无论目标是哪一层，规范文件 `.memtomem/settings.json` 都由 git 跟踪，因此含有凭据的规范文件在任何层都会被拒绝，且不能使用 `--force-unsafe`。请从规范文件中删除密钥，然后再次运行 `mm context sync --include=settings`。

<a id="common-recipes"></a>
## 常用操作

<a id="share-a-project-agent-with-the-team"></a>
### 与团队共享项目智能体

```bash
mm context init --include agents --scope project_shared --confirm-project-shared
mm context sync --include agents --scope project_shared
```

审核后，请提交生成的 `.memtomem/agents/` 文件。

<a id="keep-a-personal-skill-across-projects"></a>
### 在多个项目中使用个人技能

```bash
mm context init --include skills --scope user
mm context sync --include skills --scope user
```

这会把规范技能写入 `~/.memtomem/skills/`，并同步到受支持的用户级运行时路径。

<a id="draft-locally-before-sharing"></a>
### 共享之前先在本地起草

```bash
mm context init --include agents --scope project_local
mm context diff --include agents --scope project_local
```

`project_local` 的规范文件会被 git 忽略，不会同步到运行时路径。草稿准备好后，请用 `mm context move` 移到 `project_shared`，然后运行 `mm context sync --include agents --scope project_shared`。

<a id="pull-existing-runtime-files-into-the-store"></a>
### 把已有的运行时文件 Pull 到 Store

如果已经直接在运行时中编写了智能体或技能，请把它 Pull 到 Store。单个构件的 Pull 默认先预览，并允许选择来源运行时：

```bash
mm context detect --include agents,skills
mm context pull skills reviewer --from claude
mm context pull skills reviewer --from claude --diff
mm context pull skills reviewer --from claude --scope project_shared --apply
```

把 Pull 应用到 `project_shared` 时会要求确认。在非交互运行中，请传入 `--confirm-project-shared`，因为仅传入 `--yes` 会被拒绝。

如果 Store 中已有该构件，请加上 `--overwrite`；memtomem 会在替换之前，把当前的 Store 内容作为快照存入其版本历史。提交之前，请审核生成的文件。初次查找时仍可使用按类别的批量 Pull 和 `mm context init`，但当多个运行时包含同一构件时，指定名称的 Pull 最为明确。

<a id="move-or-copy-across-projects-and-tiers"></a>
## 跨项目和层移动或复制

0.3.0 在单向模型之外增加了传输引擎，可以在层之间或项目之间移动、复制单个规范构件（`agents` / `commands` / `skills`）：

```bash
# Move one skill to the user tier (source is cleaned up)
mm context move skills my-skill --to user

# Copy to another project (source untouched, can be renamed)
mm context copy agents reviewer --to-project <project> --as reviewer-v2
```

- `move` 会移走来源，并清理其过时的运行时副本。
- `copy` 绝不改动来源，并可以用 `--as` 为副本改名。
- 每次传输默认只做试运行预览，传入 `--apply` 才会执行。
- 目标位置有冲突时始终拒绝，不能用 `--force` 绕过。
- 目标为 `project_shared` 的传输会运行密钥扫描，并在执行时要求确认。在非交互运行中，请传入 `--confirm-project-shared`，因为仅传入 `--yes` 会被拒绝。
- 每次成功传输到 `user` 或 `project_shared` 后，都会打印接下来要运行的 `mm context sync` 命令。

自 0.7.9 起，Context Gateway 的写入操作（`init`、`generate`、`sync`、`pull`、`copy` / `move`、迁移和 `version`）不再通过 MCP 提供，避免以工具参数代替终端中的确认；请用 `mm context` 运行（Web UI 保留其已有路由对应的操作）。只读的 `context_detect`、`context_diff` 和 `context_compose` 仍可通过 MCP 使用。

<a id="carry-an-artifact-to-another-machine"></a>
## 把构件带到另一台机器

`mm context export` 把一个规范构件打包成可移植的包，即一个不含绝对路径和主机名的 JSON 文件；`mm context import` 则把包放入规范的 Store。这一对命令适合把构件交给同事；如果文件已经在这台机器上，请改用 `mm context pull` 或 `mm context init`。

```bash
mm context export skills deploy-check --out deploy-check.json
mm context import deploy-check.json --to user            # preview (the default)
mm context import deploy-check.json --to user --apply    # write
```

导入时，系统会将包视为外部输入，逐项扫描所有内容。你必须用 `--to` 指定目标存储层，包本身不能决定写入位置。文件一旦交给他人就无法收回，因此从任何存储层导出时，只要检测到密钥就会停止导出，也无法用参数跳过检查。导入时，`--force-unsafe-import` 可以在审核后把形似密钥的值放入 `user` 或 `project_local`；目标为 `project_shared` 时，无论是否带有该参数，都会拒绝形似密钥的值。

<a id="manage-multiple-projects"></a>
## 管理多个项目

注册多个项目后，可以批量同步共享的构件，或一次检查所有项目的差异。所有多项目操作都针对 `project_shared` 层：

```bash
mm context projects list
mm context projects add <path>
mm context projects pause <selector>
mm context projects resume <selector>

# Bulk-sync every eligible project (one lock window)
mm context sync --include agents,skills,commands --all-projects

# Read-only check of which projects drifted
mm context status --all-projects
```

已暂停的项目和未加入同步的项目会跳过。一个项目失败不会中止整个批次。在 Web UI 中，让项目加入同步显示为 **Activate**（"Project activated for sync"）。

<a id="mcp-server-definitions"></a>
## MCP 服务器定义

除了智能体、技能和命令，Context Gateway 还管理 MCP 服务器定义。请把规范定义放在 `.memtomem/mcp-servers/<name>.json`，再同步到项目的 `.mcp.json`：

```bash
# Sync canonical MCP server definitions into .mcp.json (opt-in)
mm context sync --include=mcp-servers

# Copy a definition to another project
mm context copy mcp-servers <name> --to-project <project>
```

`mcp-servers` 同步需要自行启用（单独运行 `mm context sync` 绝不会改动 `.mcp.json`）。同样的密钥安全检查也适用，因此请用 `${VAR}` 引用密钥，不要直接写在 `env` 块中。v1 只支持 `project_shared` 层的 stdio 服务器。

<a id="version-snapshots"></a>
## 版本快照

智能体和命令可以带有版本历史和可移动的标签（production / staging 等）：

```bash
mm context version create agents reviewer --note "initial version"
mm context version promote agents reviewer --label production
mm context version list agents reviewer
```

可以把同步配置为使用标签所指向的版本。完整参数列表见 [CLI 参考](/zh-cn/ltm/cli/)。

<a id="canonical-wiki"></a>
## 规范 wiki

在主机全局的 wiki（`~/.memtomem-wiki/`）中编写一次可复用的构件，再用 `mm context install` 安装到项目中。每个构件都作为独立的 git 提交保存，`remote`/`push`/`pull` 可以备份并在设备之间同步：

```bash
mm wiki init
mm wiki skill commit my-skill --canonical
mm wiki remote <url>
mm wiki push
```

也可以在浏览器中编辑；已保存但未提交的编辑会在导航中以徽标标出。

<a id="conversion-loss-handling"></a>
## 处理转换损失

目标运行时无法准确表示某个字段时，memtomem 会对损失分级：

| 严重程度 | 行为 |
|---|---|
| `ignore` | 字段不受支持，跳过 |
| `warn` | 继续，但打印警告 |
| `error` | 中止转换 |

## Web UI

```bash
mm web --open
```

Web UI 在 **Gateway** 下提供 Context Gateway，包括 Overview、Projects、Skills、Commands、Subagents、MCP Servers、Hooks 和 Wiki。各行使用与 CLI 相同的 Store 模型：

- **Push** 在确认后，把 Store 副本发送到一个或多个运行时。
- **Pull** 在运行时副本进入 Store 之前先行预览；候选有冲突时，需要显式选择来源。

详细列表中始终显示项目和层的筛选、目标运行时、差异状态以及多项目的启用状态。Pull 之后，请以 Store 为准：在 Store 中编辑，再把审核过的版本 Push 回去。

<a id="next"></a>
## 下一步

- [CLI 参考](/zh-cn/ltm/cli/) — `mm context` 和 `mm wiki` 的完整命令列表
- [MCP 工具](/zh-cn/ltm/mcp-tools/) — 通过 `mem_do` 使用的只读 context 操作
- [多智能体协作](/zh-cn/ltm/multi-agent/) — 面向多个智能体的记忆命名空间
