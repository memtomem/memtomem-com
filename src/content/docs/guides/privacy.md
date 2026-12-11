---
title: Local-First & Privacy
description: How memtomem keeps local-first defaults, protects secrets, and makes optional network boundaries explicit.
---

memtomem is local-first: its default stores and search indexes live on your machine. Memory content is sent only across boundaries you configure, such as a remote embedding/LLM/rerank provider, remote MCP/LTM transport, webhook, Toolgraph server, or Langfuse tracing. Separately, local ONNX models download their model files over the network (see [Model Downloads](#model-downloads)).

## 30-Second Boundary Check

| Path | Default state | Can content leave this machine? |
|---|---|---|
| SQLite storage, BM25 search, local ONNX embedding/reranking | local | No, unless you separately synchronize or expose the files |
| MCP `stdio`, STM cache/metrics, loopback Web UI | local | No, except for traffic to an upstream MCP server you chose, and a `collection_search` call that names a connected collection (next row) |
| Remote Ollama, OpenAI-compatible embedding/LLM, Cohere reranking | opt-in | Yes, to the configured endpoint |
| Remote MCP/LTM, webhooks, Toolgraph, Langfuse | opt-in | Yes, according to that integration's configuration |
| Live search collections (`mm collection`, `collection_search`; 0.7.16) | opt-in, per search | Yes: the query goes to Notion or Slack each time a search names that connected collection |
| `mm search --translate en` (0.7.16) | opt-in, per search | Yes: the query goes to the configured LLM provider for translation |

Live search collections send your query only when a search names a connected collection: Notion (`mcp.notion.com`) searches your workspace, Slack (`slack.com/api`) searches public-channel messages. Connecting sends requests too: `mm collection connect notion` signs in through OAuth and runs one fixed search (`memtomem connection check`) before it saves the connection, and `mm collection connect slack` sends the token to Slack's `auth.test`. Every provider request carries your credentials. A Notion connection that exposes Notion AI search is refused before any query is sent; but if Notion answers a search with something other than a workspace search, that query may already have reached the sources connected to the workspace, and memtomem blocks the connection only on a best-effort basis (see [`mm collection`](/ltm/cli/#mm-collection)). Collection calls skip memtomem's own search history, caching and webhooks; the MCP client, shell and any proxy keep their own histories. `mm uninstall` does not remove the connection credentials.

### Model Downloads

Local ONNX embedding and reranking run on your machine, but their model files come from the network.

- **Pinned models.** The `fp32` embedding models `intfloat/multilingual-e5-small` and `sentence-transformers/all-MiniLM-L6-v2`, and the multilingual reranker `onnx-community/gte-multilingual-reranker-base` (0.7.17), are fetched from a fixed Hugging Face revision: only the files fastembed opens, each runtime file checked against a SHA-256 digest (the GTE reranker's download also brings its model card and license files, which are not checked). There is no fastembed fallback URL for them. A verified cache of that revision loads without a Hub connection, and with `HF_HUB_OFFLINE=1` nothing is downloaded. A GTE reranker that cannot be loaded or fails its check is logged, and search continues without reranking.
- **Other catalog models**, including the default `rerank.model` `Xenova/ms-marco-MiniLM-L-6-v2`: when a model is needed and its Hugging Face snapshot is not in the cache, the files are downloaded from the Hugging Face Hub. If that download fails, fastembed can fall back to its own download URL. A model cached only through that fallback has no Hugging Face snapshot, so while online each load downloads from the Hub again and uses the fallback copy only if that fails.
- **Local artifacts.** An embedding model with a non-`fp32` `embedding.onnx_variant` loads the locally exported artifact in `embedding.onnx_artifact_path` instead of downloading.

What is fetched is model files (weights, tokenizer and configuration, and for the GTE reranker its model card and license files); no memory content is sent. memtomem turns huggingface_hub telemetry off for these downloads.

- fastembed models are cached in `~/.memtomem/cache/fastembed/` (created with mode `0700` on macOS and Linux when memtomem creates the default directory; existing caches keep their prior mode until `chmod 700 ~/.memtomem/cache/fastembed`, and custom `MEMTOMEM_FASTEMBED_CACHE` / `FASTEMBED_CACHE_PATH` paths or Windows permissions are unchanged). Move the cache with `MEMTOMEM_FASTEMBED_CACHE` (checked first) or `FASTEMBED_CACHE_PATH`. memtomem applies only `MEMTOMEM_*` keys from a `.env` file, so set `FASTEMBED_CACHE_PATH` in the shell environment or the client's `env`. `rerank.provider=local` (sentence-transformers) uses the default Hugging Face cache instead.
- While online, `mm warmup` downloads and loads the configured local models ahead of time.
- Keyword-only mode (`embedding.provider=none`, the Minimal preset) downloads no embedding model.

For an all-local setup, use the Minimal path or the local ONNX path (which downloads model files; see [Model Downloads](#model-downloads)), keep Web UI and daemons on loopback, and do not configure optional remote providers.

## Local-First Defaults

- **Storage** — The default store is local SQLite (`~/.memtomem/`). The MCP stdio path exposes no network port; `mm web` binds to loopback by default.
- **Embeddings** — Keyword-only mode needs no embedding service. The built-in ONNX (fastembed) provider runs inference locally and downloads its model files as described in [Model Downloads](#model-downloads); Ollama and OpenAI-compatible providers are optional configured boundaries.
- **Reranking** — When you enable reranking, the default provider is local ONNX (fastembed) — no external API required.
- **ONNX Runtime telemetry** — Official ONNX Runtime builds from 1.29 upload telemetry to Microsoft on Linux and macOS by default. From memtomem 0.6.8, importing the package sets `ORT_DISABLE_TELEMETRY=1`, so the server, the `mm` CLI and the web UI all run with it off. A value already in the environment is left alone; set `ORT_DISABLE_TELEMETRY=0` yourself to allow the upload. The Claude Code, Codex, OpenCode, [Antigravity CLI](/guides/connect-ai-client/#antigravity-cli-plugin) and [Cursor](/guides/connect-ai-client/#cursor-plugin) plugins pinned to memtomem 0.7.17, and the [Hermes plugin](/guides/connect-ai-client/#hermes-agent) installed at the 0.7.17 commit, also pass the same value in the server's launch environment, as does the commit the Hermes catalog currently pins. A server older than 0.6.8 does not set it on import, so a manual entry that launches such a release runs with telemetry on unless the entry sets the variable. It does not cover a program that initializes `onnxruntime` before importing memtomem. On Windows, ONNX Runtime does not read this variable and emits ETW events, which Windows records only while a trace session is collecting.
- **STM proxy** — The default client transport is stdio. Persisted response cache, metrics, and feedback are local SQLite files under `~/.memtomem/`; configured upstream MCP servers and remote LTM transports retain their own network boundaries.
- **No account** — It works without any login or sign-up.
- **Opt-in external paths** — OpenAI-compatible embeddings, Cohere reranking, non-loopback Ollama, external compression/extraction LLMs, remote MCP/LTM, webhooks, Toolgraph, and Langfuse may transmit data to their configured endpoint; `mm init` and `mm status` surface configured remote embedding, LLM, and reranker endpoints so non-local boundaries stay visible. On STM's external-LLM path, `privacy_scan_enabled` (default on) checks credentials before the call and falls back locally on a hit; disabling it sends the upstream response unscanned and triggers a startup warning for external destinations. The embedding relevance scorer has its own `relevance_scorer.privacy_scan_enabled` (default on): on a hit the pass is ranked with BM25 and nothing is sent.

## Filesystem Protection

The data directory (`~/.memtomem/`) is created with `0o700` permissions and its files are written `0o600` (owner read/write only). Separately, the runtime directory that holds the server's pid/lock files (`$XDG_RUNTIME_DIR/memtomem`, or `/tmp/memtomem-<uid>`) is created `0o700` and startup refuses it if group/other access has been left open.

## Secret Protection

memtomem blocks credential-, token-, and key-shaped content from flowing into your stores or wider scopes at several points.

- **LTM secret write guard** — LTM write paths check 26 secret patterns before saving, including a password in a URL, an `Authorization: Bearer` header, and `*_TOKEN=` / `*_SECRET=` assignments. The guard also reads the title and tags an entry is written with, and a copy of the text with JSON-style escapes (`\"`, `\n`, `\t`, `\uXXXX`) resolved. The token patterns use ASCII word boundaries (`[A-Za-z0-9_]`), so tokens directly adjacent to Hangul (including Korean particles), kana, Han characters, or after accented Latin letters are also caught and refused. Previously stored notes are not rescanned automatically; audit them per tier with `mm mem rescan --scope <tier>` (stored memory chunks) and `mm context rescan --scope <tier>` (Context Gateway artifacts); each covers only its own store.
- **STM sensitive-content detection** — Responses containing credential patterns (for example `sk-…`, `ghp_…`, AWS `AKIA…`, JWTs, private keys — including credentials directly adjacent to Hangul, kana, Han, or accented Latin letters) are excluded from the response cache and selection telemetry. Under `exposure.profile=strict`, upstream tools whose metadata matches credential patterns are withheld as `sensitive_metadata` (email addresses do not withhold tools), and `otlp.endpoint` is validated against credential patterns even when `otlp.enabled=false`. External LLM compression falls back to local truncation when its privacy scan finds a hit. A `stm_compression_feedback` report whose `missing` text the screen flags is stored as a placeholder instead of the text. The bundled STM runtime does not write responses into LTM.
- **STM error-text summaries** — Exception messages can quote a URL query, an argument or part of a header back, so STM does not store or show them.
  - **Calls that raise:** when a proxied call raises, the error the MCP client receives, `proxy_metrics.error_message`, the `startup connect failed` line in `stm_proxy_health` and the `extract_error` / `index_error` columns name the exception type (`ConnectError`, `HTTP 401 (HTTPStatusError)`), as do runtime log lines.
  - **Upstream `isError` results:** these still reach the client unchanged; only their stored row is summarized as `upstream isError (<n> chars)`.
  - **What is kept:** failures STM composes itself (open circuit breaker, oversize response, policy denial) keep their message; logged tracebacks keep their frames and each exception's class, and the message becomes `[message withheld]`. `MEMTOMEM_STM_LOG_EXCEPTION_TEXT=true` restores the full text in the server and daemon logs (read at startup); the hook and the configuration-failure stderr line always withhold it. Records below WARNING from loggers outside `memtomem_stm` stay out of the logs unless `MEMTOMEM_STM_LOG_DEPENDENCIES` is set.
- **Indexing credential exclusion** — LTM indexing applies a built-in credential denylist (`oauth_creds.json`, `credentials*`, `id_rsa*`, `*.pem`, `*.key`, `.ssh/**`, …). A user `!negation` pattern cannot re-enable these built-in patterns.
- **Re-scan on share** — When `mem_agent_share` copies a memory into a wider namespace, the redaction guard re-scans it, and secret-looking content is blocked at share time.
- **Context Gateway** — Writing or moving to the `project_shared` tier (git-tracked) hard-refuses on a detected secret, with no `--force` valve (git history is permanent). The `user` and `project_local` tiers allow an override after review, except for settings sync: a canonical `.memtomem/settings.json` that holds a credential is refused at every tier, because the canonical is tracked by git.

## Query Privacy (STM Surfacing)

STM surfacing extracts a query from each tool call to search LTM. You control how that query text is retained.

- `MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT=false` — Store an `hmac-sha256:<16-hex>` digest, keyed by the feedback database, instead of the raw text (rows written before 0.7.9 keep their `sha256:` digests). The `surface` webhook's `query` sends the same digest.
- `MEMTOMEM_STM_SURFACING__QUERY_RETENTION_DAYS` (default `30`) — Clear raw query text retained in the feedback DB after the given number of days.
- **Sensitive-query skip (`sensitive_query`)** — Calls whose query — or raw arguments/template when the query is derived from them — matches a credential or email pattern (including credentials adjacent to Hangul, kana, Han, or accented Latin letters, and email addresses followed by an attached particle) skip surfacing before LTM: no digest search runs, nothing is delivered (including Pinned Context), no `surfacing_events` row or `surface` webhook is emitted, and only an opportunity record (`outcome="sensitive_query"`, when `opportunities_enabled=true`) is logged. There is no switch to turn this gate off; a clean agent-supplied `context_query` / `_context_query` on a tool without a configured template still surfaces even when another argument carries a secret.
- **Opportunity log** — Each call that entered surfacing records how it ended and the shape of its arguments (their number, a path's depth, a common file extension), never their keys or values. Turn it off with `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_ENABLED=false`.
- **Call identifiers** — Surfacing events store the host's `tool_use_id`, session ID and agent ID, but never the working directory (`cwd`). Delivered memories are recorded only as keyed hashes of their path and preview text.
- **Write-tool skip** — Surfacing is automatically disabled for upstream tools that mutate state.

## No Lock-In

STM imports your existing MCP servers and proxies them in front — but the move is reversible. `mms eject` restores an imported server to its original host MCP client config, and only removes the STM entry once the restore is verified.

## Trust Boundary & Best Practices

- STM trusts your local AI client and the upstream MCP servers you configure. **Only proxy upstreams you trust.**
- The optional surfacing daemon binds to loopback (`127.0.0.1`) and authenticates with a per-start random token. Do not point `MEMTOMEM_STM_DAEMON__HOST` at a non-loopback address.
- The LTM web UI (`mm web`) binds to `127.0.0.1` by default and rejects browser cross-origin `/api/*` requests (`GET` and writes) with `403` unless `--trusted-origin <hostname>` explicitly allows the origin.
- Report vulnerabilities via [GitHub security advisory](https://github.com/memtomem/memtomem/security/advisories/new) or contact@dapada.co.kr — not public issues.

## Related

- [LTM Environment Variables](/ltm/configuration/) and [STM Environment Variables](/stm/configuration/) — full privacy-related settings
- [Proactive Surfacing](/stm/surfacing/) — query privacy and gating
- [Context Gateway](/ltm/context-gateway/) — per-tier secret blocking
- [Multi-Agent Collaboration](/ltm/multi-agent/) — redaction on share
