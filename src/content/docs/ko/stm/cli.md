---
title: STM CLI 레퍼런스
description: STM 프록시를 관리하는 mms 명령을 용도별로 정리합니다. 명령이 실패할 때 --json으로 출력되는 오류 형식도 설명합니다.
---

`mms` 명령은 `memtomem-stm` v0.8.6 패키지와 함께 설치됩니다. 이 페이지에는 최상위 명령을 빠짐없이 정리했습니다. 설치된 버전의 정확한 옵션은 `mms <command> --help`로, 버전은 `mms --version` 또는 `mms version`으로 확인하세요.

STM으로 업스트림 서버 설정을 가져와도 원래 등록 정보는 그대로 보존되므로, 언제든 `mms eject`로 원래 MCP 클라이언트 설정에 복원할 수 있습니다.

<a id="명령어"></a>

<a id="명령"></a>

## 설정·등록

### `mms init`

가장 빠르게 동작을 확인하려면 결과가 일정한 내장 읽기 전용 데모를 만들고, 감지된 클라이언트에 등록한 뒤 전체 진단을 실행하세요.

```bash
mms init --demo --client auto
mms doctor
```

선택 옵션을 지정하지 않으면 설정 도우미는 먼저 기존 MCP 클라이언트 설정에서 서버를 찾아, 사용자가 고른 서버를 가져옵니다(여러 개 선택 가능, 프로젝트 로컬 항목은 `--allow-project-configs`를 지정한 경우에만 표시). 아무것도 고르지 않으면 설정을 저장하지 않고 종료하며, 가져올 수 있는 항목이 없을 때만 연결할 서버 하나를 직접 묻습니다. 필요하면 연결을 확인한 뒤 프록시 설정을 저장하고 클라이언트에 등록합니다.

`--demo`는 탐색을 건너뜁니다. 클라이언트 선택값은 `auto`, `claude`, `codex`, `json`, `skip`입니다. `--mcp claude|json|skip`은 이전 버전과의 호환을 위해 유지하며, 두 옵션을 함께 지정하면 오류가 납니다.

| 옵션 | 설명 |
|---|---|
| `--config PATH` | 프록시 설정 경로(기본 `~/.memtomem/stm_proxy.json`) |
| `--no-validate` | 선택적 연결 확인 생략 |
| `--client auto\|claude\|codex\|json\|skip` | 현재 클라이언트 등록 흐름 선택 |
| `--mcp claude\|json\|skip` | 이전 등록 흐름의 호환 표기 |
| `--resume` | 프록시 설정이 있으면 클라이언트 등록부터 이어서 진행 |
| `--demo` | 결과가 일정한 내장 읽기 전용 서버 설정. 0.8.4부터 `demo_issue_thread`에 [`mms try`](#mms-try)와 같은 설정을 적용하고, 마지막에 클라이언트에서 시험할 요청 문구를 출력 |
| `--freshness live\|balanced\|reuse` | 응답 캐시 최신성 설정(기본 `balanced`) |
| `--allow-project-configs` | 프로젝트 내부의 MCP 설정 탐색 허용 |
| `--replace-registration` | 선택된 클라이언트의 기존 등록 교체 |
| `--save-unverified` | 연결 확인에 실패해도 설정 저장 |
| `--json` | JSON 결과 문서 하나 출력 |
| `--prune-originals` | 설정이 성공적으로 끝난 뒤, 가져온 서버의 원본 직접 등록을 클라이언트에서 제거. 단, [아래 경우](#when-init-keeps-the-originals)는 제외 |
| `--lang en\|ko` | 토큰 예산 언어 설정. `ko`는 CJK 전용 비율과 상한을 기록 |

`--lang ko`는 `chars_per_token=1.85`, `default_max_result_chars=8500`, 서버별 `max_result_tokens=2000`처럼 한국어·CJK(한중일) 문자에 맞춘 토큰 환산 기본값을 함께 설정합니다. 대화형 터미널이 아닌 환경에서 `--lang`을 생략하면 `en`을 사용합니다.

설정 파일이 이미 있으면 `mms init`은 보통 중단됩니다. 중단된 클라이언트 등록을 이어 가려면 `--resume`, 서버를 추가하려면 `mms add`, 프록시 설정을 바꾸지 않고 다른 클라이언트에 등록하려면 `mms register`를 사용하세요.

<a id="when-init-keeps-the-originals"></a>

#### init이 원본 등록을 남기는 경우

0.8.6부터 `mms init`은 다음 경우에 `--prune-originals` 지정 여부와 관계없이, 가져온 서버의 원본 등록을 제거하지 않습니다.

- 클라이언트 등록을 건너뛴 경우
- `mms`라는 이름의 기존 등록을 유지한 경우
- 기존 `memtomem-stm` 항목을 유지했지만, 그 항목이 이 설정을 읽는 STM인지 확인할 수 없는 경우. Claude Code와 `.mcp.json`에서는 `uvx memtomem-stm` 같은 래퍼를 STM으로 인식하지 않습니다. Codex에서는 항목이 이 설정을 읽는지만 확인하고, 이름이 같으면 STM으로 봅니다.

이 설정으로 STM을 등록한 뒤 같은 디렉터리에서 `mms prune --all --config <path> --dry-run`을 실행하면 제거할 수 있는 항목을 확인할 수 있습니다. 항목을 확인하는 기준은 업스트림 [CLI 문서](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#register)를 참고하세요.

가져온 서버의 이름이 `memtomem-stm`이면, 그 등록을 교체할 때 `--prune-originals`가 없어도 원본이 클라이언트에서 제거됩니다. STM은 원본을 `~/.memtomem/pruned_upstreams.json`에 백업하려고 시도하며, 백업하지 못하면 경고합니다.

### `mms try`

자신의 서버를 STM에 연결하기 전에, STM이 긴 도구 응답을 어떻게 줄이는지 확인합니다. `mms try`는 인자나 옵션을 받지 않으며 설정을 바꾸지 않습니다.

```bash
mms try
```

STM에 포함된 이슈 스레드(단계 다섯 개의 댓글과 최종 결정으로 구성된 합성 샘플 데이터)를 대상으로 로컬 MCP 세션을 실행합니다.

1. 내장 데모 서버의 `demo_issue_thread` 도구를 직접 호출합니다.
2. 같은 도구를 STM을 거쳐 호출합니다. 이때 선택형 압축(selective), 2,000자 제한을 적용하고 응답 캐시와 관련 기억 제시는 끕니다. 첫 응답에 최종 결정과 근거가 없으면 에이전트처럼 `stm_proxy_select_chunks`로 `Final decision` 섹션을 요청합니다.
3. 직접 받은 응답과 STM을 거친 응답 모두에 결정과 근거가 들어 있는지 확인한 뒤 문자 수를 출력합니다.
4. 관련 기억 제시를 켜고 STM을 거쳐 스레드를 한 번 더 읽습니다. 이때 LTM 서버 대신 내장된 예제 서버를 사용하며, STM이 추가한 예제 기억을 출력합니다. 이 실행은 문자 수 비교에 포함하지 않습니다(0.8.4).

memtomem-stm 0.8.6에서 한 번 실행한 결과입니다.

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

마지막 줄은 직접 추가하는 서버의 기본 설정(`auto` 압축, 16,000자 예산)입니다. 내장 스레드는 이 예산보다 짧으므로 기본 설정에서는 압축하지 않습니다.

모든 서버가 로컬 stdio 하위 프로세스로 실행되므로 네트워크, 사용자의 LTM, 클라이언트 등록이 필요하지 않습니다. 비교에 쓰는 프록시 설정과 하위 프로세스의 사용자 상태(SQLite 저장소와 로컬 키)는 명령이 끝나면 삭제되는 임시 홈 디렉터리에 저장됩니다. 하위 프로세스에는 이 디렉터리를 `HOME`으로, MCP SDK의 기본 시스템 변수만 전달하며 사용자의 `MEMTOMEM_STM_*` 설정은 전달하지 않습니다. 실행은 30초가 지나면 중단됩니다. 마지막 응답에 기억 블록이 없어도 실패로 처리합니다. 실패하면 `Error: Local comparison failed (<reason>).`를 출력하고 종료 코드 1을 반환하며, reason에는 예외 메시지가 아니라 예외의 종류나 코드만 표시합니다. 자신의 서버를 연결하려면 [`mms add --import`](#mcp-클라이언트에서-일괄-가져오기)로 이어 가세요.

### `mms register`

`mms init` 이후에 MCP 클라이언트 등록 절차만 다시 실행합니다. 초기 설정에서 `skip`을 선택했거나 클라이언트를 재설치한 뒤 다시 등록할 때 유용합니다.

```bash
mms register --client auto           # 감지된 지원 클라이언트
mms register --client claude         # Claude Code
mms register --client codex          # Codex
mms register --client json           # 현재 디렉터리에 .mcp.json 작성
mms register --client skip           # 수동 등록 안내 출력
```

전체 옵션은 `--config`, `--client auto|claude|codex|json|skip`, 호환 `--mcp claude|json|skip`(두 옵션을 함께 지정하면 오류), `--replace-registration`, `--json`입니다. 반복 실행해도 안전하며 교체를 요청하지 않으면 기존 등록을 유지합니다.

0.8.5부터는 `mms`라는 이름으로 등록된 서버도 STM 등록으로 봅니다. 이 등록은 그대로 유지하며, `--replace-registration`을 지정하면 바꾸지 않고 종료 코드 1을 반환합니다. 그 서버가 STM이 아니라면 `mms register --client skip`으로 수동 등록 방법을 확인하세요.

`.mcp.json`의 항목을 교체하면 원격 서버 연결에 쓰는 필드(`url`, `headers`, `headersHelper`, `oauth`, 그리고 `"stdio"`가 아닌 `type`)가 제거됩니다. `env`는 기존 항목이 명령이 있는 stdio 항목일 때만 유지합니다. `mms init`이 가져온 항목이 아니면 사본을 남기지 않으므로, 필요한 내용은 미리 저장하세요.

기존 등록 조회가 15초 안에 끝나지 않거나, 기존 등록을 제거할 수 없거나, `claude mcp add`가 시간을 초과하면 두 번째 등록을 추가하지 않고 종료 코드 1을 반환합니다. `claude` CLI가 없거나 `claude mcp add`가 오류를 반환할 때만 `.mcp.json`에 등록합니다.

`mms register`나 `mms init`은 관련 기억 자동 표시 설정을 두 가지 형식으로 저장합니다. 이전 버전과 호환되도록 환경 변수 `MEMTOMEM_STM_SURFACING__USE_DAEMON`, `MEMTOMEM_STM_SURFACING__TIMEOUT_SECONDS`, `MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT`를 기록하고, 세 값을 JSON 객체 `MEMTOMEM_STM_SERVER_FLAGS`에도 저장합니다. 서버는 JSON 객체의 값을 우선하므로 개별 환경 변수만 수정해도 설정은 바뀌지 않습니다.

`MEMTOMEM_STM_SERVER_FLAGS` 안의 값도 함께 수정하세요. 이 객체에는 위의 세 키만 있어야 하며 값은 모두 문자열이어야 합니다. 관리 기본값으로 되돌리려면 `--replace-registration`으로 다시 등록하세요.

`MEMTOMEM_STM_SERVER_FLAGS` 값의 형식이 잘못되었거나 유효하지 않으면 서버는 시작 시 변수 이름을 알리는 줄을 출력하고 종료 코드 1로 끝납니다. 0.8.0 이전에 작성한 등록에는 일반 변수만 있습니다.

`mms register`는 신뢰할 수 없는 작업 디렉터리가 `sys.path` 맨 앞에 추가되지 않도록 `<python> -P -m memtomem_stm` 형태로 등록하며, `mms init --demo`는 `args: ["-P", "-m", "memtomem_stm.demo_server"]`를 기록합니다(`GHSA-2p94-5932-5f3p`). 0.7.8 이전에서 업그레이드할 때는 프로젝트별 `.mcp.json`에서 `mms register --client json --replace-registration`, Claude Code 사용자 범위는 `mms register --client claude --replace-registration`, Codex는 `mms register --client codex --replace-registration`을 실행해 기존 등록을 갱신하고(기본 경로가 아닌 설정으로 등록했다면 같은 `--config <path>` 전달), 직접 작성한 호스트 설정은 `"-m"` 앞에 `"-P"`를 추가하세요. `stm_proxy.json`에 이전 데모 업스트림이 있다면 `mms init --demo --resume`은 기존 항목을 바꾸지 않으므로 `upstream_servers.demo.args`를 `["-P", "-m", "memtomem_stm.demo_server"]`로 수정합니다.

### `mms add <name>`

STM이 중계할 MCP 서버를 등록합니다.

```bash
mms add filesystem --command filesystem-server --prefix fs
mms add github --command github-mcp --args "--token $GH_TOKEN" --prefix gh
mms add remote-api --transport streamable_http --url https://example/mcp --prefix api
mms add filesystem --command filesystem-server --prefix fs --validate
```

| 플래그 | 설명 |
|------|-------------|
| `--command` | 실행할 서버 명령(stdio 연결) |
| `--args` | 공백으로 구분된 인자 |
| `--prefix` | 도구 네임스페이스 (`--from-clients` 사용 시에만 생략 가능). 도구는 `{prefix}__{tool}` 형태 |
| `--transport` | `stdio` (기본), `sse`, `streamable_http` |
| `--url` | `sse` / `streamable_http` 엔드포인트 URL |
| `--env KEY=VALUE` | 연결한 서버 프로세스에 전달할 환경 변수(반복 가능) |
| `--header KEY=VALUE` | `sse` / `streamable_http`용 평문 헤더(반복 가능, 설정 파일 권한 `0600`) |
| `--compression` | `auto` (기본), `none`, `truncate`, `selective`, `hybrid` |
| `--max-chars` | 서버별 문자 예산. 생략하면 설정에 값을 쓰지 않으므로 모델에 맞춰 조정되는 전역 예산(`default_max_result_chars`, 기본 16,000자)을 상속하며, 지정하면 그 값으로 고정 |
| `--validate` | 저장 전에 MCP `initialize`와 `list-tools`로 서버 확인 |
| `--timeout` | `--validate`에서 서버별로 기다릴 시간(초, 기본 `10`) |
| `--json` | JSON 결과 문서 하나 출력 |

#### MCP 클라이언트에서 일괄 가져오기

`mms add --from-clients`(별칭 `--import`)는 Claude Desktop, Claude Code, 프로젝트 `.mcp.json`에 등록된 서버를 찾아 STM 프록시 설정(`stm_proxy.json`)으로 한꺼번에 가져옵니다. `mms init`과 같은 탐색·선택 화면을 사용하며 이미 등록된 서버는 건너뜁니다. 클라이언트 설정을 `~/.mms/registry.toml`로 옮기는 [`mms import`](#mms-import)와는 다른 명령입니다.

```bash
mms add --from-clients               # 대화형 일괄 가져오기
mms add --import                     # 별칭
mms add --from-clients --prune       # 가져온 뒤 원본 클라이언트에서 직접 등록 제거
```

가져오기에 성공하면 같은 서버가 STM 프록시 경로와 원본 클라이언트의 직접 경로 양쪽에 표시됩니다. 직접 경로는 압축·캐시·관련 기억 검색을 거치지 않습니다. 가져온 항목에는 원본 클라이언트 종류와 기존 등록 정보 사본을 함께 기록하므로 [`mms eject`](#mms-eject-name)로 언제든 원래 상태를 복원할 수 있습니다.

`--prune` 옵션을 지정하거나 대화형 터미널의 확인 질문에서 동의하면(기본값 **No**), 중복 등록을 정리합니다. Claude Code에서는 범위별로 `claude mcp remove`를 실행하고 Claude Desktop에서는 JSON 파일을 안전하게 다시 씁니다. 제거 전에는 각 항목을 `~/.memtomem/pruned_upstreams.json`에 백업하므로 이 작업도 되돌릴 수 있습니다. 비대화형 환경에서 `--prune` 없이 실행해도 가져오기는 완료됩니다. 이때 중복 등록은 그대로 두고, 경고와 함께 직접 제거하는 명령을 출력합니다.

대화형 모드에서 서버 하나만 가져오면 미리 보기(`Preview: add <name> as <prefix>__… in <config>.`)를 표시한 뒤 터미널에서 `Save this upstream to STM?`(기본값 yes)를 묻습니다. 서버 하나를 `--json` 없이 저장하면(스크립트 실행 포함) 다음 단계를 출력합니다. `mms register --client claude|codex --config <config>`와 클라이언트 재시작, 클라이언트에 읽기 전용 `<prefix>__` 도구 호출 하나를 요청하는 문장, 그리고 해당 서버의 MCP 호출 수가 늘었는지 확인하는 `mms stats --week --source mcp --config <config>`입니다.

`--prune`을 지정했거나 확인 질문에 동의했다면 기존 등록을 실제로 삭제했는지 확인하세요. 기존 등록이 모두 남아 있으면 `mms remove --config <config> -- <name>`을 실행합니다. 한 곳이라도 삭제했으면 `mms eject --dry-run …`으로 확인한 뒤 `mms eject … -- <name>`을 실행합니다. `remove`는 정리된 등록을 복원하지 않기 때문입니다.

이런 명령에 들어갈 경로나 서버 이름을 출력 인코딩으로 표현할 수 없으면 명령 대신 `# copy/paste hint unavailable: …`을 출력합니다([출력 인코딩](#output-encoding) 참고).

가져올 수 있는 서버가 없으면 Codex 전용 경로를 안내합니다. `mms import --from codex`로 Codex stdio 정의를 미리 보고 `--apply`로 레지스트리에 추가한 뒤, 프로젝트 표식이 아직 없으면 `mms project init`을 실행하고, `mms project enable`로 선택한 다음 `mms project route`를 미리 봅니다.

`NAME` / `--prefix` / `--command` / `--args` / `--url` / `--env` / `--header` / `--transport` / `--compression` / `--max-chars`와 함께 쓸 수 없습니다. `--prune`은 반드시 `--from-clients` / `--import`와 함께 써야 합니다. 0.8.6부터는 `--prefix=`처럼 값이 비어 있어도 함께 쓴 것으로 보고 종료 코드 2를 반환합니다.

STM 자신과 LTM 서버의 항목은 가져올 목록에 표시하지 않습니다. 0.8.6부터는 `memtomem-server.exe` 같은 Windows 실행 파일 이름도 제외합니다. 이때 다른 클라이언트에 같은 이름으로 등록된 별개의 서버가 대신 표시될 수 있습니다. 스크립트에서 `--select NAME --prune`을 실행하면 그 서버를 가져온 뒤 Claude Code, Claude Desktop, `.mcp.json`에 있는 등록을 제거하므로 먼저 출처를 확인하세요. Cursor 항목은 제거하지 않고 직접 수정하는 방법을 안내합니다.

<a id="host-discovery"></a>

#### 클라이언트 설정 탐색

`mms init`, `mms add --from-clients`, `mms prune`은 Claude Code가 설정 파일을 찾는 규칙을 따릅니다. `CLAUDE_CONFIG_DIR`가 절대 경로이면 `$CLAUDE_CONFIG_DIR/.claude.json`, 아니면 `~/.claude.json`을 읽고, 그 안에서는 저장소 루트의 프로젝트 항목을 사용하므로 하위 디렉터리에서도 루트에 등록한 서버를 찾습니다. 연결된 worktree나 submodule에서, 또는 `.git`이 심볼릭 링크인 경우에는 프로젝트 항목을 가져오기 대상으로 읽지 않습니다. 다만 이런 위치에서 `mms init`이 Claude Code에 유지한 `memtomem-stm` 등록을 확인할 때는 다른 프로젝트의 항목도 볼 수 있습니다. 이 항목은 원본 제거를 막을 수만 있습니다.

Claude Code가 어느 파일을 읽는지 STM이 판단할 수 없으면(예: 상대 경로이거나 비어 있는 `CLAUDE_CONFIG_DIR`, 설정된 `CLAUDE_CODE_CUSTOM_OAUTH_URL`, Claude Code 설정 디렉터리의 이전 형식 `.config.json`) Claude Code의 사용자·프로젝트 서버를 읽지 않고 안내를 출력합니다. `<cwd>/.mcp.json`은 이 경우에도 읽습니다. `mms import`, `mms host`, `mms eject`도 같은 규칙을 따릅니다.

`mms import`와 `mms host`는 Codex 사용자 설정을 `$CODEX_HOME/config.toml`에서 읽고, `CODEX_HOME`이 설정되지 않았거나 비어 있으면 `~/.codex/config.toml`을 읽습니다. `CODEX_HOME`이 상대 경로이거나 경로 구성 요소 중 `.` 또는 `..`가 있으면 Codex 설정을 읽지 않습니다.

`mms init`, `mms add --from-clients`, `mms prune`은 STM을 경유하지 않는 서버는 가져오지 않고 이름만 별도로 안내합니다.

- **Claude Code 플러그인 서버:** `claude`가 `PATH`에 있으면 현재 디렉터리에서 `claude plugin list --json`을 실행하고, 활성화된 플러그인이 등록한 MCP 서버를 `/mcp`에 표시되는 이름(`plugin:<plugin>:<server>`)으로 보여 줍니다. STM은 이 서버를 중계하지 않습니다. STM을 거치게 하려면 `mms add … --validate`로 추가한 뒤 플러그인 쪽 서버를 비활성화합니다. `--json`은 이 목록을 `plugin_bypass`에 담고, `/mcp`에서 비활성화한 서버를 확인하지 못한 이유를 `plugin_bypass_disables_unread`에 담습니다(`"no_key"`, `"no_config"`, 기록된 이유가 없으면 `null`). 단, 공통 쓰기 검사가 출력하는 실패 문서(`config_env_rejected`, 설정 잠금 오류)에는 두 키가 모두 없고, 설정 작업이 탐색 전에 멈추면 `mms init`의 결과 문서는 두 값을 `null`로 표시합니다.
- **Codex 등록 서버:** 해당 명령의 탐색 범위 밖에 있는 Codex MCP 등록을 이름만 보여 줍니다(`--json`: `codex_extra_servers`, 목록을 가져오지 못하면 `null`).

`mms import`와 `mms host status|scan|sync`는 같은 서버를 이 JSON 필드 없이 stderr에 출력하며, 플러그인 서버를 가져오거나 제거하지 않습니다. `mms doctor`는 이 서버들을 WARN 항목으로 보고합니다. 이 클라이언트 CLI 조회는 선택 사항이며 네트워크 요청을 보낼 수 있습니다. 건너뛰려면 `MMS_NO_HOST_PROBE=1`을 설정합니다.

<a id="numbers-stm-cannot-write"></a>

#### STM이 기록할 수 없는 숫자

0.8.6부터 `mms`는 숫자가 `Infinity`, `-Infinity`, `NaN`으로 기록될 JSON 설정 파일을 쓰지 않습니다. 이 값들은 올바른 JSON이 아니기 때문입니다. 부동소수점 범위를 벗어난 숫자도 해당합니다. 예를 들어 STM은 `1e400`을 무한대로 읽습니다. 파일은 그대로 둡니다. STM 프록시 설정과 `mms`가 직접 쓰는 클라이언트 설정 파일에 적용됩니다. 값을 직접 고친 뒤 명령을 다시 실행하세요. 명령별 검사 범위는 업스트림 [CLI 문서](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#numbers-stm-cannot-write)를 참고하세요.

### `mms list`

등록한 모든 서버의 상세 정보를 보여 줍니다.

```bash
mms list                             # 사람이 읽기 좋은 표
mms list --json                      # 스크립트용 JSON
```

표의 **ORIGIN** 열에는 각 서버를 가져온 위치가 표시됩니다. 값은 원본 클라이언트 종류(`mcp-json`, `claude-user`, `claude-project`, `claude-desktop`)이며, `mms add`로 직접 등록한 항목은 `-`로 표시합니다. 값 뒤의 `*`는 클라이언트의 원본 등록을 정리해 현재 STM을 통해서만 호출된다는 의미입니다. `mms eject <name>`로 복원할 수 있습니다. v0.1.32부터는 **SURFACING** 열도 표시하므로 서버별 `mms surfacing` 설정을 여기서 확인할 수 있습니다.

**SOURCE** 열은 각 서버 정의의 출처를 `file`, `env`, `file+env`로 표시하며, 환경 변수로만 정의된 서버도 행으로 나타납니다. **COMPRESSION** 열은 파일에 적힌 값이 아니라 실제로 적용되는 서버 기본 전략을 보여 줍니다. 서버가 `compression`을 생략하면 `default_compression`을 상속하고 `MEMTOMEM_STM_PROXY__*` 환경 변수 재정의도 반영합니다.

설정 파일이 검증에 실패하면 서버 시작 시 실제로 사용하는 환경 변수·기본값 기반 설정을 보여 주며, 시작 시 거부되는 환경 변수처럼 실행 설정을 만들 수 없을 때만 `unknown`으로 표시합니다. 서버가 하나 이상이면 표 아래에 `COMPRESSION shows the resolved server default; tool overrides may differ.` 줄과, 도구별로 명시한 `compression`마다 `"server"/"tool": strategy (tool override)` 줄이 이어집니다.

표에서는 URL의 사용자 정보, 쿼리 문자열, 프래그먼트를 지우고, 환경 변수가 적용된 행(`env`, `file+env`)의 인자는 `[args hidden]`으로 가립니다. 서버별 `max_result_chars`는 도구별 재정의로 달라질 수 있어 열로 표시하지 않으므로 `--json`이나 설정 파일에서 확인합니다.

등록한 서버가 없고 실행 설정이 유효하면 `mms list`는 `No upstream servers configured.` 다음 줄에 ``Run `mms add` (or `mms init`) to register an upstream.``를 출력합니다. 설정 파일이나 프록시 환경 변수가 검증에 실패한 경우에는 서버를 추가해도 해결되지 않으므로 이 안내를 출력하지 않습니다.

표의 열 구성은 바뀔 수 있으므로 스크립트에서는 `--json`을 사용하세요. `--json`의 `servers` 맵은 여전히 파일 내용을 그대로 보여 주고, 실제 실행 기준의 값은 `effective_servers`, `server_sources`, `effective_compression`(서버 이름별 `strategy`, `source`(`server` 또는 `global`), `tool_overrides`)에서 확인합니다. 이 값들은 실행 설정을 만들 수 없을 때뿐 아니라 실제 설정에 서버가 하나도 없을 때도 빈 객체(`{}`)가 되므로, 설정 실패 여부는 `config_valid`와 `config_error`로 판단합니다. 각 `effective_servers` 항목에는 서버에 적용되는 `delivery_format`과, `tool_overrides` 항목이 있는 도구별 적용 형식인 `tool_delivery_overrides`도 포함됩니다.

### `mms status`

프록시가 설정되어 있고 올바른 설정 파일을 가리키는지 요약해서 보여 줍니다. 서버별 상세 정보는 포함하지 않습니다.

```bash
mms status
mms status --json                    # 스크립트용 JSON
```

v0.1.32부터 `status`는 설정 경로, `enabled` 값, 스키마 검증 경고, `Servers: N (P host-pruned)`를 요약합니다. 서버별 압축 전략과 관련 기억 제시 상태는 `mms list`에서 확인합니다. `status --json`은 민감 정보를 가린 `servers` 맵 전체와 `server_count` / `pruned_count` 키를 반환하며, `effective_server_count`(환경 변수 때문에 시작할 수 없는 설정이면 `null`)도 포함합니다. `enabled`는 시작 시 설정 해석이 성공하면 환경 변수 재정의까지 반영한 실제 값입니다.

텍스트 출력의 마지막 줄에서는 다음에 할 일을 안내합니다. 설정 파일 오류에는 ``Run `mms config validate` to fix the proxy file.``, 환경 변수 때문에 서버를 시작할 수 없을 때(예: `MEMTOMEM_STM_PROXY=[]`)는 `Fix the runtime configuration named in the warning above first.`를 출력합니다. 서버가 등록되어 있으면 `mms list`와 `mms health`를, 그 밖의 경우에는 `mms add`를 안내합니다. `--json`에는 이 줄이 없습니다.

`Tuning` 줄은 환경 변수 재정의까지 반영해, `mms tune`이 읽는 지표 DB에서 표본이 충분한 도구의 수를 표시합니다. 표본이 충분한 도구가 없거나 이 설정을 불러올 수 없으면 표시하지 않습니다.

`list`와 `status`는 서버 시작 시와 같은 기준으로 설정을 검증하므로, 시작 시 거부되는 환경 변수가 있으면 설정을 유효하지 않은 것으로 표시합니다. `config_error`에는 값 없이 오류 위치와 유형 코드만 표시합니다. 위치에는 환경 변수나 헤더 이름 같은 키가 포함될 수 있지만 값은 포함되지 않습니다. 파일 오류의 자세한 내용은 `mms config validate`로 확인합니다.

### `mms remove <name>`

등록한 서버를 제거합니다.

```bash
mms remove filesystem                # 확인 프롬프트
mms remove filesystem -y             # 확인 생략
```

가져온 서버를 제거하면 원본 클라이언트 등록을 잃지 않고 복원할 수 있도록 `mms eject` 안내도 함께 출력합니다.

### `mms prune`

`mms init` 또는 `mms add --import`로 서버를 STM에 등록한 뒤, 원본 MCP 클라이언트(Claude Code, Claude Desktop, 프로젝트 `.mcp.json`)에 남아 있는 직접 등록을 한꺼번에 제거합니다. 그러면 모든 도구 호출이 STM 프록시 한 경로로만 흐르며 압축·캐시·관련 기억 검색을 거칩니다. 사용자가 직접 실행해야 하는 명령입니다.

```bash
mms prune --all                      # 이중 등록된 서버 모두
mms prune filesystem github          # 이름 지정 (한 개 이상)
mms prune --all --dry-run            # 무엇을 지울지만 미리보기
mms prune --all -y                   # 비대화 — 확인 프롬프트 생략
```

제거하기 전에 각 항목은 `~/.memtomem/pruned_upstreams.json`에 백업되므로 작업을 되돌릴 수 있습니다. 원본 클라이언트 등록으로 복원하려면 [`mms eject`](#mms-eject-name)를 사용하세요. 업스트림 항목은 STM 프록시 설정(기본 `~/.memtomem/stm_proxy.json`)에 그대로 남으며, `origin` 메타데이터가 있는 항목이면 제거에 성공한 원본 출처마다 제거된 상태를 그 메타데이터에 기록합니다.

0.8.6부터 STM은 Claude Desktop 항목을 제거하기 직전에 다시 읽습니다. 백업한 내용과 다르면 항목을 그대로 두고 실패로 보고하며, `mms prune`은 종료 코드 1을 반환합니다. `claude mcp remove`로 제거하는 항목에는 이 검사가 없습니다.

`mms prune`은 STM 자신의 등록으로 인식한 항목을 제거하지 않습니다. `uv run python -m memtomem_stm` 같은 래퍼로 실행하는 STM은 제거될 수 있으므로 먼저 `--dry-run`으로 확인하세요. 어떤 항목을 같은 서버로 판단하는지는 업스트림 [CLI 문서](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#prune)를 참고하세요.

### `mms eject <name>`

`prune`과 반대로 동작합니다. 가져온 서버를 원래 MCP 클라이언트 설정에 복원하고, 복원이 확인된 뒤에만 STM 항목을 제거합니다. STM 프록시를 시험한 뒤 사용하지 않기로 하면 안전하게 원래 상태로 되돌릴 수 있습니다. 여러 이름을 한꺼번에 지정할 수도 있습니다.

```bash
mms eject filesystem                 # 원본 클라이언트 설정에 복원 후 STM 항목 제거
mms eject filesystem github          # 여러 개 한 번에
mms eject filesystem --dry-run       # 무엇을 복원할지만 미리보기
mms eject filesystem --keep          # 클라이언트에 복원하되 STM 항목은 유지(이중 등록)
mms eject filesystem --yes           # 비대화 — 확인 프롬프트 생략
```

가져올 때 기록한 원본 등록 정보를 클라이언트에 다시 쓰고, 설정을 재확인한 뒤에만 STM 항목을 삭제합니다. 복원 도중 오류가 나면 중복 등록이 남을 수 있지만 서버는 적어도 한 곳에 남습니다.

`claude mcp add-json`으로 복원하는 경우(`claude-user`, `claude-project` 대상)에는 값이 `claude` 실행 인자에 노출되므로 항목의 `env`와 `headers`를 [`mms import`](#mms-import)와 같은 비밀값 분류기로 검사합니다. TTY에서는 해당 항목마다 확인을 요청하고, `--json`을 포함한 비대화형 실행에서는 `--allow-argv-secrets`가 필요하며, `--yes`로는 이 검사를 건너뛸 수 없습니다. 0.7.10부터 분류기가 더 많은 값을 비밀값으로 판단하므로, 이전에 통과하던 eject 스크립트에도 이 플래그가 필요할 수 있습니다. 복원에 실패하면 stderr와 `--json`의 `failed[].hint`에 전체 내용(비밀값 포함)이 들어간 수동 복원 명령을 출력하므로, 이 출력은 클라이언트 설정 파일과 같은 수준으로 다룹니다.

복원 대상 클라이언트 설정을 읽을 수 없거나 형식이 잘못되었을 때, 또는 Claude Code 프로젝트 항목이 연결된 worktree, submodule, 심볼릭 링크로 연결된 `.git`에서 기록되었을 때는 `--force`를 지정해도 `eject`가 거부됩니다. Claude Code가 어느 설정 파일을 읽는지 STM이 판단할 수 없을 때도 Claude Code 대상 복원은 거부됩니다([클라이언트 설정 탐색](#host-discovery) 참고). 이런 경우에는 `stm_proxy.json`의 `upstream_servers.<name>.origin.original`을 참고해 직접 복원합니다.

가져올 때 기록한 원본이 없으면 `eject`는 STM 항목으로 클라이언트 항목을 만듭니다. 이때 stdio 항목의 `command`가 문자열이 아니면 복원을 거부하므로, `stm_proxy.json`에서 먼저 고치세요.

| 플래그 | 설명 |
|------|-------------|
| `--to TARGET` | 출처가 기록되지 않은 항목의 복원 대상 지정 (`claude-user` / `claude-project[:PATH]` / `mcp-json[:PATH]` / `claude-desktop`). 출처가 이미 기록된 항목에서는 이 옵션을 무시합니다 |
| `--keep` | 클라이언트에 복원하되 STM 항목 유지(이중 등록) |
| `--force` | 같은 이름이지만 내용이 다른 클라이언트 항목 덮어쓰기 |
| `--allow-argv-secrets` | `env`나 `headers`에 비밀값으로 분류된 값이 있는 `claude mcp add-json` 복원 허용. `argv`가 프로세스 목록에 노출될 수 있음. TTY가 아니면 필요하며 `--yes`로 대신할 수 없음 |
| `--accept-schema-loss` | 복원한 클라이언트 항목이 원본과 구조적으로 일치하지 않아도 STM 항목 제거. 기본값은 STM 항목을 유지하고 실패 처리. 복원 후 확인 단계에서 클라이언트 설정을 읽을 수 없거나 항목을 찾지 못하면 이 옵션을 지정해도 STM 항목을 유지 |
| `--dry-run` | 계획만 출력, 쓰기 없음 |
| `--yes` / `-y` | 확인 프롬프트 생략 (스크립트 / CI / 비-TTY) |

## 관련 기억 제시·훅

### `mms surfacing <server> [on|off]`

특정 업스트림 서버의 관련 기억 자동 표시(**서피싱**)을 켜거나 끕니다. 상태 인자를 생략하면 현재 상태만 출력합니다.

```bash
mms surfacing filesystem             # 현재 상태 확인
mms surfacing filesystem off         # 이 서버의 서피싱 비활성화
mms surfacing filesystem on          # 다시 활성화
```

`surfacing_enabled` 값은 공용 프록시 설정(`stm_proxy.json`)에 기록됩니다. 실행 중인 프록시에도 재시작 없이 즉시 반영되며, 같은 `mms` 프록시를 공유하는 모든 MCP 클라이언트에 동일하게 적용됩니다. 자세한 동작은 [관련 기억 자동 표시](/ko/stm/surfacing/)를 참고하세요.

### `mms hook`

지원되는 클라이언트의 내장 도구 호출에 STM 서피싱을 연결합니다. Claude Code 및 호환 클라이언트는 `PostToolUse` 훅에서 이 명령을 실행합니다. 표준 입력(stdin)으로 JSON 이벤트를 받아 관련 기억이 담긴 `additionalContext`를 포함한 훅 응답을 출력하며, 내장 Bash 출력 압축은 Claude 전용 기능으로, 별도 설정(`MEMTOMEM_STM_HOOK__COMPRESSION__ENABLED=1`)으로 직접 켜야 하며 훅 명령에 `--host claude`를 명시했을 때만 출력을 바꿉니다.

`--host` 없이 실행한 `mms hook`은 클라이언트를 자동으로 판별하는데, 이 방식으로는 Claude와 Codex를 구분할 수 없으므로 출력을 바꾸지 않습니다. 0.7.10부터는 자동 판별로 Claude 어댑터에 전달된 호출 중 압축 대상이었을 호출(압축 전에 수행하는 검사를 모두 통과한 Bash 결과)에 대해, 출력은 그대로 전달하되 stderr에 경고를 출력하고 같은 경고를 최상위 `systemMessage`로 반환합니다.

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

`mms hook install --host claude --apply`는 `--host claude`와 데몬·제한 시간·검색어 원문 저장 플래그를 명시한 처리기를 Claude Code의 사용자 설정(`$CLAUDE_CONFIG_DIR/settings.json`, 없으면 `~/.claude/settings.json`)에만 추가합니다. install과 uninstall은 install이 작성한 처리기만 관리합니다. 즉 `hooks.PostToolUse[i].hooks[j]`에 있고 `args` 키가 없으며 `shell`이 없거나 `"bash"`인 `command` 처리기 중 명령 줄이 정확히 `memtomem-stm hook --host claude`(단독 또는 `uv run --directory <absolute dir>`(절대 경로) 뒤)이고, 뒤에 옵션이 없거나 install이 기록하는 순서대로 옵션이 나열되어 있어야 합니다.

install은 이 처리기를 그 자리에서 갱신하며 데몬, 제한 시간, 검색어 원문 저장 설정을 유지합니다. 환경 변수 접두사나 install이 만들지 않은 처리기에서는 설정을 읽지 않습니다. install이 만든 처리기가 여러 개이면 하나로 합칩니다.

단, 유지할 설정이 서로 다르면 작업을 중단합니다. 이때 `--apply` 여부와 관계없이 0이 아닌 종료 코드를 반환하고 설정을 그대로 두며, 오류에는 처리기 위치와 다른 설정의 이름만 표시하고 값은 표시하지 않습니다. `--daemon` / `--no-daemon`과 `--surfacing-timeout`은 해당 설정의 차이를 해소하고, `--inherit-runtime-env`는 설정 옵션이 없는 처리기 하나로 합칩니다. 그 밖의 경우에는 처리기를 하나만 남기고 나머지는 직접 삭제하세요.

`mms hook --host claude`나 `MEMTOMEM_STM_HOOK__COMPRESSION__ENABLED=1 mms hook`처럼 STM 훅과 비슷하기만 한 처리기는 두 명령 모두 그대로 두고, 명령 내용 없이 위치만 출력합니다. install은 그 옆에 자신의 처리기를 추가하므로, 이전 처리기를 남길 필요가 없으면 직접 삭제합니다. install은 `inf`나 `nan`처럼 훅이 유지할 수 없는 제한 시간을 거부합니다. 클라이언트별 정확한 판별 규칙은 업스트림 [CLI 문서](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#install--uninstall--per-host-registration)를 참고하세요. 기존 등록에 `--host claude`를 추가하려면 직접 수정합니다.

훅은 항상 종료 코드 0으로 끝납니다. 관련 기억 검색, 데몬, 압축 중 어느 단계에서 문제가 생겨도 클라이언트 도구의 원래 출력은 바꾸지 않고 그대로 전달합니다.

Claude Code는 긴 Bash 출력을 파일에 저장하고 모델에는 미리보기를 전달합니다. 0.8.2부터 훅은 이런 출력을 바꾸지 않으며, `mms stats`에는 `host_persisted`로 집계합니다.

| 옵션 | 설명 |
|---|---|
| `--host HOST` | 클라이언트 어댑터. 기본값 `auto`는 Cursor·Kimi 형식과 비어 있지 않은 Codex `turn_id`를 인식하고 나머지는 Claude로 처리하며, 알 수 없는 값이나 값 없는 `--host`는 경고 후 `auto`로 처리합니다. 출력을 바꾸려면 `claude`를 명시해야 합니다. `mms hook install`과 `uninstall`에는 `claude`, `codex`, `cursor`, `kimi` 중 하나를 `--host`로 반드시 지정합니다 |
| `--use-daemon` / `--no-daemon` | 이 호출에서 데몬 사용 여부 재정의 |
| `--surfacing-timeout-seconds N` | LTM 검색 제한 시간 재정의(데몬 경로에도 적용) |
| `--daemon-timeout-seconds N` | 훅과 데몬 사이 왕복 제한 시간 재정의 |
| `--persist-query-text` / `--no-persist-query-text` | 이 훅 호출의 검색어 원문 보존 여부 재정의 |

0.8.0부터 이 플래그는 같은 설정을 지정하는 모든 형태의 환경 변수(다른 철자의 변수, JSON 블록 안의 대소문자 변형, `null` 블록)보다 우선합니다. 훅이 시작하는 데몬은 이 값을 `MEMTOMEM_STM_HOOK_FLAGS`로 전달받으며, 이 변수는 `mms daemon run --detached`만 읽습니다. `--use-daemon`과 `--no-daemon`이 모두 없으면 경로는 `hook.use_daemon`(`MEMTOMEM_STM_HOOK__USE_DAEMON`)을 따릅니다.

`mms hook install`과 `mms hook uninstall`은 클라이언트의 설정 홈 변수(`CLAUDE_CONFIG_DIR`, `CODEX_HOME`, `KIMI_CODE_HOME`)가 절대 경로이면 그 아래의 설정 파일을 사용합니다. 변수가 상대 경로이거나 경로 구성 요소 중 `.` 또는 `..`가 있으면, 또는 `CLAUDE_CONFIG_DIR`나 `KIMI_CODE_HOME`이 비어 있으면 클라이언트가 어느 파일을 읽는지 판단할 수 없으므로 클라이언트의 훅 설정 파일을 읽거나 바꾸지 않고 오류로 종료합니다. 비어 있는 `CODEX_HOME`은 `~/.codex`로 처리합니다.

### `mms daemon`

`mms hook`이 사용하는 로컬 관련 기억 검색 데몬을 관리합니다. 데몬은 기본으로 활성화되며(`MEMTOMEM_STM_HOOK__USE_DAEMON=1`), 조건을 충족하는 첫 훅 호출에서 자동으로 시작됩니다. 보통은 직접 시작할 필요가 없습니다.

```bash
mms daemon status                    # 데몬 실행 여부 확인
mms daemon status --json             # 스크립트용 상태
mms daemon start                     # 직접 시작
mms daemon stop                      # 현재 설정의 데몬 중지
mms daemon stop --all                # 다른 설정 fingerprint의 데몬도 함께 중지
mms daemon restart                   # 이 설정을 중지한 뒤 한 번 새로 시작
mms daemon run                       # 포그라운드에서 서버 계속 실행
```

데몬은 현재 설정에 맞는 LTM MCP 세션 하나를 미리 연결해 둡니다. 호출할 때마다 세션을 새로 열도록 하려면 `MEMTOMEM_STM_HOOK__USE_DAEMON=0`으로 설정하세요. 단, 훅 명령에 `--use-daemon`이나 `--no-daemon`이 명시되어 있으면(`mms hook install`은 `--inherit-runtime-env` 없이 실행하면 이를 기록합니다) 그 플래그가 우선합니다.

데몬을 사용할 수 없을 때 새 세션을 여는 방식으로 대신 처리하려면 `MEMTOMEM_STM_HOOK__FALLBACK=cold`를 설정합니다. 데몬이 `busy`나 `expired`로 응답하면 이 설정과 관계없이 해당 호출의 관련 기억 추가를 건너뜁니다. 다른 설정 fingerprint로 실행 중인 데몬은 `MEMTOMEM_STM_*` 환경 변수가 다른 STM 프로세스(예: MCP가 실행한 서버와 셸·hook)가 사용 중인 데몬일 수 있으므로, `--all`로 중지하기 전에 `mms daemon status`로 확인합니다.

훅과 데몬 사이 프로토콜 버전은 데몬 식별값에 포함되며, 0.7.0부터 v9입니다. 릴리스의 업그레이드 안내에 프로토콜 변경이 있으면, STM을 실행하는 MCP 클라이언트를 종료하고 **업그레이드 전에** 이전 빌드로 `mms daemon stop`을 실행합니다. 새 빌드는 이전 빌드가 시작한 데몬에 접근할 수 없고, pending SQLite 저장소를 함께 쓰는 프로세스는 같은 버전이어야 하기 때문입니다.

0.7.9로 업그레이드하면 프로토콜은 v9 그대로이지만 데몬 fingerprint의 키를 `<data_dir>/stm-discovery.key`로 만들기 때문에, 이전 빌드가 시작한 데몬은 `foreign`으로 표시됩니다. 이 데몬에는 `mms daemon stop`과 `restart`로 더 이상 접근할 수 없으며, 훅은 기존 데몬과 별개로 새 데몬을 시작합니다. macOS·Linux에서는 `mms daemon stop --all`로, Windows에서는 목록에 표시된 프로세스를 직접 종료합니다. 그 뒤 이전 `stm-daemon-*.json`과 `.lock` 파일은 삭제해도 되지만 `stm-discovery.key`는 유지하세요.

0.8.4에서는 새 설정 `surfacing.block_style`이 데몬 식별값에 포함되어 값이 다시 바뀝니다. 0.8.3 이하가 시작한 데몬에는 더 이상 접근할 수 없으므로 MCP 클라이언트를 다시 시작하고 같은 방법으로 이전 데몬을 중지하세요. 기본 설정에서는 업그레이드 후 첫 훅 호출이 새 데몬을 시작하며, 그 호출에는 관련 기억이 표시되지 않습니다.

프로토콜 버전이 바뀌지 않은 업그레이드에서도 새 코드와 `-P` 실행 인자가 적용되도록 업그레이드 후 MCP 클라이언트를 종료하고 이전 데몬을 중지하세요(macOS·Linux에서는 `mms daemon stop --all`, Windows에서는 `--all`이 종료 신호를 보내지 못하므로 작업 관리자에서 이전 데몬 프로세스를 종료하며, OTLP `endpoint`가 검증에 실패하면 `mms daemon`이 설정을 읽으므로 먼저 수정합니다). 전체 절차는 업스트림 [업그레이드 안내](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/guides/operations.md#upgrading)를 참고하세요. `idle_timeout_seconds=0`으로 고정한 데몬은 스스로 종료되지 않으므로 `mms daemon stop --all`로 중지합니다. Windows에서는 이 명령으로 종료할 수 없으므로 작업 관리자에서 프로세스를 종료하세요.

`start`, `stop`, `status`, `restart`는 `--hook-command claude`를 받습니다. 등록된 훅 명령의 옵션(`--surfacing-timeout-seconds`, `--[no-]persist-query-text` 등)은 훅이 만드는 설정에 반영되고, 그중 두 개는 데몬 식별값에 포함됩니다. 따라서 셸에서 그대로 실행한 `mms daemon` 명령은 훅과 다른 데몬을 가리킬 수 있습니다(기본 설치는 `--no-persist-query-text`를 기록합니다). `--hook-command claude`를 지정하면 `mms hook install --host claude`가 Claude Code 사용자 설정에 작성한 STM 훅 명령의 옵션을 훅과 같은 방식으로 적용하며, `start`가 실행하는 데몬도 이 값을 전달받습니다. 그러면 `mms doctor`가 훅의 데몬 경로에서 확인하는 데몬을 대상으로 동작하고, `status`는 해당 명령에 `--use-daemon` / `--no-daemon`이 있으면 그 값으로 훅의 데몬 사용 여부를 표시합니다. 이때 안내 메시지에는 `stop --all`이 나오지 않습니다. `stop --all`은 훅의 데몬을 포함해 `data_dir` 아래에서 연결을 받는 모든 데몬을 대상으로 하기 때문입니다.

설정에 install이 만든 STM 훅 명령이 없거나, 여러 개이거나, 훅을 실행할 수 있지만 읽을 수 없는 명령이 있거나, 설정을 읽을 수 없으면 아무 작업 없이 종료 코드 1을 반환합니다. 훅 명령을 읽지 않는 Windows에서는 항상 1입니다. 나머지 설정은 여전히 셸의 환경에서 가져오므로, Claude Code가 다른 환경, 작업 디렉터리, STM 버전으로 실행하는 훅은 다른 데몬을 쓸 수 있습니다.

`mms daemon stop`은 처리한 모든 데몬이 종료를 마쳤거나, 실행 중인 데몬이 없거나, 발견한 기록이 오래된 것일 때만 종료 코드 0을 반환합니다. 그 밖의 경우에는 stderr에 이유를 출력하고 종료 코드 1을 반환합니다. 예를 들어 5초 동안 대기한 뒤에도 데몬의 라이프사이클 잠금(lifetime lock)이 해제되지 않았거나, 프로세스에 종료 신호를 보낼 수 없거나, Windows에서 종료 신호로만 중지할 수 있는 데몬이 여전히 연결을 수신 중인 경우입니다.

`--all`은 모두 합쳐 최대 10초까지 기다리며, 대기가 끝났을 때 handshake 없이 표시된 데몬이 여전히 lock을 잡고 있거나 lock을 확인할 수 없으면 종료 코드 1을 반환합니다. `data_dir`가 있지만 목록을 읽을 수 없으면 다른 설정의 데몬을 하나도 중지하지 않고 종료 코드 1을 반환합니다. `stm-discovery.key`를 읽을 수 없거나 형식이 잘못되었으면 `start`, `stop`, `restart`, `status`가 종료 코드 1을 반환합니다. `mms daemon restart`는 중지 단계가 성공한 경우에만 새 데몬을 시작합니다.

`mms daemon status`는 handshake가 없지만 lifetime 잠금이 걸려 있거나 확인할 수 없으면 현재 설정의 데몬을 `starting` 또는 `unknown`으로 표시합니다. `mms daemon status --json`은 다른 설정 fingerprint로 실행 중인 데몬을 `foreign` 목록으로 보여 줍니다. 각 항목에는 `fingerprint`, `pid`, `host`, `port`, `idle_shutdown_seconds`, `exits_when_idle`이 포함되며 인증 토큰은 포함되지 않습니다. `exits_when_idle`은 유휴 시 스스로 종료하는 데몬이면 `true`, 종료하지 않는 데몬(`idle_shutdown_seconds`가 `null`)이면 `false`이고, 값이 없거나 유효하지 않은 경우에는 `null`(알 수 없음)로 표시됩니다.

각 항목에는 `listening`과 `lock`도 포함됩니다. handshake 없이 잠금만 유지하는 다른 설정의 데몬은 `handshake_absent: true`와 `null`인 `pid`로 표시됩니다(텍스트 출력에서는 `pid=?`). 키를 읽을 수 없으면 `status --json`은 `"state": "unknown"`과 `error`를 반환하며, 목록을 읽을 수 없는 `data_dir`에 키도 없으면 이전 빌드가 `"stale"`로 표시하던 상태를 `"unknown"`으로 표시합니다. 기록을 읽을 수 없는 데몬은 잠금이 걸려 있거나 확인할 수 없는 동안에만 목록에 나타나며, `handshake_unreadable: true`와 함께 `pid`, `host`, `port`, `idle_shutdown_seconds`, `exits_when_idle`이 `null`로 표시됩니다. `data_dir`가 있지만 목록을 읽을 수 없으면 `foreign`은 `null`이고 `foreign_error`에 오류 종류가 담깁니다.

`queue` 객체와 텍스트 출력의 `queue:` 줄에는 `pre_auth_evictions`가 있습니다. 데몬은 인증 전 연결을 최대 64개까지 유지하며, 이를 넘으면 가장 오래된 인증 전 연결을 끊고 이 값을 1 늘립니다.

## 진단·튜닝

### `mms health`

등록한 모든 서버의 MCP 연결 상태를 점검합니다. 출력은 `status` / `list`와 일관된 형식으로 보기 좋게 표시됩니다.

```bash
mms health                           # 사람이 읽기 좋은 출력
mms health --json                    # 스크립트용 JSON
mms health --timeout 5               # 서버별 연결 타임아웃(초)
mms health --names                   # 64자 MCP 도구명 한도를 넘는 도구도 함께 보고
```

`--names`는 `mcp__<server>__<prefix>__<tool>`의 전체 길이가 MCP의 64자 제한을 넘어 등록 후 표시되지 않는 도구를 찾을 때 사용합니다.

점검 대상은 설정 파일의 서버 항목에 환경 변수 재정의(`MEMTOMEM_STM_PROXY` / `MEMTOMEM_STM_PROXY__UPSTREAM_SERVERS…`)를 반영한 목록이며, `mms doctor`가 확인하는 목록과 같습니다. 환경 변수로만 정의한 서버도 점검하고 `--json`의 `servers`에 포함합니다. `command`처럼 환경 변수로 재정의한 필드는 환경 변수 값으로 점검합니다.

실행 설정이나 재정의를 반영한 목록이 검증에 실패하면 설정 파일에 선언된 서버를 점검합니다. 설정 파일의 `upstream_servers`는 객체여야 하며, `null`이나 목록이면 점검 전에 종료 코드 1로 끝납니다. `"bad": 7`처럼 객체가 아닌 서버 항목 하나는 건너뛰고 잘못된 설정으로 보고하며, 이때 종료 코드는 0입니다.

`health`는 서버별 **회로 차단기** 상태도 표시합니다. v0.1.32부터 기본으로 활성화됩니다. 연속 3회 호출에 실패하면 해당 서버의 도구는 약 60초 동안 `circuit_open`을 바로 반환하므로 매번 재시도하거나 제한 시간이 끝날 때까지 기다릴 필요가 없습니다. 캐시된 응답은 계속 제공하고 다른 서버에는 영향을 주지 않습니다. `stm_proxy.json`에서 해당 서버에 `circuit_max_failures: 0`을 지정하면 매번 다시 시도하는 이전 동작으로 돌아갑니다.

`health`와 `doctor`는 서버 시작 시와 같은 기준으로 설정을 검증합니다. 예를 들어 `MEMTOMEM_STM_PROXY='[1]'`처럼 시작 시 거부되는 환경 변수가 있으면 `health`는 `config_valid: false`를 보고합니다. 오류 표시에는 거부된 값과 예외 메시지를 포함하지 않으며, 일부 항목은 다음과 같이 가립니다.

- 설정 오류는 오류 위치와 유형만 표시합니다.
- 서버 확인에 실패하면 예외 메시지 대신 `ConnectError`, `HTTP 401 (HTTPStatusError)`, `MCPError -32602 (Invalid params)`처럼 예외 유형만 표시합니다. `mms add --validate`와 가져오기 검증도 같습니다. 원래 메시지가 필요하면 서버 명령을 직접 실행하거나 엔드포인트에 직접 접속해 확인합니다.
- URL에서는 쿼리 문자열과 프래그먼트를 지웁니다.
- 피드백·지표 DB의 SQLite 오류는 `DatabaseError (SQLITE_CORRUPT)`처럼 표시합니다.
- stdio LTM 서버의 실행 인자는 `<command> [args hidden]`으로 가립니다. `--json`의 `surfacing.ltm_server.args`는 인자마다 `<REDACTED>` 하나로 표시하므로 개수는 확인할 수 있습니다. 실제 값은 `MEMTOMEM_STM_SURFACING__LTM_MCP_ARGS` 설정에서 직접 확인합니다.

`--json`에는 `doctor`가 출력하는 점검 행과 같은 `surfacing.runtime_profile_checks`가 포함됩니다.

### `mms doctor`

상태, 연결, 설정을 검사해 PASS/WARN/FAIL 보고서 하나로 출력합니다. 기본 실행은 상태를 바꾸지 않으며 LTM도 검색하지 않습니다. FAIL이 있으면 종료 코드 1, WARN만 있으면 종료 코드 0을 반환합니다.

```bash
mms doctor
mms doctor --json --timeout 5
mms doctor --measure-ltm             # 이미 실행 중인 데몬으로 읽기 전용 검색 5회
```

옵션은 `--config`, `--json`, `--timeout`, `--measure-ltm`입니다. 측정 모드는 데몬이 없을 때 새로 시작하지 않습니다.

시작 시 거부되는 환경 변수가 있으면 `config schema` 검사가 FAIL이 되어 종료 코드 1을 반환합니다. 관련 기억 제시 기회 기록에 집계할 내용이 있으면 참고용 `surfacing opportunities` 검사를 표시합니다. 업그레이드한 프로세스가 `stm_feedback.db`를 처음 열기 전까지는 새 테이블이 없다고 보고합니다. 오류 표시 방식은 [`mms health`](#mms-health)와 같습니다.

WARN 항목에는 STM 밖의 Codex MCP 등록(`codex_extra_servers`)과 STM을 거치지 않는 Claude Code 플러그인 서버(`plugin_bypass`)도 표시되며, `MMS_NO_HOST_PROBE=1`이면 이 조회를 건너뜁니다. 0.7.10부터 추가된 `hook registration` 항목(`--json`에서는 `"id": "hook_registration"`)은 Claude Code 사용자 설정의 `PostToolUse` 처리기를 읽고, STM 훅 명령에 `--host claude`가 없거나, 훅을 실행하지 않거나, 일반 단어로만 이루어지지 않아(따옴표, `$HOME`이나 `~`, 다른 실행기, Windows에서는 모든 셸 형식 명령) 확인할 수 없으면 WARN으로 표시합니다. 명령 내용은 표시하지 않고 위치만 알려 줍니다. 설정 파일을 읽을 수 없으면 그 이유를 WARN으로 표시합니다.

0.8.4부터는 `mms`라는 이름으로 등록된 STM도 찾습니다. 클라이언트 CLI가 응답하지 않으면 등록 여부를 확인할 수 없다고 표시합니다. 점검한 stdio 서버가 실패하면 stderr의 마지막 20줄까지만 보여 주고, 공유 데몬을 사용하는 경우 찾을 수 없는 LTM 명령의 이름을 알려 줍니다.

0.8.6부터 `compression tuning` 검사는 환경 변수 재정의까지 반영해, `mms tune`이 읽는 지표 DB에 표본이 충분한 도구가 있는지 확인합니다. 런타임 설정을 사용할 수 없으면 검사하지 않았다고 표시합니다.

이 항목은 파일에 STM 훅으로 보이는 처리기가 있거나 파일을 읽을 수 없을 때만 나타나므로, 이전에 통과하던 설정이 WARN으로 바뀔 수 있습니다. 종료 코드는 바뀌지 않습니다.

`next:` 줄은 `mms hook install --apply`가 아니라 직접 수정하는 방법을 안내합니다. install은 직접 등록한 형식과 일치하는 처리기만 바꾸고, `mms hook`이나 `NAME=value mms hook` 같은 다른 STM 훅 줄은 새로 추가한 처리기 옆에 그대로 두기 때문입니다. PASS는 이 항목이 인식한 명령에만 해당하므로 래퍼 스크립트 뒤의 훅은 빠질 수 있습니다. 프로젝트, 로컬, 관리형 Claude Code 설정은 읽지 않습니다.

0.8.0부터는 Claude Code 사용자 설정에 `mms hook install`이 소유한 처리기가 정확히 하나 있고 STM 훅을 실행할 수 있는 다른 처리기가 없으면, doctor가 훅과 같은 방식으로 그 명령의 플래그를 적용해 훅의 설정을 만듭니다. 이때 `ltm server` 항목은 그 설정이 택하는 경로를 확인하고, 새 `env overrides` 항목은 설정이 만들어지는지 보고하며, 안내에 `mms daemon start --hook-command claude`가 나올 수 있습니다. 그 밖의 경우에는 doctor를 실행한 환경만 확인하고 그 이유를 표시합니다. doctor는 클라이언트가 아닌 자신의 환경을 읽으므로 훅과 결과가 다를 수 있습니다.

`--config`를 지정하면 독립 실행 데몬에 대한 안내에서 그 파일로 데몬 명령을 실행하는 방법을 알려 줍니다(Windows에서는 `MEMTOMEM_STM_PROXY__CONFIG_PATH`를 직접 설정하라고 안내합니다). 항목별 조건은 업스트림 [CLI 문서](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#doctor)를 참고하세요.

### `mms config validate`

환경 변수로 값을 덮어쓰지 않고 JSON 파일 자체를 엄격하게 검사합니다. 파일이 없거나 JSON 해석·스키마 오류 또는 알 수 없는 키가 있으면 0이 아닌 종료 코드를 반환합니다.

```bash
mms config validate
mms config validate --config ./stm_proxy.json --json
```

### `mms stats`

저장소를 새로 만들거나 이전하지 않고, 디스크에 기록된 압축·관련 기억 제시 통계를 읽습니다. 압축, progressive 전달, 관련 기억 제시 통계의 집계 대상은 전체 기간이 아니라 아직 보존된 행입니다(예외인 캐시 블록은 아래 참고). 압축 행은 소스(`mcp`, `hook`)별로 `proxy.metrics.max_history`개를 기준으로 정리되는데, 정리하는 프로세스의 값으로 일정량씩 삭제하므로 한 소스가 이 설정의 값을 넘을 수 있습니다. progressive 읽기와 관련 기억 제시 행은 각 보존 기간이 지나면 삭제됩니다.

`mms hook`은 `metrics.db_path`와 `metrics.max_history`를 프록시 설정 파일이 아닌 자신의 환경에서만 읽습니다. 따라서 훅 기록의 위치를 옮기려면 훅의 환경에도 `MEMTOMEM_STM_PROXY__METRICS__DB_PATH`를 설정해야 하며, 그렇지 않으면 `--source hook`은 훅이 쓰지 않는 파일을 읽습니다.

```bash
mms stats [--config PATH] [--tool TOOL] [--source mcp|hook] [--all-time | --week] [--json]
```

CLI는 디스크에 저장된 지표만 보여 줍니다. 현재 프로세스의 실시간 횟수는 관찰·관리 MCP 도구에서 확인하세요.

- **압축 통계 측정 기준:** 관련 기억을 덧붙이기 전의 첫 응답 텍스트를 측정하며, 이후 `stm_proxy_read_more` 읽기는 포함하지 않습니다.
  - 명시적 `progressive` 응답이 여러 조각으로 나뉘면 첫 조각과 푸터만 기록합니다. 따라서 해당 도구의 절감률이 이전보다 높게 표시됩니다.
  - 측정 기준이 기록되지 않은 이전 성공 MCP 행이 있으면 경고합니다.
  - `--json` 요약에는 `initial_response_calls`, `unclassified_mcp_calls`, `measurement`가 추가됩니다.
  - `Context query supplied on N of M observed live MCP responses` 줄은 검색어 출처가 기록된 보존된 실시간 MCP 행(M) 중 에이전트가 `_context_query` 인자를 보낸 행(N)을 셉니다. M이 0이거나 `--source hook` 또는 `--all-time`을 지정하면 표시하지 않습니다(`--json`: `compression.context_query`).
  - 실험 기능인 [구조화 전달](/ko/stm/compression/#structured-chunk-delivery)을 사용한 호출은 별도의 `Structured delivery:` 줄(호출 수, 직렬화된 기본 문자 수, 측정한 MCP 바이트 수, `--json`: `compression.structured_delivery`)로 집계하며 절감률 계산에는 넣지 않습니다.
- **`--all-time`:** 압축, progressive 전달, 관련 기억 제시 통계를 전체 기간 합계로 바꿉니다. 관련 기억 제시 실패는 7일 기준을 유지합니다. `--json`은 각 범위를 `compression_scope`, `progressive_scope`, `surfacing_scope`(`retained` 또는 `all_time`)로 알려 줍니다. progressive와 관련 기억 제시의 전체 기간 합계는 보존된 행에 0.8.0 이상의 프로세스가 만든 집계 테이블을 더한 값이므로 그 전에 삭제된 행은 빠지며, 집계 테이블이 없거나 검사를 통과하지 못한 블록은 전체 기간 합계를 표시하지 않습니다. hook 처리 결과 집계를 신뢰할 수 없으면 해당 수치는 보존된 행 기준으로 돌아갑니다(텍스트 출력에 `(retained rows)` 표시). 조건은 업스트림 [CLI 문서](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats)를 참고하세요. 압축의 전체 기간 합계는 보존된 행에, 삭제된 행을 날짜·소스·서버·도구별로 집계해 두는 `proxy_metrics_daily` 테이블의 값을 더한 것입니다. 이 테이블은 0.7.7 이상의 지표 기록 프로세스(MCP 서버, `mms hook`, `mms tune`)가 지표 DB를 처음 열 때 만들어지며, 그 전에 삭제된 행은 복구할 수 없습니다. 이 경우 **Incomplete before** 줄에 집계 누락 기준 시점과 유실된 행 수를 표시합니다. 0.7.10 이상의 지표 기록 프로세스가 DB를 처음 열면 `proxy_metrics`에 `hook_compression_status` 열을, 삭제된 hook 행의 처리 결과를 보관하는 두 번째 집계 테이블 `proxy_metrics_hook_status_daily`를 추가합니다. 이 테이블도 정리되지 않습니다. 같은 파일을 쓰는 이전 STM이 기록한 행은 `not recorded`로 표시됩니다.
- **`--week`:** 보고서를 오늘(UTC)과 그 전 6일의 도구별 요약으로 바꿉니다. 프록시한 MCP 도구마다 호출 수, 절약한 첫 응답 텍스트 문자 수, 캐시로 줄인 업스트림 호출 수, `read_more` / `select_chunks` 후속 호출 수를 표시하고, 이어서 `mms hook` 관찰 수를 도구별로 표시합니다. `--tool`과 `--source`로 필터링할 수 있으며 `--all-time`과 함께 쓰면 사용법 오류가 납니다. 절약한 문자 수는 계산에 필요한 정보가 있는 호출의 첫 응답만 집계합니다. 따라서 일부 호출은 집계에서 빠질 수 있습니다. STM이 계산할 수 없는 값은 `n/a`(`--json`에서는 `null`)로 표시하며, 이는 0이 아닙니다. MCP 활동이 없으면 STM을 거치는 읽기 전용 호출 후 다시 실행하라고 안내하며, 업스트림이 설정되지 않았으면 그 앞에 `mms add --import`도 안내합니다. `--json`은 별도 문서(`start_utc`, `through_utc`, `mcp`, `hook`, `available`, `errors`, 설정 상태와 필터)를 출력합니다. 필드별 의미와 `n/a`가 되는 조건은 업스트림 [CLI 문서](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats)를 참고하세요.
- **캐시:** `Proxy / Cache` 블록은 응답 캐시 조회(적중, 실패, 저장 불가), 저장 가능한 조회의 적중률, 캐시에서 제공한 문자 수를 표시합니다. 값은 정리되지 않는 일별 테이블 `proxy_cache_daily`에서 읽으며, 0.7.11 이상의 기록 프로세스가 이 테이블을 만든 시점부터 집계됩니다. `proxy.enabled`, `proxy.cache.enabled`, `proxy.metrics.enabled` 중 하나라도 false이면 `Not collecting`을 표시합니다. 캐시는 프록시한 도구에만 적용되므로 `--source hook`에서는 이 블록을 생략합니다. `--json`: `cache`. 저장 가능한 조회가 없으면 적중률은 `n/a (no storable lookups)`로 표시합니다.
- **압축 기록 초기화:** 압축 기록만 지우며 캐시, progressive 전달, 관련 기억 제시 기록은 남습니다(해당 테이블은 업스트림 [CLI 문서](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md#stats) 참고). 두 테이블의 행을 한 트랜잭션에서 `proxy_metrics`부터 삭제합니다: `BEGIN IMMEDIATE; DELETE FROM proxy_metrics; DELETE FROM proxy_metrics_daily; COMMIT;`. 순서를 바꾸면 삭제되는 행이 일별 테이블에 다시 집계되며, 트랜잭션은 두 문장 사이에 다른 프로세스가 기록하지 못하게 합니다. `proxy_metrics_daily`의 행을 삭제하면 세 번째 트리거가 같은 날짜·서버·도구의 hook 처리 결과 행도 삭제하므로, 이 트리거가 있는 동안에는 같은 SQL 문으로 `proxy_metrics_hook_status_daily`도 초기화됩니다. 데이터를 기록하는 트리거가 남아 있는 동안에는 두 일별 테이블 모두 `DROP`하지 마세요. 이후 정리 작업이 모두 `no such table`로 실패하면서 그 정리를 일으킨 쓰기까지 롤백되고, 시작 시 정합성 확인도 실패합니다.
- **소스별 줄:** 프록시한 MCP 도구와 `mms hook`의 행이 모두 있으면, 압축 통계의 전체 합계 아래에 `mcp` 줄과 `hook` 줄을 각각의 절감률과 함께 표시합니다. 모든 행이 구조화 전달인 경우처럼 텍스트 문자 수가 없는 소스는 절감률 대신 `no text ratio`를 표시합니다. `--json`에서는 `compression_by_source`에 담기며, `--source`를 지정하면 `null`입니다. 0.7.10부터 `mms hook`은 행의 `server`에 클라이언트를 `builtin:<host>`(`builtin:claude`, `builtin:codex` 등) 형식으로 기록합니다. 업그레이드 전에 기록된 행은 `builtin`으로 남으므로 한 도구가 두 이름으로 모두 표시될 수 있으며, `server = 'builtin'` 조건의 쿼리는 새 hook 행과 일치하지 않습니다. 클라이언트별 구분이 필요하면 `hook` 줄을 나눠 표시합니다. 출력을 바꿀 수 없는 클라이언트(Codex, Cursor, Kimi)는 `measured only`로 표시하고, 클라이언트가 기록되지 않은 행은 `(host not recorded)`로 묶으며, 출력을 바꿀 수 있는 클라이언트마다 압축 단계의 결정별 행 수를 `status:` 줄로 표시합니다(예: `compressed`, `below_threshold`, `--host claude` 없이 등록된 경우의 `replacement_not_requested`). 0.8.5부터 각 개수 뒤에 해당 호출의 원래 문자 수를 `(N chars)`로 표시합니다. `--json`에는 `hook_by_host`와 `hook_status`가 추가됩니다. 도구별 표의 서버 열 너비는 14자입니다.
- **Progressive delivery:** 페이지로 나눈 응답에서 만든 문자 수와 에이전트에 실제로 전달한 문자 수를 비교합니다. 기록된 읽기를 모두 세므로 같은 내용을 다시 읽으면 비율이 100%를 넘을 수 있습니다. `--tool`로는 필터링되지만 `--source`로는 필터링되지 않고, `--all-time`이 없으면 마지막 줄에 보존된 가장 오래된 행의 시점을 표시합니다. `--json`에서는 `progressive`에 담깁니다.
- **설정 상태:** 일반 보고서의 `Config :` 줄과 두 `--json` 문서의 `config_status`는 `ok`, `missing`, `invalid`, 또는 거부된 `MEMTOMEM_STM_PROXY` 블록이 있을 때 `env_rejected`를 표시합니다([`config_env_rejected`](#--json-실패-문서) 참고).
- **설정 파일이 잘못된 경우:** `mms stats`는 기본값 대신 서버가 환경 변수로 만든 설정을 읽습니다. 따라서 환경 변수로 옮긴 DB를 읽고, `Enabled` / `Servers` 줄(`--json`의 `enabled` / `servers`)도 환경 변수 값을 표시합니다.
- **오류 집계:** 프록시 자체 호출 경로에서 기록한 `lock_timeout`과 `internal_error` 행도 오류로 집계합니다. 업그레이드 전에 기록된 행은 다시 쓰지 않습니다.
- **관련 기억 제시 통계:**
  - 실제로 표시한 이벤트만 제시 횟수로 집계합니다.
  - 보류(holdout)된 호출은 `withheld (holdout)` 줄에, 제시 기회 기록은 `opportunities` 줄에 따로 표시합니다. 두 줄 모두 집계할 내용이 있을 때만 나타납니다.
- **관련 기억이 추가한 문자 수:** `surfacing added` 줄은 관련 기억이 MCP 호출, 캐시 적중, 훅 호출에 추가한 문자 수를 표시합니다(0.8.4). 업그레이드 전에 기록된 호출에는 값이 없습니다. `--json`: `mcp_surfacing`, `hook_surfacing`, `cache`의 `surfacing`.
- **도구별 행:** 표와 `by_tool`은 두 소스의 행을 서버와 도구 기준으로 묶으므로, 훅 도구는 클라이언트 이름마다 한 행씩 표시됩니다. 0.8.5부터 절감량이 없는 MCP 행 아래에는 호출에 기록된 압축 전략을 `strategy:` 줄로 표시합니다(`--json`: `mcp_strategies`).
- **도구별 `tuner_calls`:** 보존된 행 기준 `--json`에서 도구별 `calls`는 해당하는 모든 행을 세고, `tuner_calls`는 자동 튜너가 사용하는 행만 셉니다. metadata bypass로 표시된 행은 튜너 프로필에서 제외되므로 `tuner_calls`에서도 빠집니다. `compression_strategy` 열이 없는 이전 DB에서는 모든 행을 셉니다. `--all-time`의 도구별 항목에는 `tuner_calls`가 없습니다.
- **알 수 없는 값:** STM이 기록하지 않는 평가나 제시 결정 값은 `other`로 집계합니다.
- **`--json` 오류 필드:** 각 블록의 `error` 필드(`compression`, `progressive`, `surfacing`, `cache`, `--week`에서는 `errors` 객체)의 저장소 오류는 `DatabaseError (SQLITE_CORRUPT)`처럼 유형만 표시합니다.

### `mms tune`

기존 지표·피드백 저장소를 바탕으로 도구별 압축 권장 설정을 미리 보거나 적용합니다.

```bash
mms tune [--config PATH] [--since-hours 24] [--tool TOOL] [--json]
mms tune --apply [--yes]
```

기본값은 미리 보기입니다. `--apply`는 백업 이름에 시각을 기록하고 설정 파일을 잠근 뒤 선택한 `tool_overrides`를 저장합니다. 실행 중인 프록시에도 재시작 없이 반영됩니다. `mms stats`와 달리 `tune`은 기존 저장소의 스키마를 갱신할 수 있습니다. 여러 번 실행해도 결과는 같습니다.

`--since-hours`는 0보다 커야 합니다. 보존된 행을 모두 읽으려면 `inf`를 지정하며, 이때 `--json`의 `since_hours`는 `null`입니다. 0.8.6부터 0, 음수, `nan`은 사용법 오류(종료 코드 2)입니다.

`--tool ""`처럼 빈 필터는 어떤 도구와도 일치하지 않습니다. 모든 도구를 분석하려면 `--tool`을 생략하세요. 따라서 `mms tune --apply --yes --tool ""`는 도구별 설정을 변경하지 않습니다.

현재 적용된 전략이 `none`인 도구에는 `max_result_chars` 변경을 권장하지 않습니다. 이 전략은 예산을 사용하지 않습니다.

`progressive`를 직접 지정한 도구에서는 실험 기능인 [구조화 전달](/ko/stm/compression/#structured-chunk-delivery)(`delivery_format: "structured"`)을 사용할 때만 `missing_example` 피드백을 바탕으로 예산 증액을 권장합니다. 이때 예산은 직렬화된 각 프레임의 크기 상한입니다. 권장값이 현재 예산보다 클 때만 표시하며 현재 값은 `current`로 보여 줍니다.

피드백이 3건 이상이고 그중 `missing_example` 비중이 가장 높은 도구에는 예산 축소를 권장하지 않습니다. `token_estimation_mode: "unicode"`에서 서버의 토큰 예산을 물려받는 도구는 예산 변경을 권장하지 않습니다. 압축률 기반 권장은 새 측정 기준으로 기록된 행만 사용하므로, 이전 행만 있는 도구는 새 호출이 쌓일 때까지 권장값이 표시되지 않습니다.

### `mms selection replay`

민감 정보를 정리한 도구 선택 기록을 재생해, 같은 입력에서 같은 결과가 나오는 위험 감점 규칙을 평가합니다. 권장 사항만 보여 줄 뿐 프록시 설정은 바꾸지 않습니다. 디코딩한 내용이 STM의 민감 정보 패턴과 일치하는 `--dataset`은 거부됩니다(`dataset matched sensitive-content patterns`, 종료 코드 1).

```bash
mms selection replay [--config PATH] [--log FILE] [--dataset FILE]
                     [--active-only] [--no-telemetry]
                     [--output-dir DIR] [--json]
```

### `mms selection feedback`

선택 텔레메트리에 운영자의 정정을 기록합니다. 피드백을 기록하며 프록시 설정은 변경하지 않습니다.

```bash
mms selection feedback --selection-id SELECTION_ID --operator-override --yes
mms selection feedback --last --user-corrected --yes
```

필터·출력 옵션은 `--config`, `--log`, `--active-only`, `--server`, `--tool`, `--json`입니다. 명시적 해제 플래그는 `--no-operator-override`, `--no-user-corrected`입니다.

<a id="프로젝트-관리"></a>

## 프로젝트·호스트

`.mms/project.toml` 표시 파일로 프로젝트별 활성 MCP 목록을 관리합니다. 디렉터리마다 MCP 구성을 다르게 지정할 수 있습니다. 예를 들어 회사 코드에서는 GitHub MCP를 켜고 개인 프로젝트에서는 filesystem만 켤 수 있습니다. 프로젝트 목록은 `~/.mms/projects.toml`에 기록하므로 어느 위치에서 명령을 실행해도 같은 설정을 찾을 수 있습니다.

### `mms project init [PATH]`

대상 디렉터리에 `.mms/project.toml`을 만들고 프로젝트 목록에 등록합니다. 경로를 생략하면 현재 작업 디렉터리를 사용합니다.

```bash
mms project init                     # 현재 디렉터리에 .mms/project.toml 생성
mms project init ~/work/billing      # 다른 디렉터리에 생성
mms project init --name acme         # 디렉터리 이름 대신 지정한 이름 사용
mms project init --force             # 기존 마커 덮어쓰기
```

### `mms project show [NAME]`

현재 디렉터리에서 감지한 프로젝트나 이름으로 지정한 프로젝트의 활성 MCP 목록과 표시 파일 경로를 출력합니다.

```bash
mms project show
mms project show acme
mms project show --json
```

초기화된 프로젝트에 활성화된 MCP가 없으면 텍스트 출력에 프로젝트 안에서 `mms project enable <mcp>`를 실행하라는 안내가 추가됩니다. 알 수 없는 `NAME`을 주면 `mms project list`를 안내하며 실패합니다.

### `mms project list`

등록된 모든 프로젝트를 보여 줍니다. 현재 디렉터리에 해당하는 프로젝트는 `*`로 표시합니다.

```bash
mms project list
mms project list --json
mms project list --prune             # marker가 없거나 디렉터리가 아닌 루트의 항목 정리
```

인덱스에 등록한 프로젝트 중 하나라도 설정이 손상되면 `--prune`은 중단되고 프로젝트 인덱스는 바뀌지 않습니다.

### `mms project enable / disable <mcps...>`

프로젝트의 `mcp.enabled` 목록에 MCP 이름을 추가하거나 제거합니다. 대상 프로젝트는 현재 디렉터리에서 자동으로 찾으며 `--project <name>`으로 직접 지정할 수도 있습니다.

```bash
mms project enable filesystem github
mms project disable github
mms project enable filesystem --project acme
```

`enable`은 레지스트리에 등록된 MCP만 허용합니다. 레지스트리가 비어 있으면 오류 메시지를 표시하고 중단합니다. `disable`은 레지스트리에 해당 MCP가 없어도 동작합니다.

### `mms project route`

감지한 프로젝트에서 활성화한 레지스트리 MCP를 STM 설정에 추가할 계획을 보여 주거나 실제로 적용합니다.

```bash
mms project route
mms project route --project acme --config ~/.memtomem/stm_proxy.json --apply
mms project route --json
```

옵션은 `--project`, `--config`, `--apply`, `--json`입니다. 기존 항목은 유지한 채 새 항목만 추가합니다. 충돌은 보고한 뒤 건너뛰며 원본 클라이언트 설정은 정리하지 않습니다.

<a id="호스트-설정-일괄-가져오기"></a>

<a id="클라이언트-설정-일괄-가져오기"></a>

### `mms import`

Claude Code, Claude Desktop, Cursor 같은 MCP 클라이언트 설정에서 서버 정의를 찾아 `~/.mms/registry.toml`로 가져옵니다. 프로젝트 관리용 레지스트리를 채우는 명령이며, 서버를 프록시 설정으로 가져오는 [`mms add --from-clients`](#mcp-클라이언트에서-일괄-가져오기)와 대상 파일과 용도가 다릅니다. **미리보기가 기본값**이며 `--apply`를 지정해야 실제로 저장합니다.

```bash
mms import --plan                    # 기본: 가져올 항목만 표시(비밀값은 가림)
mms import --apply                   # 레지스트리에 실제로 저장
mms import --from claude-code --plan # 클라이언트 한정(claude-code / cursor / codex / claude-desktop / all)
mms import --plan --show-imported    # 계획에서 비밀값을 가리지 않음(주의)
mms import --apply --allow-project-configs  # 프로젝트 설정 파일의 항목도 등록
```

현재 디렉터리의 프로젝트 설정 파일(`<cwd>/.mcp.json`, `<cwd>/.cursor/mcp.json`, 신뢰된 Codex 프로젝트의 `<cwd>/.codex/config.toml`)에서 찾은 새 항목은 저장소 체크아웃에 포함되어 배포될 수 있으므로, `--allow-project-configs`를 지정하지 않으면 `--apply`가 등록을 거부합니다. 이런 항목이 하나라도 있으면 변경 사항을 저장하지 않고 작업을 중단합니다. `--plan`은 `--apply`에 이 옵션이 필요하다는 경고만 출력합니다. `mms import --help`는 끝에 예시와 함께 두 가지를 안내합니다. 이 명령은 `mms add`가 쓰는 프록시 설정이 아니라 `~/.mms/registry.toml`에 쓰며, 프로젝트 설정 파일의 항목을 `--apply`로 등록하려면 `--allow-project-configs`가 필요합니다.

먼저 가져온 항목이 우선합니다. 레지스트리에 같은 이름으로 다른 내용이 등록되어 있으면 충돌로 처리해 건너뛰고, 내용까지 같으면 바꾸지 않습니다.

`mms import`와 `mms host sync`는 STM 자신과 LTM 서버의 항목을 추가하지 않습니다. 0.8.6부터는 `mms.exe` 같은 Windows 실행 파일 이름도 제외합니다. 이미 레지스트리에 있는 항목은 그대로 둡니다.

`--plan`은 비밀값으로 분류된 `env` 값을 이유와 함께 `<REDACTED>`로 표시합니다. 분류 기준은 키 이름(`*TOKEN*`, `*KEY*`, `*SECRET*`, `*PASSWORD*`, `*PASS*`, `*AUTH*`, `*CREDENTIAL*`, `*API_KEY*`, 0.7.10부터 `*COOKIE*`, `*BEARER*`, `*DSN*`), 값의 형식(0.7.10부터 비밀번호가 포함된 URL, JWT, `Bearer ` 뒤에 붙은 것을 포함한 알려진 제공자 토큰, PEM 개인 키 헤더, `password=`·`api_key=` 표시), 그리고 base64나 16진수처럼 보이는 긴 문자열입니다. `mms host sync`와 `mms eject`도 같은 분류기를 사용합니다. `mms import`가 확인하지 못한 클라이언트 설정 원본은 stderr의 `Note:` 줄로 알려 주며, 결과가 비어 있으면 확인하지 못한 원본 수를 함께 표시합니다.

### `mms gateway`

선택형 Toolgraph 정책의 출처를 확인하고 설정합니다.

```bash
mms gateway status [--config PATH] [--json]
mms gateway mode strict|review|explore [--config PATH] [--bundle PATH] [--apply|--dry-run]
mms gateway explain server::tool [--config PATH] [--json]
```

`mode`는 기본적으로 변경 계획만 보여 줍니다. `--apply`를 지정하면 번들 정책을 켜고 Toolgraph 조회 프로필과 STM 노출 정책을 한 번에 맞춥니다. `explain`은 번들에 기록된 특정 판단의 이유를 보여 줍니다.

`status`와 `explain`은 서버를 시작할 때와 마찬가지로 파일 설정보다 `MEMTOMEM_STM_*` 환경 변수를 우선 적용하지만, 스키마 검증에 실패한 파일은 `config_invalid`로 보고합니다(서버는 이때도 환경 변수와 기본값으로 시작할 수 있습니다). `--json` 문서에는 환경 변수가 지정한 게이트웨이 필드(`env_overrides`)를 표시합니다. macOS와 Linux에서는 다른 사용자가 번들 파일을 바꿀 수 있는 경우에도 `status`가 경고합니다(`--json`에서는 `provenance_warnings`, 0.8.1).

`mode`는 표시하거나 기록할 필드를 환경 변수가 덮어쓰면 stderr에 경고하고, `--apply` 뒤에는 서버가 번들을 쓰지 못하게 되는 번들 경로와 프로필 문제를 경고합니다. 이때 `strict`에서는 프록시가 켜진 서버가 시작을 거부합니다. 결과별 조건은 업스트림 [게이트웨이 CLI 레퍼런스](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/reference/cli-gateway.md)를 참고하세요.

### `mms host`

프로젝트 레지스트리의 원본이 되는 MCP 클라이언트 설정을 검사하고 조정합니다.

```bash
mms host scan [--from claude-code|cursor|codex|claude-desktop|all] [--json]
mms host status [--json]
mms host sync [--plan|--apply] [--json] [--yes] [--force] [--allow-project-configs]
```

`scan`은 클라이언트 설정을 변경하지 않고 등록 항목을 확인합니다. `--from`으로 클라이언트 하나를 지정했는데 찾은 항목이 없으면, 텍스트 출력에서 `--from` 없이 다시 실행해 모든 클라이언트를 확인하라고 안내합니다. `status`는 레지스트리와 실제 설정을 비교합니다. `sync`는 기본적으로 변경 계획만 보여 주며, 새 항목을 추가하거나 모든 클라이언트에서 사라진 항목을 제거하고 별도 기준 파일을 보완할 수 있습니다.

STM이 확인하지 못한 출처는 비어 있는 것으로 보지 않습니다. 어느 Claude Code 설정이나 프로젝트 항목을 쓰는지 판단할 수 없거나, 해당 파일 또는 `<cwd>/.mcp.json`이 존재하지만 유효한 JSON 객체로 읽을 수 없는 경우, 해당 출처에서 가져온 레지스트리 항목은 다른 클라이언트에서 같은 이름의 항목이 발견되더라도 삭제하지 않고 `not_inspected`로 표시해 유지합니다. `status --json`은 이런 행에 `reason`을 붙이고 `summary.not_inspected`로 개수를 세며, `scan --json`은 건너뛴 출처를 `not_inspected`에 나열하고, `sync --json`은 `plan.not_inspected`와 `summary.not_inspected`에 담습니다. 달라진 클라이언트 항목 구조를 반영하려면 `--apply --force`가 필요하며(`--force`만 지정하면 미리 보기만 함), JSON 파일을 실제로 바꾸려면 `--yes`가 필요합니다.

0.7.9부터 변경 감지 해시는 `~/.mms/import_state.toml.key`로 만든 `hmac-sha256:<16-hex>`입니다. 처음으로 쓰기를 수행하는 `--apply`가 키를 만들기 전까지 `current_hash`는 `null`이며, 그 쓰기에서 `~/.mms/import_state.toml`이 `schema_version = 2`로 바뀌어 0.7.8에서는 읽을 수 없습니다(되돌리려면 파일을 삭제하고 이전 빌드로 `mms host sync --apply`를 실행). 키를 잃어버리거나 바꾸면 그 키로 기록한 행은 `--apply`로 다시 기록할 때까지 `no_baseline`으로 표시되고, 키를 읽을 수 없거나 형식이 잘못되었으면 `host status`, `host sync`, 쓰기를 수행하는 `--apply`가 종료 코드 1을 반환합니다. 키가 없으면 하드 링크로 생성하므로, 하드 링크를 지원하지 않는 파일 시스템에서 키를 새로 만들어야 하는 `mms host sync --apply`나 `mms import --apply`는 쓰기 전에 종료 코드 1을 반환합니다.

`--allow-project-configs`는 프로젝트 내부 설정 탐색을 명시적으로 허용합니다. `--plan` 미리 보기는 추가할 항목의 비밀값으로 분류된 `env` 값을 `<REDACTED>`로 표시합니다([`mms import`](#mms-import) 참고). `host sync`에는 `--show-imported`가 없으므로 `--apply` 전에 `mms import --plan --show-imported`로 값을 확인합니다.

## 운영 통계

실행 중인 프록시의 관련 기억 제시, 도구 선택, 압축 동작을 점검할 수 있도록 STM은 `stm_admin` 도구 하나에 담긴 관찰·관리 액션 8개(`proxy_stats`, `proxy_cache_clear`, `proxy_health`, `surfacing_stats`, `selection_stats`, `compression_stats`, `progressive_stats`, `tuning_recommendations`)를 제공합니다. `stm_admin`은 기본적으로 숨겨져 있으며 `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS=true`로 표시합니다. 자세한 입력과 출력은 [MCP 도구](/ko/stm/mcp-tools/)를 참고하세요.

## 프록시 서버 실행

프록시 서버는 표준 입출력이 파이프로 연결된 환경에서 `memtomem-stm`, `memtomem-stm-proxy`, 인자 없는 `mms` 명령으로 시작할 수 있습니다. 보통은 사용자가 직접 실행하지 않고 등록된 MCP 클라이언트가 시작합니다. 대화형 터미널에서 인자 없이 `mms`를 실행하면 서버 대신 CLI 도움말을 표시합니다.

## `--json` 실패 문서

`add`, `remove`, `prune`, `eject`, `list`, `status`, `health`, `tune`, `gateway`, `project route` 등 여러 `--json` 명령은 실행 중 오류가 나면 그 내용을 stdout에 JSON 문서 하나로 출력하고, 텍스트 오류 메시지는 기존대로 stderr에 출력합니다. 이 형식을 사용하는 명령과 실패 경로는 업스트림 CLI 문서에 정확히 정리되어 있습니다.

```json
{"action": "add", "ok": false, "error": "<code>", "message": "...", "path": "..."}
```

`error`에 안정적인 식별자가 들어가며, 명령에 따라 `path`, `stores` 같은 필드가 추가됩니다. 운영 중 실패는 종료 코드 1이고, 동의가 필요한 작업을 거부한 경우(`confirmation_required`, `project_config_ack_required`)는 종료 코드 2입니다.

| 계열 | 코드 | 발생 상황 |
|---|---|---|
| 설정 파일 읽기 | `config_unreadable`, `config_invalid` | 파일을 읽을 수 없을 때 / UTF-8·JSON·JSON 객체가 아니거나 검증에 실패할 때 |
| 설정 쓰기 | `config_lock_timeout`, `config_lock_unavailable`, `config_write_failed` | 쓰기 잠금 대기 시간 초과 / 잠금 파일을 만들거나 열 수 없을 때 / 적용 전 백업이나 원자적 교체가 실패하거나, 설정에 [STM이 기록할 수 없는 숫자](#numbers-stm-cannot-write)가 있을 때(실패한 쓰기는 파일을 바꾸지 않지만, 여러 번 저장하는 명령은 앞선 저장이 이미 반영되었을 수 있음) |
| 거부된 환경 변수 | `config_env_rejected` | 올바른 JSON이 아니거나, 객체나 `null`이 아니거나, 너무 깊게 중첩된 `MEMTOMEM_STM_PROXY` 블록은 거부되며 서버도 이 환경에서는 시작하지 않습니다. 프록시 설정을 쓰는 명령도 `--config` 지정 여부와 관계없이 거부하고, `mms tune`은 미리 보기도 거부합니다. 예외는 업스트림 CLI 문서를 참고하세요 |
| Claude Code 설정 파일 | `config_path_is_claude_config` | 프록시 설정을 쓰는 명령은 `--config`가 `~/.claude.json` 같은 Claude Code 자체 설정 파일이면 거부합니다(0.8.1). 다른 경로를 사용하세요 |
| `~/.mms` 상태(`mms host`, `mms project`, `mms import`) | `mms_lock_timeout`, `mms_lock_unavailable`, `mms_state_write_failed`, `mms_schema_mismatch`, `mms_state_invalid` | 상태 파일 잠금 시간 초과·사용 불가 / 쓰기 실패 / 스키마 버전 불일치 / 손상된 상태 파일 |
| 지표 저장소(`mms tune`) | `store_invalid` | SQLite가 지표나 피드백 DB 파일을 열거나 읽을 수 없을 때(`stores`에 해당 파일) |

`add`, `gateway explain`, `project route`, `selection feedback` 등 명령별 코드는 업스트림 [CLI 문서](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/cli.md)에서 확인하세요.

다음 경우는 이 형식을 따르지 않습니다.

- 잘못된 호출(알 수 없는 플래그, 누락된 인자 등)은 Click의 사용법 오류를 stderr에 출력하고 종료 코드 2로 끝나며 stdout은 비어 있습니다. 설정 쓰기 잠금과 거부된 환경 변수 검사는 명령 자체의 검사보다 먼저 실행되므로, 잠금 경합 중이거나 `MEMTOMEM_STM_PROXY` 블록이 거부된 경우 설정을 바꾸는 명령은 그 종료 코드 1 오류를 먼저 보고합니다. 예를 들어 원래 사용법 오류인 `mms tune --json --apply`는 이때 stdout 없이 stderr 오류와 함께 종료 코드 1로 끝나고, `mms add --from-clients --json`은 `config_env_rejected` 문서를 출력합니다.
- `mms doctor --json`과 `mms config validate --json`은 실패할 때도 각자의 결과 문서(`status`와 `checks`, `status`와 `errors`)를 출력합니다.
- `mms list`, `mms status`, `mms health`는 설정 파일이 없으면 `{"error": "config_not_found", "path": ...}`만 출력하고 종료 코드 0으로 끝납니다.
- `mms tune --json`은 미리보기 전용이므로 설정 잠금 실패를 일반 텍스트로 출력합니다.
- `mms init`과 `mms register`는 `config_path`, `servers`, `client`를 담은 결과 문서를 출력하며, 설정 작업 자체가 실패하면 `error`에 `setup_failed`나 쓰기 실패 코드를 넣습니다. `mms init`은 설정 작업 전에 설정 쓰기 잠금을 잡으므로, 이 단계의 잠금 실패(`config_lock_timeout`, `config_lock_unavailable`)는 표준 형식으로 출력합니다.
- `mms stats --json`의 저장소 오류는 [`mms stats`](#mms-stats)에서 설명한 각 블록의 `error` 필드(`compression`, `progressive`, `surfacing`, 그리고 `--source hook`에서는 `null`인 `cache`)에 들어갑니다. `--week`에서는 테이블별로 `errors` 객체에 들어갑니다.

<a id="output-encoding"></a>

## 출력 인코딩

0.8.6부터 stdout이 UTF-8이 아니면 출력이 달라집니다. Windows에서 출력을 cp1252나 cp949로 리디렉션할 때가 대표적입니다.

- **`--json` 문서**는 ASCII 문자만 사용합니다. ASCII가 아닌 문자는 `\uXXXX`로 이스케이프하며, JSON으로 읽으면 값은 같습니다.
- **텍스트 출력**은 해당 인코딩에 없는 문자만 이스케이프합니다. 단, stdout의 인코딩이 ASCII로 표시되면 UTF-8로 출력합니다.
- **복사해서 쓰는 명령**은 이스케이프하지 않습니다. 경로나 이름을 이스케이프하면 다른 파일이나 서버를 가리키기 때문입니다. 인코딩으로 표현할 수 없으면 명령 대신 `# copy/paste hint unavailable: …`을 출력합니다. stderr에 출력하는 명령에도 같은 규칙을 적용합니다.

`PYTHONUTF8=1`을 설정하면 UTF-8 출력을 유지합니다. 단, `PYTHONIOENCODING`에 다른 인코딩을 지정했다면 그 설정을 따릅니다.

<a id="예제-워크플로우"></a>

## 예제 워크플로

```bash
# 1. 첫 설치 — 서버 한 개 구성과 MCP 클라이언트 등록을 한 번에
mms init --demo --client auto

# 2. 서버 추가(직접 등록하거나 클라이언트 설정에서 한꺼번에 가져오기)
mms add filesystem --command filesystem-server --prefix fs --validate
mms add --from-clients

# 3. 연결 상태 확인
mms status
mms health

# 4. (선택) 특정 서버의 관련 기억 자동 제시만 끄기
mms surfacing filesystem off

# 5. (선택) 프록시 사용을 중단하고 원본 클라이언트 설정에 복원
mms eject filesystem

# 6. (선택) 클라이언트 재설치 후 Claude Code에 재등록
mms register --client claude
```

이제 MCP 클라이언트는 개별 서버 대신 `memtomem-stm`에 연결됩니다. 등록한 업스트림 서버의 도구를 프록시를 통해 호출하면 서피싱, 응답 압축, 단계적 공개(`progressive` 전달)가 적용됩니다. 기본 설정에서는 Minimal 프리셋 저장소의 일반 키워드 검색 결과가 응답에 자동으로 추가되지 않습니다. [점수 필터링](/ko/stm/surfacing/#관련성-게이팅)을 참고하세요.

> 설치 절차는 [설치 가이드](/ko/guides/installation/), 서피싱 동작 원리는 [관련 기억 자동 표시](/ko/stm/surfacing/)를 참고하세요.

## 명령별 전체 옵션 인덱스

기준 릴리스에서 지원하는 긴 형식의 공개 옵션을 정리했습니다. 짧은 별칭과 공통 `--help`는 생략합니다. 인자·기본값·제약은 해당 명령의 `--help`로 확인하세요.

| 명령 | 옵션 |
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
