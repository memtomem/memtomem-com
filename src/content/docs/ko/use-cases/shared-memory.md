---
title: Claude Code에서 정한 결정을 Codex에서 이어받기
description: 여러 AI 클라이언트를 쓰는 사용자를 위한 가상 결정 실습. 한 클라이언트가 저장한 결정을 다른 클라이언트의 새 세션이 같은 memtomem 저장소에서 찾습니다.
---

**대상:** Claude Code와 Codex처럼 AI 클라이언트를 둘 이상 쓰는 사용자. **형식:** 클라이언트마다 보내는 프롬프트. 노트북이나 샘플 프로젝트는 없습니다.

## 이런 상황에 사용합니다

오전에 Claude Code와 주문 큐 종료 방식을 정했습니다. 오후에는 Codex에서 같은 작업을 이어가는데, Codex는 그 대화를 모릅니다. 결정과 이유를 다시 설명하거나 붙여 넣어야 합니다.

두 클라이언트가 같은 memtomem 저장소에 연결되어 있으면, 한쪽에서 저장한 결정을 다른 쪽 새 세션이 검색으로 찾습니다. 클라이언트 사이에 직접 연결이 있는 것이 아니라, 둘 다 같은 저장소를 읽고 씁니다.

이 사례는 **합성 데이터 데모**입니다. 실제 고객 후기나 생산성 향상 측정 결과가 아닙니다.

## 직접 확인할 사용 흐름

1. [빠른 시작](/ko/guides/quickstart/)을 완료합니다.
2. [AI 클라이언트 연결](/ko/guides/connect-ai-client/)의 [Claude Code](/ko/guides/connect-ai-client/#claude-code) 절과 [Codex CLI](/ko/guides/connect-ai-client/#codex-cli) 절의 안내에 따라 각 클라이언트를 연결합니다.
3. 두 클라이언트에서 각각 `mem_status`를 호출하게 하고, 표시된 데이터베이스 경로가 터미널의 `mm status`와 같은지 확인합니다. 경로의 `~`는 각 프로세스의 홈 디렉터리를 뜻하므로, 홈을 풀어 쓴 실제 경로끼리 비교합니다. 다르면 아래 [같은 결정이 보이지 않을 때](#같은-결정이-보이지-않을-때)부터 점검합니다.
4. Claude Code에서 결정을 저장합니다.

   > Use the memtomem MCP tool mem_add to save this note with title "Queue drain decision": "Order-queue shutdown: drain the order queue for 120 seconds before stopping workers, using the switch QUEUE_DRAIN_WREN31. Reason: stopping workers mid-batch left orders half-charged during the September incident."

5. Codex에서 새 스레드를 열고 스위치 이름 없이 묻습니다.

   > Use the memtomem MCP tool mem_search with output_format="structured" to find how we decided to shut down the order queue. Show the decision, its reason, the switch name, and the chunk_id and source_file exactly as returned.

6. 답변에 `QUEUE_DRAIN_WREN31`, 이유, 원본 파일이 들어 있는지 확인합니다. 터미널에서 `mm search "order queue shutdown" --format json`을 실행해 `chunk_id`가 Codex가 보여 준 값과 같고, `source`가 Codex의 `source_file`과 같은 파일인지 비교합니다. macOS의 `/tmp`와 `/private/tmp`처럼 같은 파일이 다른 경로로 표시될 수 있습니다.
7. 방향을 바꿔 Codex에서 다른 결정을 저장하고, Claude Code의 새 세션에서 찾습니다.

## 같은 결정이 보이지 않을 때

- **데이터베이스 경로가 다르게 보임:** 클라이언트마다 서버를 띄우는 환경(`HOME`, `MEMTOMEM_*` 환경 변수, 설정 파일)이 다를 수 있습니다. [연결 전 확인](/ko/guides/connect-ai-client/#연결-전-확인)부터 점검합니다.
- **에이전트 세션의 기록:** 이름 있는 `agent_id`로 세션을 시작하면, 네임스페이스를 따로 지정하지 않은 `mem_add`는 기본적으로 `agent-runtime:<id>` 네임스페이스로 가고(예약된 `agent_id="default"`는 에이전트를 묶지 않음), 기본 `mem_search`는 이 네임스페이스를 읽지 않습니다. 다른 에이전트와 나누려면 `shared`(전역 공유 네임스페이스)로 복사합니다. 자세한 흐름은 [멀티 에이전트 협업](/ko/ltm/multi-agent/)에 있습니다.
- **Codex 비대화형 실행:** `codex exec`처럼 승인을 물을 수 없는 실행에서는 도구 승인이 필요한 MCP 호출이 거부됩니다. `config.toml`에서 사용할 도구마다 `[mcp_servers.memtomem.tools.<도구 이름>]` 아래에 `approval_mode = "approve"`를 둡니다.

## 성공 판단

- 한 클라이언트가 저장한 결정을 다른 클라이언트의 새 세션이 `mem_search`로 찾음
- 찾은 결과의 `chunk_id`와 원본 파일이 터미널 검색 결과와 같음
- 양방향 모두 같은 결과가 나옴

## 검증한 환경

Claude Code 2.1.331, Codex CLI 0.172.0, memtomem 0.7.13(`mm init --preset minimal`)으로 위 흐름을 양방향으로 실행했습니다. 두 클라이언트 모두 비대화형으로 실행했고(`claude -p`, `codex exec`), 플러그인이 아닌 수동 MCP 항목으로, 실제 저장소 대신 임시 저장소를 가리키는 memtomem 항목만 연결했습니다(`--strict-mcp-config`, `--ignore-user-config`). 저장은 모두 user 범위입니다.

- Claude Code의 `mem_add`가 저장한 결정은 CLI에서 chunk `bb684dc1-…`로 읽혔고, Codex의 새 세션이 `mem_search`로 같은 chunk ID와 원본 파일을 반환했습니다.
- Codex의 `mem_add`가 저장한 결정은 chunk `40beac60-…`로 읽혔고, Claude Code의 새 세션이 같은 chunk ID와 원본 파일을 반환했습니다.
- 도구별 `approval_mode`가 없을 때 `codex exec`의 `mem_search` 호출은 승인이 필요하다는 이유로 실행되지 않았습니다(`status: failed`).

이 데모는 동시 쓰기, 다른 컴퓨터와의 동기화, 프로젝트 단위 저장(`project_shared`, `project_local`) 공유, 자동 대화 수집을 입증하지 않습니다. Hermes Agent도 같은 저장소를 쓸 수 있으며, 매 턴 자동으로 불러오는 방법은 [Hermes Agent 기억 자동 불러오기](/ko/use-cases/hermes-agent/)에 있습니다. 진행이 막힌 단계는 [문제 해결](/ko/guides/troubleshooting/)에서 확인하세요.

**다음:** [세션을 넘나드는 기억](/ko/ltm/memory-persistence/) 또는 [멀티 에이전트 협업](/ko/ltm/multi-agent/).
