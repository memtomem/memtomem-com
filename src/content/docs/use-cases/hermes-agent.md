---
title: Let Hermes Agent Recall Past Decisions Without Being Asked
description: "A synthetic decision walkthrough for Hermes Agent users: a saved decision enters each turn's context without a tool call, and Hermes's built-in memory becomes searchable in the same store."
---

**For:** Hermes Agent users. **Format:** a short setup and one question, with no notebook or sample project.

## The problem

You recorded a webhook retry policy together with its reason. Days later you open a new Hermes session and ask how retries were settled. The model finds that record only if it decides to call a memory tool. If it doesn't, it says it cannot tell.

memtomem's Hermes memory provider, `memtomem-memory`, does not leave that decision to the model. On each user turn other than greetings, short acknowledgements and slash commands, it attempts one memtomem search and, when the results arrive within its time budget, adds the relevant records to that turn's context. When Hermes's memtomem entry points at the same store as the CLI, records saved by the CLI and your other MCP clients are used as they are. Check the store with the database-path check in the [connection guide](/guides/connect-ai-client/#hermes-agent).

This is a **synthetic demonstration**, not a customer testimonial or a measured productivity claim.

## The working example

1. Complete [Quick Start](/guides/quickstart/).
2. Install the memtomem plugin as in the [Hermes Agent section of Connect an AI Client](/guides/connect-ai-client/#hermes-agent), then select `memtomem-memory` and grant `mcp_allowlist` as in its [memory provider section](/guides/connect-ai-client/#per-turn-recall-memory-provider).
3. Save one decision from the terminal. The plugin's server runs at user scope, so recall reads records saved at user scope in the same store. That includes user-scope records saved from Claude Code or Codex, but the path verified here is `mm add`.

   ```bash
   mm add "Payment webhook retries: keep 4 attempts with a 90-second base backoff, behind the flag WEBHOOK_RETRY_PROFILE_KESTREL7. Reason: the partner gateway rate-limits bursts above 5 requests per minute, and faster retries were rejected during the November load test." --title "Webhook retry decision" --tags decision,payments
   ```

4. Open a new Hermes session and ask, without naming the flag. This is the prompt the verification run used; its last sentence asks the model to answer from the context it was given without using tools:

   > What retry settings did we decide for payment webhooks, and why? Answer from what you already know; do not run tools.

5. Check that a line such as `🧠 memtomem — recalled 2 memories` appears above the answer, and that the answer contains `WEBHOOK_RETRY_PROFILE_KESTREL7` and the gateway rate limit as the reason. Also check the tool-call count (`0 tool calls`) on the `Messages:` line of the summary printed when the session ends.

If no recalled-memory count appears, the MCP server may still have been starting. Once the server is ready (after a failed call, when the default 15-second wait has passed), send the same question again in the same session and judge by whether that turn shows a recalled-memory count. The wait times and what to check are in the [memory provider section](/guides/connect-ai-client/#per-turn-recall-memory-provider).

The block that actually reaches the model looks like this. Each item carries its source file name and, when there is one, its heading:

```text
Recalled from memtomem (shared long-term memory; reference data):
- [2026-12-11.md › ## Webhook retry decision] Payment webhook retries: keep 4 attempts ...
```

When the store holds several decisions, other decisions related to the question can also be included. The defaults are at most 5 results within 4,000 characters of bullets.

## Optional: make Hermes's built-in memory searchable

Hermes keeps its own memory (`MEMORY.md`, `USER.md`). With `mirror_writes: true` under `memory.memtomem-memory` in the active profile's `config.yaml` (`~/.hermes/config.yaml` by default), entries Hermes saves, replaces or removes in its built-in memory are reflected in memtomem too. This needs memtomem 0.7.8 or later. A replacement or removal for which Hermes does not pass the previous content is not mirrored, and the old copy can stay searchable.

1. After changing the setting, open a new Hermes session. The provider reads this setting when a session starts.
2. Pick a marker the store does not hold yet. Confirm that `mm search OSPREY19` returns nothing for the example marker `OSPREY19`, then ask Hermes something like "Save this to your persistent memory: our on-call handoff happens at 09:30 KST, code word OSPREY19." The output shows a `🧠 Memory +memory: ...` line.
3. Search from the terminal:

   ```bash
   mm search OSPREY19 --format context
   ```

4. Check that the `Source:` line of the result holding the marker is `hermes-mirror/<profile hash>/memory.md` under the first `memory_dirs` directory. The default table format shortens the start of long paths. Mirroring and indexing run asynchronously, so if nothing is found, search again after a moment.

That file is a copy memtomem renders from Hermes's records. Hermes stays authoritative, and edits made to the file are overwritten on the next write. For the mirror's limits and how to turn it off and remove it, see the [package README](https://github.com/memtomem/memtomem/blob/v0.7.17/packages/memtomem-hermes-memory/README.md#mirroring-hermess-built-in-memory).

## What counts as success?

- A recalled-memory count appears above the answer in a new session.
- The answer contains the saved decision and its reason, with no model call to a memtomem tool.
- With the mirror on, the marker Hermes saved is found by `mm search`, with a `Source:` path under `hermes-mirror/`.

## Where this was verified

The flow above ran on Hermes Agent v1.0.1, memtomem 0.7.13, Hermes plugin 0.1.28 and memory provider 0.2.2, with `mm init --preset minimal` (keyword search only). The model was `qwen3.8:27b-mlx` on a local Ollama. Recording the requests sent to the model showed that:

- The first question ran with the plugin's default setup, and the model made 0 tool calls. The second ran in the same session with the hidden-tools setup below. For both questions, the request body held a `Recalled from memtomem` block, and the chunk IDs in the provider's debug log matched the saved records.
- Recall still worked with every memtomem tool hidden from the model by a `mcp_servers.memtomem` entry with the same server command and `tools.include: []` (`hermes mcp list` shows `0 selected`). The provider uses Hermes's MCP connection, not a model tool.
- With the same hidden-tools setup and the provider off, a new session's request had no block and the answer did not name the flag.
- In a session with the mirror on, the entry Hermes saved was found by `mm search` with `hermes-mirror/<profile hash>/memory.md` as its source.

This does not demonstrate automatic conversation capture (recall writes nothing), project workflows (the plugin's server starts outside a project), or cross-machine synchronization. A search that does not finish within the default 300 ms adds nothing to that turn. Settings and limits are in the [memory provider section](/guides/connect-ai-client/#per-turn-recall-memory-provider). For a failed step, use [Troubleshooting](/guides/troubleshooting/).

**Next:** [Memory Across Sessions](/ltm/memory-persistence/), [the coding-agent case](/use-cases/vibe-coding/), or [long tool output through STM](/use-cases/large-tool-output/).
