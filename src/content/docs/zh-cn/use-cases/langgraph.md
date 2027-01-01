---
title: 在 LangGraph 中保存记忆，供下次运行时读取
description: 用两个韩文笔记本比较线程状态、标准持久化 Store 和带来源的 Core 检索。无需调用 LLM。
---

**适合**：学习 LangGraph 记忆的 Python 开发者。**Notebook 语言**：韩文，代码标识符保持英文。

<a id="the-problem"></a>
## 问题

checkpointer 按线程记录图状态。应用可以把需要跨线程复用的信息保存到 Store 中。两者用途不同，不能互相替代。

这些练习使用模拟数据。默认情况下，程序按固定模板生成响应，无法反映真实 LLM 的行为。

<a id="two-short-independent-notebooks"></a>
## 两个简短且相互独立的 Notebook

| Notebook | 你将构建 | 依据 |
|---|---|---|
| 05：记忆基础 | 通过 `compile(store=...)` 保存偏好 | 同一用户的新线程能读取它，另一个命名空间不能；新的存储对象可以重新打开该文件 |
| 06：检索记忆 | 检索 → 撰写 → 批准 → 保存 | 未批准的草稿不会产生输出记忆；已批准的结果带有 Markdown 来源，重新打开后可以搜索到 |

- [阅读韩文 Notebook 05](https://github.com/memtomem/memtomem/blob/v0.8.1/examples/notebooks/05_langgraph_memory_basics.ipynb)
- [下载 Notebook 05](https://raw.githubusercontent.com/memtomem/memtomem/v0.8.1/examples/notebooks/05_langgraph_memory_basics.ipynb)
- [阅读韩文 Notebook 06](https://github.com/memtomem/memtomem/blob/v0.8.1/examples/notebooks/06_langgraph_retrieval_memory.ipynb)
- [下载 Notebook 06](https://raw.githubusercontent.com/memtomem/memtomem/v0.8.1/examples/notebooks/06_langgraph_retrieval_memory.ipynb)

如果浏览器直接显示 JSON，请用“链接另存为”下载各个原始文件。每个 Notebook 都自带输入、代码、断言、说明、恢复步骤和练习，不需要私有仓库，也不需要先运行另一个 Notebook。

<a id="start-without-a-model"></a>
## 不使用模型即可开始

请在隔离环境中使用 Python 3.12 或更高版本：

```bash
uv venv .venv
uv pip install --python .venv/bin/python "memtomem[langgraph]==0.8.1" jupyterlab ipykernel
uv run --python .venv/bin/python --no-project jupyter lab
```

在 Windows 上，请把 `.venv/bin/python` 换成 `.venv/Scripts/python.exe`。选择该环境的 Python 内核并运行所有单元格。首次安装软件包需要联网，但必做的示例不使用 API 密钥，不下载嵌入模型，也不需要 STM 服务器。

每个 Notebook 都应打印六个 `PASS` 标记。Notebook 06 默认还会打印 `SKIP LLM`。

<a id="do-not-confuse-the-two-adapters"></a>
## 不要混淆两个适配器

关于 SQLite 搜索和 TTL，见[四个 Python 适配器与带过滤条件的搜索示例](/zh-cn/developers/memtomem/stores/)。

`MemtomemBaseStore` 实现了 LangGraph 的标准 Store 接口，把元组命名空间存放在可直接查看的 JSON 文件中。不使用嵌入时，它按词汇重合度搜索，而不是使用 Core 的 BM25/RRF 管线。它不支持 TTL。

:::caution[升级到 0.7.4 或更高版本]
0.7.4 或更高版本首次打开 `MemtomemBaseStore` 时，会在锁文件（`<root>/.layout.lock`）的保护下把记录文件移到 `<root>/records.v2/`，这样在 macOS 和 Windows 上，仅大小写不同的名称就不会再共用一个文件。请先停止所有在该存储上运行旧版 memtomem 的进程。旧版进程之后以旧布局写入的记录，如果键是新的，会在下次打开时移动；如果与另一条已有记录冲突，旧版进程写入的副本会移到 `<root>/quarantine.v2/`，由你手动处理。移动不会自动撤销；要回退，请恢复升级之前对存储根目录所做的备份。
:::

`MemtomemStore` 是异步适配器，提供 Core 的 Markdown 写入/索引/搜索操作、会话和工作记忆。它在节点内部显式使用，而不是作为 `compile(store=...)` 传入。没有 `file=` 时，它的 `add()` 会追加到该次写入所属命名空间的[每日文件](/zh-cn/ltm/cli/#mm-add)。在用 [`--entry-files`](/zh-cn/ltm/cli/#mm-mem-init--rescan--rescan-files) 设置的仓库中，`project_shared` 写入会改为创建新文件，并且不接受 `file=`。如果 `add()` 的目标文件已经有另一个命名空间的条目，或者（自 0.7.5 起）每日文件名对应另一个命名空间，则会返回 `{"error": "namespace_mix_refused", ...}`，且没有覆盖选项：请写入其他文件，或使用该文件所属的命名空间。Notebook 06 只使用关键词搜索。这两个示例不会自动相互共用数据库，也不会与编码客户端共用。

`MemtomemStore` 的 `config_overrides` 在环境中的现有配置之后应用。可以用它让图使用自己的数据库，避免测试写入落入用户的默认存储。遇到未知的配置段或键时，会在首次调用时报错，而不是回退到默认存储。

`InMemorySaver` 是用于教学的进程内 checkpointer，不提供持久的检查点恢复。选择命名空间并不等于身份验证或授权系统。

<a id="a-store-ranked-by-cores-search-pipeline"></a>
## 由 Core 搜索管线排序的 Store

如果传给 `compile(store=...)` 的 Store 需要用 Core 的搜索管线（BM25 与稠密向量融合，可选重排序）为条目排序，请使用独立软件包 [`langchain-memtomem`](https://pypi.org/project/langchain-memtomem/0.2.3/) 中的 `MemtomemPipelineStore`。它需要 Python 3.12+、`langgraph>=1.0,<2` 和 `memtomem>=0.7.9,<0.9`。要加入上文的环境（在 Windows 上使用 `.venv/Scripts/python.exe`）：

```bash
uv pip install --python .venv/bin/python langchain-memtomem
```

```python
from langchain_memtomem import MemtomemPipelineStore

store = await MemtomemPipelineStore.open("/var/app/memory")
graph = builder.compile(store=store)  # builder: StateGraph
```

- 该存储在你选择的根目录下建立自己的索引。你个人的 `~/.memtomem` 配置和 `MEMTOMEM_*` 变量不会影响它的配置：它保存的是应用的记忆（用户、线程），而不是你的记忆。它会读取一次你的项目层注册表，也可能使用根目录之外的 memtomem 共享路径，例如 ONNX 模型缓存。
- 默认关闭嵌入（仅 BM25，不下载模型）。要启用，请同时安装 `memtomem[onnx]`，并传入 `config={"embedding": {...}}`。
- 把 `retrieval={"mode": "hybrid" | "bm25" | "dense", "weights": [bm25, dense], "rrf_k": 60}` 传给 `MemtomemPipelineStore.open(...)`，可以选择运行哪些检索分支（其他键会引发 `ValueError`）。`weights` 只在 `"hybrid"` 模式下生效；`"dense"` 需要嵌入器（没有时拒绝打开；如果查询的稠密分支无法运行，则引发 `DenseSearchUnavailable`）。检索分支请通过 `retrieval=` 或 `config["search"]`（`enable_bm25`、`enable_dense`、`rrf_weights`、`rrf_k`）设置，二者只能选一（同时给出会被拒绝）；`rerank` 或 `search`（`cache_ttl` 等）等其他管线配置段请放在 `config={...}` 中。
- 以 `index=False` 保存的条目可以列出和过滤，但不参与排序。不支持 TTL。
- 上面两个 Notebook 不使用这个软件包。

其余行为见 [PyPI 发布页](https://pypi.org/project/langchain-memtomem/0.2.3/)。

<a id="optional-replace-the-draft-node-with-an-llm"></a>
## 可选：用 LLM 替换草稿节点

Notebook 06 包含一个需要自行启用的 OpenAI Responses API 单元格。它需要 `RUN_LLM=True`、`OPENAI_API_KEY` 和显式指定的 `OPENAI_MODEL`。它只发送合成的检索文本，可能产生 API 费用，并把响应留作未保存的草稿。缺少配置时会跳过 LLM 调用。如果已发出的请求失败，Notebook 会将其视为错误。

模型访问权限、计费、远程追踪、生产环境中从检查点恢复的能力以及与各类 MCP 适配器的兼容性，均不在默认验证范围内。

**下一步**：[Core 记忆概念](/zh-cn/ltm/overview/)、[搜索行为](/zh-cn/ltm/hybrid-search/)，或[编码智能体场景](/zh-cn/use-cases/vibe-coding/)。

参考：[LangGraph 记忆](https://docs.langchain.com/oss/python/langgraph/add-memory) · [OpenAI API 设置](https://developers.openai.com/api/docs/quickstart)。
