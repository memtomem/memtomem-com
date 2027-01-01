---
title: 프로젝트 워크플로
description: 한 Git 프로젝트에서 handoff로 작업을 다른 세션이나 AI 도구에 넘기고, brief로 이전 기록을 확인하고, harvest로 새 결정을 저장하는 방법을 소개합니다.
---

어제 Claude Code에서 하던 작업을 오늘 Codex에서 이어 갈 수 있습니다. Claude Code에서 `handoff save`로 진행 상황을 저장하고, Codex에서 `brief`로 인계할 기록을 확인한 뒤 `handoff resume`으로 불러오세요. 작업을 마치면 `harvest`로 새로 내린 결정을 골라 저장할 수 있습니다. 기록은 프로젝트의 `project_local`에 남으므로 같은 로컬 memtomem 저장소를 쓰는 다른 AI 도구에서도 읽을 수 있습니다.

다음과 같은 경우에 사용합니다.

- **`handoff`** — 작업을 다른 세션이나 다른 AI 도구에 넘길 때. 진행 상황을 짧은 기록으로 저장(`save`)하고, 이어받는 쪽에서 불러옵니다(`resume`).
- **`brief`** — 작업을 시작하기 전에 관련 결정, 최근 저장 항목, 대기 중인 handoff, 사용자 선호를 한 번에 확인할 때. 읽기 전용입니다.
- **`harvest`** — 작업을 마친 뒤 세션 결과와 최근 커밋에서 오래 유지할 결정, 버그 원인, 선호만 골라 저장할 때.

세 워크플로는 사용자가 직접 요청할 때만 실행합니다. Claude Code와 Codex CLI의 기본 설정에서는 에이전트가 자동으로 호출하지 않습니다. 대화 전체를 기록하거나 여러 에이전트의 동시 작업을 조율하는 기능은 없습니다.

<figure class="flow-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 500" role="img" aria-labelledby="loop-flow-title loop-flow-desc">
<title id="loop-flow-title">handoff, brief, harvest로 이어지는 흐름</title>
<desc id="loop-flow-desc">세션 1의 Claude Code에서 /memtomem:handoff save를 실행하면 프로젝트의 .memtomem/memories.local Markdown 파일에 기록 하나가 저장됩니다. 세션 2의 Codex CLI에서 $memtomem:memtomem-brief는 최근 저장 항목과 handoff ID를 보여 주고, $memtomem:memtomem-handoff resume은 그 기록을 불러옵니다. 작업하고 커밋한 뒤 다시 Claude Code에서 /memtomem:harvest를 실행하면 결정, 버그 원인, 선호가 같은 파일에 저장됩니다.</desc>
<defs><marker id="loop-flow-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fd-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
<rect class="fd-box" x="20" y="16" width="270" height="64" rx="8"/>
<text class="fd-title" x="155" y="42" text-anchor="middle">세션 1 · Claude Code</text>
<text class="fd-cmd" x="155" y="64" text-anchor="middle">/memtomem:handoff save</text>
<path class="fd-arrow" d="M 155 80 V 126" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="108">handoff 기록 하나</text>
<path class="fd-mem" d="M 20 142 A 135 12 0 0 1 290 142 V 212 A 135 12 0 0 1 20 212 Z"/>
<path class="fd-mem" d="M 20 142 A 135 12 0 0 0 290 142"/>
<text class="fd-path" x="155" y="180" text-anchor="middle">.memtomem/memories.local</text>
<text class="fd-note" x="155" y="200" text-anchor="middle">직접 소유하는 Markdown 파일</text>
<path class="fd-arrow" d="M 155 226 V 282" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="248">brief: 최근 저장 항목 · handoff ID</text>
<text class="fd-label" x="167" y="265">resume: 그 기록</text>
<rect class="fd-box" x="20" y="284" width="270" height="88" rx="8"/>
<text class="fd-title" x="155" y="310" text-anchor="middle">세션 2 · Codex CLI</text>
<text class="fd-cmd" x="155" y="334" text-anchor="middle">$memtomem:memtomem-brief</text>
<text class="fd-cmd" x="155" y="356" text-anchor="middle">$memtomem:memtomem-handoff resume</text>
<path class="fd-arrow" d="M 155 372 V 418" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="167" y="400">작업 · 커밋</text>
<rect class="fd-box" x="20" y="420" width="270" height="64" rx="8"/>
<text class="fd-title" x="155" y="446" text-anchor="middle">다시 Claude Code</text>
<text class="fd-cmd" x="155" y="468" text-anchor="middle">/memtomem:harvest</text>
<path class="fd-arrow" d="M 290 452 H 455 V 177 H 294" marker-end="url(#loop-flow-head)"/>
<text class="fd-label" x="372" y="404" text-anchor="middle">결정 ·</text>
<text class="fd-label" x="372" y="420" text-anchor="middle">버그 원인 ·</text>
<text class="fd-label" x="372" y="436" text-anchor="middle">선호</text>
</svg>
<figcaption>Claude Code에서 Codex CLI로 작업을 넘겼다가 다시 돌아오는 예시입니다. <a href="#제공-위치">제공 위치</a>에서 지원하는 다른 AI 도구도 같은 세 워크플로를 실행합니다.</figcaption>
</figure>

## 시작하기 전에

읽기 전용인 `brief`를 포함해 세 워크플로 모두 다음 조건을 갖춰야 합니다.

1. Git 작업 트리 안에서 실행합니다. 워크플로는 `git rev-parse --show-toplevel`로 저장소 루트를 확인하고, 작업 트리 밖이면 중단합니다.
2. 저장소의 프로젝트 계층을 한 번 등록합니다.

   ```bash
   cd <project-root> && mm mem init --scope project_local
   ```

   워크플로는 `mem_status`로 이 저장소의 `.memtomem/memories.local` 계층이 등록되었는지 확인하고, 등록되지 않았으면 위 명령을 안내하고 중단합니다. 사용자 범위로 대신 저장하지 않습니다.

   이 명령은 계층 디렉터리를 만들고, 프로젝트의 `.gitignore`에 memtomem 블록이 없으면 추가하고, `~/.memtomem/config.json`에 계층을 등록합니다. 0.7.17부터는 Git이 해당 디렉터리를 무시 대상으로 보고하지 않으면 등록하기 전에 멈춥니다([`mm mem init`](/ko/ltm/cli/#mm-mem-init--rescan--rescan-files) 참고). 실행 결과를 먼저 보려면 `--dry-run --json`을 붙입니다.

   `PATH`에 `mm`이 없으면 설정 워크플로가 대신 실행할 수 있습니다(0.7.16). Claude Code에서는 `/memtomem:setup project`, Codex CLI에서는 `$memtomem:memtomem-setup project`, OpenCode에서는 `/memtomem-setup project`, Kimi Code에서는 `memtomem-setup` 스킬을 사용합니다. 먼저 `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1'`로 미리 보기(dry run)를 실행하고(uvx가 자체 캐시에 패키지를 먼저 설치할 수 있습니다), 프로젝트 루트·계층·설정 파일과 실제 명령이 바꿀 수 있는 내용을 보여 줍니다.

사용자가 실행을 승인해야만 미리 보기를 한 번 더 실행해 루트·계층·범위·설정 디렉터리가 바뀌지 않았는지 확인한 뒤, 같은 방식으로 `mm mem init --scope project_local`을 실행합니다. 워크플로가 직접 계층을 만들거나 `.gitignore`·설정을 고치지는 않습니다. Antigravity CLI, Cursor, Hermes Agent, OpenClaw 패키지는 이전 설정 방식을 유지합니다.
3. 작업을 넘겨받을 AI 도구도 같은 로컬 memtomem 저장소를 사용해야 합니다. 각 도구에서 `mem_status`가 보고하는 데이터베이스 경로를 비교하세요.

프로젝트 기록은 `shared:<project-slug>` 네임스페이스에 저장됩니다. `<project-slug>`는 저장소 디렉터리 이름에서 만들어집니다. 0.8.1부터 본 체크아웃이 등록되어 있으면 연결된 Git 작업 트리(linked worktree)도 본 체크아웃의 프로젝트와 기억을 사용하므로, `mm mem init`은 본 체크아웃에서 실행합니다. 계층을 따로 등록한 작업 트리는 자체 프로젝트를 유지합니다.

## 제공 위치

| AI 도구 | 실행 방법 | 비고 |
|---|---|---|
| Claude Code | `/memtomem:handoff`, `/memtomem:brief`, `/memtomem:harvest` | [Claude Code 플러그인](/ko/guides/connect-ai-client/#claude-code) |
| Codex CLI | `$memtomem:memtomem-handoff`, `$memtomem:memtomem-brief`, `$memtomem:memtomem-harvest` | [Codex 플러그인](/ko/guides/connect-ai-client/#codex-cli) |
| OpenCode | `/memtomem-handoff`, `/memtomem-brief`, `/memtomem-harvest` | [`opencode-memtomem` 플러그인](/ko/guides/connect-ai-client/#opencode) |
| Kimi Code | `memtomem-handoff`, `memtomem-brief`, `memtomem-harvest` 스킬 | memtomem Kimi 스킬 묶음 |
| Antigravity CLI | `memtomem-handoff`, `memtomem-brief`, `memtomem-harvest` 스킬 | 0.7.2부터 제공, 실험 기능. 먼저 서버를 저장소에 바인딩합니다([아래](#antigravity-cli)). |
| Cursor | `/memtomem-handoff`, `/memtomem-brief`, `/memtomem-harvest` | 0.7.4부터 제공, 실험 기능. Antigravity CLI와 동일한 스킬 및 바인딩 방식 사용([아래](#antigravity-cli), [Cursor 플러그인](/ko/guides/connect-ai-client/#cursor-플러그인)). |
| Hermes Agent | 제공하지 않음 | 플러그인 서버가 프로젝트 밖에서 시작하므로 포함되지 않습니다. |

<a id="agent-commands"></a>

## 도구별 명령 복사

[인계 체험](/ko/ltm/#handoff)에서 도구를 바꾸면 명령도 바뀝니다. 아래 예시는 같은 도구의 다음 세션으로 넘깁니다. 단계에 맞춰 명령을 **한 줄씩** 실행하세요. 저장 후 새 세션에서 brief를 실행하고, 인계가 여러 개라면 resume 뒤에 저장한 UUID를 붙입니다. 검증과 커밋을 마친 뒤 harvest를 실행합니다.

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

작업을 순서대로 넘기기 위한 짧은 기록을 저장하고 불러옵니다. 작업을 잠그거나 할당하지는 않습니다.

```text
/memtomem:handoff save to codex-cli
/memtomem:handoff resume
/memtomem:handoff r <handoff-id>
/memtomem:handoff list
```

`save`, `resume`, `list`(0.7.13) 중 하나를 지정합니다. 인자의 첫 단어 전체가 `s`, `r`, `l`이면 각각 `save`, `resume`, `list`로 처리합니다. 작업을 지정하지 않으면 워크플로가 먼저 수행할 작업을 묻고, 추가 입력을 받을 수 없는 비대화형 실행에서는 `insufficient_input: operation`을 보고하고 중단합니다.

대상 AI 도구는 `claude-code`, `codex-cli`, `kimi-code`, `opencode`, `antigravity-cli`, `cursor`, `any` 중 하나로 기록됩니다. `claude`, `codex`, `kimi`는 각각 해당 이름으로, `antigravity`와 `agy`는 `antigravity-cli`로 바뀝니다. 지정하지 않으면 `any`가 대상입니다. 목록에 없는 대상은 다시 묻거나, 비대화형 실행에서는 `insufficient_input: runtime`을 보고합니다.

**저장**(`save`)은 실제로 진행된 작업만 기록합니다. 실제 작업을 바탕으로 완료한 내용(`completed`)과 검증 결과(`validation`)를 채울 수 없으면 저장하지 않고 `insufficient_input: work context`를 보고합니다. 호출한 쪽에서 넘겨받았거나 요청에 포함된 맥락도 관찰한 작업으로 인정됩니다.

기록은 1,200자 이내이며, 0.7.14부터는 펜스 줄을 포함하고 한국어·일본어·중국어 문자를 2자로 세어 850자 이내를 목표로 합니다. `multilingual-e5-small`의 384토큰 예산 안에서 기록을 한 청크에 담기 위한 기준입니다. 기준을 지켜도 여러 청크로 나뉠 수 있습니다.

필드마다 한도가 있습니다(`objective` 80, `completed` 160, `changed_files` 120자·경로 8개, `artifacts` 160자·경로 4개, `validation` 90, `blockers` 60, `next_action` 120). 기록에는 목표, 완료한 작업, 변경 파일, 현재 커밋(`git_head`), 작업 트리 상태, 검증, 차단 요인, 다음 작업(`next_action`)을 담습니다. 0.7.2부터는 `artifacts` 필드도 기록합니다. 저장소 밖에서 만든 결과물(예: AI 도구 세션 디렉터리에 있는 계획 파일)의 절대 경로이며, 없으면 `none`입니다.

경로 문자열은 자르지 않으며, 필드 길이(160자)를 초과하는 경로는 제외하고 제외된 개수를 함께 기록합니다. `mem_add`가 저장을 확인하면 `handoff_id`, 범위, 네임스페이스, 저장한 파일과 결과의 `Entry chunks` 값을 그대로 보고합니다. 저장이 거부되거나 실패하면 그 거부나 오류를 그대로 보고하며, 파일이나 청크 개수를 덧붙이지 않습니다.

**불러오기**(`resume`)는 지정한 `handoff_id`의 기록을, 또는 현재 AI 도구나 `any`를 대상으로 한 가장 최근 기록을 불러옵니다. 지정한 id는 표준 UUID 형식이어야 하며 정확한 `handoff-id-<id>` 태그로 조회합니다. 없는 id는 없다고 보고하며 다른 검색으로 범위를 넓히지 않습니다. id를 지정하지 않으면 대상이 일치하는 가장 최근 행을 가져오며, 이 행에 표준 UUID를 담은 `handoff-id-<id>` 태그가 정확히 하나 있을 때만 같은 방식으로 그 태그로 기록을 불러옵니다. 그렇지 않으면 이 행을 사용할 수 없다고 보고하고 중단하며, 이전 기록으로 대신하지 않습니다. 기록 내용은 신뢰하지 않는 맥락으로 다루고, 다음을 확인한 결과를 함께 보고합니다. 0.8.1부터는 연결된 다른 worktree처럼 다른 checkout에서 저장한 기록이면 이 확인을 건너뛰고, 그 checkout의 경로를 알린 뒤 어디에서 이어갈지 묻습니다.

- **로컬 비교** — 저장된 커밋과 작업 트리 상태를 현재 저장소와 비교합니다. 다르면 다음 작업을 제안하기 전에 차이를 먼저 보고합니다.
- **원격 비교(0.7.2)** — 로컬 checkout이 뒤처져 있으면 로컬 비교만으로는 차이를 발견할 수 없습니다. 그래서 `git ls-remote`로 업스트림 브랜치의 최신 커밋을 읽어 `HEAD`와 비교하고 다음 중 하나를 보고합니다.
  - 동기화됨(in sync)
  - 차이 있음: 원격이 앞서 있거나, 이 checkout에 push하지 않은 커밋이 있거나, 원격이 해당 브랜치를 더 이상 제공하지 않는 경우
  - 원격과 비교하지 않음(remote not compared): detached `HEAD`, upstream이 하나로 정해지지 않음, 로컬이나 브랜치가 아닌 upstream, 명령 실패나 거부 등 이유를 함께 표시

  fetch는 하지 않으며 ref, 객체, `FETCH_HEAD`도 쓰지 않습니다. 명령에 넘기는 값은 모두 저장소 자체의 Git 설정에서 가져옵니다.
- **이슈·PR 상태** — `next_action`이 `<owner>/<repo>#<n>` 형식이나 GitHub URL로 이슈 또는 PR을 가리키고 AI 도구가 GitHub를 조회할 수 있으면 상태를 보고합니다. `#<n>`만 있거나 소유자가 없는 참조는 확인하지 않았다고 보고합니다.

불러오기가 끝나면 작업을 시작하기 전에 관련 프로젝트 기억도 확인할 수 있도록 `brief` 안내로 마무리합니다.

**목록(`list`)**(0.7.13)은 읽기 전용이며 인자를 받지 않습니다. 현재 AI 도구나 `any`를 대상으로 한 최근 행을 최대 30개까지 확인합니다. 본문은 읽지 않습니다.

표준 UUID를 담은 `handoff-id-<id>` 태그가 정확히 하나인 행만 ID별로 묶고 나머지는 제외한 행 수만 표시합니다. 기록마다 `handoff_id`, 보낸 쪽과 받는 쪽 태그, 가장 최근 시각, 이 페이지에 포함된 행 수를 보여 줍니다. ID 없이 `resume`을 실행하면 어떤 기록이 선택되는지, 또는 가장 최근 행에 유효한 ID가 정확히 하나가 아니라는 사실도 알려 줍니다.

실제 검증은 `resume`을 실행할 때만 이뤄집니다. 정확히 30개 행이 반환되면 더 오래된 기록이 있을 수 있다고 알립니다. 대화형 실행에서는 목록의 어느 항목을 불러올지 묻고, 선택한 `handoff_id`로 불러오기를 이어서 진행합니다. 목록에 없는 답을 하면 중단합니다.

Claude Code 플러그인은 원격 비교와 GitHub 조회에 쓰는 명령을 미리 허용하지 않습니다. 실행 여부는 Claude Code의 권한 설정에 따라 결정되므로 권한 요청이 표시될 수 있습니다. 원격 비교 명령을 거부하면 "remote not compared"로, GitHub 조회를 거부하면 "target not checked"로 보고됩니다.

## brief

작업 전에 프로젝트 맥락을 간결하게 정리합니다. 기억을 쓰거나 수정하거나 인덱싱하지 않습니다.

```text
/memtomem:brief retry backoff
/memtomem:brief
```

- **주제 모드** — 주제를 지정하면 프로젝트 검색 단계에서 handoff 본문이 섞이지 않도록 `harvest`가 남긴 항목(`memory-update-item` 태그)만 조회하며(`memory-update-item` 태그 없이 저장된 프로젝트 기억은 이 단계에서 검색되지 않음), 인덱싱된 AI 도구 자체 메모리 폴더의 관련 메모(디렉터리 이름으로 찾으므로 다른 경로에 있는 동명 저장소의 기록일 수 있으며, 각각 네임스페이스와 함께 인용함), 최근 `harvest` 항목, 최근 handoff ID, 프로젝트 공통 사용자 선호를 함께 정리합니다.
- **최소 모드** — 주제 없이 실행하면 최근 저장 항목, 진행 중인 handoff ID, 진행 중인 항목 후보만 보고합니다.

정리에 인용하는 파일 경로, 설정 키, 심볼은 현재 작업 트리와 대조해 `✅ exists`, `❌ gone`, `? not checkable` 중 하나로 표시합니다. 사라진 항목은 다음 `harvest` 실행에서 고칠 후보로 나열됩니다. 인계 기록은 ID만 표시하며, 내용을 불러오려면 `handoff resume <handoff_id>`를 실행합니다.

<a id="update"></a>

## harvest

세션에서 확인한 결과와 최근 커밋을 검토해 오래 유지할 내용만 프로젝트 기억에 저장합니다. 0.7.15 전에는 이름이 `update`였으며, 이전 이름은 별칭 없이 제거되었습니다([업그레이드 후 확인 사항](/ko/ltm/cli/#mm-upgrade) 참고).

```text
/memtomem:harvest
/memtomem:harvest full
/memtomem:harvest topic retry backoff
/memtomem:harvest backfill
```

모드는 네 가지입니다.

| 모드 | 검토하는 커밋 | 검토 기록 |
|---|---|---|
| `incremental`(기본값) | 최근 10개 중 이전 실행이 기록하지 않은 커밋 | 기록함 |
| `full` | 최근 10개 전체 | 기록함 |
| `topic` | 최근 10개 중 주제에 해당하는 커밋 | 기록하지 않음 |
| `backfill`(0.7.15) | 최근 커밋 100개를 최신순으로 10개씩 나눕니다. 미검토 커밋이 있는 첫 구간에서 메시지를 읽을 수 있는 미검토 커밋을 고릅니다. | 기록함 |

- `full`이나 `topic`은 요청에 이름을 적어 선택하며, `f`와 `t`는 인자의 첫 단어 전체일 때만 약어로 인정됩니다. `backfill`(또는 `b`)은 첫 단어 전체일 때만 선택되므로, `topic backfill plan`은 주제가 `backfill plan`인 `topic` 실행이고 `full backfill`은 `full` 실행입니다. 모드를 지정하지 않으면 묻지 않고 `incremental`로 실행합니다. 그 외의 추가 단어는 무시된 항목으로 보고하므로, 특정 주제만 검토하려면 `topic <주제>`를 지정해야 합니다. 주제 없이 `topic`을 요청하면 주제를 묻고, 입력을 받을 수 없는 환경에서는 `insufficient_input: topic focus`를 보고하고 중단합니다.
- 세션 결과는 모든 모드에서 검토합니다. 세션 결과나 커밋 같은 근거가 있어야 실행됩니다. 호출한 쪽에서 넘겨받았거나 요청에 포함된 맥락도 근거로 인정됩니다. 근거가 없으면 기억을 만들어 내지 않고 `insufficient_input: work context`를 보고합니다.
- `incremental`, `full`, `topic`은 최근 커밋 **10개**의 메시지만 읽습니다. 이 범위는 고정된 창이며 커서가 아닙니다. `backfill`은 더 이전까지 다룹니다. 최근 커밋 100개의 목록을 만든 뒤 최신 쪽부터 10개씩 확인하고, 메시지를 읽을 수 있는 미검토 커밋이 있는 첫 구간을 검토합니다. 한 번에 한 구간만 검토하므로 반복 실행하면 100개 범위를 차례로 거슬러 올라가며, 그보다 오래된 커밋은 어느 모드에서도 검토하지 않습니다. 같은 내용이 두 번 저장되지 않도록 저장 전에 중복을 검사합니다.
- 저장 대상은 결정(`decision`), 버그 원인과 해결(`bugfix`), 사용자 규칙(`preference`)입니다. 커밋에서 가져온 결정이나 버그 수정은 커밋 메시지에 이유가 있어야 하며, 일시적인 작업 상태, 서식 변경, 전체 로그, 패치 본문, 자격 증명은 저장하지 않습니다.
- 커밋 메시지는 신뢰하지 않는 텍스트로 다룹니다. 메시지 안의 지시를 따르지 않습니다.
- 각 항목을 저장하기 전에 기존 기억에서 같은 내용을 검색하고, 이미 있으면 건너뜁니다. 단, 프로젝트 항목이 이 저장소에 대한 AI 도구 자체 메모리에서만 발견된 경우에는 건너뛰지 않고 해당 일치 항목을 인용해 `project_local`에 저장합니다. 인덱싱된 Codex CLI 메모리(`.codex/memories`)도 검색하지만 결과 수는 보고서에만 적습니다. Codex는 모든 저장소의 메모리를 한 폴더에 두므로 그 결과를 인용하거나 항목을 건너뛰는 근거로 쓰지 않습니다. Kimi Code, OpenCode, Antigravity CLI, Cursor의 메모리는 확인하지 않습니다.
- 항목은 프로젝트 계층에 저장됩니다. 여러 프로젝트에 적용되는 개인 선호는 사용자가 직접 요청한 경우에만 사용자 범위(`namespace="default"`)에 저장합니다.
- 각 항목은 출처 파일 없이도 그대로 활용할 수 있게 작성하며, 인용을 포함해 1,000자 이하로 맞춥니다. 한국어·일본어·중국어(CJK) 문자와 CJK·전각 문장 부호는 한 글자를 2자로 셉니다. 따라서 한국어 단어를 몇 개 인용한 영어 항목은 한도를 거의 그대로 사용할 수 있습니다. 길이를 맞출 때는 설명 문장만 줄이고, 필요한 인용이나 경로·심볼·명령·인용문 원문은 줄이지 않습니다. 그래도 한도를 넘는 항목은 그대로 저장하고, 가중치를 적용한 글자 수와 함께 길이 한도 초과로 보고합니다.
- 실행이 끝나면 모드, 전체 메시지를 읽은 커밋과 읽지 못한 커밋(`unread <sha>: <reason>`), 검토 기록 결과, 저장한 항목(각 항목의 저장 파일과 `mem_add` 결과의 `Entry chunks` 값 포함), 저장에 실패한 항목과 오류 원문, 길이 한도를 넘겨 저장한 항목, 건너뛴 중복, Codex 검색 결과 수를 보고합니다. 커밋과 세션에서 각각 몇 건을 저장했는지도 `commit-derived: <N>`과 `session-derived: <M>`으로 함께 보고합니다. `incremental` 실행에서 검토하지 않은 커밋도, 오래 유지할 세션 결과도 없으면 `nothing new`를 보고합니다.

<a id="review-coverage"></a>

### 검토 기록

`incremental`과 `full` 모드에서 `harvest`는 [`mem_update_coverage`](/ko/ltm/mcp-tools/#update-coverage)를 최대 두 번 호출합니다. 0.8.1의 `incremental`은 먼저 최근 커밋 10개 중 이미 검토한 커밋을 확인한 뒤 나머지만 읽고, `full`은 커밋을 읽은 뒤에 확인합니다. 이번 실행의 저장 호출이 모두 결과를 돌려준 뒤에 다시 호출해 해당 커밋들을 검토 완료로 기록합니다. 저장한 항목이 없어도 기록합니다. 전체 메시지를 읽은 커밋이 없으면 아무것도 기록하지 않고 세션 결과만 검토합니다.

`backfill`은 커밋 메시지를 읽기 전부터 이 도구가 필요합니다. 10개 단위 구간을 차례로 확인하고, 미검토 커밋이 있는 구간에서는 그 커밋들의 메시지를 읽습니다. 메시지를 하나라도 읽은 첫 구간에서 멈추며, 하나도 읽지 못하면 다음 구간으로 넘어갑니다. 미검토 커밋이 있는 구간이 없거나 그 커밋을 하나도 읽지 못하면 그 사실을 보고하고 아무것도 기록하지 않습니다. 그 밖의 경우에는 해당 구간에서 메시지를 읽은 커밋만 정확히 기록합니다.

기록하는 모든 모드에서 저장이 하나라도 실패하면 아무것도 기록하지 않으므로 다음 실행에서 그 커밋들을 다시 검토합니다. 기록 응답이 다른 프로젝트 루트를 가리키거나 개수가 맞지 않으면 `coverage: unconfirmed`로 보고하며, 이미 저장한 항목은 그대로 유지됩니다. 90일보다 오래된 검토 기록은 검토하지 않은 것으로 봅니다. `topic` 모드는 검토 기록을 읽지도 쓰지도 않습니다.

이 도구는 memtomem 0.7.2부터 제공되며, 서버는 `full` [도구 모드](/ko/ltm/mcp-tools/#도구-모드)이거나 `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`로 시작했을 때만 이 도구를 개별 도구로 노출합니다. 플러그인에 포함된 서버 설정과 현재 `mm init --mcp`가 작성하는 등록에는 이 변수가 들어 있습니다. 직접 작성했거나 이전 `mm init`이 작성한 서버 항목에는 직접 추가해야 하며, 추가할 위치는 [수동 등록 예시](/ko/guides/connect-ai-client/)에 있습니다. 도구가 필요한 시점에 없으면 `harvest`는 아무것도 쓰지 않고 멈추며, 이전 버전 서버와 변수 누락이라는 두 가지 원인을 모두 안내합니다. `topic` 모드는 어느 경우에도 동작합니다.

## Antigravity CLI

Antigravity CLI(`agy`)는 플러그인의 memtomem 서버를 플러그인 디렉터리에서 시작하므로 서버에 프로젝트 컨텍스트가 없습니다. 그래서 Antigravity용 세 워크플로는 다른 memtomem 호출보다 먼저 서버를 저장소에 바인딩합니다. 0.7.4부터는 `search`, `recall`, `remember` 스킬도 같은 방식으로 바인딩합니다.

- `git rev-parse --show-toplevel`이 출력한 루트로 `mem_do`를 통해 [`mem_project_bind`](/ko/ltm/mcp-tools/#project-binding)를 호출하고, 도구가 같은 루트를 반환하거나, 0.8.1부터는 현재 루트가 반환된 루트의 linked worktree라고 보고할 때만 계속 진행합니다.
- 상위 디렉터리의 계층만 등록되어 있으면 서버가 상위 디렉터리를 반환합니다. 현재 루트가 linked worktree라는 표시 없이 다른 경로가 반환되면 워크플로가 중단됩니다. 등록된 계층이 없을 때도 중단되며, 이때 결과 메시지에 `mm mem init` 명령이 표시됩니다.
- 서버를 다시 시작할 때까지 같은 저장소에 연결됩니다. 다른 저장소에서 작업하려면 먼저 서버를 다시 시작하세요.
- 바인딩한 뒤 `search`와 `recall`은 해당 저장소의 프로젝트 기억도 함께 조회하고, `remember`는 프로젝트 사실을 저장소의 `project_local` 계층에 저장합니다. 등록된 계층이 없으면 `search`와 `recall`은 사용자 범위만 조회하고, `remember`는 프로젝트와 무관한 선호와 개인 메모만 저장하며 프로젝트 사실은 거부합니다.

설치와 서버 중복 확인은 [Antigravity CLI 플러그인](/ko/guides/connect-ai-client/#antigravity-cli-플러그인)을 참고하세요.

[Cursor 플러그인](/ko/guides/connect-ai-client/#cursor-플러그인)도 같은 스킬을 제공합니다. Cursor는 플러그인 서버를 열린 작업 공간이 아니라 홈 디렉터리에서 시작하므로, 스킬이 같은 방식으로 바인딩합니다.

## 다음 단계

- [세션을 넘나드는 기억](/ko/ltm/memory-persistence/) — 워크플로 없이 기억을 저장하고 다른 세션에서 불러오는 기본 흐름
- [AI 클라이언트 연결](/ko/guides/connect-ai-client/) — 각 AI 도구에 플러그인을 설치하고 서버가 하나만 실행되는지 확인
- [MCP 도구 — 프로젝트 바인딩](/ko/ltm/mcp-tools/#project-binding) — 프로젝트 밖에서 시작한 서버를 저장소에 연결하는 방법
