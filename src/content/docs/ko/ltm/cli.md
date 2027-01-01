---
title: LTM CLI 레퍼런스
description: memtomem LTM 서버를 설정하고 운영하는 mm CLI 명령 전체.
---

`mm`은 `memtomem` 패키지와 함께 설치됩니다. 설정, 검색, 인덱싱, 세션 기록, 프로젝트 간 컨텍스트 동기화를 관리합니다. 전체 명령은 `mm --help`, 설치된 버전은 `mm --version` 또는 `mm version`으로 확인하세요.

> 이 페이지는 memtomem v0.8.1을 기준으로 지원하는 명령을 기능별로 정리했습니다.

## 전체 명령 인덱스

지원하는 최상위 명령을 빠짐없이 정리했습니다. 각 명령의 옵션과 입력 형식은 설치된 버전에서 `mm <command> --help`로 확인하세요.

| 그룹 | 명령 |
|---|---|
| 설정 / 데이터 | `init`, `setup`, `config`, `add`, `index`, `ingest`, `mem`, `memory` |
| 검색 / UI | `search`, `recall`, `why`, `collection`, `tags`, `pinned`, `shell`, `web`, `serve` |
| 실행 환경 컨텍스트 | `context`, `wiki`, `sync-doctor` |
| 협업 | `session`, `activity`, `agent`, `review` |
| 평가 / 운영 | `status`, `doctor`, `quality`, `warmup`, `watchdog`, `schedule`, `daemon` |
| 라이프사이클 | `gc`, `embedding-reset`, `purge`, `reset`, `upgrade`, `uninstall`, `version` |

명령 그룹별 하위 명령도 모두 나열합니다.

| 그룹 | 하위 명령 |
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

`mm web`은 UI를 실행하고 `mm web status`와 `mm web stop`은 실행 상태를 관리합니다.

## 추가 진단·검토 명령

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

`doctor`는 실행 환경을 진단하고 이 컴퓨터에서 실행 중인 memtomem 서버 프로세스를 보여 줍니다. `--mcp-client claude`, `agy`, `codex`를 지정하면 프로세스 대신 등록 상태를 확인해, 수동 MCP 등록과 해당 클라이언트의 memtomem 플러그인이 함께 설정되어 서버 두 개가 실행되는지 보고합니다(`--claude-mcp`는 Claude 확인의 별칭으로 계속 사용할 수 있습니다). 이 모드의 종료 코드는 통과 시 `0`, 중복 위험 시 `1`, 검사를 끝내지 못했을 때 `2`입니다.

`--reconcile keep-manual`은 수동 등록과 플러그인 스킬을 유지하고 플러그인에 포함된 서버를 비활성화하며, `--reconcile keep-plugin`은 반대로 수동 항목을 제거합니다. 두 옵션 모두 미리보기만 실행하므로, 미리보기에 올바른 해결 방법이 나와도 종료 코드 `1`을 반환할 수 있습니다. `--apply`를 지정해야 실제로 수정합니다.

이때 원본 파일을 같은 위치에 `<filename>.mm-backup-*`로 백업하고(백업에는 자격 증명이 들어 있을 수 있으므로 비공개 권한으로 저장), 해당 파일 하나를 원자적으로 교체한 뒤 검사를 다시 실행합니다. Claude 설정을 수정하기 전에는 모든 Claude 세션을 종료하세요. 플러그인을 업데이트하거나 다시 설치하면 포함된 서버가 복원될 수 있으므로 그 뒤에 검사를 다시 실행합니다. 형식이 잘못되었거나 가려진 설정, 여러 개의 수동 등록, 관리 정책은 수동 검토 대상으로 보고하며 수정하지 않습니다.
`agent debug-resolve`는 검색 범위를 설명합니다.
`review evidence`는 기존 기억과 비교한 참고 정보를 보여 줄 뿐 후보를 승인하지 않습니다.
BM25 전용이거나 벡터가 없는 저장소에서는 비교 불가 상태가 표시될 수 있습니다.
`seed-validation`은 검증용 컨텍스트 자료를 만드는 쓰기 작업이므로 도움말을 확인한 뒤 선택적으로 실행하세요.
`settings-doctor --json`의 `status`는 `duplicates`, `malformed`, `incomplete`, `advisory`, `clean` 중 우선순위가 가장 높은 값입니다. `advisory`는 다른 기기에서 실행되지 않을 수 있는 훅(hook) 명령만 발견된 경우이고, `clean`은 모든 항목이 비어 있을 때만 표시됩니다. `duplicates`와 `malformed`는 종료 코드 1, 나머지는 0입니다. `advisory`도 종료 코드가 0이므로 `clean`만 통과로 처리하던 스크립트는 `advisory`도 허용하거나 발견 항목을 직접 확인해야 합니다. 검색 권한이 없는 디렉터리의 설정 파일은 `unreadable`로 표시하고 건너뛰며, 중복이나 잘못된 matcher가 없으면 `incomplete`를 보고합니다.

0.8.0부터 `mm doctor`는 Claude의 사용자·로컬 설정, `./.mcp.json`, Kimi Code, Codex에 수동으로 등록한 memtomem 항목도 확인합니다. `MEMTOMEM_EXTRA_TOOLS`에 `mem_update_coverage`가 없는 항목이 있으면 추가할 내용과 함께 `mcp-update-coverage` 경고를 표시하므로 `--json`의 상태가 `"status": "warn"`이 될 수 있습니다. 종료 코드는 바뀌지 않습니다.

memtomem Claude 플러그인을 로컬 디렉터리 마켓플레이스에서 설치했거나 `known_marketplaces.json`을 읽을 수 없으면 `mm doctor --mcp-client claude`는 종료 코드 `2`를 반환하고 `--reconcile`을 거부합니다. `mm init --mcp claude`도 종료 코드 `2`로 끝납니다.

## 설정

`-y`는 v0.8.1에서 허용되지만 무시됩니다. 스크립트에는 명시적인 `--non-interactive`를 사용하세요. 임베딩 초기화 후 검색을 복구하는 방법은 [`mm init`](#mm-init)의 복구 절차 3단계를 참고하세요.

### `mm init`

대화형 설정 마법사를 실행합니다. 임베딩 제공자, 데이터베이스 경로, 토크나이저, 리랭커, 기본 네임스페이스를 설정합니다.

설정 마법사는 먼저 **프리셋 선택 화면**(Minimal / English (Recommended) / Korean-optimized)을 보여 줍니다. 프리셋은 임베딩·토크나이저·네임스페이스 기본값을 한 번에 적용합니다. Enter를 누르면 현재 환경에서 바로 사용할 수 있는 항목이 선택됩니다.

`onnx` 추가 패키지가 없으면 기본 프리셋은 Minimal이 되고 `claude` CLI가 `PATH`에 없으면 MCP 연결 기본값이 Skip이 됩니다(0.7.8). 원격 추론 엔드포인트를 선택하면 기억 본문과 검색어가 해당 엔드포인트로 전송된다는 안내가 표시됩니다(0.7.6). 어떤 프리셋도 리랭커를 켜지 않으므로, 리랭커가 필요하면 `mm config set rerank.enabled true`를 실행하거나 고급 마법사의 리랭커 단계에서 추가합니다.

0.8.1부터 연결 단계의 기본값은 `claude` CLI가 `PATH`에 있으면 Claude Code 플러그인이며, 스크립트에서는 `--mcp plugin`으로 지정합니다. 마지막 단계에서는 찾은 노트를 인덱싱할지 묻고, 노트가 없으면 첫 노트를 작성할지 묻습니다. `--non-interactive`에서는 아무것도 인덱싱하지 않습니다.

`mm init`이 선택한 ONNX 모델을 사용할 수 없다고 판단하면 키워드 검색으로 설정하고, 나중에 의미 검색을 켜는 명령을 출력합니다. 저장소에 이미 벡터가 있으면 설정을 변경하지 않고 중단합니다(0.8.1).

프리셋으로 `mm init`을 다시 실행해도 `--fresh`를 지정하지 않으면 `config.json`에 이미 있는 `rerank` 섹션은 그대로 유지됩니다. 0.8.1부터는 ONNX 프리셋이나 `--provider onnx`로 실행할 때도 `--model`로 다른 모델을 지정하지 않으면 이미 설정한 ONNX 모델을 유지합니다. 입력 없이 실행하려면 `--preset <name> --non-interactive`를 함께 지정하세요. `--advanced`는 프리셋 선택을 건너뛰고 10단계 전체 설정을 엽니다.

```bash
mm init                              # 대화형 설정 + 프리셋 선택
mm init --non-interactive            # 기본값 자동 수락(`--preset minimal --non-interactive`와 동일)
mm init --preset korean --non-interactive   # 한국어 프리셋을 비대화 모드로 적용
mm init --preset english --non-interactive   # 영어 프리셋, 프롬프트 없음
mm init --advanced                   # 프리셋 선택 생략, 10단계 전체 마법사
mm init --fresh                      # 누적 설정 일괄 정리 후 마법사 재실행
```

프리셋을 적용하면(프리셋 선택 화면, `--preset`, `--non-interactive` 모두) `~/.memtomem/config.json`의 `storage.sqlite_path`가 기본값 `~/.memtomem/memtomem.db`로 바뀝니다. 저장소를 다른 경로에 두었다면 같은 명령에 `--db-path <db-file>`을 함께 지정하세요. `mm init`은 설정을 저장한 뒤 그 경로에 데이터베이스가 있으면 새 설정과 임베딩이 일치하는지 검사합니다. 임베딩 설정이 일치하지 않으면 다음 순서로 복구합니다.

1. 적용되는 설정을 확인합니다. 실행 시에는 `MEMTOMEM_STORAGE__SQLITE_PATH`, `MEMTOMEM_EMBEDDING__PROVIDER` 같은 환경 변수가 `~/.memtomem/config.json`보다 우선합니다. 아래 명령을 실행하기 전에 `mm config show`가 출력하는 `sqlite_path`가 `mm init`이 검사한 데이터베이스의 경로와 일치하는지, 임베딩의 `provider`·`model`·`dimension`이 `mm init`이 설정한 값과 일치하는지 확인하고, 다른 값으로 덮어쓰는 설정이 있으면 수정하세요.
2. 벡터 인덱스(`chunks_vec`)를 새 설정에 맞게 초기화합니다. 대화형 마법사는 설정을 저장한 직후, MCP 서버를 등록하기 전에 바로 초기화할지 물으며 삭제될 벡터 수를 보여 줍니다. 초기화하지 않았거나 `--non-interactive`로 실행했다면 `mm embedding-reset --mode apply-current`를 실행하고, 확인 메시지가 표시되면 `y`를 입력하세요(스크립트에서는 `--yes`로 확인을 생략합니다). 초기화는 청크 테이블을 유지하고 벡터만 삭제합니다. 0.8.0부터는 마법사의 초기화가 저장된 임베딩 정책도 갱신하므로 추가로 초기화할 필요가 없습니다. 0.7.18 이하의 마법사로 초기화했다면 `mm embedding-reset`을 실행하고, 불일치가 남아 있으면 `mm embedding-reset --mode apply-current`를 실행하세요.
3. 검색을 복구합니다. 새 설정이 임베딩을 사용한다면 인덱싱했던 파일이나 디렉터리마다 `mm index --force <source-path>`를 실행합니다. 키워드 검색 전용인 Minimal 프리셋으로 초기화했다면 복구할 벡터가 없으므로 강제 재인덱싱이 필요하지 않습니다. 프리셋을 바꾸면서 토크나이저도 바뀌었다면 아래 설명대로 키워드 인덱스를 확인합니다.

프리셋을 바꾸면 키워드 검색용 토크나이저(`search.tokenizer`)도 바뀔 수 있습니다. Korean-optimized 프리셋은 `kiwipiepy`를, Minimal과 English 프리셋은 `unicode61`을 사용합니다. 0.8.0부터 `mm init`은 토크나이저나 선택한 데이터베이스가 바뀌면 임베딩 불일치 여부와 관계없이 사용 중인 데이터베이스의 키워드 인덱스(전문 검색 인덱스, FTS)를 다시 만듭니다. 0.8.1부터는 다른 토크나이저로 인덱스를 만든 기록이 저장소에 있을 때도 다시 만듭니다. 완료했다고 표시되면 별도 명령을 실행할 필요가 없습니다.

`mm init`이 인덱스를 다시 만들지 못했거나 다른 토크나이저로 대체했다고 알리는 경우, 또는 0.7.18 이하에서 토크나이저를 바꾼 경우에는 직접 다시 만듭니다. 먼저 `mm config show`가 사용 중인 데이터베이스의 `sqlite_path`와 새 `search.tokenizer`를 출력하는지 확인하고, 다른 값으로 덮어쓰는 설정이 있으면 바로잡습니다. 그런 다음 `mm config set search.tokenizer <tokenizer>`에 새 토크나이저를 지정해 실행합니다(`kiwipiepy`는 `korean` extra를 설치한 상태에서 실행). 이 명령은 값이 이미 같더라도 해당 데이터베이스에 저장된 모든 청크로 키워드 인덱스를 다시 만들고, 인덱스를 만든 토크나이저를 출력합니다.

`mm init`이 임베딩 불일치를 보고했다면 2단계를 마친 뒤 실행하세요. Minimal로 만든 저장소를 임베딩을 사용하는 프리셋으로 전환하면, 초기화하기 전에는 저장소를 열 수 없어 키워드 인덱스를 다시 만들지 못합니다. 이 경우 `mm init`이 두 명령을 실행 순서대로 보여 줍니다. 3단계의 강제 재인덱싱은 다시 인덱싱한 소스의 청크만 다시 토큰화합니다. 이미 실행 중인 memtomem 서버는 새 토크나이저로 검색하도록 다시 시작합니다.

`--fresh`는 마법사가 다루지 않는 표준 설정을 기본값으로 되돌립니다. 사용자 정의 키·자격 증명·엔드포인트·직접 관리하는 목록은 보존합니다. 0.8.1부터는 쓰기 보호 설정도 유지하며, ONNX를 선택하고 다른 모델을 지정하지 않으면 설정된 ONNX 모델도 유지합니다. 설정 파일이 정상이면 실제로 키를 제거할 때만 백업합니다.

### `mm setup`

설치한 패키지를 질문 없이 바로 검색할 수 있는 상태로 만듭니다(0.8.1). 저장소를 만들고, Claude Code와 Codex 등의 기억 파일을 인덱싱하거나, 없으면 첫 노트를 작성하고, 컴퓨터에 설치된 코딩 에이전트를 연결한 뒤 실제 검색으로 확인합니다. 이 검색에서 결과가 나오지 않으면 종료 코드 1을 반환합니다.

```bash
mm setup                             # 저장소, 기억, 에이전트 연결, 확인
mm setup --preset minimal            # 키워드 검색, 모델 다운로드 없음
mm setup --no-agents                 # 에이전트 설정을 변경하지 않음
mm setup --undo                      # 에이전트 설정에 추가한 항목 제거
```

기존 저장소의 설정은 유지하며, 이미 memtomem이 연결된 에이전트는 변경하지 않습니다. 에이전트 자체 명령으로 연결한 경우 `--undo`는 실행할 명령을 출력합니다. 설정을 직접 고르려면 `mm init`을 사용합니다.

### MCP 서버 실행

MCP 서버 실행 파일은 `memtomem-server`입니다. 일반적으로 직접 실행할 필요는 없습니다. Claude Desktop, Claude Code, Cursor 같은 MCP 클라이언트가 설정에 따라 자동으로 실행합니다. 클라이언트별 등록 방법은 [AI 클라이언트 연결](/ko/guides/connect-ai-client/)을 참고하세요.

MCP 클라이언트에 표시할 도구 범위는 `env`의 `MEMTOMEM_TOOL_MODE`(`core` / `standard` / `full`)로 정합니다. 기본 `core`는 핵심 도구 8개와 `mem_do`를 합쳐 9개를 표시합니다. `full`은 현재 도구 98개를 표시하며 제거된 별칭을 포함하지 않습니다. 자세한 목록은 [MCP 도구](/ko/ltm/mcp-tools/)를 참고하세요.

v0.1.25부터 MCP 연결만으로는 `~/.memtomem/memtomem.db`를 만들지 않습니다. DB는 도구를 처음 호출할 때 엽니다. 서버 pid/flock 파일은 `$XDG_RUNTIME_DIR/memtomem/server.pid`에 두며, 플랫폼에 따라 `$TMPDIR/memtomem-$UID/`를 사용합니다. 도구를 호출하지 않으면 홈 디렉터리에 파일을 남기지 않습니다.

<a id="shared-daemon"></a>
#### 공유 데몬

`memtomem-server --shared NAME`(0.7.11, POSIX, 선택 사항)을 사용하면 여러 클라이언트 세션이 엔진 하나를 함께 사용합니다. `NAME`을 처음 요청한 세션이 백그라운드 데몬(daemon)을 시작하고, 같은 이름을 요청한 이후 세션은 이 데몬에 연결됩니다. 이때 각 클라이언트의 `memtomem-server`는 메시지를 데몬에 전달하는 역할만 합니다. 클라이언트가 이미 실행하는 명령의 인자에 이 옵션을 추가합니다. `mm serve`를 실행하는 클라이언트에는 `mm serve --shared NAME`을 사용합니다. `--shared`는 stdio 전송에서만 사용할 수 있으며, 지정하지 않으면 동작이 바뀌지 않습니다.

세션은 `.env`를 적용한 뒤의 `MEMTOMEM_*`·`LANGFUSE_*` 변수(이름, 값, 순서), 도구 모드와 추가 도구, `HOME`, 저장소 경로, 설치된 패키지가 데몬과 모두 같을 때만 연결됩니다. 이 조건이 다르거나, 설정 경로가 상대 경로이거나, 공유할 수 없는 저장소를 사용하거나, Windows에서 실행되는 세션은 독립 서버로 실행되며 `mem_status`에 `Shared daemon: NAME not joined (<reason>)`이 표시됩니다. 연결된 세션은 데몬이 현재 사용 중인 설정을 따릅니다. 데몬은 연결된 세션이 없는 상태로 600초가 지나면 종료합니다. `memtomem-server --daemon NAME [--idle-timeout S]`는 현재 셸의 환경으로 데몬을 포그라운드에서 실행하며, `--idle-timeout 0`을 지정하면 종료하지 않습니다.

```bash
mm daemon status              # 모든 데몬; 실행 중(또는 확인 불가)이면 종료 코드 0, 없으면 3, 목록을 읽을 수 없으면 1
mm daemon status main --json  # {"daemons": [...], "count": N}
mm daemon stop main           # SIGTERM을 보내고 --grace초(기본값 5) 뒤에도 남아 있으면 SIGKILL
mm daemon stop                # 실행 중인 모든 데몬
```

0.7.17부터 `mm daemon stop`은 `mm web stop`, `mm upgrade`와 마찬가지로 pid 파일에 기록된 시작 토큰을 OS가 여전히 보고할 때만 데몬에 신호를 보냅니다. 0.7.16 이하에서 시작한 데몬에는 토큰이 없으므로 신호를 보내지 않습니다([업그레이드 후 확인 사항](#mm-upgrade) 참고). 데몬을 중지하거나 데몬이 비정상 종료되면 연결된 모든 세션이 끝납니다. 각 세션의 `memtomem-server`는 상태 1로 종료하며, 클라이언트가 새 서버를 자동으로 시작할지 아니면 다시 연결하거나 재시작해야 할지는 클라이언트에 따라 다릅니다. `mm doctor`에는 `shared-daemons` 검사가 추가됩니다. 연결되지 않는 이유, 일치해야 하는 항목, 제한 사항은 업스트림 [shared daemon 가이드](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/shared-daemon.md)를 참고하세요.

### `mm config show / set / unset`

`mm config show`는 현재 설정을 표시하며 API 키는 자동으로 가립니다. `--json` 또는 `--format json`은 전체 설정을 JSON으로 출력합니다. `mm config set <key> <value>`는 사용자 값을 추가합니다. `mm config unset <keys...>`는 사용자 값을 제거해 내장 기본값이나 `config.d/*.json` 조각의 값으로 되돌립니다.

```bash
mm config show                       # 읽기 좋은 테이블
mm config show --json                # 스크립트용 JSON
mm config set search.default_top_k 20
mm config set rerank.model bge-reranker-base
mm config unset indexing.memory_dirs
mm config unset rerank.model search.default_top_k
```

`mm config unset`은 여러 번 실행해도 결과가 같습니다. 없는 키를 지정해도 오류가 발생하지 않습니다. 다른 컴퓨터에서 가져온 `indexing.memory_dirs` 경로나 설정 조각을 덮어쓰는 값을 제거할 때 유용합니다.

## 검색과 회상

### `mm search <query>`

터미널에서 기억 저장소를 검색합니다.

```bash
mm search "how does the auth middleware work"
mm search "deployment config" --namespace project-x --top-k 5
mm search "캐시 무효화" --translate en   # 영어 번역문으로도 함께 검색(CLI 전용)
```

`--top-k` / `-k`가 결과 수를 제한합니다(기본 10). `--source-filter` / `-s`, `--tag-filter` / `-t`, `--namespace` / `-n`, `--as-of` (시점 한정, `YYYY-MM-DD` / `YYYY-QN`), `--format` (`table`·`json`·`plain`·`context`·`smart`)도 함께 사용할 수 있습니다. `--json`은 `--format json`의 축약형입니다. JSON 결과의 각 항목에서 `content`는 청크 전체이고, `content_preview`는 앞 200자입니다.

`--translate en`(0.7.16)은 설정한 LLM으로 검색어를 영어로 번역해 같은 필터로 한 번 더 검색하고, 그 검색에 결과가 있으면 두 순위를 RRF(reciprocal rank fusion)로 합칩니다. 검색어는 설정한 LLM 엔드포인트로 전송되며, 엔드포인트가 원격이면 컴퓨터 밖으로 나갑니다([개인정보와 데이터 경계](/ko/guides/privacy/) 참고). LLM이 설정되지 않았거나 번역에 실패하거나 제한 시간(`MEMTOMEM_LLM__TIMEOUT`)을 넘기거나 결과가 비어 있으면 경고를 표시하고 원래 검색어의 결과만 보여 줍니다. 대소문자를 구분하지 않고 연속된 공백을 하나로 맞춘 뒤 원래 검색어와 같은 번역문은 다시 검색하지 않습니다. 검색 기록에는 원래 검색만 남습니다. 이 옵션은 `mm search`에만 있으며 `mem_search`에는 없습니다.

### `mm why <question>`

코드가 그렇게 작성된 이유를 찾습니다(0.8.1). 기억을 검색한 뒤, 메시지가 질문과 일치하는 커밋을 최대 3개까지 인용합니다. 저장소 안에서 실행하며, `mm init` 전에는 Git 이력만으로 답합니다.

```bash
mm why "why does the loader read its settings first"
mm why "what breaks if I drop the retry in fetch" --format context   # 프롬프트에 넣을 Markdown
```

이력은 단어로 검색하므로 함수, 파일, 옵션, 오류 이름을 질문에 포함합니다. 커밋 메시지는 작성 당시의 사실이므로 현재 코드와 대조해야 합니다. 이 명령이 읽고 보관하는 내용은 [Ask why](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/why.md)에 정리되어 있습니다.

### `mm collection`

실시간 검색 컬렉션(live search collections, 0.7.16)은 로컬 인덱스 대신 연결한 앱 하나를 직접 검색합니다. Notion(워크스페이스)과 Slack(공개 채널 메시지)을 지원합니다.

macOS와 Linux에서는 CLI와 MCP 서버를 실행하는 모든 환경에 `collections` extra를 설치해야 합니다(`[all]`에 포함). Windows에서는 memtomem이 이미 설치하는 `pywin32`로 자격 증명 관리자를 사용합니다. 플러그인에 포함된 MCP 서버에는 이 extra가 없습니다. [실시간 검색 컬렉션](/ko/ltm/mcp-tools/#live-search-collections)을 참고하세요.

자격 증명은 OS 자격 증명 저장소(macOS 키체인, Windows 자격 증명 관리자, 로그인 키링이 잠금 해제된 Linux Secret Service)에 보관하며, 제공자마다 계정 하나만 연결할 수 있습니다.

```bash
mm collection connect notion          # 터미널에서 브라우저 로그인(PKCE)
mm collection connect slack           # search:read.public 권한이 있는 사용자 OAuth 토큰 입력
mm collection list --json
mm collection search notion "deployment checklist"
mm collection search slack "release approval" --json
mm collection disconnect slack        # 로컬 자격 증명만 삭제
```

- 검색할 때마다 검색어가 해당 제공자로 전송되며, 제공자가 정한 순서대로 원본 URL과 함께 최대 10개를 반환합니다. 로컬 인덱싱, 검색 기록, 리랭킹, 캐시, 웹훅을 거치지 않지만 클라이언트·셸·프록시는 각자 기록을 남길 수 있습니다.
- Notion 검색은 워크스페이스 안으로 제한합니다. 도구 구성상 워크스페이스 밖까지 검색할 수 있는 연결은 검색어를 보내기 전에 거부하지만(`unsupported_scope`), 워크스페이스 필터가 작동하지 않으면 Notion AI 검색이 워크스페이스에 연결된 소스까지 닿을 수 있습니다. memtomem이 Notion의 응답에서 이를 감지하면 연결을 차단하며, 이 차단이 항상 동작한다고 보장되지는 않습니다. Notion 밖의 결과가 한 번 반환되면 다시 연결할 때까지 이후 검색도 `unsupported_scope`로 거부합니다. 0.8.0부터는 CLI와 MCP 프로세스 전체에서 Notion 검색을 한 번에 하나씩 실행합니다. 이전 버전으로 시작한 서버는 이 순서를 따르지 않으므로 다시 시작하세요. 상황별 처리 방식은 [Core 레퍼런스](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/reference/data-config-cli.md#live-search-collections)에 정리되어 있습니다.
- 실패한 검색은 0이 아닌 종료 코드로 끝나며 `not_connected`, `reauth_required`, `permission_denied`, `rate_limited` 같은 오류 코드를 알려 줍니다. 기계가 읽을 결과가 필요하면 `--json`을 지정합니다. `busy`는 다른 검색이나 자격 증명 변경이 진행 중이라는 뜻이므로 잠시 뒤 다시 시도합니다. `runtime_unavailable`은 런타임 디렉터리를 사용할 수 없다는 뜻이며, Windows의 `credential_conflict`는 다른 사용자 이름이 자격 증명 항목을 소유하고 있다는 뜻입니다.
- `disconnect`는 로컬 자격 증명만 삭제하므로 제공자 설정에서 권한을 따로 철회합니다. `mm uninstall`도 이 자격 증명을 삭제하지 않습니다.
- MCP에서는 로컬 stdio 연결의 `mem_do` 액션으로 같은 검색을 실행합니다. [실시간 검색 컬렉션](/ko/ltm/mcp-tools/#live-search-collections)을 참고하세요.

### `mm tags list / rename / delete / merge`

청크에 붙은 태그를 한꺼번에 정리합니다. Web UI의 Tags 화면과 같은 작업을 CLI에서 실행할 수 있습니다. 기본 동작은 변경 내용을 보여 주는 미리보기이며, 실제로 적용하려면 `--apply`가 필요합니다.

```bash
mm tags list                                 # 사용 중인 태그와 사용 빈도
mm tags rename ops infra                      # 변경 내용 미리보기
mm tags rename ops infra --apply              # 실제 이름 변경
mm tags delete deprecated --apply             # 태그 제거 (청크는 그대로 유지)
mm tags merge py python --into python --apply # 여러 태그를 하나로 통합
```

`--apply` 없이 실행하면 영향을 받는 청크 수와 샘플을 먼저 보여 줍니다. `delete`는 태그만 제거하며 청크 자체는 인덱스에 남습니다.

### `mm recall`

최근 기억 청크를 시간순으로 조회합니다. 검색어 없이 날짜 범위, 소스, 네임스페이스로 결과를 필터링한다는 점에서 `mm search`와 다릅니다.

```bash
mm recall                                    # 최근 20개 청크 (기본 table 포맷)
mm recall --since 2026-04 --limit 50
mm recall --source-filter "postmortems/" --format json
mm recall --namespace project-x --format plain
```

`--format`은 `table`(기본), `json`(스크립트용), `plain`(텍스트 연결용) 중에서 선택합니다. `--json`은 `--format json`의 축약형입니다. JSON 결과의 각 항목은 `id`, `source`, `content`(청크 전체), `content_preview`(앞 200자), `created_at`을 포함합니다. 날짜는 `YYYY`, `YYYY-MM`, `YYYY-MM-DD`, ISO datetime 형식을 지원합니다.

### `mm web`

브라우저에서 기억을 검색하고 관리하는 Web UI를 실행합니다.

`mm web`을 실행하면 `http://127.0.0.1:8080`에서 대시보드가 열립니다. Simple 모드에는 **Home, Search, Sources, Gateway, Index, Settings**가 있습니다. Gateway에서는 Overview, Projects, Skills, Commands, Subagents, MCP Servers, Hooks, Wiki를 관리합니다. **Push**로 저장소의 내용을 도구에 내보냅니다. **Pull**을 지원하는 항목은 가져오기 전에 변경 내용을 확인할 수 있습니다. Settings에는 Config, Namespaces, Reset Database가 있습니다.

헤더에서 **Advanced**를 켜면 Tags, Timeline과 Settings의 Dedup·Age-out·Export/Import가 추가됩니다. `--dev` 또는 `MEMTOMEM_WEB__MODE=dev`는 개발·유지보수용 **Sessions, Search Runs, Quality Lab, Working Memory, Procedures, Health Report, Redaction** 화면도 표시합니다.

0.7.9부터 `/api/*`는 다른 출처(다른 루프백 포트 포함)에서 온 브라우저 요청을 읽기(`GET`)와 쓰기 모두 `403`으로 거부합니다. `Origin`이나 `Referer` 헤더를 보내지 않는 비브라우저 도구는 이 검사를 통과합니다.

0.7.10부터 이런 도구의 `GET /api/search`는 `GET /api/session`의 `csrf` 값을 `X-Memtomem-CSRF` 헤더로 보내지 않으면 결과는 반환하지만 기록하지 않으며(접근 횟수, 검색 기록, 피드백용 `query_run_id` 없음), 결과 캐시와 검색어 확장 캐시도 사용하지 않습니다. `--trusted-origin <hostname>`은 포트가 아닌 호스트 이름을 받으며, 지정한 호스트의 모든 포트에서 오는 요청을 허용합니다(예: `mm web --trusted-origin localhost`).

```bash
mm web                               # 기본: http://localhost:8080 (prod 모드)
mm web --port 9000
mm web --open                        # 기본 브라우저에서 URL 자동 실행
mm web --dev                         # --mode dev 의 단축 플래그
mm web --mode dev                    # 메인테이너용 페이지 추가 노출
```

### `mm shell`

대화형 명령창(REPL)을 엽니다. 여기서 메모를 검색하거나 추가하고, `recall`을 실행하거나 태그 집계와 인덱스 통계를 확인할 수 있습니다. MCP 클라이언트 없이도 설치 직후 DB 상태를 점검할 수 있습니다.

```bash
mm shell
mm> search deployment checklist
mm> ask 지난번 migration 롤백 결정 요약
mm> add "오늘 새로 배운 사실"
mm> stats
mm> quit
```

명령어 없이 텍스트만 입력하면 자동으로 `search`로 해석됩니다. Ctrl+D 또는 `quit` / `exit` / `q`로 종료합니다.

## 기억 추가와 인덱싱

### `mm add`

새 기억을 추가하고 인덱싱합니다. `--file`을 지정하지 않으면 선택한 계층의 메모리 디렉터리(`user`는 `indexing.memory_dirs`의 첫 번째 항목)에 있는 UTC 기준 오늘 날짜 파일(데이 파일, day file)에 덧붙입니다. 기본 네임스페이스는 `YYYY-MM-DD.md`, 그 밖의 네임스페이스는 `YYYY-MM-DD--<slug>-<digest>.md`입니다. [`--entry-files`](#mm-mem-init--rescan--rescan-files)로 설정한 저장소의 `project_shared` 쓰기는 덧붙이지 않고 새 파일을 만들며 `--file`은 사용할 수 없습니다.

```bash
mm add "hallway-door PR에 tree-sitter AST 파서 적용"
mm add "API 타임아웃 정책 결정" --title "API timeout" --tags "ops,api"
mm add "postmortem 요약" --file postmortems/2026-04-auth.md
```

`--tags`로 지정한 태그는 파일에 내용을 덧붙인 뒤 청크 메타데이터에 합칩니다. 본문에서 태그를 자동으로 읽지는 않습니다. `--file`에는 활성 범위의 메모리 디렉터리 아래 상대 경로만 사용할 수 있으며 `..` 경로는 거부합니다. 0.7.9부터는 대상 경로가 다른 등록된 메모리 계층(예: `~/.memtomem/memories/` 안에 중첩된 `project_shared` 계층)으로 해석되면 `--confirm-project-shared`를 붙여도 쓰기를 거부하므로, 해당 프로젝트에서 `--scope`를 직접 지정해 기록해야 합니다.

대상 파일에 다른 네임스페이스의 항목이 이미 있거나, 다른 네임스페이스를 가리키는 비기본 데이 파일 이름(0.7.5 이상)이면 추가를 거부합니다. `--allow-namespace-mix`를 지정하면 거부하지 않습니다. 슬러그(slug)가 잘려 네임스페이스를 해석할 수 없는 파일 이름은 이전과 같이 처리합니다.

0.7.15부터는 추가할 항목이 코드 펜스(code fence)를 닫지 않아 뒤의 항목까지 하나의 코드 블록으로 묶게 되는 경우에도 쓰기를 거부하며, `.memtomem`이나 계층 디렉터리가 심볼릭 링크 또는 정션이면 프로젝트 계층 쓰기를 거부합니다.

0.7.17부터는 파일이 이미 인덱서가 읽는 크기를 넘었거나 추가한 뒤 넘게 되면 추가를 거부합니다(`source_too_large`). 그대로 추가하면 항목이 디스크에는 있지만 검색되지 않으므로, 파일을 나눈 뒤 각각 인덱싱합니다. 같은 제한이 `mem_add`, `mem_batch_add`, `mm agent share`, `mm review approve`, Web UI에도 적용되며, 뒤의 항목을 코드 펜스로 묶게 되거나 이미 한도를 넘었거나 한도를 넘게 될 파일을 다시 쓰는 편집·삭제(`mem_edit`, `mem_delete`, `dedup_remove`)도 같은 방식으로 거부합니다.

0.7.18부터는 하드 링크가 두 개 이상인 파일에도 쓰지 않습니다(`source_hard_linked`). 이름 하나만 남기고 나머지를 삭제한 뒤 남긴 이름으로 다시 시도하세요. 읽기, 인덱싱, 검색에는 영향이 없습니다.

항목이 자체 `## ` 제목으로 시작하면 0.8.0부터 `> created:`와 `> tags:` 줄을 그 제목 아래에 씁니다. 이미 저장된 항목은 바꾸지 않으며, [`mm mem migrate-headers`](#mm-mem-init--rescan--rescan-files)로 옮길 수 있습니다.

### `mm index <path>`

디스크에 있는 기존 파일을 처음 인덱싱하는 명령입니다. 해시로 변경된 부분만 찾아 갱신하므로 같은 경로에 다시 실행해도 안전합니다.

```bash
mm index .                           # 현재 디렉터리 인덱싱
mm index ~/docs/architecture         # 특정 디렉터리 색인
mm index README.md                   # 단일 파일 인덱싱
```

`indexing.memory_dirs`에 등록된 경로는 `memtomem-server`와 웹 UI가 실행되는 동안 파일 감시기가 확인합니다. 단, 시작할 때 임베딩을 사용할 수 없으면 감시기를 시작하지 않습니다. 감시기는 시작한 뒤의 변경만 다시 인덱싱하며, 시작할 때 이미 있던 파일은 기본적으로 인덱싱하지 않습니다.

이런 파일은 `mm index <dir>` 또는 `mem_index(path="<dir>")`로 처음 한 번 인덱싱하거나, `MEMTOMEM_INDEXING__STARTUP_BACKFILL=true`를 설정해 시작할 때 있는 경로를 스캔하게 합니다. 시작할 때마다 이미 인덱싱된 파일도 한 번 확인하여, 이후 심볼릭 링크로 바뀐 파일의 청크를 검색에서 숨깁니다. 0.7.16부터는 시작한 뒤에 생기거나 삭제 후 다시 만들어진 경로를 직접 인덱싱하지 않아도 감시하고 스캔합니다.

다른 프로세스가 파일을 잠갔거나 임베딩 서비스가 일시적인 오류를 반환해 변경을 바로 인덱싱하지 못하면 감시기가 다시 시도합니다. 0.8.0부터는 서버를 종료할 때까지 처리하지 못한 변경도 기록해 두고 다음에 시작할 때 다시 시도합니다.

watchdog 7.0(신규 설치 기본 버전) 환경에서는 Linux 네이티브 백엔드와 polling 백엔드(macOS 기본값)에서 파일 권한이나 소유자만 변경되어도 내용 수정과 동일하게 인덱서에 이벤트가 전달됩니다. 따라서 인덱싱된 기억 파일에 `chmod 000`을 실행하면 그 파일은 검색에서 제외됩니다. 감시기를 시작할 수 없으면(예: 네이티브 FSEvents 스트림을 열 수 없는 경우) 서버는 실시간 파일 이벤트 없이 도구 호출에 계속 응답합니다. 시작할 때 인덱싱된 파일을 확인하는 작업은 그대로 실행하며, `mem_status`에 오류 내용과 해결 방법을 담은 `watcher_unavailable` 경고를 표시합니다. `indexing.watcher_backend`를 `"polling"`으로 설정하거나 다른 `memtomem-server` 세션을 닫은 뒤 서버를 다시 시작합니다. `mm status`는 감시기를 실행하지 않으므로 이 경고를 표시하지 않습니다.

### `mm ingest`

다른 AI 도구의 기억을 memtomem으로 통합합니다. `--source`에 경로를 지정하세요. 다시 실행하면 내용 해시를 비교해 바뀐 파일만 반영합니다.

```bash
mm ingest claude-memory --source ~/.claude/projects/    # Claude Code 메모리 수집
mm ingest gemini-memory --source ~/.gemini/GEMINI.md    # Antigravity CLI GEMINI.md 수집
mm ingest codex-memory --source ~/.codex/memories/      # Codex CLI 메모리 수집
```

### `mm mem init / rescan / rescan-files`

프로젝트 기억을 신뢰할지 명시적으로 설정하고, 새 기억을 쓰지 않은 채 기존 저장 자료의 민감 정보를 검사합니다.

```bash
mm mem init --scope project_local
mm mem init --scope project_local --dry-run --json   # 실행 결과를 미리 보고, 아무것도 쓰지 않음
mm mem init --scope project_shared --confirm-project-shared
mm mem init --scope project_shared --entry-files --confirm-project-shared   # 공유 기억마다 파일 하나
mm mem rescan --scope user [--source PATH] [--json] [--quiet]
mm mem rescan-files --json
mm mem migrate-headers [--apply]     # 기본은 미리보기
```

`init`은 실제 프로젝트 표시 파일이 있는지 확인하고 선택한 기억 계층을 한 번에 등록합니다. `project_local`에서는 프로젝트의 `.gitignore`에 memtomem 블록이 없으면 추가하고, 계층 디렉터리를 만든 뒤, 0.7.17부터 Git에 해당 디렉터리가 무시 대상인지 확인합니다(`git check-ignore`). Git이 무시 대상이라고 확인하지 않으면(어떤 규칙으로 무시되든 상관없지만, 계층의 파일을 Git이 이미 추적하고 있으면 안 됩니다) 등록하기 전에 멈추며, 확인 자체를 할 수 없는 경우(`git`이 없거나 20초 안에 응답이 없는 경우)에도 멈춥니다. 이미 만든 `.gitignore` 블록과 계층 디렉터리는 그대로 남고, 이전 등록도 바뀌지 않습니다. 예전에 등록했지만 Git이 계층을 무시하지 않는 프로젝트는 다음 실행에서 거부됩니다.

`--dry-run`(0.7.16)은 프로젝트 루트, 계층 디렉터리, 설정 파일, 등록 여부, `.gitignore` 블록 상태, 첫 거부 사유를 보고하고 아무것도 쓰지 않습니다. `project_local`에서는 Git의 무시 규칙을 확인하지 않으므로 실제 실행이 멈추는 경우에도 준비됨으로 보고할 수 있습니다. `--json`은 `--dry-run`과 함께만 사용할 수 있습니다.

`--entry-files`(0.8.1)는 공유 기억마다 파일을 하나씩 두도록 저장소를 설정하여, 서로 다른 브랜치에서 새로 추가한 기억이 충돌 없이 병합되게 합니다. 이 명령이 변경한 `.memtomem/shared-memory.json`, `.gitignore`, `.gitattributes`를 커밋하세요. 저장소를 공유하는 모든 사람이 0.8.1 이상을 사용해야 합니다. 자세한 내용은 [Share project memory through git](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/team-shared-memory.md)을 참고하세요.

`migrate-headers`(0.8.1)는 `> created:`와 `> tags:` 줄이 `## ` 제목 위에 있는 이전 항목을 찾아 표시합니다. `--apply`를 지정하면 해당 줄을 제목 아래로 옮기고 파일을 다시 인덱싱합니다.

`rescan`은 데이터를 바꾸지 않으며 대상 `scope`를 반드시 지정해야 합니다. 민감 정보가 발견되면 종료 코드 1을 반환합니다. `rescan-files`는 이전에 가져오거나 내려받은 파일과 세션 파일을 검사합니다.

## Context Gateway

`mm context`는 에이전트·스킬·명령·MCP 서버 정의의 기준본을 Store에 보관하고 각 AI 도구로 동기화합니다. 계층은 `--scope user`, `--scope project_shared`, `--scope project_local`로 지정합니다. 계층별 규칙과 작업 흐름은 [Context Gateway 가이드](/ko/ltm/context-gateway/)를, 명령별 전체 옵션은 [명령별 전체 옵션 인덱스](#명령별-전체-옵션-인덱스)를 참고하세요.

```bash
mm context detect --include agents,skills,commands   # 감지된 AI 도구 파일 확인
mm context init --include agents,skills,commands --scope project_shared --confirm-project-shared   # AI 도구 파일로 기준본 생성
mm context sync --include agents,skills,commands --scope project_shared   # Store 기준본을 AI 도구로 Push
mm context diff --include agents,skills,commands --scope project_shared   # 기준본과 AI 도구 복사본 비교
mm context pull skills reviewer --from claude --diff   # AI 도구 항목 하나를 Store로 가져오기(미리보기)

mm context copy skills my-skill --to-project ~/work/other-app   # 프로젝트·계층 간 복사(미리보기)
mm context move commands deploy --to project_shared --confirm-project-shared --apply

mm context projects add ~/work/app-a                # 프로젝트 등록(list / pause / resume / remove)
mm context sync --include agents,skills,commands --all-projects   # 동기화할 수 있는 모든 프로젝트에 같은 작업 실행
mm context status --all-projects                    # 읽기 전용: 동기화가 어긋난 프로젝트 확인

mm context export skills deploy-check --out deploy-check.json   # 다른 컴퓨터로 옮길 묶음 생성
mm context import deploy-check.json --to user                    # 묶음 반영(미리보기)
```

`--include` 없이 실행한 `mm context sync`는 `.memtomem/context.md`로 `CLAUDE.md`, `AGENTS.md` 같은 기존 지침 파일을 다시 생성하며 내용을 교체합니다. 0.8.1부터 `--include`를 지정하면 이 파일들을 변경하지 않습니다.

`pull`, `move`, `copy`, `import`는 기본적으로 미리보기만 실행하며 `--apply`를 지정해야 반영합니다. `pull`, `move`, `copy`를 **Project (shared)** 계층에 반영할 때는 확인을 요청합니다. 입력할 수 없는 환경에서는 `--confirm-project-shared`를 지정해야 하며 `--yes`만으로는 진행되지 않습니다. `mm context sync`는 프로젝트 밖의 설정 파일에 쓰기 전과 `--all-projects`로 일괄 Push하기 전에도 확인을 요청하며, `--yes`로 이 확인을 건너뛸 수 있습니다.

<a id="wiki--정규-아티팩트-라이브러리"></a>
## Wiki — 공용 항목 라이브러리

공용 위키(`~/.memtomem-wiki/`)에 스킬·에이전트·명령의 기준본을 모아 두고 필요할 때 프로젝트에 설치합니다. 위키는 일반 Git 저장소입니다. 항목별 커밋으로 변경을 기록하고 `remote`, `push`, `pull`로 백업하거나 여러 기기에서 동기화할 수 있습니다.

```bash
mm wiki init                          # ~/.memtomem-wiki/ 생성 (skills/ agents/ commands/)
mm wiki init --from git@host:me/wiki  # 기존 위키를 git URL에서 가져오기
mm wiki list                          # 보유한 스킬·에이전트·명령어 목록
mm wiki list --type skills

mm wiki remote git@host:me/wiki       # 백업 원격 저장소(origin) 설정
mm wiki push                          # 원격 저장소로 백업
mm wiki pull                          # 다른 기기에서 복원
```

각 항목 종류(`skill` / `agent` / `command`)에는 AI 도구별 재정의 파일을 만들고 검사·커밋하는 하위 명령이 있습니다. dev 모드 Web UI의 Commit 버튼으로도 같은 작업을 실행할 수 있으므로 git 명령을 직접 쓰지 않아도 됩니다.

```bash
mm wiki skill override my-skill --vendor claude --editor   # 기준본으로 재정의 파일 만들기
mm wiki skill diff my-skill --vendor claude                # 기준본을 변환한 결과와 비교
mm wiki skill lint my-skill                                # 설치 가능 여부 검사 (CI에서도 사용 가능)
mm wiki skill commit my-skill --vendor claude              # 격리 커밋으로 기록
```

위키에 모아 둔 항목은 `mm context install <type> <name>`으로 프로젝트에 설치합니다.

## 세션과 멀티 에이전트

### `mm pinned`

검색 결과보다 앞에 붙는 Pinned Context 블록을 관리합니다. 장기 보관할 짧은 사실과 지침에 사용합니다. 하위 명령은 `list`, `get`, `set`, `delete`, `compose`입니다.

```bash
mm pinned list
mm pinned get <key>
mm pinned set <key> --content "리뷰는 근거부터 제시"
mm pinned delete <key>
mm pinned compose
```

계층 범위, 우선순위, 중복 호출 처리, 조합 규칙은 [Pinned Context](/ko/ltm/pinned-context/)를 참고하세요.

### `mm review`

검토할 기억 후보를 만들고 승인하거나 거부합니다. 승인하기 전에는 장기 기억에 저장하지 않습니다.

```bash
mm review scan <session-id>
mm review list --status pending
mm review show <candidate-id>
mm review approve <candidate-id> --reviewer alice
mm review reject <candidate-id> --reviewer alice --reason "장기 기억이 아님"
mm review recover --stale-after-minutes 15 --actor alice
```

### `mm session`

AI 도구의 세션을 시작·종료·조회하고 관련 이벤트를 관리합니다. 하위 명령은 `start`, `end`, `list`, `events`, `wrap`입니다. 세션은 활동 기록을 묶어 AI 도구와 연결합니다.

```bash
mm session start --agent-id claude-code --title "리팩터링 auth"
mm session list --json                           # 스크립트용 JSON 출력
mm session events <session-id> --json            # 이벤트 타임라인 JSON
mm session wrap -- <command...>                  # 명령어 실행 전후로 세션 자동 start/end
mm session end --auto --json                     # 이벤트로 요약을 만들고 JSON 확인 응답 출력
```

`mm session end --json`은 성공하면 `{"ok": true, "session_id": ..., "summary": ..., "event_count": N}`을 출력합니다. 활성 세션이 없거나 저장에 실패하면 `{"ok": false, "reason": ...}`를 출력하고 종료 코드 1로 끝납니다. `mm session events --json`도 세션이 없으면 `{"error": "no_session"}`을 출력하고 종료 코드 1로 끝납니다.

현재 세션 ID는 `~/.memtomem/.current_session`에 저장됩니다. `mm activity log` 같은 다음 명령은 이 값을 자동으로 사용합니다.

### `mm activity log`

현재 세션에 도구 호출, 결정, 오류, 서브에이전트 상태 변경을 기록합니다. 훅 실행을 방해하지 않도록 기본적으로 아무것도 출력하지 않습니다. `--json`을 지정하면 스크립트용 확인 응답을 출력합니다.

```bash
mm activity log --type tool_call --content "ran tests"
mm activity log --type decision --content "전략 X 채택" --meta '{"k":"v"}' --json
```

`--json`을 지정하면 성공 시 `{"ok": true, ...}`를 표준 출력으로 보냅니다. 실패하면 `{"ok": false, "reason": ...}`를 출력합니다. 활성 세션이 없는 경우(`no_active_session`)는 아무 작업도 하지 않는 정상 처리로 보아 종료 코드 0으로 끝나고, `--meta` 형식 오류(`invalid_meta`)나 기록 실패(`write_failed`)는 종료 코드 1로 끝납니다. `--json` 없이 실행하면 세션이 없거나 기록에 실패해도 표준 출력이 없으며 종료 코드는 0입니다.

### `mm agent register / list / share`

여러 AI 도구를 등록·조회하고 청크를 공유합니다. MCP `mem_agent_*` 도구와 같은 기능을 CLI에서 제공합니다.

```bash
mm agent register planner --description "Planning subagent" --color "#6c5ce7"
mm agent list                        # 등록된 에이전트 + 공유 네임스페이스
mm agent list --json
mm agent share <chunk-id>                          # `shared` 로 복사
mm agent share <chunk-id> --target agent-runtime:reviewer
```

`mm agent register`는 `agent-runtime:{agent_id}` 네임스페이스를 자동으로 만듭니다. 같은 ID로 다시 호출하면 메타데이터만 갱신합니다. `agent_id`에는 `[A-Za-z0-9._-]`만 사용할 수 있습니다.

`--color`에는 `#` 뒤에 16진수 3·4·6·8자리를 붙인 값을 쓰며, 빈 문자열은 색상을 지웁니다. 5자리나 7자리 값은 오류로 거부하며 네임스페이스 메타데이터를 만들거나 바꾸지 않습니다. `--description`은 쓰기 가드가 검사하고, `--force-unsafe` 같은 우회 옵션은 없습니다. 실제 자격 증명이 없어도 `api_key: see the vault`처럼 자격 증명 이름 바로 뒤에 `:` 또는 `=`가 오는 설명은 저장하지 않고 0이 아닌 종료 코드로 끝납니다. MCP 도구 `mem_agent_register`와 `mem_ns_update`, Web UI의 네임스페이스 편집에도 같은 검사가 적용되며, Web UI는 설명을 거부할 때 403 `redaction_blocked`로 응답합니다.

`mm agent share`는 청크를 **복사**하며 참조 링크를 만들지 않습니다. 새 청크에는 별도 UUID가 생기고 원본을 바꿔도 사본은 바뀌지 않습니다. 출처는 `shared-from=<원본-uuid>` 태그로 추적합니다.

## 진단

### `mm status`

MCP의 `mem_status`와 같은 점검을 터미널에서 실행합니다. 설치 직후 실행 파일, 설정, DB 연결, 임베딩 상태를 한 번에 확인할 때 사용합니다. `mm config show`보다 넓은 상태를 보여 주며 `mm watchdog status`처럼 이전 점검 기록을 다루지는 않습니다.

```bash
mm status                            # 인덱싱 통계 + 설정 요약 (설정 기준으로 만든 mem_status 보고서)
mm status --json                     # 기계 판독용 — 스크립트 / `jq` 파이프라인
```

이 명령은 v0.1.25에 추가됐고 `--json`과 `--format json`은 v0.3.4부터 지원합니다. MCP 클라이언트를 실행하지 않고도 DB가 열리는지, 기억이 몇 건 있는지 빠르게 확인할 수 있습니다.

`search.tokenizer`가 `kiwipiepy`인데 `kiwipiepy` 패키지를 찾을 수 없거나 프로세스가 이미 `unicode61`로 대체한 경우, `mm status`와 `mem_status`는 `tokenizer_fallback` 경고를 표시합니다. 이 상태에서 인덱싱한 행은 다른 방식으로 토큰화되므로 한국어 키워드 검색에서 누락될 수 있습니다. memtomem을 실행하는 모든 환경에 `korean` extra를 설치하고 서버를 다시 시작한 뒤 키워드 인덱스를 다시 만드세요.

0.7.17부터는 실행 중인 서버의 백엔드가 아직 `search.tokenizer`와 다른 토크나이저를 쓰는 경우(설정 변경이 그 서버에 반영되지 않은 경우) `mem_status`가 대신 `tokenizer_switch_pending` 경고로 두 값을 함께 보여 주며, 현재 백엔드의 Kiwi 대체 상태도 이 경고 안에 포함합니다. 이때는 해당 서버에 설정을 다시 적용합니다. `mm status`는 설정을 기준으로 백엔드를 만들므로 이 경고를 표시하지 않습니다. 원격 임베딩·리랭커·LLM 엔드포인트가 설정된 경우에는 자격 증명을 제거한 활성 원격 엔드포인트 주소도 함께 표시합니다(0.7.6). 0.8.0부터 `User sources`의 첫 행은 항상 새 기억을 저장하는 디렉터리입니다.

### `mm sync-doctor`

현재 비공개 기억 동기화 저장소를 여섯 가지 항목으로 검사합니다. 파일은 수정하지 않습니다. 오류가 있으면 0이 아닌 종료 코드를 반환하지만 경고만 있으면 성공으로 끝납니다.

```bash
mm sync-doctor
```

### `mm warmup`

로컬 임베딩·리랭커 모델을 미리 불러옵니다. 첫 검색에서 모델을 불러올 때까지 기다릴 필요가 없습니다. 선택 사항이며 실행하지 않으면 처음 사용할 때 모델을 불러옵니다.

```bash
mm warmup                            # 지금 모델 로드 (일회성)
```

MCP 서버를 시작할 때 자동으로 준비하려면 `MEMTOMEM_WARMUP__ENABLED=true`를 설정하세요. Ollama, OpenAI, Cohere 같은 원격 제공자는 미리 불러올 로컬 자원이 없으므로 건너뜁니다.

### `mm memory doctor`

디스크의 노트 폴더, 인덱스 파일, 검색 DB가 서로 맞는지 검사합니다. 서버가 꺼진 동안 추가되어 인덱싱되지 않은 파일이나 대상이 사라진 인덱스 링크를 찾습니다. 기본 동작은 읽기 전용이며 아무것도 수정하지 않습니다.

```bash
mm memory doctor                     # 모든 memory_dir 점검 (읽기 전용)
mm memory doctor ~/notes             # 특정 memory_dir만 점검
mm memory doctor --fix               # 제거할 인덱스 링크 미리보기
mm memory doctor --fix --apply       # 실제로 끊어진 링크 제거
```

`--fix`는 대상 파일이 사라진 인덱스 포인터만 제거합니다. `--apply`가 없으면 변경 내용을 보여 주기만 합니다. error 등급 문제가 있으면 종료 코드 1을 반환하므로 CI에서도 사용할 수 있습니다. 보류된 자료 출처는 warning 등급인 `held_source`로 보고되므로, 이것만 발견되면 종료 코드는 0입니다. `indexing.retain_missing_dirs`가 검색 가능하게 유지하는 사라진 출처는 info 등급인 `archived_source`로 보고됩니다.

`dangling_wikilink`는 참고 정보입니다. 앞으로 만들 문서를 미리 가리키거나 이전 이름이 남은 경우일 수 있으므로 검사 실패로 처리하지 않으며 `--fix`로도 제거하지 않습니다.

0.7.15부터는 frontmatter도 검사합니다. `frontmatter_invalid`(경고, 종료 코드 0)는 맨 앞 frontmatter 블록이 올바른 YAML이 아니거나 최상위가 매핑이 아닌 Markdown 파일을 표시합니다. memtomem은 frontmatter를 줄 단위로 읽으므로 이런 파일도 인덱싱되지만, 같은 파일을 YAML로 읽으면 키를 하나도 얻지 못합니다. `frontmatter_truncated`(참고 정보)는 최상위 `name`이나 `description` 바로 뒤에 `#` 주석이 붙어 YAML로 읽으면 값이 잘릴 수 있는 경우를 표시하며, 값을 따옴표로 감싸면 해결됩니다.

### `mm memory verify`

기억이 인용한 코드가 아직 남아 있는지 확인합니다(0.8.1). 최근 기억에서 `src/a.py:10-20` 같은 인용을 읽어, 저장소의 현재 코드와 대조합니다. 기억과 저장소 파일은 변경하지 않습니다.

```bash
mm memory verify                     # 최근 기억 50개 확인, 살펴볼 항목만 표시
mm memory verify --all --limit 200   # 더 많은 기억을 확인하고 문제없는 항목도 표시
mm memory verify --exit-code         # 오래된 기억이 있으면 종료 코드 1
```

`gone`, `moved`, `symbol gone`은 오래된 기억으로 판정하며 `changed`는 포함하지 않습니다. 상태별 의미는 [Check cited code](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/reference/organization-maintenance.md#check-cited-code--mm-memory-verify)를 참고하세요.

### `mm quality`

같은 조건에서 검색 품질을 비교할 수 있도록 평가 사례를 관리합니다. 평가를 다시 실행하고 보고서를 비교하거나 품질 기준을 검사할 수 있습니다. 실행 기록과 라벨은 웹 UI 개발 모드의 Search Runs와 Quality Lab에서도 확인할 수 있습니다.

```bash
mm quality cases
mm quality replay --out baseline.json
mm quality compare baseline.json candidate.json
mm quality gate baseline.json candidate.json --policy policy.json
```

`mm quality gate`에는 커밋해 둔 gate-policy JSON 파일을 `--policy`로 반드시 지정해야 합니다. 후보가 기준을 통과하면 0, 정책을 위반하면 1(판정 결과는 먼저 출력됨), 입력이 잘못되면 2로 종료합니다.

### `mm watchdog`

상태 검사를 정기적으로 실행하고 기록을 조회합니다. 백그라운드 스케줄러가 남긴 결과를 보거나 지금 바로 한 번 실행할 수 있습니다.

```bash
mm watchdog status                           # 최근 체크 요약
mm watchdog status --json                    # JSON 출력
mm watchdog run                              # 지금 즉시 모든 체크 실행
mm watchdog history db_size --hours 48       # 특정 체크 48시간 추이
```

MCP 서버는 `health_watchdog.enabled`가 켜져 있을 때만 상태 검사를 백그라운드에서 예약 실행합니다. 이 설정이 꺼져 있어도 `mm watchdog run`으로 한 번씩 직접 검사할 수 있습니다.

### `mm schedule add / list / run-now / delete`

인덱스 압축, 중요도 낮추기, 끊어진 링크 정리, 중복 검사 같은 예약 작업을 등록·조회·실행·삭제합니다.

```bash
mm schedule add --cron "0 3 * * *" --job dedup_scan
mm schedule add --cron "0 */6 * * *" --job importance_decay --params '{"max_age_days": 90}'
mm schedule list
mm schedule list --json
mm schedule run-now <sched-id>       # 다음 예약 시각을 기다리지 않고 즉시 실행
mm schedule delete <sched-id>
```

`--cron`에는 UTC 기준 cron 표현식을 사용합니다. 표준 5필드에, 설치된 croniter가 지원하면 6번째 필드(초)와 그다음 7번째 필드(연도)를 덧붙일 수 있습니다. 0.7.14부터 `mm schedule add`와 `mem_schedule_register`는 해당 날짜가 존재하지 않는 5필드 표현식을 거부합니다(`invalid cron expression: '0 0 30 2 *' matches no date croniter can find: …`). 무작위 필드(`R`, `H`)가 있거나 6·7필드인 표현식은 이 확인을 하지 않으며, 이미 저장된 행은 바뀌지 않습니다. 판정은 설치된 croniter를 따릅니다.

`--params`는 작업별 입력을 담은 JSON 객체이며, 0.7.9부터는 선택한 작업이 받지 않는 키(또는 인자를 받지 않는 작업에 전달한 키)를 등록 시점에 거부합니다. 예약 작업을 실제로 실행하려면 `scheduler.enabled`와 `health_watchdog.enabled`가 모두 켜져 있어야 합니다.

`mm schedule list --json`은 각 예약 작업의 전체 기록을 반환합니다. `last_run_status`, `last_run_error`, `last_run_result` 외에 `state`(실행할 때마다 이어서 진행하는 작업, 즉 `dedup_scan`이 다음에 시작할 위치. 다른 작업은 `null`), `params_error`(저장된 `params`를 읽을 수 없는 이유. 읽을 수 있으면 `null`), `cron_error`(예약할 수 있으면 `null`. 아니면 디스패처가 이 작업을 예약할 수 없는 이유이며 `mm schedule list`는 이 작업을 `automatic runs blocked`로 표시합니다.

검사 결과를 판단하지 못하면 `unchecked: …`)를 포함합니다. cron 표현식 때문에 자동 실행이 막힌 작업도 `mm schedule run-now`로는 실행됩니다. 저장된 params를 읽을 수 없는 작업은 기본값으로 실행되지 않습니다.

디스패처나 `run-now`로 실행할 때마다 작업을 시작하기 전에 `invalid params: <reason>`과 함께 `error`로 기록됩니다. 0.7.11부터 `dedup_scan` 예약 작업은 저장소 전체를 순서대로 검사합니다. 마지막으로 검사를 마친 위치에서 이어서 검사하고, 저장소 끝까지 확인하면 처음부터 다시 시작합니다.

## 유지보수와 라이프사이클

### `mm gc orphan-sources`

색인에만 남아 있고 원본 파일이 사라진 자료를 찾습니다. 기본적으로 삭제할 항목만 보여 줍니다. `--apply`를 붙이면 원본이 없는 자료 출처와 해당 청크를 영구히 제거합니다.

파일 감시, 예약 압축, 상태 점검의 자동 유지보수는 원본이 사라진 자료 출처를 삭제하지 않고 **보류**(hold)합니다. 보류된 출처는 검색에서 제외되지만 청크는 복구할 수 있도록 남습니다. 이 청크를 지우려면 `mm gc orphan-sources`로 확인한 뒤 `--apply`를 실행합니다.

원본이 사라진 출처는 속한 메모리 디렉터리별로 묶이며(어느 루트에도 속하지 않는 출처는 별도 그룹), `--apply`는 그룹마다 확인을 받은 뒤 삭제합니다. `--yes`는 이 확인을 생략합니다. `--under DIR`(여러 번 지정 가능)은 지정한 디렉터리 아래의 출처만 대상으로 하므로, `--apply --yes`도 그 디렉터리에서만 삭제합니다. 출처는 인덱싱할 때의 경로를 기준으로 판정하므로, 나중에 심볼릭 링크로 바뀐 파일은 링크가 있는 위치를 기준으로 일치합니다. `DIR` 자체는 실제 경로로 해석합니다.

MCP에서는 `cleanup_orphans`에 `dry_run=false`와 `confirm_purge=true`를 함께 지정해야 삭제하며, `under`로 범위를 좁힐 수 있습니다. 인덱스 루트와 `indexing.retain_missing_dirs` 양쪽 아래에 있는 출처는 예외로, 원본이 사라져서 생긴 보류가 해제되어 계속 검색되며(`mm status`의 `Archived:`), 삭제 대상으로 제시되지 않습니다. `redaction_blocked`나 `scan_unavailable`처럼 다른 이유로 보류된 출처는 그대로 보류됩니다.

예외적으로 경로가 디렉터리나 일반 파일이 아닌 항목으로 바뀐 경우에는 해당 경로의 다음 이벤트에서 청크가 자동으로 제거됩니다.

```bash
mm gc orphan-sources
mm gc orphan-sources --apply
mm gc orphan-sources --apply --under ~/notes
```

`mm gc orphan-projects`는 기록된 `project_root`가 사라진 청크를 찾습니다. 기본 동작은 미리보기입니다. `--apply`는 프로젝트 루트마다 확인하고, `--apply --yes`는 추가 입력 없이 삭제합니다. 이동식 디스크이거나 잠시 연결이 끊긴 경로가 아닌지 먼저 확인하세요.

### `mm embedding-reset`

DB에 저장된 임베딩 모델·차원과 현재 설정이 다를 때 상태를 확인하거나 복구합니다. 주로 임베딩 제공자를 바꾸거나 다시 설치한 뒤 사용합니다. `--mode`로 동작을 선택하세요.

```bash
mm embedding-reset                            # --mode status (기본): DB 저장값 vs 현재 설정 비교
mm embedding-reset --mode apply-current       # DB를 현재 설정으로 재설정 (파괴적 — 모든 벡터 삭제)
mm embedding-reset --mode revert-to-stored    # 설정을 바꾸지 않고 복구 방법만 출력
```

`apply-current`는 벡터 테이블(`chunks_vec`)을 삭제하고, 설정된 임베딩 차원이 0보다 크면 해당 차원의 빈 테이블로 다시 만듭니다. 청크 테이블은 남지만 모든 벡터가 삭제되므로, 새 설정이 임베딩을 사용한다면 초기화한 뒤에는 이전에 인덱싱한 파일이나 디렉터리마다 `mm index --force <source-path>`를 실행해야 합니다. 키워드 검색 전용인 Minimal 프리셋으로 초기화했다면 복구할 벡터가 없으므로 강제 재인덱싱이 필요하지 않습니다.

`revert-to-stored`는 안내만 출력합니다. 설정과 실행 중인 서버는 바꾸지 않지만 데이터베이스를 생성하거나 초기화할 수는 있습니다. 불일치가 없으면 되돌릴 내용이 없다고 알립니다. 불일치가 있고 DB에 저장된 임베딩 식별 정보가 완전하면, DB에 저장된 임베딩 값과 두 가지 복구 방법을 출력합니다.

첫째, 그 값을 `~/.memtomem/config.json`의 `embedding` 섹션에 설정하고 `MEMTOMEM_*` 환경 변수의 재정의 여부와 임베딩 정책 설정을 확인한 뒤, 영향을 받는 서버를 재시작하고 `mm embedding-reset`으로 확인합니다. 둘째, 실행 중인 MCP 서버 하나에 저장값으로 되돌리도록 요청합니다. 요청이 성공하면 해당 서버만 전환되며 `config.json`에는 기록되지 않습니다. 기본 `core`와 `standard` [도구 모드](/ko/ltm/mcp-tools/#도구-모드)에서는 `mem_do(action="embedding_reset", params={"mode": "revert_to_stored"})`로 호출하고, `full` 모드에서는 `mem_embedding_reset(mode="revert_to_stored")`도 직접 노출됩니다.

### `mm purge --matching-excluded`

내장 자격 증명 차단 목록이나 사용자 `indexing.exclude_patterns`에 해당하는 기존 청크를 제거합니다. 기본 동작은 삭제 대상 미리보기입니다. 실제로 삭제하려면 `--apply`를 추가하세요. 저장된 경로가 다른 대상을 가리키게 된 출처(색인한 뒤 심볼릭 링크로 바뀐 파일)는 제외 여부를 판정하거나 삭제하지 않습니다. 이런 출처는 건너뛰고 stderr에 표시하며, `--json`에서는 `moved`와 `moved_sample`로 보고합니다.

```bash
mm purge --matching-excluded              # 삭제 대상 미리보기
mm purge --matching-excluded --apply      # 실제 삭제 실행
```

### `mm reset`

DB의 청크, 세션, 활동 로그 등 모든 데이터를 삭제하고 스키마를 다시 만듭니다. 임베딩 설정은 유지되므로 설정을 다시 하지 않고 인덱싱만 실행하면 됩니다. 삭제할 행 수를 보여 주고 확인을 요청하며 `-y`로 이 단계를 건너뛸 수 있습니다.

```bash
mm reset                             # 확인 프롬프트 후 삭제
mm reset -y                          # 프롬프트 스킵
```

`mm embedding-reset --mode apply-current`는 청크를 유지하면서 벡터 인덱스와 저장된 임베딩 메타데이터만 초기화하지만 `mm reset`은 인덱스 전체를 비웁니다. 설정 파일은 바꾸지 않습니다. 설정도 초기화하려면 `mm init --fresh`나 `mm uninstall`을 사용하세요. [공유 데몬](#shared-daemon)이 실행 중이면 작업을 거부하고, 데몬을 중지하는 명령(`mm daemon stop NAME`)을 표시합니다.

### `mm upgrade`

실행 중인 `memtomem-server`를 중지한 뒤 `uv tool`로 다시 설치합니다. `uv tool install --reinstall memtomem`만 실행하면 설치 파일은 바뀌지만 MCP 클라이언트가 이미 불러온 서버는 이전 버전으로 계속 동작할 수 있습니다. `mm upgrade`는 실행 중인 프로세스까지 정리합니다.

0.7.17부터는 프로세스의 pid 파일에 기록된 시작 토큰을 OS가 여전히 같은 값으로 보고할 때만 그 프로세스에 신호를 보냅니다. 이전 memtomem이 시작한 서버, 데몬, `mm web`에는 토큰이 없으므로 계획 단계에서 거부하고 해당 프로세스를 알려 줍니다(`it would not be signalled`). 이런 프로세스는 CLI를 교체하기 전에 중지하거나, 교체한 뒤라면 OS 도구로 중지합니다.

재시작은 실행기(launcher)가 0.7.17 이상을 실행할 때만 도움이 될 수 있습니다. 이전 릴리스로 고정된 MCP 항목은 옛 서버를 다시 시작하므로 먼저 고정한 버전을 변경하세요. 그래도 memtomem이 시작 토큰을 읽을 수 없는 플랫폼에서는 토큰이 기록되지 않으므로 OS 도구로 중지합니다.

Windows에서는 `mm upgrade`가 프로세스를 중지하지 않습니다. 서버나 `mm web`이 실행 중이면 확인할 수 있는 프로세스라도 거부하므로 먼저 직접 중지합니다. 실행 중인 [공유 데몬](#shared-daemon)도 같은 방식으로 중지하므로 데몬에 연결된 모든 세션이 끝나며, 다음 세션이 새 버전으로 데몬을 시작합니다.

```bash
mm upgrade                           # 최신 버전으로 재설치 (extras 자동 감지)
mm upgrade --version 0.8.1          # 특정 버전 고정
mm upgrade --extras all              # 설치할 extras 명시 (기본은 현재 설치에서 자동 감지)
mm upgrade --dry-run                 # 계획만 출력, 실제 변경 없음
```

선택 기능(extras)은 현재 `uv tool` 설치 내역에서 자동으로 찾습니다. `memtomem[all]`을 사용했다면 `[all]` 설정을 유지합니다. 설치 기록이 없거나 읽을 수 없으면 extras를 찾지 못하므로, `--dry-run` 출력의 `Extras:` 줄을 확인하고 필요하면 `--extras`를 지정하세요.

이전 릴리스에서 업그레이드했다면 다음 항목을 확인합니다.

- **0.6.9 이전에서 업그레이드한 경우:** 메모리 디렉터리 전체에 `mm index`를 한 번 실행합니다. 모든 파일을 redaction guard로 검사하므로, 이전 버전에서 이 검사 없이 저장된 내용은 `blocked`로 보고되고 파일을 정리해 다시 인덱싱할 때까지 보류됩니다. 텍스트와 문맥이 바뀌지 않은 청크는 기존 벡터를 유지하므로 `--force`는 필요하지 않습니다.
- **PKCS#8 형식의 개인 키**(`BEGIN PRIVATE KEY`, `BEGIN ENCRYPTED PRIVATE KEY`)는 0.6.12 이전에는 쓰기 검사(write guard)를 통과했으며, 업그레이드해도 이미 저장된 내용은 다시 검사하지 않습니다. `mm mem rescan --scope <tier> --json`으로 키가 들어 있는 저장 청크를 확인하고, 보고된 각 파일에서 키를 제거한 뒤 `mm index <dir>`를 실행합니다. rescan을 다시 실행해 아무것도 보고되지 않는지 확인합니다. 계속 보고되는 출처는 다시 인덱싱되지 않은 것입니다. 삭제한 파일, 제외된 경로, 10 MB를 넘는 파일, `mm index` 실행에서 오류가 보고된 파일이 해당합니다. 이런 청크를 제거하는 방법은 [보안 권고](https://github.com/memtomem/memtomem/security/advisories/GHSA-pfm2-fmvr-p8c8)에 있습니다. 호스팅 서비스나 Git 기록에 들어간 키는 교체(rotate)합니다.
- **0.7.0 이전에서 업그레이드한 경우:** 기억 파일과 Context Gateway의 agent·command 파일의 frontmatter를 YAML로 읽습니다. 다시 인덱싱하면 따옴표 없는 ` #` 뒤의 내용은 주석으로 처리되어 경고와 함께 제외되고, 키 뒤의 콜론 다음에는 공백이 있어야 합니다. `#` 문자를 값에 포함하려면 따옴표로 감쌉니다. 업그레이드한 뒤에는 백업을 다시 만드세요. 내보내기는 이제 bundle v4로 저장하며, 이전 버전의 가져오기는 v4가 추가한 범위·프로젝트·유효 기간 필드를 무시하므로 0.7.0 이상에서만 완전히 복원됩니다.
- **0.7.1 이전에서 업그레이드한 경우:** `namespace="!system"`은 이제 시스템 네임스페이스를 제외한 모든 네임스페이스를 선택합니다. 따라서 이름이 문자 그대로 `!system`인 네임스페이스(0.7.0에서 `mm index --namespace`, 네임스페이스 규칙, 직접 호출한 `mem_add`로 생길 수 있음)는 이 이름으로 더 이상 선택할 수 없습니다. `mem_search`, `mem_recall`, `mm search`, `mm recall`에서 이 값을 포함한 쉼표 목록(예: `"!system,work"`)은 거부되므로 저장된 필터에서 제거합니다. 해당 네임스페이스는 `mem_do(action="ns_list")`로 찾고 `mem_do(action="ns_rename", params={"old": "!system", "new": "<name>"})`로 옮긴 뒤, 이 이름을 만든 규칙이나 플래그도 수정합니다. 0.7.1에서는 규칙을 수정하지 않고 두면 재인덱싱 시 같은 이름이 다시 생길 수 있고, 0.7.2부터는 이 이름을 거부하거나 건너뜁니다(다음 항목 참고).
- **0.7.2 이전에서 업그레이드한 경우:** 검색 시 이름으로 조회할 수 없는 네임스페이스에는 더 이상 쓰지 않습니다. `,`나 `*`를 포함한 이름, `!system`, 공백만 있는 이름, 에이전트 도구가 거부하는 에이전트 ID가 포함된 `agent-runtime:` 이름(`agent-runtime:foo:bar`)이 이에 해당합니다. 빈 문자열은 지금도 네임스페이스를 지정하지 않은 것으로 처리됩니다. `mem_add`, `mem_batch_add`, `mem_fetch`, `mem_index`, `mem_import`, Notion·Obsidian 가져오기, `mm index --namespace`, 웹 추가·인덱싱 경로는 이런 이름을 쓰기 전에 거부합니다. 이 검사는 `mm add --namespace`, 세션 도구, `mem_ns_*` 도구의 검사보다 범위가 좁으므로 `claude:-Users-me-project`처럼 규칙이 만드는 이름은 계속 사용할 수 있습니다. 인덱서는 네임스페이스 규칙, 폴더 이름(`enable_auto_ns`), `default_namespace`에서 나온 이런 이름을 건너뛰고 다음 규칙, `enable_auto_ns`, `default_namespace` 순으로 넘어갑니다. 검사를 통과하지 못한 `default_namespace`는 청크를 네임스페이스 없이(`default`) 저장합니다. `mm config set`, `mem_config`, `mm init --namespace`, `mem_policy_add`도 이런 이름을 거부합니다. `config.json`이나 `config.d` 조각에 이미 있는 값은 그대로 로드되지만, `namespace.rules`는 목록 전체를 한 번에 저장하므로 이 경로로 규칙을 수정하려면 해당 항목을 먼저 고쳐야 합니다. 이런 대상으로 이미 저장된 라이프사이클 정책은 실행될 때 아무것도 옮기지 않고 오류를 보고합니다. 이미 이런 이름으로 저장된 행은 일반 재인덱싱이나 `--force` 재인덱싱 후에도 이름이 유지됩니다. `mem_do(action="ns_rename", ...)`로 옮기거나(원본 이름이 빈 문자열이면 거부), 규칙을 고친 뒤 `mm index --reassign-namespaces`를 실행합니다.
- **0.7.3 이전에서 업그레이드한 경우:** [`harvest` 워크플로](/ko/ltm/project-workflows/#review-coverage)를 실행하는 클라이언트에 직접 작성했거나 이전 `mm init --mcp`가 작성한 MCP 등록에는 `env`(OpenCode는 `environment`)에 `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`가 필요합니다. 없으면 도구가 필요한 시점에 워크플로가 아무것도 쓰지 않고 멈춥니다. `incremental`과 `backfill` 모드에서는 커밋 메시지를 읽기 전, `full` 모드에서는 메시지를 하나 이상 전부 읽은 뒤입니다. `topic` 모드와 `full` 도구 모드로 실행한 서버(이 도구를 원래 노출함)는 영향을 받지 않습니다. `mm init --mcp kimi`를 다시 실행하면 Kimi Code 항목이 이 변수를 포함해 새로 작성됩니다. `mm init --mcp claude`(또는 `json`)는 기존 Claude 등록을 그대로 두므로 직접 추가해야 합니다([수동 등록 예시](/ko/guides/connect-ai-client/#연결-전-확인) 참고). 수동 등록을 함께 유지하는 Claude 플러그인 사용자는 `mm doctor --claude-mcp`를 실행한 뒤, 수동 항목의 실행 조합을 플러그인 버전과 맞추거나 수동 항목을 제거하고 플러그인을 다시 불러온 다음 `/mcp`로 확인합니다.
- **0.7.4 이전에서 업그레이드한 경우:** [`MemtomemBaseStore`](/ko/use-cases/langgraph/#두-어댑터를-구분하세요)는 0.7.4 이상이 저장소를 처음 열 때 레코드 파일을 `<root>/records.v2/`로 옮깁니다. 업그레이드하기 전에 같은 저장소를 사용하는 이전 버전 memtomem 프로세스를 모두 중지합니다. 이동은 자동으로 되돌리지 않으며 이전 버전은 `records.v2/`를 읽지 않습니다. 되돌리려면 업그레이드 전에 만든 저장소 루트 사본을 복원합니다.
- **0.7.5 이전에서 업그레이드한 경우:** `mem_edit`와 `PATCH /api/chunks/{id}`는 청크의 원본이 아닌 인덱싱된 텍스트에 대한 편집을 거부합니다. wikilink가 해석된 텍스트나 병합된 섹션이 그 예입니다. 이때는 아무것도 쓰지 않고 청크의 원본 텍스트와 `base_hash`를 담아 `edit_base_mismatch`로 응답합니다. 원본 텍스트를 수정해 그 `base_hash`와 함께 다시 보냅니다. `base_hash`를 지정한 편집은 원본 텍스트를 그대로 교체하므로, 제목과 헤더를 포함해 유지할 줄을 모두 보내야 합니다. 편집 전에 `GET /api/chunks/{id}/source`로 같은 원본 텍스트와 `base_hash`를 받을 수 있으며, Web UI 편집기가 이 경로를 사용합니다. `base_hash` 없이 `mem_add`로 작성한 항목의 본문만 수정하는 경우에는 이전처럼 제목과 `> created:` / `> tags:` 헤더를 유지합니다. 태그 없이 작성해 인덱싱된 텍스트에 `> created:` 줄이 보이는 항목에서는, 그 줄을 바꾸거나 옮기는 편집과 새 본문이 `>`로 시작하는 편집도 같은 방식으로 거부합니다.
- **0.7.5 이전에서 업그레이드한 경우:** 저장소가 행을 만들 때마다 청크의 `created_at`을 해당 항목의 `> created:` 줄에서 가져옵니다. 따라서 항목을 수정하거나 인덱스를 다시 만들어도 처음 작성한 날짜가 유지됩니다. 기간 지정 조회(`mm recall --since` / `--until`, `mem_recall`의 `since` / `until`), 최신순 정렬, 중복 정리에서 가장 오래된 사본을 고르는 기준, `created_at` 기준 라이프사이클 정책이 이 날짜를 따릅니다. 시간 감쇠는 `updated_at`을 읽으므로 바뀌지 않습니다. `base_hash` 없이 새 본문을 `## ` 제목으로 시작하면 항목 전체가 교체되면서 기존 헤더가 제거되므로, 그 항목은 수정한 시점으로 기록됩니다. 날짜는 섹션 첫머리의 인용 블록에 있는 `> created:` 줄에서만 읽으며, ISO 8601 시각으로 해석되지 않는 값은 무시합니다. 이미 저장된 행은 기존 `created_at`을 유지하고, 이런 줄이 없는 텍스트는 이전처럼 인덱싱을 실행한 시점으로 기록됩니다.
- **0.7.5 이전에서 업그레이드한 경우:** 기본 네임스페이스가 아닌 데이 파일 이름 형식(`{date}--{slug}-{digest}.md`)을 따르며 이름을 해석할 수 있는 파일은, 작성 주체나 파일이 비어 있는지 여부와 관계없이 파일 이름이 가리키는 네임스페이스에 속합니다. 해석할 수 없는 파일 이름은 이전과 같이 처리합니다. 아직 저장된 행이 없는 이런 파일에 네임스페이스 인자, 에이전트 세션 바인딩, `mem_ns_set` 설정 없이 내용을 추가하면 파일 이름의 네임스페이스에 저장됩니다. 이런 파일에 다른 네임스페이스로 쓰는 요청(`mem_add(file=...)`, `mm add --file`, Web UI의 추가)은 다른 네임스페이스 혼합과 같이 거부하며, `allow_namespace_mix=true` / `--allow-namespace-mix`로 허용할 수 있습니다. DB가 없어졌거나 다른 컴퓨터에서 저장된 행이 없는 상태로 이런 파일을 다시 인덱싱하면, 세션 바인딩보다 우선해 그 네임스페이스로 되돌립니다. 저장된 행, 명시한 `namespace`, `--reassign-namespaces`는 여전히 우선합니다. 작성한 뒤에 옮긴 네임스페이스(`mem_ns_rename`, `mem_ns_assign`, 보관·승격 정책)는 DB에만 기록되므로, 인덱스를 다시 만들면 해당 파일은 이름에 담긴 네임스페이스로 돌아갑니다. DB를 유지하거나, 다시 만든 뒤 이동을 다시 적용합니다.
- **0.7.9 이전에서 업그레이드한 경우:** Context Gateway 쓰기 도구 9개(`mem_context_init`, `generate`, `sync`, `pull`, `memory_migrate`, `artifact_migrate`, `artifact_transfer`, `version`, `promote`)가 MCP에서 제거되었으므로 `mm context`(`init`, `generate`, `sync`, `pull`, `memory-migrate`, `migrate`, `copy` / `move`, `version`)로 실행합니다. 관리 디렉터리·등록된 프로젝트 계층·`~/.memtomem/uploads` 밖에서 경로를 지정해 인덱싱한 청크는 ID 기반 편집·삭제 시 `source_unmanaged`로 거부되고, 프로젝트 범위 `mm pinned` / `mem_pinned_*` 쓰기·삭제는 `.memtomem`·계층 디렉터리·`pinned` 또는 그 하위 디렉터리가 심볼릭 링크·정션이면 거부하며, `mm web`은 교차 출처 브라우저의 `/api/*` 요청을 읽기·쓰기 모두 `403`으로 거부합니다(필요 시 `--trusted-origin <hostname>` 지정). 또한 기존 환경은 의존성을 다시 해석할 때까지 `opentelemetry-api` 1.45.1이 남을 수 있으므로 설치 방식에 맞게 갱신해(`mm upgrade` / `uv tool upgrade memtomem`, 캐시된 `uvx` 실행은 `uv cache clean opentelemetry-api && uv cache prune`, 가상 환경은 `pip install -U opentelemetry-api`) `1.45.2` 이상인지 확인하고, 기존 가상 환경의 `filelock`은 `pip install -U filelock`으로 올리며, macOS·Linux의 기존 `~/.memtomem/cache/fastembed` 디렉터리는 `chmod 700 ~/.memtomem/cache/fastembed`로 권한을 잠그세요.
- **0.7.10 이전에서 업그레이드한 경우:** `mem_export`는 파일 이름만 받아 `~/.memtomem/exports/`에 씁니다([자주 쓰는 액션](/ko/ltm/mcp-tools/#자주-쓰는-액션) 참고). 경로를 넘기는 클라이언트, 프롬프트, 워크플로는 `Export refused: output_file must be a file name, not a path` 오류를 받습니다. `mem_config`로는 더 이상 `session_trace.*`를 변경할 수 없으므로 `mm config set`이나 Web UI를 사용하세요. `mm context`, `mm mem init`, Web UI의 동기화는 심볼릭 링크나 정션인 프로젝트 항목을 거부합니다([Context Gateway](/ko/ltm/context-gateway/) 참고). 쓰기 차단 규칙이 6개 늘었고 제목, 태그, JSON 이스케이프된 텍스트도 검사하므로, 이전에 통과하던 쓰기·인덱싱·동기화가 거부될 수 있습니다. 이미 저장된 내용은 다시 검사하지 않으므로, 계층마다 한 번씩 저장된 기억 청크는 `mm mem rescan --scope <tier>`로, Context Gateway 아티팩트는 `mm context rescan --scope <tier>`로 점검하세요(각 명령은 담당 저장소만 검사). memtomem은 이제 `opentelemetry-api>=1.45.2`를 요구하므로, OpenTelemetry를 더 낮은 버전으로 고정한 환경(API를 정확히 1.45.1로 요구하는 `opentelemetry-sdk==1.45.1` 포함)은 그 고정을 바꾸기 전까지 의존성을 해석하지 못합니다. 특정 릴리스를 고정한 MCP 항목(`memtomem[...]==<version>`)은 고정 버전을 바꾸기 전까지 그 릴리스를 계속 실행하며, 플러그인이나 `mm` CLI를 업데이트해도 바뀌지 않습니다.
- **0.7.11 이전에서 업그레이드한 경우:** 기존 `dedup_scan` 예약 작업은 저장소 전체를 순서대로 검사하기 시작합니다([`mm schedule`](#mm-schedule-add--list--run-now--delete) 참고). 0.7.11 이상의 프로세스가 저장소를 처음 열면 `schedules` 테이블에 `job_state` 열을 추가하며, 이전 버전의 memtomem도 이 데이터베이스를 계속 사용할 수 있습니다. polling watcher(macOS 기본값)에서는 memtomem 밖에서 수정한 내용이 쓰기 후 약 5~6초가 아니라 약 10~15초 뒤에 인덱스에 반영됩니다. 이전 간격을 유지하려면 `indexing.watcher_poll_interval_ms`를 `1000`으로 설정하고 서버를 다시 시작합니다. 설치된 패키지의 `memtomem/server/` 디렉터리 안에 둔 `.env`는 더 이상 읽지 않으므로 `memtomem/`이나 그 상위 디렉터리로 옮깁니다.
- **0.7.13 이전에서 업그레이드한 경우:** `uvx`로 extra를 지정한 요구 사항(`memtomem[all]==…`, `memtomem[onnx]==…`)을 실행하면서 Python을 지정하지 않은 MCP 항목은, uv가 3.12보다 오래된 Python을 선택하면 서버가 시작되기 전에 멈출 수 있습니다(`No solution found`). 고정 버전을 바꿀 때 `uvx` 바로 뒤에 `--python 3.12`도 추가합니다. JSON이나 TOML의 `args` 배열에서는 `"--python", "3.12"`를 맨 앞에, OpenCode의 `command` 배열에서는 `"uvx"` 바로 뒤에 둡니다. uv가 Python을 내려받지 않도록 설정되어 있으면 이런 항목에는 컴퓨터에 설치된 Python 3.12가 필요합니다. 수동 등록을 함께 사용하는 Claude 플러그인 사용자는, 플러그인이 이제 `uvx --python 3.12 --from 'memtomem[onnx]==0.8.1' memtomem-server`로 서버를 실행하므로 `mm doctor --claude-mcp`를 실행한 뒤 수동 항목을 플러그인과 맞추거나 제거합니다([Claude Code](/ko/guides/connect-ai-client/#claude-code) 참고).
- **0.7.14 이전에서 업그레이드한 경우:** Web UI의 OpenAPI 스키마 주소가 `/api/openapi.json`으로 바뀌었으며, 다른 `/api/*` 경로와 같은 Host·Origin 검사를 거칩니다. `/openapi.json`은 이제 404를 반환하므로 이 주소를 읽던 클라이언트 생성기나 스크립트를 수정합니다. `/api/docs`는 그대로입니다.
- **0.7.15 이전에서 업그레이드한 경우:** `update` 워크플로의 이름이 별칭 없이 `harvest`로 바뀌었습니다. `/memtomem:harvest`(Claude Code), `$memtomem:memtomem-harvest`(Codex CLI), `/memtomem-harvest`(OpenCode, Cursor), `memtomem-harvest` 스킬(Kimi Code, Antigravity CLI)로 실행합니다. 직접 복사한 스킬 묶음은 삭제하기 전까지 이전 `memtomem-update` 폴더가 새 폴더 옆에 남습니다. 예를 들어 `~/.kimi-code/skills/memtomem-update/`나 Cursor·Antigravity CLI용으로 프로젝트에 복사한 사본이 그렇습니다. 이미 저장한 항목은 그대로 찾을 수 있습니다. `memory-update-item` 태그, `update-item:` 키, `mem_update_coverage` 도구는 이름이 바뀌지 않았습니다. 또한 쓰기와 `namespace.default_namespace`는 NUL 문자가 들어간 네임스페이스를 거부하며, 대상에 NUL 문자가 들어간 저장된 정책은 실행되지 않습니다. 기존 행은 변환하지 않습니다.
- **0.7.16 이전에서 업그레이드한 경우:** MCP `mem_add`·`mem_batch_add`의 `file=`는 해석된 경로와 표기가 같은 경로만 받습니다. 경로 중간의 심볼릭 링크, 정션, `..`이나 macOS `/tmp`·심볼릭 링크로 된 홈 디렉터리 같은 별칭은 거부하므로 대상 디렉터리를 직접 적습니다. `mm add --file`은 자체 경로 검사를 그대로 사용합니다.
- **0.7.17 이전에서 업그레이드한 경우:** 업그레이드하기 전에 memtomem 서버, 공유 데몬, `mm web`을 모두 중지합니다. 0.7.17의 `mm upgrade`, `mm daemon stop`, `mm web stop`은 pid 파일에 기록된 시작 토큰을 OS가 여전히 보고할 때만 신호를 보내는데, 0.7.16 이하에서 시작한 프로세스는 토큰을 기록하지 않았으므로 신호를 보내지 않고 거부합니다. 이미 CLI를 교체했다면 OS 도구로 중지하거나, 0.7.17 이상을 실행하는 실행기로 다시 시작해(MCP 항목의 고정 버전을 먼저 옮김) 토큰을 기록할 수 있게 합니다. OS가 토큰을 보고하지 않는 환경에서는 OS 도구를 사용합니다.
- **0.7.18 이전에서 업그레이드한 경우:** `indexing.supported_extensions`를 저장한 적이 없으면 다음 스캔부터 코드 확장자 17개를 추가로 인덱싱하고 임베딩합니다. 내보낸 자격 증명이 들어 있기 쉬운 `.sh` 스크립트도 포함됩니다. 이전 범위를 유지하려면 업그레이드하기 전에 `~/.memtomem/config.json`의 `indexing` 섹션에 `"supported_extensions": [".md",".json",".yaml",".yml",".toml",".py",".js",".ts",".tsx",".jsx"]`를 추가하세요(`mm config set`은 0.7.18부터 이 목록을 지원). 0.7.17에서 직접 정한 목록을 저장했다면, 이후 다른 설정을 저장하면서 `indexing` 값이 빠졌을 수 있으므로 `indexing.memory_dirs`에 디렉터리가 모두 있는지 확인합니다. `file:` URI로 쓴 `storage.sqlite_path`는 거부하므로 절대 경로로 바꿉니다. 하드 링크가 여러 개인 기억 파일은 이름이 하나만 남을 때까지 추가·편집·삭제를 거부합니다. `mem_dedup_remove`는 `mm index <file>`로 인덱스 기록을 갱신하기 전까지 해당 소스를 거부합니다. `read_only_memory_dirs`의 같은 경로에 쓰는 memtomem 프로세스가 여러 개라면 모두 함께 업그레이드하세요.
- **0.8.0 이전에서 업그레이드한 경우:** 보안 수정은 0.8.x에만 제공됩니다. 특정 릴리스를 고정한 MCP 항목과 플러그인은 업데이트하기 전까지 그 버전을 계속 실행합니다. Claude Code 자동화 플러그인은 `PATH`의 `mm`이 함께 배포된 버전과 정확히 같을 때만 훅을 실행하므로 둘을 함께 업그레이드합니다. `langchain-memtomem` 0.2.2 이하는 0.8.0과 함께 설치할 수 없으므로 0.2.3으로 올립니다. `mem_fetch`는 이제 `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY`를 사용하지 않아, 이런 프록시로만 인터넷에 접속하는 컴퓨터에서는 연결하지 못합니다. `SSL_CERT_FILE`과 `SSL_CERT_DIR`은 계속 적용합니다. `project_local` 계층 안에 있는 `project_shared` 계층의 노트는 `mm index --force <file>`을 한 번 실행한 뒤에 편집하거나 삭제할 수 있습니다. `mm init`의 질문에 순서대로 답하는 스크립트는 임베딩 초기화 질문이 MCP 등록보다 먼저 나온다는 점을 반영해야 합니다. 등록된 프로젝트가 있으면, 이미 삭제된 디렉터리에서 실행한 프로젝트 범위 검색은 거부합니다.
- **0.8.1 이전에서 업그레이드한 경우:** 저장소가 `kiwipiepy` 토크나이저를 사용하거나 일본어·중국어 노트를 포함하면 키워드 인덱스를 한 번 다시 만듭니다. 저장소를 여는 모든 프로세스를 먼저 업그레이드한 뒤 [재생성 절차](https://github.com/memtomem/memtomem/blob/v0.8.1/docs/guides/configuration.md#rebuild-the-keyword-index)를 따르세요.

  `croniter` 라이브러리 8 버전은 일부 cron 표현식을 거부하거나 다른 날짜로 해석합니다. 주로 날짜(일)와 요일 또는 `#`을 함께 쓴 표현식이 해당합니다. 거부된 표현식은 `mm schedule list`에 표시되며, 나머지를 확인하는 방법은 [변경 기록](https://github.com/memtomem/memtomem/blob/v0.8.1/CHANGELOG.md)에 있습니다.

  `embedding.base_url`과 `llm.base_url`에서 호스트 뒤에 오는 `@`는 `%40`으로 씁니다. `mm context sync --include`로 `CLAUDE.md` 같은 지침 파일도 갱신해 왔다면 `--include` 없이 한 번 더 실행합니다. MCP 항목에 고정한 버전을 0.8.1로 바꾸고, Claude Code 자동화 플러그인과 `mm` CLI를 함께 업그레이드합니다.

0.6.5부터 데이터베이스 스키마 버전은 3입니다. 새 버전이 DB를 처음 열 때 변환하며, 이후 이전 버전 실행 파일은 데이터를 변경하지 않고 `This database has schema version 3, but this memtomem binary only supports up to 2` 오류와 종료 코드 1로 중단됩니다. 이전 `memtomem==` 버전을 고정한 MCP 항목처럼 서버를 직접 실행하는 클라이언트도 함께 업그레이드해야 합니다.

### `mm uninstall`

실행 파일과 별도로 `~/.memtomem/`의 설정, DB, 설정 조각, 백업, 업로드를 정리합니다. `uv tool uninstall memtomem` 같은 패키지 관리자 명령은 실행 파일만 제거하므로 이전 데이터가 남을 수 있습니다. `mm uninstall`은 v0.1.23부터 이 데이터까지 정리합니다.

```bash
mm uninstall                  # 대화형, ~/.memtomem 상태 삭제(컬렉션 자격 증명 제외)
mm uninstall -y               # 확인 프롬프트 스킵
mm uninstall --keep-config    # config.json + config.d/* + 백업 보존
mm uninstall --keep-data      # SQLite DB + ~/.memtomem/memories/ 보존
mm uninstall --force          # 제한된 POSIX 휴리스틱만 우회(살아 있는 프로세스는 먼저 종료 필요)
```

기본 경로 밖에 지정한 `storage.sqlite_path`도 삭제 대상 목록에 포함합니다. [실시간 검색 컬렉션](#mm-collection)의 자격 증명은 OS 자격 증명 저장소에 있어 삭제되지 않으므로, 먼저 연결마다 `mm collection disconnect <name>`을 실행하고 제공자 설정에서 권한을 철회합니다. WAL 손상을 막기 위해 MCP 서버나 [공유 데몬](#shared-daemon)이 실행 중이면 작업을 거부합니다. 먼저 종료하세요. 데몬은 `mm daemon stop NAME`으로 중지하며, `--force`로도 이 거부를 우회할 수 없습니다. 상태를 삭제할 때는 종료된 데몬의 로그와 남아 있는 세션 항목도 함께 제거합니다. `--force`는 살아 있는 인스턴스 레지스트리, 라이프사이클 잠금, 신뢰할 수 없는 레지스트리나 Windows의 열린 DB를 우회하지 못합니다. `~/.claude.json`, `~/.codex/config.toml` 같은 외부 편집기의 MCP 설정은 경로만 알려 주고 수정하지 않습니다. Antigravity의 경우 CLI의 `~/.gemini/config/mcp_config.json`, 이전 경로인 `~/.gemini/antigravity-cli/mcp_config.json`, IDE의 `~/.gemini/antigravity/mcp_config.json`, VS Code 기반 연동의 `~/Library/Application Support/Antigravity/User/mcp.json`을 확인합니다. 마지막에는 설치 방식에 맞는 실행 파일 제거 명령(예: `uv tool uninstall memtomem`, `pip uninstall memtomem`)을 출력합니다.

> 전체 시작 과정은 [빠른 시작](/ko/guides/quickstart/)을 참고하세요.

## 명령별 전체 옵션 인덱스

기준 릴리스에서 지원하는 긴 형식의 공개 옵션을 정리했습니다. 짧은 별칭과 공통 `--help`는 생략합니다. 인자·기본값·제약은 해당 명령의 `--help`로 확인하세요.

| 명령 | 옵션 |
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
