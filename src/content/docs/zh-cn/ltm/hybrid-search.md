---
title: 混合检索
description: 了解 RRF 如何合并 BM25 关键词检索和稠密向量检索的结果，以及如何调整搜索参数。
---

> 第一次使用 memtomem？请先阅读[跨会话记忆](/zh-cn/ltm/memory-persistence/)教程，了解基本的搜索流程。

memtomem 的混合检索把关键词搜索和语义搜索结合在一起，一次查询同时利用精确的词语匹配和基于含义的相似度。

<a id="why-both"></a>
## 为什么要两者并用？

关键词搜索能找到 `mem_search` 或 `FastAPI` 这样的确切名称；向量模型往往会漏掉它们，因为其含义没有分布在嵌入空间中。语义搜索则能根据“如何部署？”这样的想法，找到用词不同的文档。两者都运行并合并排名，就能兼顾两种情况。

<a id="search-architecture"></a>
## 搜索架构

启用嵌入提供商时，BM25 与向量检索并行运行，然后进行 RRF 融合。`embedding.provider=none` 时（包括 Minimal 预设），只进行关键词搜索：

<figure class="flow-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 542" role="img" aria-labelledby="search-flow-title search-flow-desc">
<title id="search-flow-title">memtomem 如何为搜索结果排序</title>
<desc id="search-flow-desc">来自 mem_search 或 mm search 的查询会并行运行 BM25 关键词搜索和向量搜索。RRF 融合把两个排名合并为一个。只有启用重排序时，才会接着运行交叉编码器重排序器；它默认关闭。两个检索器都会应用来源过滤：BM25 在其候选数量限制之前应用，向量搜索在其最近邻候选池内应用。重排序之后，会再次检查来源过滤，运行时间有效性过滤，然后返回排在前面的结果，默认 10 条。embedding.provider=none 时只运行 BM25。</desc>
<defs><marker id="search-flow-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fd-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
<rect class="fd-box" x="140" y="16" width="200" height="48" rx="8"/>
<text class="fd-title" x="240" y="38" text-anchor="middle">查询</text>
<text class="fd-note" x="240" y="56" text-anchor="middle">mem_search · mm search</text>
<path class="fd-arrow" d="M 240 64 V 84 H 130 V 104" marker-end="url(#search-flow-head)"/>
<path class="fd-arrow" d="M 240 84 H 350 V 104" marker-end="url(#search-flow-head)"/>
<rect class="fd-stage" x="30" y="106" width="200" height="72" rx="8"/>
<text class="fd-title" x="130" y="132" text-anchor="middle">BM25</text>
<text class="fd-note" x="130" y="152" text-anchor="middle">SQLite FTS5</text>
<text class="fd-note" x="130" y="169" text-anchor="middle">精确词语</text>
<rect class="fd-stage" x="250" y="106" width="200" height="72" rx="8"/>
<text class="fd-title" x="350" y="132" text-anchor="middle">向量搜索</text>
<text class="fd-note" x="350" y="152" text-anchor="middle">sqlite-vec</text>
<text class="fd-note" x="350" y="169" text-anchor="middle">相近含义</text>
<path class="fd-arrow" d="M 130 178 V 196 H 240 V 214" marker-end="url(#search-flow-head)"/>
<path class="fd-arrow" d="M 350 178 V 196 H 240"/>
<rect class="fd-box" x="140" y="216" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="239" text-anchor="middle">RRF 融合</text>
<text class="fd-note" x="240" y="258" text-anchor="middle">统一排名 · k = 60</text>
<path class="fd-arrow" d="M 240 268 V 300" marker-end="url(#search-flow-head)"/>
<rect class="fd-optional" x="140" y="302" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="325" text-anchor="middle">重排序</text>
<text class="fd-note" x="240" y="344" text-anchor="middle">可选 · 默认关闭</text>
<path class="fd-arrow" d="M 240 354 V 386" marker-end="url(#search-flow-head)"/>
<rect class="fd-box" x="140" y="388" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="411" text-anchor="middle">过滤</text>
<text class="fd-note" x="240" y="430" text-anchor="middle">复查来源 · 有效期</text>
<path class="fd-arrow" d="M 240 440 V 472" marker-end="url(#search-flow-head)"/>
<rect class="fd-mem" x="140" y="474" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="497" text-anchor="middle">结果</text>
<text class="fd-note" x="240" y="516" text-anchor="middle">top_k，默认 10</text>
</svg>
<figcaption>默认的搜索路径。来源过滤在两个检索器内部运行，并在重排序之后再次检查。<code>embedding.provider=none</code> 时（包括 Minimal 预设），只运行 BM25。</figcaption>
</figure>

| 引擎 | 基于 | 优势 |
|---|---|---|
| **BM25** | SQLite FTS5 | 精确的关键词/词语匹配。擅长查找 "FastAPI"、"mem_search" 等独特的标识符。使用默认的 `unicode61` 分词器时，还能找到由 0.8.1 或更高版本索引的日文和中文文本中的词语 |
| **向量搜索** | sqlite-vec + ONNX/Ollama/OpenAI 嵌入 | 语义相似度。可以把“如何部署”匹配到“部署检查清单” |
| **RRF 融合** | Reciprocal Rank Fusion（倒数排名融合） | 把两个引擎的排名合并为最终分数 |

BM25 用路径补充检索时，只索引去掉扩展名后的文件名（`octopus` 能找到 `octopus.md`），因此，按记忆目录中的子文件夹名搜索，找不到该文件夹中的文件。已有数据库在首次由 0.7.9 打开时会改写一次该字段；如果之后 0.7.8 或更旧的版本在同一数据库中写入或移动文件，这些行会恢复为完整路径匹配，直到运行 `mm index <memory dir> --force` 或重建 FTS。

如果向量检索出错（例如无法访问嵌入服务器），仍会返回其余结果；有结果时，会附上提示 `semantic search failed for this query — results may be incomplete`。它出现在 `mem_search` 的 compact 输出末尾、结构化的 `hints` 数组、`mm search` 的 stderr，以及 `mem_ask` 附带依据的提示词中。它并不表示结果只来自关键词：会话摘要的补救搜索仍可能提供向量命中。因嵌入不匹配而跳过向量检索时，会改为显示另一条指明解决方法的提示；结果为空时，则按原来的方式报告。

<a id="reranker-pool-tuning"></a>
## 调整重排序候选池

启用重排序时，重排序器处理的候选池大小为 `max(response_top_k, min_pool, min(max_pool, int(oversample * response_top_k)))`。默认值（oversample `2.0`、min_pool `20`、max_pool `200`）在 `top_k=10` 时相当于常见的 2× 过采样，并随更大的 `top_k` 请求扩大。候选池不会小于所请求的 `top_k`，因此 `max_pool` 不会再截短更大的请求；响应包含的结果数仍不会超过匹配的候选数。对于含有其他文字的词语的查询，会跳过已知仅支持英文的模型，包括默认模型（0.8.1）。可以用以下设置调整：

| 键 | 环境变量 | 默认值 | 说明 |
|---|---|---|---|
| `rerank.oversample` | `MEMTOMEM_RERANK__OVERSAMPLE` | `2.0` | 候选池相对 `response_top_k` 的倍数 |
| `rerank.min_pool` | `MEMTOMEM_RERANK__MIN_POOL` | `20` | 下限，重排序器处理的候选数不会低于该值 |
| `rerank.max_pool` | `MEMTOMEM_RERANK__MAX_POOL` | `200` | 过采样候选池的上限；`top_k` 或 `min_pool` 更大时，以较大者为准 |

`mem_config` 和 Web UI 的设置会在运行中的进程里更改这些键和 `rerank.enabled`。`mm config set`（例如 `mm config set rerank.oversample 3.0`）会保存这些值，但运行中的 MCP 服务器在重启之前仍使用当前的值。如果用这种方式关闭 Cohere 重排序，服务器在重启之前可能会继续把查询和候选文本发送给 Cohere。其余 `rerank.*` 键（包括选择重排序模型）见[配置参考](/zh-cn/ltm/configuration/)。

<a id="semantic-chunking"></a>
## 语义分块

建立索引时，受支持的文档会先按结构拆分成有意义的单元，然后再合并过短的章节。

| 分块器 | 适用对象 | 行为 |
|---|---|---|
| **Markdown** | `.md` 文件 | 按标题级别拆分，保留层级 |
| **结构化数据** | `.json`、`.yaml`、`.yml`、`.toml` 文件 | 按顶层键拆分，可以通过配置启用递归模式 |
| **代码** | Python、JavaScript、TypeScript、Go、Rust、Java、C、C++、C#、Kotlin、Swift、Ruby 和 shell 文件 | 安装 `code` 附加组件后，按函数/类拆分；否则按空行和行数上限拆分 |

很短的章节会与相邻的同级章节依次合并，直到达到 `indexing.target_chunk_tokens`（默认 `384`），让每个分块都包含足够的信息供检索。设置 `target_chunk_tokens=0` 可以关闭这一步，让每个小章节各自成为一个分块。

目录索引只包含 [`indexing.supported_extensions`](/zh-cn/ltm/configuration/) 中的扩展名，其他文件会被跳过。如果加入列表的文本文件类型没有专用的分块器，则按空行和行数上限拆分。

<a id="incremental-indexing"></a>
## 增量索引

只更新有变化的分块，而不是重新索引全部内容：

1. 为每个分块保存 **SHA-256 哈希**
2. 重新索引时比较哈希，检测变化
3. 只为有变化的分块重新生成嵌入

即使文档数量很大，也能把索引开销降到最低。

<a id="search-scope-and-maintenance"></a>
## 搜索范围与维护

搜索可以按命名空间限定范围。根据文件夹派生命名空间的功能默认关闭（`namespace.enable_auto_ns=false`）；请使用显式的命名空间、路径规则，或自行启用自动派生。各智能体的命名空间默认不在未限定范围的搜索中。详情见[多智能体](/zh-cn/ltm/multi-agent/)。

结构化搜索响应会标明当前的 `score_scale`（`rrf`、`bm25`、`dense`、`none` 或 `rerank`）。不要在不同尺度之间比较同一个固定阈值；STM 等客户端会根据这项元数据应用或暂停特定尺度的过滤。

`mem_search` 的结构化响应始终带有顶层的 `recorded` 键，空响应也不例外：默认记录模式下为 `true`，`record=false` 时为 `false`。这个值只表示当前使用的记录模式，不能据此判断是否实际写入了数据。compact 和 verbose 输出不变，0.6.8 之前的服务器没有这个键。对每轮时间预算要求严格的调用方，还可以传入 `deadline_ms`（以毫秒计的正整数），限制服务器端的处理时间。

自 0.8.1 起，compact 和 verbose 输出对每条匹配最多显示 2,000 个字符，而不是 500 个。更长的匹配会在末尾给出返回其余内容的调用。

影响搜索质量的维护和融合后处理，包括近似重复检测、时间衰减、按访问/重要性/实体加权、MMR 多样性重排序（在时间衰减和分数加权之后运行）、TTL 过期和自动打标签，都与相应的环境变量一起记录在[配置参考](/zh-cn/ltm/configuration/)中。

<a id="retrieval-benchmark-v2"></a>
## 检索基准 v2

当前的保留测试集评估 120 条双语查询，分为英文、韩文和跨语言三个部分，使用可移植的 qrels，并固定了语料和查询的哈希。它是对原有的 48 个文件、192 个分块、100 条查询的回归测试集的补充，而不是替代。

单次运行的分阶段 k 值扫描保留了产品默认值：`top_k=10`、BM25/稠密候选数 `50/50`、`rrf_k=60`，并关闭重排序。`top_k=5` 时候选宽度 100 只是后续候选方案；在更改任何默认值之前，需要重复 5 次和 10 次运行进行验证。

<a id="filter-boundaries"></a>
## 过滤边界

项目范围在检索时强制执行。标签过滤在 BM25/召回的 SQL 中应用；稠密检索则在其有限的最近邻候选池之后检查标签，因此可能漏掉候选池之外带有罕见标签的匹配项。BM25 的标签过滤仍要求查询有词语匹配：标签文本本身不会由 FTS 索引。

来源的子字符串/通配过滤在两个检索器内部应用，并在重排序之后再次检查。BM25 在候选数量限制之前用 SQL 应用它；向量搜索则在其有限的最近邻候选池内检查，因此与标签一样，可能漏掉候选池之外罕见的匹配来源。时间有效性过滤在重排序之后运行。不要把每种过滤都当作相同的 SQL 预过滤，也不要假定过滤后一定能得到完整的 `top_k` 条结果。
