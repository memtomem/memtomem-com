---
title: Pick Up a Claude Code Decision in Codex
description: "A synthetic decision walkthrough for people who use more than one AI client: a decision one client saves is found by another client's new session in the same memtomem store."
---

**For:** people who use more than one AI client, such as Claude Code and Codex. **Format:** prompts for each client, with no notebook or sample project.

## The problem

In the morning you settled with Claude Code how to shut down the order queue. In the afternoon you continue the same work in Codex, which knows nothing of that conversation. You explain or paste the decision and its reason again.

When both clients connect to the same memtomem store, a decision saved by one is found by a search in the other's new session. The clients are not linked to each other; both read and write the same store.

This is a **synthetic demonstration**, not a customer testimonial or a measured productivity claim.

## The working example

1. Complete [Quick Start](/guides/quickstart/).
2. Connect both clients as in the [Claude Code](/guides/connect-ai-client/#claude-code) and [Codex CLI](/guides/connect-ai-client/#codex-cli) sections of [Connect an AI Client](/guides/connect-ai-client/).
3. Have each client call `mem_status`, and check that the database path it shows matches `mm status` in the terminal. The `~` in a path stands for that process's home directory, so compare the paths with the home spelled out. If they differ, start with [When the decision does not show up](#when-the-decision-does-not-show-up) below.
4. Save a decision from Claude Code:

   > Use the memtomem MCP tool mem_add to save this note with title "Queue drain decision": "Order-queue shutdown: drain the order queue for 120 seconds before stopping workers, using the switch QUEUE_DRAIN_WREN31. Reason: stopping workers mid-batch left orders half-charged during the September incident."

5. Open a new Codex thread and ask, without naming the switch:

   > Use the memtomem MCP tool mem_search with output_format="structured" to find how we decided to shut down the order queue. Show the decision, its reason, the switch name, and the chunk_id and source_file exactly as returned.

6. Check that the answer contains `QUEUE_DRAIN_WREN31`, the reason, and the source file. Run `mm search "order queue shutdown" --format json` in the terminal and check that its `chunk_id` matches what Codex showed and that its `source` is the same file as Codex's `source_file`. The same file can appear under different paths, such as `/tmp` and `/private/tmp` on macOS.
7. Reverse the direction: save another decision from Codex and find it in a new Claude Code session.

## When the decision does not show up

- **The database paths look different:** each client may start the server with a different environment (`HOME`, `MEMTOMEM_*` variables, config files). Start with [Before You Connect](/guides/connect-ai-client/#before-you-connect).
- **Records from an agent session:** in a session started with a named `agent_id`, `mem_add` calls without an explicit namespace go to the `agent-runtime:<id>` namespace by default (the reserved `agent_id="default"` binds no agent), which a default `mem_search` does not read. To share with other agents, copy to `shared`, the global shared namespace. The full flow is in [Multi-Agent Collaboration](/ltm/multi-agent/).
- **Codex non-interactive runs:** in a run that cannot ask for approval, such as `codex exec`, an MCP call that needs tool approval is refused. In `config.toml`, set `approval_mode = "approve"` under `[mcp_servers.memtomem.tools.<tool name>]` for each tool you use.

## What counts as success?

- A decision saved by one client is found by `mem_search` in the other client's new session.
- The found result's `chunk_id` and source file match the terminal search.
- Both directions give the same outcome.

## Where this was verified

The flow above ran in both directions on Claude Code 2.1.331, Codex CLI 0.172.0 and memtomem 0.7.13 (`mm init --preset minimal`). Both clients ran non-interactively (`claude -p`, `codex exec`), connected through manual MCP entries rather than the plugins, only to a memtomem entry pointing at a temporary store instead of the real one (`--strict-mcp-config`, `--ignore-user-config`). All writes were at user scope.

- The decision saved by Claude Code's `mem_add` was read back in the CLI as chunk `bb684dc1-…`, and a new Codex session returned the same chunk ID and source file through `mem_search`.
- The decision saved by Codex's `mem_add` was read back as chunk `40beac60-…`, and a new Claude Code session returned the same chunk ID and source file.
- Without a per-tool `approval_mode`, `codex exec` did not run the `mem_search` call because it needed approval (`status: failed`).

This does not demonstrate concurrent writes, cross-machine synchronization, sharing project-tier storage (`project_shared`, `project_local`), or automatic conversation capture. Hermes Agent can use the same store too; for recall on every turn, see [Hermes Agent recall](/use-cases/hermes-agent/). For a failed step, use [Troubleshooting](/guides/troubleshooting/).

**Next:** [Memory Across Sessions](/ltm/memory-persistence/) or [Multi-Agent Collaboration](/ltm/multi-agent/).
