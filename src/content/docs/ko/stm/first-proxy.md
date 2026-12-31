---
title: MCP 서버에 STM 추가
description: 내장 데모로 STM 프록시를 시험하고 실제 MCP 서버를 연결합니다. 도구 호출을 확인하고 이전 설정으로 되돌리는 방법도 다룹니다.
---

**예상 시간:** 10~15분

**목표:** STM을 통해 도구 하나를 호출하고, 호출 기록을 확인한 뒤 변경을 되돌리는 방법까지 익힙니다.

## STM이 필요한 상황인가요?

이미 쓰고 있는 MCP 서버에 응답 압축, 캐시, 관련 기억 자동 표시(**서피싱**) 기능을 추가하려면 STM을 사용하세요. 장기 기억을 저장하고 검색하는 작업만 필요하다면 STM 없이 LTM만으로 충분합니다.

어떤 기억이 응답에 추가되는지는 LTM 저장소의 검색 방식에 따라서도 달라집니다. 기본 설정에서는 Minimal [프리셋](/ko/guides/installation/#프리셋-선택) 저장소의 일반 키워드 검색 결과가 응답에 자동으로 추가되지 않으므로 English 또는 Korean-optimized 프리셋을 사용하세요. 자세한 내용은 [점수 필터링](/ko/stm/surfacing/#관련성-게이팅)을 참고하세요.

클라이언트 내장 `Read`, `Bash`, `apply_patch` 호출은 MCP 프록시를 거치지 않습니다. 이 가이드에서는 실제 STM MCP 별칭 도구를 호출해 프록시 경로를 검증합니다.

## 1. 설치하고 로컬 데모 실행

```bash
python --version
uv tool install memtomem-stm
mms --version
mms try
```

`mms try`는 내장된 도구 응답 하나를 직접 읽을 때와 STM을 거칠 때 에이전트에 전달되는 문자 수를 비교하고, 두 경로 모두 최종 결정과 근거를 담고 있는지 확인합니다. 로컬에서 실행되므로 네트워크, LTM, 클라이언트 등록이 필요하지 않으며 설정을 변경하지 않습니다. `mms --version`은 동작하지만 `try` 하위 명령이 없다면 `uv tool upgrade memtomem-stm`으로 업그레이드하세요. 출력 끝부분의 `mms add --import`는 3단계에서 `--validate`와 함께 실행하는 `mms add --from-clients`의 별칭입니다. 동작 방식과 출력 예시는 [CLI 레퍼런스](/ko/stm/cli/#mms-try)를 참고하세요.

이어서 내장 데모를 STM 프록시에 등록합니다.

```bash
mms init --demo --client auto
mms doctor
```

내장 데모는 결과가 일정한 읽기 전용 서버이므로 Node.js나 네트워크 연결이 필요하지 않습니다. `mms doctor`가 종료 코드 `0`을 반환하면 정상이며 `WARN` 항목은 허용됩니다. LTM 관련 경고는 서피싱에만 해당하며 프록시·압축·캐시와는 관련이 없습니다.

자동 감지로 STM이 등록되지 않았다면 사용 중인 클라이언트 하나를 직접 지정하세요.

```bash
mms register --client claude
mms register --client codex
mms register --client auto
```

그 밖의 JSON 방식 클라이언트에는 `memtomem-stm`이 설치된 환경의 Python 인터프리터를 지정합니다(`mms register --client json`이 생성한 항목을 복사해도 되며, `mms register`는 작업 디렉터리가 `sys.path` 맨 앞에 추가되지 않도록 `<python> -P -m memtomem_stm` 형태로 기록합니다):

```json
{
  "mcpServers": {
    "memtomem-stm": {
      "command": "/path/to/memtomem-stm/python",
      "args": ["-P", "-m", "memtomem_stm"]
    }
  }
}
```

등록 뒤 클라이언트를 다시 시작합니다.

> **0.7.8 이전에서 업그레이드할 때(`GHSA-2p94-5932-5f3p`):** 업그레이드해도 기존 호스트 등록은 유지되므로 Python이 `-P` 옵션으로 시작하도록 다시 등록해야 합니다(기본 경로가 아닌 설정으로 등록했다면 `--config <path>`도 함께 전달). `.mcp.json`을 쓰는 프로젝트에서는 `mms register --client json --replace-registration`, Claude Code 사용자 범위는 `mms register --client claude --replace-registration`, Codex는 `mms register --client codex --replace-registration`을 실행하고, 직접 작성한 호스트 설정은 `args`의 `"-m"` 앞에 `"-P"`를 넣습니다. `~/.memtomem/stm_proxy.json`에 이전 데모 업스트림이 남아 있다면 `mms init --demo --resume`은 기존 항목을 바꾸지 않으므로 `upstream_servers.demo.args`를 `["-P", "-m", "memtomem_stm.demo_server"]`로 수정하세요. 그다음 MCP 호스트를 종료하고 macOS·Linux에서는 `mms daemon stop --all`로 이전 데몬을 중지합니다(Windows에서는 `--all`이 종료 신호를 보내지 못하므로 작업 관리자에서 이전 데몬 프로세스를 종료하며, OTLP `endpoint`가 0.7.8 검증에 걸리면 `mms daemon`이 설정을 읽으므로 먼저 수정해야 합니다).

## 2. 프록시 데모 도구 호출

AI 클라이언트에 다음처럼 요청합니다.

```text
memtomem-stm MCP의 demo__demo_search 도구를 topic="privacy"로 호출해줘.
클라이언트 내장 파일·셸 도구는 사용하지 마.
```

클라이언트에는 전체 이름이 `mcp__memtomem-stm__demo__demo_search`처럼 표시될 수 있습니다. `memtomem-stm` 아래에 있고 `demo__` prefix가 붙어 있으면 정상입니다.

호출 기록을 확인합니다.

```bash
mms doctor
mms stats --source mcp
```

다음 조건을 모두 충족하면 데모 확인이 완료됩니다.

- `mms doctor` 종료 코드가 0임
- 클라이언트에 `memtomem-stm`과 `demo__demo_search`가 표시됨
- 호출 결과에 정해진 privacy 데모 문장이 표시됨
- `mms stats --source mcp`에 해당 MCP 호출이 기록됨

클라이언트에서 압축을 확인하려면 더 긴 내장 스레드를 읽도록 요청하세요. STM 0.8.4 이상에서 새로 실행한 `mms init --demo`는 `mms try`와 같은 설정을 적용합니다. 클라이언트는 목차를 먼저 받고, 이어서 요청한 섹션을 받습니다.

```text
Use the demo__demo_issue_thread tool: what was the final decision?
```

## 3. 실제 MCP 서버 추가

가장 안전한 경로는 기존 클라이언트 등록을 찾고 가져올 서버를 직접 선택하는 방식입니다.

```bash
mms add --from-clients --validate
mms list
mms doctor
```

STM을 설정해도 기존 등록은 그대로 남습니다. 삭제하기 전에 STM을 통해 도구를 호출할 수 있는지 확인하세요.

새 stdio 서버를 직접 등록할 수도 있습니다. 클라이언트가 조합한 최종 이름이 MCP 64자 제한을 넘지 않도록 짧은 prefix를 사용합니다.

```bash
mms add filesystem \
  --command npx \
  --args "-y @modelcontextprotocol/server-filesystem /절대/프로젝트/경로" \
  --prefix fs \
  --validate
```

클라이언트를 다시 시작하고 `fs__...` 도구를 호출한 뒤 `mms stats --source mcp`를 다시 확인합니다. 최종 이름은 `mcp__<server>__<prefix>__<tool>`처럼 보일 수 있습니다.

## 4. 중복된 직접 경로 제거

원래 MCP 서버와 STM 별칭이 함께 보이면 정리 계획을 먼저 확인한 뒤 적용합니다.

```bash
mms prune --all --dry-run
mms prune --all
```

정리 후 클라이언트를 다시 시작하고 STM 접두사가 붙은 도구만 보이는지 확인합니다.

## 5. 원래 등록으로 복원

가져온 서버는 다음 순서로 원복합니다.

```bash
mms eject SERVER_NAME --dry-run
mms eject SERVER_NAME
```

`mms eject`는 기록해 둔 원래 호스트 항목을 복원하고 검증한 뒤 STM 항목을 제거합니다. 복원에 실패하면 STM 항목을 유지해 서버가 알림 없이 누락되지 않도록 합니다.

내장 데모는 설정 전에 원래 호스트 항목이 없었으므로 일반 서버 제거 명령으로 STM에서 삭제하세요.

```bash
mms remove demo
```

## 확인에 실패할 때

- **클라이언트에 STM이 보이지 않음:** `mms register --client ...`를 다시 실행한 뒤 클라이언트를 재시작합니다.
- **프록시 도구가 보이지 않음:** `mms health --names`를 실행해 연결 상태와 최종 이름이 64자를 초과해 제외된 도구가 있는지 확인합니다.
- **특정 도구가 누락됨:** STM 서버 이름과 업스트림 `--prefix`를 줄여 조합된 최종 이름을 64자 이내로 맞춥니다.
- **통계가 비어 있음:** 클라이언트 내장 도구가 아니라 STM MCP 별칭 도구를 실제로 호출했는지 확인합니다.
- **서피싱만 동작하지 않음:** `mms health`를 확인합니다. 선택형 LTM 연결이 끊겨 있어도 프록시 자체는 정상 동작할 수 있습니다. 연결은 정상인데 Minimal 프리셋 저장소에서 관련 기억이 표시되지 않으면 [점수 필터링](/ko/stm/surfacing/#관련성-게이팅)을 확인합니다.

## 다음 단계

- [STM 개요](/ko/stm/overview/)
- [관련 기억 자동 표시](/ko/stm/surfacing/)
- [압축 전략](/ko/stm/compression/)
- [STM CLI 레퍼런스](/ko/stm/cli/)
- [문제 해결](/ko/guides/troubleshooting/)
