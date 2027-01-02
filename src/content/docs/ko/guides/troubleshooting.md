---
title: 문제 해결
description: Python 설치와 초기화부터 검색, MCP 클라이언트 연결, 웹 UI와 STM 사용까지 단계별로 문제를 진단합니다.
---

실패한 단계부터 확인하세요. 각 해결 절차는 다시 실행할 명령이나 돌아갈 가이드 단계로 끝납니다.

## 1. 실행 환경·설치

### Python이 없거나 버전이 낮음

```bash
python --version
uv python find 3.12
```

memtomem은 Python 3.12 이상이 필요합니다. pipx나 pip으로 설치할 때는 `python --version`으로 확인합니다(Windows에서는 `py --version`). 이 사이트에서 `--python 3.12`를 지정하는 `uv tool install`·`uvx` 명령은 Python 3.12로 실행됩니다. uv는 찾은 3.12를 사용하고, 없으면 기본 설정에서 내려받습니다. uv가 Python을 직접 내려받을 수 없는 설정(`python-downloads = "never"` 또는 `"manual"`)이거나 오프라인이면, 더 새로운 Python만 있는 컴퓨터에서 `No interpreter found for Python 3.12`로 멈춥니다. 이때는 Python 3.12를 먼저 설치하거나(`uv python install 3.12`는 `"manual"`에서는 동작하지만 `"never"`에서는 동작하지 않습니다), 명령의 `3.12`를 설치된 Python 버전으로 바꿉니다(예: `--python 3.13`). 그다음 [빠른 시작 → 설치·초기화](/ko/guides/quickstart/#2-초기-설정)로 돌아갑니다.

### `uv: command not found`

[uv 공식 설치 안내](https://docs.astral.sh/uv/getting-started/installation/)에 따라 설치한 뒤, 터미널을 다시 열고 다음 명령으로 확인합니다.

```bash
uv --version
```

### `mm: command not found` / `mms: command not found`

실행 파일 폴더가 `PATH`에 없을 수 있습니다. 사용한 설치 도구에 맞는 명령을 실행하고 터미널을 다시 여세요.

```bash
uv tool update-shell
```

pipx를 사용했다면 `pipx ensurepath`를 실행합니다. 이어서 `mm --version` 또는 `mms --version`을 다시 확인하세요.

### `mm --version`이 오래된 버전을 출력

```bash
uv tool install 'memtomem[all]' --refresh
mm --version
```

## 2. 초기화

### 설정 마법사 선택이 어렵거나 모델 다운로드가 실패

모델을 내려받지 않는 고정 경로로 전환합니다.

```bash
mm init --preset minimal --non-interactive --mcp skip
mm status
```

Minimal은 BM25 키워드 검색만 사용하므로 임베딩 모델을 내려받지 않습니다. 키워드 검색이 정상적으로 작동하면 English (Recommended) 또는 Korean-optimized 의미 검색을 추가하세요.

한 줄 설치나 `mm setup`에서 의미 검색이 꺼져 있다고(`Semantic search is off`) 표시되었다면 함께 출력된 명령을 실행하세요. 한 줄 설치나 `mm setup`을 다시 실행해도 키워드 검색 전용 저장소는 그대로 유지됩니다.

### 설정이나 데이터베이스가 만들어지지 않음

`mm status`가 표시하는 설정·데이터베이스 경로를 확인합니다. 현재 사용자에게 상위 폴더의 쓰기 권한이 있고 `~/.memtomem/` 소유자가 다른 계정이 아닌지 확인하세요. 첫 복구 단계에서는 폴더나 데이터베이스를 삭제하지 말고 초기화를 다시 실행하세요.

## 3. LTM 쓰기·검색

<a id="mm-status가-무엇을-보여줘야-하나"></a>
### `mm status`에서 확인할 내용

정상 출력에는 저장소·데이터베이스 경로, 임베딩 제공자, 인덱스 수가 표시됩니다. 처음 추가하거나 인덱싱하기 전에는 청크 수가 0이어도 정상입니다.

```bash
mm status
mm status --json
```

### `mm add`가 쓰지 못함

1. `mm status`에서 데이터베이스와 기억 경로를 확인합니다.
2. 현재 사용자가 해당 폴더의 소유자이며 쓰기 권한이 있는지 확인합니다.
3. 민감 정보가 없는 짧은 문장으로 다시 시도합니다.
4. 프로젝트 로컬 계층을 사용한다면 의도한 Git 프로젝트 루트에서 실행합니다.

[빠른 시작 → 기억 저장·검색 확인](/ko/guides/quickstart/#3-기억-저장검색-확인)으로 돌아갑니다.

### `mm search` 결과가 비어 있음

- 추가하거나 인덱싱한 뒤 `mm status`에 청크가 하나 이상 있는지 확인합니다.
- Minimal 프리셋에서는 원본에 실제로 포함된 단어로 검색합니다.
- 네임스페이스를 사용했다면 같은 네임스페이스를 지정하거나 에이전트 전용 검색 흐름을 사용합니다.
- 외부 파일은 `mm index` 또는 가져오기를 실행한 뒤 자료 수가 증가했는지 확인합니다.

```bash
mm search "원본에_실제로_있는_단어"
```

출처와 재실행 점검은 [기존 자료 인덱싱·가져오기](/ko/ltm/index-and-import/)를 참고하세요. MCP의 청크 ID 기반 수정·삭제(`mem_edit`, `mem_delete` 또는 `mem_do`의 `edit`·`delete`)나 Web UI 청크 라우트에서 `source_unmanaged`가 반환되면, 해당 청크는 `indexing.memory_dirs`(`MEMTOMEM_INDEXING__MEMORY_DIRS`), 등록된 프로젝트 계층, `~/.memtomem/uploads` 밖에서 경로를 직접 지정해 인덱싱한 외부 파일 소속이므로 원본 파일을 직접 수정·삭제한 뒤 다시 인덱싱하세요.

## 4. 플러그인·MCP 연결

### 클라이언트가 플러그인 명령을 지원하지 않음

`/plugin`과 `codex plugin` 명령은 각각 Claude Code와 Codex CLI 전용입니다. 다른 클라이언트가 해당 명령을 지원하지 않으면 [AI 클라이언트 연결](/ko/guides/connect-ai-client/)의 클라이언트별 안내나 MCP 전용 설정을 사용하세요.

### 에이전트에 memtomem 도구가 보이지 않음

- MCP 서버만 수동으로 등록한 항목은 `memtomem-server`를 사용해야 합니다. `memtomem`과 `mm`은 CLI입니다. 공식 플러그인은 자체적으로 고정한 실행 명령을 사용할 수 있습니다.
- 설정 변경 뒤 클라이언트를 재시작하거나 새 세션을 엽니다.
- Claude Code 세션에서는 `/mcp`, Codex에서는 `codex mcp list`를 확인합니다. OpenCode에서는 정확한 `mcp.memtomem` 키를 확인합니다.
- 클라이언트에 `mem_status`를 직접 호출하도록 요청합니다.

### 플러그인 업데이트 후 Claude 자동화가 동작하지 않음

[선택형 자동화 플러그인](/ko/guides/connect-ai-client/#선택형-자동화-플러그인)은 `mm --version` 출력이 플러그인 검증 기준 Core 릴리스와 정확히 일치할 때만 훅을 실행하며, 플러그인을 업데이트해도 CLI는 자동으로 업그레이드되지 않습니다. CLI를 업그레이드하고 버전을 확인한 뒤 새 Claude Code 세션을 시작합니다.

```bash
mm upgrade --version 0.8.1
mm --version
```

건너뛴 훅은 `~/.claude/memtomem-automation/hook.log`에 기록되며, Claude Code가 `$CLAUDE_PLUGIN_DATA`를 설정하면 `$CLAUDE_PLUGIN_DATA/hook.log`에 기록됩니다. 훅을 실행하려면 Claude Code의 훅 실행 환경 `PATH`에 `uv`도 포함되어 있어야 합니다.

### GUI 클라이언트가 `memtomem-server`를 찾지 못함

GUI 앱은 터미널과 다른 `PATH`로 시작될 수 있습니다. 다음 명령으로 설치된 실행 파일의 경로를 확인합니다.

```bash
command -v memtomem-server
```

설정의 `command`에 이 절대 경로를 지정하고 앱을 완전히 재시작합니다. Windows에서는 `where memtomem-server`를 사용하세요.

<a id="플러그인-명령이나-도구가-두-번-보임"></a>

### MCP 서버나 도구가 두 번 보임

중복되는 것은 MCP 서버 네임스페이스와 도구이며, 플러그인의 슬래시 명령이나 스킬까지 반드시 중복되는 것은 아닙니다. 클라이언트에 맞게 정리하세요.

- **Claude Code:** `/mcp`를 실행합니다. 플러그인의 실행 조합은 `uvx --python 3.12 --from memtomem[onnx]==0.8.1 memtomem-server`입니다. 수동 항목의 조합이 정확히 같으면 서버 하나만 실행하고, 명령이 다르면 `mcp__memtomem__mem_*`와 `mcp__plugin_memtomem_memtomem__mem_*` 서버 두 개가 실행됩니다. 플러그인을 유지하려면 `claude mcp remove memtomem`, 수동 서버만 유지하려면 `/plugin uninstall memtomem@memtomem`을 실행합니다. 수동 항목에 플러그인과 같은 실행 조합을 지정하면 플러그인 명령도 유지할 수 있습니다.
- **Codex:** `codex mcp list`를 실행합니다. `[mcp_servers.memtomem]`은 플러그인보다 우선하며 서버 하나만 실행합니다. `[mcp_servers.memtomem-local]`처럼 다른 이름을 사용하면 서버 두 개가 실행되므로, 이름을 `memtomem`으로 변경하거나 플러그인 서버를 사용하려면 수동 항목을 제거합니다.
- **OpenCode:** 수동 항목을 정확한 `mcp.memtomem` 키로 유지하거나, 플러그인 서버를 사용하려면 제거합니다. `mcp."memtomem-local"`처럼 다른 키를 사용하면 서버 두 개가 실행됩니다.
- **Antigravity CLI:** 플러그인 서버의 이름이 `memtomem_memtomem`이므로 직접 등록한 `memtomem` 항목은 항상 함께 실행됩니다. `agy mcp remove memtomem`으로 수동 항목을 제거하거나, 수동 항목을 유지하고 `mm doctor --mcp-client agy --reconcile keep-manual --apply`로 플러그인 서버를 비활성화합니다.

수동 항목을 유지하면 플러그인의 명령과 스킬도 해당 서버를 사용하며, 수동 항목에 지정한 환경 변수가 그대로 우선 적용됩니다. 플러그인의 [`harvest` 워크플로](/ko/ltm/project-workflows/#review-coverage)를 `topic` 이외의 모드로 실행하려면 [수동 등록 예시](/ko/guides/connect-ai-client/#연결-전-확인)처럼 이 항목에 `MEMTOMEM_EXTRA_TOOLS=mem_update_coverage`가 필요합니다. 없으면 검토 기록 도구가 필요한 시점에 `harvest`가 아무것도 쓰지 않고 멈춥니다.

Claude Code, Codex, Antigravity CLI에서는 `mm doctor --mcp-client claude`(또는 `codex`, `agy`)가 수동 등록과 플러그인이 함께 설정되어 서버 두 개가 실행되는지 보고합니다. `--reconcile keep-manual` 또는 `keep-plugin`은 복구안을 미리 보여 주고, `--apply`를 지정하면 수정한 파일의 백업을 남긴 채 반영합니다. 자세한 내용은 [`mm doctor`](/ko/ltm/cli/#추가-진단검토-명령)를 참고하세요.

등록을 변경한 뒤 새 세션을 시작하세요. 가능한 구성은 [AI 클라이언트 연결](/ko/guides/connect-ai-client/)에서 모두 확인할 수 있습니다.

### 클라이언트마다 기억이 다름

두 클라이언트에서 `mem_status`를 호출해 데이터베이스 경로를 비교합니다. 프로젝트 로컬 기억을 함께 조회하려면 두 클라이언트가 동일한 프로젝트 루트와 범위를 사용해야 합니다. 패키지 버전이 같아도 서로 다른 데이터베이스는 내용을 공유하지 않습니다.

## 5. Web UI

### 브라우저가 열리지 않거나 페이지에 연결되지 않음

```bash
mm web --open
mm web status
```

기본 서버는 루프백에 연결됩니다. 백그라운드 Web UI 로그는 `~/.memtomem/logs/web.log`에 있습니다. [운영 및 API](/ko/ltm/operations/)의 보호 절차 없이 공개 주소에 연결하지 마세요.

## 6. STM 프록시

### 프록시가 아무 동작도 하지 않음

```bash
mms status
mms health
mms doctor
```

`mms add` 또는 `mms init`으로 프록시를 활성화하고 업스트림 서버를 추가해야 합니다. `mms doctor`는 FAIL이 없으면 종료 코드 0을 반환하며, WARN은 허용됩니다. `memtomem-stm`을 0.7.8 이상으로 업그레이드한 뒤에는 `<python> -m memtomem_stm` 실행 명령에 `-P`가 포함되도록 기존 등록을 갱신하고(`mms register --client json --replace-registration`, `mms register --client claude --replace-registration`, `mms register --client codex --replace-registration`, 별도 설정 경로는 `--config <path>`, 직접 작성한 항목과 `upstream_servers.demo.args`는 `"-m"` 앞에 `"-P"` 추가), 이전 데몬을 중지하세요(macOS·Linux는 `mms daemon stop --all`, Windows는 작업 관리자). 또한 `otlp.endpoint`가 민감 자격 증명 패턴과 일치하면 `otlp.enabled=false`여도 시작과 `mms daemon`이 즉시 실패합니다.

### 프록시 도구가 사라짐(64자 제한)

최종 이름은 `mcp__<server>__<prefix>__<tool>`처럼 구성될 수 있습니다. 64자를 넘으면 도구가 제외될 수 있습니다. STM 서버 이름과 업스트림 서버의 `--prefix`를 줄인 뒤 `mms health --names`를 실행해 같은 이름이 더 이상 표시되지 않는지 확인하세요. 이름이 MCP 도구 이름 문법(`[A-Za-z0-9._-]`, 1~128자)에 맞지 않는 업스트림 도구는 길이와 관계없이 프록시되지 않으며, `mms health`가 그 개수를 보고합니다. 이 경우 업스트림 서버에서 도구 이름을 변경해야 합니다. 또한 `exposure.profile=strict`에서는 메타데이터가 자격 증명 패턴(한글·가나·한자·악센트 있는 라틴 문자에 바로 붙은 토큰 포함, 이메일 주소는 제외)과 일치하는 도구도 `sensitive_metadata`로 제외되며 `stm_admin(action="proxy_health")`에서 확인할 수 있습니다.

### `mms stats --source mcp`가 비어 있음

클라이언트가 STM MCP 별칭 대신 내장 도구를 사용했을 가능성이 큽니다. 표시된 `<prefix>__<tool>` 이름을 직접 호출하고 통계를 다시 확인하세요.

### 관련 기억 자동 제시가 동작하지 않음

`mms health`에서 선택형 LTM 연결이 `connected`이고 LTM 서버에 `mem_search`가 노출되어 있어야 합니다. LTM만 연결되지 않은 상태라면 프록시·압축·캐시는 계속 동작합니다.

Minimal 프리셋(키워드 검색 전용)으로 만든 저장소에서는 기본 `min_score`가 일반적인 검색 결과를 제외합니다. [점수 필터링](/ko/stm/surfacing/#관련성-게이팅)을 참고하세요.

LTM을 연결했는데도 응답에 관련 기억이 나타나지 않으면 0.7.7과 0.7.8에서 추가된 필터 네 가지를 확인하세요.

- **저장소 범위:** 기본 설정에서 네임스페이스를 고정하지 않은 Claude Code 내장 도구 호출(`mms hook`)은 `cwd`가 속한 저장소의 네임스페이스와 `default`만 검색합니다. 이 범위 제한은 Claude Code에 해당 저장소의 프로젝트 디렉터리가 있을 때만 적용되며, 없으면 전체 네임스페이스를 검색합니다.
- **제외 네임스페이스:** 기본 설정에서 `claude-plans`와 `codex`의 검색 결과는 훅 호출과 프록시 호출 모두에서 응답에 추가하지 않습니다. Pinned Context(고정 컨텍스트)는 제외 대상이 아닙니다.
- **짧은 검색어:** 내장 도구 호출에서 검색어 토큰 수가 `min_query_tokens` 미만이면(0.7.8 이상에서 단독 `Read`처럼 경로 토큰만으로 구성된 기본 훅 검색어는 `max(1, min_query_tokens - 1)` 미만이면) 검색하지 않고 건너뜁니다.
- **민감 검색어(`sensitive_query`):** 0.7.8 이상에서 검색어(또는 검색어를 만든 원본 인자·템플릿)가 자격 증명이나 이메일 패턴과 일치하면 LTM 조회 전에 **서피싱**(관련 기억 자동 제시)을 중단하며, Pinned Context를 포함해 아무것도 전달하지 않습니다.

앞의 두 조건을 끄는 방법은 [저장소·네임스페이스별 범위](/ko/stm/surfacing/#저장소네임스페이스별-범위)를 참고하세요.

### 원래 MCP 등록으로 복원

먼저 계획을 확인합니다.

```bash
mms eject SERVER_NAME --dry-run
mms eject SERVER_NAME
```

복원 전후 확인은 [MCP 서버에 STM 추가](/ko/stm/first-proxy/)를 참고하세요.

## 7. 로그·파일

- LTM·STM MCP 로그는 기본적으로 stderr로 출력되며 실행한 클라이언트가 저장하거나 폐기합니다.
- LTM 로그 수준은 `MEMTOMEM_LOG_LEVEL`로 조정합니다. 0.8.0부터 `mm web`에도 적용됩니다.
- STM 파일 로그는 `MEMTOMEM_STM_LOG_FILE`을 설정해야 생성됩니다.
- 백그라운드 Web UI 로그는 `~/.memtomem/logs/web.log`에 있습니다.

DB와 설정 파일의 기본 경로는 [설치의 파일 위치](/ko/guides/installation/#파일-위치)를 참고하세요.

현재 릴리스의 전체 설정은 [LTM 환경 변수](/ko/ltm/configuration/)와 [STM 환경 변수](/ko/stm/configuration/)를 참고하세요.
