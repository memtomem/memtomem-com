---
title: Memory Persistence Across Sessions
description: Store a memory in one session and recall it in the next — the core memtomem flow, in under 5 minutes.
---

AI agents start new sessions without the full prior transcript. With memtomem connected, content explicitly written through its tools is **persisted to disk** and can be retrieved by later sessions and agents connected to the same store and namespace. This tutorial walks through that flow end-to-end.

## Prerequisites

Complete [Quick Start](/guides/quickstart/) to install and initialize local memory, then [Connect an AI Client](/guides/connect-ai-client/) and verify `mem_status`. Quick Start alone does not register an MCP client. For a concrete coding exercise, use the [retry-policy scenario](/use-cases/vibe-coding/).

## Session A: Save a Memory

In your first agent session, say in plain language:

> **"Remember this: our team paused the migration this quarter. Reason: waiting on legal review."**

The agent calls `mem_add` under the hood. The result identifies the Markdown path, namespace, indexed chunk count, and source file so you can verify what was written. `- Chunks indexed` counts the whole file's re-index; since 0.7.11 `- Entry chunks` also reports how many indexed chunks the new entry's lines fall in (`unknown` when the count cannot be determined from the chunk spans).

If the agent does not choose the write tool, use the explicit path for your client:

```text
Claude Code: /memtomem:remember Our team paused the migration this quarter because legal review is pending.
Codex CLI: Use $memtomem-remember to save: our team paused the migration this quarter because legal review is pending.
Other MCP clients: Call mem_add with that content and show the written source path.
```

The CLI fallback is also deterministic:

```bash
mm add "Our team paused the migration this quarter because legal review is pending" --tags migration,decision
```

To verify from the CLI:

```bash
mm search "migration paused"
```

The entry you just saved should appear at the top. You can also run `mm web` to browse the dashboard visually.

## End the Session

Close the agent completely. For Claude Code, exit the terminal; for Claude Desktop, quit the app. The memtomem server itself re-launches automatically on the next tool call — no manual restart needed.

## Session B: Recall the Memory

Start a fresh session and ask:

> **"What's our team's migration status? I think we discussed it in an earlier session."**

Guided by the MCP tool descriptions, the agent calls `mem_search` and surfaces the entry from Session A — including the "waiting on legal review" reason.

If it answers from the conversation or does not call memory search, ask explicitly:

```text
Claude Code: /memtomem:search migration legal review
Codex CLI: Use $memtomem-search to find "migration legal review" and show the source.
Other MCP clients: Call mem_search for "migration legal review" and show the source path.
```

Success means the new session returns both the decision and its reason from a memtomem source. A plausible answer without a source is not enough for this verification.

## What Just Happened

```
Session A:  agent → mem_add("migration paused, legal review") → Markdown source
                                                               → SQLite indexes
            (BM25 FTS5 index + optional vector index updated together)

Session B:  agent → mem_search("migration status") → hybrid search
                                                   → same chunk ranked at top
```

The durable source is Markdown and retrieval runs against the local SQLite indexes — no cross-session sync step is required. For how the search engine ranks results, see [Hybrid Search](/ltm/hybrid-search/).

## Common Pitfalls

- **Agent doesn't call `mem_search`.** Use the explicit Claude, Codex, or MCP instruction above instead of relying on automatic tool selection.
- **Empty results.** Run `mm status` to confirm the server connection and namespace list. Session A and Session B may be using different namespaces; the default is whatever `mm init` set.
- **Different clients disagree.** Compare the database path from each client's `mem_status`. For project-local memory, also confirm that both sessions opened the same project root.
- **`mem_add` reports "Similar memories found".** The note was still saved. The warning lists existing memories that are nearly identical to it; check them and merge real duplicates. [Duplicate warning](/ltm/mcp-tools/#duplicate-warning) explains when it appears and how to merge.

## Next Steps

- [Hybrid Search](/ltm/hybrid-search/) — how to tune search when results miss
- [STM Overview](/stm/overview/) — if you want memories injected without even having to ask, add the STM proxy. Adopting it is reversible (`mms eject` restores your original host MCP config).
- [Multi-Agent Collaboration](/ltm/multi-agent/) — namespace design for sharing memory across several agents
