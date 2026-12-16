---
title: Pinned Context and Review-First Memory
description: Set limits on the instructions included before a search and review proposed memories before saving them.
---

Pinned Context stores small Markdown facts or instructions that must appear
before ordinary retrieval. User, project-local, and project-shared blocks use
the same privacy and confirmation rules as other memtomem writes.

```bash
mm pinned set response-style \
  --content "Prefer concise answers with runnable commands." --priority 10
mm pinned get response-style --scope user
mm pinned compose "deployment checklist"
mm pinned delete response-style --scope user
```

Use `--scope user|project_local|project_shared` for exact operations. A
Git-tracked shared write requires `--confirm-project-shared`. Project-scope
(`project_shared` and `project_local`) writes and deletes refuse when
`.memtomem`, the tier directory, `pinned`, or a directory below it is a symlink
or junction, so repository links cannot redirect mutations outside the project;
user-scope blocks and reads are unchanged.

Each block is limited to 2,000 characters. The 6,000-character value is the
pinned budget for one compose request, not a global storage limit. The default
complete bundle is 12,000 characters and never cuts a block in half.

`mem_context_compose` schema 4 preserves adjacent context-window chunks while
keeping matched hits ahead of neighboring context in the shared budget. A
non-empty retrieved bundle also names its `score_scale` (`rrf`, `bm25`,
`dense`, `none`, or `rerank`); reranked output identifies the reranker model.

## Review-first proposals

`mem_candidate_propose(content, source, source_ref, idempotency_key)` creates a
privacy-scanned pending candidate and never writes durable memory. Pending
candidates expire after 30 days. Reusing an idempotency key with the same
proposal returns the original candidate; different content is rejected. Only
an explicit approve decision invokes the normal durable write path.

```bash
mm review list
mm review show CANDIDATE_ID
mm review approve CANDIDATE_ID --reviewer "$USER"
mm review recover --stale-after-minutes 15 --actor "$USER"
```
