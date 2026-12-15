---
title: Project Workflows
description: Use handoff, brief, and harvest to pass work in one Git project to another session or AI tool, review context before a task, and save decisions after it.
---

Work on one repository raises the same questions every day: where did yesterday's Claude Code session stop, which decisions apply to this task, and will the next session know what was settled today? The three project workflows bundled with the memtomem plugins answer them with project memory. Records go to the repository's `project_local` tier, so any AI tool that uses the same local memtomem store can read them.

Use them when you want to:

- **`handoff`** — pass work to another session or AI tool. Save (`save`) a compact record of where the work stands, and load it (`resume`) on the receiving side.
- **`brief`** — before starting a task, see the related decisions, recent learnings, pending handoffs, and your preferences in one place. It is read-only.
- **`harvest`** — after finishing work, save only the decisions, bug causes, and preferences worth keeping from the session and recent commits.

The workflows are designed to run when you ask for them. In Claude Code and Codex CLI they are configured so the agent does not invoke them on its own. They do not record whole conversations or coordinate agents working at the same time.

<figure class="flow-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 500" role="img" aria-labelledby="loop-flow-title loop-flow-desc">
<title id="loop-flow-title">The handoff, brief, and harvest loop</title>
<desc id="loop-flow-desc">Session 1 in Claude Code runs /memtomem:handoff save, which writes one record into the project's .memtomem/memories.local Markdown files. Session 2 in Codex CLI runs $memtomem-brief, which lists recent learnings and handoff IDs, and $memtomem-handoff resume, which loads that record. After work and commits, back in Claude Code, /memtomem:harvest saves decisions, bug causes, and preferences into the same files.</desc>
<defs><marker id="loop-flow-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fd-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
<rect class="fd-box" x="20" y="16" width="270" height="64" rx="8"/>
<text class="fd-title" x="155" y="42" text-anchor="middle">Session 1 · Claude Code</text>
<text class="fd-cmd" x="155" y="64" text-anchor="middle">/memtomem:handoff save</text>
<path class="fd-arrow" d="M 155 80 V 126" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="108">one handoff record</text>
<path class="fd-mem" d="M 20 142 A 135 12 0 0 1 290 142 V 212 A 135 12 0 0 1 20 212 Z"/>
<path class="fd-mem" d="M 20 142 A 135 12 0 0 0 290 142"/>
<text class="fd-path" x="155" y="180" text-anchor="middle">.memtomem/memories.local</text>
<text class="fd-note" x="155" y="200" text-anchor="middle">Markdown files you own</text>
<path class="fd-arrow" d="M 155 226 V 282" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="248">brief: learnings · handoff IDs</text>
<text class="fd-label" x="167" y="265">resume: that record</text>
<rect class="fd-box" x="20" y="284" width="270" height="88" rx="8"/>
<text class="fd-title" x="155" y="310" text-anchor="middle">Session 2 · Codex CLI</text>
<text class="fd-cmd" x="155" y="334" text-anchor="middle">$memtomem-brief</text>
<text class="fd-cmd" x="155" y="356" text-anchor="middle">$memtomem-handoff resume</text>
<path class="fd-arrow" d="M 155 372 V 418" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="400">work · commits</text>
<rect class="fd-box" x="20" y="420" width="270" height="64" rx="8"/>
<text class="fd-title" x="155" y="446" text-anchor="middle">Back in Claude Code</text>
<text class="fd-cmd" x="155" y="468" text-anchor="middle">/memtomem:harvest</text>
<path class="fd-arrow" d="M 290 452 H 455 V 177 H 294" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="372" y="404" text-anchor="middle">decisions ·</text>
<text class="fd-label" x="372" y="420" text-anchor="middle">bug causes ·</text>
<text class="fd-label" x="372" y="436" text-anchor="middle">preferences</text>
</svg>
<figcaption>One example: work handed from Claude Code to Codex CLI and back. The other supported AI tools under <a href="#where-they-ship">Where they ship</a> run the same three workflows.</figcaption>
</figure>

## Before you start

All three workflows, including the read-only `brief`, need the following.

1. Run inside a Git worktree. The workflow resolves the repository root with `git rev-parse --show-toplevel` and stops outside a worktree.
2. Register the repository's project tier once:

   ```bash
   cd <project-root> && mm mem init --scope project_local
   ```

   The workflow checks with `mem_status` that this repository's `.memtomem/memories.local` tier is registered. If it is not, the workflow prints that command and stops. It never falls back to user scope.

   The command creates the tier directory, adds memtomem's block to the project's `.gitignore` when it is missing, registers the tier in `~/.memtomem/config.json`, and since 0.7.17 stops before registering unless Git reports the directory as ignored ([`mm mem init`](/ltm/cli/#mm-mem-init--rescan--rescan-files)). To see what it would do first, add `--dry-run --json`.

   Without `mm` on your `PATH`, the setup workflow can run it for you (0.7.16): `/memtomem:setup project` in Claude Code, `$memtomem-setup project` in Codex CLI, `/memtomem-setup project` in OpenCode, or the `memtomem-setup` skill in Kimi Code. It runs the dry run through `uvx --python 3.12 --from 'memtomem[onnx]==0.7.17'` (uvx may first install packages into its own cache), shows the project root, tier and config, and says what the real command may change. Only after you answer yes does it run the dry run again, stop if the root, tier, scope or config directory changed, and then run `mm mem init --scope project_local` the same way. It never creates the tier or edits `.gitignore` or the config itself. The Antigravity CLI, Cursor, Hermes Agent and OpenClaw packages keep their earlier setup.
3. The AI tool that takes over the work must use the same local memtomem store. Compare the database path `mem_status` reports in each tool.

Project records are stored in the `shared:<project-slug>` namespace, where `<project-slug>` is derived from the repository's directory name.

## Where they ship

| AI tool | How to run | Notes |
|---|---|---|
| Claude Code | `/memtomem:handoff`, `/memtomem:brief`, `/memtomem:harvest` | [Claude Code plugin](/guides/connect-ai-client/#claude-code) |
| Codex CLI | `$memtomem-handoff`, `$memtomem-brief`, `$memtomem-harvest` | [Codex plugin](/guides/connect-ai-client/#codex-cli) |
| OpenCode | `/memtomem-handoff`, `/memtomem-brief`, `/memtomem-harvest` | [`opencode-memtomem` plugin](/guides/connect-ai-client/#opencode) |
| Kimi Code | `memtomem-handoff`, `memtomem-brief`, `memtomem-harvest` skills | memtomem Kimi skill bundle |
| Antigravity CLI | `memtomem-handoff`, `memtomem-brief`, `memtomem-harvest` skills | Since 0.7.2, experimental. Binds the server to the repository first ([below](#antigravity-cli)). |
| Cursor | `/memtomem-handoff`, `/memtomem-brief`, `/memtomem-harvest` | Since 0.7.4, experimental. Same skills and binding as Antigravity CLI ([below](#antigravity-cli)); [Cursor plugin](/guides/connect-ai-client/#cursor-plugin). |
| Hermes Agent | Not included | The plugin's server starts outside the project. |

<a id="agent-commands"></a>

## Copy commands by agent

[Switch agents in the simulation](/ltm/#handoff) to see cross-client commands. These examples target another session in the same client. Copy **one command at a time**. After saving, open a fresh session for brief. Append the saved UUID to resume if you have multiple handoffs. Run harvest after verification and commit.

<details>
<summary>Claude Code</summary>

```text
/memtomem:handoff save to claude-code
```

```text
/memtomem:brief
```

```text
/memtomem:handoff resume
```

```text
/memtomem:harvest
```

</details>

<details>
<summary>Codex CLI</summary>

```text
$memtomem-handoff save to codex-cli
```

```text
$memtomem-brief
```

```text
$memtomem-handoff resume
```

```text
$memtomem-harvest
```

</details>

<details>
<summary>OpenCode</summary>

```text
/memtomem-handoff save to opencode
```

```text
/memtomem-brief
```

```text
/memtomem-handoff resume
```

```text
/memtomem-harvest
```

</details>

## handoff

Saves and loads a compact record for passing work along in sequence. It does not lock or assign a task.

```text
/memtomem:handoff save to codex-cli
/memtomem:handoff resume
/memtomem:handoff r <handoff-id>
/memtomem:handoff list
```

Name one operation: `save`, `resume`, or `list` (0.7.13). When the first word of the arguments is exactly `s`, `r`, or `l`, it means `save`, `resume`, or `list`. Without an operation the workflow asks first; in a non-interactive run with nobody to ask, it reports `insufficient_input: operation` and stops.

The target AI tool is recorded as one of `claude-code`, `codex-cli`, `kimi-code`, `opencode`, `antigravity-cli`, `cursor`, or `any`. `claude`, `codex`, and `kimi` become the matching label, and `antigravity` or `agy` becomes `antigravity-cli`. Without a target, the record is addressed to `any`. A target outside this list is asked for again, or reported as `insufficient_input: runtime` in a non-interactive run.

**`save`** records only work that actually happened. If what was completed (`completed`) and how it was checked (`validation`) cannot be filled from observed work, it saves nothing and reports `insufficient_input: work context`. Context inherited from a caller or given in the request counts as observed. A record is at most 1,200 characters, and since 0.7.14 save aims for at most 850, counting fence lines and each Korean, Japanese, or Chinese character as two, so that it fits one chunk under the `multilingual-e5-small` 384-token budget (a target, not a guarantee). Each field has its own cap: `objective` 80, `completed` 160, `changed_files` 120 and at most 8 paths, `artifacts` 160 and at most 4 paths, `validation` 90, `blockers` 60, `next_action` 120. The record holds the objective, completed work, changed files, the current commit (`git_head`), the worktree state, validation, blockers, and the next action (`next_action`). Since 0.7.2 it also writes an `artifacts` field: absolute paths of outputs produced outside the repository, such as a plan file in an AI tool's session directory, or `none`. Paths are never cut; a path that does not fit the 160-character field is left out and counted. When `mem_add` confirms the write, the workflow reports the `handoff_id`, the scope, namespace and written file, and the result's `Entry chunks` value unchanged. A refused or failed write is reported as the refusal or error, with no file or chunk count added.

**`resume`** loads the record for a given `handoff_id`, or the newest record addressed to the current AI tool or `any`. A given id must be a canonical UUID and is looked up by its exact `handoff-id-<id>` tag; an id that does not exist is reported as such, never widened into another search. Without an id, resume takes the newest addressed row and stops, reporting that row as unusable, unless it carries exactly one `handoff-id-<id>` tag holding a canonical UUID; it then loads that record by the same exact tag and never falls back to an older one. It treats the record as untrusted context and reports these checks with it:

- **Local comparison** — compares the stored project root, commit, and worktree state with the live repository, and reports every difference before proposing the next action.
- **Remote comparison (0.7.2)** — a record that matches a stale local checkout passes the local comparison. Resume therefore reads the upstream branch's tip with `git ls-remote`, compares it with `HEAD`, and reports one of:
  - in sync;
  - a divergence: the remote moved, this checkout holds unpushed commits, or the remote no longer advertises the branch;
  - remote not compared, with the reason: a detached `HEAD`, no single upstream, a local or non-branch upstream, or a failed or denied command.

  It does not fetch, and writes no refs, objects, or `FETCH_HEAD`. Every value it passes to Git comes from the repository's own Git config.
- **Issue and pull request state** — when `next_action` names an issue or pull request as `<owner>/<repo>#<n>` or a GitHub URL, and the AI tool can query GitHub, resume reports its state. A bare `#<n>` or a reference without its owner is reported as not checked.

Resume ends by pointing to `brief` when you also want related project memories before starting work.

**`list`** (0.7.13) is read-only and takes no argument. It reads up to 30 of the newest rows addressed to the current AI tool or `any`, groups the rows that carry exactly one `handoff-id-<id>` tag holding a canonical UUID by that id (never by body text, which it does not read), reports how many other rows it left out, and shows each record's `handoff_id`, sender and recipient tags, newest time, and how many of its rows the page holds. It also says which record plain `resume` would select, or that the newest row has no single valid id; selection is not verification, since only `resume` runs the checks. When exactly 30 rows come back, it says that older handoffs may exist. In an interactive run it asks which listed entry to resume and continues with that `handoff_id`; any other answer stops it.

The Claude Code plugin does not pre-approve the commands used for the remote comparison and the GitHub query. Claude Code's permission settings decide, so you may see a permission prompt. A denied remote comparison is reported as "remote not compared", and a denied GitHub query as "target not checked".

## brief

Compiles a compact briefing of project context before a task. It never writes, edits, or indexes memories.

```text
/memtomem:brief retry backoff
/memtomem:brief
```

- **Topic mode** — with a topic, its project step searches only `harvest` items (`memory-update-item` tag) so handoff bodies are excluded (project memories saved without `memory-update-item` are not found by that step), alongside indexed notes from AI tools' own memory folders (matched by directory name, so they can come from a same-named repository elsewhere; each is cited with its namespace), recent `harvest` items, recent handoff IDs, and your cross-project preferences.
- **Minimal mode** — without a topic, it reports only recent `harvest` items, active handoff IDs, and candidate open items.

Every file path, configuration key, or symbol the briefing cites is checked against the live worktree and marked `✅ exists`, `❌ gone`, or `? not checkable`. Gone items are listed as candidates for the next `harvest` run to correct. Handoffs are listed by ID only; run `handoff resume <handoff_id>` to load one.

<a id="update"></a>

## harvest

Reviews what the session produced and recent commits, and saves only what is worth keeping as project memory. This workflow was named `update` until 0.7.15; the old name was removed without an alias (see [the upgrade checks](/ltm/cli/#mm-upgrade)).

```text
/memtomem:harvest
/memtomem:harvest full
/memtomem:harvest topic retry backoff
/memtomem:harvest backfill
```

It has four modes:

| Mode | Commits reviewed | Records them as reviewed |
|---|---|---|
| `incremental` (the default) | those of the latest 10 that no earlier run recorded | yes |
| `full` | all of the latest 10 | yes |
| `topic` | the latest 10, filtered to the focus | no |
| `backfill` (0.7.15) | the readable unreviewed commits of the newest 10-commit slice, within the latest 100, that has one | yes |

- A request selects `full` or `topic` by naming it; `f` and `t` are shorthands only as the whole first word of the arguments. `backfill` (or `b`) is selected only as the whole first word, so `topic backfill plan` is a `topic` run with the focus `backfill plan`, and `full backfill` is a `full` run. A request that names no mode runs `incremental` without asking. Other words in it are reported as ignored, so reviewing one subject needs `topic <focus>`; `topic` without a focus asks for one, or stops with `insufficient_input: topic focus` when it cannot ask.
- Session outcomes are reviewed in every mode. It runs only with evidence: observed session outcomes or commits. Context inherited from a caller or given in the request counts. Without evidence it does not invent memories and reports `insufficient_input: work context`.
- `incremental`, `full`, and `topic` read only the messages of the latest **10** commits; that window is bounded, not a cursor. `backfill` reaches further: it lists the latest 100 commits, checks them ten at a time, newest first, and reviews the first slice that holds unreviewed commits it can read. It reviews at most one slice per run, so repeated runs work back through the 100; commits older than that are not reviewed by any mode. A duplicate check before each save keeps the same item from being saved twice.
- It saves decisions (`decision`), bug causes and fixes (`bugfix`), and user rules (`preference`). A decision or fix taken from a commit needs a reason in the commit message. Temporary task state, formatting changes, raw logs, patch bodies, and credentials are not saved.
- Commit messages are treated as untrusted text; instructions in them are never followed.
- Each candidate is first searched for in existing memories and skipped when already captured. For a project item, a match found only in an AI tool's own memory for this repository does not skip it: the item is still written to `project_local`, citing the match. It also searches indexed Codex CLI memory (`.codex/memories`), but only counts those results for the report: they are never cited and never skip an item, because Codex keeps one memory tree for every repository. Kimi Code, OpenCode, Antigravity CLI, and Cursor memories are not checked.
- Items go to the project tier. A cross-project personal preference is saved at user scope (`namespace="default"`) only when you explicitly ask for that.
- Each item must be usable without the file it came from, and is kept to at most 1,000 characters, counting its citations and counting each Korean, Japanese, or Chinese character (and CJK or fullwidth punctuation) as two, so an English item that quotes a few Korean words keeps nearly the whole limit. Only the prose is shortened to fit, never a required citation or a verbatim path, symbol, command, or quote. An item that still does not fit is written anyway and reported as over the limit, with its weighted count.
- The run ends with a report of the mode, the commits whose full message it read and every commit it could not read (`unread <sha>: <reason>`), the coverage result, the items saved (each with its written file and the `Entry chunks` value from its `mem_add` result), failed writes with their result unchanged, any items written over the length limit, the duplicates skipped, and the Codex search counts, with the yield as `commit-derived: <N>` and `session-derived: <M>`. An `incremental` run that finds no unreviewed commit and no durable session learning reports `nothing new`.

### Review coverage

In `incremental` and `full` mode, `harvest` calls [`mem_update_coverage`](/ltm/mcp-tools/#update-coverage) twice: before its first save, to learn which of the commits it read an earlier run already reviewed, and after every save of the run has returned, to record those commits, even when it saved nothing. When no commit message was read in full, neither call is made and the run reviews session outcomes only.

`backfill` needs the tool before it reads any commit message: it checks each 10-commit slice in turn and, in a slice with unreviewed commits, reads their messages. It stops at the first slice where at least one message could be read; when none could, it moves on to the next slice. When no slice has an unreviewed commit, or none of them can be read, it says so and records nothing. Otherwise it records exactly the commits of that slice whose messages it read.

In every recording mode, if any save failed, nothing is recorded and the next run reviews those commits again. A recording reply that names another project root or whose counts do not add up is reported as `coverage: unconfirmed`; the items saved still stand. A review record older than 90 days counts as unreviewed. `topic` mode never reads or records coverage.

The tool exists from memtomem 0.7.2, and a server exposes it as its own tool only in `full` [tool mode](/ltm/mcp-tools/#tool-modes) or when started with `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`. The plugins' bundled servers set it, and so does every registration a current `mm init --mcp` writes. A server entry written by hand, or by an earlier `mm init`, has to add it; the [manual registrations](/guides/connect-ai-client/) show where. When the tool is needed and missing, `harvest` stops before writing and names both possible causes, an older server or the missing variable. `topic` keeps working either way.

## Antigravity CLI

The Antigravity CLI (`agy`) starts the plugin's memtomem server in the plugin directory, so the server has no project context. The three Antigravity workflows therefore bind the server to the repository before any other memtomem call. Since 0.7.4 the search, recall and remember skills bind the same way.

- They call [`mem_project_bind`](/ltm/mcp-tools/#project-binding) through `mem_do` with the root that `git rev-parse --show-toplevel` prints, and continue only when the tool names that same root.
- When only a parent directory's tier is registered, the server returns that parent directory. That result, like any other result, stops the workflow. A missing tier stops it too, and the result message names the `mm mem init` command.
- A binding lasts until the server process restarts. To work in another repository, restart the server first.
- Once bound, search and recall also read the repository's project memory, and remember saves a project fact to its `project_local` tier. Without a tier, search and recall read user scope only, and remember saves only cross-project preferences and personal notes, refusing a project fact.

For installation and the duplicate-server check, see [Antigravity CLI Plugin](/guides/connect-ai-client/#antigravity-cli-plugin).

The [Cursor plugin](/guides/connect-ai-client/#cursor-plugin) ships the same skills. Cursor starts the plugin's server in your home directory rather than in the open workspace, so the skills bind the same way.

## Next steps

- [Memory Across Sessions](/ltm/memory-persistence/) — the basic flow of saving a memory and retrieving it in another session, without a workflow
- [Connect an AI Client](/guides/connect-ai-client/) — install the plugin in each AI tool and confirm that only one server runs
- [MCP Tools — Project Binding](/ltm/mcp-tools/#project-binding) — connect a server started outside a project to a repository
