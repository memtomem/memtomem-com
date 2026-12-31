---
title: Add STM to an MCP Server
description: Try the STM proxy with the demo, route calls to an existing MCP server, check the results, and restore the original registration.
---

**Estimated time:** 10–15 minutes

**Goal:** call one tool through STM, confirm the call in durable metrics, and know how to undo the change.

## Is STM the Right Layer?

Use STM when you already have an MCP server and want response compression, caching, or proactive LTM memory surfacing. You do not need STM to store or search durable memory.

Surfacing also depends on how your LTM store searches. With the default settings, ordinary keyword hits from a Minimal-[preset](/guides/installation/#preset-choice) store are not surfaced, so use the English or Korean-optimized preset. See [score filtering](/stm/surfacing/#relevance-gating).

Calls through built-in client tools such as `Read`, `Bash`, or `apply_patch` do not cross the MCP proxy. This guide verifies an actual proxied MCP alias.

## 1. Install and Run the Local Demo

```bash
python --version
uv tool install memtomem-stm
mms --version
mms try
```

`mms try` compares how many characters reach the agent when one bundled tool response is read directly and through STM, and checks that both paths carry the final decision and its evidence. It runs locally, needs no network, no LTM, and no client registration, and changes no configuration. If `mms --version` works but the `try` subcommand is missing, upgrade with `uv tool upgrade memtomem-stm`. The `mms add --import` near the end of its output is an alias of `mms add --from-clients`, which step 3 runs with `--validate`. See the [CLI reference](/stm/cli/#mms-try) for how it works and a sample output.

Then register the bundled demo with the STM proxy:

```bash
mms init --demo --client auto
mms doctor
```

The bundled demo is deterministic, read-only, and needs no Node.js or network. `mms doctor` is successful when it exits 0; WARNs are allowed. An LTM warning concerns only proactive surfacing, not proxying, compression, or caching.

If automatic client detection did not register STM, choose one:

```bash
mms register --client claude
mms register --client codex
mms register --client auto
```

For another JSON-based client, use the Python interpreter of the environment where `memtomem-stm` is installed (or copy the entry written by `mms register --client json`; `mms register` writes `<python> -P -m memtomem_stm` so Python does not prepend the working directory to `sys.path`):

```json
{
  "mcpServers": {
    "memtomem-stm": {
      "command": "/path/to/memtomem-stm/python",
      "args": ["-P", "-m", "memtomem_stm"]
    }
  }
}
```

Restart the client after registration.

> **Upgrading from before 0.7.8 (`GHSA-2p94-5932-5f3p`):** Upgrading preserves existing host registrations. Refresh them so Python starts with `-P`. Include `--config <path>` if you registered a custom proxy configuration.
>
> Run `mms register --client json --replace-registration` in projects with `.mcp.json`, `mms register --client claude --replace-registration` for Claude Code user scope, or `mms register --client codex --replace-registration` for Codex. For manually edited host configurations, insert `"-P"` before `"-m"` in `args`.
>
> If `~/.memtomem/stm_proxy.json` still has an older demo upstream, set `upstream_servers.demo.args` to `["-P", "-m", "memtomem_stm.demo_server"]` (`mms init --demo --resume` leaves an existing entry unchanged).
>
> Then quit MCP hosts and stop old daemons with `mms daemon stop --all` on macOS/Linux (on Windows `--all` does not signal them, so end old daemon processes from Task Manager; if an OTLP `endpoint` fails 0.7.8 validation, fix it first because `mms daemon` loads the config).

## 2. Call the Proxied Demo Tool

Ask the AI client:

```text
Use the memtomem-stm MCP tool demo__demo_search with topic="privacy".
Do not use a built-in file or shell tool.
```

The client may display the fully composed name as `mcp__memtomem-stm__demo__demo_search`. The important part is that the tool appears under `memtomem-stm` and includes the `demo__` prefix.

Check the durable evidence:

```bash
mms doctor
mms stats --source mcp
```

The demo is complete when:

- `mms doctor` exits 0;
- the client lists `memtomem-stm` and `demo__demo_search`;
- the call returns the deterministic privacy result;
- `mms stats --source mcp` contains that MCP call.

To see compression in your client, ask it to read the longer bundled thread. A new `mms init --demo` in STM 0.8.4 or later sets it up like `mms try`: the client receives a table of contents first, then the section it asks for.

```text
Use the demo__demo_issue_thread tool: what was the final decision?
```

## 3. Add a Real MCP Server

Find existing client registrations, then choose which ones to import.

```bash
mms add --from-clients --validate
mms list
mms doctor
```

Importing leaves the original client registration in place unless you explicitly prune it. Verify the STM path before removing a direct path.

For a new stdio server, register it directly. Use a short prefix so the final client-composed name stays under MCP's 64-character limit:

```bash
mms add filesystem \
  --command npx \
  --args "-y @modelcontextprotocol/server-filesystem /ABSOLUTE/PROJECT/PATH" \
  --prefix fs \
  --validate
```

Restart the client, ask it to call an `fs__...` tool, and check `mms stats --source mcp` again. A client may display the final name as `mcp__<server>__<prefix>__<tool>`.

## 4. Remove the Duplicate Direct Path

When the original MCP server and STM alias both appear, preview the cleanup before applying it:

```bash
mms prune --all --dry-run
mms prune --all
```

After pruning, restart the client and verify that the tool is reachable only through the STM prefix.

## 5. Restore the Original Registration

For an imported server, preview and apply the reverse operation:

```bash
mms eject SERVER_NAME --dry-run
mms eject SERVER_NAME
```

`mms eject` restores the recorded host entry, verifies it, and only then removes the STM entry. If restoration fails, the STM entry remains so the server is not silently lost.

For the bundled demo, no host entry existed before setup. Remove it from STM with the regular server-removal command instead:

```bash
mms remove demo
```

## If Verification Fails

- **STM is missing in the client:** rerun `mms register --client ...`, then restart the client.
- **No proxied tools are listed:** run `mms health --names`. It reports connectivity and lists tools omitted because their composed names exceed 64 characters.
- **A tool disappears:** shorten both the STM server name and upstream prefix; the final composed name must stay within 64 characters.
- **Metrics stay empty:** confirm the client called the MCP alias, not a built-in tool.
- **Only LTM surfacing fails:** run `mms health`; proxying can remain healthy while the optional LTM link is unavailable. If the link is up but nothing is surfaced from a Minimal-preset store, see [score filtering](/stm/surfacing/#relevance-gating).

## Next

- [STM Overview](/stm/overview/)
- [Proactive Surfacing](/stm/surfacing/)
- [Compression Strategies](/stm/compression/)
- [STM CLI Reference](/stm/cli/)
- [Troubleshooting](/guides/troubleshooting/)
