---
title: Pinned Context 与先审核后保存的记忆
description: 在检索之前组合长度受限的指令，并在持久写入之前审核提议的记忆。
---

Pinned Context 保存必须先于普通检索出现的简短 Markdown 事实或指令。用户、项目本地和项目共享的内容块，都使用与 memtomem 其他写入相同的隐私和确认规则。

```bash
mm pinned set response-style \
  --content "Prefer concise answers with runnable commands." --priority 10
mm pinned get response-style --scope user
mm pinned compose "deployment checklist"
mm pinned delete response-style --scope user
```

需要精确操作时，请使用 `--scope user|project_local|project_shared`。写入由 Git 跟踪的共享层需要 `--confirm-project-shared`。如果 `.memtomem`、层目录、`pinned` 或其下的目录是符号链接或目录联接（junction），项目范围（`project_shared` 和 `project_local`）的写入和删除会被拒绝，因此仓库中的链接无法把更改引向项目之外；用户范围的内容块和读取不受影响。

每个内容块最多 2,000 个字符。6,000 个字符是单次组合请求中固定内容的预算，而不是全局存储上限。完整组合结果默认为 12,000 个字符，且不会把内容块从中间截断。

`mem_context_compose` 结构版本 4 会保留相邻的上下文窗口分块，同时在共用预算中让匹配的命中优先于相邻的上下文。非空的检索结果还会标明其 `score_scale`（`rrf`、`bm25`、`dense`、`none` 或 `rerank`）；经过重排序的输出会标明重排序模型。

<a id="review-first-proposals"></a>
## 先审核后保存的提议

`mem_candidate_propose(content, source, source_ref, idempotency_key)` 会创建经过隐私扫描的待审核候选，绝不写入持久记忆。待审核的候选在 30 天后过期。用相同的幂等键重复提交同一提议，会返回原来的候选；内容不同则会被拒绝。只有显式的批准决定才会进入正常的持久写入路径。

```bash
mm review list
mm review show CANDIDATE_ID
mm review approve CANDIDATE_ID --reviewer "$USER"
mm review recover --stale-after-minutes 15 --actor "$USER"
```
