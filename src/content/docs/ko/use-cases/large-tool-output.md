---
title: 긴 MCP 응답에서 필요한 섹션만 읽고 관련 결정도 함께 받기
description: 예시 운영 지침으로 STM을 실습합니다. 1만 8천 자 분량의 응답에서 목차를 먼저 받고 필요한 부분만 요청합니다. 관련된 과거 결정이 응답에 자동으로 추가되는지도 확인합니다.
---

**대상:** MCP 서버를 이미 쓰고 있는 에이전트 사용자. **형식:** 설정 명령, 짧은 샘플 MCP 서버, 도구 호출 두 번.

## 이런 상황에 사용합니다

문서 검색 MCP 도구가 운영 runbook 한 페이지를 통째로 돌려줍니다. 1만 8천 자 중 지금 필요한 것은 마지막의 롤백 절차 한 섹션인데, 나머지도 모두 컨텍스트를 차지합니다. 게다가 지난달 정한 "롤백 전에 원장 내보내기를 멈춘다"는 결정은 runbook에 없고 memtomem에만 있어서, 에이전트가 따로 검색하지 않으면 놓칩니다.

memtomem-stm(STM)은 MCP 서버와 에이전트 사이의 프록시입니다. `selective` 압축을 켠 서버의 긴 응답은 목차(TOC)로 바꿔 전달하고, 에이전트가 고른 섹션만 다시 보내 줍니다. 응답이 충분히 길면 그 도구 호출과 관련된 기억을 memtomem(LTM)에서 찾아 응답 끝에 붙입니다. 이 기능을 서피싱(surfacing)이라고 합니다.

이 사례는 **합성 데이터 데모**입니다. 실제 고객 후기나 토큰 절감률 측정 결과가 아닙니다.

## 직접 확인할 사용 흐름

1. Minimal 프리셋을 사용하지 않고 [빠른 시작](/ko/guides/quickstart/)을 완료합니다. 단계별로 설치한다면 초기화는 `mm init --preset english --non-interactive --mcp skip`으로 합니다. `mm status`의 `Embedding` 줄이 `none`이 아닌지 확인하세요. 프리셋별 차이는 [프리셋 선택](/ko/guides/installation/#프리셋-선택)에 있습니다. 검증 실행에서 키워드 검색만 쓰는 Minimal 프리셋은 관련성이 가장 높은 결과도 점수가 0.0164로 서피싱 기본 기준(`min_score` 0.017)보다 낮아, 아무것도 붙지 않았습니다. 이미 Minimal로 만든 저장소를 바꾸기 전에는 [설치](/ko/guides/installation/) 안내를 확인하세요.
2. [MCP 서버에 STM 추가](/ko/stm/first-proxy/) 안내에 따라 STM을 설치하고 AI 클라이언트에 등록합니다. 프록시 설정은 LTM 경고가 있어도 완료할 수 있습니다. 이 예제에서는 LTM에도 연결해야 합니다. `mms health`로 LTM 연결을 확인합니다. 이 명령은 CLI의 설정과 환경으로 점검하므로, 클라이언트가 STM을 시작할 때의 `PATH`·LTM 명령·저장소가 같은지도 확인합니다. 연결 방식은 [LTM 연결](/ko/stm/surfacing/#ltm-연결)에 있습니다.
3. 아래 샘플 서버를 `docs_fixture.py`로 저장합니다. 검증에 쓴 서버이며, 읽기 전용 도구 하나가 8개 섹션짜리 runbook을 Markdown 텍스트 블록 하나로 돌려줍니다. 마지막 섹션의 맨 끝에 표식이 있습니다.

   ```python
   """Read-only MCP server that returns one long Markdown runbook (needs mcp>=2)."""
   from mcp.server.mcpserver import MCPServer
   from mcp.types import ToolAnnotations

   mcp = MCPServer("docs-fixture")
   SECTIONS = ["Service overview", "Ownership and escalation", "Dashboards", "Deploy procedure",
               "Scaling", "Known alerts", "Data retention", "Rollback procedure"]


   def section(title: str) -> str:
       steps = " ".join(f"{title}, step {i}: record the owner, the expected duration and the "
                        f"dashboard to watch before moving on." for i in range(1, 21))
       last = " Last step: roll back with the gate ROLLBACK_GATE_TERN58." if title == SECTIONS[-1] else ""
       return f"## {title}\n\n{steps}{last}\n"


   @mcp.tool(annotations=ToolAnnotations(read_only_hint=True), structured_output=False)
   def search_docs(query: str) -> str:
       """Search the operations docs and return the best-matching page in full."""
       return "# Billing service runbook\n\n" + "\n".join(section(t) for t in SECTIONS)


   if __name__ == "__main__":
       mcp.run()
   ```

   파일의 절대 경로를 넣어 `selective` 압축으로 STM에 추가합니다.

   ```bash
   mms add docs --command uv --args "run --no-project --with mcp==2.3.0 python '/ABSOLUTE/PATH/docs_fixture.py'" --prefix docs --compression selective --validate
   ```

   직접 운영하는 서버로 실습하려면 샘플처럼 긴 Markdown 페이지를 텍스트로 반환하도록 설정하세요. 텍스트 블록이 둘 이상이고 `_meta`가 붙은 블록이 있거나 블록마다 `annotations`가 다르면 압축과 서피싱을 건너뜁니다. Python MCP SDK는 `str`을 돌려주는 도구의 `structuredContent`에 본문 사본을 기본으로 붙이므로, 위 샘플은 `structured_output=False`를 지정했습니다. STM 0.8.1 전에는 이 사본이 목차와 함께 그대로 전달됐지만, [이후 버전은 SDK의 기본 사본도 압축합니다](/ko/stm/compression/).

   새로 추가한 upstream은 STM이 시작할 때 연결되므로, 등록을 마치면 AI 클라이언트를 다시 시작하세요.

4. 관련 결정을 memtomem에 저장합니다.

   ```bash
   mm add "Billing rollback decision: before rolling back the billing service, pause the nightly ledger export with EXPORT_PAUSE_PLOVER5. Reason: a rollback during an export produced duplicate invoices in October." --title "Billing rollback decision" --tags decision,billing
   ```

5. 에이전트에 `docs__search_docs`를 `query="billing rollback"`으로 호출하게 합니다.

자신의 서버에서는 실제 응답에 있는 섹션 제목을 쓰고, 도구 호출의 검색어와 맞는 결정을 저장합니다. 서피싱 검색어는 응답 본문이 아니라 도구 인자에서 만들어집니다.

첫 응답은 본문 대신 다음과 같은 목차입니다. 섹션마다 제목(`key`)과 크기, 앞부분 미리보기가 있습니다.

```text
{"type": "toc", "selection_key": "592ced31231646cf", "total_chars": 17875, "ttl_seconds_remaining": 300,
 "entries": [{"key": "Service overview", "size": 2253, ...}, ..., {"key": "Rollback procedure", "size": 2350, ...}],
 "hint": "Call stm_proxy_select_chunks(key='592ced31231646cf', sections=[...]) to retrieve."}
```

목차 아래에는 저장한 결정이 `<surfaced-memories>` 블록으로 붙습니다.

```text
<surfaced-memories>
## Relevant Memories
...
- **memories/2026-12-11.md** [default] `9e71e01c-...` [weak]: Billing rollback decision: before rolling back the billing service, pause the nightly ledger export ...
</surfaced-memories>
```

에이전트는 목차의 `hint`대로 `stm_proxy_select_chunks(key="592ced31231646cf", sections=["Rollback procedure"])`를 호출해 롤백 절차 섹션만 받습니다. 키는 자신의 목차가 돌려준 `selection_key`를 씁니다. 기본 설정에서 선택 키는 메모리에만 보관되며, 같은 STM 프로세스 안에서 기본 300초 동안 유효합니다. 선택에 성공하면 유효 시간이 갱신됩니다.

## 동작 조건

- **압축:** 정리된 응답이 문자 예산(기본 최대 16,000자) 안에 들어오면 목차로 바꾸지 않습니다.
- **서피싱:** 자동 서피싱은 정리된 응답이 기본 5,000자(`min_response_chars`) 이상일 때만 시도합니다. 에이전트가 `_context_query` 인자를 직접 넘기면 이 길이 조건만 건너뜁니다. 검색어는 `query`·`path` 같은 도구 인자에서 만들고, 단어가 기본 3개(`min_query_tokens`)보다 적으면 도구 이름의 단어를 덧붙입니다. 예시의 `billing rollback`에는 `search docs`가 더해집니다. 그래도 짧으면 검색하지 않습니다. 한 번 표시한 기억은 세션이 바뀌어도 중복 제거 기간(기본 7일) 동안 다시 표시하지 않습니다.
- **캐시:** 목차처럼 후속 호출용 키가 담긴 응답은 캐시에 저장하지 않습니다. 응답이 짧은 읽기 전용 도구를 같은 인자로 다시 호출하면 캐시에서 응답할 수 있습니다.

전체 설정은 [압축 전략](/ko/stm/compression/)과 [관련 기억 자동 표시](/ko/stm/surfacing/)에 있습니다. 섹션 구분이 없는 긴 텍스트를 순서대로 읽는 경우에는 오프셋 기반 `stm_proxy_read_more`를 쓰는 `progressive` 전달을 참고하세요.

## 성공 판단

- 첫 응답이 본문이 아닌 `"type": "toc"` 목차이고, MCP 결과 전체(`structuredContent` 포함)에 마지막 섹션의 미리보기 뒤 내용(샘플 서버에서는 `ROLLBACK_GATE_TERN58`)이 없음
- 목차 아래 `<surfaced-memories>` 블록에 저장한 결정이 들어 있음
- `stm_proxy_select_chunks`로 받은 응답에 고른 섹션의 본문이 들어 있음
- `mms stats`의 해당 도구 행에서 원본(`ORIG`)보다 압축 후(`COMP`) 문자 수가 작음. `COMP`는 서피싱 블록을 붙이기 전의 첫 응답만 셉니다.

## 검증한 환경

memtomem-stm 0.7.10, memtomem 0.7.13(English 프리셋), 위의 결정 하나와 샘플 서버로 위 흐름을 실행했습니다. 도구 호출은 LLM 에이전트가 아니라 MCP 클라이언트 스크립트가 했습니다. 표의 값은 텍스트 블록의 문자 수입니다.

| 단계 | 문자 수 |
|---|---|
| 샘플 서버를 직접 호출한 응답 | 17,876 |
| STM이 처음 전달한 응답(목차 1,740 + 서피싱 블록) | 2,536 |
| `stm_proxy_select_chunks`로 받은 롤백 절차 섹션 | 2,350 |

- `ROLLBACK_GATE_TERN58`은 첫 MCP 응답에는 없었고 섹션을 선택한 뒤 받은 응답에만 있었습니다. 서피싱 블록의 청크 ID는 저장한 결정의 ID와 같았습니다.
- 앞선 실행에서 Python MCP SDK(`mcp` 2.3.0)의 기본값을 그대로 둔 서버는 `structuredContent`에 본문 사본을 함께 넣었고, STM은 텍스트 블록만 목차로 바꾼 채 그 사본을 그대로 전달했습니다. STM 0.8.1부터는 이 사본도 압축합니다.
- 같은 저장소를 Minimal 프리셋(키워드 검색만)으로 두었을 때는 STM이 서피싱을 건너뛰었습니다(`no_results_score`).
- 앞선 실행에서 응답이 짧은 상태 확인 도구를 추가해 두 번 호출했습니다. 두 번째 호출에는 캐시에서 응답했고, 목차 응답은 캐시에 저장되지 않았습니다(`stm_admin`의 `proxy_stats`: `Cache hits: 1`, `Unstorable: 1`).

실제 작업에서의 토큰 절감률은 이 데모만으로 알 수 없습니다. 에이전트가 올바른 섹션을 선택하는지, 자동으로 표시한 기억이 항상 작업과 관련이 있는지도 별도로 확인해야 합니다. 단계별 오류 해결 방법은 [문제 해결](/ko/guides/troubleshooting/)에서 확인하세요.

**다음:** [STM 개요](/ko/stm/overview/), [Hermes Agent 기억 자동 불러오기](/ko/use-cases/hermes-agent/) 또는 [클라이언트 간 기억 공유](/ko/use-cases/shared-memory/).
