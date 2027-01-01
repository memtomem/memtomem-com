---
title: LTM MCP 工具
description: memtomem 如何向 MCP 客户端提供记忆功能。
---

memtomem 通过 MCP 工具提供 LTM 功能。初次使用时，建议保留默认的 `core` 模式。智能体可以直接调用列表中的常用工具，其他操作则通过 `mem_do` 执行。

<a id="tool-modes"></a>
## 工具模式

在 MCP 客户端配置中用 `MEMTOMEM_TOOL_MODE` 设置模式。

| 模式 | 公开的工具 | 适用情况 |
|---|---|---|
| `core`（默认） | 共 9 个，包括 `mem_do` | 适合大多数智能体的默认选择 |
| `standard` | 39 个，包括 `mem_do` | 希望直接看到常用的管理工具 |
| `full` | 当前的 98 个工具 | 用于调试、编写文档，或客户端能很好地处理较长的工具列表 |

下面的示例适用于只注册 MCP 的手动连接。如果客户端插件已经提供 memtomem，请先在[连接 AI 客户端](/zh-cn/guides/connect-ai-client/)中查看该客户端的并存规则，再添加此条目。

示例：

```json
{
  "mcpServers": {
    "memtomem": {
      "command": "memtomem-server",
      "env": { "MEMTOMEM_TOOL_MODE": "core" }
    }
  }
}
```

要在所选模式之外单独公开某个已注册的工具，请列在 `MEMTOMEM_EXTRA_TOOLS` 中（以逗号分隔），例如 `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`。请在启动服务器的环境中设置；服务器在启动时读取它，因此更改后需要重启服务器。服务器没有注册的名称会记录到日志并忽略。插件随附的服务器和 `mm init --mcp` 写入的每个注册，都会为 [`harvest` 工作流](/zh-cn/ltm/project-workflows/#review-coverage)设置 `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`；为运行该工作流的客户端手写注册时，也需要同样的设置。

<a id="core-mode"></a>
## Core 模式

在 `core` 模式下，智能体会看到日常记忆工作所需的工具：

| 工具 | 用途 |
|---|---|
| `mem_status` | 检查服务器、存储、嵌入和索引的状态 |
| `mem_stats` | 返回索引统计 |
| `mem_add` | 保存新记忆 |
| `mem_search` | 对已索引的记忆进行混合检索（自 0.7.8 起支持可选的 `deadline_ms` 服务器处理时间预算） |
| `mem_recall` | 浏览近期或按日期筛选的记忆 |
| `mem_index` | 为文件或目录建立索引 |
| `mem_list` | 列出已索引的记忆/来源，每页 `limit` 条（1–500，默认 50）。要查看下一页，请传入上一页 "More:" 行中的 `cursor`。 |
| `mem_read` | 读取已索引的源文件 |
| `mem_do` | 按名称路由所有非 Core 操作 |

请用自然语言告诉智能体你想做什么，它通常会选用合适的 Core 工具。

## `mem_do`

`mem_do` 可以访问其余所有操作。它接受 `action` 和可选的 `params`。

```text
mem_do(action="help")
mem_do(action="help", params={"category": "context"})
mem_do(action="help", params={"action": "dedup_scan"})
mem_do(action="schedule_list")
mem_do(action="context_diff", params={"scope": "project_shared"})
mem_do(action="version")
```

在 MCP 客户端中使用 `mem_do(action="help")`，可以查看已安装版本的操作目录。help 接受 `category`（整个类别及其使用说明）或 `action`（单个操作的参数）之一；其他键都会被拒绝。

v0.8.1 的注册表包含当前的 98 个工具和 96 个 `mem_do` 操作。0.8.1 新增 `mem_why`（[`mm why`](/zh-cn/ltm/cli/#mm-why-question)）、`mem_verify_code`（[`mm memory verify`](/zh-cn/ltm/cli/#mm-memory-verify)）和 `surface` 操作。`surface` 供客户端钩子使用，没有单独的工具。0.8.0 新增 `mem_entity_graph`（[实体图](#entity-graph)）。0.7.16 新增 `collection_list` 和 `collection_search` 操作，0.7.15 新增 `mem_decision_record`，0.7.11 新增 `mem_dedup_remove`，0.7.9 从 MCP 中移除了九个 Context Gateway 写入工具（请改用 `mm context` 运行；只读的 `context_detect`、`context_diff` 和 `context_compose` 仍然保留），0.7.8 新增 `hermes_mirror_apply` 操作，0.7.2 新增 `mem_update_coverage`（[Update Coverage](#update-coverage)），0.7.1 新增 `mem_project_bind`（[项目绑定](#project-binding)）。Pinned Context 提供 `mem_pinned_list/get/set/delete` 和 `mem_context_compose`；先审核后保存的记忆提议提供 `mem_formation_scan` 和 `mem_candidate_propose/list/review/recover/evidence`。full 模式还包括用于确定性 Quality Lab 重放的 `mem_quality_replay`。对于以显式路径索引、且不在受管理的记忆根目录、已注册的项目层和 `~/.memtomem/uploads` 任何一处之内的分块，按 ID 的 `edit` 和 `delete` 会以 `source_unmanaged` 拒绝（0.7.9）。

`mem_do(action="version")` 返回服务器版本、功能表，以及不含密钥的 `runtime_profile`，其中说明实际生效的嵌入/重排序运行时和缺少的可选依赖。

`mem_candidate_propose` 创建的是经过隐私扫描的待审核条目，而不是持久记忆。它需要 `content`、`source`、`source_ref` 和 `idempotency_key`；只有获批的候选才会进入正常的写入路径。用相同的键和相同的内容重复提交，会返回原来的待审核候选；内容不同则会被拒绝。


`mem_candidate_evidence` 把候选与调用方范围内已索引的记忆比较，不与其他待审核候选或固定上下文比较。“可能冲突”标签仅供参考，不是事实判定，也不会自动批准或拒绝。

## OpenCode

如何通过已发布的插件或手动的本地服务器在 OpenCode 中注册 memtomem，以及两者都配置时会运行哪个服务器，见[连接 AI 客户端](/zh-cn/guides/connect-ai-client/#opencode)。有两点会影响工具的公开：

- 已发布的插件以 `core` 模式启动服务器，并默认拒绝 `memtomem_mem_do`，因此经由 `mem_do` 的操作需要先更改权限。见[插件权限](/zh-cn/guides/connect-ai-client/#opencode)。
- 对于手动服务器，请在 `opencode.json` 的 `mcp` 下，于其条目的 `environment` 键中设置 `MEMTOMEM_TOOL_MODE`。OpenCode 使用的是 `environment`，而不是 `env`。

<a id="common-actions"></a>
## 常用操作

| 类别 | 示例 |
|---|---|
| `namespace` | `ns_list`, `ns_set`, `ns_assign`, `ns_update`, `ns_rename`, `ns_delete` |
| `tags` | `tag_list`, `tag_rename`, `tag_merge`, `tag_delete`, `auto_tag` |
| `sessions` | `session_start`, `session_end`, `session_list`, `project_bind` |
| `scratch` | `scratch_set`, `scratch_get`, `scratch_promote` |
| `context`、`pinned` | `context_detect`、`context_diff`（`context`）；`context_compose`（`pinned`）。写入操作在 0.7.9 中移到了 `mm context` |
| `maintenance` | `dedup_scan`, `dedup_merge`, `dedup_remove`, `decay_scan`, `decay_expire`, `cleanup_orphans` |
| `coverage` | `update_coverage` |
| `data`, `importers` | `export`, `import` (`data`); `import_obsidian`, `import_notion`, `ingest` (`importers`) |
| `analytics` | `quality_replay`, `activity`, `timeline`, `eval`, `reflect` |
| `decisions` | `decision_record`（0.7.15）：在该项目 `project_local` 层的 `shared:<project>` 下记录一个决策点（智能体提供的选项、它的建议及理由，以及用户的选择） |
| `collections` | `collection_list`、`collection_search`（0.7.16；见[下文](#live-search-collections)） |
| `entity` | `entity_scan`、`entity_search`、`entity_graph`（0.8.0；见[下文](#entity-graph)） |

第一列是 `mem_do` help 所接受的类别名称，例如 `mem_do(action="help", params={"category": "coverage"})`。

自 0.7.10 起，`export`（`mem_export`）的 `output_file` 只接受文件名，不接受路径，并写入 `~/.memtomem/exports/`；结果会给出完整路径。文件名可以使用 ASCII 字母、数字、`.`、`_` 和 `-`（最多 64 个字符，不能以连字符开头，不能以点结尾，不能是 Windows 设备名），例如 `backup.json`。`~/backup.json` 这样的路径会被拒绝，不会导出任何内容；`exports` 目录是符号链接或目录联接时也是如此。`import` 仍接受路径，Web UI 的导出和导入没有变化。

<a id="entity-graph"></a>
## 实体图

`mem_entity_graph`（0.8.0）显示一个实体与哪些实体相连，或两个实体如何相连。同一分块同时提到两个实体时，它们就会相连。每条连接都会引用其来源分块。

```text
mem_do(action="entity_graph", params={"entity": "Redis"})
mem_do(action="entity_graph", params={"entity": "Redis", "connect_to": "Postgres"})
mem_do(action="entity_graph", params={"entity": "Redis", "neighbor_types": ["decision"], "as_of": "2026-Q3"})
```

- `entity` 是精确值，不区分大小写。如果同一个值以多种类型（`person`、`date`、`decision`、`action_item`、`technology`、`concept`）保存，请加上 `entity_type`。
- 不使用 `connect_to` 时，按连接强度从高到低列出相邻实体。`limit` 设置数量（默认 15，最多 100），`neighbor_types` 只保留指定类型。
- 使用 `connect_to` 时，返回它在两个实体之间找到的最短路径，长度不超过 `max_hops`（默认 3，最大 4）。
- `namespace`、`scope` 和 `as_of` 的规则与搜索相同，因此用 `valid_to` 标记为过期的笔记会被排除，除非 `as_of` 在其有效期内。
- 每次调用都根据实体索引计算，无需重建。如果结果提示实体覆盖不完整，请运行 `mem_do(action="entity_scan")`。

<a id="live-search-collections"></a>
## 实时搜索集合

`collection_list` 和 `collection_search`（0.7.16，类别 `collections`）从 MCP 运行 [`mm collection`](/zh-cn/ltm/cli/#mm-collection) 搜索。它们只是 `mem_do` 操作，没有单独的工具，因此 `full` 模式和 `MEMTOMEM_EXTRA_TOOLS` 都不会单独公开它们。

```text
mem_do(action="collection_list")
mem_do(action="collection_search", params={"collection": "slack", "query": "release approval"})
```

- 它们需要与 memtomem 建立本地 stdio 连接，可以是直接连接，也可以经由同一用户的共享守护进程；HTTP 或 SSE 传输会被拒绝。
- 请先用 `mm collection connect` 连接各提供商。在 macOS 和 Linux 上，还要在 MCP 服务器运行的环境中安装 `collections` 附加组件。
- 插件随附的服务器启动的是 `memtomem[onnx]`，不包含该附加组件，因此在 macOS 和 Linux 上，即使你的 `mm` CLI 已有该组件，其 `collection_search` 也会返回 `keyring_unavailable`。这时请改用 CLI 搜索集合（`mm collection search`，包含在 `[all]` 安装中）。
- 每次搜索都会把查询发送到 Notion 或 Slack，并返回最多十条匹配的 JSON；Notion 的范围规则和错误代码见 [`mm collection`](/zh-cn/ltm/cli/#mm-collection)。

<a id="duplicate-warning"></a>
## 重复警告

`mem_add` 写入笔记后，会把该次写入所创建分块的已存向量，与默认搜索可见的命名空间中的已有分块比较。`archive:*` 等系统命名空间不在其中，活动会话的命名空间也不会缩小检查范围。如果有足够接近的已有分块，结果末尾会出现 `⚠ Similar memories found:`，并列出最多三条，各附存储相似度，显示为 `(dense 0.97)`，而不是百分比。无论如何，笔记都会保存。自 0.7.2 起，该检查使用这些已存向量而不再进行搜索，因此不会再把笔记本身报告出来，并且有没有重排序器都一样。

- 复制或改写的内容，在其已存向量达到阈值时可能触发警告。分数取决于整个条目（包括标题）和嵌入模型；在跨模型校准之前，该阈值是暂定的。没有出现警告，并不表示笔记是唯一的。
- 该次写入创建的分块不在比较范围内，包括把同一文件中先前的条目与新笔记合并而成的分块。
- 内容在展开模板之后不超过 20 个字符时，以及在没有向量的存储（仅关键词）上，会跳过该检查。

要进行清理，请用 `mem_do(action="dedup_scan")` 列出候选对。每次调用按分块 ID 顺序最多扫描 `max_scan` 个分块（默认 500）。还有剩余分块时，输出的最后一行会以继续扫描所需的值结尾，例如 `continue with after="<chunk-id>"`；请把它传回，直到该行显示 `reached the end of the store`：

```text
mem_do(action="dedup_scan", params={"after": "<chunk-id>"})
```

如果同一候选池中的配对数量超过 `limit`（默认 50，最多 500），最后一行会显示省略的对数。请调高 `limit`，从同一位置重新扫描。候选池超过 500 对时，需要分多次调用才能列完；自 0.7.14 起，最后一行会给出下一个 `offset`，请与相同的 `after` 一起传入。请按照最后一行对当前候选池的要求操作（更大的 `limit` 或下一个 `offset`），直到两种提示都不再出现。然后去掉 `offset`，用下一个 `after` 继续扫描。只有当每次扫描给出相同列表时，各页才能对得上：完全相同的副本是稳定的，但在向量截断处，相似条目的配对顺序可能改变。另外，分步扫描并不等于对整个存储的一次扫描：完全相同的副本（内容哈希相同）只在同一候选池内配对，因此位于不同候选池的副本只能由近似重复搜索找到，而只支持关键词搜索的存储不会执行这种搜索。之后，请用以下两种方式之一处理已确认的重复项：

```text
mem_do(action="dedup_merge", params={"keep_id": "<chunk-id>", "delete_ids": ["<chunk-id>"], "dry_run": false})
mem_do(action="dedup_remove", params={"remove_id": "<chunk-id>", "keep_id": "<chunk-id>"})
```

- `dedup_merge` 只删除索引行。文件中仍保留文本，因此下一次索引会把它带回来。没有 `"dry_run": false` 时，它只预览合并。
- `dedup_remove`（0.7.11）从文件中删除 `remove_id` 的各行并重新索引该文件，与 `mem_delete` 对源文件存在的分块的处理相同。两个成员的文件都必须存在；要删除源文件已不存在的分块，请使用 `mem_delete(chunk_id=...)`：自 0.7.14 起，它只删除该索引行，不影响该文件的其他分块，并保留其他拒绝条件（`project_shared` 确认，以及 memtomem 不管理或配置为只读的来源）。写入之前，`dedup_remove` 会检查两个成员：各自的文件和已存行必须仍与该文件的最近一次索引回执一致，两者必须位于不同文件，且两个文件都不能有其他硬链接名称。自 0.8.1 起，它还会拒绝内容或上下文不同的一对，以及用 `--entry-files` 设置的仓库中的共享记忆。从 0.7.17 或更早版本升级后，请运行一次 `mm index <file>` 更新回执。拒绝时会指明成员和原因，不删除任何内容。普通的 `mm index <file>` 会写入该检查所需的回执；`mm index --force`、记忆写入时运行的重新索引，以及启用了 `indexing.enrich_chunk_context` 或 `indexing.auto_summarize` 的索引过程则不会。该检查不能证明两者的意思相同，因此请先阅读两个成员。如果 `remove_id` 是 `project_shared` 分块，调用还需要 `"confirm_project_shared": true`。

<a id="project-binding"></a>
## 项目绑定

项目上下文来自服务器的工作目录。宿主可能在其他位置启动 stdio 服务器（Hermes Agent 和 Antigravity CLI 插件就是在插件目录中启动），这时 `project_local` 始终无法解析。`mem_project_bind`（0.7.1）把这类服务器绑定到已注册层的项目：

```text
mem_do(action="project_bind", params={"project_root": "/absolute/path/to/project"})
```

绑定后，使用项目上下文的记忆工具都会采用该项目：搜索、召回、添加、按 ID 读取和编辑，以及固定上下文。`mem_list` 仍针对整个存储，Context Gateway 的 `context_*` 操作和健康监视程序仍使用工作目录。

- 它只能在 stdio 服务器上使用，因为 streamable HTTP 的多个客户端共用一个上下文。
- `project_root` 必须是已注册层（`mm mem init --scope project_local`）的项目之内的绝对路径，或（自 0.8.1 起）该项目的 linked worktree 之内的绝对路径，否则调用会被拒绝。
- 每个 MCP 会话只能绑定一次，且不能更改。独立的 stdio 服务器只服务一个会话，因此要绑定另一个项目，需要重启。在[共享守护进程](/zh-cn/ltm/cli/#shared-daemon)上，每个客户端连接都是各有绑定的独立会话，因此新连接可以绑定另一个项目，无需停止守护进程。如果服务器的工作目录已位于另一个已注册的项目中，绑定会被拒绝。
- 如果之后取消注册该层，读取范围仍限于已绑定的项目，系统会拒绝向该层添加内容，直到服务器重启才会重新检查固定上下文。在此之前，`mem_status` 会警告 `bound_project_unregistered`；请重启服务器，或用 `mm mem init` 重新注册该层。

自 0.7.2 起，Antigravity CLI 插件的项目工作流（`handoff`、`brief`、`harvest`）会把服务器绑定到其运行所在的仓库，见[项目工作流](/zh-cn/ltm/project-workflows/#antigravity-cli)。绑定后，Antigravity 的 `remember` 工作流会把项目事实保存到该仓库的 `project_local` 层；没有已注册的层时，则拒绝项目事实。Hermes Agent 插件的工作流不绑定项目，其 `remember` 工作流始终保存到用户范围。

## Update Coverage

`mem_update_coverage`（0.7.2）按项目保存一组提交 SHA，表示对近期提交的审视已经读取过哪些提交。它是集合，不是游标。该工具属于 `coverage` 类别（0.7.16；之前属于 `maintenance`），因此默认模式通过 `mem_do` 使用它：

```text
mem_do(action="update_coverage", params={"shas": ["<40-hex sha>", "<40-hex sha>"]})
mem_do(action="update_coverage", params={"shas": ["<40-hex sha>"], "record": true, "run_id": "<uuid>"})
```

- `shas` 接受 1 到 10 个不重复的完整 40 位小写 SHA。服务器只检查其格式，绝不运行 `git`。
- `record=false`（默认）时，结果会按给定顺序，列出其中没有审视记录，或只有超过 90 天的记录（0.7.15）的 SHA。
- `record=true` 时，把这些 SHA 记录为已审视，并保存 `run_id`（规范的小写 UUID，必需）作为出处。请只记录读取了完整消息的提交，并且只在本次运行的最后一次 `mem_add` 之后记录；仅限于某一主题的审视不作任何记录。记录时还会清理超过 90 天的行。
- 它需要项目上下文：请在已注册层的项目中启动服务器，或用 [`mem_project_bind`](#project-binding) 绑定。
- coverage 只保存在 SQLite 数据库中。JSON 导出不包含它，导入也不会添加或清除它，因此把包恢复到没有该项目 coverage 的存储后，这些提交会再次审视。
- 该工具未标记为只读，因此代理不会复用之前缓存的响应。
- 随 Core 0.8.1 发布的插件的 `harvest` 工作流（0.7.15 之前名为 `update`）会在 `incremental`、`full` 和 `backfill` 模式下调用它，使用的是它自己的工具名称而不是 `mem_do`，见[审视覆盖记录](/zh-cn/ltm/project-workflows/#review-coverage)。

<a id="when-to-change-modes"></a>
## 何时更改模式

以下情况请保持 `core`：

- 正在为智能体设置 memtomem。
- 希望减少提示词和工具列表的开销。
- 不确定需要哪种模式。

如果某个 MCP 客户端直接使用工具比经由 `mem_do` 效果更好，请使用 `standard`。

测试、编写文档或逐个试用工具时，可以切换到 `full` 模式。请注意，`full` 会显示大量工具。

<a id="cli-mirrors"></a>
## 对应的 CLI 命令

大多数常用的 MCP 操作都有对应的 CLI 命令：

| MCP | CLI |
|---|---|
| `mem_status` | `mm status` |
| `mem_add` | `mm add` |
| `mem_search` | `mm search` |
| `mem_index` | `mm index` |
| `mem_do(action="context_diff")` | `mm context diff` |
| `mem_do(action="schedule_list")` | `mm schedule list` |

如果智能体难以调用正确的工具，请先自己运行一次 CLI 命令，再让智能体照着执行同样的操作。

<a id="mcp-resources"></a>
## MCP 资源

除工具之外，memtomem 还以 MCP 资源的形式提供只读数据。每个资源都返回 JSON。

| URI | 内容 |
|---|---|
| `memtomem://sources` | 可见源文件的第一页（50 条，与 `mem_list` 的默认值相同）及分块数 |
| `memtomem://sources{?cursor,limit,namespace}` | 后续各页。`limit` 为 1–500（默认 50）；与 `mem_list` 一样，只有指定 `namespace` 才会列出仅存在于系统命名空间中的文件 |
| `memtomem://namespaces` | 命名空间及其分块数 |
| `memtomem://tags` | 调用方项目边界内可见的标签及其数量 |
| `memtomem://stats` | 当前的索引统计 |
| `memtomem://chunks/{chunk_id}` | 按 UUID 读取一个分块。与 `mem_read` 一样，来自其他项目的 ID 读取为未找到 |

sources 的一页为 `{"sources": [...], "page_size": N, "next": ...}`。`next` 是下一页的完整 URI，最后一页为 `null`。

<a id="full-mode-tool-names"></a>
## full 模式的工具名称

以下是 full 模式下当前的 98 个名称，与 core 模式默认公开的九个工具不同。

<!-- upstream-tool-names:start -->
- `mem_activity`
- `mem_add`
- `mem_add_redaction_stats`
- `mem_agent_register`
- `mem_agent_search`
- `mem_agent_share`
- `mem_ask`
- `mem_auto_tag`
- `mem_batch_add`
- `mem_candidate_evidence`
- `mem_candidate_list`
- `mem_candidate_propose`
- `mem_candidate_recover`
- `mem_candidate_review`
- `mem_cleanup_orphans`
- `mem_config`
- `mem_conflict_check`
- `mem_consolidate`
- `mem_consolidate_apply`
- `mem_context_compose`
- `mem_context_detect`
- `mem_context_diff`
- `mem_decay_expire`
- `mem_decay_scan`
- `mem_decision_record`
- `mem_dedup_merge`
- `mem_dedup_remove`
- `mem_dedup_scan`
- `mem_delete`
- `mem_do`
- `mem_edit`
- `mem_embedding_reset`
- `mem_entity_graph`
- `mem_entity_scan`
- `mem_entity_search`
- `mem_eval`
- `mem_expand`
- `mem_export`
- `mem_fetch`
- `mem_formation_scan`
- `mem_import`
- `mem_import_notion`
- `mem_import_obsidian`
- `mem_importance_scan`
- `mem_index`
- `mem_link`
- `mem_list`
- `mem_ns_assign`
- `mem_ns_delete`
- `mem_ns_get`
- `mem_ns_list`
- `mem_ns_rename`
- `mem_ns_set`
- `mem_ns_update`
- `mem_pinned_delete`
- `mem_pinned_get`
- `mem_pinned_list`
- `mem_pinned_set`
- `mem_policy_add`
- `mem_policy_delete`
- `mem_policy_list`
- `mem_policy_run`
- `mem_procedure_list`
- `mem_procedure_save`
- `mem_project_bind`
- `mem_quality_replay`
- `mem_read`
- `mem_recall`
- `mem_reflect`
- `mem_reflect_save`
- `mem_related`
- `mem_reset`
- `mem_schedule_delete`
- `mem_schedule_list`
- `mem_schedule_register`
- `mem_schedule_run_now`
- `mem_scratch_get`
- `mem_scratch_promote`
- `mem_scratch_set`
- `mem_search`
- `mem_search_feedback`
- `mem_search_history`
- `mem_search_suggest`
- `mem_session_end`
- `mem_session_list`
- `mem_session_start`
- `mem_stats`
- `mem_status`
- `mem_tag_delete`
- `mem_tag_list`
- `mem_tag_merge`
- `mem_tag_rename`
- `mem_timeline`
- `mem_unlink`
- `mem_update_coverage`
- `mem_verify_code`
- `mem_watchdog`
- `mem_why`
<!-- upstream-tool-names:end -->
