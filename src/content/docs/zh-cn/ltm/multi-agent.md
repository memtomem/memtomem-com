---
title: 多智能体协作
description: 用命名空间、会话和显式共享，在智能体之间传递经过审核的记忆。
---

memtomem 可以把每个智能体的写入路由到具名的命名空间，并把选定的记忆复制到 `shared`。当多个 AI 客户端或智能体角色使用同一个本地存储，但不应把所有中间结果都发布到公共空间时，这会很有用。

:::caution[实验性]
多智能体记忆（`mem_agent_register`、`mem_agent_search`、`mem_agent_share`，以及带 `agent_id` 的 `mem_session_start` 所创建的按智能体划分的会话范围）自 0.7.0 起处于实验阶段：其行为或格式可能在没有弃用过渡期的情况下变更。
:::

<a id="namespace-structure"></a>
## 命名空间结构

```text
agent-runtime:{agent-id}     # per-agent routing scope
shared                       # cross-agent shared scope
```

命名空间用于组织检索和写入路由，**不是身份验证或访问控制边界**。能够打开同一数据库的进程，都应视为受信任的本地参与者。

<a id="default-core-mode-workflow"></a>
## 默认 Core 模式的工作流

默认的 MCP 接口公开九个 Core 工具。多智能体操作通过 `mem_do` 运行；在此模式下看不到 `mem_agent_*` 工具。

<a id="step-1-inspect-the-available-actions"></a>
### 第 1 步：查看可用的操作

```text
mem_do(action="help", params={"category": "multi_agent"})
```

这会返回已发布的操作名称和参数，不会改变任何状态。

<a id="step-2-start-an-agent-session"></a>
### 第 2 步：启动智能体会话

```text
mem_do(action="session_start", params={"agent_id": "analyzer"})
```

会话的命名空间派生为 `agent-runtime:analyzer`。会话绑定期间，通过 `mem_add` 或 `mem_batch_add` 进行的写入会继承该范围。未绑定的会话不会自动改变写入位置。

<a id="step-3-save-and-search-agent-memory"></a>
### 第 3 步：保存并搜索智能体记忆

```text
mem_add(content="The auth module uses short-lived access tokens.")
mem_do(
  action="agent_search",
  params={"query": "auth module tokens", "include_shared": true}
)
```

`include_shared=true` 会搜索该智能体的命名空间和 `shared`。普通的 `mem_search` 保持原来的行为，不会在没有提示的情况下改变搜索范围。

<a id="step-4-share-a-reviewed-memory"></a>
### 第 4 步：共享经过审核的记忆

请使用添加或搜索时返回的分块 ID：

```text
mem_do(
  action="agent_share",
  params={"chunk_id": "CHUNK_ID", "target": "shared"}
)
```

在复制到更大的命名空间之前，memtomem 会再次扫描内容，查找形似密钥的值。被阻止的共享会记录下来，分块不会发布。

<a id="step-5-end-the-session"></a>
### 第 5 步：结束会话

```text
mem_do(action="session_end", params={"summary": "Auth analysis complete"})
```

智能体 A 能在自己的范围内找到该条目，该条目默认不与其他智能体共享，并且智能体 B 只有在显式共享到 `shared` 之后才能检索到它，即为成功。

<a id="tool-mode-differences"></a>
## 工具模式的差异

| `MEMTOMEM_TOOL_MODE` | 会话操作 | 智能体搜索与共享 |
|---|---|---|
| `core`（默认） | `mem_do(action="session_start")` / `mem_do(action="session_end")` | `mem_do(action="agent_search")` / `mem_do(action="agent_share")` |
| `standard` | 直接使用 `mem_session_start` / `mem_session_end` | `mem_do(action="agent_search")` / `mem_do(action="agent_share")` |
| `full` | 直接使用会话工具 | 直接使用 `mem_agent_search` / `mem_agent_share` |

除非客户端确实能从更长的工具列表中受益，否则请使用 `core`。调度工具保留了已发布的全部操作，而不必公开 full 模式的 95 个工具。

<a id="setting-agent_id"></a>
## 设置 `agent_id`

`agent_id` 不会根据 MCP 客户端推断。请在会话开始时显式传入，之后识别会话的调用会继承它。

### Claude Code · Codex

请在 `CLAUDE.md`、`AGENTS.md` 或相应的系统指令中加入类似的规则：

> 当我要求按智能体隔离记忆时，先调用 `mem_do(action="help", params={"category":"multi_agent"})`，再通过 `mem_do(action="session_start", ...)` 启动具名会话。只共享经过审核的输出。

不要为每次普通搜索都启动智能体会话。只有当任务需要按智能体路由，或需要显式地跨智能体共享时，才使用这一流程。

### LangGraph · CrewAI

```python
from memtomem.integrations.langgraph import MemtomemStore

store = MemtomemStore()
await store.start_agent_session(agent_id="analyzer")
# Subsequent store.search / store.add calls use the analyzer session scope.
```

每个图节点都可以用自己的 `agent_id` 启动会话。只发布其他节点需要的输出。

<a id="cli-sessions"></a>
### CLI 会话

```bash
mm session start --agent-id planner
mm session list
mm session end --summary "Planning complete"
```

`start`、`end`、`list`、`events` 和 `wrap` 的选项见 [`mm session`](/zh-cn/ltm/cli/#mm-session)。

<a id="cli-agent-management"></a>
### CLI 智能体管理

```bash
mm agent register analyzer --description "Code analysis agent" --color "#534AB7"
mm agent list
mm agent share CHUNK_ID --target shared
```

`mm agent share` 也会运行密钥扫描。注册、列表、迁移和共享的全部选项见 [CLI 参考](/zh-cn/ltm/cli/)。

<a id="difference-from-built-in-memory-import"></a>
## 与导入内置记忆的区别

`mm ingest claude-memory`、`mm ingest codex-memory` 和 `mm ingest gemini-memory` 把外部文件载入固定的来源命名空间，不会分配 `agent_id`，也不会启动会话。见[为已有内容建立索引和导入](/zh-cn/ltm/index-and-import/)。

<a id="interaction-patterns"></a>
## 交互模式

<a id="human--agent"></a>
### 人 → 智能体

让连接了 MCP 的客户端搜索已确认的决定，或显式保存需要长期保留的结果。自动呈现需要经由 STM 代理，或使用受支持的宿主钩子。

<a id="agent--agent"></a>
### 智能体 → 智能体

智能体 A 在自己的命名空间中工作，审核有用的结果，并把该分块共享到 `shared`。智能体 B 搜索自己的范围和 `shared`。中间推理过程除非显式发布，否则不会共享。

<a id="agent--human"></a>
### 智能体 → 人

用 Web UI 或 CLI 搜索，查看共享的决定、来源和命名空间。请以来源作为核实依据，而不要只相信模型的摘要。

<a id="next"></a>
## 下一步

- [跨会话记忆](/zh-cn/ltm/memory-persistence/)
- [为已有内容建立索引和导入](/zh-cn/ltm/index-and-import/)
- [Context Gateway](/zh-cn/ltm/context-gateway/)
- [LTM MCP 工具](/zh-cn/ltm/mcp-tools/)
