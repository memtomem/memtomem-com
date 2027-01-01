---
title: 하이브리드 검색
description: BM25 키워드 검색과 벡터 검색을 RRF로 결합하는 방식과 조정 방법.
---

> 처음이라면 [세션을 넘나드는 기억](/ko/ltm/memory-persistence/)에서 기억을 저장하고 다시 찾는 과정부터 확인하세요.

memtomem은 키워드 검색과 의미 기반 검색을 함께 사용합니다. 정확한 용어와 뜻이 비슷한 표현을 모두 찾을 수 있습니다.

<a id="왜-두-방식을-함께-사용하는가"></a>
## 두 검색 방식을 결합하는 이유

키워드 검색은 `mem_search`, `FastAPI` 같은 고유 명칭을 정확히 찾습니다. 벡터 모델은 이런 짧은 이름을 놓칠 수 있습니다. 반대로 의미 기반 검색은 "배포 방법"과 "deployment checklist"처럼 표현이 달라도 뜻이 비슷한 문서를 찾습니다. 두 결과의 순위를 합치면 각 방식의 장점을 함께 활용할 수 있습니다.

## 검색 아키텍처

임베딩을 켜면 BM25 검색과 벡터 검색을 동시에 실행하고 두 결과의 순위를 RRF로 합칩니다. `embedding.provider=none`이면 Minimal 설정처럼 키워드로만 검색합니다.

<figure class="flow-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 542" role="img" aria-labelledby="search-flow-title search-flow-desc">
<title id="search-flow-title">memtomem 검색 결과의 순위가 정해지는 과정</title>
<desc id="search-flow-desc">mem_search나 mm search로 검색하면 BM25 키워드 검색과 벡터 검색을 동시에 실행하고 RRF로 두 결과의 순위를 합칩니다. 리랭킹을 켰다면 이 단계에서 크로스 인코더로 순위를 다시 매깁니다. 기본 설정에서는 리랭킹을 사용하지 않습니다. 소스 필터는 두 검색기 모두에서 적용합니다. BM25는 후보 개수 제한 전에, 벡터 검색은 최근접 이웃 후보 안에서 적용합니다. 리랭킹 뒤에는 소스 필터를 한 번 더 확인하고 시간 유효성 필터를 적용한 다음 상위 결과를 반환합니다. 기본 개수는 10개입니다. embedding.provider=none이면 BM25만 실행합니다.</desc>
<defs><marker id="search-flow-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fd-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
<rect class="fd-box" x="140" y="16" width="200" height="48" rx="8"/>
<text class="fd-title" x="240" y="38" text-anchor="middle">검색어</text>
<text class="fd-note" x="240" y="56" text-anchor="middle">mem_search · mm search</text>
<path class="fd-arrow" d="M 240 64 V 84 H 130 V 104" marker-end="url(#search-flow-head)"/>
<path class="fd-arrow" d="M 240 84 H 350 V 104" marker-end="url(#search-flow-head)"/>
<rect class="fd-stage" x="30" y="106" width="200" height="72" rx="8"/>
<text class="fd-title" x="130" y="132" text-anchor="middle">BM25</text>
<text class="fd-note" x="130" y="152" text-anchor="middle">SQLite FTS5</text>
<text class="fd-note" x="130" y="169" text-anchor="middle">정확한 용어</text>
<rect class="fd-stage" x="250" y="106" width="200" height="72" rx="8"/>
<text class="fd-title" x="350" y="132" text-anchor="middle">벡터 검색</text>
<text class="fd-note" x="350" y="152" text-anchor="middle">sqlite-vec</text>
<text class="fd-note" x="350" y="169" text-anchor="middle">비슷한 의미</text>
<path class="fd-arrow" d="M 130 178 V 196 H 240 V 214" marker-end="url(#search-flow-head)"/>
<path class="fd-arrow" d="M 350 178 V 196 H 240"/>
<rect class="fd-box" x="140" y="216" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="239" text-anchor="middle">RRF 결합</text>
<text class="fd-note" x="240" y="258" text-anchor="middle">하나의 순위 · k = 60</text>
<path class="fd-arrow" d="M 240 268 V 300" marker-end="url(#search-flow-head)"/>
<rect class="fd-optional" x="140" y="302" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="325" text-anchor="middle">리랭크</text>
<text class="fd-note" x="240" y="344" text-anchor="middle">선택 · 기본값 꺼짐</text>
<path class="fd-arrow" d="M 240 354 V 386" marker-end="url(#search-flow-head)"/>
<rect class="fd-box" x="140" y="388" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="411" text-anchor="middle">필터</text>
<text class="fd-note" x="240" y="430" text-anchor="middle">소스 재확인 · 시간 유효성</text>
<path class="fd-arrow" d="M 240 440 V 472" marker-end="url(#search-flow-head)"/>
<rect class="fd-mem" x="140" y="474" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="497" text-anchor="middle">결과</text>
<text class="fd-note" x="240" y="516" text-anchor="middle">top_k, 기본값 10</text>
</svg>
<figcaption>기본 검색 경로입니다. 소스 필터는 두 검색기 안에서 적용하고 리랭킹 뒤에 한 번 더 확인합니다. <code>embedding.provider=none</code>이면(minimal 프리셋 포함) BM25만 실행합니다.</figcaption>
</figure>

| 검색 엔진 | 기반 | 강점 |
|---|---|---|
| **BM25** | SQLite FTS5 | 정확한 키워드/용어 매칭. "FastAPI", "mem_search" 같은 고유 명칭에 강함. 기본 `unicode61` 토크나이저에서는 0.8.1 이상이 인덱싱한 일본어·중국어 텍스트 안의 단어도 찾음 |
| **벡터 검색** | sqlite-vec + ONNX/Ollama/OpenAI 임베딩 | 의미가 비슷한 표현 검색. "배포 방법"으로 "deployment checklist"를 찾을 수 있음 |
| **RRF 결합** | Reciprocal Rank Fusion | 두 검색 결과의 순위를 합쳐 최종 순위 계산 |

BM25 경로 보조 검색은 확장자를 뺀 파일명만 인덱싱하므로(`octopus`로 `octopus.md` 검색), 메모리 디렉터리 아래의 하위 폴더 이름은 그 안의 파일과 매칭되지 않습니다. 기존 데이터베이스는 0.7.9에서 처음 열 때 이 필드를 한 번 다시 생성합니다. 다만 같은 데이터베이스에 0.7.8 이하 버전이 나중에 파일을 쓰거나 옮기면, `mm index <memory dir> --force` 또는 FTS 재구축을 실행하기 전까지 해당 행에는 이전의 전체 경로 매칭이 다시 적용됩니다.

벡터 검색에 실패해도(예: 임베딩 서버에 연결할 수 없는 경우) 남은 결과는 반환되며, 결과가 있으면 `semantic search failed for this query — results may be incomplete` 안내가 함께 표시됩니다. `mem_search`의 compact 출력 끝, structured 출력의 `hints` 배열, `mm search`의 stderr, `mem_ask`의 근거 프롬프트에 나타납니다. 세션 요약 보조 검색을 통해 일부 벡터 결과가 포함될 수 있으므로, 반환된 결과가 키워드 검색만으로 구성되었다는 의미는 아닙니다. 임베딩 불일치로 벡터 검색을 건너뛴 경우에는 해결 방법을 담은 별도 안내가 표시되고, 결과가 없을 때의 응답은 바뀌지 않습니다.

## 리랭커 풀 튜닝

검색 결과를 관련성 순으로 다시 정렬해 정확도를 높이는 **리랭킹** 단계의 고급 설정입니다. 기본값으로도 충분히 동작하므로, 결과 품질을 세밀하게 조정할 때만 참고하세요.

리랭킹을 활성화하면 후보 수는 `max(response_top_k, min_pool, min(max_pool, int(oversample * response_top_k)))`로 계산합니다. 기본값(oversample `2.0`, min_pool `20`, max_pool `200`)에서 `top_k=10`이면 후보 20개를 선택합니다. `top_k`가 커지면 후보 수도 함께 늘어납니다. 후보 수는 요청한 `top_k`보다 작아지지 않으므로, `max_pool` 때문에 응답이 요청보다 짧아지지 않습니다. 다만 응답에는 일치하는 후보 수만큼만 결과가 담깁니다. 기본 모델처럼 영어 전용으로 알려진 모델은 다른 문자로 쓴 단어가 있는 검색어에 적용하지 않습니다(0.8.1).

| 키 | 환경 변수 | 기본값 | 비고 |
|---|---|---|---|
| `rerank.oversample` | `MEMTOMEM_RERANK__OVERSAMPLE` | `2.0` | `response_top_k` 대비 풀 배수 |
| `rerank.min_pool` | `MEMTOMEM_RERANK__MIN_POOL` | `20` | 하한선 — 리랭커가 받는 후보 수의 최소값 |
| `rerank.max_pool` | `MEMTOMEM_RERANK__MAX_POOL` | `200` | oversample로 늘린 후보 수의 상한. `top_k`나 `min_pool`이 더 크면 그 값이 우선 |

`mem_config`와 Web UI 설정은 이 키들과 `rerank.enabled`를 실행 중인 프로세스에 바로 적용합니다. `mm config set`(예: `mm config set rerank.oversample 3.0`)은 값을 저장하지만, 실행 중인 MCP 서버는 다시 시작할 때까지 기존 값을 유지합니다. 이 방법으로 Cohere 리랭킹을 끄면, 서버를 다시 시작하기 전까지 검색어와 후보 텍스트가 Cohere로 계속 전송될 수 있습니다. 리랭커 모델을 비롯한 나머지 `rerank.*` 설정은 [설정 레퍼런스](/ko/ltm/configuration/)를 참고하세요.

## 시맨틱 청킹

인덱싱할 때 문서 구조에 맞춰 내용을 분할하고, 너무 짧은 섹션은 서로 병합합니다.

| 청커 | 대상 | 동작 |
|---|---|---|
| **Markdown** | `.md` 파일 | 헤딩 레벨 기준 분할, 계층 구조 보존 |
| **구조화 데이터** | `.json`, `.yaml`, `.yml`, `.toml` 파일 | 최상위 키 기준 분할, 설정에서 recursive(재귀) 모드 사용 가능 |
| **코드** | Python, JavaScript, TypeScript, Go, Rust, Java, C, C++, C#, Kotlin, Swift, Ruby, 셸 파일 | `code` extra 설치 시 함수·클래스 단위로 분할하고, 없으면 빈 줄과 줄 수를 기준으로 분할 |

너무 짧은 섹션은 `indexing.target_chunk_tokens`(기본값 `384`) 범위 안에서 같은 수준의 인접 섹션과 병합합니다. 이렇게 하면 검색 결과에서 짧은 섹션의 앞뒤 맥락도 읽을 수 있습니다. `target_chunk_tokens=0`으로 설정하면 병합하지 않고 모든 짧은 섹션을 별도 청크로 유지합니다.

디렉터리를 인덱싱할 때는 [`indexing.supported_extensions`](/ko/ltm/configuration/)에 있는 확장자만 포함하고 나머지는 건너뜁니다. 전용 청킹 방식이 없는 텍스트 형식을 목록에 추가하면 빈 줄과 줄 수를 기준으로 분할합니다.

## 증분 인덱싱

전체를 다시 인덱싱하지 않고 변경된 부분만 갱신합니다.

1. 각 청크의 **SHA-256 해시**를 저장합니다.
2. 다시 인덱싱할 때 해시를 비교해 변경된 부분만 탐지합니다.
3. 변경된 청크만 다시 임베딩해 인덱스를 갱신합니다.

대규모 문서 모음에서도 인덱싱 비용을 최소화합니다.

## 검색 범위와 유지보수

네임스페이스를 지정하면 검색 범위를 좁힐 수 있습니다. 폴더 이름으로 네임스페이스를 지정하는 기능은 기본적으로 비활성화되어 있습니다(`namespace.enable_auto_ns=false`). 네임스페이스나 경로 규칙을 직접 지정하거나 이 기능을 활성화해야 합니다. AI 도구 전용 네임스페이스는 범위를 지정하지 않은 기본 검색에서 제외됩니다. 자세한 내용은 [멀티 에이전트](/ko/ltm/multi-agent/)를 참고하세요.

구조화 검색 응답은 현재 `score_scale`(`rrf`, `bm25`, `dense`, `none`, `rerank`)을 표시합니다. 서로 다른 척도에 고정 임계값 하나를 일괄 적용하면 안 되며, STM 같은 클라이언트는 이 메타데이터로 척도별 필터를 적용하거나 일시 중지합니다.

`mem_search`의 구조화된 응답에는 결과가 없을 때를 포함해 항상 최상위 `recorded` 키가 있습니다. 기본 기록 모드로 실행하면 `true`, `record=false`로 실행하면 `false`입니다. 이 값은 적용된 모드를 나타냅니다.

실제로 기록을 남겼는지는 이 값만으로 알 수 없습니다. compact와 verbose 출력은 바뀌지 않으며, 0.6.8 이전 서버는 이 키를 보내지 않습니다. 응답을 기다릴 수 있는 시간이 짧다면 `deadline_ms`(밀리초 단위의 양의 정수)를 지정해 서버 측 처리 시간을 제한할 수 있습니다.

0.8.1부터 compact와 verbose 출력은 결과마다 500자 대신 최대 2,000자를 표시합니다. 더 긴 결과의 끝에는 나머지를 읽는 호출 방법이 표시됩니다.

유사한 중복 찾기, 시간 감쇠, 접근 빈도·중요도·엔티티 가중, MMR 다양성 리랭킹(시간 감쇠와 점수 가중 뒤에 실행), TTL 만료, 자동 태깅 설정은 [설정 레퍼런스](/ko/ltm/configuration/)에서 확인할 수 있습니다.

<a id="retrieval-benchmark-v2"></a>
## 검색 벤치마크 v2

현재 평가용 데이터셋(holdout)은 검색어별 정답 문서 표시(qrel)와 고정된 문서·검색어 해시를 사용합니다. 영어·한국어·교차 언어 검색어 120개를 평가하며, 기존 48개 파일·192개 청크·100개 검색어 회귀 검사도 함께 유지합니다.

단계별 k값 비교 실험(staged k-sweep) 1회 측정 결과를 바탕으로 제품 기본값(`top_k=10`, BM25/dense 후보 `50/50`, 결합 계수 `rrf_k=60`, 리랭커 비활성)을 유지했습니다. `top_k=5`와 후보 100 조합은 추가 검증이 필요한 후보이며, 기본값을 변경하기 전에는 5회·10회 반복 측정이 필요합니다.

## 필터 적용 범위

프로젝트 범위는 검색 단계에서 적용합니다. 태그 필터는 BM25/recall SQL에 적용하지만, 벡터 검색은 제한된 최근접 이웃 후보를 구한 뒤 태그를 확인하므로 후보 밖의 희소 태그 항목을 놓칠 수 있습니다. BM25에서도 태그가 맞는 청크가 검색어와 같은 단어를 포함해야 합니다. 태그 문자열 자체는 FTS에 인덱싱되지 않습니다.

소스 부분 문자열·glob 필터는 두 검색기 안에서 적용하고, 리랭킹 뒤에 한 번 더 확인합니다. BM25는 SQL에서 후보 개수 제한 전에 적용하지만, 벡터 검색은 제한된 최근접 이웃 후보 안에서 확인하므로 태그와 마찬가지로 후보 밖의 일치하는 소스가 드문 항목을 놓칠 수 있습니다. 시간 유효성 필터는 리랭킹 뒤에 적용합니다. 모든 필터를 동일한 SQL 사전 필터로 취급하거나 필터 적용 후에도 항상 `top_k`개를 보장한다고 가정하지 마세요.
