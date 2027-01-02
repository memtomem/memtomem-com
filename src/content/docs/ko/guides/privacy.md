---
title: 로컬 우선 · 정보 보호
description: 기본 설정에서 데이터를 어디에 저장하는지, 비밀값을 어떻게 보호하는지, 어떤 기능을 켜면 외부로 데이터를 보내는지 설명합니다.
---

기본 저장소와 검색 인덱스는 내 컴퓨터에 있습니다. 기억 내용은 원격 임베딩·LLM·리랭커, 원격 MCP/LTM 연결, 웹훅, Toolgraph 서버, Langfuse 추적을 직접 설정했을 때만 해당 외부 서비스로 전송됩니다. 이와 별도로, 로컬 ONNX 모델은 네트워크에서 모델 파일을 내려받습니다([모델 다운로드](#모델-다운로드) 참고).

## 30초 경계 확인

| 경로 | 기본 상태 | 내용의 외부 전송 가능 여부 |
|---|---|---|
| SQLite 저장, BM25 검색, 로컬 ONNX 임베딩·리랭킹 | 로컬 | 파일을 별도로 동기화하거나 공개하지 않으면 전송되지 않음 |
| MCP `stdio`, STM 캐시·지표, 루프백 Web UI | 로컬 | 사용자가 연결한 업스트림 MCP 서버와의 통신, 연결된 컬렉션을 지정한 `collection_search` 호출(실시간 검색 컬렉션 행 참고)을 제외하면 전송되지 않음 |
| 원격 Ollama, OpenAI 호환 임베딩·LLM, Cohere 리랭킹 | 직접 설정할 때만 사용 | 설정한 주소로 전송될 수 있음 |
| 원격 MCP/LTM, 웹훅, Toolgraph, Langfuse | 직접 설정할 때만 사용 | 해당 연동 설정에 따라 전송될 수 있음 |
| 실시간 검색 컬렉션(`mm collection`, `collection_search`, 0.7.16) | 검색할 때마다 직접 선택 | 연결된 컬렉션을 지정해 검색할 때마다 검색어가 Notion이나 Slack으로 전송됨 |
| `mm search --translate en`(0.7.16) | 검색할 때마다 직접 선택 | 설정한 LLM 엔드포인트가 원격이면, 번역을 위해 검색어가 그 엔드포인트로 전송됨 |

실시간 검색에서는 연결된 컬렉션을 검색 대상으로 지정할 때만 검색어를 전송합니다. Notion(`mcp.notion.com`)은 워크스페이스를, Slack(`slack.com/api`)은 공개 채널 메시지를 검색합니다.

연결할 때도 제공자와 통신합니다. Notion에서는 로그인한 뒤 정해진 확인용 검색(`memtomem connection check`) 한 번을 실행하고, Slack에서는 토큰을 확인합니다.

Notion의 워크스페이스 필터가 작동하지 않으면 검색어가 워크스페이스에 연결된 소스까지 닿을 수 있으며, memtomem이 Notion의 응답에서 이를 감지하면 가능한 한 연결을 차단하지만 모든 경우를 감지할 수는 없습니다([`mm collection`](/ko/ltm/cli/#mm-collection) 참고).

컬렉션 호출은 memtomem 자체의 검색 기록, 캐시, 웹훅을 거치지 않지만, MCP 클라이언트·셸·프록시는 각자 기록을 남길 수 있습니다. `mm uninstall`은 연결 자격 증명을 삭제하지 않습니다.

### 모델 다운로드

[한 줄 설치](/ko/guides/quickstart/#1-설치)는 uv가 없을 때 GitHub에서 uv를 내려받고, memtomem과 의존 패키지는 PyPI에서, Python 3.12는 uv를 통해, 검색 모델은 Hugging Face에서 내려받습니다.

로컬 ONNX 임베딩과 리랭킹은 로컬에서 실행되지만, 모델 파일은 네트워크에서 내려받습니다.

- **고정된 모델** — `fp32` 임베딩 모델 `intfloat/multilingual-e5-small`과 `sentence-transformers/all-MiniLM-L6-v2`, 다국어 리랭커 `onnx-community/gte-multilingual-reranker-base`(0.7.17)는 고정된 Hugging Face 리비전에서 fastembed가 여는 파일만 내려받고, 실행에 쓰는 각 파일을 SHA-256 다이제스트로 검사합니다(GTE 리랭커는 모델 카드와 라이선스 파일도 함께 내려받지만 이 파일들은 검사하지 않습니다). 이 모델에는 fastembed 대체 주소를 사용하지 않습니다.

  해당 리비전이 검증된 상태로 캐시되어 있으면 Hub에 연결하지 않고 불러오며, `HF_HUB_OFFLINE=1`이면 아무것도 내려받지 않습니다. GTE 리랭커를 불러오지 못하거나 검사에 실패하면 로그를 남기고 리랭킹 없이 검색을 계속합니다.
- **그 밖의 카탈로그 모델**(기본 `rerank.model`인 `Xenova/ms-marco-MiniLM-L-6-v2` 포함) — 모델이 필요한 시점에 캐시에 해당 모델의 Hugging Face 스냅샷(snapshot)이 없으면 Hugging Face Hub에서 모델 파일을 내려받습니다. 다운로드가 실패하면 fastembed는 다른 다운로드 주소를 사용할 수 있습니다. 단, 대체 경로로만 캐시된 모델에는 Hugging Face 스냅샷이 없으므로, 온라인 상태에서는 모델을 불러올 때마다 Hub 다운로드를 다시 시도하고 실패할 때만 대체 사본을 사용합니다.
- **로컬 artifact** — `embedding.onnx_variant`가 `fp32`가 아닌 임베딩 모델은 내려받지 않고 `embedding.onnx_artifact_path`에 직접 내보낸(export) 로컬 artifact를 불러옵니다.

이때 내려받는 것은 모델 파일(가중치, 토크나이저와 설정, GTE 리랭커는 모델 카드와 라이선스 파일)이며, 기억 내용은 전송되지 않습니다. memtomem은 이 다운로드 동안 huggingface_hub의 telemetry를 비활성화합니다.

- fastembed 모델은 `~/.memtomem/cache/fastembed/`에 저장됩니다(macOS·Linux에서 기본 경로를 새로 만들 때는 `0700` 권한으로 생성되며, 기존 캐시는 `chmod 700 ~/.memtomem/cache/fastembed`를 실행하기 전까지 이전 권한을 유지하고, 사용자 지정 `MEMTOMEM_FASTEMBED_CACHE`·`FASTEMBED_CACHE_PATH` 경로나 Windows 권한은 변경하지 않음).

  `MEMTOMEM_FASTEMBED_CACHE`(우선) 또는 `FASTEMBED_CACHE_PATH`로 위치를 변경할 수 있습니다. memtomem은 `.env` 파일에서 `MEMTOMEM_*` 키만 적용하므로, `FASTEMBED_CACHE_PATH`는 셸 환경이나 클라이언트의 `env`에 지정해야 합니다. `rerank.provider=local`(sentence-transformers)은 Hugging Face의 기본 캐시를 사용합니다.
- 네트워크에 연결된 상태에서 `mm warmup`을 실행하면 설정된 로컬 모델을 미리 내려받아 불러옵니다.
- 키워드 전용 모드(`embedding.provider=none`, Minimal 프리셋)는 임베딩 모델을 내려받지 않습니다.

모든 처리를 로컬에서 수행하려면 Minimal 또는 로컬 ONNX 경로를 사용하고(로컬 ONNX는 모델 파일을 내려받습니다. [모델 다운로드](#모델-다운로드) 참고), 웹 UI와 데몬은 루프백 주소에서만 실행하고, 선택형 원격 제공자를 설정하지 마세요.

## 로컬 우선 기본값

- **저장소** — 기본 저장소는 로컬 SQLite(`~/.memtomem/`)입니다. MCP `stdio` 연결은 네트워크 포트를 열지 않습니다. `mm web`도 기본적으로 로컬 컴퓨터에서만 접속할 수 있는 루프백 주소에 연결됩니다.
- **임베딩** — 키워드 전용 모드는 임베딩 서비스가 필요 없습니다. 내장 ONNX(fastembed)는 내 컴퓨터에서 추론합니다. 모델 파일은 [모델 다운로드](#모델-다운로드)에서 설명한 방식으로 내려받습니다. Ollama나 OpenAI 호환 서비스를 사용하려면 별도로 설정하세요.
- **리랭킹** — 리랭킹을 활성화하면 기본 제공자는 로컬 ONNX(fastembed)이므로 외부 API가 필요 없습니다.
- **ONNX Runtime 원격 측정(telemetry)** — Linux와 macOS용 공식 ONNX Runtime 1.29 이상은 기본적으로 Microsoft에 텔레메트리를 전송합니다. `memtomem` 0.6.8부터는 패키지를 가져올(import) 때 `ORT_DISABLE_TELEMETRY=1`을 설정하므로 서버, `mm` CLI, Web UI 모두 이 전송이 꺼진 상태로 실행됩니다. 환경에 이미 값이 설정되어 있으면 그대로 유지하므로, 전송을 허용하려면 `ORT_DISABLE_TELEMETRY=0`을 직접 지정하세요.

  memtomem 0.8.1을 고정한 Claude Code, Codex, OpenCode, [Antigravity CLI](/ko/guides/connect-ai-client/#antigravity-cli-플러그인), [Cursor](/ko/guides/connect-ai-client/#cursor-플러그인) 플러그인과 0.8.1 커밋으로 설치한 [Hermes 플러그인](/ko/guides/connect-ai-client/#hermes-agent)도 서버 실행 환경에 같은 값을 전달하며, 현재 Hermes 카탈로그가 고정한 커밋도 마찬가지입니다. 0.6.8 이전 서버는 패키지를 가져올 때 이 값을 설정하지 않으므로, 그런 릴리스를 실행하는 수동 항목은 이 변수를 직접 지정하지 않는 한 텔레메트리가 켜진 채로 실행됩니다.

  단, `memtomem`보다 먼저 `onnxruntime`을 초기화한 프로그램에는 적용되지 않습니다. Windows의 ONNX Runtime은 이 변수를 읽지 않으며, 추적 세션이 수집 중일 때만 Windows가 기록하는 ETW 이벤트를 내보냅니다.
- **STM 프록시** — 기본 클라이언트 전송 방식은 `stdio`입니다. 응답 캐시·지표·피드백은 `~/.memtomem/` 아래 로컬 SQLite 파일에 저장되며, 연결한 업스트림 MCP 서버나 원격 LTM 전송 경로는 각자 설정된 네트워크 경계를 따릅니다.
- **계정 불필요** — 로그인이나 회원 가입 없이 동작합니다.
- **선택적 외부 연결** — OpenAI 호환 임베딩, Cohere 리랭킹, 외부 주소의 Ollama, 압축·추출용 외부 LLM, 원격 MCP/LTM, 웹훅, Toolgraph, Langfuse는 설정한 엔드포인트로 데이터를 전송할 수 있으며, `mm init`과 `mm status`는 설정된 원격 임베딩·LLM·리랭커 엔드포인트를 표시하므로 데이터가 어디로 전송되는지 확인할 수 있습니다.

  STM의 외부 LLM 경로에서는 `privacy_scan_enabled`(기본 켜짐)가 호출 전에 자격 증명을 검사해, 민감 정보가 감지되면 외부로 보내지 않고 로컬 처리로 대체합니다. 이 검사를 끄면 업스트림 응답이 검사 없이 외부로 전송될 수 있으며 시작 시 경고가 표시됩니다.

  임베딩 관련성 점수 계산에는 별도의 `relevance_scorer.privacy_scan_enabled`(기본 켜짐)가 있어, 민감 정보가 감지되면 이번 검색의 관련성 점수를 BM25로 계산하고 아무것도 전송하지 않습니다.

## 파일 시스템 보호

데이터 디렉터리(`~/.memtomem/`)는 처음 만들 때 `0o700` 권한으로 만들어지고 내부 파일은 `0o600`(소유자 전용 읽기·쓰기)으로 기록됩니다. 별도로, 서버의 pid·lock 파일이 담기는 런타임 디렉터리(`$XDG_RUNTIME_DIR/memtomem` 또는 `/tmp/memtomem-<uid>`)는 `0o700`으로 생성되며 그룹·기타 사용자에게 접근 권한이 남아 있으면 시작 시 해당 디렉터리 사용을 거부합니다.

## 비밀값 보호

memtomem은 데이터를 저장하거나 공유하기 전에 자격 증명이나 토큰, 키로 의심되는 값이 있는지 여러 단계에서 검사합니다.

- **LTM 비밀값 쓰기 차단** — LTM 쓰기 경로는 저장 전에 26개의 비밀값 패턴을 검사합니다. URL에 들어 있는 비밀번호, `Authorization: Bearer` 헤더, `*_TOKEN=`·`*_SECRET=` 할당도 이 패턴에 포함됩니다. 항목과 함께 쓰는 제목과 태그도 검사하며, JSON 방식 이스케이프(`\"`, `\n`, `\t`, `\uXXXX`)를 풀어 쓴 사본도 함께 검사합니다.

  토큰 패턴은 ASCII 단어 경계(`[A-Za-z0-9_]`)를 사용하므로 한글(조사 포함)·가나·한자 바로 앞뒤나 악센트 있는 라틴 문자 뒤에 붙은 토큰도 감지해 거부합니다. 이미 저장된 노트는 자동으로 재검사하지 않으므로, 계층별로 `mm mem rescan --scope <tier>`(저장된 기억 청크)와 `mm context rescan --scope <tier>`(Context Gateway 아티팩트)로 점검하세요. 두 명령은 각자 담당하는 저장소만 검사합니다.
- **STM 민감 정보 자동 감지** — API 키, 토큰, 개인 키 패턴(예: `sk-…`, `ghp_…`, AWS `AKIA…`, JWT — 한글·가나·한자·악센트 있는 라틴 문자에 바로 붙은 자격 증명 포함)이 포함된 응답은 캐시나 선택 기록에 저장되지 않습니다. `exposure.profile=strict`에서는 메타데이터가 자격 증명 패턴과 일치하는 업스트림 도구를 `sensitive_metadata`로 숨기며(이메일 주소만으로는 도구를 숨기지 않음), `otlp.endpoint`는 `otlp.enabled=false`일 때도 자격 증명 패턴 여부를 검사합니다.

  외부 LLM으로 압축하기 전 민감 정보가 발견되면 로컬 `truncate` 방식으로 대신 처리합니다. `stm_compression_feedback`의 `missing` 텍스트에서 민감 정보가 감지되면 원문 대신 자리 표시 문구를 저장합니다. 기본 STM 실행 환경은 응답을 LTM에 기록하지 않습니다.
- **STM 오류 텍스트 요약** — 예외 메시지는 요청의 URL 쿼리나 인자, 헤더 일부를 그대로 포함할 수 있으므로 저장하거나 표시하지 않습니다.
  - **예외로 실패한 호출:** 프록시된 호출이 예외로 실패하면 MCP 클라이언트가 받는 오류, `proxy_metrics.error_message`, `stm_proxy_health`의 `startup connect failed` 줄, `extract_error`/`index_error` 열에는 `ConnectError`, `HTTP 401 (HTTPStatusError)`처럼 예외 유형만 남깁니다. 런타임 로그 줄도 동일합니다.
  - **업스트림 `isError` 결과:** 클라이언트에는 그대로 전달하고, 저장되는 행에만 `upstream isError (<n> chars)`처럼 길이를 기록합니다.
  - **예외:** 회로 차단기, 크기 초과, 정책 거부처럼 STM이 직접 만든 오류는 메시지를 유지합니다. 로그의 스택 추적에는 프레임과 예외 클래스만 남기고 메시지는 `[message withheld]`로 가립니다. 서버와 데몬 로그에서는 `MEMTOMEM_STM_LOG_EXCEPTION_TEXT=true`로 전체 메시지를 남길 수 있으며(시작 시 읽음), 훅과 설정 오류의 stderr 출력은 항상 가립니다. `memtomem_stm` 밖의 로거가 남기는 WARNING 미만 기록은 기본적으로 로그에 남지 않으며 `MEMTOMEM_STM_LOG_DEPENDENCIES`로 통과시킬 수 있습니다.
- **인덱싱 자격 증명 제외** — LTM 인덱싱은 내장 자격 증명 차단 목록(`oauth_creds.json`, `credentials*`, `id_rsa*`, `*.pem`, `*.key`, `.ssh/**` 등)을 적용합니다. 사용자가 `!negation` 패턴을 추가해도 이 내장 패턴은 해제되지 않습니다.
- **공유 시 재검사** — `mem_agent_share`로 기억을 더 넓은 네임스페이스에 복사하면 민감 정보 차단 검사를 다시 실행합니다. 비밀값으로 보이는 내용은 공유하지 않습니다.
- **Context Gateway** — `project_shared` 계층(Git 추적 대상)으로 쓰거나 옮길 때 비밀값이 감지되면 Git 이력에 남지 않도록 저장을 차단합니다. `--force`로도 이 검사를 건너뛸 수 없습니다. `user`·`project_local` 계층은 검토 후 재정의할 수 있습니다. 단, 설정 동기화에서는 기준본 `.memtomem/settings.json`이 Git으로 추적되므로 자격 증명이 들어 있으면 모든 계층에서 거부합니다.

<a id="쿼리-프라이버시-stm-서피싱"></a>

## 검색어 보호(STM 관련 기억 자동 제시)

STM은 관련 기억을 자동으로 표시하기 위해 도구 호출에서 검색어를 추출해 LTM을 조회합니다. 다음 설정으로 검색어 보존 방식을 제어할 수 있습니다.

- `MEMTOMEM_STM_SURFACING__PERSIST_QUERY_TEXT=false` — 원문 대신 피드백 데이터베이스의 키로 만든 `hmac-sha256:<16-hex>` 다이제스트만 저장합니다(0.7.9 이전에 기록된 행은 `sha256:` 다이제스트를 유지). `surface` 웹훅으로 보내는 `query`도 같은 다이제스트입니다.
- `MEMTOMEM_STM_SURFACING__QUERY_RETENTION_DAYS` (기본 `30`) — 피드백 DB에 저장된 원문 검색어를 지정한 일수 후 삭제합니다.
- **민감 검색어 건너뛰기(`sensitive_query`)** — 검색어, 또는 검색어를 인자·템플릿에서 만든 경우 그 원본 인자·템플릿이 자격 증명이나 이메일 패턴과 일치하면(한글·가나·한자·악센트 있는 라틴 문자에 붙은 자격 증명과 조사가 붙은 이메일 주소 포함) LTM 호출 전에 건너뜁니다. 다이제스트 검색을 실행하지 않고 Pinned Context를 포함해 아무것도 전달하지 않으며, `surfacing_events` 행과 `surface` 웹훅도 남기지 않고 제시 기회 기록(`opportunities_enabled=true`일 때 `outcome="sensitive_query"`)만 남깁니다.

  이 검사는 끌 수 없습니다. 템플릿이 없는 도구에서 에이전트가 민감 정보가 없는 `context_query` / `_context_query`를 직접 넘긴 호출은 다른 인자에 비밀값이 있어도 정상적으로 관련 기억을 제시합니다.
- **제시 기회 기록** — 검색에 진입한 호출마다 결과와 인자의 형태(개수, 경로 깊이, 흔한 파일 확장자)만 기록하며, 인자의 키와 값은 저장하지 않습니다. `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_ENABLED=false`로 비활성화할 수 있습니다.
- **호출 식별자** — 관련 기억 이벤트에는 호스트의 `tool_use_id`, 세션 ID, 에이전트 ID를 저장하지만 작업 디렉터리(`cwd`)는 저장하지 않습니다. 제시한 기억의 경로와 미리보기 텍스트는 설치별 키로 만든 해시로만 저장합니다.
- **쓰기 도구 제외** — 연결한 MCP 서버의 도구가 상태를 변경하면 자동 제시를 건너뜁니다.

## 되돌릴 수 있는 도입 · 잠금 없음

STM은 기존 MCP 서버를 가져와 앞단에서 중계합니다. 이 변경은 언제든 되돌릴 수 있습니다. `mms eject`는 가져온 서버를 원래 MCP 클라이언트 설정으로 복원하고, 복원이 확인된 뒤 STM 항목을 제거합니다.

## 신뢰 경계와 권장 사항

- STM은 로컬 AI 클라이언트와 사용자가 연결한 MCP 서버를 신뢰합니다. **신뢰할 수 있는 서버만 STM에 연결하세요.**
- 선택적 서피싱 데몬은 로컬 컴퓨터 안에서만 연결을 받고(루프백 `127.0.0.1`), 시작할 때마다 무작위 토큰으로 인증합니다. `MEMTOMEM_STM_DAEMON__HOST`를 루프백이 아닌 주소로 변경하지 마세요.
- LTM Web UI(`mm web`)는 기본적으로 `127.0.0.1`에만 바인딩되며, `--trusted-origin <hostname>`으로 허용한 출처가 아니면 브라우저의 교차 출처(cross-origin) `/api/*` 요청(`GET`과 쓰기 모두)을 `403`으로 거부합니다.
- 취약점은 공개 이슈 대신 [GitHub 보안 권고](https://github.com/memtomem/memtomem/security/advisories/new) 또는 contact@dapada.co.kr로 제보해 주세요.

## 관련 문서

- [LTM 환경 변수](/ko/ltm/configuration/), [STM 환경 변수](/ko/stm/configuration/) — 프라이버시 관련 설정 전체
- [관련 기억 자동 표시](/ko/stm/surfacing/) — 검색어 보호와 관련성 검사
- [Context Gateway](/ko/ltm/context-gateway/) — 계층별 비밀값 차단
- [멀티 에이전트 협업](/ko/ltm/multi-agent/) — 공유할 때 민감 정보 차단
