---
title: 운영 및 Web API
description: 준비 상태 확인, Web API, 인덱싱 결과, 업그레이드와 운영 안전 규칙.
---

<a id="readiness와-api-문서"></a>
## 준비 상태와 API 문서

`mm web`을 실행하면 로컬 `/api/docs`에서 OpenAPI 문서를 확인할 수 있습니다. 자동화 환경에서는 `GET /api/readiness`로 준비 상태를 점검하세요. 준비가 완료되면 `200`을 반환하고, 시작에 필요한 구성 요소가 아직 준비되지 않았다면 `startup_unavailable`과 함께 `503`을 반환합니다.

검색 요청에는 `source_exact`, `chunk_type`, `created_from`, `created_before` 필터를 사용할 수 있습니다. 시각 값에는 시간대(timezone)를 반드시 포함해야 하며, 형식이 잘못되었거나 시작과 끝이 뒤바뀐 범위에는 `422`를 반환합니다. 내보내기는 네임스페이스 필터를 지원하며, 초기 인덱싱 결과는 `success`, `partial`, `failed`로 구분됩니다.

## 운영 점검

```bash
mm status
mm status --json
mm warmup
mm web status
```

CI에서는 `mm status --json`의 최상위 `error` 필드를 실패 기준으로 확인하세요. 초기화 오류가 발생해도 JSON 출력 형식을 유지하기 위해 프로세스 종료 코드는 `0`일 수 있습니다. `mm status`는 설정된 원격 임베딩·LLM·리랭커 엔드포인트도 함께 표시하므로, 로컬 바깥으로 요청이 나가는 추론 대상을 바로 확인할 수 있습니다.

`mm upgrade`는 `uv tool`로 설치한 환경을 관리합니다. `pipx` 설치 환경에서는 `pipx upgrade memtomem`을 사용하세요. 프로젝트 의존성은 잠금 파일을 갱신한 뒤 `uv sync`를 실행하고, 소스 설치는 Git을 갱신한 뒤 체크아웃 루트에서 `uv sync --dev`를 실행합니다. 루트의 `dev` 그룹이 `memtomem[all]`을 설치하며, 워크스페이스 루트에는 extra가 정의되어 있지 않아 `--extra all`은 실패합니다.

Web UI는 기본적으로 로컬 컴퓨터에서만 접속할 수 있는 루프백 주소에 바인딩되며, 브라우저 요청의 `Origin`(없으면 `Referer`)이 UI 자체 출처(스킴·호스트·포트)와 다르면 `/api/*`로의 교차 출처 요청(`GET`과 쓰기 모두)을 `403`으로 거부합니다. 다른 출처의 브라우저 프론트엔드에서 `/api/*`를 호출해야 할 때는 `--trusted-origin <hostname>`을 지정하며, `Origin`이나 `Referer` 헤더를 보내지 않는 비브라우저 HTTP 클라이언트는 이 검사를 통과합니다. 다만 이런 클라이언트의 `GET /api/search`는 `GET /api/session`의 `csrf` 값을 `X-Memtomem-CSRF` 헤더로 보내지 않으면 결과만 반환하고 기록하지 않으며(접근 횟수, 검색 기록, `query_run_id` 없음), 결과 캐시와 검색어 확장 캐시도 사용하지 않습니다. 외부에서 접속하려면 remote UI, trusted-origin, trusted-host 플래그를 모두 설정해야 하며, 반드시 인증을 처리하는 리버스 프록시 뒤에서 운영하세요.
