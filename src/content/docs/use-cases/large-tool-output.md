---
title: Read Only the Section You Need From a Long MCP Response, With the Related Decision Attached
description: "Try STM with a sample runbook. Preview an 18,000-character tool response as a table of contents, fetch one section, and see the related decision STM adds automatically."
---

**For:** agent users who already run MCP servers. **Format:** setup commands, a short sample MCP server, and two tool calls.

## The problem

A docs-search MCP tool returns a whole operations runbook page. Of its 18,000 characters you need one section, the rollback procedure at the end, but the rest takes up context too. And the decision made last month, "pause the ledger export before rolling back", is not in the runbook. It lives only in memtomem, so the agent misses it unless it searches separately.

memtomem-stm (STM) is a proxy between your MCP servers and the agent. For a server with `selective` compression, it turns a long response into a table of contents (TOC) and then sends only the sections the agent picks. When a response is long enough, it also finds memories related to that tool call in memtomem (LTM) and attaches them to the end. This is called surfacing.

This is a **synthetic demonstration**, not a customer testimonial or a measured token-savings claim.

## The working example

1. Complete [Quick Start](/guides/quickstart/) without the Minimal preset. In the step-by-step setup, initialize with `mm init --preset english --non-interactive --mcp skip` instead. Check that the `Embedding` line in `mm status` does not say `none`. The presets are compared in [Preset choice](/guides/installation/#preset-choice). In the verification run, the keyword-only Minimal preset scored even the most relevant result at 0.0164, below surfacing's default threshold (`min_score` 0.017), so nothing was attached. Before changing a store you already built with Minimal, read [Installation](/guides/installation/).
2. Install STM and register it with your AI client as in [Add STM to an MCP Server](/stm/first-proxy/). That guide counts a run with an LTM warning as a success, but this case needs the LTM link. Confirm it with `mms health`. That command runs with the CLI's settings and environment, so also check that the `PATH`, LTM command and store match when your client starts STM. Connection options are in [LTM Transport](/stm/surfacing/#ltm-transport).
3. Save this sample server as `docs_fixture.py`. It is the server used for verification: one read-only tool that returns an eight-section runbook as a single Markdown text block, with a marker at the very end of the last section.

   ```python
   """Read-only MCP server that returns one long Markdown runbook (needs mcp>=2)."""
   from mcp.server.mcpserver import MCPServer
   from mcp.types import ToolAnnotations

   mcp = MCPServer("docs-fixture")
   SECTIONS = ["Service overview", "Ownership and escalation", "Dashboards", "Deploy procedure",
               "Scaling", "Known alerts", "Data retention", "Rollback procedure"]


   def section(title: str) -> str:
       steps = " ".join(f"{title}, step {i}: record the owner, the expected duration and the "
                        f"dashboard to watch before moving on." for i in range(1, 21))
       last = " Last step: roll back with the gate ROLLBACK_GATE_TERN58." if title == SECTIONS[-1] else ""
       return f"## {title}\n\n{steps}{last}\n"


   @mcp.tool(annotations=ToolAnnotations(read_only_hint=True), structured_output=False)
   def search_docs(query: str) -> str:
       """Search the operations docs and return the best-matching page in full."""
       return "# Billing service runbook\n\n" + "\n".join(section(t) for t in SECTIONS)


   if __name__ == "__main__":
       mcp.run()
   ```

   Add it to STM with `selective` compression, using the file's absolute path:

   ```bash
   mms add docs --command uv --args "run --no-project --with mcp==2.3.0 python '/ABSOLUTE/PATH/docs_fixture.py'" --prefix docs --compression selective --validate
   ```

   To use your own server instead, it must return a long Markdown page as text, like the sample. A response with more than one text block where a block carries `_meta`, or where the blocks carry different `annotations`, skips compression and surfacing. The Python MCP SDK adds a copy of the body to `structuredContent` by default for a tool returning `str` (hence `structured_output=False` above). Before STM 0.8.1, that copy reached the agent in full alongside the TOC; [later releases compress the SDK's default copy too](/stm/compression/).

   STM connects a newly added upstream when it starts, so restart your AI client after adding it.

4. Save the related decision in memtomem:

   ```bash
   mm add "Billing rollback decision: before rolling back the billing service, pause the nightly ledger export with EXPORT_PAUSE_PLOVER5. Reason: a rollback during an export produced duplicate invoices in October." --title "Billing rollback decision" --tags decision,billing
   ```

5. Ask the agent to call `docs__search_docs` with `query="billing rollback"`.

With your own server, use a section title from its actual response, and save a decision that matches the tool call's query. The surfacing query is built from the tool arguments, not from the response body.

The first response is a table of contents instead of the body. Each section has a title (`key`), a size and a preview of its start:

```text
{"type": "toc", "selection_key": "592ced31231646cf", "total_chars": 17875, "ttl_seconds_remaining": 300,
 "entries": [{"key": "Service overview", "size": 2253, ...}, ..., {"key": "Rollback procedure", "size": 2350, ...}],
 "hint": "Call stm_proxy_select_chunks(key='592ced31231646cf', sections=[...]) to retrieve."}
```

Below the table of contents, the saved decision is attached in a `<surfaced-memories>` block:

```text
<surfaced-memories>
## Relevant Memories
...
- **memories/2026-12-11.md** [default] `9e71e01c-...` [weak]: Billing rollback decision: before rolling back the billing service, pause the nightly ledger export ...
</surfaced-memories>
```

Following the TOC's `hint`, the agent calls `stm_proxy_select_chunks(key="592ced31231646cf", sections=["Rollback procedure"])` and receives only the rollback section. Use the `selection_key` your own TOC returned. By default, selection keys are kept in memory only and are valid within the same STM process for a default of 300 seconds, renewed by each successful selection.

## When each part applies

- **Compression:** when the cleaned response fits the character budget (at most 16,000 characters by default), it is not turned into a TOC.
- **Surfacing:** automatic surfacing is attempted only when the cleaned response has at least 5,000 characters by default (`min_response_chars`). An explicit `_context_query` argument from the agent skips only this length check. The search query comes from tool arguments such as `query` or `path`; when it has fewer than 3 words by default (`min_query_tokens`), words from the tool name are added. In this example, STM adds `search docs` to `billing rollback`. If the query is still too short, no search runs. STM suppresses repeat appearances of the same memory across sessions for 7 days by default.
- **Cache:** a response that carries a key for follow-up calls, such as a table of contents, is not cached. A short read-only call repeated with the same arguments can be served from the cache.

Full settings are in [Compression Strategies](/stm/compression/) and [Proactive Surfacing](/stm/surfacing/). For long text without section structure that is read in order, see `progressive` delivery, which uses the offset-based `stm_proxy_read_more`.

## What counts as success?

- The first response is a `"type": "toc"` table of contents, not the body, and the complete MCP result (including `structuredContent`) does not contain content past the last section's preview (`ROLLBACK_GATE_TERN58` for the sample server).
- The `<surfaced-memories>` block below it contains the saved decision.
- The response from `stm_proxy_select_chunks` contains the body of the chosen section.
- In `mms stats`, the tool's row shows fewer characters after compression (`COMP`) than before (`ORIG`). `COMP` counts only the first response, before the surfaced block is attached.

## Where this was verified

The flow above ran on memtomem-stm 0.7.10 and memtomem 0.7.13 (English preset), with the one decision and the sample server above. The tool calls were made by an MCP client script, not an LLM agent. The table counts characters of the text block.

| Step | Characters |
|---|---|
| Response from calling the sample server directly | 17,876 |
| First response delivered by STM (TOC 1,740 + surfaced block) | 2,536 |
| Rollback section received with `stm_proxy_select_chunks` | 2,350 |

- `ROLLBACK_GATE_TERN58` was absent from the complete first MCP result and present only in the selection response. The chunk ID in the surfaced block matched the saved decision.
- In earlier runs, a server using the default Python MCP SDK behavior (`mcp` 2.3.0) also copied the body to `structuredContent`. STM converted the text block to a table of contents but passed the copy through unchanged. STM 0.8.1 and later compress that copy too.
- With the same store on the Minimal preset (keyword search only), STM skipped surfacing (`no_results_score`).
- In an earlier run with an extra short status tool, calling it twice served the second call from the cache, and the TOC response was not cached (`stm_admin` `proxy_stats`: `Cache hits: 1`, `Unstorable: 1`).

This does not demonstrate token savings in real work, that an agent picks the right section, or that surfaced memories are always relevant. For a failed step, use [Troubleshooting](/guides/troubleshooting/).

**Next:** [STM Overview](/stm/overview/), [Hermes Agent recall](/use-cases/hermes-agent/), or [shared memory across clients](/use-cases/shared-memory/).
