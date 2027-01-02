---
title: Local-First & Privacy
description: Learn where memtomem stores your data, how it handles secrets, and which settings allow it to send data over the network.
---

memtomem stores memories and search indexes on your machine by default. You can configure it to send memory content to a remote embedding provider, LLM, reranker, MCP or LTM server, webhook, Toolgraph server, or Langfuse tracing service.

Local ONNX models also need a network connection to download model files. See [Model Downloads](#model-downloads).

## 30-Second Boundary Check

| Path | Default state | Can content leave this machine? |
|---|---|---|
| SQLite storage, BM25 search, local ONNX embedding/reranking | local | No, unless you separately synchronize or expose the files |
| MCP `stdio`, STM cache/metrics, loopback Web UI | local | No, except for traffic to an upstream MCP server you chose, and a `collection_search` call that names a connected collection (see the live search collections row) |
| Remote Ollama, OpenAI-compatible embedding/LLM, Cohere reranking | opt-in | Yes, to the configured endpoint |
| Remote MCP/LTM, webhooks, Toolgraph, Langfuse | opt-in | Yes, according to that integration's configuration |
| Live search collections (`mm collection`, `collection_search`; 0.7.16) | opt-in, per search | Yes: the query goes to Notion or Slack each time a search names that connected collection |
| `mm search --translate en` (0.7.16) | opt-in, per search | Yes, when the configured LLM endpoint is remote: the query goes to that endpoint for translation |

Live search collections send your query only when a search names a connected collection: Notion (`mcp.notion.com`) searches your workspace; Slack (`slack.com/api`) searches public-channel messages. Connecting contacts the provider too: Notion's sign-in and one fixed check search (`memtomem connection check`), or Slack's token check. If Notion's workspace filter fails, a query can reach the sources connected to your workspace; when memtomem detects that from Notion's answer, it blocks later searches on that connection until you reconnect, on a best-effort basis (see [`mm collection`](/ltm/cli/#mm-collection)).

Collection calls skip memtomem's own search history, caching and webhooks; the MCP client, shell and any proxy keep their own histories. `mm uninstall` does not remove the connection credentials.

### Model Downloads

The [installer](/guides/quickstart/#1-install) downloads uv from GitHub if it is missing, memtomem and its dependencies from PyPI, Python 3.12 through uv, and the search model from Hugging Face.

Local ONNX embedding and reranking run on your machine, but their model files come from the network.

- **Pinned models.** The `fp32` embedding models `intfloat/multilingual-e5-small` and `sentence-transformers/all-MiniLM-L6-v2`, and the multilingual reranker `onnx-community/gte-multilingual-reranker-base` (0.7.17), come from fixed Hugging Face revisions. memtomem fetches the files fastembed opens and checks each runtime file against a SHA-256 digest. The GTE download also includes the model card and license files, which are not checked. There is no fastembed fallback URL for them. A verified cache of that revision loads without a Hub connection, and with `HF_HUB_OFFLINE=1` nothing is downloaded. A GTE reranker that cannot be loaded or fails its check is logged, and search continues without reranking.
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
- **ONNX Runtime telemetry** — Official ONNX Runtime builds from 1.29 upload telemetry to Microsoft on Linux and macOS by default. Since 0.6.8, importing memtomem sets `ORT_DISABLE_TELEMETRY=1` unless the variable is already set. This disables telemetry by default for the server, the `mm` CLI, and the Web UI. To allow uploads, set `ORT_DISABLE_TELEMETRY=0` before importing the package. The Claude Code, Codex, OpenCode, [Antigravity CLI](/guides/connect-ai-client/#antigravity-cli-plugin) and [Cursor](/guides/connect-ai-client/#cursor-plugin) plugins pinned to memtomem 0.8.1, and the [Hermes plugin](/guides/connect-ai-client/#hermes-agent) installed at the 0.8.1 commit, also disable telemetry in the server's launch environment, as does the commit the Hermes catalog currently pins. A server older than 0.6.8 does not set it on import, so a manual entry that launches such a release runs with telemetry on unless the entry sets the variable. The import setting has no effect if a program initializes `onnxruntime` before importing memtomem. On Windows, ONNX Runtime does not read this variable and emits ETW events, which Windows records only while a trace session is collecting.
- **STM proxy** — The default client transport is stdio. Persisted response cache, metrics, and feedback are local SQLite files under `~/.memtomem/`; configured upstream MCP servers and remote LTM transports retain their own network boundaries.
- **No account** — It works without any login or sign-up.
- **Optional external services** — OpenAI-compatible embeddings, Cohere reranking, non-loopback Ollama, external compression/extraction LLMs, remote MCP/LTM, webhooks, Toolgraph, and Langfuse may transmit data to their configured endpoints. Run `mm init` or `mm status` to see remote embedding, LLM, and reranker endpoints. For external LLM calls, STM’s `privacy_scan_enabled` (default on) checks credentials before the call and falls back locally on a hit; disabling it sends the upstream response unscanned and triggers a startup warning for external destinations. The embedding relevance scorer has its own `relevance_scorer.privacy_scan_enabled` (default on): if it detects a match, STM uses BM25 for ranking and sends nothing.

## Filesystem Protection

The data directory (`~/.memtomem/`) is created with `0o700` permissions and its files are written `0o600` (owner read/write only). Separately, the runtime directory that holds the server's pid/lock files (`$XDG_RUNTIME_DIR/memtomem`, or `/tmp/memtomem-<uid>`) is created `0o700` and startup refuses it if group/other access has been left open.

## Secret Protection

memtomem blocks credential-, token-, and key-shaped content from flowing into your stores or wider scopes at several points.

- **LTM secret write guard** — Before saving an entry, LTM checks for 26 patterns that may indicate secrets, including a password in a URL, an `Authorization: Bearer` header, and `*_TOKEN=` / `*_SECRET=` assignments. The check covers the entry’s title, tags, and a copy of the text with JSON-style escapes (`\"`, `\n`, `\t`, `\uXXXX`) resolved. The token patterns use ASCII word boundaries (`[A-Za-z0-9_]`), so tokens directly adjacent to Hangul (including Korean particles), kana, Han characters, or after accented Latin letters are also caught and refused. Existing notes are not rescanned automatically. Audit each tier with `mm mem rescan --scope <tier>` (stored memory chunks) and `mm context rescan --scope <tier>` (Context Gateway artifacts); each covers only its own store.
- **STM sensitive-content detection** — STM excludes responses that match credential patterns from the response cache and selection telemetry. Examples include `sk-…`, `ghp_…`, AWS `AKIA…`, JWTs, and private keys. Detection also covers credentials next to Hangul, kana, Han characters, or accented Latin letters. Under `exposure.profile=strict`, upstream tools whose metadata matches credential patterns are withheld as `sensitive_metadata` (email addresses do not withhold tools), and `otlp.endpoint` is validated against credential patterns even when `otlp.enabled=false`. External LLM compression falls back to local truncation when its privacy scan finds a hit. If the check flags the `missing` text in a `stm_compression_feedback` report, STM stores a placeholder for that text. The bundled STM runtime does not write responses into LTM.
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
- **Sensitive-query skip (`sensitive_query`)** — STM checks the query for credentials and email addresses. If the query comes from raw arguments or a template, STM checks those too. It detects credentials next to Hangul, kana, Han characters, or accented Latin letters, and email addresses followed by a particle.

  A match stops surfacing before STM contacts LTM. STM skips the digest search, delivers no content (including Pinned Context), and emits neither a `surfacing_events` row nor a `surface` webhook. It logs only an opportunity record (`outcome="sensitive_query"`) when `opportunities_enabled=true`.

  You cannot disable this check. For a tool without a configured template, a clean `context_query` or `_context_query` supplied by the agent still permits surfacing even if a different argument contains a secret.
- **Opportunity log** — Each call that entered surfacing records how it ended and the shape of its arguments (their number, a path's depth, a common file extension), never their keys or values. Turn it off with `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_ENABLED=false`.
- **Call identifiers** — Surfacing events store the host's `tool_use_id`, session ID and agent ID, but never the working directory (`cwd`). Delivered memories are recorded only as keyed hashes of their path and preview text.
- **Write-tool skip** — Surfacing is automatically disabled for upstream tools that mutate state.

## No Lock-In

STM imports your existing MCP servers and proxies them, and the move is reversible. `mms eject` restores an imported server to its original host MCP client config, and only removes the STM entry once the restore is verified.

## Trust Boundary & Best Practices

- STM trusts your local AI client and the upstream MCP servers you configure. **Only proxy upstreams you trust.**
- The optional surfacing daemon binds to loopback (`127.0.0.1`) and authenticates with a per-start random token. Do not point `MEMTOMEM_STM_DAEMON__HOST` at a non-loopback address.
- The LTM Web UI (`mm web`) binds to `127.0.0.1` by default and rejects browser cross-origin `/api/*` requests (`GET` and writes) with `403` unless `--trusted-origin <hostname>` explicitly allows the origin.
- Report vulnerabilities via [GitHub security advisory](https://github.com/memtomem/memtomem/security/advisories/new) or contact@dapada.co.kr — not public issues.

## Related

- [LTM Environment Variables](/ltm/configuration/) and [STM Environment Variables](/stm/configuration/) — full privacy-related settings
- [Proactive Surfacing](/stm/surfacing/) — query privacy and gating
- [Context Gateway](/ltm/context-gateway/) — per-tier secret blocking
- [Multi-Agent Collaboration](/ltm/multi-agent/) — redaction on share
