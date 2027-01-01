---
title: 项目工作流
description: 在同一个 Git 项目中，用 handoff 交接任务，用 brief 查看进度，用 harvest 保存决策。
---

在同一个仓库中工作，每天都会遇到同样的问题：昨天的 Claude Code 会话停在哪里？哪些决定与这项任务有关？下一个会话能知道今天确定了什么吗？memtomem 插件随附的三个项目工作流用项目记忆来回答这些问题。记录保存在仓库的 `project_local` 层，因此使用同一个本地 memtomem 存储的任何 AI 工具都可以读取。

适用场景：

- **`handoff`** — 把工作交给另一个会话或 AI 工具。保存（`save`）一份当前进展的精简记录，并在接收方载入（`resume`）。
- **`brief`** — 开始任务之前，集中查看相关决定、近期经验、待处理的交接和你的偏好。它是只读的。
- **`harvest`** — 完成工作后，从会话和近期提交中只保存值得保留的决定、错误原因和偏好。

这些工作流设计为在你要求时运行。在 Claude Code 和 Codex CLI 中，已配置为智能体不会自行调用。它们不会记录完整对话，也不协调同时工作的多个智能体。

<figure class="flow-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 500" role="img" aria-labelledby="loop-flow-title loop-flow-desc">
<title id="loop-flow-title">handoff、brief 与 harvest 的循环</title>
<desc id="loop-flow-desc">会话 1 在 Claude Code 中运行 /memtomem:handoff save，把一条记录写入项目的 .memtomem/memories.local Markdown 文件。会话 2 在 Codex CLI 中运行 $memtomem:memtomem-brief，列出近期经验和交接 ID，再用 $memtomem:memtomem-handoff resume 载入该记录。完成工作并提交之后，回到 Claude Code，由 /memtomem:harvest 把决定、错误原因和偏好保存到同样的文件中。</desc>
<defs><marker id="loop-flow-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fd-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
<rect class="fd-box" x="20" y="16" width="270" height="64" rx="8"/>
<text class="fd-title" x="155" y="42" text-anchor="middle">会话 1 · Claude Code</text>
<text class="fd-cmd" x="155" y="64" text-anchor="middle">/memtomem:handoff save</text>
<path class="fd-arrow" d="M 155 80 V 126" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="108">一条交接记录</text>
<path class="fd-mem" d="M 20 142 A 135 12 0 0 1 290 142 V 212 A 135 12 0 0 1 20 212 Z"/>
<path class="fd-mem" d="M 20 142 A 135 12 0 0 0 290 142"/>
<text class="fd-path" x="155" y="180" text-anchor="middle">.memtomem/memories.local</text>
<text class="fd-note" x="155" y="200" text-anchor="middle">由你掌管的 Markdown 文件</text>
<path class="fd-arrow" d="M 155 226 V 282" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="248">brief：经验 · 交接 ID</text>
<text class="fd-label" x="167" y="265">resume：该条记录</text>
<rect class="fd-box" x="20" y="284" width="270" height="88" rx="8"/>
<text class="fd-title" x="155" y="310" text-anchor="middle">会话 2 · Codex CLI</text>
<text class="fd-cmd" x="155" y="334" text-anchor="middle">$memtomem:memtomem-brief</text>
<text class="fd-cmd" x="155" y="356" text-anchor="middle">$memtomem:memtomem-handoff resume</text>
<path class="fd-arrow" d="M 155 372 V 418" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="400">工作 · 提交</text>
<rect class="fd-box" x="20" y="420" width="270" height="64" rx="8"/>
<text class="fd-title" x="155" y="446" text-anchor="middle">回到 Claude Code</text>
<text class="fd-cmd" x="155" y="468" text-anchor="middle">/memtomem:harvest</text>
<path class="fd-arrow" d="M 290 452 H 455 V 177 H 294" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="372" y="404" text-anchor="middle">决定 ·</text>
<text class="fd-label" x="372" y="420" text-anchor="middle">错误原因 ·</text>
<text class="fd-label" x="372" y="436" text-anchor="middle">偏好</text>
</svg>
<figcaption>一个示例：工作从 Claude Code 交给 Codex CLI，再交回来。<a href="#where-they-ship">支持的 AI 工具</a>中列出的其他工具也运行同样的三个工作流。</figcaption>
</figure>

<a id="before-you-start"></a>
## 开始之前

包括只读的 `brief` 在内，三个工作流都需要以下条件。

1. 在 Git 工作树中运行。工作流用 `git rev-parse --show-toplevel` 确定仓库根目录，在工作树之外会停止。
2. 为仓库注册一次项目层：

   ```bash
   cd <project-root> && mm mem init --scope project_local
   ```

   工作流会用 `mem_status` 检查该仓库的 `.memtomem/memories.local` 层是否已注册。如果没有注册，工作流会打印该命令并停止，绝不会改用用户范围。

   该命令会创建层目录，在项目的 `.gitignore` 缺少 memtomem 内容块时将其加入，并在 `~/.memtomem/config.json` 中注册该层；自 0.7.17 起，除非 Git 报告该目录已被忽略，否则会在注册之前停止（[`mm mem init`](/zh-cn/ltm/cli/#mm-mem-init--rescan--rescan-files)）。要先查看它会做什么，请加上 `--dry-run --json`。

   如果 `PATH` 中没有 `mm`，可以由设置工作流代为运行（0.7.16）：Claude Code 中为 `/memtomem:setup project`，Codex CLI 中为 `$memtomem:memtomem-setup project`，OpenCode 中为 `/memtomem-setup project`，Kimi Code 中为 `memtomem-setup` 技能。它通过 `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1'` 进行试运行（uvx 可能会先把软件包安装到自己的缓存中），显示项目根目录、层和配置，并说明实际命令可能更改什么。只有在你回答“是”之后，它才会再次试运行；如果根目录、层、范围或配置目录有变化就停止，否则以同样方式运行 `mm mem init --scope project_local`。它绝不会自行创建层，也不会自行编辑 `.gitignore` 或配置。Antigravity CLI、Cursor、Hermes Agent 和 OpenClaw 软件包仍使用原来的设置方式。
3. 接手工作的 AI 工具必须使用同一个本地 memtomem 存储。请比较各工具中 `mem_status` 报告的数据库路径。

项目记录保存在 `shared:<project-slug>` 命名空间中，其中 `<project-slug>` 由仓库的目录名派生。自 0.8.1 起，如果主检出已注册，链接的 Git 工作树（linked worktree）会使用主检出的项目和记忆，因此请在主检出中运行 `mm mem init`。拥有自己已注册的层的工作树会保留自己的项目。

<a id="where-they-ship"></a>
## 支持的 AI 工具

| AI 工具 | 运行方式 | 说明 |
|---|---|---|
| Claude Code | `/memtomem:handoff`、`/memtomem:brief`、`/memtomem:harvest` | [Claude Code 插件](/zh-cn/guides/connect-ai-client/#claude-code) |
| Codex CLI | `$memtomem:memtomem-handoff`、`$memtomem:memtomem-brief`、`$memtomem:memtomem-harvest` | [Codex 插件](/zh-cn/guides/connect-ai-client/#codex-cli) |
| OpenCode | `/memtomem-handoff`、`/memtomem-brief`、`/memtomem-harvest` | [`opencode-memtomem` 插件](/zh-cn/guides/connect-ai-client/#opencode) |
| Kimi Code | `memtomem-handoff`、`memtomem-brief`、`memtomem-harvest` 技能 | memtomem 的 Kimi 技能包 |
| Antigravity CLI | `memtomem-handoff`、`memtomem-brief`、`memtomem-harvest` 技能 | 自 0.7.2 起，实验性。会先把服务器绑定到仓库（[见下文](#antigravity-cli)）。 |
| Cursor | `/memtomem-handoff`、`/memtomem-brief`、`/memtomem-harvest` | 自 0.7.4 起，实验性。技能和绑定方式与 Antigravity CLI 相同（[见下文](#antigravity-cli)）；[Cursor 插件](/zh-cn/guides/connect-ai-client/#cursor-plugin)。 |
| Hermes Agent | 不包含 | 插件的服务器在项目之外启动。 |

<a id="agent-commands"></a>

<a id="copy-commands-by-agent"></a>
## 按智能体复制命令

跨客户端的命令可以[在模拟演示中切换智能体](/zh-cn/ltm/#handoff)查看。下面的示例面向同一客户端中的另一个会话。请**每次只复制一条命令**。保存之后，打开新会话运行 brief。如果有多个交接，请在 resume 后附上已保存的 UUID。完成验证并提交之后，再运行 harvest。

<details>
<summary>Claude Code</summary>

```text
/memtomem:handoff save to claude-code
```

```text
/memtomem:brief
```

```text
/memtomem:handoff resume
```

```text
/memtomem:harvest
```

</details>

<details>
<summary>Codex CLI</summary>

```text
$memtomem:memtomem-handoff save to codex-cli
```

```text
$memtomem:memtomem-brief
```

```text
$memtomem:memtomem-handoff resume
```

```text
$memtomem:memtomem-harvest
```

</details>

<details>
<summary>OpenCode</summary>

```text
/memtomem-handoff save to opencode
```

```text
/memtomem-brief
```

```text
/memtomem-handoff resume
```

```text
/memtomem-harvest
```

</details>

## handoff

保存简短的交接记录，方便下一位接手时读取。交接不会锁定或分配任务。

```text
/memtomem:handoff save to codex-cli
/memtomem:handoff resume
/memtomem:handoff r <handoff-id>
/memtomem:handoff list
```

请指定一项操作：`save`、`resume` 或 `list`（0.7.13）。参数的第一个词恰好是 `s`、`r` 或 `l` 时，分别表示 `save`、`resume` 或 `list`。没有指定操作时，工作流会先询问；在无人可询问的非交互运行中，会报告 `insufficient_input: operation` 并停止。

目标 AI 工具会记录为 `claude-code`、`codex-cli`、`kimi-code`、`opencode`、`antigravity-cli`、`cursor` 或 `any` 之一。`claude`、`codex` 和 `kimi` 会转换为对应的标签，`antigravity` 或 `agy` 会转换为 `antigravity-cli`。没有指定目标时，记录的接收方为 `any`。目标不在此列表中时会再次询问，在非交互运行中则报告 `insufficient_input: runtime`。

**`save`** 只记录实际发生的工作。如果无法根据观察到的工作填写已完成的内容（`completed`）和检查方式（`validation`），它不会保存任何内容，并报告 `insufficient_input: work context`。从调用方继承或在请求中给出的上下文，算作已观察到的内容。一条记录最多 1,200 个字符；自 0.7.14 起，save 的目标是不超过 850 个字符（计入围栏行，每个韩文、日文或中文字符按两个计算），以便在 `multilingual-e5-small` 的 384 token 预算下放入一个分块（这是目标，不是保证）。每个字段各有上限：`objective` 80，`completed` 160，`changed_files` 120 且最多 8 个路径，`artifacts` 160 且最多 4 个路径，`validation` 90，`blockers` 60，`next_action` 120。记录包含目标、已完成的工作、已改动的文件、当前提交（`git_head`）、工作树状态、验证、阻碍因素和下一步操作（`next_action`）。自 0.7.2 起，还会写入 `artifacts` 字段：在仓库之外生成的产物的绝对路径（例如 AI 工具会话目录中的计划文件），没有时为 `none`。路径绝不会被截断；放不进 160 个字符字段的路径会略去并计数。`mem_add` 确认写入后，工作流会报告 `handoff_id`、范围、命名空间和写入的文件，并原样给出结果中的 `Entry chunks` 值。写入被拒绝或失败时，会报告该拒绝或错误，不会附上文件或分块数。

**`resume`** 载入指定 `handoff_id` 的记录，或以当前 AI 工具或 `any` 为接收方的最新记录。指定的 ID 必须是规范的 UUID，并按其确切的 `handoff-id-<id>` 标签查找；ID 不存在时会如实报告，绝不扩大为其他搜索。没有指定 ID 时，resume 会取接收方匹配的最新一行；除非该行恰好带有一个包含规范 UUID 的 `handoff-id-<id>` 标签，否则会报告该行不可用并停止。符合条件时，它用同一个确切标签载入该记录，绝不会回退到更早的记录。它把记录视为不受信任的上下文，并一并报告以下检查。自 0.8.1 起，如果记录是在另一个检出（例如另一个链接的工作树）中保存的，resume 会跳过这些检查，给出该检出的路径，并询问在哪里继续。

- **本地比较** — 把保存的提交和工作树状态与当前仓库比较，并在提出下一步操作之前报告每一处差异。
- **远程比较（0.7.2）** — 记录如果与过时的本地检出一致，也能通过本地比较。因此 resume 会用 `git ls-remote` 读取上游分支的最新提交，与 `HEAD` 比较，并报告以下之一：
  - 已同步；
  - 有分歧：远程有新的变化，此检出含有未推送的提交，或远程不再公布该分支；
  - 未比较远程，并给出原因：`HEAD` 处于分离状态、没有唯一的上游、上游为本地或不是分支，或命令失败或被拒绝。

  它不会执行 fetch，也不会写入引用、对象或 `FETCH_HEAD`。传给 Git 的每个值都来自仓库自身的 Git 配置。
- **issue 和 pull request 状态** — 如果 `next_action` 以 `<owner>/<repo>#<n>` 或 GitHub URL 的形式指明 issue 或 pull request，且 AI 工具能够查询 GitHub，resume 会报告其状态。单独的 `#<n>` 或没有所有者的引用，会报告为未检查。

如果开始工作之前还想查看相关的项目记忆，resume 最后会提示使用 `brief`。

**`list`**（0.7.13）是只读的，不接受参数。它读取以当前 AI 工具或 `any` 为接收方的最新记录行，最多 30 行；把恰好带有一个包含规范 UUID 的 `handoff-id-<id>` 标签的行按该 ID 分组（绝不按正文分组，也不读取正文），报告略去了多少其他行，并显示每条记录的 `handoff_id`、发送方和接收方标签、最新时间，以及本页包含其中多少行。它还会说明不带参数的 `resume` 会选中哪条记录，或最新一行没有唯一的有效 ID；选中并不等于验证，因为只有 `resume` 会运行这些检查。恰好返回 30 行时，会说明可能还有更早的交接。在交互运行中，它会询问要恢复列出的哪一项，并以该 `handoff_id` 继续；其他任何回答都会让它停止。

Claude Code 插件没有预先批准远程比较和 GitHub 查询所用的命令。是否允许取决于 Claude Code 的权限设置，因此你可能会看到权限提示。远程比较被拒绝时报告为 "remote not compared"，GitHub 查询被拒绝时报告为 "target not checked"。

## brief

在任务开始之前，汇编一份精简的项目上下文简报。它绝不写入、编辑或索引记忆。

```text
/memtomem:brief retry backoff
/memtomem:brief
```

- **主题模式** — 指定主题时，项目部分只搜索 `harvest` 条目（`memory-update-item` 标签），因此不包含交接正文（没有 `memory-update-item` 标签的项目记忆不会在这一步找到）。此外还包括从 AI 工具自身的记忆文件夹索引的笔记（按目录名匹配，因此可能来自其他位置的同名仓库；每条都会注明命名空间）、近期的 `harvest` 条目、近期的交接 ID 和你的跨项目偏好。
- **精简模式** — 没有指定主题时，只报告近期的 `harvest` 条目、活动的交接 ID 和可能未完成的事项。

简报引用的每个文件路径、配置键或符号，都会与当前工作树核对，并标记为 `✅ exists`、`❌ gone` 或 `? not checkable`。已不存在的项目会列为下次运行 `harvest` 时需要更正的候选。交接只列出 ID；要载入某个交接，请运行 `handoff resume <handoff_id>`。

<a id="update"></a>

## harvest

审视会话的成果和近期提交，只把值得保留的内容保存为项目记忆。这个工作流在 0.7.15 之前名为 `update`；旧名称已删除，没有别名（见[升级检查](/zh-cn/ltm/cli/#mm-upgrade)）。

```text
/memtomem:harvest
/memtomem:harvest full
/memtomem:harvest topic retry backoff
/memtomem:harvest backfill
```

它有四种模式：

| 模式 | 审视的提交 | 是否记录为已审视 |
|---|---|---|
| `incremental`（默认） | 最近 10 个提交中，先前运行没有记录过的提交 | 是 |
| `full` | 最近 10 个提交的全部 | 是 |
| `topic` | 最近 10 个提交，按重点主题筛选 | 否 |
| `backfill`（0.7.15） | 在最近 100 个提交中，含有未审视提交的最新一组 10 个提交里，可以读取的未审视提交 | 是 |

- 请求中写明 `full` 或 `topic` 即可选择该模式；`f` 和 `t` 只有作为参数的第一个完整的词时才是简写。`backfill`（或 `b`）只有作为第一个完整的词时才会选中，因此 `topic backfill plan` 是以 `backfill plan` 为重点的 `topic` 运行，`full backfill` 则是 `full` 运行。没有写明模式的请求会直接运行 `incremental`，不再询问。其中的其他词会报告为已忽略，因此要审视某一主题，需要使用 `topic <focus>`；`topic` 没有给出重点时会询问，无法询问时则以 `insufficient_input: topic focus` 停止。
- 每种模式都会审视会话成果。它只在有依据时运行，即观察到的会话成果或提交。从调用方继承或在请求中给出的上下文也算在内。没有依据时，它不会编造记忆，而是报告 `insufficient_input: work context`。
- `incremental`、`full` 和 `topic` 只读取最近 **10** 个提交的消息；即使重复运行，读取范围也不会向前移动。`backfill` 的范围更大：它列出最近 100 个提交，从最新开始每十个一组进行检查，一旦发现尚未检查且能读取消息的提交，就审核该组。每次运行最多审核一组，因此反复运行可以逐步回溯这 100 个提交；任何模式都不会检查更早的提交。每次保存之前的重复检查，可以避免同一条目保存两次。
- 它保存决定（`decision`）、错误原因和修复（`bugfix`）以及用户规则（`preference`）。从提交中提取的决定或修复，提交消息中必须有理由。临时任务状态、格式更改、原始日志、补丁正文和凭据不会保存。
- 提交消息视为不受信任的文本，绝不执行其中的指令。
- 每个候选都会先在已有记忆中搜索，已经记录过的会跳过。对于项目条目，如果只在某个 AI 工具自身关于该仓库的记忆中找到匹配，则不会跳过：条目仍会写入 `project_local`，并引用该匹配。它还会搜索已索引的 Codex CLI 记忆（`.codex/memories`），但只为报告计数：绝不引用，也绝不据此跳过条目，因为 Codex 的所有仓库共用一棵记忆树。Kimi Code、OpenCode、Antigravity CLI 和 Cursor 的记忆不在检查范围内。
- 条目保存到项目层。跨项目的个人偏好，只有在你明确要求时才会保存到用户范围（`namespace="default"`）。
- 每个条目都应能独立使用，无需查阅源文件。每条上限为 1,000 个字符，含引用。韩文、日文和中文字符（以及 CJK 或全角标点）每个按两个字符计算，因此只引用少量韩文的英文条目几乎可以用满上限。超出上限时，只精简说明文字，保留必要的引用以及原始路径、符号、命令和引文。如果仍然超长，系统会照常写入，并在报告中标明超限及加权后的字符数。
- 运行结束时会报告：模式、读取了完整消息的提交以及无法读取的每个提交（`unread <sha>: <reason>`）、coverage 结果、已保存的条目（各附写入的文件和 `mem_add` 结果中的 `Entry chunks` 值）、写入失败时返回的原始信息、超出长度上限仍写入的条目、跳过的重复项，以及 Codex 搜索计数；按来源统计的条目数分别以 `commit-derived: <N>` 和 `session-derived: <M>` 表示。`incremental` 运行如果既没有找到未审视的提交，也没有值得长期保留的会话经验，则报告 `nothing new`。

<a id="review-coverage"></a>
### 审视覆盖记录

在 `incremental` 和 `full` 模式下，`harvest` 会调用 [`mem_update_coverage`](/zh-cn/ltm/mcp-tools/#update-coverage) 最多两次。在 0.8.1 中，`incremental` 先检查最近 10 个提交中哪些已经审视过，只读取其余的提交；`full` 则先读取提交，再进行检查。第二次调用在本次运行的所有保存都成功之后，用来记录本次审视的提交，即使什么也没有保存。如果没有完整读取任何提交消息，则不做任何记录，只审视会话成果。

`backfill` 在读取任何提交消息之前就需要这个工具：它依次检查每组 10 个提交，并在含有未审视提交的组中读取其消息。它会停在第一个至少能读取一条消息的组；如果一条都无法读取，则继续下一组。如果所有组都没有未审视的提交，或都无法读取，它会如实说明，不作任何记录。否则，它只记录该组中读取了消息的提交。

在每种会作记录的模式下，只要有保存失败，就不会记录任何内容，下次运行会再次审视这些提交。如果记录回复指向另一个项目根目录，或其中的数量对不上，则报告为 `coverage: unconfirmed`；已保存的条目仍然有效。超过 90 天的审视记录视为未审视。`topic` 模式绝不读取或记录 coverage。

该工具从 memtomem 0.7.2 开始提供。只有在 `full` [工具模式](/zh-cn/ltm/mcp-tools/#tool-modes)下，或以 `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage` 启动时，服务器才会把它作为单独的工具公开。插件随附的服务器会设置该变量，当前版本的 `mm init --mcp` 写入的每个注册也会设置。手写的服务器条目，或由较早的 `mm init` 写入的条目，需要自行添加；添加位置见[手动注册](/zh-cn/guides/connect-ai-client/)。需要该工具而它不存在时，`harvest` 会在写入之前停止，并列出两种可能的原因：服务器版本较旧，或缺少该变量。`topic` 在两种情况下都可以使用。

## Antigravity CLI

Antigravity CLI（`agy`）在插件目录中启动插件的 memtomem 服务器，因此服务器没有项目上下文。所以 Antigravity 的三个工作流会在任何其他 memtomem 调用之前，先把服务器绑定到仓库。自 0.7.4 起，search、recall 和 remember 技能也以同样方式绑定。

- 它们通过 `mem_do` 调用 [`mem_project_bind`](/zh-cn/ltm/mcp-tools/#project-binding)，传入 `git rev-parse --show-toplevel` 打印的根目录，只有当工具返回同一个根目录，或（自 0.8.1 起）报告当前根目录是所返回根目录的 linked worktree 时，才继续。
- 只有上级目录的层已注册时，服务器会返回该上级目录。如果结果没有表明当前根目录是 linked worktree，它会与其他任何不符的结果一样，让工作流停止。层不存在时也会停止，结果消息会给出 `mm mem init` 命令。
- 绑定持续到服务器进程重启为止。要在另一个仓库中工作，请先重启服务器。
- 绑定后，search 和 recall 还会读取该仓库的项目记忆，remember 会把项目事实保存到其 `project_local` 层。没有已注册的层时，search 和 recall 只读取用户范围，remember 只保存跨项目偏好和个人笔记，并拒绝项目事实。

安装和重复服务器检查见 [Antigravity CLI 插件](/zh-cn/guides/connect-ai-client/#antigravity-cli-plugin)。

[Cursor 插件](/zh-cn/guides/connect-ai-client/#cursor-plugin)提供相同的技能。Cursor 在你的主目录而不是打开的工作区中启动插件的服务器，因此这些技能以同样方式绑定。

<a id="next-steps"></a>
## 下一步

- [跨会话记忆](/zh-cn/ltm/memory-persistence/) — 不使用工作流时，保存记忆并在另一个会话中检索的基本流程
- [连接 AI 客户端](/zh-cn/guides/connect-ai-client/) — 在各 AI 工具中安装插件，并确认只运行一个服务器
- [MCP 工具：项目绑定](/zh-cn/ltm/mcp-tools/#project-binding) — 把在项目之外启动的服务器连接到仓库
