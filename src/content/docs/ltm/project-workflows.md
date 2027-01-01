---
title: Project Workflows
description: Use handoff to resume work in the same Git project across sessions or agents, brief to review recent changes, and harvest to save decisions.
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
<desc id="loop-flow-desc">Session 1 in Claude Code runs /memtomem:handoff save, which writes one record into the project's .memtomem/memories.local Markdown files. Session 2 in Codex CLI runs $memtomem:memtomem-brief, which lists recent learnings and handoff IDs, and $memtomem:memtomem-handoff resume, which loads that record. After work and commits, back in Claude Code, /memtomem:harvest saves decisions, bug causes, and preferences into the same files.</desc>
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
<text class="fd-cmd" x="155" y="334" text-anchor="middle">$memtomem:memtomem-brief</text>
<text class="fd-cmd" x="155" y="356" text-anchor="middle">$memtomem:memtomem-handoff resume</text>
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

   If `mm` is missing from your `PATH`, use the setup workflow (0.7.16). Run `/memtomem:setup project` in Claude Code, `$memtomem:memtomem-setup project` in Codex CLI, or `/memtomem-setup project` in OpenCode. In Kimi Code, use the `memtomem-setup` skill.

The workflow previews the changes with `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1'`. This may download packages into the uvx cache. Review the project root, tier, configuration, and proposed changes.

If you confirm, the workflow repeats the dry run. It stops if the root, tier, scope, or configuration directory has changed. Otherwise it runs `mm mem init --scope project_local` through uvx. Only that command creates the tier or edits `.gitignore` and the configuration. The Antigravity CLI, Cursor, Hermes Agent, and OpenClaw packages still use their earlier setup procedures.
3. The AI tool that takes over the work must use the same local memtomem store. Compare the database path `mem_status` reports in each tool.

Project records are stored in the `shared:<project-slug>` namespace, where `<project-slug>` is derived from the repository's directory name. Since 0.8.1, a linked Git worktree uses the project and memory of its main checkout when that checkout is registered, so run `mm mem init` there. A worktree with its own registered tier keeps its own project.

## Where they ship

| AI tool | How to run | Notes |
|---|---|---|
| Claude Code | `/memtomem:handoff`, `/memtomem:brief`, `/memtomem:harvest` | [Claude Code plugin](/guides/connect-ai-client/#claude-code) |
| Codex CLI | `$memtomem:memtomem-handoff`, `$memtomem:memtomem-brief`, `$memtomem:memtomem-harvest` | [Codex plugin](/guides/connect-ai-client/#codex-cli) |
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
$memtomem:memtomem-handoff save to codex-cli
```

```text
$memtomem:memtomem-brief
```

```text
$memtomem:memtomem-handoff resume
```

```text
$memtomem:memtomem-harvest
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

**`save`** records completed work and how you verified it. It can use details from the caller or your request. If it lacks evidence for `completed` or `validation`, it reports `insufficient_input: work context` and saves nothing.

Each record includes the objective, completed work, changed files, current commit (`git_head`), worktree state, validation, blockers, and next action (`next_action`). Since 0.7.2, `artifacts` lists absolute paths to outputs outside the repository, such as a plan in an AI tool’s session directory, or `none`. The workflow counts and omits paths that won’t fit in the field. It never truncates a path.

The record limit is 1,200 characters. Since 0.7.14, `save` aims for 850 characters or fewer. The estimate includes fence lines and counts each Korean, Japanese, or Chinese character twice. Even at this length, the record may exceed the 384-token budget for a single `multilingual-e5-small` chunk.

Field limits in characters are `objective` 80, `completed` 160, `changed_files` 120 (up to 8 paths), `artifacts` 160 (up to 4 paths), `validation` 90, `blockers` 60, and `next_action` 120.

After `mem_add` confirms the write, the workflow reports the `handoff_id`, scope, namespace, file, and the original `Entry chunks` value. If the write fails or is refused, the report gives the reason without a file or chunk count.

**`resume`** loads a checkpoint by `handoff_id`. If you supply an ID, it must be a canonical UUID. The workflow looks for the exact `handoff-id-<id>` tag. If the ID is missing, it reports that result without broadening the search.

Without an ID, the workflow checks the newest row addressed to the current AI tool or `any`. The row must have exactly one `handoff-id-<id>` tag containing a canonical UUID. Otherwise the workflow reports that the row is unusable and stops. It never falls back to an older row.

The workflow loads the record by its exact tag, treats it as untrusted context, and reports the following checks. Since 0.8.1, if the record was saved in another checkout, such as another linked worktree, resume skips these checks, names that checkout's path, and asks where to continue.

- **Local comparison** — compares the stored commit and worktree state with the live repository, and reports every difference before proposing the next action.
- **Remote comparison (0.7.2)** — a record that matches a stale local checkout passes the local comparison. Resume therefore reads the upstream branch's tip with `git ls-remote`, compares it with `HEAD`, and reports one of:
  - in sync;
  - a divergence: the remote moved, this checkout holds unpushed commits, or the remote no longer advertises the branch;
  - remote not compared, with the reason: a detached `HEAD`, no single upstream, a local or non-branch upstream, or a failed or denied command.

  It does not fetch, and writes no refs, objects, or `FETCH_HEAD`. Every value it passes to Git comes from the repository's own Git config.
- **Issue and pull request state** — when `next_action` names an issue or pull request as `<owner>/<repo>#<n>` or a GitHub URL, and the AI tool can query GitHub, resume reports its state. A bare `#<n>` or a reference without its owner is reported as not checked.

Resume ends by pointing to `brief` when you also want related project memories before starting work.

**`list`** (0.7.13) is read-only and takes no arguments. It reads up to 30 of the newest rows addressed to the current AI tool or `any`. It groups rows by ID only if they have exactly one `handoff-id-<id>` tag containing a canonical UUID. It never reads the body text.

The output counts excluded rows and shows each record’s `handoff_id`, sender and recipient tags, latest timestamp, and row count on this page. If the query returns 30 rows, older handoffs may exist.

The list identifies the record that plain `resume` would select or reports that the newest row lacks a single valid ID. Only `resume` verifies the record. In interactive mode, choose a listed entry to continue with its `handoff_id`. Any other answer stops the workflow.

The Claude Code plugin does not pre-approve the commands used for the remote comparison and the GitHub query. Claude Code's permission settings decide, so you may see a permission prompt. A denied remote comparison is reported as "remote not compared", and a denied GitHub query as "target not checked".

## brief

Compiles a compact briefing of project context before a task. It never writes, edits, or indexes memories.

```text
/memtomem:brief retry backoff
/memtomem:brief
```

- **Topic mode** — The project search includes only `harvest` items tagged `memory-update-item`. It excludes handoff bodies and project memories without that tag. The workflow also checks recent `harvest` items, recent handoff IDs, cross-project preferences, and indexed notes from AI tools’ memory folders. Folder matching uses the directory name, so notes may come from another repository with the same name. Each citation includes the namespace.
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
- The workflow searches existing memories for each candidate and skips duplicates. If a project item matches only a note in an AI tool’s memory for that repository, the workflow still saves it in `project_local` and cites the match.

  The report counts matches from indexed Codex CLI memory (`.codex/memories`). Because Codex shares one memory tree across repositories, the workflow never cites those results or uses them to skip a candidate. It does not check Kimi Code, OpenCode, Antigravity CLI, or Cursor memories.
- Items go to the project tier. A cross-project personal preference is saved at user scope (`namespace="default"`) only when you explicitly ask for that.
- Each item must make sense without the original file. The target is 1,000 characters including citations. Each Korean, Japanese, or Chinese character and each CJK or fullwidth punctuation mark counts twice. English text with a few Korean words therefore retains most of the available space. Only prose is shortened. Required citations and verbatim paths, symbols, commands, and quotes stay intact. If the item still exceeds the target, the workflow saves it and reports the weighted count.
- The report shows the mode, the commits whose messages were read in full, any unreadable commits (`unread <sha>: <reason>`), and the coverage result. For each saved item it shows the file and the `Entry chunks` value from `mem_add`. It includes failed write results verbatim, items over the length limit, skipped duplicates, and Codex search counts. Totals are labeled `commit-derived: <N>` and `session-derived: <M>`. An `incremental` run with no unreviewed commits or lasting lessons from the session reports `nothing new`.

### Review coverage

In `incremental` and `full` modes, `harvest` calls [`mem_update_coverage`](/ltm/mcp-tools/#update-coverage) up to twice. In 0.8.1, `incremental` first checks which of the latest 10 commits were already reviewed and reads only the others, while `full` reads the commits before it checks. Once every save attempt has succeeded, it records the commits reviewed in this run, even if nothing was saved.

If the workflow reads no commit message in full, it records nothing and reviews only the session outcomes.

`backfill` needs the tool before it reads any commit message: it checks each 10-commit slice in turn and, in a slice with unreviewed commits, reads their messages. It stops at the first slice where at least one message could be read; when none could, it moves on to the next slice. When no slice has an unreviewed commit, or none of them can be read, it says so and records nothing. Otherwise it records exactly the commits of that slice whose messages it read.

In every recording mode, if any save failed, nothing is recorded and the next run reviews those commits again. A recording reply that names another project root or whose counts do not add up is reported as `coverage: unconfirmed`; the items saved still stand. A review record older than 90 days counts as unreviewed. `topic` mode never reads or records coverage.

The tool exists from memtomem 0.7.2, and a server exposes it as its own tool only in `full` [tool mode](/ltm/mcp-tools/#tool-modes) or when started with `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`. The plugins' bundled servers set it, and so does every registration a current `mm init --mcp` writes. A server entry written by hand, or by an earlier `mm init`, has to add it; the [manual registrations](/guides/connect-ai-client/) show where. When the tool is needed and missing, `harvest` stops before writing and names both possible causes, an older server or the missing variable. `topic` keeps working either way.

## Antigravity CLI

The Antigravity CLI (`agy`) starts the plugin's memtomem server in the plugin directory, so the server has no project context. The three Antigravity workflows therefore bind the server to the repository before any other memtomem call. Since 0.7.4 the search, recall and remember skills bind the same way.

- They call [`mem_project_bind`](/ltm/mcp-tools/#project-binding) through `mem_do` with the root that `git rev-parse --show-toplevel` prints, and continue only when the tool names that same root or, since 0.8.1, reports it as a linked worktree of the root it names.
- When only a parent directory's tier is registered, the server returns that parent directory. Without a linked-worktree line for the current root, that result stops the workflow, as does any other result. A missing tier stops it too, and the result message names the `mm mem init` command.
- A binding lasts until the server process restarts. To work in another repository, restart the server first.
- Once bound, search and recall also read the repository's project memory, and remember saves a project fact to its `project_local` tier. Without a tier, search and recall read user scope only, and remember saves only cross-project preferences and personal notes, refusing a project fact.

For installation and the duplicate-server check, see [Antigravity CLI Plugin](/guides/connect-ai-client/#antigravity-cli-plugin).

The [Cursor plugin](/guides/connect-ai-client/#cursor-plugin) ships the same skills. Cursor starts the plugin's server in your home directory rather than in the open workspace, so the skills bind the same way.

## Next steps

- [Memory Across Sessions](/ltm/memory-persistence/) — the basic flow of saving a memory and retrieving it in another session, without a workflow
- [Connect an AI Client](/guides/connect-ai-client/) — install the plugin in each AI tool and confirm that only one server runs
- [MCP Tools — Project Binding](/ltm/mcp-tools/#project-binding) — connect a server started outside a project to a repository
