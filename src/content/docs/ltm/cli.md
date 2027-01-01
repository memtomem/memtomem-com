---
title: LTM CLI Reference
description: Manage the memtomem long-term memory (LTM) server with the mm CLI.
---

The `mm` command is installed with the `memtomem` package. It provides setup, search, indexing, session tracking, and cross-project context sync. Run `mm --help` for the full command list or `mm --version` to print the installed version (the `mm version` subcommand also works).

> This page targets memtomem v0.8.1. Commands are grouped by function, but it's a single reference — scan top to bottom.

## Complete Command Index

The current top-level surface is preserved here in full. Detailed task flows follow below; use `mm <command> --help` for the option types accepted by the installed 0.8.1 binary.

| Group | Commands |
|---|---|
| Setup / data | `init`, `setup`, `config`, `add`, `index`, `ingest`, `mem`, `memory` |
| Retrieval / UI | `search`, `recall`, `why`, `collection`, `tags`, `pinned`, `shell`, `web`, `serve` |
| Runtime context | `context`, `wiki`, `sync-doctor` |
| Collaboration | `session`, `activity`, `agent`, `review` |
| Evaluation / operations | `status`, `doctor`, `quality`, `warmup`, `watchdog`, `schedule`, `daemon` |
| Lifecycle | `gc`, `embedding-reset`, `purge`, `reset`, `upgrade`, `uninstall`, `version` |

All command-group subcommands are mirrored below.

| Group | Subcommands |
|---|---|
| `activity` | `log` |
| `agent` | `debug-resolve`, `list`, `migrate`, `register`, `search`, `share` |
| `collection` | `connect`, `disconnect`, `list`, `search` |
| `config` | `set`, `show`, `unset` |
| `context` | `adopt`, `copy`, `detect`, `diff`, `export`, `generate`, `import`, `init`, `install`, `memory-migrate`, `migrate`, `move`, `projects`, `pull`, `rescan`, `seed-validation`, `settings-copy`, `settings-doctor`, `settings-migrate`, `status`, `sync`, `update`, `version` |
| `context projects` | `add`, `list`, `pause`, `remove`, `resume` |
| `context version` | `create`, `delete-label`, `enable`, `list`, `promote` |
| `daemon` | `status`, `stop` |
| `gc` | `orphan-projects`, `orphan-sources` |
| `ingest` | `claude-memory`, `codex-memory`, `gemini-memory` |
| `mem` | `doctor`, `init`, `migrate-headers`, `rescan`, `rescan-files` |
| `memory` | `doctor`, `init`, `migrate-headers`, `rescan`, `rescan-files`, `verify` |
| `pinned` | `compose`, `delete`, `get`, `list`, `set` |
| `quality` | `cases`, `compare`, `experiment`, `export`, `gate`, `import`, `promote`, `replay`, `show`, `status` |
| `review` | `approve`, `evidence`, `list`, `recover`, `reject`, `scan`, `show` |
| `schedule` | `add`, `delete`, `list`, `run-now` |
| `session` | `end`, `events`, `list`, `start`, `wrap` |
| `tags` | `delete`, `list`, `merge`, `rename` |
| `watchdog` | `history`, `run`, `status` |
| `web` | `status`, `stop` |
| `wiki` | `agent`, `command`, `init`, `list`, `pull`, `push`, `remote`, `skill` |
| `wiki agent/command/skill` | `commit`, `diff`, `lint`, `new`, `override`, `promote` |

Bare `mm web` launches the UI; `status` and `stop` manage it.

## Additional diagnostics and review

```bash
mm doctor --json
mm doctor --mcp-client claude
mm doctor --mcp-client claude --reconcile keep-manual
mm doctor --mcp-client claude --reconcile keep-manual --apply
mm agent debug-resolve --agent-id alice
mm review evidence CANDIDATE_ID --top-k 5
mm context seed-validation --help
mm context version --help
mm context settings-doctor --json
```

`doctor` diagnoses runtime configuration and lists the memtomem server processes
on the machine. With `--mcp-client claude`, `agy` or `codex` it checks registrations
instead: whether a manual MCP registration and that client's memtomem plugin would
start two servers (`--claude-mcp` remains an alias for the Claude check). In that
mode it exits `0` on a pass, `1` on a duplicate risk and `2` when the inspection is
incomplete. `--reconcile keep-manual`
keeps the manual registration and the plugin's skills and suppresses the plugin's
bundled server; `--reconcile keep-plugin` removes the manual entry instead. Both
only preview, so a preview can exit `1` while proposing a valid repair. `--apply`
makes the edit: it backs up the original file beside it as `<filename>.mm-backup-*`
with private permissions (the backup can contain credentials), replaces that one
file atomically and runs the check again. Close every Claude session before
applying a Claude edit, and rerun the check after updating or reinstalling a
plugin, which can restore its bundled server. Malformed or shadowed configurations,
several manual registrations and managed policies are reported for manual review
and never edited. `agent debug-resolve` explains search
scope. `review evidence` compares a candidate with indexed memories but never
approves it. BM25-only or unindexed dense stores may report evidence unavailable.
`seed-validation` writes validation context assets; inspect its help before
choosing to run it.
`settings-doctor --json` reports the highest-ranking `status` of `duplicates`,
`malformed`, `incomplete`, `advisory`, `clean`. `advisory` means the only findings
are hook commands that may not run on another machine; `clean` means every axis is
empty. `duplicates` and `malformed` exit 1; the others exit 0, so a script that passes only on `clean` should accept
`advisory` too or read the findings. A settings file in a directory memtomem
cannot search is skipped and listed as `unreadable`; with no duplicates or
malformed matchers the status is then `incomplete`.

Since 0.8.0, `mm doctor` also reads the manual memtomem entries in Claude's user and
local settings, `./.mcp.json`, Kimi Code and Codex. An entry whose
`MEMTOMEM_EXTRA_TOOLS` does not list `mem_update_coverage` gets an
`mcp-update-coverage` warning with the line to add, so `--json` can report
`"status": "warn"`. The exit code does not change.

If the memtomem Claude plugin comes from a local directory marketplace, or
`known_marketplaces.json` cannot be read, `mm doctor --mcp-client claude` exits `2`
and refuses `--reconcile`. `mm init --mcp claude` also exits `2`.

## Setup

In v0.8.1, `-y` is accepted but ignored. Scripts must pass `--non-interactive` explicitly. To restore search after an embedding reset, follow step 3 of the recovery list under [`mm init`](#mm-init).

### `mm init`

Run the interactive setup wizard. Configures embedding provider, database path, tokenizer, reranker, and default namespace.

At startup, the setup wizard offers a **preset picker** (Minimal / English (Recommended) / Korean-optimized) that applies a curated bundle of embedding, tokenizer, and namespace defaults. Pressing Enter picks what the environment can finish: the preset prompt defaults to Minimal unless the `onnx` extra is importable, and the MCP registration prompt defaults to Skip when the `claude` CLI is not on `PATH` (0.7.8). Configuring a remote inference endpoint surfaces a notice that memory text and queries are sent to that endpoint (0.7.6). No preset turns on a reranker: add one with `mm config set rerank.enabled true` or the Advanced wizard's reranker step.

Since 0.8.1, the connection step defaults to the Claude Code plugin when the `claude` CLI is on `PATH`; in scripts, `--mcp plugin` selects it. At the end, the wizard offers to index the notes it finds or, when there are none, to write a first note. `--non-interactive` indexes nothing.

If the semantic search model cannot be downloaded, `mm init` sets up keyword search and prints the commands that turn semantic search on later. If the store already holds vectors, it stops without changing any setting (0.8.1). It does not check a model set by an environment variable or a quantized ONNX variant.

Rerunning `mm init` with a preset leaves an existing `rerank` section in `config.json` as it is. Since 0.8.1, an ONNX preset or `--provider onnx` also keeps the ONNX model you configured unless you name another with `--model`. Pass `--preset <name> --non-interactive` to run without prompts, or `--advanced` to force the full 10-step wizard.

```bash
mm init                              # interactive setup with preset picker
mm init --non-interactive            # auto-accept; behaves as `--preset minimal --non-interactive`
mm init --preset korean --non-interactive   # apply Korean preset non-interactively
mm init --preset english --non-interactive   # English preset, no prompts
mm init --advanced                   # skip picker, run full 10-step wizard
mm init --fresh                      # bulk-clean accumulated config, then re-run wizard
```

Applying a preset — from the picker, `--preset`, or `--non-interactive` — sets `storage.sqlite_path` in `~/.memtomem/config.json` back to the default `~/.memtomem/memtomem.db`. If your store is somewhere else, pass `--db-path <db-file>` on the same command. After writing the config, when a database exists at that path, `mm init` checks it for an embedding mismatch with the new settings. On mismatch, recover in this order:

1. Check the effective settings. Environment variables such as `MEMTOMEM_STORAGE__SQLITE_PATH` and `MEMTOMEM_EMBEDDING__PROVIDER` override `~/.memtomem/config.json` at runtime. Before running the commands below, make sure `mm config show` prints the `sqlite_path` of the database `mm init` checked and the embedding `provider`, `model`, and `dimension` that `mm init` set, and correct any override that differs.
2. Complete the reset of the vector index (`chunks_vec`) to the new settings. The interactive wizard offers to reset it right after it saves the configuration and before it registers the MCP server, and shows how many stored vectors the reset deletes. If you declined, or ran with `--non-interactive`, run `mm embedding-reset --mode apply-current` and confirm (in scripts, `--yes` skips the confirmation). The reset keeps the chunks table and deletes the vectors. Since 0.8.0, the wizard's reset also updates the stored embedding policy, so no further reset is needed after it. After a wizard reset by 0.7.18 or earlier, run `mm embedding-reset`, and if it still reports a mismatch, run `mm embedding-reset --mode apply-current`.
3. Restore search. If the new settings use embeddings, run `mm index --force <source-path>` for each file or directory you had indexed. A reset to the keyword-only Minimal preset leaves no vectors to restore, so no forced re-index is needed. If the preset change also switched the tokenizer, check the keyword index as described below.

A preset change can also switch the keyword-search tokenizer (`search.tokenizer`): Korean-optimized uses `kiwipiepy`, Minimal and English use `unicode61`. Since 0.8.0, `mm init` rebuilds the keyword (full-text) index of the active database when the tokenizer or the selected database changes, with or without an embedding mismatch. Since 0.8.1, it also rebuilds the index when the store's record shows that another tokenizer wrote it. No separate command is needed when it reports the rebuild as complete.

Rebuild it yourself if `mm init` says that the rebuild failed or that it fell back to another tokenizer, or if the change was made with 0.7.18 or earlier. First check that `mm config show` prints the `sqlite_path` of your database and the new `search.tokenizer`, and correct any override that differs. Then run `mm config set search.tokenizer <tokenizer>` with the new tokenizer (for `kiwipiepy`, with the `korean` extra installed). It rebuilds that database's keyword index from every stored chunk, even when the value is already set, and names the tokenizer it built with.

If `mm init` reported an embedding mismatch, run it after step 2: a Minimal store switched to a preset that uses embeddings cannot be opened for the rebuild before the reset, and `mm init` then prints both commands in order. The forced re-index in step 3 re-tokenizes only the chunks of the sources it re-indexes. Restart memtomem servers that are already running so that they search with the new tokenizer.

`--fresh` restores built-in defaults for standard settings the wizard leaves untouched. It preserves custom keys, credentials, endpoints, and lists you created. Since 0.8.1, it also keeps write-protection settings and, when you choose ONNX without naming another model, the configured ONNX model. If the config file is valid, it writes a backup only when it removes keys.

### `mm setup`

Goes from an installed package to a searchable memory without asking questions (0.8.1). It creates the store, indexes the Claude Code and Codex memory files it finds or writes one first note, connects the coding agents on this machine, and ends with a real search. It exits 1 when that search finds nothing.

```bash
mm setup                             # store, memories, agents, check
mm setup --preset minimal            # keyword search, no model download
mm setup --no-agents                 # leave agent settings alone
mm setup --undo                      # remove the entries it added to agent settings
```

An existing store keeps its settings, and an agent that already has memtomem is left alone. For an agent it connected through that agent's own command, `--undo` prints the command to run. To choose the settings yourself, use `mm init`.

### Running the MCP server

memtomem's MCP server ships as the `memtomem-server` console script. You normally don't launch it by hand — your MCP client (Claude Desktop, Claude Code, Cursor, etc.) starts it automatically from its config file. See [Connect an AI Client](/guides/connect-ai-client/) for the per-client registration steps.

To filter which tools the server advertises, set `MEMTOMEM_TOOL_MODE` (`core` / `standard` / `full`) in the client's MCP config. The default is `core` (8 core tools + the `mem_do` router, 9 total); `full` exposes 98 current tools without deprecated aliases. See the [MCP Tools](/ltm/mcp-tools/) page for modes and tool catalogs.

Since v0.1.25, an MCP handshake alone no longer creates `~/.memtomem/memtomem.db` — the DB opens on the first tool call, and the server pid/flock file moved to `$XDG_RUNTIME_DIR/memtomem/server.pid` (or `$TMPDIR/memtomem-$UID/` on platforms without one). A client that connects but never calls a tool leaves the home directory untouched.

#### Shared daemon

`memtomem-server --shared NAME` (0.7.11, POSIX, opt-in) lets several client sessions share one engine. The first session that asks for `NAME` starts a background daemon, and later sessions that ask for the same name join it; each client's `memtomem-server` then only passes messages to the daemon. Add the option to the arguments your client already launches. `mm serve --shared NAME` does the same for a client that launches `mm serve`. `--shared` is stdio only. Without it nothing changes.

A session joins only when the daemon matches it on the `MEMTOMEM_*` and `LANGFUSE_*` variables after `.env` is applied (by name, value and order), the tool mode and extra tools, `HOME`, the store path and the installed package. A session that does not match, uses a relative configured path or a store that cannot be shared, or runs on Windows is served as a standalone server, and its `mem_status` shows `Shared daemon: NAME not joined (<reason>)`. A joined session uses the daemon's live configuration.

The daemon exits after 600 seconds with no session. `memtomem-server --daemon NAME [--idle-timeout S]` runs one in the foreground with that shell's environment, and `--idle-timeout 0` keeps it running.

```bash
mm daemon status              # every daemon; exit 0 if one runs (or cannot be verified), 3 if none, 1 if they cannot be listed
mm daemon status main --json  # {"daemons": [...], "count": N}
mm daemon stop main           # SIGTERM, then SIGKILL if still running after --grace seconds (default 5)
mm daemon stop                # every running daemon
```

Since 0.7.17 `mm daemon stop` (like `mm web stop` and `mm upgrade`) signals a daemon only while the OS still reports the start token its pid file records; a daemon started by 0.7.16 or earlier recorded none and is refused with no signal sent (see the [upgrade checks](#mm-upgrade)). Stopping a daemon, or a daemon crash, ends every session connected to it: its `memtomem-server` exits with status 1, and whether the client starts a new one or needs a reconnect or restart depends on the client.

`mm doctor` adds a `shared-daemons` check. Join reasons, what has to match, and limits are in the upstream [shared daemon guide](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/shared-daemon.md).

### `mm config show / set / unset`

`mm config show` displays the current configuration with API keys masked. `--json` (or `--format json`) emits the full config as machine-readable JSON. `mm config set <key> <value>` writes a user override on top of built-in defaults; `mm config unset <keys...>` removes those overrides so the field reverts to its built-in default (or whatever a `config.d/*.json` fragment resolves to).

```bash
mm config show                       # human-readable table
mm config show --json                # JSON for scripting
mm config set search.default_top_k 20
mm config set rerank.model bge-reranker-base
mm config unset indexing.memory_dirs
mm config unset rerank.model search.default_top_k
```

`mm config unset` is idempotent — removing a key that isn't there is a silent no-op. Useful for clearing stale cross-machine paths in `indexing.memory_dirs`, or a single field that's shadowing a `config.d` fragment.

## Search & Recall

### `mm search <query>`

Search the knowledge base from the command line.

```bash
mm search "how does the auth middleware work"
mm search "deployment config" --namespace project-x --top-k 5
mm search "캐시 무효화" --translate en   # also search the English translation (CLI only)
```

`--top-k` / `-k` caps results (default 10). Other filters: `--source-filter` / `-s`, `--tag-filter` / `-t`, `--namespace` / `-n`, `--as-of` (point-in-time bound, `YYYY-MM-DD` / `YYYY-QN`), and `--format` (`table` / `json` / `plain` / `context` / `smart`); `--json` is shorthand for `--format json`. In JSON rows, `content` holds the whole chunk and `content_preview` its first 200 characters.

`--translate en` (0.7.16) also searches the configured LLM's English translation of the query, with the same filters, and, when that search finds anything, merges the two rankings by reciprocal rank fusion. The query is sent to the configured LLM endpoint, which leaves the machine when that endpoint is remote (see [Privacy](/guides/privacy/)).

With no LLM, or when the translation fails, times out (`MEMTOMEM_LLM__TIMEOUT`) or comes back empty, the command warns and shows the original query's results; a translation equal to the query after case folding and whitespace normalization is not searched again. Only the original search is recorded in search history. The option exists on `mm search` only, not on `mem_search`.

### `mm why <question>`

Finds the reason behind code (0.8.1). It searches your memories, then quotes up to three commits whose messages match the question. Run it inside the repository. Before `mm init`, it answers from the Git history alone.

```bash
mm why "why does the loader read its settings first"
mm why "what breaks if I drop the retry in fetch" --format context   # Markdown for a prompt
```

Name the function, file, option, or error you ask about, because the history is searched by words. A commit message says what was true when it was written, so check it against today's code. [Ask why](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/why.md) lists what the command reads and keeps.

### `mm collection`

Live search collections (0.7.16) search one connected app directly instead of the local index: Notion (your workspace) or Slack (public-channel messages). On macOS and Linux, install the `collections` extra in every environment that runs them, the CLI and the MCP server alike (`[all]` includes it); on Windows memtomem uses Credential Manager through `pywin32`, which it already installs. The plugins' bundled MCP servers do not include the extra; see [Live Search Collections](/ltm/mcp-tools/#live-search-collections).

Credentials are kept in the OS credential store (macOS Keychain, Windows Credential Manager, or Linux Secret Service with an unlocked login keyring), one account per provider.

```bash
mm collection connect notion          # browser sign-in (PKCE) from a terminal
mm collection connect slack           # paste a user OAuth token with search:read.public
mm collection list --json
mm collection search notion "deployment checklist"
mm collection search slack "release approval" --json
mm collection disconnect slack        # removes the local credential only
```

- Each search sends the query to that provider and returns up to ten matches in the provider's order, with the original URL. It bypasses local indexing, search history, reranking, caching and webhooks; the client, shell and any proxy keep their own histories.
- memtomem requests a workspace filter for Notion searches. If the tools indicate a wider scope, memtomem rejects the connection before sending your query (`unsupported_scope`). If the filter fails, Notion AI search may still reach connected sources. memtomem blocks the connection when it detects this in the response, but detection is best effort. Once an answer has come from outside Notion, later searches also return `unsupported_scope` until you reconnect. Since 0.8.0, Notion searches run one at a time across your CLI and MCP processes; restart servers started by an older version so that they take part. The [Core reference](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/reference/data-config-cli.md#live-search-collections) lists each case.
- A failed search exits nonzero and names an error code such as `not_connected`, `reauth_required`, `permission_denied` or `rate_limited`; pass `--json` for a machine-readable result. `busy` means that another search or a credential change is still running, so retry shortly. `runtime_unavailable` means that memtomem could not use its runtime directory. On Windows, `credential_conflict` means that another user name owns the credential entry.
- `disconnect` removes the local credential; revoke the grant in the provider's settings. `mm uninstall` does not remove these credentials.
- From MCP, the same searches are `mem_do` actions on a local stdio connection; see [Live search collections](/ltm/mcp-tools/#live-search-collections).

### `mm tags list / rename / delete / merge`

Manage chunk tags from the CLI or the Tags tab in the Web UI. Commands that modify tags preview changes by default. Pass `--apply` to save them.

```bash
mm tags list                                 # tags in use and how often
mm tags rename ops infra                      # dry-run preview
mm tags rename ops infra --apply              # perform the rename
mm tags delete deprecated --apply             # drop a tag (chunks stay indexed)
mm tags merge py python --into python --apply # fold several tags into one
```

Without `--apply`, each command first shows the affected chunk count and samples. `delete` only strips the tag — the chunks themselves stay in the index.

### `mm recall`

Browse recent memory chunks chronologically. Unlike `mm search`, it needs no query — filter by date range, source path, or namespace instead.

```bash
mm recall                                    # most recent 20 chunks (default table)
mm recall --since 2026-04 --limit 50
mm recall --source-filter "postmortems/" --format json
mm recall --namespace project-x --format plain
```

`--format` picks `table` (default, human), `json` (scripting), or `plain` (text pipe); `--json` is shorthand for `--format json`. JSON rows carry `id`, `source`, `content` (the whole chunk), `content_preview` (its first 200 characters) and `created_at`. Date arguments accept `YYYY`, `YYYY-MM`, `YYYY-MM-DD`, and ISO datetimes.

### `mm web`

Launch the Web UI dashboard for browser-based search and memory management.

On launch, `mm web` opens the dashboard at `http://127.0.0.1:8080`. Simple mode shows **Home, Search, Sources, Gateway, Index, and Settings**. Gateway contains Overview, Projects, Skills, Commands, Subagents, MCP Servers, Hooks, and Wiki; rows use **Push** and preview-first **Pull** actions. Settings contains Config, Namespaces, and Reset Database.

The header's **Advanced** toggle reveals Tags and Timeline plus Dedup, Age-out, and Export/Import settings. Pass `--dev` (or set `MEMTOMEM_WEB__MODE=dev`) to add maintainer pages: **Sessions, Search Runs, Quality Lab, Working Memory, Procedures, Health Report, Redaction**.

Since 0.7.9, `/api/*` refuses browser requests from another origin — including another loopback port — returning `403` on both `GET` reads and writes. Non-browser tools that send no `Origin` or `Referer` header pass this check. Since 0.7.10, such a tool's `GET /api/search` still returns results but is not recorded (no access count, search history, or `query_run_id` for feedback) and runs outside the result and query-expansion caches unless it sends the `csrf` value from `GET /api/session` in the `X-Memtomem-CSRF` header. `--trusted-origin <hostname>` takes a hostname (not a port) and allows requests from any port on that host (for example `mm web --trusted-origin localhost`).

```bash
mm web                               # default: http://localhost:8080 (prod tier)
mm web --port 9000
mm web --open                        # also open the URL in your default browser
mm web --dev                         # shortcut for --mode dev
mm web --mode dev                    # expose opt-in maintainer pages
```

### `mm shell`

Start an interactive terminal session (REPL) to search, add, or recall memories and check tag counts and index statistics. You can use it to verify the database after installation without connecting an MCP client.

```bash
mm shell
mm> search deployment checklist
mm> ask summarize last week's migration rollback decision
mm> add "new fact I just learned"
mm> stats
mm> quit
```

Bare text (no command) is treated as an implicit `search`. Exit with Ctrl+D or `quit` / `exit` / `q`.

## Adding & Indexing

### `mm add`

Add a memory entry and index it. Without `--file`, the content is appended to today's day file in the memory directory of the selected tier (for `user`, the first entry of `indexing.memory_dirs`): `<today-UTC>.md` for the default namespace, or `<today-UTC>--<slug>-<digest>.md` for any other namespace. In a repository set up with [`--entry-files`](#mm-mem-init--rescan--rescan-files), a `project_shared` write creates a new file instead.

```bash
mm add "apply tree-sitter AST parser to hallway-door PR"
mm add "API timeout policy" --title "API timeout" --tags "ops,api"
mm add "postmortem summary" --file postmortems/2026-04-auth.md
```

After indexing, memtomem adds the tags from `--tags` to the chunk metadata of the file you appended to. The chunker does not extract tags from the body.

`--file` only accepts paths relative to the active scope's memory directory and rejects `..` components. Since 0.7.9, it also rejects any path that resolves into another registered memory tier (such as a `project_shared` tier nested inside `~/.memtomem/memories/`), even with `--confirm-project-shared`. To write to that tier, run the command from its project with `--scope`.

memtomem rejects an append if the target file contains entries from another namespace. Since 0.7.5, it also rejects the append if a non-default day-file name decodes to another namespace. Use `--allow-namespace-mix` to override this check. A name that does not decode, such as one with a truncated slug, routes as before.

Since 0.7.15, memtomem rejects entries that leave a code fence open because later entries would become part of the code block. It also rejects project writes if `.memtomem` or the tier directory is a symbolic link or junction.

Since 0.7.17, `source_too_large` means the file already exceeds the indexing limit or would exceed it after the append. Split the file and index the parts so every entry is searchable.

Since 0.7.18, memtomem also refuses to write to a file that has more than one hard link (`source_hard_linked`). Keep one name, remove the others, and retry through the name you kept. Reading, indexing and search are not affected.

If the entry text starts with its own `## ` heading, 0.8.0 and later put the `> created:` and `> tags:` lines under that heading. Entries already written are not changed; [`mm mem migrate-headers`](#mm-mem-init--rescan--rescan-files) moves their headers.

These checks also apply to `mem_add`, `mem_batch_add`, `mm agent share`, `mm review approve`, and the Web UI. Edits and deletions (`mem_edit`, `mem_delete`, `dedup_remove`) fail if they would enclose later entries in a code block or rewrite a file that already exceeds the size limit or would exceed it after the change.

### `mm index <path>`

One-shot command that **seeds** the index with files already on disk. Re-runs are safe — chunks are content-hashed, so unchanged files are skipped.

```bash
mm index .                           # index current directory
mm index ~/docs/architecture         # index a specific directory
mm index README.md                   # index a single file
```

Paths listed in `indexing.memory_dirs` are watched by a file watcher that the long-running `memtomem-server` (and the Web UI) starts, unless embeddings are broken at startup. The watcher reindexes changes made after it starts. Files that already exist when it starts are not indexed by default: seed them once with `mm index <dir>` (or `mem_index(path="<dir>")`), or set `MEMTOMEM_INDEXING__STARTUP_BACKFILL=true` to scan the roots present at startup.

Each start also checks the files already indexed once and hides the chunks of a file that has since been replaced by a symlink. Since 0.7.16 a root that appears after startup, or is deleted and recreated, is picked up and scanned without manual seeding.

The watcher retries an edit that it cannot index yet, for example because another process holds the file's lock or the embedding service returned a temporary error. Since 0.8.0, an edit still waiting when the server stops is recorded and retried at the next start.

With watchdog 7.0 (the version a fresh install resolves), on the native Linux backend and the polling backend (the macOS default), a change of permissions or ownership alone reaches the indexer like an edit, so `chmod 000` on an indexed note holds it out of search. If the watcher cannot start (for example, a native FSEvents stream that fails to open), the server keeps answering tool calls without live file events: the startup check of indexed files still runs, and `mem_status` shows a `watcher_unavailable` warning with the error and a fix: set `indexing.watcher_backend` to `"polling"` (or close other `memtomem-server` sessions), then restart the server.

`mm status` runs no watcher, so it never shows this warning.

### `mm ingest`

Consolidate memories from other AI tools into memtomem. The `--source` path is required; re-runs are incremental via content-hash matching.

```bash
mm ingest claude-memory --source ~/.claude/projects/    # import Claude Code memories
mm ingest gemini-memory --source ~/.gemini/GEMINI.md    # import Antigravity CLI GEMINI.md
mm ingest codex-memory --source ~/.codex/memories/      # import Codex CLI memories
```

### `mm mem init / rescan / rescan-files`

Manage the explicit project-memory trust gate and audit already-stored material without writing new memory.

```bash
mm mem init --scope project_local
mm mem init --scope project_local --dry-run --json   # report what init would do; writes nothing
mm mem init --scope project_shared --confirm-project-shared
mm mem init --scope project_shared --entry-files --confirm-project-shared   # one file per shared memory
mm mem rescan --scope user [--source PATH] [--json] [--quiet]
mm mem rescan-files --json
mm mem migrate-headers [--apply]     # preview by default
```

`init` requires a real project marker and registers the chosen memory tier atomically. For `project_local` it appends memtomem's block to the project's `.gitignore` when the block is missing, creates the tier directory, and then, since 0.7.17, asks Git whether the directory is ignored (`git check-ignore`): unless Git confirms it is (any rule that ignores it is enough, but a file of the tier that Git already tracks is not), it stops before registering, and it also stops when the check cannot run (no `git`, or no answer within 20 seconds). The `.gitignore` block and tier directory it created stay in place, and an earlier registration is left as it was. A project registered earlier whose tier Git does not ignore is refused on its next run.

`--dry-run` (0.7.16) reports the project root, tier directory, config file, whether the tier is registered, the `.gitignore` block's state and the first refusal, and writes nothing; for `project_local` it does not ask Git, so it can report ready where a real run stops. `--json` requires `--dry-run`.

`--entry-files` (0.8.1) sets the repository up to keep one file per shared memory, so changes on different branches merge without a conflict. Commit the `.memtomem/shared-memory.json`, `.gitignore`, and `.gitattributes` changes it makes. Everyone who shares the repository should use 0.8.1 or later. See [Share project memory through git](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/team-shared-memory.md).

`migrate-headers` (0.8.1) lists older entries whose `> created:` and `> tags:` lines sit above a `## ` heading. `--apply` moves those lines below the heading and re-indexes the files.

`rescan` is read-only and exits 1 on a privacy finding; the scope is always explicit. `rescan-files` audits historical imported, fetched, and session files.

## Context Gateway

`mm context` keeps canonical agents, skills, commands, and MCP server definitions in a Store and syncs them to each AI runtime. Tiers are addressed with `--scope user`, `--scope project_shared`, or `--scope project_local`. See the [Context Gateway guide](/ltm/context-gateway/) for tier rules and workflows, and the [complete option index](#complete-option-index-by-command) for every option.

```bash
mm context detect --include agents,skills,commands   # runtime files memtomem can see
mm context init --include agents,skills,commands --scope project_shared --confirm-project-shared   # seed the Store from runtime files
mm context sync --include agents,skills,commands --scope project_shared   # push Store copies out to runtimes
mm context diff --include agents,skills,commands --scope project_shared   # compare Store and runtime copies
mm context pull skills reviewer --from claude --diff   # preview one runtime artifact entering the Store

mm context copy skills my-skill --to-project ~/work/other-app   # transfer across projects or tiers (preview)
mm context move commands deploy --to project_shared --confirm-project-shared --apply

mm context projects add ~/work/app-a                # register a project (also list / pause / resume / remove)
mm context sync --include agents,skills,commands --all-projects   # the same in every eligible project
mm context status --all-projects                    # read-only: which projects drifted

mm context export skills deploy-check --out deploy-check.json   # pack a bundle for another machine
mm context import deploy-check.json --to user                    # land a bundle (preview)
```

Without `--include`, `mm context sync` regenerates instruction files such as `CLAUDE.md` and `AGENTS.md` from `.memtomem/context.md`, replacing their content. Since 0.8.1, a run with `--include` leaves those files alone.

`pull`, `move`, `copy`, and `import` preview by default; pass `--apply` to write. Applying a `pull`, `move` or `copy` into **Project (shared)** asks for confirmation; in non-interactive runs pass `--confirm-project-shared`, because `--yes` alone is refused. `mm context sync` also asks before writing settings files outside the project and before an `--all-projects` push; `--yes` skips those prompts.

## Wiki — a canonical artifact library

Collect canonical versions of your skills, agents, and commands in a host-global wiki (`~/.memtomem-wiki/`) and install them into projects on demand. The wiki is a normal git repo, so changes are recorded as isolated commits and backed up / synced across machines via remote/push/pull — no separate sync tooling needed.

```bash
mm wiki init                          # create ~/.memtomem-wiki/ (skills/ agents/ commands/)
mm wiki init --from git@host:me/wiki  # clone an existing wiki from a git URL
mm wiki list                          # list the skills / agents / commands you hold
mm wiki list --type skills

mm wiki remote git@host:me/wiki       # configure the backup remote (origin)
mm wiki push                          # back up to the remote
mm wiki pull                          # restore on another machine
```

Each artifact kind (`skill` / `agent` / `command`) has a subgroup to seed per-runtime overrides and to diff, lint, and commit them. The Commit button in the dev-mode browser does the same, so no raw git is required.

```bash
mm wiki skill override my-skill --vendor claude --editor   # seed an override from canonical content
mm wiki skill diff my-skill --vendor claude                # diff against the canonical render
mm wiki skill lint my-skill                                # validate it is installable (usable as a CI gate)
mm wiki skill commit my-skill --vendor claude              # record as an isolated commit
```

Install an artifact you've collected with `mm context install <type> <name>`.

## Sessions & Multi-Agent

### `mm pinned`

Manage durable Pinned Context blocks that compose ahead of retrieved memory. The complete group is `list`, `get`, `set`, `delete`, and `compose`.

```bash
mm pinned list
mm pinned get <key>
mm pinned set <key> --content "Keep reviews evidence-first"
mm pinned delete <key>
mm pinned compose
```

See [Pinned Context](/ltm/pinned-context/) for exact scope, shadowing, idempotency, and composition rules.

### `mm review`

Generate and adjudicate review-first memory candidates. Nothing becomes durable until approval.

```bash
mm review scan <session-id>
mm review list --status pending
mm review show <candidate-id>
mm review approve <candidate-id> --reviewer alice
mm review reject <candidate-id> --reviewer alice --reason "not durable"
mm review recover --stale-after-minutes 15 --actor alice
```

### `mm session`

Manage agent sessions — start, end, list, events, and wrap. Sessions group activity events and tie them to an agent runtime.

```bash
mm session start --agent-id claude-code --title "refactor auth"
mm session list --json                           # scriptable list output
mm session events <session-id> --json            # event timeline as JSON
mm session wrap -- <command...>                  # auto start/end around a command
mm session end --auto --json                     # summarize from events, print a JSON ack
```

`mm session end --json` prints `{"ok": true, "session_id": ..., "summary": ..., "event_count": N}` on success, and `{"ok": false, "reason": ...}` with exit code 1 when there is no active session or storage fails. `mm session events --json` with no session prints `{"error": "no_session"}` and also exits 1.

The current session ID is stored in `~/.memtomem/.current_session`, so `mm activity log` and other commands pick it up automatically.

### `mm activity log`

Log an activity event (tool call, decision, error, subagent lifecycle) to the current session. Silent by default so hook callers never fail; `--json` emits an ack shape for scripting.

```bash
mm activity log --type tool_call --content "ran tests"
mm activity log --type decision --content "picked strategy X" --meta '{"k":"v"}' --json
```

With `--json`, a successful write returns `{"ok": true, ...}` on stdout; a failure returns `{"ok": false, "reason": ...}`. No active session (`no_active_session`) is a no-op and exits 0; malformed `--meta` (`invalid_meta`) or a failed write (`write_failed`) exits 1. Without `--json`, a missing session or a failed write prints nothing on stdout and exits 0.

### `mm agent register / list / share`

CLI mirrors of the MCP `mem_agent_*` tools — register agents, inspect the registry, and copy chunks between scopes.

```bash
mm agent register planner --description "Planning subagent" --color "#6c5ce7"
mm agent list                        # registered agents + the shared namespace
mm agent list --json
mm agent share <chunk-id>                          # copy into the shared namespace
mm agent share <chunk-id> --target agent-runtime:reviewer
```

`mm agent register` creates the `agent-runtime:{agent_id}` namespace; re-registering with the same id only updates metadata. `agent_id` must match `[A-Za-z0-9._-]` — IDs outside the allowed pattern are rejected.

`--color` accepts `#` followed by 3, 4, 6, or 8 hex digits. An empty string clears the color. A 5- or 7-digit value returns an error and leaves namespace metadata unchanged.

The write guard always checks `--description`, even with `--force-unsafe`. If a credential name is immediately followed by `:` or `=`, the command exits with a nonzero status without saving the description. This applies even to text like `api_key: see the vault` that contains no credential. The MCP tools `mem_agent_register` and `mem_ns_update` and the Web UI's namespace editor apply the same checks. The Web UI returns 403 `redaction_blocked` when it rejects a description.

`mm agent share` is a **copy**, not a reference link. The new chunk gets a fresh UUID and source updates do not propagate; provenance is recorded only via a `shared-from=<source-uuid>` tag on the copy.

## Diagnostics

### `mm status`

Run this command after installation to check that the CLI starts, the configuration loads, the database is reachable, and the embedding settings match the index. It returns the same output as the `mem_status` MCP tool without requiring an MCP client. Use `mm config show` to inspect the configuration alone or `mm watchdog status` to see periodic snapshots.

```bash
mm status                            # indexing stats + config summary (mem_status's report, from config)
mm status --json                     # machine-readable, for scripts / `jq` pipelines
```

Added in v0.1.25; `--json` / `--format json` added in v0.3.4. Useful as a one-line check of whether the database is open and how many entries it holds, before you connect an MCP client.

When `search.tokenizer` is `kiwipiepy` but the `kiwipiepy` package cannot be found, or the process has already fallen back to `unicode61`, both `mm status` and `mem_status` list a `tokenizer_fallback` warning. Rows indexed during the fallback are tokenized differently, so Korean keyword search can miss them. Install the `korean` extra wherever memtomem runs, restart its servers, then rebuild the keyword index.

Since 0.7.17, when a running server's backend still uses another tokenizer than `search.tokenizer` (a switch that has not taken effect in that server), `mem_status` reports `tokenizer_switch_pending` naming both values instead, with any Kiwi fallback of the live backend inside it; apply the setting to that server again. `mm status` builds its backend from the config, so it never shows that warning.

When a remote embedding, reranker, or LLM endpoint is configured, both surfaces also report the active remote endpoint with credentials stripped (0.7.6).

Since 0.8.0, the first row under `User sources` is always the directory where new memories are written.

### `mm sync-doctor`

Run six read-only checks against the current private memory-sync repository. Failures exit non-zero; warnings do not.

```bash
mm sync-doctor
```

### `mm warmup`

Preload the local embedder / reranker models so the **first** query doesn't pay the one-time model load. Optional — without it the models load lazily on first use.

```bash
mm warmup                            # load models now (one-shot)
```

To warm up automatically when the MCP server starts, set `MEMTOMEM_WARMUP__ENABLED=true`. Remote providers (Ollama / OpenAI / Cohere) are skipped — there's nothing local to preload.

### `mm memory doctor`

Inspect memory-store consistency read-only — it reports 3-way drift between the notes folder on disk, the index file, and the searchable DB (e.g. files added while the server was off and never indexed, or dead index links). The default report is read-only and changes nothing.

```bash
mm memory doctor                     # inspect every memory_dir (read-only)
mm memory doctor ~/notes             # scope to one configured memory_dir
mm memory doctor --fix               # preview removal of broken index links (dry-run)
mm memory doctor --fix --apply       # actually remove broken links
```

`--fix` only removes index pointer lines whose target is missing on disk, and it is a dry-run unless `--apply` is also passed. It exits 1 when any error-severity finding exists, so it works as a CI check. A held missing source is reported as `held_source`, a warning, so it exits 0 when held sources are the only finding. A missing source that `indexing.retain_missing_dirs` keeps searchable is reported as `archived_source`, at info severity.

`dangling_wikilink` is informational: it may be a deliberate forward reference or a stale name. It never fails the run and `--fix` never removes it.

Since 0.7.15, this command also checks frontmatter. `frontmatter_invalid` (a warning, exit 0) marks a Markdown file whose leading frontmatter block is not valid YAML or whose root is not a mapping: memtomem reads frontmatter line by line, so the file still indexes, but a YAML reader of the same file gets no keys.

`frontmatter_truncated` is informational. It means a `#` comment immediately follows a top-level `name` or `description`. Quote the value so YAML readers see the entire text.

### `mm memory verify`

Checks whether the code your memories cite is still there (0.8.1). It reads citations such as `src/a.py:10-20` from your newest memories and compares each with the commit the memory was written against. It changes no memory and no repository file.

```bash
mm memory verify                     # newest 50 memories; lists what needs attention
mm memory verify --all --limit 200   # more memories, and the ones with nothing wrong
mm memory verify --exit-code         # exit 1 when a memory is stale
```

`gone`, `moved`, and `symbol gone` count as stale; `changed` does not. [Check cited code](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/reference/organization-maintenance.md#check-cited-code--mm-memory-verify) explains each status.

### `mm quality`

Manage deterministic retrieval evaluation cases, replay them, compare reports, and enforce a quality gate. Search runs and labels are also available in the dev-mode Web UI's Search Runs and Quality Lab pages.

```bash
mm quality cases
mm quality replay --out baseline.json
mm quality compare baseline.json candidate.json
mm quality gate baseline.json candidate.json --policy policy.json
```

`mm quality gate` requires `--policy`, a committed gate-policy JSON file. It exits 0 when the candidate passes, 1 on a policy violation (the verdict is still printed first), and 2 on invalid input.

### `mm watchdog`

Periodic health-check command group. Read back snapshots left by the background scheduler, or run every check once on demand.

```bash
mm watchdog status                           # latest results summary
mm watchdog status --json                    # JSON output
mm watchdog run                              # run all checks now
mm watchdog history db_size --hours 48       # 48h trend for a specific check
```

The scheduler only runs in the background when `health_watchdog.enabled` is on (the MCP server drives it). Even with the scheduler off, `mm watchdog run` works any time for a one-shot offline check.

### `mm schedule add / list / run-now / delete`

Register cron-driven jobs (compaction, importance decay, dead-link cleanup, dedup scans, …) and inspect or run them.

```bash
mm schedule add --cron "0 3 * * *" --job dedup_scan
mm schedule add --cron "0 */6 * * *" --job importance_decay --params '{"max_age_days": 90}'
mm schedule list
mm schedule list --json
mm schedule run-now <sched-id>       # fire immediately, out of band
mm schedule delete <sched-id>
```

`--cron` is a cron expression in UTC: the standard 5 fields, with an optional 6th field (seconds) and then an optional 7th field (year) when the installed croniter supports them. Since 0.7.14, `mm schedule add` and `mem_schedule_register` refuse a 5-field expression that matches no date (`invalid cron expression: '0 0 30 2 *' matches no date croniter can find: …`); expressions with a random field (`R`, `H`) or 6 or 7 fields are not looked up, and rows stored earlier are left as they are. The verdict follows the installed croniter.

`--params` is a JSON dict of job-specific parameters; since 0.7.9 registration refuses unknown parameter keys for the chosen job (or any key on a job that takes none). The dispatcher rides the health-watchdog loop, so registered jobs only fire when both `scheduler.enabled` and `health_watchdog.enabled` are on.

`mm schedule list --json` returns each schedule's whole record. Besides `last_run_status`, `last_run_error` and `last_run_result`, it carries `state` (where the next run starts, for a job that continues between runs, which is `dedup_scan`; `null` for the others), `params_error` (why the stored `params` cannot be read, or `null`) and `cron_error` (`null` when the expression can be scheduled; otherwise why the dispatcher cannot schedule the row, which `mm schedule list` marks `automatic runs blocked`, or `unchecked: …` when the check reaches no verdict).

`mm schedule run-now` still runs a row whose cron expression blocks automatic runs. A schedule whose stored params cannot be read never runs with the job's defaults: every run of it, from the dispatcher or `run-now`, is recorded as `error` with `invalid params: <reason>` before the job starts. Since 0.7.11 a `dedup_scan` schedule walks the store: each run scans the pool after the one its last finished run scanned, and starts over after the end of the store.

## Maintenance & Lifecycle

### `mm gc orphan-sources`

Find indexed source records whose files no longer exist. Preview is the default; pass `--apply` to remove the orphaned source records and their chunks permanently. Orphans are grouped by the configured memory dir that owns them, plus one group for sources outside every root, and `--apply` deletes a group only after you confirm it; `--yes` skips those prompts.

`--under DIR` (repeatable) considers only sources under the directories named, so `--apply --yes` deletes only there. A source matches by the path it was indexed under, so a file that has since become a symlink matches where the link sits; `DIR` itself is resolved.

The watcher, scheduled compaction and health maintenance never delete a missing source on their own: they **hold** it. A held source is hidden from search while its chunks are kept for recovery.

To delete those chunks, review with `mm gc orphan-sources`, then run it with `--apply`. Over MCP, `cleanup_orphans` purges only when both `dry_run=false` and `confirm_purge=true` are passed, and takes `under` to narrow the scan.

A missing source under both an index root and `indexing.retain_missing_dirs` is the exception: its absence hold is released, so it stays searchable (`Archived:` in `mm status`) and is not offered for purge. A source held for another reason, such as `redaction_blocked` or `scan_unavailable`, stays held.

One case still deletes on its own: a path that now holds a directory or another non-regular file loses its chunks on the next event for it.

```bash
mm gc orphan-sources
mm gc orphan-sources --apply
mm gc orphan-sources --apply --under ~/notes
```

`mm gc orphan-projects` handles a separate case: chunks whose recorded `project_root` no longer exists. It previews by default; use `--apply` for per-root confirmation or `--apply --yes` for an explicitly non-interactive deletion. Review removable or temporarily unmounted roots before confirming.

### `mm embedding-reset`

Check or resolve mismatches between the embedding model/dimension stored in the DB and the current config (typically after swapping providers or following a reinstall). `--mode` selects the action.

```bash
mm embedding-reset                            # --mode status (default): compare DB vs. config
mm embedding-reset --mode apply-current       # reset DB to current config (destructive — deletes all vectors)
mm embedding-reset --mode revert-to-stored    # show recovery guidance without changing settings
```

`apply-current` drops the vector table (`chunks_vec`). If the configured dimension is greater than zero, it creates an empty table with that dimension. The chunks remain, but **all vectors are deleted**. If the new settings use embeddings, run `mm index --force <source-path>` for each previously indexed file or directory. The keyword-only Minimal preset needs no forced reindex.

`revert-to-stored` prints guidance without changing settings or a running server. It may still create or initialize the database. If the settings match, it reports that there is nothing to revert. If they differ and the database has a complete embedding identity, the command displays the stored values and offers two ways to restore them.

1. To restore persistent settings, enter the stored values in the `embedding` section of `~/.memtomem/config.json`. Check for `MEMTOMEM_*` overrides, verify the embedding policy, restart the affected servers, and confirm with `mm embedding-reset`.
2. To change only one running MCP server, ask it to restore the stored values. This leaves `config.json` unchanged. In the default `core` and in `standard` [tool mode](/ltm/mcp-tools/#tool-modes), call `mem_do(action="embedding_reset", params={"mode": "revert_to_stored"})`. In `full` mode, you can also call `mem_embedding_reset(mode="revert_to_stored")` directly.

### `mm purge --matching-excluded`

Remove already-indexed chunks whose source paths match the built-in credential denylist or your `indexing.exclude_patterns`. The command previews changes by default. Pass `--apply` to delete the matching chunks. A stored path that now resolves somewhere else (the file became a symlink after it was indexed) is neither judged nor deleted: it is skipped and listed on stderr, or with `--json` reported in `moved` and `moved_sample`.

```bash
mm purge --matching-excluded          # dry-run — shows what would be removed
mm purge --matching-excluded --apply  # perform the deletion
```

### `mm reset`

Delete all data (chunks, sessions, activity log, etc.) from the DB and reinitialize the schema. Embedding configuration is preserved — re-index to repopulate, no re-config needed. A confirmation prompt shows the row count; pass `-y` to skip.

```bash
mm reset                             # confirm, then delete
mm reset -y                          # skip prompt
```

Where `mm embedding-reset --mode apply-current` keeps the chunks and resets only the vector index and the stored embedding metadata, `mm reset` drops the whole index. It doesn't touch the config file — for a full wipe, pair it with `mm init --fresh` or `mm uninstall`. It refuses while a [shared daemon](#shared-daemon) runs and names the command that stops it (`mm daemon stop NAME`).

### `mm upgrade`

This command stops a running memtomem-server before reinstalling with `uv tool`. Running `uv tool install --reinstall memtomem` alone replaces files on disk. A server already running in an MCP client continues to use the previous version.

Since 0.7.17, the command signals a process only if the start token reported by the OS matches the token in its PID file. A server, daemon, or `mm web` started by an older release has no recorded token. The upgrade plan identifies the process and refuses to proceed (`it would not be signalled`).

Stop these processes before replacing the CLI. If you already replaced it, use your OS tools. Restarting helps only if the launcher uses 0.7.17 or later. Update any older MCP version pin first. If the platform cannot provide a start token, stop the process with OS tools.

On Windows, `mm upgrade` refuses to proceed while a server or `mm web` is running, even if it can verify the process. Stop them manually. Stopping a [shared daemon](#shared-daemon) ends all connected sessions. The next session starts a daemon on the new version.

```bash
mm upgrade                           # reinstall to the latest version (extras auto-detected)
mm upgrade --version 0.8.1          # pin a specific version
mm upgrade --extras all              # name the extras to install (default: auto-detect)
mm upgrade --dry-run                 # print the plan, change nothing
```

Extras are auto-detected from the current uv-tool install by default, so a `memtomem[all]` user keeps `[all]`. If uv's install receipt is missing or unreadable, none are detected; check the `Extras:` line of `--dry-run` and pass `--extras` when it says none were found.

Checks after upgrading from an earlier release:

- **From before 0.6.9:** run `mm index` over your memory directories once. It judges every file with the redaction guard, so content the memory tools stored without that check is reported as blocked and held until the file is cleaned and re-indexed. Chunks whose text and context are unchanged keep their vectors, so `--force` is not needed.
- **Private keys in PKCS#8 form** (`BEGIN PRIVATE KEY`, `BEGIN ENCRYPTED PRIVATE KEY`) passed the write guard before 0.6.12, and upgrading does not rescan what is already stored. Run `mm mem rescan --scope <tier> --json` to list stored chunks that contain a key. Remove the key from each reported file and run `mm index <dir>`. Run the scan again. If it still reports a source, check why reindexing skipped it. Possible causes include a file you deleted, an excluded path, a file over 10 MB, or a file whose `mm index` run reported an error. The [advisory](https://github.com/memtomem/memtomem/security/advisories/GHSA-pfm2-fmvr-p8c8) lists how to remove those chunks. Rotate any key that reached a hosted service or Git history.
- **From before 0.7.0:** frontmatter in memory files, and in Context Gateway agent and command files, is read as YAML. After a re-index an unquoted ` #` suffix is a comment and is dropped with a warning, and a key needs a space after its colon; quote a literal hash. Back up again after upgrading: export now writes bundle v4, and only 0.7.0 or later restores it fully, because an earlier import ignores the scope, project and validity fields v4 adds.
- **From before 0.7.1:** `namespace="!system"` now selects every namespace except the system ones, so a namespace literally named `!system` (possible in 0.7.0 through `mm index --namespace`, namespace rules or a raw `mem_add`) can no longer be selected by that name. On `mem_search`, `mem_recall`, `mm search` and `mm recall` a comma list that includes it, such as `"!system,work"`, is refused; drop it from saved filters. Find such a namespace with `mem_do(action="ns_list")`, move it with `mem_do(action="ns_rename", params={"old": "!system", "new": "<name>"})`, then change the rule or flag that produced it. On 0.7.1 a later re-index can write it again; from 0.7.2 the name is refused or skipped (next item).
- **From before 0.7.2:** Writes reject namespace names that cannot be used in searches. This includes any name that contains `,` or `*`, is `!system`, is whitespace only, or is an `agent-runtime:` name whose agent ID the agent tools reject (`agent-runtime:foo:bar`). An empty string still means no namespace was given. `mem_add`, `mem_batch_add`, `mem_fetch`, `mem_index`, `mem_import`, the Notion and Obsidian importers, `mm index --namespace` and the web add and index routes refuse such a name before writing. The check is narrower than the one `mm add --namespace` and the session and `mem_ns_*` tools apply, so rule-generated names such as `claude:-Users-me-project` keep working.

  The indexer skips an invalid name from a namespace rule, a folder name (`enable_auto_ns`) or `default_namespace` and moves on to the next rule, then `enable_auto_ns`, then `default_namespace`; a `default_namespace` that fails stores the chunks untagged (`default`).

  `mm config set`, `mem_config`, `mm init --namespace` and `mem_policy_add` refuse such a name. A value already in `config.json` or a `config.d` fragment still loads, but `namespace.rules` is written as a whole list, so fix such an entry before editing the rules through those surfaces. A lifecycle policy already stored with such a target moves nothing and reports an error when it runs.

  Existing rows keep their original name even after a regular or `--force` reindex. Move them with `mem_do(action="ns_rename", ...)`, which refuses an empty source name, or fix the rule and run `mm index --reassign-namespaces`.
- **From before 0.7.3:** If you use the [`harvest` workflow](/ltm/project-workflows/#review-coverage), check any MCP registration created manually or by an older `mm init --mcp`. Add `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage` to `env` (`environment` in OpenCode). Without it, the workflow stops before writing whenever it needs the tool: in `incremental` and `backfill` mode before it reads any commit message, and in `full` mode once it has read at least one in full. `topic` mode, and a server in `full` tool mode (which exposes the tool anyway), are unaffected.

  Running `mm init --mcp kimi` again rewrites the Kimi Code entry with the variable; `mm init --mcp claude` (or `json`) leaves an existing Claude registration as it is, so add it there yourself (see the [manual registrations](/guides/connect-ai-client/#before-you-connect)). Claude plugin users who also keep a manual registration: the plugin released with 0.7.3 launches that release, so run `mm doctor --claude-mcp`, align the manual entry's launch with the plugin's or remove the entry, then reload and check `/mcp`.
- **From before 0.7.4:** a [`MemtomemBaseStore`](/use-cases/langgraph/#do-not-confuse-the-two-adapters) moves its record files to `<root>/records.v2/` the first time 0.7.4 or later opens the store. Stop every process that runs an older memtomem on that store before you upgrade. The move is not undone automatically, and an older memtomem does not read `records.v2/`; to go back, restore a copy of the store root taken before the upgrade.
- **From before 0.7.5:** `mem_edit` and `PATCH /api/chunks/{id}` reject edits when the indexed text differs from the chunk’s source, for example text with resolved wikilinks or merged sections. They leave the file unchanged and return `edit_base_mismatch` with the chunk's source text and a `base_hash`; send the edited source text back with that `base_hash`. An edit with `base_hash` replaces the source text verbatim, so include every line you want to keep, including the heading and header. `GET /api/chunks/{id}/source` returns the same source text and `base_hash` before an edit; the Web UI's editors use it. Without `base_hash`, a body-only edit of an entry `mem_add` wrote keeps its heading and `> created:` / `> tags:` header as before. For an untagged entry, whose indexed text shows its `> created:` line, an edit that changes or moves that line, or whose new body starts with `>`, is refused the same way.
- **From before 0.7.5:** When creating a row, the store reads `created_at` from the entry’s `> created:` line. Editing the entry or rebuilding the index normally preserves the original date. Date-ranged recall (`mm recall --since` / `--until`, `mem_recall`'s `since` / `until`), newest-first ordering, the oldest-copy choice in dedup and age-based policies on `created_at` follow that date. Time decay reads `updated_at` and is unchanged.

  An edit without `base_hash` whose new content opens with its own `## ` heading replaces the whole entry and drops the header, so that entry is dated by the edit. The date is read only from a `> created:` line in the blockquote group that leads the section, and a value that does not parse as an ISO 8601 time is ignored. Rows already stored keep their `created_at`, and text without such a line is dated by the index run, as before.
- **From before 0.7.5:** If memtomem can decode a non-default day filename (`{date}--{slug}-{digest}.md`), it uses the namespace in the name even for empty files, regardless of who wrote them. Undecodable names follow the previous routing rules. For files without stored rows, writes use this namespace unless you specify one, bind an agent session, or set a current namespace with `mem_ns_set`. A write under another namespace into it (`mem_add(file=...)`, `mm add --file`, the Web UI's add) is refused like any other namespace mix; `allow_namespace_mix=true` / `--allow-namespace-mix` overrides.

  Reindexing such a file with no stored rows, after the database is gone or on another machine, puts it back in that namespace ahead of a session binding; stored rows, an explicit `namespace` and `--reassign-namespaces` still win. Namespace moves made after writing (`mem_ns_rename`, `mem_ns_assign`, archive and promote policies) live only in the database, so a rebuild returns those files to the namespace in their name: keep the database, or reapply the moves after a rebuild.
- **From before 0.7.9:** The nine Context Gateway write tools (`mem_context_init`, `generate`, `sync`, `pull`, `memory_migrate`, `artifact_migrate`, `artifact_transfer`, `version`, `promote`) are removed from MCP; run them with `mm context` (`init`, `generate`, `sync`, `pull`, `memory-migrate`, `migrate`, `copy` / `move`, `version`).

  When called by ID, `edit` and `delete` reject chunks indexed from explicit paths outside managed memory roots, registered project tiers, and `~/.memtomem/uploads` with `source_unmanaged`. Project-scope `mm pinned` / `mem_pinned_*` writes and deletes fail if `.memtomem`, the tier directory, `pinned`, or a directory below it is a symlink or junction. The `mm web` server rejects cross-origin browser `/api/*` requests (`403` on reads and writes; pass `--trusted-origin <hostname>` when needed).

  Existing environments keep `opentelemetry-api` 1.45.1 until dependencies are resolved again (`mm upgrade` / `uv tool upgrade memtomem`, `uv cache clean opentelemetry-api && uv cache prune` for cached `uvx` launches, or `pip install -U opentelemetry-api` in virtual environments — verify `1.45.2` or later), keep an older `filelock` until `pip install -U filelock`, and on macOS/Linux keep the prior mode on an existing `~/.memtomem/cache/fastembed` directory until `chmod 700 ~/.memtomem/cache/fastembed`.
- **From before 0.7.10:** `mem_export` takes a bare file name and writes it to `~/.memtomem/exports/` (see [Common Actions](/ltm/mcp-tools/#common-actions)); a client, prompt, or workflow that passes a path gets `Export refused: output_file must be a file name, not a path`. `mem_config` no longer changes `session_trace.*`; use `mm config set` or the Web UI. `mm context`, `mm mem init`, and the Web UI's sync refuse a project entry that is a symbolic link or junction (see [Context Gateway](/ltm/context-gateway/)).

  The write guard has six more rules and also reads titles, tags, and JSON-escaped text, so a write, index, or sync that passed before may now fail. Previously stored content is not rescanned. Audit stored memory chunks with `mm mem rescan --scope <tier>` and Context Gateway artifacts with `mm context rescan --scope <tier>`, once for each tier (each command covers only its own store).

  memtomem now requires `opentelemetry-api>=1.45.2`, so an environment that pins OpenTelemetry lower (including `opentelemetry-sdk==1.45.1`, which needs the API at exactly 1.45.1) no longer resolves until you update the pin. An MCP entry that pins an exact release (`memtomem[...]==<version>`) keeps serving that release until you update the pin. Updating a plugin or the `mm` CLI does not touch it.
- **From before 0.7.11:** Existing `dedup_scan` schedules now advance through the store one batch at a time (see [`mm schedule`](#mm-schedule-add--list--run-now--delete)). The first process running 0.7.11 or later to open the store adds a `job_state` column to the `schedules` table. Older memtomem versions can still use the database.

  Under the polling watcher (the macOS default), an edit made outside memtomem reaches the index about 10 to 15 s after the write instead of 5 to 6 s; to keep the old interval, set `indexing.watcher_poll_interval_ms` to `1000` and restart the server. A `.env` kept inside the installed package's `memtomem/server/` directory is no longer read; move it to `memtomem/` or a directory above it.
- **From before 0.7.13:** An MCP entry that runs `uvx` with an extra (`memtomem[all]==…`, `memtomem[onnx]==…`) without specifying a Python version can fail before the server starts (`No solution found`) when uv picks a Python older than 3.12. When you update the pinned version, also put `--python 3.12` right after `uvx` (`"--python", "3.12"` first in a JSON or TOML `args` array, right after `"uvx"` in OpenCode's `command` array). If uv cannot download Python, install Python 3.12 locally first. Claude plugin users who also keep a manual registration: the plugin now launches `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server`, so run `mm doctor --claude-mcp` and align the manual entry with it or remove the entry (see [Claude Code](/guides/connect-ai-client/#claude-code)).
- **From before 0.7.14:** the Web UI serves its OpenAPI schema at `/api/openapi.json`, behind the same Host and Origin checks as the rest of `/api/*`; `/openapi.json` now returns 404, so update any client generator or script that used the old URL. `/api/docs` is unchanged.
- **From before 0.7.15:** the `update` workflow is renamed `harvest`, with no alias: run `/memtomem:harvest` (Claude Code), `$memtomem:memtomem-harvest` (Codex CLI), `/memtomem-harvest` (OpenCode, Cursor), or the `memtomem-harvest` skill (Kimi Code, Antigravity CLI). If you copied the skills manually, delete the old `memtomem-update` folder next to the new one. Check locations such as `~/.kimi-code/skills/memtomem-update/` or a project-level copy made for Cursor or Antigravity CLI. Previously saved items still match because the `memory-update-item` tag, the `update-item:` keys and the `mem_update_coverage` tool keep their names.

  Writes and `namespace.default_namespace` also reject a namespace that contains a NUL character, and a stored policy whose destination contains one refuses to run; existing rows are not migrated.
- **From before 0.7.16:** For MCP calls to `mem_add` or `mem_batch_add`, pass the resolved path in `file=`. Paths containing symbolic links, junctions, `..`, or aliases such as macOS `/tmp` or a symlinked home directory are rejected. `mm add --file` keeps its own path check.
- **From before 0.7.17:** stop every memtomem server, shared daemon and `mm web` before you upgrade. In 0.7.17, `mm upgrade`, `mm daemon stop`, and `mm web stop` send a signal only if the start token in the PID file matches the one the OS reports for that PID. Processes started by 0.7.16 or earlier have no token, so these commands refuse to stop them. If the CLI is already replaced, stop those processes with your OS tools, or restart them from a launcher that runs 0.7.17 or later (move an MCP entry's pin first) so they can record a token; where the OS does not report one, use your OS tools.
- **From before 0.7.18:** If you never saved an `indexing.supported_extensions` list, the next scan indexes and embeds 17 more code extensions, including `.sh` scripts, which often hold exported credentials. To keep the previous set, add `"supported_extensions": [".md",".json",".yaml",".yml",".toml",".py",".js",".ts",".tsx",".jsx"]` to the `indexing` section of `~/.memtomem/config.json` before you upgrade (`mm config set` accepts this list only from 0.7.18). If you saved a custom list with 0.7.17, check that `indexing.memory_dirs` still holds all your directories: a later settings save could drop the `indexing` values.

  A `storage.sqlite_path` written as a `file:` URI is refused; use an absolute path. A memory file with several hard links refuses appends, edits and deletions until only one name is left. `mem_dedup_remove` refuses a source until a plain `mm index <file>` has renewed its receipt. If several memtomem processes write to a root in `read_only_memory_dirs`, upgrade them together.
- **From before 0.8.0:** Only 0.8.x receives security fixes. MCP entries and plugins pinned to an exact release keep launching it until you update them. The Claude Code automation plugin runs its hooks only when the `mm` on your `PATH` is the exact version it was released with, so upgrade both. `langchain-memtomem` 0.2.2 and earlier cannot be installed with 0.8.0; upgrade to 0.2.3.

  `mem_fetch` no longer uses `HTTP_PROXY`, `HTTPS_PROXY` or `ALL_PROXY`, so it cannot connect on a machine that reaches the internet only through such a proxy. It still honors `SSL_CERT_FILE` and `SSL_CERT_DIR`. Notes in a `project_shared` tier nested inside a `project_local` tier need `mm index --force <file>` once before you can edit or delete them.

  A script that answers `mm init` prompts in order must expect the embedding-reset question before the MCP registration. A project-scoped search from a directory that no longer exists is refused while any project is registered.
- **From before 0.8.1:** Rebuild the keyword index once if the store uses the `kiwipiepy` tokenizer or holds Japanese or Chinese notes. Upgrade every process that opens the store first, then follow [the rebuild steps](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/configuration.md#rebuild-the-keyword-index).

  Version 8 of the `croniter` library refuses some cron expressions and reads others as different dates, mainly those that combine a day of the month with a day of the week or `#`. `mm schedule list` marks the refused ones. The [changelog](https://github.com/memtomem/memtomem/blob/v0.8.1/CHANGELOG.md) explains how to check the others.

  In `embedding.base_url` and `llm.base_url`, write an `@` after the host as `%40`. If you relied on `mm context sync --include` to refresh instruction files such as `CLAUDE.md`, also run it without `--include`. Move exact pins in MCP entries to 0.8.1, and upgrade the Claude Code automation plugin and the `mm` CLI together.

Since 0.6.5 the database uses schema version 3. The first newer process to open it migrates it; an earlier binary then stops with `This database has schema version 3, but this memtomem binary only supports up to 2` and exit code 1, without touching the data. Any client that launches its own server pinned to an earlier `memtomem==` version, such as an MCP entry, has to move too.

### `mm uninstall`

Clean up `~/.memtomem/` state (config, DB, fragments, backups, uploads) separately from removing the binary. Package-manager commands like `uv tool uninstall memtomem` only remove the executable, which leaves stale state behind on reinstall — since v0.1.23 this subcommand closes the gap.

```bash
mm uninstall                  # interactive, removes ~/.memtomem state (not collection credentials)
mm uninstall -y               # skip the confirmation prompt
mm uninstall --keep-config    # preserve config.json + config.d/* + backups
mm uninstall --keep-data      # preserve the SQLite DB + ~/.memtomem/memories/
mm uninstall --force          # limited POSIX heuristics only; stop live writers first
```

Custom `storage.sqlite_path` values outside the default directory are included in the inventory. [Live search collection](#mm-collection) credentials live in the OS credential store and are not removed: run `mm collection disconnect <name>` for each connection first, and revoke the grant in the provider's settings.

The command refuses to run while the MCP server or a [shared daemon](#shared-daemon) is alive (open WAL handles risk corruption); stop it first (`mm daemon stop NAME` for a daemon, which `--force` does not override). When it deletes state, it also removes a dead daemon's log and stale session entries. `--force` cannot bypass live instance-registry evidence, the lifecycle barrier, untrusted registry state, or an open SQLite database on Windows.

External editor MCP entries (`~/.claude.json`, `~/.codex/config.toml`, etc.) are **detected and reported**, never modified. For Antigravity that covers the CLI's `~/.gemini/config/mcp_config.json`, the older `~/.gemini/antigravity-cli/mcp_config.json`, the IDE's `~/.gemini/antigravity/mcp_config.json`, and its VS Code-side `~/Library/Application Support/Antigravity/User/mcp.json`.

Finally, the command prints the uninstall command for your installation method (`uv tool uninstall memtomem`, `pip uninstall memtomem`, etc.).

> See [Quick Start](/guides/quickstart/) for the full getting-started walkthrough.

## Complete option index by command

Public long options from the pinned source. Short aliases and the common `--help` flag are omitted. Use each command’s `--help` for arguments, defaults, and constraints.

| Command | Options |
|---|---|
| `mm` | `--version` |
| `mm activity` | — |
| `mm activity log` | `--content`, `--json`, `--meta`, `--type` |
| `mm add` | `--allow-namespace-mix`, `--confirm-project-shared`, `--file`, `--force-unsafe`, `--json`, `--namespace`, `--scope`, `--tags`, `--title`, `--yes` |
| `mm agent` | — |
| `mm agent debug-resolve` | `--agent-id`, `--current-agent-id`, `--current-namespace`, `--include-shared`, `--no-include-shared` |
| `mm agent list` | `--json` |
| `mm agent migrate` | `--dry-run`, `--yes` |
| `mm agent register` | `--color`, `--description` |
| `mm agent search` | `--agent-id`, `--format`, `--include-shared`, `--no-include-shared`, `--shared-namespace`, `--top-k` |
| `mm agent share` | `--force-unsafe`, `--target` |
| `mm collection` | — |
| `mm collection connect` | — |
| `mm collection disconnect` | — |
| `mm collection list` | `--json` |
| `mm collection search` | `--json` |
| `mm config` | — |
| `mm config set` | — |
| `mm config show` | `--format`, `--json` |
| `mm config unset` | — |
| `mm context` | — |
| `mm context adopt` | — |
| `mm context copy` | `--apply`, `--as`, `--confirm-project-shared`, `--from`, `--to`, `--to-project`, `--yes` |
| `mm context detect` | `--include` |
| `mm context diff` | `--include`, `--scope` |
| `mm context export` | `--from`, `--no-versions`, `--out` |
| `mm context generate` | `--agent`, `--include`, `--label`, `--on-drop`, `--scope`, `--strict`, `--yes` |
| `mm context import` | `--apply`, `--as`, `--confirm-project-shared`, `--force-unsafe-import`, `--to`, `--to-project`, `--yes` |
| `mm context init` | `--confirm-project-shared`, `--force-unsafe-import`, `--include`, `--only`, `--overwrite`, `--scope` |
| `mm context install` | `--all`, `--force`, `--yes` |
| `mm context memory-migrate` | `--apply`, `--confirm-project-shared`, `--from`, `--to`, `--yes` |
| `mm context migrate` | `--apply`, `--confirm-project-shared`, `--force`, `--from`, `--to`, `--yes` |
| `mm context move` | `--apply`, `--confirm-project-shared`, `--from`, `--to`, `--to-project`, `--yes` |
| `mm context projects` | — |
| `mm context projects add` | `--label` |
| `mm context projects list` | `--json` |
| `mm context projects pause` | — |
| `mm context projects remove` | — |
| `mm context projects resume` | — |
| `mm context pull` | `--apply`, `--confirm-project-shared`, `--diff`, `--force-unsafe-import`, `--from`, `--json`, `--overwrite`, `--scope`, `--yes` |
| `mm context rescan` | `--json`, `--quiet`, `--scope` |
| `mm context seed-validation` | `--force`, `--json` |
| `mm context settings-copy` | `--apply`, `--confirm-project-shared`, `--event`, `--hook-command`, `--json`, `--matcher`, `--to`, `--to-project`, `--yes` |
| `mm context settings-doctor` | `--json`, `--scope` |
| `mm context settings-migrate` | `--apply`, `--confirm-project-shared`, `--from`, `--json`, `--to`, `--yes` |
| `mm context status` | `--all-projects`, `--scope` |
| `mm context sync` | `--all-projects`, `--force-unsafe`, `--include`, `--label`, `--on-drop`, `--runtime`, `--scope`, `--strict`, `--yes` |
| `mm context update` | `--all`, `--dry-run`, `--force`, `--force-head`, `--yes` |
| `mm context version` | — |
| `mm context version create` | `--note`, `--scope` |
| `mm context version delete-label` | `--scope` |
| `mm context version enable` | `--scope` |
| `mm context version list` | `--scope` |
| `mm context version promote` | `--scope`, `--to`, `--version` |
| `mm daemon` | — |
| `mm daemon status` | `--json` |
| `mm daemon stop` | `--grace` |
| `mm doctor` | `--apply`, `--claude-mcp`, `--json`, `--mcp-client`, `--reconcile` |
| `mm embedding-reset` | `--mode`, `--yes` |
| `mm gc` | — |
| `mm gc orphan-projects` | `--apply`, `--yes` |
| `mm gc orphan-sources` | `--apply`, `--under`, `--yes` |
| `mm index` | `--debounce-window`, `--flush`, `--force`, `--force-unsafe`, `--json`, `--namespace`, `--no-recursive`, `--reassign-namespaces`, `--recursive`, `--status` |
| `mm ingest` | — |
| `mm ingest claude-memory` | `--dry-run`, `--source` |
| `mm ingest codex-memory` | `--dry-run`, `--source` |
| `mm ingest gemini-memory` | `--dry-run`, `--source` |
| `mm init` | `--advanced`, `--api-key`, `--auto-ns`, `--db-path`, `--decay`, `--fresh`, `--include-provider`, `--mcp`, `--memory-dir`, `--model`, `--namespace`, `--non-interactive`, `--preset`, `--provider`, `--tokenizer`, `--top-k` |
| `mm mem` | — |
| `mm mem doctor` | `--apply`, `--fix`, `--json` |
| `mm mem init` | `--confirm-project-shared`, `--dry-run`, `--entry-files`, `--json`, `--scope` |
| `mm mem migrate-headers` | `--apply`, `--json` |
| `mm mem rescan` | `--json`, `--quiet`, `--scope`, `--source` |
| `mm mem rescan-files` | `--json` |
| `mm memory` | — |
| `mm memory doctor` | `--apply`, `--fix`, `--json` |
| `mm memory init` | `--confirm-project-shared`, `--dry-run`, `--entry-files`, `--json`, `--scope` |
| `mm memory migrate-headers` | `--apply`, `--json` |
| `mm memory rescan` | `--json`, `--quiet`, `--scope`, `--source` |
| `mm memory rescan-files` | `--json` |
| `mm memory verify` | `--all`, `--exit-code`, `--json`, `--limit`, `--namespace`, `--scope`, `--source-filter`, `--tag-filter` |
| `mm pinned` | — |
| `mm pinned compose` | `--agent`, `--agent-id`, `--max-chars`, `--no-rerank`, `--top-k` |
| `mm pinned delete` | `--agent`, `--agent-id`, `--confirm-project-shared`, `--scope` |
| `mm pinned get` | `--agent`, `--agent-id`, `--scope` |
| `mm pinned list` | `--agent`, `--agent-id`, `--json` |
| `mm pinned set` | `--agent`, `--agent-id`, `--confirm-project-shared`, `--content`, `--description`, `--file`, `--force-unsafe`, `--priority`, `--scope` |
| `mm purge` | `--apply`, `--json`, `--matching-excluded`, `--sample` |
| `mm quality` | — |
| `mm quality cases` | `--format`, `--status` |
| `mm quality compare` | `--fail-on-regression`, `--format`, `--out` |
| `mm quality experiment` | `--as-of`, `--baseline`, `--case`, `--format`, `--out`, `--policy`, `--profile` |
| `mm quality export` | `--case`, `--out` |
| `mm quality gate` | `--comparison-out`, `--format`, `--out`, `--policy` |
| `mm quality import` | `--replace` |
| `mm quality promote` | `--allow-unreplayable-filters`, `--name` |
| `mm quality replay` | `--as-of`, `--case`, `--format`, `--out` |
| `mm quality show` | — |
| `mm quality status` | — |
| `mm recall` | `--format`, `--json`, `--limit`, `--namespace`, `--scope`, `--since`, `--source-filter`, `--tag-filter`, `--until` |
| `mm reset` | `--backup`, `--force`, `--json`, `--yes` |
| `mm review` | — |
| `mm review approve` | `--reason`, `--reviewer` |
| `mm review evidence` | `--top-k` |
| `mm review list` | `--limit`, `--status` |
| `mm review recover` | `--actor`, `--limit`, `--stale-after-minutes` |
| `mm review reject` | `--reason`, `--reviewer` |
| `mm review scan` | — |
| `mm review show` | — |
| `mm schedule` | — |
| `mm schedule add` | `--cron`, `--job`, `--params` |
| `mm schedule delete` | — |
| `mm schedule list` | `--json` |
| `mm schedule run-now` | — |
| `mm search` | `--as-of`, `--format`, `--json`, `--namespace`, `--no-rerank`, `--scope`, `--source-filter`, `--tag-filter`, `--top-k`, `--translate` |
| `mm serve` | `--shared` |
| `mm session` | — |
| `mm session end` | `--auto`, `--json`, `--summary` |
| `mm session events` | `--json` |
| `mm session list` | `--agent-id`, `--json`, `--limit`, `--since` |
| `mm session start` | `--agent-id`, `--auto-end-stale`, `--idempotent`, `--json`, `--namespace`, `--title` |
| `mm session wrap` | `--agent-id`, `--title` |
| `mm setup` | `--agents`, `--memory-dir`, `--no-agents`, `--preset`, `--undo` |
| `mm shell` | — |
| `mm status` | `--format`, `--json` |
| `mm sync-doctor` | — |
| `mm tags` | — |
| `mm tags delete` | `--apply`, `--yes` |
| `mm tags list` | — |
| `mm tags merge` | `--apply`, `--into`, `--yes` |
| `mm tags rename` | `--apply`, `--yes` |
| `mm uninstall` | `--force`, `--keep-config`, `--keep-data`, `--yes` |
| `mm upgrade` | `--dry-run`, `--extras`, `--grace`, `--json`, `--version`, `--yes` |
| `mm version` | — |
| `mm warmup` | — |
| `mm watchdog` | — |
| `mm watchdog history` | `--hours` |
| `mm watchdog run` | `--json` |
| `mm watchdog status` | `--json` |
| `mm web` | `--allow-remote-ui`, `--background`, `--dev`, `--host`, `--log-file`, `--mode`, `--open`, `--port`, `--timeout`, `--trusted-host`, `--trusted-origin` |
| `mm web status` | — |
| `mm web stop` | — |
| `mm why` | `--format`, `--json`, `--namespace`, `--scope`, `--top-k` |
| `mm wiki` | — |
| `mm wiki agent` | — |
| `mm wiki agent commit` | `--canonical`, `--message`, `--vendor` |
| `mm wiki agent diff` | `--vendor` |
| `mm wiki agent lint` | `--vendor` |
| `mm wiki agent new` | `--editor` |
| `mm wiki agent override` | `--editor`, `--force`, `--vendor` |
| `mm wiki agent promote` | `--message`, `--project` |
| `mm wiki command` | — |
| `mm wiki command commit` | `--canonical`, `--message`, `--vendor` |
| `mm wiki command diff` | `--vendor` |
| `mm wiki command lint` | `--vendor` |
| `mm wiki command new` | `--editor` |
| `mm wiki command override` | `--editor`, `--force`, `--vendor` |
| `mm wiki command promote` | `--message`, `--project` |
| `mm wiki init` | `--from` |
| `mm wiki list` | `--type` |
| `mm wiki pull` | — |
| `mm wiki push` | — |
| `mm wiki remote` | — |
| `mm wiki skill` | — |
| `mm wiki skill commit` | `--canonical`, `--message`, `--vendor` |
| `mm wiki skill diff` | `--vendor` |
| `mm wiki skill lint` | `--vendor` |
| `mm wiki skill new` | `--editor` |
| `mm wiki skill override` | `--editor`, `--force`, `--vendor` |
| `mm wiki skill promote` | `--message`, `--project` |
