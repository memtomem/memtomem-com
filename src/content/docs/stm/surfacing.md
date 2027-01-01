---
title: Proactive Surfacing
description: Learn when STM adds memories to tool responses, how it checks relevance, and how feedback affects future results.
---

When a tool call goes through memtomem-stm, the proxy can use the call to search LTM and add matching memories to the response. The agent doesn’t need to request a separate search. This feature is called **proactive surfacing**.

For supported native tools in Claude Code, `mms hook` returns the memories as `additionalContext` on `PostToolUse` events.

:::note[Surfacing on a keyword-only store]
With the default settings, ordinary search hits from a store made with the Minimal [preset](/guides/installation/#preset-choice) (keyword search only) are not surfaced: they score below the default `min_score`. Use the English or Korean-optimized preset, which also searches with embeddings. See [score filtering](#relevance-gating).
:::

## How It Works

When an agent calls an MCP tool, the STM proxy runs this pipeline:

```
Tool call → Size check → Context extraction → Relevance gate → LTM search → Result filtering → Inject into response
```

A response shorter than `min_response_chars` skips surfacing unless the call carries an explicit `_context_query`, and so does every call while the circuit breaker is open. The relevance gate runs before LTM is called: it skips tools matching `exclude_tools` or `write_tool_patterns`, tools turned off in `context_tools`, calls over the rate limit, and queries too similar to a recent one (see [Safety Mechanisms](#safety-mechanisms)). Result filtering applies to what LTM returns.

No agent code changes are needed, but the call must pass through STM or a supported host hook. Direct calls to an upstream MCP server bypass STM. For Claude Code built-in tools, register `mms hook --host claude` as a host hook (see [`mms hook`](/stm/cli/#mms-hook)); it uses a warm local daemon by default so repeated hook calls do not pay LTM cold-start cost.

| Call surface | Surfacing path |
|---|---|
| MCP server routed through `memtomem-stm` | Proxy response injection |
| Supported Claude Code `PostToolUse` event | `mms hook` → `additionalContext` |
| Direct upstream MCP call | Not surfaced |
| Provider-native memory outside these paths | Not read or indexed automatically |

<a id="5-level-context-extraction"></a>

## Context Extraction

STM needs a search query before it can ask LTM for memories. A per-tool query template wins when one is set; otherwise a non-blank `_context_query` from the agent is used. Without either, STM combines useful values from the call's arguments into one query and, for proxied calls, adds the tool name when the arguments alone fall short of `min_query_tokens` (default `3`). A query still below that floor skips surfacing, so a path-only call such as `fs__read_file(path=...)` can also provide enough search terms.

| Step | Source | Description |
|---|---|---|
| 1 | Tool-specific query template | Pre-defined query patterns mapped to tool names. When a template is set, it is the only source |
| 2 | `_context_query` argument | Explicit search query passed by the agent |
| 3 | Call arguments, combined | Useful argument values combine into one query. Paths and search patterns can be split into words (`/src/auth/jwt_handler.py` → `src auth jwt handler py`), longer text contributes its first sentence, and keys such as `query` and `name` also accept short values. The [upstream guide](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/surfacing.md#how-context-extraction-works) lists the exact rules |
| 4 | Tool name | Added to the argument tokens when they fall short of `min_query_tokens` (proxied calls only) |

Since 0.7.7, Claude Code built-in tool calls that arrive through `mms hook` skip step 4. They build the query from the call's arguments (paths and shell commands) and skip surfacing when fewer than `min_query_tokens` remain — except queries made only of path-argument tokens (such as a bare `Read`), which require `max(1, min_query_tokens - 1)` tokens (`2` at the default `3`): a built-in `Read` of `tests/test_server_tools.py` (`server tools`) or `/etc/hosts` (`etc hosts`) surfaces, while `CHANGELOG.md` (`CHANGELOG`) does not.

The [upstream guide](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/surfacing.md#how-context-extraction-works) lists the rules.

`_context_query` is accepted by the proxy, but it is added to advertised upstream schemas only when `MEMTOMEM_STM_PROXY__ADVERTISE_CONTEXT_QUERY=true`. The default is `false`, so ordinary agents are not asked to synthesize this private hint.

<a id="relevance-gating"></a>

## Result Filtering

Once the [relevance gate](#how-it-works) passes, STM searches LTM and filters what comes back:

1. **LTM search** — Hybrid search for candidate memories. To keep latency low, surfacing asks Core to skip its rerank stage by default (`MEMTOMEM_STM_SURFACING__RERANK=false`). `true` asks for the core's configured reranker, and `none` sends no request and leaves the decision to the core's own configuration. The value is sent only to cores that advertise per-call rerank support; older cores follow their own configuration.
2. **Score filtering** — Filter out results below `min_score` on the RRF scale. With `scale_gated_min_score=true` (the default), STM skips the global or auto-tuned `min_score` when Core reports a recognized non-RRF `score_scale`, such as reranker scores. An RRF threshold cannot be interpreted on that scale. The `max_results` cap still applies. A per-tool `context_tools.<tool>.min_score` always applies. If `score_scale` is missing or unknown, STM keeps the filter. It never rescales scores.

   With Core's default RRF settings, one result list adds at most `1/61` (about 0.0164) to a hit's score, below the default `0.017`, so an ordinary hit passes only when both keyword and vector search find it. The Minimal preset has no embeddings. Its ordinary keyword matches therefore fall below the threshold.

   To use surfacing with the default threshold, switch to the English or Korean-optimized preset. An existing store also needs its vectors rebuilt (see [`mm init`](/ltm/cli/#mm-init)); afterwards, restart your AI client and any running daemons (see [`mms daemon`](/stm/cli/#mms-daemon)) so they pick up the new settings. Alternatively, lower [`min_score`](/stm/configuration/#surfacing-stage-3) to include keyword matches that meet the new threshold.
3. **Namespace exclusion** — Remove retrieved results whose namespace matches an `exclude_namespaces` pattern. Pinned Context is not affected.
4. **Deduplication** — In-session + cross-session (7-day) duplicate prevention

## Injection Modes

How surfaced memories are stitched into the response is controlled by `MEMTOMEM_STM_SURFACING__INJECTION_MODE`. Progressive delivery splits a large response into chunks, with follow-up `stm_proxy_read_more` calls relying on continuing offsets:

| Mode | Behavior |
|---|---|
| `append` (default) | Memories appended below the response. Preserves progressive-delivery offsets and works on the continuing read path. |
| `prepend` | Memories prepended as a header. Skipped on legacy progressive delivery because it would shift `stm_proxy_read_more` offsets. |
| `section` | Memories placed in a dedicated section. Triggers surfacing on progressive continuations. |

Under the experimental [structured delivery](/stm/compression/#structured-chunk-delivery), memories arrive in a separate `stm.supplements.surfacing` field and the response text is left unchanged, so every mode applies, `prepend` included.

## Model-Aware Defaults

STM automatically scales these defaults to the agent's context window size:

| Context window | Compression | Injection size | Result count |
|---|---|---|---|
| ≤ 32K | High compression | Small | Few |
| 32K – 200K | Default | Medium | Default |
| > 200K | Low compression | Large | Many |

## Feedback Loop

Each memory in the surfaced block shows a relevance bucket — `[weak]` / `[related]` / `[strong]` — instead of a raw provider-dependent score. Buckets split a `[min_score, top]` band into thirds.

For results stamped `rrf`, the top is `sum(rrf_weights) / (rrf_k + 1)`, computed from the `runtime_profile` of the Core session that served the search. It falls back to the `2/61` baseline (about 0.033) when the profile is missing, invalid or not a two-leg (BM25 + dense) fusion, or when an older daemon omits the stamp.

Results without a `score_scale` stamp (compact format, older cores), or with a label STM does not recognize, keep the `[min_score, 1.0]` band. A result stamped with a known non-RRF scale, such as reranker logits, gets no bucket label, because no band is meaningful for it.

With the default [block style](#block-style), each memory also exposes its own `memory_id` (a backticked token), so the agent can rate a whole event or rate individual memories one at a time:

- Whole event: `stm_surfacing_feedback(surfacing_id=..., rating="helpful")`
- Specific memories: `stm_surfacing_feedback(surfacing_id=..., ratings=[{"memory_id": ..., "rating": "not_relevant"}])`

When an agent evaluates surfacing quality, the auto-tuner continuously optimizes per-tool relevance thresholds:

- **helpful** → Maintain or lower `min_score` for that tool
- **partially_helpful** → Count as neutral evidence
- **not_relevant** → Raise `min_score` (stricter filtering)
- **already_known** → Count as negative feedback and feed local demotion / dedup behavior

Raises are capped at `min(auto_tune_score_ceiling, max(batch reference, min_score))`, so a configured `min_score` above the batch reference is kept, never lowered. The batch reference is rounded down to the precision Core sends scores at:

- `rrf` results: their `score_ceiling` stamp (or `2/61` without a valid one) at 4 places (`2/61` → `0.0327`).
- Results without a `score_scale`, or with a label STM does not recognize: `2/61` at 2 places (`0.03`).
- An empty or pinned-only batch (no retrieved LTM memories) leaves `min_score` unchanged; a recognized non-RRF scale applies no extra cap.

Stored adjustments are not rewritten: a tool already tuned above the cap filters at the cap from its next search on, while `stm_admin(action="surfacing_stats")` keeps showing the stored value. This applies to the proxy, and to the daemon when `hook.record_feedback_events` is on.

Rating an individual memory `not_relevant` or `already_known` invalidates exactly that memory on the next cache hit, excluding only those memories from injection rather than the whole event.

## Block Style

`MEMTOMEM_STM_SURFACING__BLOCK_STYLE` (0.8.4) sets how much a memory block carries besides the previews. The default `full` shows the list of ratings and a `memory_id` on each memory. `compact` is shorter:

```
_surfacing_id: 0123456789abcdef_
> Rate: `stm_surfacing_feedback(surfacing_id='0123456789abcdef', rating='helpful')`

- **notes/auth_notes.md** [strong]: OAuth2 implementation uses PKCE flow...
```

- One line with a copyable rating call replaces the list of ratings. Memories carry no id, so the agent rates the block as a whole.
- Under [repository scoping](#scoping-by-repository-and-namespace), a memory from a namespace that was searched has no namespace badge. Other badges read `[ns:<namespace>]`.
- A memory that starts with YAML frontmatter is previewed from its `description:` line and body.

Because the setting is part of the daemon's fingerprint, set the same value in the hook, the daemon and every host that shares them.

## Scoping Surfacing per Upstream

Surfacing applies to every upstream by default, but you can durably turn it off (or back on) for a single upstream. This is useful for a third-party server whose calls never match LTM memories (pure wasted latency), or a sensitive upstream whose request context should never become an LTM query:

```bash
mms surfacing <server>          # show current state
mms surfacing <server> off      # disable surfacing for this upstream
mms surfacing <server> on       # re-enable
```

The setting is written as a per-upstream `surfacing_enabled` flag (default `true`) in the shared proxy config (`stm_proxy.json`), so every MCP client that proxies through this `mms` sees the same scope. A running proxy hot-reloads it without a restart, and `mms list` shows the effective state in its SURFACING column. A disabled upstream's calls are skipped before the LTM search and counted as a healthy skip (`upstream_disabled`) in `stm_admin(action="surfacing_stats")`.

For tool-grained or cross-server glob scope, set `MEMTOMEM_STM_SURFACING__EXCLUDE_TOOLS` (matches the `server__tool` pattern).

## Scoping by Repository and Namespace

Since 0.7.7, Claude Code built-in tool calls that arrive through `mms hook` limit their search to the repository that holds the host's `cwd`. With `project_scope_from_cwd` (default `true`) and no pinned namespace, STM searches only these namespaces instead of all of them:

- `claude:<slug>` for every git worktree of that repository and for `cwd` itself
- `shared:<repository directory name>` (left out if the name contains `,` or `*`)
- `default`

The scope applies only when Claude Code has a project directory for one of those worktrees; otherwise the call keeps the unscoped search. A `default_namespace` or `context_tools.<tool>.namespace` takes precedence. Proxied calls are not scoped.

`exclude_namespaces` applies to every call, scoped or not, hook or proxy: a retrieved result whose namespace matches one of its fnmatch patterns is not injected, and neither is a context-window neighbor from such a namespace. Pinned Context is exempt, even with `["*"]`. The defaults drop `claude-plans` (plans from earlier sessions) and `codex` (another host's index).

```bash
# Inject plans and codex memories again, and search every namespace from hooks
export MEMTOMEM_STM_SURFACING__EXCLUDE_NAMESPACES='[]'
export MEMTOMEM_STM_SURFACING__PROJECT_SCOPE_FROM_CWD=false
```

## Safety Mechanisms

Surfacing runs under the following safeguards for resilience and privacy:

- **Circuit breaker** (3-state: closed / open / half-open) — Opens after `circuit_max_failures` consecutive failures (default `3`) and transitions to half-open after `circuit_reset_seconds` (default `60s`). A malformed LTM response counts as a failure: `{}`, a reply without `results`, an item of the wrong shape, or a whitespace-only reply (`{"results": []}` is a healthy empty result)
- **Surfacing timeout** — `3s` hard ceiling per call. A call that arrives while the LTM connection is still starting waits for it within this timeout, then uses the context composition the connected Core supports
- **Rate limit** — `15 calls / minute` ceiling across all tools
- **Write-tool skip** — Skips tools whose name, bare or as `server__tool`, matches `write_tool_patterns`, which is meant for tools with side effects (file writes, deletes)
- **Sensitive-query skip** — STM skips surfacing before contacting LTM if a query matches a credential or email pattern. This includes credentials next to Hangul, kana, Han characters, or accented Latin letters and email addresses followed by a particle. The result appears as `sensitive_query` in `surfacing_stats`. No digest search runs.

  For a query derived from `query_template` or tool arguments, STM checks the raw arguments and the server, tool, and template strings first. If the tool has no template, STM uses an agent-supplied query (`context_query` or `_context_query`) as given and proceeds if it passes the check.

  Skipped calls deliver no memories, including Pinned Context. They create no `surfacing_events` row and send no webhook. You cannot disable this check.
- **Query cooldown** — Skips surfacing when the extracted query has Jaccard similarity `> 0.95` with one seen in the last 5 seconds
- **Cross-session dedup** — Default TTL `604800s` (7 days) via `MEMTOMEM_STM_SURFACING__DEDUP_TTL_SECONDS`
- **Injection size cap** — Default `3000 chars` per injection
- **Local feedback demotion** — Memories repeatedly rated `not_relevant` or `already_known` are filtered before injection once they cross `feedback_demotion_negative_threshold` (default `3` distinct events)
- **Query-text privacy** — By default, `query_retention_days` removes stored raw queries after 30 days. With `persist_query_text=false`, STM stores an `hmac-sha256:` digest keyed by the feedback database. Rows written before 0.7.9 retain `sha256:` digests, which cannot be compared with the newer format.
- **Opportunity log** — The daemon and the proxy with `feedback_enabled` record one `surfacing_opportunities` row for each call that enters surfacing. Each row records the outcome, argument count, path depth, extension for common file types, and a digest of the extracted query. No argument key or value is stored. Rows are about 320 bytes and are deleted with `stats_retention_days`; opt out with `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_ENABLED=false`, or sample calls with `opportunities_sample_rate`. Holdout calls are always recorded.
- **Call identifiers** — The hook passes the host's `session_id`, `cwd`, `tool_use_id` and `agent_id` to the daemon and never logs them. `surfacing_events` rows store `tool_use_id`, `host_session_id` and `host_agent_id`; `cwd` is never stored. Delivered memories are recorded only as keyed hashes of their source path and preview text, with a per-install key
- **Holdout** — With `holdout_rate` above its default `0.0`, eligible injections on Claude Code hook calls through the daemon are withheld at random to measure their effect. A withheld call returns the tool response unchanged and is only recorded; the proxy path never withholds

## LTM Transport

STM talks to LTM over MCP. The default transport spawns `memtomem-server` over stdio, and it can also connect to long-running LTM services over `sse` or `streamable_http`:

```bash
export MEMTOMEM_STM_SURFACING__LTM_MCP_TRANSPORT=streamable_http
export MEMTOMEM_STM_SURFACING__LTM_MCP_URL=https://ltm.example/mcp
export MEMTOMEM_STM_SURFACING__LTM_MCP_HEADERS='{"Authorization":"Bearer ..."}'
```

LTM responses are consumed by the surfacing engine and bypass the proxy compression/cache pipeline.

STM sends its trace ID to the LTM and to upstream servers in the request `_meta` as `com.memtomem/trace_id` (0.8.3; earlier releases sent a `_trace_id` argument).

A `trace_id` is threaded through the surfacing and progressive-delivery path so follow-up reads correlate with the initial chunk in Langfuse (or any OpenTelemetry-style tracer).

## Eligibility and observability

The automatic length gate uses the cleaned source before compression: by default, fewer than 5,000 characters skips surfacing. An explicit `_context_query` bypasses that length gate only, not disabled surfacing, relevance thresholds, or backend availability. The query parameter itself requires schema opt-in.

Observability tools are hidden by default. Set `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS=true` in the child MCP process environment and reconnect. Persistent aggregate statistics do not prove that per-call traces were exported; Langfuse and OTLP are separate opt-in sinks.
