---
title: 새 세션에서도 프로젝트 결정 이어가기
description: 코딩 에이전트 사용자를 위한 가상 프로젝트 실습. 결정을 저장하고 새 세션에서 이유와 출처를 다시 찾습니다.
---

코딩 에이전트를 사용하는 분을 위한 실습입니다. Python 노트북 없이 작은 예제 프로젝트와 복사해 쓸 수 있는 프롬프트로 진행합니다.

<a id="first-handoff"></a>

## Claude Code에서 저장하고 Codex에서 이어받기

결제 재시도 횟수를 두 번으로 제한했습니다. 테스트 두 개는 통과했고 세 번째 재시도를 막는 검증이 남았습니다. 이 상황을 [설치 없이 체험](/ko/ltm/#handoff)하거나 아래 순서로 직접 확인해 보세요.

먼저 [두 도구에 플러그인을 연결](/ko/guides/connect-ai-client/)하고 [프로젝트 설정](/ko/ltm/project-workflows/#시작하기-전에)을 마치세요. 같은 Git 작업 트리에서 두 도구의 `mem_status`가 같은 데이터베이스를 가리켜야 합니다.

1. **저장** · Claude Code에서 실제 변경과 테스트 결과를 확인한 뒤 `/memtomem:handoff save to codex-cli`를 실행합니다. 반환된 `handoff_id` 전체를 보관하세요.
2. **확인** · 새 Codex CLI 세션에서 `$memtomem:memtomem-brief`로 최근 결정과 인계 ID를 읽습니다. 저장한 ID를 확인한 뒤 다음 단계로 진행하세요.
3. **이어받기** · `$memtomem:memtomem-handoff resume <handoff-id>`의 꺾쇠 부분을 저장한 UUID로 바꿉니다. 커밋, 변경 파일, 검증 결과와 다음 작업을 대조하세요. 차이가 있으면 먼저 원인을 확인합니다.
4. **지식 축적** · 남은 테스트를 추가하고 검증·커밋한 뒤 `$memtomem:memtomem-harvest`를 실행합니다. 다음 세션에 남길 결정과 근거가 저장됐는지 확인하세요.

다음 세션에서 `$memtomem:memtomem-brief retry`로 관련 결정을 찾아보세요. 예를 들어 “세 번째 재시도는 제한 시간 5초를 넘긴다”는 근거를 다시 확인할 수 있습니다. [도구별 명령 복사](/ko/ltm/project-workflows/#agent-commands)

다음 샘플은 플러그인 없이 저장과 검색을 따로 연습하는 방법입니다.

## 이런 상황에 사용합니다

어제 재시도 정책을 결정했지만, 새 대화를 시작하면 선택한 이유를 다시 설명해야 합니다. 항상 지켜야 할 규칙은 여전히 `AGENTS.md`나 `CLAUDE.md`에 둡니다. memtomem을 사용해 결정과 근거를 직접 저장하고 나중에 다시 찾을 수 있습니다.

이 사례는 **합성 데이터 데모**입니다. 실제 고객 후기나 생산성 향상 측정 결과가 아닙니다.

## 직접 확인할 사용 흐름

샘플 프로젝트는 단계적으로 배포하는 동안 기존 인증 콜백(callback)을 유지하며, 호환성을 유지하는 이유와 롤백 플래그, 재시도 설정은 ADR에 기록해 두었습니다.

1. [빠른 시작](/ko/guides/quickstart/)과 [AI 클라이언트 연결](/ko/guides/connect-ai-client/)을 완료합니다.
2. 예제의 재시도 정책과 그 정책을 선택한 이유를 직접 저장합니다.
3. 실제로 새 세션을 열고 기억 검색을 요청합니다.
4. 반환된 결정·이유·원본 경로가 모두 포함되는지 확인합니다.

전체 저장·재시작·검색 절차는 [세션을 넘나드는 기억](/ko/ltm/memory-persistence/)을 참고하세요. Claude Code와 Codex에서는 예시 지시문을 복사해 사용할 수 있습니다. 다른 클라이언트에서는 `mem_add`와 `mem_search` 호출을 직접 요청할 수 있습니다.

## 샘플 실행

[샘플 프로젝트와 한국어 실행 안내 열기](https://github.com/memtomem/memtomem/tree/v0.8.1/examples/onboarding/retry-policy)

격리된 `demo.py`는 빈 저장소, 결정 저장, 출처 있는 ADR 검색, 정리를 검증합니다. API 키·임베딩 모델이 필요하지 않고, 클라이언트를 등록하지 않으며, 평소 사용하는 기억 저장소를 변경하지 않습니다. 최초 패키지 설치에는 인터넷이 필요합니다.

성공하면 다음 네 줄이 출력됩니다.

```text
PASS empty-store
PASS decision-round-trip
PASS adr-source
PASS fixture-preserved-and-state-cleaned
```

여기서는 CLI를 다시 시작한 뒤에도 기록이 남아 있는지 확인합니다. **AI 클라이언트가 새 세션에서 기억 도구를 호출하는지는 별도로 확인해야 합니다.**

## 다음 활용: 코드를 바꾸기 전에 ADR 확인

샘플 폴더에서 실행합니다.

```bash
mm index docs/auth-callback-adr.md
mm search "legacy callback" --format context
```

이어서 코딩 에이전트에 다음과 같이 요청합니다.

> 코드는 아직 수정하지 마세요. memtomem에서 "legacy callback"을 검색하세요.
> 호환성 유지 이유, rollback flag, 원본 경로를 보여 주세요.
> 그 근거를 확인한 다음에만 변경안을 제안하세요.

`/api/auth/legacy-callback`, 오래된 클라이언트 호환성, `AUTH_CALLBACK_V2_ENABLED`가 확인되어야 합니다. 샘플의 표준 라이브러리 테스트가 통과해도 실제 서비스의 안전성을 인증하는 것은 아닙니다.

## 성공 판단

- 새 세션에서 실제 기억 도구를 호출함
- 그럴듯한 답변뿐 아니라 저장한 이유와 출처를 찾음
- 명시적으로 인덱싱한 ADR을 다시 찾음
- 두 클라이언트를 비교한다면 같은 저장소와 호환되는 프로젝트 문맥을 확인함

이 데모는 자동 대화 수집·다른 컴퓨터와의 동기화·코딩 오류 감소율을 입증하지 않습니다. 코딩 에이전트 자체의 구독·인증은 API 키 없이 동작하는 CLI 샘플과 별개입니다. 진행이 막힌 단계는 [문제 해결](/ko/guides/troubleshooting/)에서 확인하세요.

**다음:** [기존 자료 인덱싱](/ko/ltm/index-and-import/), [LangGraph 활용](/ko/use-cases/langgraph/) 또는 [Hermes Agent 기억 자동 불러오기](/ko/use-cases/hermes-agent/).
