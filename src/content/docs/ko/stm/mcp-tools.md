---
title: STM MCP 도구
description: 모델이 사용하는 STM 도구 5개와 선택 사항인 기억 제안 도구를 소개합니다. stm_admin으로 상태를 확인하고 설정을 관리하는 작업 8가지도 설명합니다.
---

`memtomem-stm`은 토큰 절감량을 확인하고 오래된 캐시를 비우며 관련 기억 자동 표시(**서피싱**)과 압축 기준을 조정할 수 있는 **관리 도구**를 MCP로 제공합니다. 모델이 일반 작업에 사용하는 도구는 **5개**이며, 이 밖에 `stm_admin` 디스패처와 명시적으로 활성화해야 하는 `stm_memory_propose`가 있습니다.

## 관찰 도구 노출 제어

모델용 도구 5개는 기본적으로 노출됩니다. 관측·관리 기능은 개별 도구가 아니라 **`stm_admin` 디스패처 하나에 묶인 액션 8개**로 제공되며, `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS=true`를 설정하기 전까지 MCP 도구 목록에서 숨겨집니다. `stm_memory_propose`는 `MEMTOMEM_STM_FORMATION__ENABLED=true`로 별도 활성화합니다. 도구 노출 여부는 이 환경 변수만으로 결정되며, 연결된 LTM이 검토 후 저장 방식을 지원하는지는 실제 호출 시점에 확인해 지원하지 않으면 `{"ok": false, "reason": "formation_unsupported"}`를 반환합니다.

| 분류 | 기본 노출 | 플래그를 켰을 때 노출 |
|---|---|---|
| **모델용 (5)** | `stm_proxy_select_chunks`, `stm_proxy_read_more`, `stm_proxy_describe_tool`, `stm_surfacing_feedback`, `stm_compression_feedback` | — |
| **관찰·관리 (도구 1개, 액션 8개)** | — | `stm_admin` (`MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS`) |
| **기억 제안 (선택)** | — | `stm_memory_propose` (`MEMTOMEM_STM_FORMATION__ENABLED`) |

## 압축된 응답 다루기

### `stm_proxy_select_chunks`

이전 호출에서 받은 `selective` / `hybrid` 목차에서 읽을 섹션을 선택합니다.

| 파라미터 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `key` | string | 예 | 이전 응답의 TOC 키 |
| `sections` | string[] | 예 | 펼쳐 볼 목차 항목의 정확한 키. 내부 청크 ID나 표시용 이름은 사용할 수 없습니다. 유효한 키에서 일치하는 항목이 없으면 구조화 전달은 `no_matching_sections`를, legacy 전달은 사용할 수 있는 키 목록이 담긴 메시지를 반환합니다 |
| `response_format` | string | 아니오 | `legacy` 또는 `structured`(실험 기능). 생략하면 키에 저장된 형식을 사용합니다([구조화 전달](/ko/stm/compression/#structured-chunk-delivery) 참고) |

### `stm_proxy_read_more`

`progressive` 응답의 다음 청크를 읽습니다.

| 파라미터 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `key` | string | 예 | Progressive 응답 키 |
| `offset` | integer | 아니오 | 재개할 문자 오프셋 (기본 `0`) |
| `limit` | integer | 아니오 | 이번 턴에 반환할 문자 수. 구조화 전달에서는 유니코드 코드 포인트 단위이며, 직렬화된 결과 예산에 맞추기 위해 더 짧게 반환될 수 있습니다 |
| `response_format` | string | 아니오 | `legacy` 또는 `structured`(실험 기능). 생략하면 키에 저장된 형식을 사용합니다 |

두 도구는 같은 출력 스키마 `ContinuationOutput`을 선언합니다. 선택 키의 TTL은 선택에 성공했을 때만 연장됩니다.

> legacy 전달에서는 에이전트가 `\n---\n`만 사용하지 말고 정식 `PROGRESSIVE_FOOTER_TOKEN`(`\n---\n[progressive: chars=`)을 기준으로 나눠야 합니다. `\n---\n`는 Markdown 수평선이나 YAML 구분선과 겹칠 수 있습니다.

### `stm_proxy_describe_tool`

등록된 도구의 전체 메타데이터를 페이지 단위로 읽습니다. 업스트림 도구를 실행하지는 않습니다. 호스트의 설명 길이 제한 때문에 에이전트가 받은 도구 설명이 잘렸을 때 복구하는 경로입니다. 이름은 STM의 `{prefix}__{tool}` 형식으로 넘기며, 호스트가 붙이는 `mcp__server__` 접두사는 **빼고** 전달합니다.

| 파라미터 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `name` | string | 예 | STM의 `{prefix}__{tool}` 이름 |
| `part` | string | 아니오 | `description`(기본값. 재정의를 반영한 실제 설명), `input_schema`, `upstream_description` |
| `offset` | integer | 아니오 | 재개할 문자 오프셋 (기본 `0`) |
| `limit` | integer | 아니오 | 페이지당 문자 수, 1–16000 (기본 `4000`) |
| `generation` | string | 아니오 | 이전 페이지가 돌려준 연속 토큰 |

모든 페이지에는 `text`, `format`, `total_chars`, `generation`, `next_offset`이 포함됩니다. 같은 `name`·`part`·`generation`으로 `next_offset`을 다음 `offset`에 넣어 이어 읽고, `next_offset`이 null이면 마지막 페이지입니다. `generation`이 바뀌었다면 메타데이터가 변경된 것이므로 `generation` 없이 오프셋 `0`부터 다시 시작합니다.

인자 설명과 예시까지 복구하려면 `input_schema`를 명시적으로 선택해 각 페이지의 `text`를 이어 붙인 뒤 JSON으로 파싱합니다. `limit`은 상한일 뿐이며, 전체 응답이 16,384바이트를 넘지 않도록 페이지가 더 짧아질 수 있습니다.

`upstream_description`은 `description_override`가 대체한 원본 문구를 돌려주며, 운영자가 `MEMTOMEM_STM_PROXY__RECOVER_UPSTREAM_DESCRIPTION=true`를 설정하고 재정의를 구성했을 때만 사용할 수 있습니다. 설명 재정의(`description_override`)는 모델에 노출할 문구를 제어하기 위한 장치이므로, 원본을 그대로 반환하면 가려야 할 원문이 모델에 다시 전달될 수 있어 기본값은 꺼짐(`false`)입니다.

## 피드백

### `stm_surfacing_feedback`

응답에 추가된 기억을 평가하면 자동 튜너가 그 결과를 바탕으로 임계값을 조정할 수 있습니다. 기본 `full` [블록 형식](/ko/stm/surfacing/#block-style)에서는 기억마다 `memory_id`가 있어 하나씩 평가할 수 있습니다. `not_relevant` 또는 `already_known`으로 표시하면 다음 서피싱 호출에서 해당 기억만 무효화됩니다.

| 파라미터 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `surfacing_id` | string | 예 | 서피싱 푸터에 표시된 ID |
| `rating` | string | 아니오 | `helpful` / `partially_helpful` / `not_relevant` / `already_known` (단일 평가 경로) |
| `memory_id` | string | 아니오 | 단일 평가가 가리키는 특정 기억 |
| `ratings` | object[] | 아니오 | `memory_id`와 `rating`을 담은 기억별 일괄 평가 (단일 평가 필드와 함께 쓸 수 없음) |

### `stm_compression_feedback`

압축 과정에서 빠진 정보를 보고합니다. 현재 턴을 복구하는 기능이 아니라 학습 신호이며, 보고 내용은 `stm_admin(action="compression_stats")`에 누적됩니다.

| 파라미터 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `server` | string | 예 | 업스트림 서버 이름 |
| `tool` | string | 예 | 업스트림 도구 이름. 클라이언트에 보이는 `prefix__tool` 이름이 아니라 업스트림 이름이어야 하며, 이 프록시가 등록한 도구가 아니면 거부됩니다 |
| `missing` | string | 예 | 필요했지만 받지 못한 내용. 개인정보 검사에 걸린 텍스트는 `[not stored: withheld by the privacy screen]`로 저장하며, 응답에도 그 사실을 표시합니다 |
| `kind` | string | 아니오 | 분류 힌트 |
| `trace_id` | string | 아니오 | 가능한 경우 Langfuse trace ID |

## 관찰·관리 — `stm_admin`

관찰 기능 8가지는 예전에는 각각 별도의 MCP 도구였습니다. 지금은 디스패처 하나의 액션이므로, 관찰 기능을 활성화해도 에이전트 도구 목록에서 차지하는 항목은 8개가 아니라 1개입니다.

| 파라미터 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `action` | string | 예 | 액션 이름. `help`를 넘기면 각 액션의 파라미터를 보여 줍니다. |
| `params` | object | 아니오 | 액션에 전달할 인자. 예: `{"tool": "mem_search"}` |

CLI로는 `mms stats`, `mms health`, `mms tune`이 같은 정보를 보여 줍니다.

| 액션 | 파라미터 | 보고 내용 |
|---|---|---|
| `proxy_stats` | — | 토큰 절감량, 캐시 적중, 도구별 호출 이력, 실시간 표본이 있을 때의 `Stage latency` 줄(호출마다 clean·compress·surface에 걸린 시간 합계의 p50/p95/p99. LTM 조회는 포함하고 upstream 호출은 제외). Core가 보낸 검색 힌트는 본문 대신 개수(`last: N hint(s)`)로만 표시합니다. |
| `proxy_health` | — | 업스트림 연결 상태와 프록시 상태. 업스트림마다 **발견한** 도구 수와 실제로 **노출한** 도구 수를 함께 표시하므로, 노출 조건에 따라 몇 개가 제외됐는지 알 수 있습니다. 서피싱 회로 차단기 상태도 보여 주며, 외부 도구 그래프 노출 조건 제공자를 켰다면 그 상태도 포함합니다. `startup connect failed` 줄과 피드백 DB 오류는 메시지 대신 `ConnectError`, `DatabaseError (SQLITE_CORRUPT)`처럼 예외 유형만 표시합니다. |
| `proxy_cache_clear` | `server`, `tool` | 캐시를 비웁니다. 범위를 지정하지 않으면 SQLite 응답 캐시와 메모리 내 서피싱 캐시를 모두 비우고, `server` 또는 `tool`로 범위를 좁히면 응답 캐시만 비웁니다. 서피싱 캐시는 검색어 해시로만 인덱싱하므로 서버나 도구별로 구분할 수 없습니다. 시작 시에만 쓰는 도구 그래프 조회 캐시는 비우지 않습니다. |
| `surfacing_stats` | `tool`, `since`, `limit` | `events_total`, `distinct_tools`, `total_feedback`, 도구별 집계, 평가 분포, 도움이 된 비율, 최근 목록을 보고합니다. `since`는 ISO-8601 시각이며, `limit`의 기본값은 `10`이고 `0`이면 최근 목록을 숨깁니다. 집계할 내용이 있을 때만 다음 줄이 추가됩니다. `Withheld:`는 보류(holdout)되어 위 집계에서 제외된 이벤트 수입니다. `Opportunities:`는 저장된 제시 기회 기록 수로, 이 프로세스에서 샘플링으로 제외한 수와 결과별 집계(`by decision`)를 함께 보여 줍니다. 건너뜀 사유에는 정상 사례인 `empty_render`(표시할 항목이 없음), `sensitive_query`(LTM 조회 전 검색어나 원본 인자가 자격 증명·이메일 패턴과 일치), `upstream_disabled`, `cancelled`(결정 전에 호출이 취소됨) 등이 있습니다. 상태 판정에서 `empty_render`는 완료된 검색으로 집계하고 `cancelled`는 제외합니다. STM에서 인식하지 못하는 `score_scale`은 `unrecognized`로 표시하고, 리랭커는 모델 ID 대신 `reranker reported`로만 표시합니다. STM이 기록하지 않는 평가나 제시 결정 값은 `other`로 집계합니다. |
| `selection_stats` | — | 도구 선택과 실행 텔레메트리. `proxy.selection_telemetry.enabled = true`로 설정하면 프록시가 JSONL 로그를 기록하며, 이 액션이 그 로그를 읽어 이벤트 수, 랭커 버전별 선택, 서버·도구별 선택, 지연 백분위를 포함한 실행 성공·실패, 노출 조건 검사의 거부 사유 집계로 정리합니다. 이 프로세스의 기록 경로 카운터(기록된 이벤트 / 샘플링 제외 / 마스킹 제외 / 기록 오류)도 함께 보여 줍니다. 집계 대상은 활성 로그뿐이며, 이전 로그의 백업은 유무만 표시하고 내용을 읽지 않습니다. |
| `compression_stats` | `tool` | 도구별 압축 피드백 건수. MCP 도구 이름 형식에 맞지 않는 이름은 `(unrecognized)` 항목으로 묶어 집계합니다. |
| `progressive_stats` | `tool` | Progressive 압축 호출의 응답별 후속 조회 비율과 적용 범위. 최초 청크와 `stm_proxy_read_more` 후속 호출이 각각 `progressive_reads`의 한 행이 되며, 집계는 캐시 키 단위로 묶으므로 후속 조회가 다섯 번인 응답과 한 번도 없는 응답의 가중치가 같습니다. 총 조회 수, 총 응답 수, 후속 조회 비율, 평균 제공 문자 수, 평균 전체 문자 수, 평균 적용 범위, 도구별 집계를 보고합니다. 기본 `PROGRESSIVE` 저장소 오류로 인해 캐시 없이 전체 응답을 그대로 전달한 횟수도 함께 보고하므로, 저장소 오류도 확인할 수 있습니다. 기록된 최초 응답·후속 조회 분량(`Recorded initial payload chars`, `Recorded follow-up payload chars`)과 구분 표시가 없는 이전 조회 이벤트 수(`Unclassified legacy read events`)도 보고합니다. 분량에는 푸터와 관련 기억이 포함되지 않으며, 반복 조회는 다시 셉니다. |
| `tuning_recommendations` | `since_hours`, `tool` | 최근 피드백을 바탕으로 도구별 자동 튜닝 설정을 추천합니다. `since_hours`의 기본값은 `24.0`이며 0보다 커야 합니다. `"inf"`를 지정하면 보존된 행을 모두 읽습니다. 빈 `tool`은 어떤 도구와도 일치하지 않으므로, 모든 도구를 분석하려면 생략합니다. |

STM 자체 도구에서 `tool`처럼 `null`을 받는 텍스트 매개변수에 문자열을 보내면 그대로 값으로 사용합니다. 예를 들어 `"tool": "null"`은 이름이 `null`인 도구를 뜻합니다. 값을 지정하지 않으려면 매개변수를 생략하거나 JSON `null`을 보내세요.

<a id="프록시되는-업스트림-도구"></a>

## 프록시가 중계하는 도구

등록한 MCP 서버의 도구는 `{prefix}__{tool}` 형식의 이름으로 STM을 통해 호출합니다.

```bash
mms add filesystem --command npx \
  --args "-y @modelcontextprotocol/server-filesystem ~/projects" \
  --prefix fs
# filesystem의 read_file 은 fs__read_file 이 됩니다
```

STM은 업스트림 서버의 도구를 표시하기 전에 노출 조건을 확인합니다. 연결이 끊긴 서버의 도구, 메타데이터에 자격 증명 패턴이 포함된 도구, 이름이 중복되는 도구는 에이전트 목록에서 제외하며, 제외된 개수는 `stm_admin(action="proxy_health")`가 보고하는 발견·노출 도구 수 차이로 확인할 수 있습니다. 이름이 MCP 도구 이름 문법(`[A-Za-z0-9._-]`, 1~128자)에 맞지 않는 도구는 64자 길이 제한과 별개로 아예 프록시하지 않으며, `proxy_health`는 이를 발견 수에 포함한 뒤 해당 서버에 `not proxied` 줄로 표시합니다.

MCP 도구 선택 화면(예: Claude Code의 `/mcp`)에 표시되는 프록시 도구의 **제목**(`annotations.title` 필드)에는 출처 서버를 나타내는 `[{server}]` 접두사가 자동으로 붙습니다(예: `filesystem` 서버의 `Read file` → `[filesystem] Read file`). 이 표시 제목은 호출 시 사용하는 `{prefix}__{tool}` 이름과는 별개이며, 업스트림 도구가 이미 `annotations.title`을 제공할 때만 적용됩니다.

에이전트가 `fs__read_file`을 호출하면 기본 프록시는 **CLEAN → COMPRESS → SURFACE** 순서로 응답을 처리해 압축된 응답과 서피싱된 기억을 반환하며, 응답을 LTM에 다시 기록하지는 않습니다. 메타데이터가 포함된 다중 블록 응답과, 실험 기능인 구조화 전달에서 업스트림 `structuredContent`나 비텍스트 콘텐츠가 포함된 성공 응답은 이 파이프라인의 예외입니다([압축 전략](/ko/stm/compression/) 참고).

> 작동 방식은 [관련 기억 자동 표시](/ko/stm/surfacing/)와 [압축 전략](/ko/stm/compression/)을 참고하세요.
