---
title: Pick Up Coding Without Re-explaining Decisions
description: "A synthetic project walkthrough for coding-agent users: save a decision, reopen a session, and retrieve its reason and source."
---

**For:** coding-agent and vibe-coding users. **Format:** prompts and a small sample project, not a Python notebook.

<a id="first-handoff"></a>

## Hand off from Claude Code to Codex

Imagine you capped checkout retries at two. Two tests pass, but you still need to verify that a third retry is blocked. [Try the browser simulation](/ltm/#handoff) or follow the steps below with your own work.

[Connect both plugins](/guides/connect-ai-client/) and [set up the project](/ltm/project-workflows/#before-you-start). Use the same Git worktree and verify that `mem_status` reports the same database in both clients.

1. **Save** · After making a change and running tests in Claude Code, run `/memtomem:handoff save to codex-cli`. Keep the full `handoff_id` from the result.
2. **Brief** · Open a new Codex CLI session and run `$memtomem-brief`. Check recent decisions and locate the matching handoff ID.
3. **Resume** · Replace `<handoff-id>` in `$memtomem-handoff resume <handoff-id>` with the saved UUID. Compare the commit, changed files, test results and next task with your checkout. Resolve any discrepancies before editing.
4. **Harvest** · Add the missing test, verify the result and commit. Run `$memtomem-harvest` and check which decisions and reasons were saved.

In another session, try `$memtomem-brief retry` to find the reasoning, such as why a third retry exceeded the five-second timeout. [Copy commands by agent](/ltm/project-workflows/#agent-commands)

The separate sample below lets you practice storage and retrieval without plugins.

## The problem

You agreed on a retry policy yesterday. Today you open a new chat and need its reason again. Permanent rules still belong in `AGENTS.md` or `CLAUDE.md`; memtomem gives you an explicit way to save and retrieve past decisions and evidence.

This is a **synthetic demonstration**, not a customer testimonial or a measured productivity claim.

## The working example

Our sample keeps an old authentication callback during a staged rollout. Its ADR names the compatibility reason, rollback flag, and retry settings.

1. Complete [Quick Start](/guides/quickstart/) and [Connect an AI Client](/guides/connect-ai-client/).
2. Explicitly save the sample retry decision and reason.
3. Open a new session and ask the agent to search memory.
4. Check the returned decision, reason, and original source path.

Use [Memory Across Sessions](/ltm/memory-persistence/) for the full save/reopen/recall procedure. Claude Code and Codex have separate copyable instructions there; other clients can request `mem_add` and `mem_search` directly.

## Try the sample

[Open the sample project and Korean instructions](https://github.com/memtomem/memtomem/tree/v0.7.17/examples/onboarding/retry-policy)

The isolated `demo.py` verifies an empty store, a saved decision, source-backed ADR retrieval, and cleanup. It uses no API key or embedding model, does not register a client, and leaves your normal memory store untouched. Installing the packages for the first time still needs internet access.

Its four success markers are:

```text
PASS empty-store
PASS decision-round-trip
PASS adr-source
PASS fixture-preserved-and-state-cleaned
```

These markers prove CLI persistence, **not** that an AI client called the memory tools in a new session. Perform that separate check yourself.

## A practical follow-up: consult the ADR before changing code

From the sample directory:

```bash
mm index docs/auth-callback-adr.md
mm search "legacy callback" --format context
```

Then ask your coding agent:

> Do not edit code yet. Search memtomem for "legacy callback".
> Show the compatibility reason, rollback flag, and source path.
> Propose a change only after checking that evidence.

The result should identify `/api/auth/legacy-callback`, older-client compatibility, and `AUTH_CALLBACK_V2_ENABLED`. The sample also has a small standard-library test; passing it does not certify a real service.

## What counts as success?

- The new session actually uses the memory tool.
- The result includes the saved reason and source, not just a plausible answer.
- The ADR can be retrieved after explicit indexing.
- If two clients are compared, both show the same store and compatible project context.

This does not demonstrate automatic conversation capture, cross-machine synchronization, or a measured reduction in coding errors. Agent subscriptions are separate from the no-API CLI sample. For a failed step, use [Troubleshooting](/guides/troubleshooting/).

**Next:** [Index existing content](/ltm/index-and-import/), [learn the LangGraph path](/use-cases/langgraph/), or [let Hermes Agent recall decisions](/use-cases/hermes-agent/).
