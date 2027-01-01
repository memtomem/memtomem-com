---
title: LTM MCP 도구
description: memtomem이 MCP 클라이언트에 기억 도구를 제공하는 방식.
---

memtomem의 장기 기억 기능을 MCP로 호출할 수 있습니다. 기본 모드인 `core`에서는 자주 쓰는 도구만 목록에 표시해 에이전트가 확인할 항목을 줄입니다. 나머지는 `mem_do`로 호출하세요.

## 도구 모드

MCP 클라이언트 설정의 `MEMTOMEM_TOOL_MODE`로 모드를 지정합니다.

| 모드 | 노출 도구 | 권장 상황 |
|---|---|---|
| `core` (기본) | `mem_do` 포함 총 9개 | 일반적인 에이전트 작업에 권장 |
| `standard` | `mem_do` 포함 39개 | 자주 쓰는 관리 도구를 목록에 표시할 때 |
| `full` | 현재 도구 98개 | 디버깅, 문서화, 많은 도구를 잘 다루는 클라이언트 |

다음 예시는 MCP 서버만 수동으로 연결할 때 사용합니다. 클라이언트 플러그인이 이미 memtomem을 제공한다면 항목을 추가하기 전에 [AI 클라이언트 연결](/ko/guides/connect-ai-client/)에서 서버가 중복 실행되는 조건을 확인하세요.

예시:

```json
{
  "mcpServers": {
    "memtomem": {
      "command": "memtomem-server",
      "env": { "MEMTOMEM_TOOL_MODE": "core" }
    }
  }
}
```

등록된 도구를 모드와 별도로 목록에 따로 표시하려면 `MEMTOMEM_EXTRA_TOOLS`에 쉼표로 구분해 지정합니다(예: `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`). 서버를 실행하는 환경에 설정해야 하며, 서버는 시작할 때 이 값을 읽으므로 변경한 뒤에는 서버를 재시작합니다. 서버에 등록되지 않은 이름은 로그에 기록되고 무시됩니다.

플러그인에 포함된 서버와 `mm init --mcp`가 작성하는 모든 등록은 [`harvest` 워크플로](/ko/ltm/project-workflows/#review-coverage)를 위해 `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`를 설정합니다. 이 워크플로를 실행하는 클라이언트에 직접 작성하는 등록에도 같은 값이 필요합니다.

## Core 모드

`core` 모드에서는 일상적인 기억 작업에 필요한 도구만 표시됩니다.

| 도구 | 용도 |
|---|---|
| `mem_status` | 서버, 스토리지, 임베딩, 인덱스 상태 확인 |
| `mem_stats` | 인덱스 통계 반환 |
| `mem_add` | 새 기억 저장 |
| `mem_search` | 인덱싱된 기억 하이브리드 검색(0.7.8부터 선택형 서버 처리 시간 예산 `deadline_ms` 지원) |
| `mem_recall` | 최근 또는 날짜 필터 기반 기억 조회 |
| `mem_index` | 파일 또는 디렉터리 인덱싱 |
| `mem_list` | 인덱싱된 기억 / 소스 목록. 한 페이지에 `limit`개(1–500, 기본 50)를 보여 주며, 다음 페이지는 이전 결과의 "More:" 줄에 있는 `cursor`를 넘겨 조회합니다. |
| `mem_read` | 인덱싱된 원본 파일 읽기 |
| `mem_do` | 나머지 기능으로 요청 전달 |

AI 도구에 자연어로 작업을 요청하면 필요한 core 도구를 선택합니다.

## `mem_do`

`mem_do`는 나머지 기능을 호출하는 공통 도구입니다. `action`과 선택 사항인 `params`를 받습니다.

```text
mem_do(action="help")
mem_do(action="help", params={"category": "context"})
mem_do(action="help", params={"action": "dedup_scan"})
mem_do(action="schedule_list")
mem_do(action="context_diff", params={"scope": "project_shared"})
mem_do(action="version")
```

설치된 버전에서 사용할 수 있는 액션은 MCP 클라이언트에서 `mem_do(action="help")`를 호출해 확인하세요. 도움말은 `category`(범주 전체와 사용 안내) 또는 `action`(액션 하나의 파라미터) 중 하나를 받으며, 다른 키는 거부합니다.

v0.8.1은 현재 도구 98개와 `mem_do` 액션 96개를 제공합니다. 0.8.1에서 `mem_why`([`mm why`](/ko/ltm/cli/#mm-why-question)), `mem_verify_code`([`mm memory verify`](/ko/ltm/cli/#mm-memory-verify)), `surface` 액션이 추가되었습니다. `surface`는 클라이언트 훅에서 사용하며 개별 도구는 없습니다. 0.8.0에서 `mem_entity_graph`가 추가되었습니다([엔티티 그래프](#entity-graph)). 0.7.16에서 `collection_list`·`collection_search` 액션, 0.7.15에서 `mem_decision_record`, 0.7.11에서 `mem_dedup_remove`가 추가되었고, 0.7.9에서 Context Gateway 쓰기 도구 9개가 MCP에서 제거되어 쓰기 작업은 `mm context` CLI로 실행하며, MCP에는 읽기 전용 `context_detect`, `context_diff`, `context_compose`만 유지됩니다. 0.7.8에서 `hermes_mirror_apply` 액션이 추가되었고, 0.7.2에서 `mem_update_coverage`가 추가되었으며([업데이트 커버리지](#update-coverage)), 0.7.1에서 `mem_project_bind`가 추가되었습니다([프로젝트 바인딩](#project-binding)). Pinned Context(고정 컨텍스트)는 `mem_pinned_list/get/set/delete`와 `mem_context_compose`를 제공합니다. 검토 우선 흐름에는 `mem_formation_scan`과 `mem_candidate_propose/list/review/recover/evidence`가 있습니다. `full` 모드에는 Quality Lab에서 같은 조건으로 검색을 다시 실행할 때 쓰는 `mem_quality_replay`도 포함됩니다. ID 기반 `edit`와 `delete`는 관리 디렉터리, 등록된 프로젝트 계층, `~/.memtomem/uploads` 밖에서 경로를 직접 지정해 인덱싱한 청크를 `source_unmanaged`로 거부합니다(0.7.9).

`mem_do(action="version")`은 서버 버전, 기능 목록, 실제 임베딩·리랭커 실행 환경을 반환합니다. `runtime_profile`에는 빠진 선택 의존성이 표시되며 비밀값은 포함하지 않습니다.

`mem_candidate_propose(content, source, source_ref, idempotency_key)`는 민감 정보를 검사한 뒤 검토 대기 후보를 만듭니다. 장기 기억에는 바로 저장하지 않으며 승인된 후보만 일반 쓰기 단계로 넘어갑니다. 같은 `idempotency_key`로 동일한 내용을 다시 보내면 기존 대기 후보를 반환하고, 다른 내용을 보내면 거부합니다.

`mem_candidate_evidence`는 호출자의 범위 안에 인덱싱된 기억과 후보를 비교합니다. 다른 대기 후보나 Pinned Context와 비교하지 않으며, 충돌 가능성 표시는 사실 판정이나 자동 승인·거부가 아닙니다.

## OpenCode

OpenCode에 공개 플러그인이나 수동 로컬 서버로 memtomem을 등록하는 방법과, 둘을 함께 설정했을 때 어느 서버가 실행되는지는 [OpenCode 연결 안내](/ko/guides/connect-ai-client/#opencode)에서 다룹니다. 도구 노출과 관련해서는 다음 두 가지를 확인하세요.

- 공개 플러그인은 서버를 `core` 모드로 실행하고 `memtomem_mem_do`를 기본으로 거부하므로, `mem_do`를 거치는 액션을 사용하려면 먼저 권한을 바꿔야 합니다. 자세한 내용은 [플러그인 권한](/ko/guides/connect-ai-client/#opencode)을 참고하세요.
- 수동 서버의 도구 모드는 `opencode.json`의 `mcp` 아래 서버 항목에서 `environment` 키에 `MEMTOMEM_TOOL_MODE`로 지정합니다. OpenCode는 `env` 대신 `environment` 키를 사용합니다.

## 자주 쓰는 액션

| 범주 | 예시 |
|---|---|
| `namespace` | `ns_list`, `ns_set`, `ns_assign`, `ns_update`, `ns_rename`, `ns_delete` |
| `tags` | `tag_list`, `tag_rename`, `tag_merge`, `tag_delete`, `auto_tag` |
| `sessions` | `session_start`, `session_end`, `session_list`, `project_bind` |
| `scratch` | `scratch_set`, `scratch_get`, `scratch_promote` |
| `context`, `pinned` | `context_detect`, `context_diff`(`context`), `context_compose`(`pinned`). 쓰기 작업은 0.7.9부터 `mm context` CLI 전용 |
| `maintenance` | `dedup_scan`, `dedup_merge`, `dedup_remove`, `decay_scan`, `decay_expire`, `cleanup_orphans` |
| `coverage` | `update_coverage` |
| `data`, `importers` | `export`, `import`(`data`), `import_obsidian`, `import_notion`, `ingest`(`importers`) |
| `analytics` | `quality_replay`, `activity`, `timeline`, `eval`, `reflect` |
| `decisions` | `decision_record`(0.7.15). 결정 지점 하나(에이전트가 제시한 선택지, 추천과 그 이유, 사용자가 고른 것)를 이 프로젝트의 `project_local` 계층 `shared:<project>`에 기록 |
| `collections` | `collection_list`, `collection_search`(0.7.16, [아래](#live-search-collections) 참고) |
| `entity` | `entity_scan`, `entity_search`, `entity_graph`(0.8.0, [아래](#entity-graph) 참고) |

첫 열은 `mem_do` 도움말이 받는 범주 이름입니다. 예: `mem_do(action="help", params={"category": "coverage"})`.

0.7.10부터 `export`(`mem_export`)는 `output_file`로 경로가 아닌 파일 이름만 받아 `~/.memtomem/exports/`에 쓰며, 결과에 전체 경로를 표시합니다. 이름에는 ASCII 영문자, 숫자, `.`, `_`, `-`만 쓸 수 있습니다(최대 64자, 하이픈으로 시작하거나 마침표로 끝날 수 없으며 Windows 장치 이름 불가). 예: `backup.json`. `~/backup.json` 같은 경로를 넘기면 거부하고 아무것도 내보내지 않으며, `exports` 디렉터리가 심볼릭 링크나 정션이어도 거부합니다. `import`는 계속 경로를 받으며, Web UI의 내보내기·가져오기는 바뀌지 않았습니다.

<a id="entity-graph"></a>

## 엔티티 그래프

`mem_entity_graph`(0.8.0)는 한 엔티티가 무엇과 연결되어 있는지, 또는 두 엔티티가 어떻게 연결되는지 보여 줍니다. 같은 청크에 함께 나오는 두 엔티티를 연결하며, 연결마다 근거가 된 청크를 표시합니다.

```text
mem_do(action="entity_graph", params={"entity": "Redis"})
mem_do(action="entity_graph", params={"entity": "Redis", "connect_to": "Postgres"})
mem_do(action="entity_graph", params={"entity": "Redis", "neighbor_types": ["decision"], "as_of": "2026-Q3"})
```

- `entity`에는 정확한 값을 지정하며 대소문자는 구분하지 않습니다. 같은 값이 여러 유형(`person`, `date`, `decision`, `action_item`, `technology`, `concept`)으로 저장되어 있으면 `entity_type`도 지정합니다.
- `connect_to`를 생략하면 연결이 강한 순서로 이웃 엔티티를 보여 줍니다. `limit`으로 개수를 정하고(기본 15, 최대 100), `neighbor_types`로 유형을 제한합니다.
- `connect_to`를 지정하면 두 엔티티를 잇는 경로 중 찾아낸 가장 짧은 경로를 반환합니다. 경로 길이는 `max_hops`로 제한합니다(기본 3, 최대 4).
- `namespace`, `scope`, `as_of`는 검색과 같은 규칙을 따릅니다. `valid_to`로 만료된 노트는 `as_of`가 유효 기간에 들지 않는 한 제외됩니다.
- 호출할 때마다 엔티티 인덱스에서 계산하므로 따로 다시 만들 것이 없습니다. 엔티티 추출이 완료되지 않았다는 안내가 나오면 `mem_do(action="entity_scan")`을 실행합니다.

<a id="live-search-collections"></a>

## 실시간 검색 컬렉션

`collection_list`와 `collection_search`(0.7.16, `collections` 범주)는 [`mm collection`](/ko/ltm/cli/#mm-collection) 검색을 MCP에서 실행합니다. 개별 도구 없이 `mem_do` 액션으로만 제공되므로 `full` 모드나 `MEMTOMEM_EXTRA_TOOLS`로도 따로 노출되지 않습니다.

```text
mem_do(action="collection_list")
mem_do(action="collection_search", params={"collection": "slack", "query": "release approval"})
```

- memtomem에 로컬 stdio로 연결해야 합니다. 직접 연결하거나 같은 사용자의 공유 데몬을 거칠 수 있으며, HTTP·SSE 전송은 거부합니다.
- 먼저 `mm collection connect`로 제공자를 연결합니다. macOS와 Linux에서는 MCP 서버가 실행되는 환경에 `collections` extra도 설치합니다.
- 플러그인에 포함된 서버는 이 extra가 없는 `memtomem[onnx]`로 실행되므로, macOS와 Linux에서는 `mm` CLI에 extra가 있어도 이 서버의 `collection_search`가 `keyring_unavailable`을 반환합니다. 이런 환경에서 플러그인을 사용한다면 컬렉션은 CLI로 검색합니다(`mm collection search`, `[all]` 설치에 포함).
- 검색할 때마다 검색어가 Notion이나 Slack으로 전송되며, 최대 10개의 결과를 JSON으로 반환합니다. Notion 검색 범위 규칙과 오류 코드는 [`mm collection`](/ko/ltm/cli/#mm-collection)을 참고하세요.

<a id="duplicate-warning"></a>

## 중복 경고

`mem_add`는 기억을 저장한 뒤, 새로 생성된 청크의 저장 벡터를 기본 검색 대상 네임스페이스의 기존 청크와 비교합니다. `archive:*` 같은 시스템 네임스페이스는 제외하며, 활성 세션의 네임스페이스로 범위를 좁히지 않습니다. 충분히 가까운 기존 청크가 있으면 결과 끝에 `⚠ Similar memories found:`와 함께 최대 세 개를 표시하고, 각 항목의 저장소 유사도를 백분율이 아닌 `(dense 0.97)` 형식으로 보여 줍니다. 경고와 관계없이 기억은 저장됩니다. 0.7.2부터는 별도 검색 대신 이 저장된 벡터를 직접 비교하므로, 방금 추가한 기억 자신을 중복으로 보고하지 않으며 리랭커 모델 사용 여부와 관계없이 같은 방식으로 동작합니다.

- 복사했거나 표현만 바꾼 내용이라도 저장된 벡터 유사도가 기준값 이상이면 경고가 표시될 수 있습니다. 점수는 제목을 포함한 항목 전체와 임베딩 모델에 따라 달라지며, 기준값은 여러 모델로 보정할 때까지 잠정값입니다. 경고가 없다고 해서 중복이 없다는 뜻은 아닙니다.
- 이번 쓰기로 만든 청크는 비교에서 제외합니다. 같은 파일의 이전 항목이 새 기억과 한 청크로 합쳐진 경우도 포함됩니다.
- 템플릿을 적용한 뒤의 내용이 20자 이하이거나, 벡터가 없는 저장소(키워드 전용)이면 검사하지 않습니다.

중복을 정리하려면 `mem_do(action="dedup_scan")`으로 후보 쌍을 확인합니다. 한 번의 호출은 청크 ID 순서로 최대 `max_scan`개(기본값 500)의 청크를 검사합니다. 검사하지 않은 청크가 남아 있으면 출력의 마지막 줄 끝에 `continue with after="<chunk-id>"`처럼 이어서 검사할 값이 표시됩니다. 마지막 줄에 `reached the end of the store`가 표시될 때까지 이 값을 다시 전달합니다.

```text
mem_do(action="dedup_scan", params={"after": "<chunk-id>"})
```

한 검사 범위에 `limit`(기본값 50, 최대 500)보다 많은 쌍이 있으면 마지막 줄에 생략한 쌍의 수가 표시됩니다. 생략한 쌍을 보려면 같은 위치에서 `limit`를 높여 다시 검사합니다. 한 범위에 500쌍보다 많으면 한 번의 호출로 모두 볼 수 없습니다.

0.7.14부터는 이때 마지막 줄에 같은 `after`와 함께 넘길 다음 `offset`이 표시됩니다. 마지막 줄이 현재 범위에 대해 안내하는 대로(`limit`를 높이거나 다음 `offset`을 넘겨) 더 안내가 없을 때까지 검사한 뒤에, 다음 `after`로 `offset` 없이 이어서 검사합니다. 페이지는 매번 같은 목록이 나올 때만 이어집니다. 완전히 같은 사본은 안정적이지만, 벡터 기준선 근처의 유사 쌍은 순서가 보장되지 않습니다. 또한 나누어 검사하는 것은 저장소 전체를 한 번에 검사하는 것과 같지 않습니다. 내용 해시가 같은 정확한 중복은 한 검사 범위 안에서만 짝을 지으므로, 서로 다른 범위에 있는 중복은 유사 중복 검색으로만 찾을 수 있으며 키워드 전용 저장소는 이 검색을 실행하지 않습니다. 확인한 쌍은 다음 두 방법 중 하나로 처리합니다.

```text
mem_do(action="dedup_merge", params={"keep_id": "<chunk-id>", "delete_ids": ["<chunk-id>"], "dry_run": false})
mem_do(action="dedup_remove", params={"remove_id": "<chunk-id>", "keep_id": "<chunk-id>"})
```

- `dedup_merge`는 인덱스 행만 삭제합니다. 파일에는 내용이 그대로 남아 있으므로 다음 인덱싱 때 다시 나타납니다. `"dry_run": false`를 지정하지 않으면 병합을 미리보기만 합니다.
- `dedup_remove`(0.7.11)는 `remove_id`에 해당하는 줄을 파일에서 삭제한 뒤, 파일이 있는 청크에 `mem_delete`를 실행할 때와 같은 방식으로 파일을 다시 인덱싱합니다. 두 청크의 원본 파일이 모두 있어야 합니다. 원본 파일이 사라진 청크를 지우려면 `mem_delete(chunk_id=...)`를 사용합니다. 0.7.14부터 이 호출은 해당 인덱스 행만 제거하고 같은 파일의 다른 청크는 그대로 두며, 그 밖의 거부 조건(`project_shared` 확인, memtomem이 관리하지 않거나 읽기 전용으로 설정된 소스)도 그대로 적용합니다. `dedup_remove`는 쓰기 전에 두 청크를 모두 확인합니다. 각 청크의 파일과 저장된 행이 그 파일의 마지막 인덱스 기록(index receipt)과 일치해야 하고, 두 청크가 서로 다른 파일에 있어야 하며, 어느 파일에도 다른 하드 링크 이름이 없어야 합니다. 0.8.1부터는 내용이나 맥락이 다른 쌍과, `--entry-files`로 설정한 저장소의 공유 기억도 거부합니다. 0.7.17 이하에서 업그레이드했다면 `mm index <file>`을 한 번 실행해 인덱스 기록을 갱신하세요. 조건을 충족하지 않으면 해당 청크와 이유를 표시하고 아무것도 삭제하지 않습니다. 확인에 필요한 인덱스 기록은 일반 `mm index <file>`이 작성합니다. `mm index --force`, 메모리 쓰기가 실행하는 재인덱싱, `indexing.enrich_chunk_context`나 `indexing.auto_summarize`를 켠 인덱싱은 이 기록을 작성하지 않습니다. 두 청크의 의미가 같은지까지 보장하지는 않으므로 삭제하기 전에 두 청크를 모두 읽어 봅니다. `remove_id`가 `project_shared` 청크이면 `"confirm_project_shared": true`도 지정해야 합니다.

<a id="project-binding"></a>

## 프로젝트 바인딩

프로젝트 컨텍스트는 서버의 작업 디렉터리에서 정해집니다. 호스트가 stdio 서버를 다른 위치에서 시작하면(Hermes Agent와 Antigravity CLI 플러그인은 플러그인 디렉터리에서 시작합니다) `project_local`을 찾을 수 없습니다. 0.7.1에 추가된 `mem_project_bind`는 이런 서버를 등록된 계층(tier)이 있는 프로젝트에 고정합니다.

```text
mem_do(action="project_bind", params={"project_root": "/absolute/path/to/project"})
```

바인딩한 뒤에는 프로젝트 컨텍스트를 사용하는 기억 도구가 해당 프로젝트를 기준으로 동작합니다. 검색, 회상, 추가, ID 기반 읽기·편집, Pinned Context가 여기에 해당합니다. `mem_list`는 계속 저장소 전체를 대상으로 하며, Context Gateway의 `context_*` 액션과 상태 점검(health watchdog)은 계속 작업 디렉터리를 사용합니다.

- stdio 서버에서만 동작합니다. streamable HTTP에서는 여러 클라이언트가 컨텍스트 하나를 공유하기 때문입니다.
- `project_root`는 계층이 등록된 프로젝트(`mm mem init --scope project_local`) 안의 절대 경로이거나, 0.8.1부터는 그 프로젝트의 linked worktree 안의 절대 경로여야 합니다. 그렇지 않으면 호출이 거부됩니다.
- 바인딩은 MCP 세션마다 한 번만 설정되며 변경할 수 없습니다. 독립 실행되는 stdio 서버는 세션 하나만 처리하므로, 다른 프로젝트에 바인딩하려면 서버를 다시 시작해야 합니다. [공유 데몬](/ko/ltm/cli/#shared-daemon)에서는 클라이언트 연결마다 세션과 바인딩이 따로 있으므로, 데몬을 중지하지 않고 새 연결에서 다른 프로젝트에 바인딩할 수 있습니다. 서버의 작업 디렉터리가 이미 다른 등록된 프로젝트 안에 있으면 거부됩니다.
- 나중에 계층 등록을 해제하면 기존 프로젝트에서 계속 읽을 수 있지만 그 계층에는 새 기억을 추가할 수 없습니다. Pinned Context는 서버를 다시 시작할 때까지 다시 확인하지 않습니다. 그동안 `mem_status`가 `bound_project_unregistered` 경고를 표시하므로 서버를 다시 시작하거나 `mm mem init`으로 계층을 다시 등록합니다.

0.7.2부터 Antigravity CLI 플러그인의 프로젝트 워크플로(`handoff`, `brief`, `harvest`)는 실행 중인 저장소에 서버를 바인딩합니다. 자세한 내용은 [프로젝트 워크플로](/ko/ltm/project-workflows/#antigravity-cli)를 참고하세요. 바인딩된 뒤 Antigravity의 `remember` 워크플로는 프로젝트 사실을 저장소의 `project_local` 계층에 저장하며, 등록된 계층이 없으면 거부합니다. Hermes Agent 플러그인의 워크플로는 프로젝트를 바인딩하지 않으며, `remember` 워크플로는 항상 사용자 범위에 저장합니다.

<a id="update-coverage"></a>

## 업데이트 커버리지

`mem_update_coverage`(0.7.2)는 최근 커밋을 검토하는 작업이 이미 읽은 커밋 SHA 집합을 프로젝트별로 기록합니다. 커서가 아닌 집합입니다. 이 도구는 `coverage` 범주에 속하므로(0.7.16부터, 이전에는 `maintenance`) 기본 모드에서는 `mem_do`로 호출합니다.

```text
mem_do(action="update_coverage", params={"shas": ["<40-hex sha>", "<40-hex sha>"]})
mem_do(action="update_coverage", params={"shas": ["<40-hex sha>"], "record": true, "run_id": "<uuid>"})
```

- `shas`에는 중복 없이 40자 소문자 전체 SHA를 1~10개 전달합니다. 서버는 형식만 검사하며 `git`을 실행하지 않습니다.
- `record=false`(기본값)이면 전달한 SHA 중 검토 기록이 없거나 90일보다 오래된 기록만 있는 것(0.7.15)을 전달한 순서대로 반환합니다.
- `record=true`이면 SHA를 검토 완료로 기록하고, 필수 인자인 `run_id`(소문자 표준 UUID)를 출처로 함께 저장합니다. 전체 메시지를 읽은 커밋만 대상으로 하고, 실행의 마지막 `mem_add`가 끝난 뒤에 기록해야 하며, 한 주제로 범위를 좁힌 검토는 아무것도 기록하지 않습니다. 기록할 때 90일이 지난 행은 정리됩니다.
- 프로젝트 컨텍스트가 필요합니다. 계층이 등록된 프로젝트 안에서 서버를 시작하거나 [`mem_project_bind`](#project-binding)로 프로젝트를 바인딩합니다.
- 커버리지는 SQLite 데이터베이스에만 저장됩니다. JSON 내보내기에는 포함되지 않고 가져오기로 추가되거나 삭제되지도 않으므로, 해당 프로젝트의 커버리지가 없는 저장소에 번들을 복원하면 그 커밋을 다시 검토하게 됩니다.
- 이 도구는 읽기 전용이 아닌 도구로 표시되므로 캐싱 프록시가 이전 응답을 재사용하지 않습니다.
- Core 0.8.1과 함께 배포된 플러그인의 `harvest` 워크플로(0.7.15 전 이름은 `update`)는 `incremental`, `full`, `backfill` 모드에서 이 도구를 `mem_do`를 거치지 않고 개별 도구 이름(`mem_update_coverage`)으로 직접 호출합니다. 자세한 내용은 [검토 기록](/ko/ltm/project-workflows/#review-coverage)을 참고하세요.

<a id="언제-모드를-바꿀까"></a>

## 모드 선택

다음 경우에는 `core`를 유지하세요.

- memtomem을 AI 도구에 처음 연결하는 경우
- 프롬프트와 도구 목록의 크기를 줄이려는 경우
- 어떤 모드가 필요한지 아직 모르는 경우

MCP 클라이언트가 `mem_do`보다 개별 도구를 직접 호출하는 방식을 더 잘 다루면 `standard`를 사용하세요.

테스트, 문서화, 전체 도구 수동 점검이 필요할 때는 `full`을 사용합니다. `full`은 의도적으로 많은 도구를 한꺼번에 노출합니다.

## CLI 대응 명령

대부분의 MCP 작업에는 같은 기능을 하는 CLI 명령이 있습니다.

| MCP | CLI |
|---|---|
| `mem_status` | `mm status` |
| `mem_add` | `mm add` |
| `mem_search` | `mm search` |
| `mem_index` | `mm index` |
| `mem_do(action="context_diff")` | `mm context diff` |
| `mem_do(action="schedule_list")` | `mm schedule list` |

AI 도구가 적절한 도구를 고르지 못하면 CLI에서 한 번 직접 실행한 뒤 같은 작업을 다시 요청해 보세요.

## MCP 리소스

MCP 리소스에서도 읽기 전용 데이터를 조회할 수 있습니다. 모든 리소스는 JSON을 반환합니다.

| URI | 내용 |
|---|---|
| `memtomem://sources` | 표시 대상 소스 파일의 첫 페이지(`mem_list` 기본값과 같은 50개)와 파일별 청크 수 |
| `memtomem://sources{?cursor,limit,namespace}` | 이어지는 페이지. `limit`은 1–500(기본 50)이며, `namespace`를 지정해야 시스템 네임스페이스에만 있는 파일도 표시됩니다(`mem_list`와 같음) |
| `memtomem://namespaces` | 네임스페이스와 청크 수 |
| `memtomem://tags` | 호출한 프로젝트 범위에서 보이는 태그와 청크 수 |
| `memtomem://stats` | 현재 인덱스 통계 |
| `memtomem://chunks/{chunk_id}` | UUID로 지정한 청크 하나. `mem_read`와 마찬가지로 다른 프로젝트의 ID는 찾을 수 없는 항목으로 처리합니다 |

소스 페이지는 `{"sources": [...], "page_size": N, "next": ...}` 형식입니다. `next`는 다음 페이지의 전체 URI이며 마지막 페이지에서는 `null`입니다.

## 전체 모드 도구 이름

`full` 모드에서 제공하는 현재 도구 98개의 이름이며, 기본 `core` 모드에서 노출되는 도구 9개와는 구분됩니다.

<!-- upstream-tool-names:start -->
- `mem_activity`
- `mem_add`
- `mem_add_redaction_stats`
- `mem_agent_register`
- `mem_agent_search`
- `mem_agent_share`
- `mem_ask`
- `mem_auto_tag`
- `mem_batch_add`
- `mem_candidate_evidence`
- `mem_candidate_list`
- `mem_candidate_propose`
- `mem_candidate_recover`
- `mem_candidate_review`
- `mem_cleanup_orphans`
- `mem_config`
- `mem_conflict_check`
- `mem_consolidate`
- `mem_consolidate_apply`
- `mem_context_compose`
- `mem_context_detect`
- `mem_context_diff`
- `mem_decay_expire`
- `mem_decay_scan`
- `mem_decision_record`
- `mem_dedup_merge`
- `mem_dedup_remove`
- `mem_dedup_scan`
- `mem_delete`
- `mem_do`
- `mem_edit`
- `mem_embedding_reset`
- `mem_entity_graph`
- `mem_entity_scan`
- `mem_entity_search`
- `mem_eval`
- `mem_expand`
- `mem_export`
- `mem_fetch`
- `mem_formation_scan`
- `mem_import`
- `mem_import_notion`
- `mem_import_obsidian`
- `mem_importance_scan`
- `mem_index`
- `mem_link`
- `mem_list`
- `mem_ns_assign`
- `mem_ns_delete`
- `mem_ns_get`
- `mem_ns_list`
- `mem_ns_rename`
- `mem_ns_set`
- `mem_ns_update`
- `mem_pinned_delete`
- `mem_pinned_get`
- `mem_pinned_list`
- `mem_pinned_set`
- `mem_policy_add`
- `mem_policy_delete`
- `mem_policy_list`
- `mem_policy_run`
- `mem_procedure_list`
- `mem_procedure_save`
- `mem_project_bind`
- `mem_quality_replay`
- `mem_read`
- `mem_recall`
- `mem_reflect`
- `mem_reflect_save`
- `mem_related`
- `mem_reset`
- `mem_schedule_delete`
- `mem_schedule_list`
- `mem_schedule_register`
- `mem_schedule_run_now`
- `mem_scratch_get`
- `mem_scratch_promote`
- `mem_scratch_set`
- `mem_search`
- `mem_search_feedback`
- `mem_search_history`
- `mem_search_suggest`
- `mem_session_end`
- `mem_session_list`
- `mem_session_start`
- `mem_stats`
- `mem_status`
- `mem_tag_delete`
- `mem_tag_list`
- `mem_tag_merge`
- `mem_tag_rename`
- `mem_timeline`
- `mem_unlink`
- `mem_update_coverage`
- `mem_verify_code`
- `mem_watchdog`
- `mem_why`
<!-- upstream-tool-names:end -->
