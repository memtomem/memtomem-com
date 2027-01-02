---
title: Troubleshooting
description: Troubleshoot Python installation, initialization, search, MCP clients, the Web UI, and STM in setup order.
---

Start at the failed step. Each fix ends with the command or guide section to retry.

## 1. Environment and Installation

### Python is too old or missing

```bash
python --version
uv python find 3.12
```

memtomem requires Python 3.12 or later. For pipx or pip, check `python --version` (on Windows, try `py --version`).

When a `uv tool install` or `uvx` command specifies `--python 3.12`, uv looks for Python 3.12 and downloads it by default if needed.

If you have only a newer version, uv reports `No interpreter found for Python 3.12` when offline or when `python-downloads = "never"` or `"manual"`. Install Python 3.12 first or change `3.12` in the command to your installed version, for example `--python 3.13`. The command `uv python install 3.12` can download Python with `"manual"` but not with `"never"`.

Then retry [Quick Start → Install and Initialize](/guides/quickstart/#2-run-setup).

### `uv: command not found`

Install `uv` from its [official installation guide](https://docs.astral.sh/uv/getting-started/installation/), reopen the terminal, and verify:

```bash
uv --version
```

### `mm: command not found` / `mms: command not found`

The executable directory may not be on `PATH`. Run the command for your installer and reopen the terminal:

```bash
uv tool update-shell
```

For pipx, use `pipx ensurepath`. Then retry `mm --version` or `mms --version`.

### `mm --version` prints an old version

```bash
uv tool install 'memtomem[all]' --refresh
mm --version
```

## 2. Initialization

### The setup wizard is unclear or a model download fails

Return to a deterministic no-download baseline:

```bash
mm init --preset minimal --non-interactive --mcp skip
mm status
```

Minimal is BM25-only and does not download an embedding model. Add English (Recommended) or Korean-optimized semantic search only after this path works.

If the installer or `mm setup` reported that semantic search is off, run the commands it printed. Running the installer or `mm setup` again keeps the keyword-only store.

### Configuration or database is not created

Run `mm status` and read the configuration and database paths it reports. Confirm the current user can write to the parent directory and that `~/.memtomem/` is not owned by another account. Retry initialization; do not delete the directory or database as a first recovery step.

## 3. LTM Write and Search

### What `mm status` should show

Healthy output includes storage and database paths, an embedding provider, and index counts. Zero chunks are normal before the first add or index.

```bash
mm status
mm status --json
```

### `mm add` cannot write

1. Read the database and memory paths from `mm status`.
2. Confirm the current user owns and can write to those directories.
3. Retry with a short, non-sensitive sentence.
4. If a project-local tier is involved, run from the intended Git project root.

Return to [Quick Start → Verify a Memory Round Trip](/guides/quickstart/#3-verify-a-memory-round-trip).

### `mm search` returns no results

- Confirm `mm status` shows at least one chunk after add or index.
- With the Minimal preset, search for words that appear exactly in the saved source.
- If a namespace was used, pass the same namespace or use the agent-specific search flow.
- For external files, confirm the returned source count changed after `mm index` or import.

```bash
mm search "EXACT_WORDS_FROM_THE_SOURCE"
```

See [Index and Import Existing Content](/ltm/index-and-import/) to check sources and repeat indexing.

If you see `source_unmanaged` when editing or deleting a chunk by ID, edit or remove the external file directly and reindex. This applies to the Web UI chunk routes and to MCP calls (`mem_edit`, `mem_delete`, or the `mem_do` actions `edit` and `delete`).

The error means you indexed a file by explicit path outside all managed locations — `indexing.memory_dirs` (`MEMTOMEM_INDEXING__MEMORY_DIRS`), registered project tiers, and `~/.memtomem/uploads`.

## 4. Plugin and MCP Connection

### The client does not support plugin commands

Claude Code and Codex have the official plugin paths documented on this site. Other clients may not recognize `/plugin` or `codex plugin`; use their MCP-only configuration from [Connect an AI Client](/guides/connect-ai-client/) instead.

### The agent cannot see memtomem tools

- A manual MCP-only entry must use `memtomem-server`; `memtomem` and `mm` are CLIs. An official plugin may use its own pinned launch command.
- Restart the client or open a new session after changing configuration.
- In a Claude Code session, run `/mcp`; in Codex, run `codex mcp list`. In OpenCode, inspect the exact `mcp.memtomem` key.
- Ask the client to call `mem_status` explicitly.

### Claude automation does nothing after a plugin update

The [optional automation plugin](/guides/connect-ai-client/#optional-automation-plugin) runs its hooks only when `mm --version` reports exactly the Core release it was reviewed with, and updating the plugins does not upgrade the CLI. Upgrade it, confirm the version, then start a new Claude Code session:

```bash
mm upgrade --version 0.8.1
mm --version
```

Each skipped hook is logged to `~/.claude/memtomem-automation/hook.log`, or to `$CLAUDE_PLUGIN_DATA/hook.log` when Claude Code sets that variable. The hooks also need `uv` on the `PATH` Claude Code runs them with.

### A GUI client cannot find `memtomem-server`

GUI apps may start with a different `PATH` from the terminal. Find the installed executable:

```bash
command -v memtomem-server
```

Use that absolute path as the configured `command`, then fully restart the app. On Windows, use `where memtomem-server`.

<a id="plugin-commands-or-tools-appear-twice"></a>

### MCP servers or tools appear twice

The duplication affects MCP server namespaces and tools, not necessarily the plugin's slash commands or skills. Resolve it according to the client:

- **Claude Code:** run `/mcp`. The plugin signature is `uvx --python 3.12 --from memtomem[onnx]==0.8.1 memtomem-server`; an exact manual match runs one server, while a different command runs both `mcp__memtomem__mem_*` and `mcp__plugin_memtomem_memtomem__mem_*`. Keep the plugin with `claude mcp remove memtomem`, or keep the manual server with `/plugin uninstall memtomem@memtomem`. You can also retain the plugin commands by giving the manual entry the exact plugin signature.
- **Codex:** run `codex mcp list`. `[mcp_servers.memtomem]` takes precedence over the plugin and runs one server. A different name such as `[mcp_servers.memtomem-local]` runs both; rename it to `memtomem` or remove it to use the plugin server.
- **OpenCode:** keep the manual entry at the exact `mcp.memtomem` key, or remove it to use the plugin server. A different key such as `mcp."memtomem-local"` runs both.
- **Antigravity CLI:** the plugin's server is named `memtomem_memtomem`, so a hand-registered `memtomem` entry always runs beside it. Remove the manual entry with `agy mcp remove memtomem`, or keep it and suppress the plugin's server with `mm doctor --mcp-client agy --reconcile keep-manual --apply`.

If you keep a manual entry, it takes precedence: the plugin's commands and skills talk to that server, with the manual entry's environment. For the plugin's [`harvest` workflow](/ltm/project-workflows/#review-coverage) outside `topic` mode, that entry needs `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`, as the [manual registrations](/guides/connect-ai-client/#before-you-connect) show; without it, `harvest` stops before writing whenever a coverage call is due.

For Claude Code, Codex and the Antigravity CLI, `mm doctor --mcp-client claude` (or `codex`, `agy`) reports whether a manual registration and the plugin would start two servers. `--reconcile keep-manual` or `keep-plugin` previews a repair and `--apply` makes it, keeping a backup of the edited file. See [`mm doctor`](/ltm/cli/#additional-diagnostics-and-review).

Start a new session after changing the registration. See [Connect an AI Client](/guides/connect-ai-client/) for the complete coexistence choices.

### Two clients return different memories

Call `mem_status` in both clients and compare database paths. Project-local memory also requires the same project root and scope. Matching package versions alone does not make different databases share content.

## 5. Web UI

### The browser does not open or the page is unavailable

```bash
mm web --open
mm web status
```

The default server binds to loopback. Background Web UI logs are in `~/.memtomem/logs/web.log`. Do not bind it to a public interface without the controls described in [Operations & API](/ltm/operations/).

## 6. STM Proxy

### The proxy does nothing

```bash
mms status
mms health
mms doctor
```

`mms add` or `mms init` must have enabled the proxy and added an upstream. `mms doctor` exits 0 when there are no FAIL checks; WARNs are allowed. After upgrading `memtomem-stm` to 0.7.8 or later, refresh existing registrations so `<python> -m memtomem_stm` entries include `-P` (`mms register --client json --replace-registration`, `mms register --client claude --replace-registration`, `mms register --client codex --replace-registration`, `--config <path>` for custom config files, `"-P"` before `"-m"` in hand-written entries and `upstream_servers.demo.args`), and stop older daemons (`mms daemon stop --all` on macOS/Linux; Task Manager on Windows).

Startup and `mms daemon` also fail fast if `otlp.endpoint` matches a sensitive credential pattern, even when `otlp.enabled=false`.

### Proxied tools go missing (64-character limit)

The final client name may be `mcp__<server>__<prefix>__<tool>`. If it exceeds 64 characters, the tool can be withheld. Use a shorter STM server name and upstream `--prefix`, then run `mms health --names` and confirm it no longer reports the composed name.

Separately, an upstream tool whose name falls outside the MCP tool-name grammar (`[A-Za-z0-9._-]`, 1–128 characters) is not proxied at any length, and `mms health` reports how many; that name has to change on the upstream server. Under `exposure.profile=strict`, tools whose metadata matches credential patterns (including tokens directly adjacent to Hangul, kana, Han, or accented Latin letters; email addresses do not withhold tools) are also withheld as `sensitive_metadata` and listed in `stm_admin(action="proxy_health")`.

### `mms stats --source mcp` stays empty

The client probably used a built-in tool instead of an STM MCP alias. Ask it to call the visible `<prefix>__<tool>` name explicitly and check stats again.

### Surfacing is not firing

`mms health` must report the optional LTM link as connected and the LTM server must expose `mem_search`. If only LTM is unavailable, proxying, compression, and caching can still work.

On a store made with the Minimal preset (keyword search only), the default `min_score` removes ordinary search hits. See [score filtering](/stm/surfacing/#relevance-gating).

If the link is connected but a call still injects nothing, check four filters added in 0.7.7 and 0.7.8:

- **Repository scope:** by default, a Claude Code built-in tool call (`mms hook`) with no pinned namespace searches only the namespaces of the repository that holds its `cwd`, plus `default`. This applies only when Claude Code has a project directory for that repository; otherwise the call searches every namespace.
- **Excluded namespaces:** by default, retrieved results from `claude-plans` and `codex` are not injected, on hook or proxied calls. Pinned Context is exempt.
- **Short queries:** a built-in tool call whose query has fewer than `min_query_tokens` tokens (or `max(1, min_query_tokens - 1)` for path-only native hook queries such as a bare `Read` in 0.7.8+) is skipped instead of searched.
- **Sensitive queries (`sensitive_query`):** in 0.7.8+, if the query (or raw arguments/template when derived from them) matches a credential or email pattern, surfacing stops before LTM and delivers nothing, including Pinned Context.

[Scoping by Repository and Namespace](/stm/surfacing/#scoping-by-repository-and-namespace) shows how to turn the first two off.

### Restore the original MCP registration

Preview first:

```bash
mms eject SERVER_NAME --dry-run
mms eject SERVER_NAME
```

See [Add STM to an MCP Server](/stm/first-proxy/) for verification before and after restoration.

## 7. Logs and Files

- LTM and STM MCP logs go to stderr by default and are captured or discarded by the launching client.
- Set `MEMTOMEM_LOG_LEVEL` to adjust LTM verbosity. Since 0.8.0, it also applies to `mm web`.
- Set `MEMTOMEM_STM_LOG_FILE` to opt into an STM rotating file log.
- Background Web UI logs live at `~/.memtomem/logs/web.log`.

For the default database and configuration paths, see [File locations](/guides/installation/#file-locations).

For every released setting, see [LTM Environment Variables](/ltm/configuration/) and [STM Environment Variables](/stm/configuration/).
