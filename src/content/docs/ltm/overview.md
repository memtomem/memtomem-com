---
title: LTM Overview
description: Use a local MCP server to save and retrieve memories across AI agents and sessions.
---

[LTM interactive preview](/ltm/)

## What is memtomem?

memtomem is a local MCP server that lets AI agents **save and search notes across sessions**. Your agent uses its existing MCP tools to look up decisions, project notes, and other information you’ve saved.

## Use It When

- **Resume work in a new session.** Save a decision today and ask your agent to find it tomorrow. See [Memory Persistence Across Sessions](/ltm/memory-persistence/).
- **Search your notes.** Run `mm index ~/notes` to index Markdown and other supported files. Connected MCP clients can then search that folder.
- **Share decisions across agents.** Connect Claude Code, Cursor, Codex CLI, or another MCP client to the same store.

## Get Started

Install memtomem and verify storage and search in [Quick Start](/guides/quickstart/), then register a client in [Connect an AI Client](/guides/connect-ai-client/). Once a client is connected, continue with [Memory Across Sessions](/ltm/memory-persistence/).

## Core Concepts

- **Hybrid Search** — Reciprocal rank fusion (RRF) combines BM25 keyword matches with dense vector results, so you can search for an exact identifier or describe a concept. See [Hybrid Search](/ltm/hybrid-search/).
- **Namespaces** — Use `agent-runtime:{id}` for an individual agent or `shared` for several agents. Namespaces organize search results. They do not enforce access control. See [Multi-Agent Collaboration](/ltm/multi-agent/).
- **Lifecycle Policies** — A background scheduler can archive, expire, promote, or tag memories according to your settings (`auto_archive`, `auto_expire`, `auto_promote`, `auto_tag`).

## Architecture

```
AI Agent (Claude Code, Cursor, Antigravity CLI, …)
    ↕  MCP protocol
memtomem server
    ↕
SQLite (FTS5 + sqlite-vec)
```

memtomem runs as a local-first MCP server. SQLite storage and ONNX embeddings stay on your machine and need no GPU or account. Optional remote embedding, rerank, LLM, and observability providers contact the endpoints you configure.

## Relationship to STM

| | LTM (memtomem) | STM (memtomem-stm) |
|---|---|---|
| **Role** | Persistent storage & search | Real-time proxy & compression |
| **Required?** | Yes (core) | Optional |
| **How it works** | The agent calls `mem_search` when it needs information | The STM proxy or a supported hook can add relevant memories to tool responses |

By default, memtomem runs LTM alone. To compress tool responses and include relevant memories automatically, route calls through the [memtomem-stm](/stm/overview/) proxy.

## Package Info

| | |
|---|---|
| **PyPI** | [`memtomem`](https://pypi.org/project/memtomem/) |
| **Latest release** | `0.7.17` |
| **CLI** | `mm` |
| **License** | Apache 2.0 |
| **GitHub** | [memtomem/memtomem](https://github.com/memtomem/memtomem) |

## Next Steps

- [Quick Start](/guides/quickstart/) — Install and verify your first memory in 10 minutes
- [Memory Persistence Across Sessions](/ltm/memory-persistence/) — Save in session A, recall in session B
- [Hybrid Search](/ltm/hybrid-search/) — How the search engine works
- [Multi-Agent Collaboration](/ltm/multi-agent/) — Namespace design and sharing workflows
- [Context Gateway](/ltm/context-gateway/) — Define agents / skills / commands once, then sync, move, or copy them across projects and runtimes
- [MCP Tools](/ltm/mcp-tools/) — Full tool reference
- [CLI Reference](/ltm/cli/) — `mm` command reference
- [Use case · Recall a past decision with a coding agent](/use-cases/vibe-coding/)
