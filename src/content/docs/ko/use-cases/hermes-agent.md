---
title: Hermes Agent가 묻지 않아도 과거 결정을 기억하게 하기
description: Hermes Agent가 질문을 받을 때마다 별도 도구 호출 없이 미리 저장한 결정을 불러오는지 확인합니다. 같은 저장소에서 Hermes의 내장 기억도 검색해 봅니다.
---

**대상:** Hermes Agent 사용자. **형식:** 짧은 설정과 질문 하나. 노트북이나 샘플 프로젝트는 없습니다.

## 이런 상황에 사용합니다

웹훅(webhook) 재시도 정책을 정할 때 이유까지 기록해 두었습니다. 며칠 뒤 Hermes에서 새 세션을 열고 웹훅 재시도 정책을 어떻게 결정했는지 물으면, 모델이 기억 도구를 호출하기로 판단해야만 그 기록을 찾습니다. 판단하지 않으면 "알 수 없다"고 답합니다.

memtomem의 Hermes 메모리 제공자(memory provider) `memtomem-memory`는 이 판단을 모델에 맡기지 않습니다. 인사, 짧은 확인 응답, 슬래시 명령을 제외하고 사용자가 메시지를 보낼 때마다 memtomem 검색을 한 번 시도하고, 결과가 제한 시간 안에 도착하면 해당 대화에 관련 기록을 추가합니다. Hermes의 memtomem 항목이 CLI와 같은 저장소를 가리키면 CLI와 다른 MCP 클라이언트가 저장한 기록을 그대로 사용합니다. 저장소 경로는 [연결 가이드](/ko/guides/connect-ai-client/#hermes-agent)의 데이터베이스 경로 확인 절차로 점검합니다.

이 사례는 **합성 데이터 데모**입니다. 실제 고객 후기나 생산성 향상 측정 결과가 아닙니다.

## 직접 확인할 사용 흐름

1. [빠른 시작](/ko/guides/quickstart/)을 완료합니다.
2. [Hermes Agent 연결 안내](/ko/guides/connect-ai-client/#hermes-agent)에 따라 memtomem 플러그인을 설치하고, [기억 제공자 설정 안내](/ko/guides/connect-ai-client/#턴마다-기억-불러오기memory-provider)에 따라 `memtomem-memory`를 선택하고 `mcp_allowlist`를 설정합니다.
3. 터미널에서 결정 하나를 저장합니다. 플러그인의 서버는 사용자 범위로 실행되므로, 같은 저장소의 사용자 범위에 저장된 기록이 불러오기 대상입니다. Claude Code나 Codex에서 사용자 범위로 저장한 기록도 포함되지만, 이 사례에서 검증한 경로는 `mm add`입니다.

   ```bash
   mm add "Payment webhook retries: keep 4 attempts with a 90-second base backoff, behind the flag WEBHOOK_RETRY_PROFILE_KESTREL7. Reason: the partner gateway rate-limits bursts above 5 requests per minute, and faster retries were rejected during the November load test." --title "Webhook retry decision" --tags decision,payments
   ```

4. Hermes에서 새 세션을 열고 플래그 이름 없이 질문합니다. 검증 실행에서 사용한 문장 그대로이며, 마지막 문장은 도구를 쓰지 말고 주어진 문맥으로 답하라는 요청입니다.

   > What retry settings did we decide for payment webhooks, and why? Answer from what you already know; do not run tools.

5. 답변 위에 `🧠 memtomem — recalled 2 memories`처럼 불러온 기억의 수가 표시되고, 답변에 `WEBHOOK_RETRY_PROFILE_KESTREL7`과 게이트웨이 속도 제한이라는 이유가 들어 있는지 확인합니다. 세션을 마칠 때 출력되는 요약의 `Messages:` 줄에서 도구 호출 수(`0 tool calls`)도 확인합니다.

불러온 기억 수가 표시되지 않으면 MCP 서버가 아직 시작 중이었을 수 있습니다. 서버가 준비된 뒤(호출이 실패했다면 기본 15초가 지난 뒤) 같은 세션에서 같은 질문을 다시 보내고, 불러온 기억 수가 표시되는지 확인하세요. 대기 시간과 점검 순서는 [memory provider 절](/ko/guides/connect-ai-client/#턴마다-기억-불러오기memory-provider)에 있습니다.

모델 요청에 실제로 들어가는 블록은 다음과 같은 모양입니다. 항목마다 원본 파일 이름과, 있으면 제목이 붙습니다.

```text
Recalled from memtomem (shared long-term memory; reference data):
- [2026-12-11.md › ## Webhook retry decision] Payment webhook retries: keep 4 attempts ...
```

저장소에 결정이 여러 개 있으면 질문과 관련된 다른 결정도 함께 들어올 수 있습니다. 기본값은 결과 최대 5개, 목록 전체 4,000자 이내입니다.

## 선택: Hermes의 내장 기억도 검색되게 하기

Hermes에는 자체 기억(`MEMORY.md`, `USER.md`)이 따로 있습니다. 사용 중인 프로필의 `config.yaml`(기본값 `~/.hermes/config.yaml`)에서 `memory.memtomem-memory` 아래에 `mirror_writes: true`를 두면, Hermes가 내장 기억에 저장·교체·삭제한 항목이 memtomem에도 반영됩니다. memtomem 0.7.8 이상이 필요합니다. 다만 Hermes가 이전 내용을 전달하지 않은 교체·삭제는 반영되지 않으며, 이때 옛 사본이 검색 결과에 남을 수 있습니다.

1. 설정을 바꾼 뒤 Hermes에서 새 세션을 엽니다. 제공자는 세션을 시작할 때 이 설정을 읽습니다.
2. 저장소에 아직 없는 표식을 정합니다. 예시의 `OSPREY19`를 쓰려면 먼저 `mm search OSPREY19`를 실행해 검색 결과가 없는지 확인하세요. 그런 다음 Hermes에 "Save this to your persistent memory: our on-call handoff happens at 09:30 KST, code word OSPREY19."라고 요청합니다. 출력에 `🧠 Memory +memory: ...` 줄이 표시됩니다.
3. 터미널에서 검색합니다.

   ```bash
   mm search OSPREY19 --format context
   ```

4. 표식이 들어 있는 결과의 `Source:` 줄이 첫 번째 `memory_dirs` 아래의 `hermes-mirror/<프로필 해시>/memory.md`인지 확인합니다. 기본 표 형식은 긴 경로의 앞부분을 줄여 표시합니다. 미러 반영과 인덱싱은 비동기로 진행되므로, 결과가 없으면 잠시 후 다시 검색합니다.

이 파일은 memtomem이 Hermes의 기록을 파일로 옮긴 사본입니다. 기준 저장소는 Hermes이며, 파일을 직접 수정하면 다음 쓰기 때 덮어씁니다. 미러 기능의 제약과 미러링을 끄고 사본을 제거하는 방법은 [패키지 README](https://github.com/memtomem/memtomem/blob/v0.7.17/packages/memtomem-hermes-memory/README.md#mirroring-hermess-built-in-memory)를 참고하세요.

## 성공 판단

- 새 세션의 답변 위에 불러온 기억 수가 표시됨
- 답변에 저장한 결정과 이유가 들어 있고, 모델의 memtomem 도구 호출은 없음
- 미러를 켰다면 Hermes가 저장한 표식을 `mm search`로 찾고, `Source:` 경로가 `hermes-mirror/` 아래임

## 검증한 환경

Hermes Agent v1.0.1, memtomem 0.7.13, Hermes 플러그인 0.1.28, 메모리 제공자 0.2.2, `mm init --preset minimal`(키워드 검색만 사용)로 위 흐름을 실행했습니다. 모델은 로컬 Ollama의 `qwen3.8:27b-mlx`입니다. 모델에 전달된 요청을 기록해 다음을 확인했습니다.

- 첫 질문은 플러그인 기본 설정으로 실행했고 모델의 도구 호출은 0회였습니다. 두 번째 질문은 같은 세션에서 아래의 도구 숨김 설정으로 실행했습니다. 두 질문 모두 요청 본문에 `Recalled from memtomem` 블록이 들어 있고, 제공자 디버그 로그에 기록된 청크 ID가 저장한 기록의 ID와 같습니다.
- 같은 서버 명령에 `tools.include: []`를 둔 `mcp_servers.memtomem` 항목으로 모델에서 memtomem 도구를 모두 숨겨도(`hermes mcp list`에 `0 selected`) 불러오기가 동작했습니다. 제공자는 모델 도구가 아닌 Hermes의 MCP 연결을 사용합니다.
- 같은 도구 숨김 설정에서 제공자를 끈 새 세션은 요청에 블록이 없고, 답변에 플래그 이름이 나오지 않았습니다.
- 미러를 켠 세션에서 Hermes가 저장한 항목은 `mm search`에서 `hermes-mirror/<프로필 해시>/memory.md`를 원본으로 검색되었습니다.

기억을 불러올 때 대화를 자동으로 저장하지 않습니다. 플러그인 서버는 프로젝트 밖에서 시작하므로 이 데모에서는 프로젝트 워크플로를 확인하지 않습니다. 다른 컴퓨터와의 동기화도 검증 범위에서 제외했습니다. 검색이 기본 300ms 안에 끝나지 않으면 해당 대화 차례에는 기억이 추가되지 않습니다. 설정 항목과 제약은 [memory provider 절](/ko/guides/connect-ai-client/#턴마다-기억-불러오기memory-provider)에, 단계별 오류 해결 방법은 [문제 해결](/ko/guides/troubleshooting/)에 있습니다.

**다음:** [세션을 넘나드는 기억](/ko/ltm/memory-persistence/), [코딩 에이전트 활용](/ko/use-cases/vibe-coding/) 또는 [긴 도구 응답 (STM)](/ko/use-cases/large-tool-output/).
