---
title: STM CLI Reference
description: Look up mms commands for memtomem-stm setup, registration, surfacing hooks, diagnostics, projects, and hosts. See how --json reports errors.
---

Installing `memtomem-stm` v0.8.6 also installs `mms`. This page lists all top-level commands. Run `mms <command> --help` to see which options your installation supports. Check the installed version with `mms --version` or `mms version`.

STM's import is reversible. Pulling an upstream behind the STM proxy preserves its original registration, so if the result isn't what you want, `mms eject` restores it to the original host MCP-client config.

<a id="commands"></a>

## Setup & Registration

### `mms init`

For a deterministic first success, create the bundled read-only demo, register a detected client, and run the end-to-end diagnostic:

```bash
mms init --demo --client auto
mms doctor
```

With no selection flags, the wizard first looks for servers in existing MCP client configs and imports the ones you pick (several are allowed; project-local entries only with `--allow-project-configs`). Picking none exits without writing a config, and only when no entry is eligible does it ask for one upstream by hand. It then optionally probes connectivity, writes the proxy config, and offers client registration.

`--demo` skips discovery. Current client choices are `auto`, `claude`, `codex`, `json`, and `skip`; `--mcp claude|json|skip` remains a compatibility spelling, and passing both flags is an error.

| Option | Description |
|---|---|
| `--config PATH` | Proxy config path (default `~/.memtomem/stm_proxy.json`) |
| `--no-validate` | Skip the optional connectivity probe |
| `--client auto\|claude\|codex\|json\|skip` | Select current client registration flow |
| `--mcp claude\|json\|skip` | Compatibility spelling for the older registration flow |
| `--resume` | Continue client registration when the proxy config already exists |
| `--demo` | Configure the bundled deterministic read-only server. Since 0.8.4, it also gives `demo_issue_thread` the settings of [`mms try`](#mms-try) and ends with a request to try in your client |
| `--freshness live\|balanced\|reuse` | Response-cache freshness preset (default `balanced`) |
| `--allow-project-configs` | Acknowledge discovery of project-local MCP configs |
| `--replace-registration` | Replace an existing selected-client registration |
| `--save-unverified` | Save when an optional connection probe fails |
| `--json` | Emit one JSON result document |
| `--prune-originals` | Remove imported direct host registrations after successful setup, except in the [cases below](#when-init-keeps-the-originals) |
| `--lang en\|ko` | Token-budget language preset; `ko` writes CJK-specific ratios and limits |

`--lang ko` writes Korean / CJK token-equivalent defaults: `chars_per_token=1.85`, `default_max_result_chars=8500`, and a per-server `max_result_tokens=2000`. Non-TTY callers default to `en` when `--lang` is omitted.

`mms init` normally aborts if the config exists. Use `--resume` for the interrupted registration stage, `mms add` for more upstreams, or `mms register` to register another host without changing the proxy config.

#### When init keeps the originals

Since 0.8.6, `mms init` leaves the imported servers' original registrations in place, with or without `--prune-originals`, when:

- client registration was skipped;
- it kept an existing server registered as `mms`; or
- it kept an existing `memtomem-stm` entry that it cannot confirm to be STM reading this config. A wrapper such as `uvx memtomem-stm` is not recognized in Claude Code or `.mcp.json`. In Codex, `init` checks only that the entry reads this config and takes the name as proof that it is STM.

Once STM is registered with this config, run `mms prune --all --config <path> --dry-run` from the same directory to see what can be removed. The upstream [CLI documentation](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#register) explains how an entry is confirmed.

If an imported server is itself named `memtomem-stm`, replacing that registration removes the original from the client even without `--prune-originals`. STM tries to back it up to `~/.memtomem/pruned_upstreams.json` and warns if it cannot.

### `mms try`

See what STM does to a long tool response before you route your own servers through it. `mms try` takes no arguments or options and changes no configuration.

```bash
mms try
```

It runs local MCP sessions against an issue thread bundled with STM (synthetic sample data: five phases of comments and a final decision):

1. It calls the bundled demo server's `demo_issue_thread` tool directly.
2. It calls the same tool through STM, with selective compression, a 2,000-character limit, the response cache off, and memory surfacing off. When the first response does not contain the final decision and its evidence, it asks for the `Final decision` section with `stm_proxy_select_chunks`, as an agent would.
3. It checks that both the direct response and the STM responses contain the decision and its evidence, then prints the character counts.
4. It reads the thread through STM once more with surfacing on, against a bundled stand-in for the LTM server, and prints the example memory that STM added. This run is not part of the character counts (0.8.4).

One run on memtomem-stm 0.8.6 printed:

```text
What was the final decision?
Trial settings: selective compression with a configured budget of 2,000 characters
Direct MCP: 10,036 text characters
STM: 1,494 text characters including follow-up responses
Follow-up calls: 1
Ship the SQLite cache with a one-hour TTL. The replay returned identical results on all 120 read-only requests.
In a separate run, STM added this bundled example memory to the issue response:
Earlier decision: cache TTLs above one hour served stale issue data in the March incident, so one hour is the ceiling.
New setup? See this in your client: mms init --demo --client auto
Try your own MCP: mms add --import
Defaults for a server you add: auto compression with a configured budget of 16,000 characters, unless your config sets another.
```

The last line shows the defaults for a server you add: `auto` compression with a budget of 16,000 characters. The bundled thread fits that budget, so STM would not compress it under those defaults.

All servers run as local stdio subprocesses, so the command needs no network, no LTM of your own and no client registration. The comparison's proxy config and the subprocesses' user state (their SQLite stores and local key) live in a temporary home directory that is deleted when the command ends. The subprocesses get that directory as `HOME` and the MCP SDK's default system variables, not your `MEMTOMEM_STM_*` settings.

The run stops after 30 seconds. It also fails if the last response carries no memory block. A failure exits 1 with `Error: Local comparison failed (<reason>).`, where the reason is the exception's type or code, never its message. To route one of your own servers, continue with [`mms add --import`](#bulk-import-from-mcp-clients).

### `mms register`

Repeat MCP client registration after `mms init` if you chose `skip` during setup or have reinstalled the client.

```bash
mms register --client auto           # detected supported client
mms register --client claude         # Claude Code
mms register --client codex          # Codex
mms register --client json           # write .mcp.json in cwd
mms register --client skip           # print manual registration hints
```

The complete options are `--config`, `--client auto|claude|codex|json|skip`, compatibility `--mcp claude|json|skip` (passing both is an error), `--replace-registration`, and `--json`. It is safe to re-run; an existing selected-client registration is kept unless replacement is requested.

Since 0.8.5, a server registered under the name `mms` also counts as a registration of STM. It is kept, and `--replace-registration` exits 1 instead of changing it. If that server is not STM, `mms register --client skip` prints the manual steps.

Replacing an entry in `.mcp.json` removes the fields that reach a remote server (`url`, `headers`, `headersHelper`, `oauth`, and a `type` other than `"stdio"`). `env` is kept only when the old entry was a stdio one with a command. No copy is kept unless `mms init` imported that entry, so save it first if you still need it.

The command also exits 1, without adding a second registration, when a lookup gets no answer within 15 seconds, when the old registration cannot be removed, or when `claude mcp add` times out. It falls back to `.mcp.json` only when the `claude` CLI is missing or `claude mcp add` returns an error.

A registration that `mms register` or `mms init` writes carries its surfacing policy twice: as the plain variables `MEMTOMEM_STM_SURFACING__USE_DAEMON`, `MEMTOMEM_STM_SURFACING__TIMEOUT_SECONDS` and `MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT`, which older releases read, and as `MEMTOMEM_STM_SERVER_FLAGS`, a JSON object of the three, which the server applies over other environment spellings of the same fields. The JSON object wins, so editing one plain variable alone changes nothing: edit the value inside `MEMTOMEM_STM_SERVER_FLAGS` too (it must stay a JSON object of exactly those three variables, all present and no others, with string values), or re-run the registration with `--replace-registration`, which writes the managed defaults again.

A malformed or invalid `MEMTOMEM_STM_SERVER_FLAGS` stops the server at startup with exit 1 and a line naming the variable. A registration written before 0.8.0 carries only the plain variables.

`mms register` writes `<python> -P -m memtomem_stm` (and `mms init --demo` writes `args: ["-P", "-m", "memtomem_stm.demo_server"]`) so Python does not prepend an untrusted working directory to `sys.path` (`GHSA-2p94-5932-5f3p`).

When upgrading from before 0.7.8, refresh existing registrations with `mms register --client json --replace-registration` (per project `.mcp.json`), `mms register --client claude --replace-registration`, or `mms register --client codex --replace-registration` (passing the same `--config <path>` if non-default), insert `"-P"` before `"-m"` in any hand-edited host config, and update `upstream_servers.demo.args` in `stm_proxy.json` to `["-P", "-m", "memtomem_stm.demo_server"]` (`mms init --demo --resume` leaves an existing entry unchanged).

### `mms add <name>`

Register an upstream MCP server to proxy through STM.

```bash
mms add filesystem --command filesystem-server --prefix fs
mms add github --command github-mcp --args "--token $GH_TOKEN" --prefix gh
mms add remote-api --transport streamable_http --url https://example/mcp --prefix api
mms add filesystem --command filesystem-server --prefix fs --validate
```

| Flag | Description |
|------|-------------|
| `--command` | Executable command (stdio transport) |
| `--args` | Space-separated arguments |
| `--prefix` | Tool namespace (required unless `--from-clients`); tools appear as `{prefix}__{tool}` |
| `--transport` | `stdio` (default), `sse`, or `streamable_http` |
| `--url` | Endpoint URL for `sse` / `streamable_http` |
| `--env KEY=VALUE` | Environment variable to forward to the upstream process (repeatable) |
| `--header KEY=VALUE` | Plaintext header for `sse` / `streamable_http` (repeatable; config file is mode `0600`) |
| `--compression` | `auto` (default), `none`, `truncate`, `selective`, `hybrid` |
| `--max-chars` | Per-server character budget. Omitted by default, so nothing is written and the server inherits the model-aware global budget (`default_max_result_chars`, 16,000 by default); pass a value to pin one |
| `--validate` | Probe the server (MCP initialize + list-tools) before saving |
| `--timeout` | Probe timeout in seconds when `--validate` is set (default `10`) |
| `--json` | Emit one JSON result document |

#### Bulk import from MCP clients

`mms add --from-clients` (alias `--import`) discovers servers registered with Claude Desktop, Claude Code, and project `.mcp.json` files and imports them into the STM proxy config (`stm_proxy.json`) — reusing `mms init`'s discovery + TUI flow. Servers already registered in this proxy config are skipped. (This is a different command from [`mms import`](#mms-import), which copies host configs into `~/.mms/registry.toml`.)

```bash
mms add --from-clients               # interactive bulk import
mms add --import                     # alias
mms add --from-clients --prune       # also remove the direct registration from each source client
```

After a successful import, the same server is advertised on two paths — direct from the source client and via STM's proxied namespace — and the direct path bypasses compression, caching, and LTM surfacing. Each imported entry also records its provenance — the source-client kind plus a copy of the original registration — so [`mms eject`](#mms-eject-name) can restore it at any time.

`--prune` (or an interactive confirm prompt shown in TTY, defaulting to **No**) closes the dual-registration by calling `claude mcp remove` for each Claude Code scope and atomically rewriting the Claude Desktop JSON. Each pruned entry is backed up to `~/.memtomem/pruned_upstreams.json` first, so the cleanup is undoable too. Non-TTY callers without `--prune` keep the hint-only behavior — the import still succeeds, and the warning prints the manual removal command.

When exactly one server is imported interactively, the command previews it first (`Preview: add <name> as <prefix>__… in <config>.`) and, on a terminal, asks `Save this upstream to STM?` (default yes). After saving a single server without `--json`, scripted runs included, it prints the next steps: `mms register --client claude|codex --config <config>` and a client restart, a prompt to ask the client for one read-only `<prefix>__` tool call, and `mms stats --week --source mcp --config <config>` to check that the server's MCP call count increases.

The undo line depends on whether the direct registration was actually pruned, by `--prune` or by accepting the prompt: if not, `mms remove --config <config> -- <name>`; if any source was pruned, `mms eject --dry-run …` and then `mms eject … -- <name>`, because `remove` does not restore pruned registrations.

When the output encoding cannot carry a path or server name in one of these commands, `# copy/paste hint unavailable: …` is printed in its place (see [Output encoding](#output-encoding)).

When no importable server is found, it points to the Codex-only route instead: preview a Codex stdio definition with `mms import --from codex`, add it to the registry with `--apply`, run `mms project init` if the project has no marker yet, then select it with `mms project enable` and preview `mms project route`.

Incompatible with `NAME` / `--prefix` / `--command` / `--args` / `--url` / `--env` / `--header` / `--transport` / `--compression` / `--max-chars`. `--prune` requires `--from-clients` / `--import`. Since 0.8.6, an empty value such as `--prefix=` counts too, and the command exits 2.

Entries for STM itself or its LTM server are not offered, including Windows launchers such as `memtomem-server.exe` since 0.8.6. A different server with the same name in another client can then be offered instead, so check the source before you run `--select NAME --prune` in a script: that server is imported, and STM removes its registration from Claude Code, Claude Desktop or `.mcp.json`. For a Cursor entry it prints the manual step instead.

#### Host discovery

`mms init`, `mms add --from-clients` and `mms prune` read Claude Code's config the way Claude Code does: `$CLAUDE_CONFIG_DIR/.claude.json` when `CLAUDE_CONFIG_DIR` is an absolute path, otherwise `~/.claude.json`, and within it the project entry of the repository root, so a subdirectory finds the servers registered at the root. In a linked worktree, a submodule or behind a symlinked `.git`, no project entry is read for import. There, when `mms init` checks a `memtomem-stm` registration it kept in Claude Code, it may also look at the entries of other projects; they can only stop the removal of originals.

When STM cannot tell which file Claude Code reads (for example a relative or empty `CLAUDE_CONFIG_DIR`, a set `CLAUDE_CODE_CUSTOM_OAUTH_URL`, or a legacy `.config.json` in Claude Code's config directory), it reads no Claude Code user or project servers and prints a note; `<cwd>/.mcp.json` is still read. `mms import`, `mms host` and `mms eject` follow the same rules.

`mms import` and `mms host` read Codex's user config from `$CODEX_HOME/config.toml`, or from `~/.codex/config.toml` when `CODEX_HOME` is unset or empty. When `CODEX_HOME` is relative or has a `.` or `..` path component, they read no Codex config.

`mms init`, `mms add --from-clients` and `mms prune` also name servers that bypass STM, without importing them:

- **Claude Code plugin servers:** when `claude` is on `PATH`, they run `claude plugin list --json` in the current directory and list each MCP server an enabled plugin registers, as `/mcp` shows it (`plugin:<plugin>:<server>`). STM does not proxy those servers. To route one through STM, add it with `mms add … --validate` and then disable the plugin's copy.

  The `--json` output lists these rows in `plugin_bypass`, and `plugin_bypass_disables_unread` says why servers disabled in `/mcp` could not be checked (`"no_key"`, `"no_config"`, or `null` when no reason was recorded). An error response from the shared write guard (`config_env_rejected`, the config-lock errors) omits both keys, and `mms init`'s result document sets both to `null` when setup stops before discovery.
- **Codex registrations** outside the command's discovery, by name only (`--json`: `codex_extra_servers`, `null` when the listing was unavailable).

`mms import` and `mms host status|scan|sync` print the same servers on stderr, without these JSON fields, and never import or remove a plugin's server; `mms doctor` reports them as WARN rows. These host CLI listings are optional and can make network requests; set `MMS_NO_HOST_PROBE=1` to skip them.

#### Numbers STM cannot write

Since 0.8.6, `mms` refuses to write a JSON config when a number in it would be written as `Infinity`, `-Infinity` or `NaN`, which are not valid JSON. A number beyond the range of a float counts too: STM reads `1e400` as infinity. The file stays as it was. This covers STM's proxy config and the client files that `mms` writes itself. Correct the value by hand, then run the command again. The upstream [CLI documentation](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#numbers-stm-cannot-write) lists what each command checks.

### `mms list`

List all registered upstream servers — the per-server view.

```bash
mms list                             # human-readable
mms list --json                      # scriptable JSON
```

The table includes an **ORIGIN** column reporting each upstream's import source. The value is the source-client kind (`mcp-json`, `claude-user`, `claude-project`, `claude-desktop`); manually `mms add`-ed entries show `-`. A trailing `*` marks an entry whose host original was pruned, so it now exists only behind STM — `mms eject <name>` restores it. As of v0.1.32 the table also carries a **SURFACING** column — the visible home of the per-server `mms surfacing` toggle.

The **SOURCE** column reports where each server definition comes from — `file`, `env`, or `file+env` — and servers defined only in the environment get rows too.

**COMPRESSION** shows the resolved server default rather than the file's value: a server that omits `compression` inherits `default_compression`, `MEMTOMEM_STM_PROXY__*` environment overrides are applied. When the file fails validation, the table shows the environment/default fallback that startup actually uses; `unknown` appears only when no runtime configuration can be built, such as an environment that startup rejects.

Tables with at least one server end with `COMPRESSION shows the resolved server default; tool overrides may differ.` followed by one `"server"/"tool": strategy (tool override)` line per explicit tool-level `compression`. The table strips URL userinfo, query strings and fragments, and shows the arguments of rows the environment touches (`env`, `file+env`) as `[args hidden]`.

Per-server `max_result_chars` has no column, because tool overrides can make it misleading; read it from `--json` or the config file.

With no upstream servers and a valid runtime configuration, `mms list` prints `No upstream servers configured.` followed by ``Run `mms add` (or `mms init`) to register an upstream.``. The hint is left out when the file or the proxy environment fails validation, because adding an upstream would not fix that.

Scripts should read `--json` rather than parse the table. Its `servers` map still describes the file, while `effective_servers`, `server_sources` and `effective_compression` (keyed by server name, with `strategy`, `source` — `server` or `global` — and `tool_overrides`) describe the runtime view. They are `{}` when no runtime configuration can be built, and also when the effective configuration simply has no servers, so an empty map alone does not mean the configuration failed; read `config_valid` and `config_error` for that.

Each `effective_servers` entry also carries the server's resolved `delivery_format` and `tool_delivery_overrides`, the resolved format of each tool that has a `tool_overrides` entry.

### `mms status`

Answer "is the proxy set up and pointed at the right config?" — a config summary, not the per-server view.

```bash
mms status
mms status --json                    # scriptable JSON
```

As of v0.1.32 `status` is a summary: config path, the `enabled` flag, any schema-validation warning, and `Servers: N (P host-pruned)`. Per-server detail (compression strategy, surfacing state) moved to `mms list`. `status --json` keeps its full redacted `servers` map and adds `server_count` / `pruned_count`, plus `effective_server_count` (`null` if environment parsing prevents startup). Its `enabled` field reports the runtime value after environment overrides whenever startup parsing succeeds.

The human-readable output ends with the next step to take: ``Run `mms config validate` to fix the proxy file.`` for a file error, `Fix the runtime configuration named in the warning above first.` when the environment keeps the server from starting (for example `MEMTOMEM_STM_PROXY=[]`), a pointer to `mms list` and `mms health` when servers are configured, and the `mms add` hint otherwise. `--json` does not carry this line.

The `Tuning` line counts the tools with enough samples in the metrics database that `mms tune` reads, environment overrides included. It does not appear when no tool has enough samples or that configuration cannot be loaded.

`list` and `status` validate the configuration the way server startup does, so an environment variable that startup rejects marks the configuration invalid. `config_error` reports the location and type code of each error without values; a location can name a key, such as an env or header name, but never its value. Run `mms config validate` for the details of a file error.

### `mms remove <name>`

Remove a registered upstream server.

```bash
mms remove filesystem                # confirmation prompt
mms remove filesystem -y             # skip confirmation
```

Removing an imported server emits a hint pointing at `mms eject`, so the original host registration can be restored rather than lost.

### `mms prune`

After registering servers with `mms init` or `mms add --import`, run this optional command to remove direct entries from Claude Code, Claude Desktop, and the project’s `.mcp.json`. Tool calls then go through the STM proxy for compression, caching, and LTM surfacing.

```bash
mms prune --all                      # every dual-registered upstream
mms prune filesystem github          # specific names
mms prune --all --dry-run            # show what would be pruned, no writes
mms prune --all -y                   # skip the confirm prompt (CI)
```

Each entry is backed up to `~/.memtomem/pruned_upstreams.json` before removal, so the operation is reversible — use [`mms eject`](#mms-eject-name) to restore the original client registration. The upstream entry stays in STM's proxy config (`~/.memtomem/stm_proxy.json` by default); when an entry has `origin` metadata, a successful prune records the pruned state for each removed source in that metadata.

Since 0.8.6, STM reads a Claude Desktop entry again right before removing it. If it no longer matches the backup, it stays in place and `mms prune` reports it as failed and exits 1. Entries removed through `claude mcp remove` have no such check.

`mms prune` does not remove STM's own registration when it recognizes it; an STM behind a wrapper such as `uv run python -m memtomem_stm` can still be removed, so check `--dry-run` first. The upstream [CLI documentation](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#prune) gives the rules for which entries match.

### `mms eject <name>`

This reverses `prune`. It restores each imported server to its original MCP client configuration. STM removes its own entry only after verifying the restore. You can specify several servers at once.

```bash
mms eject filesystem                 # restore to host config, then remove the STM entry
mms eject filesystem github          # several at once
mms eject filesystem --dry-run       # preview what would be restored
mms eject filesystem --keep          # restore to host but keep the STM entry (dual registration)
mms eject filesystem --yes           # non-interactive — skip the confirm prompt
```

It writes the verbatim host entry captured at import time (the provenance) back where it came from, verifies the restore against the host config, and only then removes the STM entry. If any step fails, the server stays registered in at least one place — in the worst case the server is registered twice, but it never disappears.

Restores through `claude mcp add-json` (the `claude-user` and `claude-project` targets) check the entry's `env` and `headers` with the same secret classifier as [`mms import`](#mms-import), because those values would appear on the `claude` argv. On a TTY each such entry asks for confirmation; a non-TTY run, `--json` included, needs `--allow-argv-secrets`, and `--yes` never bypasses the gate.

Since 0.7.10 the classifier catches more values, so an eject script that passed before may now need the flag. A failed restore prints a manual restore command that embeds the full payload, secrets included, in stderr and in `--json` `failed[].hint`; treat that output like the host config itself.

`eject` refuses, even with `--force`, when the target host config is unreadable or malformed, or when a Claude Code project entry was recorded in a linked worktree, a submodule or behind a symlinked `.git`. A Claude Code target also refuses when STM cannot tell which config file Claude Code reads ([host discovery](#host-discovery)). In those cases, restore the entry manually from `upstream_servers.<name>.origin.original` in `stm_proxy.json`.

Without a captured original, `eject` builds the client entry from the STM entry. It refuses a stdio entry whose `command` is not a string; correct that field in `stm_proxy.json` first.

| Flag | Description |
|------|-------------|
| `--to TARGET` | Restore target for entries without a recorded origin (`claude-user` / `claude-project[:PATH]` / `mcp-json[:PATH]` / `claude-desktop`). Entries with a recorded origin ignore this |
| `--keep` | Restore to the host but keep the STM entry (dual registration) |
| `--force` | Overwrite a same-name host entry whose identity differs |
| `--allow-argv-secrets` | Permit `claude mcp add-json` restores whose `env` or `headers` carry secret-classified values (argv is visible in the process list); required outside a TTY, and not implied by `--yes` |
| `--accept-schema-loss` | Proceed with STM removal even when the restored host entry does not structurally match the original (default keeps the STM entry and fails). A restore whose verify cannot read the host config, or finds no entry there, keeps the STM entry even with this flag |
| `--dry-run` | Print the plan; no writes |
| `--yes` / `-y` | Skip the confirm prompt (scripts / CI / non-TTY) |

## Surfacing & Hooks

### `mms surfacing <server> [on|off]`

Toggle proactive memory surfacing for a single upstream server. Omit the state argument to print the current value.

```bash
mms surfacing filesystem             # show current state
mms surfacing filesystem off         # disable surfacing for this upstream
mms surfacing filesystem on          # re-enable
```

`surfacing_enabled` is written into the shared proxy config (`stm_proxy.json`). A running proxy hot-reloads it without a restart, and because the flag lives in the shared config rather than per-client env, every MCP client that proxies through this `mms` sees the same scope. See [Proactive Surfacing](/stm/surfacing/) for how surfacing works.

### `mms hook`

Bridge supported host built-in tool calls into STM surfacing. Claude Code and compatible hosts call it as a `PostToolUse` hook: the JSON payload arrives on stdin, and `mms hook` prints hook output that can include `additionalContext` with surfaced memories. Bash output compression is separate, Claude-only and opt-in via `MEMTOMEM_STM_HOOK__COMPRESSION__ENABLED=1`, and it replaces output only when the hook command passes an explicit `--host claude`.

A bare `mms hook` auto-detects the host, cannot tell Claude from Codex, and never replaces output. Since 0.7.10, on a call that auto-detection routes to the Claude adapter and that compression would have attempted (a Bash result that passes every check made before the compressor runs), the hook still passes the output through, but prints a warning to stderr and returns it as a top-level `systemMessage`.

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Read|Grep|Glob|WebFetch|Bash",
        "hooks": [{ "type": "command", "command": "mms hook --host claude" }]
      }
    ]
  }
}
```

`mms hook install --host claude --apply` writes an equivalent handler, whose command passes `--host claude` and explicit daemon, timeout and query-text flags, into Claude Code's user settings (`$CLAUDE_CONFIG_DIR/settings.json`, otherwise `~/.claude/settings.json`), not into project or local settings. Install and uninstall manage only the handlers install writes: a `command` handler at `hooks.PostToolUse[i].hooks[j]`, with no `args` key and no `shell` other than `"bash"`, whose line is exactly `memtomem-stm hook --host claude`, alone or after `uv run --directory <absolute dir>`, followed by nothing or by the setting words in the order install writes them.

Install updates that handler in place and keeps its daemon, timeout and query-text settings; it never reads a setting from an environment prefix or from a handler it does not own. Further handlers it owns are folded into the one it updates, and when they differ in a setting install would carry over, it refuses: a non-zero exit, with or without `--apply`, the config left as it was, and an error naming the handlers' locations and the settings, never their values.

`--daemon` / `--no-daemon` and `--surfacing-timeout` settle a difference in those settings, and `--inherit-runtime-env` folds them into one handler without setting words; otherwise remove all but one by hand. A handler that only looks like STM's hook, such as `mms hook --host claude` or `MEMTOMEM_STM_HOOK__COMPRESSION__ENABLED=1 mms hook`, is left in place by both commands, which print its location, never its text; install adds its own handler beside it, so remove the old one by hand if it should not stay registered.

Install refuses a deadline the hook could not keep, such as `inf` or `nan`. The upstream [CLI documentation](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#install--uninstall--per-host-registration) gives the exact matching rules for every host.

To add `--host claude` to an existing registration, edit it by hand.

The hook always exits 0. If surfacing, the daemon, or compression fails, the host tool output passes through unchanged.

Claude Code saves long Bash output to a file and gives the model a preview. Since 0.8.2, the hook leaves such output unchanged and `mms stats` counts it as `host_persisted`.

| Option | Description |
|---|---|
| `--host HOST` | Host adapter. `auto` (the default) recognizes Cursor and Kimi payloads and a non-empty Codex `turn_id`, and falls back to Claude; an unrecognized or bare value warns and falls back to `auto`. Output replacement needs an explicit `claude`. `mms hook install` and `uninstall` take a required `--host` of `claude`, `codex`, `cursor` or `kimi` |
| `--use-daemon` / `--no-daemon` | Override daemon routing for this invocation |
| `--surfacing-timeout-seconds N` | Override the LTM search deadline, on the daemon route too |
| `--daemon-timeout-seconds N` | Override hook-to-daemon round-trip timeout |
| `--persist-query-text` / `--no-persist-query-text` | Override query-text retention for this portable hook invocation |

Since 0.8.0, these flags override equivalent environment settings, including alternative variable names, keys with different capitalization in JSON, and a `null` block. When a hook starts a daemon, it passes the flags through `MEMTOMEM_STM_HOOK_FLAGS`. Only `mms daemon run --detached` reads that variable. If you omit both `--use-daemon` and `--no-daemon`, the hook follows `hook.use_daemon` (`MEMTOMEM_STM_HOOK__USE_DAEMON`).

`mms hook install` and `mms hook uninstall` use the config file under the host's home variable (`CLAUDE_CONFIG_DIR`, `CODEX_HOME` or `KIMI_CODE_HOME`) when it is an absolute path. STM cannot identify the host’s file if the path is relative, contains a `.` or `..` component, or if `CLAUDE_CONFIG_DIR` or `KIMI_CODE_HOME` is empty. In these cases, the command exits with an error before reading or changing the hook configuration. An empty `CODEX_HOME` means `~/.codex`.

### `mms daemon`

Manage the local surfacing daemon used by `mms hook`. Daemon mode is on by default (`MEMTOMEM_STM_HOOK__USE_DAEMON=1`) and auto-spawns on the first eligible hook call, so manual startup is usually unnecessary.

```bash
mms daemon status                    # show whether the warm daemon is running
mms daemon status --json             # scriptable status
mms daemon start                     # start it explicitly
mms daemon stop                      # stop the daemon for this config
mms daemon stop --all                # also stop daemons under other config fingerprints
mms daemon restart                   # stop this config, then start it once
mms daemon run                       # foreground long-lived server loop
```

The daemon holds one warm LTM MCP session for the active config. Set `MEMTOMEM_STM_HOOK__USE_DAEMON=0` to force the legacy cold in-process hook path for a hook command without a daemon flag (an explicit `--use-daemon` or `--no-daemon` on the command, which `mms hook install` writes unless given `--inherit-runtime-env`, decides instead), or `MEMTOMEM_STM_HOOK__FALLBACK=cold` if you prefer a cold fallback when the daemon is unavailable.

A `busy` or `expired` daemon reply skips surfacing for that call either way. A daemon under a different config fingerprint can belong to a running STM process with a different `MEMTOMEM_STM_*` environment (the MCP-launched server versus your shell or hook), so check `mms daemon status` before stopping it with `--all`.

The hook↔daemon protocol version is part of the daemon fingerprint; it is v9 since 0.7.0. When a release's upgrade notes say the protocol changes, quit the MCP hosts that run STM and run `mms daemon stop` with the old build **before** upgrading: the new build cannot reach a daemon the old one started, and processes that share the pending SQLite store must run the same version.

Upgrading to 0.7.9 keeps protocol v9 but keys the fingerprint with `<data_dir>/stm-discovery.key`, so a daemon an earlier build started is listed as `foreign`: `mms daemon stop` and `restart` no longer reach it and hooks start a new daemon beside it. Stop it with `mms daemon stop --all` on macOS/Linux, or end the listed process on Windows; afterwards the old `stm-daemon-*.json` and `.lock` files can be deleted, but keep `stm-discovery.key`.

0.8.4 changes the fingerprint again, because it includes the new `surfacing.block_style` setting. A daemon that 0.8.3 or earlier started is no longer reached, so restart your MCP hosts and stop the old daemon the same way. With the default settings, the first eligible hook call after the upgrade starts a new daemon and returns no memories itself.

Even when the protocol version does not change, quit MCP hosts and stop old daemons after upgrading so running processes pick up the new code and `-P` launch flags (`mms daemon stop --all` on macOS/Linux; on Windows `--all` does not signal them, so end old daemon processes from Task Manager — and fix any invalid OTLP `endpoint` first since `mms daemon` loads the config). The upstream [Upgrading runbook](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/guides/operations.md#upgrading) has the full sequence.

A daemon pinned with `idle_timeout_seconds=0` never idles out: stop it with `mms daemon stop --all`. On Windows that command cannot terminate it, so end the process from Task Manager instead.

`start`, `stop`, `status` and `restart` accept `--hook-command claude`. The registered hook command's options (`--surfacing-timeout-seconds`, `--[no-]persist-query-text`, …) shape the settings it builds, and two of them enter the daemon fingerprint, so a bare `mms daemon` command run from a shell can address a different daemon than the hook's (a default install writes `--no-persist-query-text`).

With the option, the command applies the options of the STM hook command that `mms hook install --host claude` wrote in Claude Code's user settings, the way the hook does, and a daemon `start` launches receives them too. It acts on the daemon `mms doctor` probes on the hook's daemon route, and `status` reports whether the hook uses the daemon from that command's `--use-daemon` / `--no-daemon` when it has one. No message of such a run suggests `stop --all`, which targets every accepting daemon under `data_dir`, the hook's own included.

It exits 1 without acting when the settings hold no STM hook command that install owns, more than one, or one that may run the hook but could not be read, when the settings cannot be read, and always on Windows, where hook commands are not read. Everything else still comes from the shell's environment, so a hook that Claude Code runs with a different environment, working directory or STM version can still use another daemon.

`mms daemon stop` exits 0 only when every daemon it acted on finished shutting down, none was running, or the record it found was stale. Otherwise it exits 1 with the reason on stderr: for example, the daemon's lifetime lock is still held after a 5-second wait, a pid cannot be signaled, or, on Windows, a daemon that would need the signal fallback is still listening.

`--all` waits up to 10 seconds in total and exits 1 if a daemon listed without a handshake still holds its lock, or its lock cannot be checked, when the wait ends; when `data_dir` exists but cannot be listed it stops none of the foreign daemons and exits 1. An unreadable or malformed `stm-discovery.key` makes `start`, `stop`, `restart`, and `status` exit 1. `mms daemon restart` starts a replacement only after its stop step succeeds.

`mms daemon status` reports this config's daemon as `starting` or `unknown` when there is no handshake but its lifetime lock is held or cannot be checked. `mms daemon status --json` lists daemons running under a different config fingerprint as `foreign` entries.

Each entry carries `fingerprint`, `pid`, `host`, `port`, `idle_shutdown_seconds` and `exits_when_idle`, never the auth token. `exits_when_idle` is `true` for a daemon that shuts down when idle, `false` for one that never does (`idle_shutdown_seconds` is `null`), and `null` when the handshake does not say or holds a value no daemon writes.

Entries also carry `listening` and `lock`. A foreign daemon that holds its lock without a handshake is listed with `handshake_absent: true` and `pid` `null` (`pid=?` in the text output).

With an unreadable key, `status --json` reports `"state": "unknown"` with an `error`, and on a `data_dir` it cannot walk with no key it reports `"unknown"` where earlier builds reported `"stale"`. A foreign daemon whose record cannot be read is listed only while its lock is held or cannot be checked, with `handshake_unreadable: true` and `pid`, `host`, `port`, `idle_shutdown_seconds` and `exits_when_idle` set to `null`.

When `data_dir` exists but cannot be listed, `foreign` is `null` and `foreign_error` names the error class.

The `queue` object, and the `queue:` line of the text output, report `pre_auth_evictions`: the daemon keeps at most 64 connections that have not authenticated yet, and past that it drops the oldest one and counts it here.

## Diagnostics & Tuning

### `mms health`

Probe every registered upstream server and report MCP connectivity status. Output is pretty-printed to match `status` / `list`.

```bash
mms health                           # human-readable
mms health --json                    # scriptable JSON
mms health --timeout 5               # per-server connect timeout (seconds)
mms health --names                   # also flag tools whose proxied name overflows the 64-char MCP limit
```

`--names` is the way to find an upstream tool that silently disappeared after registration because the composed `mcp__<server>__<prefix>__<tool>` name exceeded MCP's 64-character limit.

The servers probed are the file's entries with environment overrides applied (`MEMTOMEM_STM_PROXY` / `MEMTOMEM_STM_PROXY__UPSTREAM_SERVERS…`), the same map `mms doctor` checks. An upstream defined only in the environment is probed and listed in `--json` `servers`, and a field the environment overrides, such as `command`, is probed with the environment's value.

When the runtime configuration or the overlaid map fails validation, `health` probes the servers declared in the file. `upstream_servers` in the file must still be an object: `null` or a list exits 1 before any probe. A single server entry that is not an object, such as `"bad": 7`, is skipped and reported as an invalid config, and `health` exits 0.

`health` also reports the **circuit breaker** state for each upstream. The breaker is enabled by default as of v0.1.32. After 3 consecutive failures, calls to that upstream’s tools immediately return `circuit_open` for about 60s instead of waiting for retries or the deadline. Cached responses remain available and other upstreams are unaffected. To restore the previous retry behavior, set `circuit_max_failures: 0` for that upstream in `stm_proxy.json`.

`health` and `doctor` validate the configuration the way server startup does: an environment that startup rejects, such as `MEMTOMEM_STM_PROXY='[1]'`, reports `config_valid: false` in `health`. Their error text omits rejected values and exception messages, and a few fields are redacted:

- Configuration errors show only their location and type.
- A failed probe reads as its exception type — `ConnectError`, `HTTP 401 (HTTPStatusError)`, `MCPError -32602 (Invalid params)` — instead of the exception text, which could quote a URL, argument or header back. The same applies to `mms add --validate` and import validation. Run the server command or reach the endpoint directly for the underlying message.
- URLs drop their query string and fragment.
- SQLite errors from the feedback or metrics DB read e.g. `DatabaseError (SQLITE_CORRUPT)`.
- A stdio LTM server's launch arguments show as `<command> [args hidden]`. In `--json`, `surfacing.ltm_server.args` holds one `<REDACTED>` per argument, so scripts can still count them; read `MEMTOMEM_STM_SURFACING__LTM_MCP_ARGS` directly for the values.

`--json` also carries `surfacing.runtime_profile_checks`, the same rows `doctor` prints.

### `mms doctor`

Run the status, health, and config checks as one PASS/WARN/FAIL report. The default is passive and never edits state or searches LTM; FAIL exits 1 and WARN-only exits 0.

```bash
mms doctor
mms doctor --json --timeout 5
mms doctor --measure-ltm             # five read-only searches through an already-running daemon
```

Options: `--config`, `--json`, `--timeout`, and `--measure-ltm`. Measurement never starts a missing daemon.

An environment variable that startup rejects FAILs the `config schema` check, so `doctor` exits 1. An informational `surfacing opportunities` check appears when the opportunity log has something to count. Until an upgraded process opens `stm_feedback.db`, `doctor` reports the new table as missing.

Errors are rendered as in [`mms health`](#mms-health). WARN rows also name Codex MCP registrations outside STM (`codex_extra_servers`) and Claude Code plugin servers that bypass STM (`plugin_bypass`); `MMS_NO_HOST_PROBE=1` skips those listings.

Since 0.8.4, `doctor` also finds STM registered under the name `mms`. If a client CLI gives no answer, it says that the registration could not be determined. When a probed stdio server fails, the report shows at most the last 20 lines of its stderr. On the shared-daemon route, it names an LTM command that cannot be found.

Since 0.8.6, the `compression tuning` check looks for tools with enough samples in the metrics database that `mms tune` reads, environment overrides included, and says it was not checked when the runtime configuration is unavailable.

Since 0.7.10 a `hook registration` row (`"id": "hook_registration"` in `--json`) reads the `PostToolUse` handlers in Claude Code's user settings and WARNs, by location and never with command text, when an STM hook command lacks `--host claude`, does not run the hook, or cannot be checked because it is not made of plain words (quotes, `$HOME` or `~`, another launcher; on Windows, every shell-form command). An unreadable settings file is a WARN that names the reason.

The row appears only when the file holds an STM-looking handler or cannot be read, so a setup that passed before can now report WARN; the exit code is unchanged. Its `next:` line is a hand edit, not `mms hook install --apply`: install replaces only a handler in the form it writes and leaves every other STM hook line, such as `mms hook` or `NAME=value mms hook`, in place beside the handler it adds.

A PASS covers the commands the row recognizes only, so a hook behind a wrapper script can be missed. Project, local and managed Claude Code settings are not read.

Since 0.8.0, when Claude Code's user settings hold exactly one handler that `mms hook install` owns and nothing else that may run STM's hook, doctor builds the hook's settings with that command's flags applied, as the hook does: the `ltm server` row then checks the route that build chooses, a new `env overrides` row reports whether the settings build, and the advice can name `mms daemon start --hook-command claude`. Otherwise doctor reads its own environment alone and says why. It reads its own environment, not the host's, so its result can differ from the hook's.

With `--config`, its advice for the standalone daemon says how to run the daemon command with that file (on Windows, by setting `MEMTOMEM_STM_PROXY__CONFIG_PATH` yourself). The upstream [CLI documentation](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#doctor) gives each row's conditions.

### `mms config validate`

Strictly lint the JSON file as written, without environment overlay. Missing files, parse/schema errors, and unknown keys exit non-zero.

```bash
mms config validate
mms config validate --config ./stm_proxy.json --json
```

### `mms stats`

Read persistent compression and surfacing statistics without creating or migrating stores. Compression, progressive delivery and surfacing totals cover the rows still retained, not all time (the cache block is the exception, below): compression rows are trimmed per source (`mcp`, `hook`) toward `proxy.metrics.max_history`, at the value of whichever process trims and in batches, so a source can exceed this config's value; progressive reads and surfacing rows age out after their retention periods.

`mms hook` takes `metrics.db_path` and `metrics.max_history` from its own environment, never from the proxy config file, so to move the hook's rows set `MEMTOMEM_STM_PROXY__METRICS__DB_PATH` in the hook's environment as well; otherwise `--source hook` reads a file the hook does not write.

```bash
mms stats [--config PATH] [--tool TOOL] [--source mcp|hook] [--all-time | --week] [--json]
```

The CLI sees disk-backed metrics only; process-local live counters remain available through the observability MCP tools.

- **Compression measurement:** compression statistics measure the initial response text before surfacing, and exclude follow-up `stm_proxy_read_more` reads.
  - When an explicit `progressive` response is chunked, its row records the first chunk plus footer, so saved percentages rise for those tools.
  - `mms stats` warns about successful MCP rows recorded before this accounting.
  - The `--json` summary adds `initial_response_calls`, `unclassified_mcp_calls` and a `measurement` description.
  - A `Context query supplied on N of M observed live MCP responses` line counts, among the retained live MCP rows whose query origin was recorded (M), how many carried a `_context_query` argument from the agent (N). It is absent when M is zero, with `--source hook`, and with `--all-time` (`--json`: `compression.context_query`).
  - Calls that used the experimental [structured delivery](/stm/compression/#structured-chunk-delivery) are counted on a separate `Structured delivery:` line (calls, serialized base characters, measured MCP bytes; `--json`: `compression.structured_delivery`) and stay out of the saved ratio.
- **`--all-time`:** switches the compression, progressive delivery and surfacing blocks to all-time totals; surfacing faults keep their 7-day window. `--json` names each block's scope in `compression_scope`, `progressive_scope` and `surfacing_scope` (`retained` or `all_time`).

  All-time progressive delivery and surfacing totals combine retained rows with aggregates introduced in 0.8.0. Earlier purges are missing from these totals. If a block has no aggregate or the aggregate fails validation, the report omits its all-time total. The hook status counts fall back to retained rows when their rollup cannot be trusted (the text output then marks them `(retained rows)`); the [upstream CLI documentation](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats) gives the conditions.

  All-time compression totals include the retained rows plus a `proxy_metrics_daily` table that keeps daily aggregates (per day, source, server and tool) of every deleted row. The table is installed the first time a 0.7.7 or later metrics writer (the MCP server, `mms hook` or `mms tune`) opens the metrics database; rows trimmed before that cannot be recovered, and an **Incomplete before** line reports when and how many.

  The first time a 0.7.10 or later writer opens the database, it also adds a `hook_compression_status` column to `proxy_metrics` and a second never-pruned table, `proxy_metrics_hook_status_daily`, which keeps the hook status of trimmed rows; an older STM sharing the file keeps writing rows that read as `not recorded`.
- **`--week`:** replaces the report with a per-tool summary of today and the previous six days in UTC. For each proxied MCP tool, it lists the call count, the initial text characters saved, upstream calls avoided by the cache, and `read_more` / `select_chunks` follow-ups, then `mms hook` observations per tool. `--tool` and `--source` filter it; combining it with `--all-time` is a usage error. Saved characters count initial responses only, and only from calls whose accounting supports it, so they can cover fewer calls than the call count. A figure STM cannot compute reads `n/a` (`null` in `--json`), which is not zero.

  If there is no MCP activity, configure an upstream with `mms add --import` if needed. Make a read-only call through STM and run the report again. `--json` prints its own document (`start_utc`, `through_utc`, `mcp`, `hook`, `available`, `errors`, and the config status and filters). The upstream [CLI documentation](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats) gives each field and when it is `n/a`.
- **Cache:** The `Proxy / Cache` block reports response-cache lookups (hits, misses, and unstorable results), the hit rate for storable lookups, and the number of characters served from cache. The daily table `proxy_cache_daily` retains all data collected since a writer running 0.7.11 or later created it. It reports `Not collecting` when `proxy.enabled`, `proxy.cache.enabled` or `proxy.metrics.enabled` is false. `--source hook` omits the block, since only proxied tools are cached. `--json`: `cache`. When no recorded lookup could be stored, the hit rate reads `n/a (no storable lookups)`.
- **Resetting the compression history:** This clears only compression history. Cache, progressive delivery, and surfacing history remain intact (see the upstream [CLI documentation](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats) for those tables). Delete the rows of both tables in one transaction, `proxy_metrics` first: `BEGIN IMMEDIATE; DELETE FROM proxy_metrics; DELETE FROM proxy_metrics_daily; COMMIT;`. The other order refills the daily table from the rows being deleted, and the transaction keeps another process from writing between the two statements.

  Deleting a `proxy_metrics_daily` row also deletes the hook status rows of the same day, server and tool through a third trigger, so the same statements reset `proxy_metrics_hook_status_daily` while that trigger is in place. Do not `DROP` either daily table while a trigger still writes to it. Otherwise every trim fails with `no such table` and rolls back the write that triggered it, and startup reconciliation fails too.
- **Per-source lines:** when rows from both proxied MCP tools and `mms hook` are present, the compression block prints an `mcp` line and a `hook` line under the aggregate, each with its own saved ratio; a source with no text characters, such as one whose rows are all structured deliveries, shows `no text ratio` instead. The `--json` output includes these lines in `compression_by_source`, which is `null` when `--source` is given.

  Since 0.7.10, `mms hook` records the host in the row's `server` as `builtin:<host>` (`builtin:claude`, `builtin:codex`, …); rows written before the upgrade stay under `builtin`, so one tool can show both, and a query on `server = 'builtin'` no longer matches new hook rows.

  The report breaks down the `hook` line by host when host details are available. A host that cannot replace output (Codex, Cursor, Kimi) is marked `measured only`. Rows without a host are grouped as `(host not recorded)`, and each host that can replace output gets a `status:` line counting its rows by the compression stage's decision (for example `compressed`, `below_threshold`, or `replacement_not_requested` for a registration without `--host claude`). Since 0.8.5, each count is followed by the original characters of its calls, as in `(N chars)`. `--json` adds `hook_by_host` and `hook_status`. The per-tool table's server column is 14 characters wide.
- **Progressive delivery:** this block compares the characters produced for paged responses with the characters delivered to the agent. Every recorded read counts, so rereads can push the ratio above 100%. It is filtered by `--tool` but not by `--source`, ends with the oldest retained row unless `--all-time` is given, and appears in `--json` as `progressive`.
- **Config status:** the `Config :` line of the ordinary report, and `config_status` in either `--json` document, read `ok`, `missing`, `invalid`, or `env_rejected` under a rejected `MEMTOMEM_STM_PROXY` block (see [`config_env_rejected`](#--json-failure-documents)).
- **Invalid config file:** `mms stats` uses the server configuration derived from the environment. If an environment variable specifies a different database, the command reads that database. The `Enabled` and `Servers` lines (`enabled` and `servers` in `--json`) also reflect the environment.
- **Error counts:** `lock_timeout` and `internal_error` rows recorded by the proxy's own call path count as errors. Rows recorded before the upgrade are not rewritten.
- **Surfacing:**
  - Only shown events count as surfacings.
  - Withheld (holdout) calls appear on a separate `withheld (holdout)` line, and the opportunity log on an `opportunities` line. Each line appears only when there is something to count.
- **Characters added by surfacing:** `surfacing added` lines show the characters that surfaced memories added to MCP calls, cache hits and hook calls (0.8.4). Calls recorded before the upgrade have no value. `--json`: `mcp_surfacing`, `hook_surfacing`, and `surfacing` in `cache`.
- **Per-tool rows:** the table and `by_tool` group rows by server and tool across both sources, so a hook tool appears once per host label. Since 0.8.5, an MCP row that saved nothing is followed by a `strategy:` line with the strategies recorded for its calls (`--json`: `mcp_strategies`).
- **Per-tool `tuner_calls`:** in retained-mode `--json`, a tool's `calls` counts every matching row and `tuner_calls` counts the rows the auto-tuner uses. Rows annotated as metadata bypass are dropped from the tuner's profiles, so they are left out of `tuner_calls`. A database without the `compression_strategy` column counts every row. All-time `by_tool` entries have no `tuner_calls`.
- **Unknown values:** a rating or surfacing decision outside STM's own vocabulary is counted under `other`.
- **`--json` errors:** a store error in a block's `error` field (`compression`, `progressive`, `surfacing`, `cache`; with `--week`, the `errors` object) reads as its type, e.g. `DatabaseError (SQLITE_CORRUPT)`.

### `mms tune`

Preview or apply per-tool compression recommendations derived from the existing metrics and feedback stores.

```bash
mms tune [--config PATH] [--since-hours 24] [--tool TOOL] [--json]
mms tune --apply [--yes]
```

Preview is the default. `--apply` takes a timestamped backup and writes accepted `tool_overrides` under the config lock; the running proxy hot-reloads them. Unlike `mms stats`, tune may run idempotent schema migrations on stores that already exist.

`--since-hours` must be greater than 0. Use `inf` to read all retained rows; `--json` then gives `since_hours` as `null`. Since 0.8.6, zero, a negative number and `nan` are a usage error (exit 2).

An empty filter such as `--tool ""` matches no tools; omit `--tool` to analyze all of them. In particular, `mms tune --apply --yes --tool ""` writes no overrides.

A tool whose strategy, resolved from the current configuration, is `none` gets no `max_result_chars` recommendation, because that path does not read the budget. An explicit `progressive` tool gets one only under the experimental [structured delivery](/stm/compression/#structured-chunk-delivery) (`delivery_format: "structured"`), where the budget caps each serialized frame: a raise, from `missing_example` feedback. Such a raise is suggested only when it exceeds the current budget, which it shows as `current`, and a tool whose dominant feedback over three or more reports is `missing_example` gets no cut.

A tool that inherits a server token budget under `token_estimation_mode: "unicode"` gets no budget suggestion. Ratio-based advice reads only rows recorded with the current accounting, so a tool with only older rows gets none until new calls accumulate.

### `mms selection replay`

Replay sanitized selection telemetry and evaluate deterministic risk penalties. Recommendations are previews and never update proxy config. A `--dataset` whose decoded text matches STM's sensitive-content patterns is refused (`dataset matched sensitive-content patterns`, exit 1).

```bash
mms selection replay [--config PATH] [--log FILE] [--dataset FILE]
                     [--active-only] [--no-telemetry]
                     [--output-dir DIR] [--json]
```

### `mms selection feedback`

Record an operator correction for selection telemetry; this writes feedback, not proxy configuration.

```bash
mms selection feedback --selection-id SELECTION_ID --operator-override --yes
mms selection feedback --last --user-corrected --yes
```

Filters and output options: `--config`, `--log`, `--active-only`, `--server`, `--tool`, `--json`. Explicit negative flags are `--no-operator-override` and `--no-user-corrected`.

<a id="project-management-w1"></a>

## Projects & Hosts

Use `.mms/project.toml` to select which MCP servers are active in each directory. For example, enable the GitHub server in a work repository and the filesystem server in personal projects. STM indexes these markers in `~/.mms/projects.toml` so the same selection applies wherever you run `mms`.

### `mms project init [PATH]`

Create `<path>/.mms/project.toml` and add it to the projects index. Defaults to cwd.

```bash
mms project init                     # create .mms/project.toml in cwd
mms project init ~/work/billing      # create in another directory
mms project init --name acme         # override directory-basename name
mms project init --force             # overwrite an existing marker
```

### `mms project show [NAME]`

Show the detected (or named) project's enabled MCP list and marker path.

```bash
mms project show
mms project show acme
mms project show --json
```

When an initialized project has no enabled MCP, the text output adds a hint to run `mms project enable <mcp>` inside the project. An unknown `NAME` fails with a pointer to `mms project list`.

### `mms project list`

List indexed projects. The current cwd's project is marked with `*`.

```bash
mms project list
mms project list --json
mms project list --prune             # drop entries with missing markers or non-directory roots
```

If any indexed project's config is corrupt, `--prune` aborts and leaves the index unchanged.

### `mms project enable / disable <mcps...>`

Add or remove MCP names from a project's `mcp.enabled` list. Target is auto-detected from cwd; pass `--project <name>` to override.

```bash
mms project enable filesystem github
mms project disable github
mms project enable filesystem --project acme
```

`enable` only accepts MCPs that are already in the registry — it fails with a clear error when the registry is empty. `disable` works regardless of registry state.

### `mms project route`

Preview or add the detected project's enabled registry MCPs to the STM config.

```bash
mms project route
mms project route --project acme --config ~/.memtomem/stm_proxy.json --apply
mms project route --json
```

Options are `--project`, `--config`, `--apply`, and `--json`. Routing is additive: existing entries remain, conflicts are reported and skipped, and source host configs are never pruned.

<a id="importing-host-configs-w1"></a>

### `mms import`

Discover MCP definitions in host MCP clients (Claude Code, Claude Desktop, Cursor, …) and copy them into `~/.mms/registry.toml`. Project management uses this registry. To import servers into the proxy configuration, use [`mms add --from-clients`](#bulk-import-from-mcp-clients). **`--plan` is the default**. Pass `--apply` to save the changes.

```bash
mms import --plan                    # default: show what would be imported (secrets redacted)
mms import --apply                   # write to the registry
mms import --from claude-code --plan # restrict source (claude-code / cursor / codex / claude-desktop / all)
mms import --plan --show-imported    # reveal secret values in the plan output (use carefully)
mms import --apply --allow-project-configs  # also register entries from project config files
```

`--apply` refuses new entries discovered in project config files under the current directory (`<cwd>/.mcp.json`, `<cwd>/.cursor/mcp.json`, or a trusted Codex project's `<cwd>/.codex/config.toml`) unless `--allow-project-configs` is given, because a repository checkout can ship those files. One such entry refuses the whole apply before anything is written. `--plan` only prints a warning that `--apply` will need the flag. `mms import --help` ends with examples and two notes: the command writes `~/.mms/registry.toml`, not the proxy config `mms add` writes, and `--apply` needs `--allow-project-configs` for project config entries.

First import wins: identical names with different definitions are flagged as conflicts and skipped; identical definitions are left unchanged.

`mms import` and `mms host sync` do not add entries for STM or its LTM server, including Windows launchers such as `mms.exe` since 0.8.6. One that is already in the registry stays.

`--plan` shows each secret-classified `env` value as `<REDACTED>` with the reason. A value is classified by its key (`*TOKEN*`, `*KEY*`, `*SECRET*`, `*PASSWORD*`, `*PASS*`, `*AUTH*`, `*CREDENTIAL*`, `*API_KEY*`, and since 0.7.10 `*COOKIE*`, `*BEARER*`, `*DSN*`), by its form (since 0.7.10 a URL with a password, a JWT, a recognized provider token also behind `Bearer `, a PEM private-key header, or a `password=` / `api_key=` label), or as a long base64- or hex-like string.

`mms host sync` and `mms eject` use the same classifier. A host config source that `mms import` did not inspect is named in a `Note:` line on stderr, and an empty result says how many sources were not inspected.

### `mms gateway`

Inspect and configure the optional Toolgraph policy source.

```bash
mms gateway status [--config PATH] [--json]
mms gateway mode strict|review|explore [--config PATH] [--bundle PATH] [--apply|--dry-run]
mms gateway explain server::tool [--config PATH] [--json]
```

`mode` previews by default. `--apply` enables the bundle source and atomically aligns the Toolgraph query profile with STM exposure; `explain` reports one bundle decision.

`status` and `explain` apply the `MEMTOMEM_STM_*` environment over the file, as the server does at startup, but report a file that fails schema validation as `config_invalid` where the server can still start from the environment and defaults; their `--json` documents name the gateway fields the environment set (`env_overrides`). `mode` warns on stderr when the environment overrides a field it shows or writes, and after `--apply` it warns about bundle-path and profile problems that would keep a server from using the bundle: under `strict`, a server with the proxy enabled then refuses to start. On macOS and Linux, `status` also warns when another user could replace the bundle file (`provenance_warnings` in `--json`, 0.8.1).

The upstream [gateway CLI reference](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/reference/cli-gateway.md) gives each result and its conditions.

### `mms host`

Inspect and reconcile the host MCP configurations that feed the project registry.

```bash
mms host scan [--from claude-code|cursor|codex|claude-desktop|all] [--json]
mms host status [--json]
mms host sync [--plan|--apply] [--json] [--yes] [--force] [--allow-project-configs]
```

`scan` lists what it finds on the hosts without changing anything. If `--from` selects one host and the scan finds nothing, the output suggests running it again without `--from` to check all hosts. `status` compares the registry with the host configurations. `sync` previews by default, adds new entries, removes entries absent from every host, and backfills sidecar baselines.

STM keeps a registry entry and marks it `not_inspected` if it cannot identify the active Claude Code configuration or project entry, or if that file or `<cwd>/.mcp.json` exists but cannot be read as a JSON object. This applies to entries whose baseline came from that source, even if another host has an entry with the same name. `status --json` gives such a row a `reason` and counts it in `summary.not_inspected`, `scan --json` lists the skipped sources under `not_inspected`, and `sync --json` carries them in `plan.not_inspected` and `summary.not_inspected`.

To accept host configuration changes, use `--apply --force` (`--force` alone only previews); mutating JSON runs require `--yes`.

Since 0.7.9 drift hashes are `hmac-sha256:<16-hex>` under `~/.mms/import_state.toml.key`: until the first `--apply` that writes creates the key, `current_hash` is `null`, and that write moves `~/.mms/import_state.toml` to `schema_version = 2`, which 0.7.8 cannot read (to go back, delete the file and run `mms host sync --apply` with the older build).

If the key is lost or replaced, the rows it stamped read `no_baseline` until `--apply` stamps them again; an unreadable or malformed key makes `host status`, `host sync`, and a writing `--apply` exit 1. A missing key is created with a hard link, so on a filesystem without hard links a `mms host sync --apply` or `mms import --apply` that has to create it exits 1 before writing.

`--allow-project-configs` explicitly acknowledges project-local discoveries. The `--plan` preview shows the secret-classified `env` values of entries it would add as `<REDACTED>` (see [`mms import`](#mms-import)); `host sync` has no `--show-imported`, so inspect those values with `mms import --plan --show-imported` before `--apply`.

## Operational statistics

To inspect proxy, surfacing, selection, and compression behavior at runtime, STM ships eight observability actions on a single `stm_admin` tool (`proxy_stats`, `proxy_cache_clear`, `proxy_health`, `surfacing_stats`, `selection_stats`, `compression_stats`, `progressive_stats`, `tuning_recommendations`). `stm_admin` is hidden from `tools/list` by default; set `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS=true` to advertise it. See [MCP Tools](/stm/mcp-tools/).

## Running the proxy server

The proxy server accepts `memtomem-stm`, `memtomem-stm-proxy`, or a bare `mms` command over piped stdio. You normally do not launch it by hand: a registered MCP client spawns it. A bare interactive `mms` invocation displays CLI help instead.

## `--json` failure documents

Many `--json` commands, such as `add`, `remove`, `prune`, `eject`, `list`, `status`, `health`, `tune`, `gateway` and `project route`, report an operational failure as one JSON document on stdout, while the human-readable error still goes to stderr. The upstream CLI documentation lists exactly which commands and failure paths use it.

```json
{"action": "add", "ok": false, "error": "<code>", "message": "...", "path": "..."}
```

`error` holds a stable identifier, and some commands add fields such as `path` or `stores`. An operational failure exits 1; a refused consent (`confirmation_required`, `project_config_ack_required`) exits 2.

| Family | Codes | When |
|---|---|---|
| Config read | `config_unreadable`, `config_invalid` | The file cannot be read / it is not UTF-8, JSON, or a JSON object, or fails validation |
| Config write | `config_lock_timeout`, `config_lock_unavailable`, `config_write_failed` | The write lock timed out / the lock file cannot be created or opened / the pre-apply backup or atomic replace failed, or the config holds a [number STM cannot write](#numbers-stm-cannot-write) (that write leaves the file as it was, but a command that saves more than once may already have applied an earlier save) |
| Rejected environment | `config_env_rejected` | A bare `MEMTOMEM_STM_PROXY` block that is not valid JSON, is not an object or `null`, or is nested too deeply is rejected, and the server refuses to start under it. Commands that write the proxy config refuse too, with or without `--config`, and `mms tune` refuses its preview; the upstream CLI documentation lists the exceptions |
| Claude Code config file | `config_path_is_claude_config` | A command that writes the proxy config refuses a `--config` path that is one of Claude Code's own config files, such as `~/.claude.json` (0.8.1). Use another path |
| `~/.mms` state (`mms host`, `mms project`, `mms import`) | `mms_lock_timeout`, `mms_lock_unavailable`, `mms_state_write_failed`, `mms_schema_mismatch`, `mms_state_invalid` | The state lock timed out or is unavailable / a write failed / the schema version does not match / a state file is corrupt |
| Metrics store (`mms tune`) | `store_invalid` | SQLite cannot open or read the metrics or feedback database file (listed in `stores`) |

For the command-specific codes of `add`, `gateway explain`, `project route`, `selection feedback` and others, see the upstream [CLI documentation](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md).

These cases do not use the envelope:

- A malformed invocation (unknown flag, missing argument) prints Click's usage error on stderr, exits 2, and leaves stdout empty. Commands that modify configuration check the write lock and the environment first. If the lock is busy or the `MEMTOMEM_STM_PROXY` block is rejected, the command reports that error and exits with code 1. For example, `mms tune --json --apply`, normally a usage error, then exits 1 with a plain stderr error and an empty stdout, while `mms add --from-clients --json` prints the `config_env_rejected` envelope.
- `mms doctor --json` and `mms config validate --json` print their own result documents (`status` with `checks`, and `status` with `errors`), also on failure.
- `mms list`, `mms status` and `mms health` print only `{"error": "config_not_found", "path": ...}` when the config file is missing, and exit 0.
- `mms tune --json` is preview-only and keeps config-lock failures as plain text.
- `mms init` and `mms register` print a result document with `config_path`, `servers` and `client`; when setup itself fails, its `error` holds `setup_failed` or a write-failure code. `mms init` takes the config write lock before setup starts, so a lock failure there (`config_lock_timeout`, `config_lock_unavailable`) uses the standard envelope instead.
- `mms stats --json` reports store errors in each block's `error` field (`compression`, `progressive`, `surfacing`, and `cache`, which is `null` under `--source hook`), described under [`mms stats`](#mms-stats); with `--week`, in its `errors` object, keyed by table.

## Output encoding

Since 0.8.6, output changes on a stdout that is not UTF-8, such as a cp1252 or cp949 redirect on Windows:

- **`--json` documents** use ASCII only. Non-ASCII characters are written as `\uXXXX` escapes, and the document parses to the same value.
- **Text output** escapes only the characters that the encoding lacks. On a stdout that reports ASCII, it is written in UTF-8 instead.
- **Commands printed for you to copy** are not escaped, because an escaped path or name would point to another file or server. When the encoding cannot carry one, `# copy/paste hint unavailable: …` is printed instead. Commands on stderr follow the same rule.

Set `PYTHONUTF8=1` to keep UTF-8 output, unless `PYTHONIOENCODING` names another encoding.

## Example Workflow

```bash
# 1. First-time setup — registers one upstream + your MCP client in one go
mms init --demo --client auto

# 2. Add more upstreams (manually, or bulk-import from existing client configs)
mms add filesystem --command filesystem-server --prefix fs --validate
mms add --from-clients

# 3. Verify connectivity
mms status
mms health

# 4. (Optional) turn off surfacing for one upstream
mms surfacing filesystem off

# 5. (Optional) back out — restore an upstream to its original host config
mms eject filesystem

# 6. (Optional) re-register with Claude Code after reinstalling the client
mms register --client claude
```

Your MCP client now connects to `memtomem-stm` instead of each individual upstream. All upstream tools are available through the proxy, with automatic memory surfacing, response compression, and progressive delivery. With the default settings, surfacing does not attach ordinary keyword hits from a Minimal-preset store; see [score filtering](/stm/surfacing/#relevance-gating).

> See [Installation](/guides/installation/) for setup details, and [Proactive Surfacing](/stm/surfacing/) for how surfacing works.

## Complete option index by command

Public long options from the pinned source. Short aliases and the common `--help` flag are omitted. Use each command’s `--help` for arguments, defaults, and constraints.

| Command | Options |
|---|---|
| `mms` | `--version` |
| `mms add` | `--all`, `--allow-project-configs`, `--args`, `--command`, `--compression`, `--config`, `--env`, `--from-clients`, `--header`, `--import`, `--json`, `--max-chars`, `--prefix`, `--prune`, `--save-unverified`, `--select`, `--timeout`, `--transport`, `--url`, `--validate` |
| `mms config` | — |
| `mms config validate` | `--config`, `--json` |
| `mms daemon` | — |
| `mms daemon restart` | `--hook-command` |
| `mms daemon run` | `--detached`, `--foreground` |
| `mms daemon start` | `--hook-command` |
| `mms daemon status` | `--hook-command`, `--json` |
| `mms daemon stop` | `--all`, `--hook-command` |
| `mms doctor` | `--config`, `--json`, `--measure-ltm`, `--timeout` |
| `mms eject` | `--accept-schema-loss`, `--allow-argv-secrets`, `--config`, `--dry-run`, `--force`, `--json`, `--keep`, `--to`, `--yes` |
| `mms gateway` | — |
| `mms gateway explain` | `--config`, `--json` |
| `mms gateway mode` | `--apply`, `--bundle`, `--config`, `--dry-run` |
| `mms gateway status` | `--config`, `--json` |
| `mms health` | `--config`, `--json`, `--names`, `--timeout` |
| `mms hook` | `--daemon-timeout-seconds`, `--host`, `--no-daemon`, `--no-persist-query-text`, `--persist-query-text`, `--surfacing-timeout-seconds`, `--use-daemon` |
| `mms hook install` | `--apply`, `--daemon`, `--host`, `--inherit-runtime-env`, `--no-daemon`, `--surfacing-timeout` |
| `mms hook uninstall` | `--apply`, `--host` |
| `mms host` | — |
| `mms host scan` | `--from`, `--json` |
| `mms host status` | `--json` |
| `mms host sync` | `--allow-project-configs`, `--apply`, `--force`, `--json`, `--plan`, `--yes` |
| `mms import` | `--allow-project-configs`, `--apply`, `--from`, `--plan`, `--show-imported` |
| `mms init` | `--allow-project-configs`, `--client`, `--config`, `--demo`, `--freshness`, `--json`, `--lang`, `--mcp`, `--no-validate`, `--prune-originals`, `--replace-registration`, `--resume`, `--save-unverified` |
| `mms list` | `--config`, `--json` |
| `mms project` | — |
| `mms project disable` | `--project` |
| `mms project enable` | `--project` |
| `mms project init` | `--force`, `--name` |
| `mms project list` | `--json`, `--prune` |
| `mms project route` | `--apply`, `--config`, `--json`, `--project` |
| `mms project show` | `--json` |
| `mms prune` | `--all`, `--config`, `--dry-run`, `--json`, `--yes` |
| `mms register` | `--client`, `--config`, `--json`, `--mcp`, `--replace-registration` |
| `mms remove` | `--config`, `--json`, `--yes` |
| `mms selection` | — |
| `mms selection feedback` | `--active-only`, `--config`, `--json`, `--last`, `--log`, `--no-operator-override`, `--no-user-corrected`, `--operator-override`, `--selection-id`, `--server`, `--tool`, `--user-corrected`, `--yes` |
| `mms selection replay` | `--active-only`, `--config`, `--dataset`, `--json`, `--log`, `--no-telemetry`, `--output-dir` |
| `mms stats` | `--all-time`, `--config`, `--json`, `--source`, `--tool`, `--week` |
| `mms status` | `--config`, `--json` |
| `mms surfacing` | `--config` |
| `mms try` | — |
| `mms tune` | `--apply`, `--config`, `--json`, `--since-hours`, `--tool`, `--yes` |
| `mms version` | — |
