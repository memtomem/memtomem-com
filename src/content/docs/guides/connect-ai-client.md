---
title: Connect an AI Client
description: Connect Claude Code, Codex CLI, Cursor, Windsurf, Claude Desktop, Gemini CLI, Kimi Code, OpenCode, Hermes Agent, or Antigravity to memtomem.
---

**Estimated time:** 5–10 minutes

**Goal:** connect one client, call `mem_status`, and confirm it uses the same database as the CLI.

## Before You Connect

Complete [Quick Start](/guides/quickstart/), then run:

```bash
mm status
```

Keep the displayed database path. You will compare it with the client result.

### Connect Every Agent at Once

[`mm setup`](/ltm/cli/#mm-setup) (0.8.1) connects each of these agents that it finds on your computer: Claude Code, Codex CLI, Cursor, Antigravity CLI, OpenCode, Kimi Code, Hermes Agent, and OpenClaw. Before that, it indexes your configured memory folders again.

```bash
mm setup
```

It prints one line per agent:

- `connected` or `already connected`: skip the install commands below, start a new session in the agent, and go to [Verify the Connection](#verify-the-connection).
- `tools only`: the plugin could not be installed, so the agent has the memory tools but not the workflow skills.
- `failed`: the line says how to fix it.
- `not installed`: setup did not find this agent.

To disconnect, run `mm setup --undo`. It removes the entries that setup wrote to settings files, except entries that were edited since. For an agent connected through its own command, it prints the command for you to run.

### Connect One Client

Manual MCP-only entries use the `memtomem-server` command. `memtomem` and `mm` are terminal CLIs and must not be used as MCP server commands. Official plugins may supply their own pinned launch command.

The manual entries for Claude Code, Codex CLI, OpenCode, Kimi Code, and Antigravity CLI set `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`. This makes the tool available to the [`harvest` workflow](/ltm/project-workflows/#harvest) outside `topic` mode.

The server reads this environment variable at launch, before loading settings from `~/.memtomem/config.json`. Setting it in that file has no effect. Other manual entries omit it. The [Cursor plugin](#cursor-plugin) already sets it for its bundled server.

Pick **one** client below. If that client already has both a plugin and a manual MCP entry, use its matching rule instead of assuming that one copy is always removed:

| Client | How entries are matched | Result |
|---|---|---|
| Claude Code | exact command and arguments | the same signature runs one server; a different signature runs both |
| Codex CLI | server name | manual `memtomem` wins; a different name runs both |
| OpenCode | `mcp` key | manual `mcp.memtomem` wins; a different key runs both |
| Hermes Agent | server name | manual `mcp_servers.memtomem` wins; a different name runs both |
| Antigravity CLI | server name | the plugin's server is named `memtomem_memtomem`, so a manual `memtomem` entry never matches it and both run |
| Cursor | not matched | the plugin adds its own server beside a manual `memtomem` entry, and both run |

## Claude Code

The official plugin is the recommended path. The plugin released with Core 0.8.1 is version 0.5.58 and bundles Core 0.8.1:

```text
/plugin marketplace add memtomem/memtomem
/plugin install memtomem@memtomem
/reload-plugins
```

If `/reload-plugins` is unavailable, start a new Claude Code session. Then run:

```text
/memtomem:status
/memtomem:remember Remember this confirmed decision: release smoke tests run before cutover.
/memtomem:search release smoke tests
```

The status should show the same database path as `mm status`, and search should return the saved sentence with a source path.

If you previously registered a manual server, run `/mcp` before continuing. Claude Code 2.1.218 matches the exact command and arguments; environment variables are not compared. The plugin signature is:

```text
uvx --python 3.12 --from memtomem[onnx]==0.8.1 memtomem-server
```

With that same signature, the manual registration wins and only one server runs under `mcp__memtomem__mem_*`. The bare `memtomem-server` entries below have a different signature, so both servers run and tools appear under both `mcp__memtomem__mem_*` and `mcp__plugin_memtomem_memtomem__mem_*`.

`/memtomem:setup` reports this doubled namespace and shows the available remedies, but it never removes a registration automatically. Choose the setup you want:

- **Keep the plugin (recommended):** remove the manual entry with `claude mcp remove memtomem`. Add `-s user` when removing a user-scope entry; remove the project entry from `.mcp.json`.
- **Keep only the manual server:** run `/plugin uninstall memtomem@memtomem`.
- **Keep the plugin commands with the manual server:** keep the plugin installed and register the manual entry with the exact plugin signature. For example:

  ```bash
  claude mcp add memtomem -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage -- uvx --python 3.12 --from "memtomem[onnx]==0.8.1" memtomem-server
  ```

  The manual entry takes precedence and runs with its own environment, so it needs the variable for the plugin's `harvest` workflow outside `topic` mode.

  Alternatively, keep your existing manual entry and suppress the plugin's bundled server instead: preview with `mm doctor --mcp-client claude --reconcile keep-manual`, close every Claude session, then rerun it with `--apply`. Updating or reinstalling the plugin can restore its bundled server, so run `mm doctor --mcp-client claude` again afterwards. See [`mm doctor`](/ltm/cli/#additional-diagnostics-and-review) for the backup and exit codes. If you installed the plugin from a local directory marketplace, `mm doctor` cannot inspect it and refuses `--reconcile`; remove the duplicate yourself and check `claude mcp list`.

  The plugins start the server without the `korean` extra. If your store uses the `kiwipiepy` tokenizer, follow [Korean keyword search with agent plugins](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/korean-keyword-search.md).

For MCP-only setup without the plugin's commands and skills, choose one Claude Code registration scope:

| Scope | Command | Visibility |
|---|---|---|
| Local | `claude mcp add memtomem -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage -- memtomem-server` | current project and user |
| User | `claude mcp add memtomem -s user -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage -- memtomem-server` | every project for this user |
| Project | commit a project-root `.mcp.json` | teammates after trust approval |

`-e` must come before the `--`: everything after it is the server's command.

```json
{
  "mcpServers": {
    "memtomem": {
      "command": "memtomem-server",
      "args": [],
      "env": {"MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}
    }
  }
}
```

### Optional Automation Plugin

`memtomem-automation` is a separate, opt-in Claude Code plugin for users who want memory retrieved and files indexed without asking. Install it after the base plugin. The release that ships with Core 0.8.1 is version 0.3.34:

```text
/plugin install memtomem-automation@memtomem
```

Its hooks run through `uv` and call the `mm` CLI, so both must be on the `PATH` Claude Code runs hooks with. The hook dispatcher runs on the first Python uv finds, which may be an older system Python; it needs Python 3.8 or newer, while `mm` itself needs 3.12. The hooks do the following:

- a prompt longer than 20 characters after trimming is searched with its first 500 characters (`mm search`, top 3), and the result is added to the conversation as context;
- a file that Write or Edit changes is queued for indexing, if its type is supported and it is not under a build, cache or dependency directory;
- the queue is flushed when a response stops.

It does not start or end episodic sessions. To turn it off, uninstall it with `/plugin uninstall memtomem-automation@memtomem`; the base plugin keeps working.

The hooks run only when `mm --version` reports exactly 0.8.1, the release the plugin was reviewed with, and updating the plugins does not upgrade that CLI. After each plugin update, upgrade `mm` too, confirm it, then start a new Claude Code session:

```bash
mm upgrade --version 0.8.1
mm --version
```

`mm upgrade` keeps the extras it detects in your existing `uv tool` installation. Check the `Extras:` line in `mm upgrade --dry-run` first. See [`mm upgrade`](/ltm/cli/#mm-upgrade).

If you haven’t installed memtomem with `uv tool`, run `uv tool install --python 3.12 'memtomem[all]==0.8.1'`. Make sure uv can find or download Python 3.12. See [Quick Start](/guides/quickstart/#1-install). The base package (`memtomem==0.8.1`) lacks the ONNX dependencies required by the English and Korean presets in `mm init`. Without them, indexing fails with a missing dependency error.

If `mm` is missing or has a different version, the hooks skip every prompt and edit. The plugin reports the detected version to Claude at session start and logs each skip to `~/.claude/memtomem-automation/hook.log` (`$CLAUDE_PLUGIN_DATA/hook.log` when Claude Code sets it).

## Codex CLI

Install the official plugin:

```bash
codex plugin marketplace add memtomem/memtomem
codex plugin add memtomem@memtomem
```

Start a new Codex thread, then ask:

```text
Use $memtomem:memtomem-status to show the current memory database path.
Use $memtomem:memtomem-remember to save this confirmed decision: release smoke tests run before cutover.
Use $memtomem:memtomem-search to find "release smoke tests" and show the source.
```

Codex puts the plugin's name in front of its skills. A skill you copied to `~/.agents/skills` yourself keeps the short name, such as `$memtomem-status`.

For MCP-only setup, add this to `~/.codex/config.toml`:

```toml
[mcp_servers.memtomem]
command = "memtomem-server"
args = []
env = { MEMTOMEM_EXTRA_TOOLS = "mem_update_coverage" }
supports_parallel_tool_calls = true
```

A non-interactive run such as `codex exec` cannot prompt you, so it does not run an MCP call that needs your approval. To allow memtomem calls there, add one table per tool below the entry above:

```toml
[mcp_servers.memtomem.tools.mem_search]
approval_mode = "approve"

[mcp_servers.memtomem.tools.mem_add]
approval_mode = "approve"
```

The tables extend that entry and need its `command` line. Add the same kind of table for any other tool the run needs. `approve` also skips the ordinary per-tool approval check in interactive sessions.

Restart Codex after changing the file.

Codex resolves MCP servers by name. If the plugin is also installed, the manual `[mcp_servers.memtomem]` section wins and only one server runs, so the section needs the `env` line above for the plugin's `memtomem-harvest` skill outside `topic` mode. Remove that section to switch to the plugin's pinned server. Do not rename the manual section to `[mcp_servers.memtomem-local]`: a different name is not deduplicated, so both servers run. Confirm the resolved entry with `codex mcp list`.

## JSON-Based MCP Clients

Use this server entry unless a client-specific section below says otherwise:

```json
{
  "mcpServers": {
    "memtomem": {
      "command": "memtomem-server",
      "args": []
    }
  }
}
```

| Client | Configuration location | After editing |
|---|---|---|
| Cursor | `~/.cursor/mcp.json` | restart Cursor |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` | restart Windsurf |
| Claude Desktop on macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` | quit and reopen the app |
| Claude Desktop on Windows | `%APPDATA%\Claude\claude_desktop_config.json` | quit and reopen the app |
| Gemini CLI | `~/.gemini/settings.json` | restart the CLI; new setups should prefer Antigravity CLI |
| Kimi Code | `~/.kimi-code/mcp.json`, or `mcp.json` under `$KIMI_CODE_HOME` | restart Kimi Code |

Kimi Code runs the `harvest` workflow, so its entry also keeps `"env": {"MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}` next to `"args"`. The setup wizard writes the entry with it:

```bash
mm init --mcp kimi
```

Running the command again replaces the entire `mcpServers.memtomem` entry, including any environment variables you added. To upgrade, edit the existing entry.

If `command` is `uvx`, update the pinned version. If `args` specifies an extra (`memtomem[all]` or `memtomem[onnx]`) without a Python version, add `"--python", "3.12"` at the start of `args`.

For a persistent installation, `mm init` registers an interpreter that runs `-m memtomem.server`. Upgrade memtomem in that environment (use `mm upgrade` for a `uv tool` installation), then restart Kimi Code.

memtomem writes Kimi entries only to the current Kimi Code home. A memtomem entry left in the legacy `~/.kimi/mcp.json` (or under `$KIMI_SHARE_DIR`) is not updated, and `mm uninstall` only reports it, so remove it yourself.

## Cursor

For an MCP-only entry, use the generic entry in [JSON-Based MCP Clients](#json-based-mcp-clients) in `~/.cursor/mcp.json`, or a project's `.cursor/mcp.json`, and restart Cursor.

### Cursor Plugin

The Cursor plugin bundles an exact-pinned memtomem MCP server and the nine memory skills the [Antigravity CLI plugin](#antigravity-cli-plugin) ships, including the three [project workflows](/ltm/project-workflows/) (handoff, brief, harvest). It has been **experimental** since Core 0.7.4: its layout and skills can change without a deprecation window. It requires:

- Cursor 3.27.22 or later, the version the plugin was verified against;
- `uv` on the `PATH` Cursor starts MCP servers with. The plugin starts the server with `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server`;
- Python 3.12. By default, uv downloads it on first launch if needed. If you’re offline or have set `python-downloads = "never"` or `"manual"`, install Python 3.12 before starting the server. The command `uv python install 3.12` can download it with `"manual"` but not with `"never"`. Alternatively, skip the plugin, install memtomem with your current Python version, and register `memtomem-server` manually.

Until the plugin is listed in the Cursor Marketplace, install it as a local plugin from the 0.8.1 release. Cursor loads a symlinked local plugin only when the link resolves inside `~/.cursor/plugins/local`, so copy the directory:

```bash
git clone --branch v0.8.1 --depth 1 https://github.com/memtomem/memtomem.git memtomem-v0.8.1 &&
  mkdir -p ~/.cursor/plugins/local &&
  cp -R memtomem-v0.8.1/packages/memtomem-cursor-plugin ~/.cursor/plugins/local/memtomem
```

Run **Developer: Reload Window**, then check under **Customize** that the memtomem MCP server and its nine skills are listed. On a Cursor Enterprise team, an admin has to allow local plugin imports first. Clone the release tag rather than `main`: right after a version bump, `main` can pin a memtomem release that is not on PyPI yet, and the server then fails to start.

The copy runs only if the clone succeeds. If `memtomem-v0.8.1` already exists, rename or remove that directory before cloning. You can delete the clone after copying the plugin.

To update, clone the new release tag into a separate directory. Delete the installed copy at `~/.cursor/plugins/local/memtomem`, copy the new clone’s `packages/memtomem-cursor-plugin` there, and reload the window. Copying into the existing directory would leave the old plugin active and put the new bundle inside it.

To uninstall, delete `~/.cursor/plugins/local/memtomem`. Your memories stay in `~/.memtomem`.

Cursor starts the plugin server in your home directory, so it begins at **user scope**. As in Antigravity CLI, the skills bind the server to your repository. Register a tier with `mm mem init --scope project_local`. The binding lasts until the server restarts.

Once bound, search and recall also include project memories. The remember skill saves project facts to `project_local`. Without a registered tier or outside a Git repository, search and recall use only user memory. Remember can still save cross-project preferences and personal notes, but it refuses project facts. All three project workflows stop.

Binding runs `git rev-parse --show-toplevel` in Cursor’s terminal. If a Cursor hook blocks shell commands, the skill stops before it can bind. This includes hooks imported from Claude Code.

Remember, index, setup, and the three project workflows run only when you invoke them with `/skill-name`. In `~/.memtomem/config.json`, use absolute storage paths or start them with `~`. Relative paths resolve against your home directory and open a different store.

The plugin does not replace a hand-registered `memtomem` entry in `~/.cursor/mcp.json` or a project's `.cursor/mcp.json`: both servers run. Remove the manual entry so only one server runs, after comparing the database path `mem_status` reports. See the [plugin README](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-cursor-plugin/README.md) for details.

## OpenCode

The published `opencode-memtomem@0.3.50` plugin bundles Core 0.8.1 and provides an exact-pinned MCP server plus commands and skills. OpenCode uses the singular `plugin` key and has no `opencode plugin add` command, so add it to `opencode.json`:

```json
{
  "plugin": ["opencode-memtomem@0.3.50"]
}
```

For MCP tools only:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "memtomem": {
      "type": "local",
      "command": ["uvx", "--python", "3.12", "--isolated", "--from", "memtomem[all]==0.8.1", "memtomem-server"],
      "enabled": true,
      "timeout": 60000,
      "environment": {"MEMTOMEM_TOOL_MODE": "core", "MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}
    }
  }
}
```

OpenCode applies the same-name rule to the `mcp` key. An existing `mcp.memtomem` entry wins over the plugin's default and only one server runs; the plugin keeps that entry instead of adding its own, so it needs the `MEMTOMEM_EXTRA_TOOLS` value above for the plugin's `harvest` command outside `topic` mode. Remove that entry to use the plugin server. A differently named key such as `mcp."memtomem-local"` is not deduplicated, so both servers run.

The plugin also merges default memtomem tool permissions into `permission`. The search, recall, status, stats, list, and read tools are allowed; the other tools, including `mem_add` and `mem_index`, ask each time; and `memtomem_mem_do` is denied. Because the plugin server runs in `core` mode, the actions routed through `mem_do` stay unavailable until you change that rule. A rule you set for the same key replaces the plugin default for that key, while the other defaults stay; a wildcard such as `memtomem_*` does not remove the exact-name defaults. To allow the dispatcher, set its exact key:

```json
{
  "permission": {"memtomem_mem_do": "ask"}
}
```

A string `permission` value cannot carry that rule: with `"ask"` or `"allow"`, the plugin still denies `memtomem_mem_do`. OpenCode's `--auto` mode approves `ask` decisions, and agent-level permissions can override global settings, so review both before using write tools.

## Hermes Agent

The official plugin package provides the memtomem MCP server and six memory skills (index, recall, remember, search, setup, status). It requires:

- Hermes Agent 0.21.5 or later;
- MCP support in Hermes's environment (`hermes-agent[mcp]`). Without it, Hermes loads the skills but starts no MCP server, and logs the reason only at debug level;
- `uv` on `PATH`. Installed at the 0.8.1 commit below, the plugin starts the server with `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server`. Installed from the catalog, it starts the release of the catalog's pinned commit, which can be older;
- Python 3.12. By default, uv downloads it on first launch if needed. If you’re offline or have set `python-downloads = "never"` or `"manual"`, install Python 3.12 before starting the server. The command `uv python install 3.12` can download it with `"manual"` but not with `"never"`. Alternatively, skip the plugin, install memtomem with your current Python version, and register `memtomem-server` manually.

Install it from the Hermes plugin catalog:

```bash
hermes plugins install memtomem --enable
```

The catalog pins a reviewed commit, so it can trail the newest release until the catalog entry is updated. To pin a specific release yourself, install from the Git repository. Hermes's `--ref` takes a full 40-character commit SHA and refuses a tag name. For 0.8.1:

```bash
hermes plugins install "https://github.com/memtomem/memtomem#packages/memtomem-hermes-plugin" --ref 282aa20628630f31eb76e3edd43617f21def6023 --enable
```

Look up another release's commit with `git ls-remote --exit-code https://github.com/memtomem/memtomem "refs/tags/v<version>" "refs/tags/v<version>^{}"`. If it prints two lines, use the SHA on the line that ends in `^{}`. If the plugin is already installed, reinstall with `--force --ref <new-commit-sha>`.

Start a new Hermes session, ask it for memtomem status, and confirm the database path matches `mm status`. The plugin's server starts with the `onnx` extra only, without the Korean tokenizer: if the store is set to `search.tokenizer: kiwipiepy` (the `mm init` Korean-optimized preset), the status shows a `tokenizer_fallback` warning (`tokenizer_switch_pending` instead while a tokenizer switch has not taken effect in that server), and Korean queries with particles or endings miss notes indexed the other way.

The repair gives the `korean` extra to every memtomem process that opens the store, then rebuilds the keyword index; follow the [plugin README's Korean keyword search steps](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-hermes-plugin/README.md#korean-keyword-search) in order.

The package runs memtomem at **user scope**. The server starts in the plugin directory, so it has no project context and paths given to indexing must be absolute. The [project workflows](/ltm/project-workflows/) (handoff, brief, harvest), which need a project, are not included. The bundled workflows do not bind a project on their own ([`mem_project_bind`](/ltm/mcp-tools/#project-binding), new in 0.7.1), and the `remember` workflow always saves at user scope.

Storage paths in `~/.memtomem/config.json` must be absolute or start with `~`. A relative path resolves against the plugin directory and opens a different store.

For MCP-only setup, add this entry to `~/.hermes/config.yaml`, then start a new session:

```yaml
mcp_servers:
  memtomem:
    command: memtomem-server
    args: []
```

Either way, Hermes passes MCP servers only a small allowlist of environment variables, plus variables from an external secret source you configured in Hermes. A `MEMTOMEM_*` setting exported in your shell does not reach the server. memtomem reads a `.env` file itself at startup, searching upward from its installed location rather than the plugin or launch directory (for a `uvx` launch that is normally `~/.env`), unless `PYTHON_DOTENV_DISABLED=1` is set.

The plugin's server entry sets it, so a `.env` file does not configure the plugin's server. A manual entry without that variable still reads the file, and only its `MEMTOMEM_*` settings apply.

The plugin's entry also sets `HF_HUB_DISABLE_IMPLICIT_TOKEN=1` and its `onnx` extra requires `huggingface-hub` 1.20 or later, so its Hugging Face model downloads use neither a saved `hf auth login` token nor `HF_TOKEN`. For a gated or private model, use a manual entry without that variable and with `HF_TOKEN` under `env:`.

If the database path differs from `mm status`, check these differences first. A manual entry can set the values it needs under `env:`.

Hermes resolves MCP servers by name. If the plugin is also enabled, the `mcp_servers.memtomem` entry in `config.yaml` wins and only one server runs. Remove that entry to switch to the plugin's server. A different name such as `mcp_servers.memtomem-local` is not deduplicated, so both servers run. `hermes mcp list` shows only the `config.yaml` entries, not the plugin's server.

### Per-Turn Recall (Memory Provider)

`memtomem-memory` is a Hermes plugin that adds relevant memories to each turn’s context. It skips greetings, short acknowledgments, and slash commands. For other user turns, it calls `mem_search(record=False, rerank=False)` once through the existing Hermes MCP connection named `memtomem`. The model doesn’t need to call a tool, and the plugin starts no server of its own.

By default, the plugin includes up to five results. The bullets can contain up to 4,000 characters in total, excluding the heading. Hermes omits results that take more than 300 ms to arrive.

With memtomem 0.7.8 or later, the plugin also passes `namespace="!system"` to search all non-system namespaces, even with a session namespace open. It sets `deadline_ms` to `rpc_timeout_seconds` minus 1 s to limit server processing time. Recall leaves access counts and query history unchanged (`record=False`).

To mirror saves, replacements, and removals from Hermes’s built-in `MEMORY.md` and `USER.md`, set `mirror_writes: true` under `memory.memtomem-memory`. This option is off by default and requires memtomem 0.7.8 or later. The plugin calls `mem_do(action="hermes_mirror_apply")` and writes `hermes-mirror/<profile hash>/<target>.md` under the first directory in `memory_dirs`.

It requires:

- a `memtomem` entry (the plugin above or `mcp_servers.memtomem`) running memtomem **0.6.8 or later** (or **0.7.8 or later** for `mirror_writes`). The provider refuses a server whose structured output does not echo `"recorded": false`, a key added in 0.6.8. The version pinned in the Hermes catalog meets both requirements. If an older plugin disables recall or mirroring because of its version, install the plugin at the 0.8.1 commit above or register a supported version manually;
- that entry set to `trust: full`. An entry without a `trust` value is treated as `full`.

The provider is listed in the Hermes plugin catalog too. Like the plugin entry, the catalog pins a reviewed commit, so it can trail the newest release:

```bash
hermes plugins install memtomem-memory
```

To pin it to the same release as the plugin, install it at the 0.8.1 commit instead:

```bash
hermes plugins install "https://github.com/memtomem/memtomem#packages/memtomem-hermes-memory" --ref 282aa20628630f31eb76e3edd43617f21def6023
```

It does not need `--enable`, and either answer to the install's enable prompt works: a memory provider is active once `memory.provider` names it. The exception is a provider that `hermes plugins disable` put under `plugins.disabled`; Hermes loads it only after `hermes plugins enable memtomem-memory`.

Then select the provider and grant it access to the `memtomem` MCP entry in `~/.hermes/config.yaml` (or your profile's `config.yaml`), and start a new session:

```yaml
memory:
  provider: memtomem-memory
plugins:
  entries:
    memtomem-memory:
      mcp_allowlist: [memtomem]
```

`hermes memory setup memtomem-memory` asks whether to mirror Hermes's built-in memory (defaulting to no) and writes `memory.provider` and `memory.memtomem-memory.mirror_writes`, not `mcp_allowlist`. If you set the grant with `hermes config set plugins.entries.memtomem-memory.mcp_allowlist '[memtomem]'`, keep the brackets: without them Hermes stores the string `memtomem`, which grants nothing.

The provider shares the connection, call queue and circuit breaker of the model's own memtomem tools. Across the Hermes process, each named MCP entry handles one call at a time, including both recall and mirror writes. After consecutive failures, the provider waits 15 s, then 60 s, then 300 s between attempts. For the settings (`budget_ms`, `top_k`, `mirror_writes` and others) and further behavior, see the [package README](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-hermes-memory/README.md).

## Antigravity

Antigravity IDE and Antigravity CLI (`agy`) use separate files.

- IDE built-in Gemini agent: `~/.gemini/antigravity/mcp_config.json`, with the generic `mcpServers` entry above.
- IDE VS Code-side integrations: `~/Library/Application Support/Antigravity/User/mcp.json`, using that integration's `servers` schema.
- Antigravity CLI: `~/.gemini/config/mcp_config.json`.

For the Antigravity CLI, the quickest way is to let `agy` write the entry:

```bash
agy mcp add -e MEMTOMEM_EXTRA_TOOLS=mem_update_coverage memtomem memtomem-server
```

Flags such as `-e` must come before the server name.

To edit the file yourself, add this entry to `~/.gemini/config/mcp_config.json`:

```json
{
  "mcpServers": {
    "memtomem": {
      "type": "stdio",
      "command": "memtomem-server",
      "args": [],
      "env": {"MEMTOMEM_EXTRA_TOOLS": "mem_update_coverage"}
    }
  }
}
```

The older `~/.gemini/antigravity-cli/mcp_config.json` is no longer read. If it holds a memtomem entry, move the entry to `~/.gemini/config/mcp_config.json` or re-add it with `agy mcp add`, then run `agy mcp list` to confirm the CLI sees the server.

Restart the agent session after editing. Antigravity does not inherit MCP entries from a separate VS Code installation.

### Antigravity CLI Plugin

The Antigravity CLI plugin bundles an exact-pinned memtomem MCP server and nine memory skills: six base skills (index, recall, remember, search, setup, status) and, since 0.7.2, the three [project workflows](/ltm/project-workflows/) (handoff, brief, harvest). It has been **experimental** since 0.7.0: its layout and skills can change without a deprecation window. It requires:

- Antigravity CLI (`agy`) 1.4.7 or later;
- `uv` on `PATH`. The plugin starts the server with `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server`;
- Python 3.12. By default, uv downloads it on first launch if needed. If you’re offline or have set `python-downloads = "never"` or `"manual"`, install Python 3.12 before starting the server. The command `uv python install 3.12` can download it with `"manual"` but not with `"never"`. Alternatively, skip the plugin, install memtomem with your current Python version, and register `memtomem-server` manually.

Install the 0.8.1 release:

```bash
agy plugin install https://github.com/memtomem/memtomem/tree/v0.8.1/packages/memtomem-antigravity-plugin
```

The plugin is copied to `~/.gemini/config/plugins/memtomem`. Start a new `agy` session to load it. To update, run `agy plugin uninstall memtomem` and install again; your memories stay in `~/.memtomem`.

The plugin’s server starts at **user scope**. Because `agy` starts it in the plugin directory, the server has no project context. Use absolute paths for indexing. In `~/.memtomem/config.json`, use absolute storage paths or start them with `~`. Relative paths resolve against the plugin directory and open a different store.

Since 0.7.4, search, recall, remember, and the three project workflows first try to bind the server to your repository. They call [`mem_project_bind`](/ltm/mcp-tools/#project-binding) through `mem_do` with the root returned by `git rev-parse --show-toplevel`. Project workflows continue only if the tool returns that exact root or, since 0.8.1, reports it as a linked worktree of the root it returns. If only a parent directory has a registered tier, the server returns the parent and the workflow stops.

Register a tier with `mm mem init --scope project_local`. The binding lasts until the server restarts. Restart it before switching repositories. Once bound, search and recall include both user and project memories. The remember skill saves project facts to `project_local` and cross-project preferences to user scope.

Outside a Git repository or without a registered tier, search and recall use only user memory. The remember skill still saves cross-project preferences and personal notes at user scope but refuses to save project facts there. Index, status, and setup do not bind the server.

`agy` names the plugin's server `memtomem_memtomem`, so it does not replace a hand-registered `memtomem` entry: both servers run. Keep one. Remove the manual entry with `agy mcp remove memtomem` so only one server runs, or keep the manual entry and the plugin's skills with `mm doctor --mcp-client agy --reconcile keep-manual`, then `--apply` (`keep-plugin` removes the manual entry instead).

A plugin update can restore the bundled server, so rerun the check after reinstalling. `agy mcp list` shows only the hand-registered entries, not the plugin's server; `agy plugin list` shows the plugin. Compare the database path `mem_status` reports before removing either. See the [plugin README](https://github.com/memtomem/memtomem/blob/v0.8.1/packages/memtomem-antigravity-plugin/README.md) for details.

## Verify the Connection

Ask the client:

```text
Call mem_status and show the database path, embedding provider, and chunk count.
```

The setup is complete when:

- exactly one memtomem server or tool namespace is active;
- the client exposes the nine default Core tools or the plugin's guided workflows;
- `mem_status` succeeds;
- its database path matches `mm status`;
- a saved memory can be found with its source path in a new session.

`mem_status` and a matching database path can succeed even when two servers are active. Use `/mcp` in Claude Code, `codex mcp list` in Codex, or the exact `mcp.memtomem` key in OpenCode to verify the first condition. In the Antigravity CLI, check `agy plugin list` together with `agy mcp list`. In Hermes Agent, check the plugins in `hermes plugins list --enabled` together with every `mcp_servers` entry in `config.yaml`.

## If It Does Not Work

1. Run `mm status` to separate an installation problem from a client problem.
2. For a manual MCP-only entry, confirm the configured command is `memtomem-server`; an official plugin may use its own pinned command.
3. Apply the Claude Code, Codex, OpenCode, Hermes Agent, or Antigravity CLI matching rule above and leave exactly one active server.
4. Restart the client or open a new session after plugin installation.
5. If a GUI-launched client cannot resolve a manual command, run `command -v memtomem-server` and use that absolute executable path in its configuration.
6. Continue with [Troubleshooting](/guides/troubleshooting/) if the database path or namespace differs.

Installing a client plugin does not index the project, import built-in memory, watch files, or save entire conversations. Use [Index and Import Existing Content](/ltm/index-and-import/) for those explicit operations.

## Next

- [Memory Across Sessions](/ltm/memory-persistence/)
- [Index and Import Existing Content](/ltm/index-and-import/)
- [LTM MCP Tools](/ltm/mcp-tools/)
- [LTM Operations & API](/ltm/operations/)
