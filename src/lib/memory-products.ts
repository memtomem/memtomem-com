import type { Locale } from './landing';

export type Product = 'ltm' | 'stm';

export function memoryCopy(locale: Locale, product: Product) {
	const t = (en: string, ko: string) => locale === 'ko' ? ko : en;
	const ltm = product === 'ltm';
	const decisions = [
		{
			label: t('Retries', '재시도'),
			question: t('Why limit retries to two?', '재시도를 두 번으로 제한한 이유는?'),
			answer: t('A third retry pushed checkout past the five-second timeout. Retry twice, then show the order status.', '세 번째 재시도에서 결제 제한 시간 5초를 넘겼습니다. 두 번까지 시도한 뒤 주문 상태를 표시합니다.'),
			source: 'decisions/checkout.md',
		},
		{
			label: t('Cache', '캐시'),
			question: t('How long can we cache prices?', '가격을 얼마나 오래 캐시해도 될까?'),
			answer: t('Use a 30-second cache. The previous five-minute window kept expired discounts on screen.', '30초만 캐시합니다. 기존 5분 설정에서는 할인이 끝난 뒤에도 이전 가격이 보였습니다.'),
			source: 'decisions/pricing.md',
		},
		{
			label: t('Release', '배포'),
			question: t('When can we switch traffic?', '언제 트래픽을 전환해도 될까?'),
			answer: t('Verify login and checkout on the new version first. The last release passed health checks but broke sign-in.', '새 버전에서 로그인과 결제를 먼저 확인합니다. 지난 배포에서는 상태 검사를 통과했지만 로그인에 실패했습니다.'),
			source: 'decisions/release.md',
		},
	];
	const sections = [
		{ label: t('Prepare', '준비'), body: t('Record the current version and export the routing table. Verify that the previous build is available.', '현재 버전을 기록하고 라우팅 표를 내보냅니다. 이전 빌드를 사용할 수 있는지 확인합니다.') },
		{ label: t('Verify', '검증'), body: t('Sign in with a test account. Place a test order and check that the order number appears in the activity log.', '테스트 계정으로 로그인합니다. 시험 주문을 넣고 활동 로그에 주문 번호가 나타나는지 확인합니다.') },
		{ label: t('Rollback', '복구'), body: t('Restore the previous build, repeat the login check and confirm that the test order is still visible.', '이전 빌드를 복원하고 다시 로그인한 뒤 시험 주문이 그대로 보이는지 확인합니다.') },
	];
	return {
		decisions, sections,
		title: ltm ? t('Pick up where your last session ended', '지난 대화에서 내린 결정, 다음 세션에서 이어가세요') : t('Give your agent the section it needs', '긴 도구 응답에서 필요한 부분만 전달하세요'),
		description: ltm ? t('LTM gives AI agents long-term memory. Save a decision once and retrieve its reasoning and source from another session or connected client.', 'LTM은 AI 에이전트의 장기 기억입니다. 결정을 한 번 기록하면 새 세션이나 다른 연결된 클라이언트에서 근거와 출처까지 다시 찾을 수 있습니다.') : t('STM is a short-term memory proxy for MCP. It can turn a long tool response into a contents list so your agent can fetch a specific section.', 'STM은 AI 에이전트와 MCP 서버 사이에서 단기 기억을 관리합니다. 긴 도구 응답을 목차로 바꾸고 에이전트가 요청한 부분만 가져올 수 있습니다.'),
		preview: ltm ? t('Recall a decision', '이전 결정 찾기') : t('Compare responses', '응답 비교하기'),
		prompt: ltm ? t('New session · Choose a question', '새 세션 · 궁금한 주제를 선택하세요') : t('Release runbook · Select a section', '배포 매뉴얼 · 필요한 항목을 선택하세요'),
		note: ltm ? t('These decisions are sample records. Your agent must save or index information before it can recall it.', '미리 저장한 합성 기록으로 구성한 예시입니다. 실제로는 먼저 기록하거나 인덱싱한 정보만 찾을 수 있습니다.') : t('Counts include the contents list and the selected section. This text example excludes protocol overhead and does not measure tokens.', '합성 예시의 목차와 선택한 본문 글자 수를 합산했습니다. 통신 부가 정보는 제외했으며 토큰 수와는 다릅니다.'),
		setup: ltm ? t('Save and find your first memory', '첫 기억을 저장하고 검색하기') : t('Compare both paths on your machine', '내 컴퓨터에서 두 경로 비교하기'),
		setupNote: ltm ? t('With uv and Python 3.12, try keyword search in a fresh local store. Connect an AI client separately when you are ready.', 'uv와 Python 3.12로 새 로컬 저장소에서 키워드 검색을 시험합니다. AI 클라이언트 연결은 별도 단계입니다.') : t('After installation, mms try runs a bundled example locally without LTM or client registration. Only MCP calls routed through STM use the proxy.', '설치 후 mms try로 내장 예시를 실행합니다. LTM이나 클라이언트 등록은 필요 없습니다. 실제 사용 시 STM을 경유하는 MCP 호출에만 적용됩니다.'),
		guide: ltm ? t('Quick start', '빠른 시작') : t('Connect an MCP server', 'MCP 서버 연결'),
		scenario: ltm ? t('Recall a coding decision', '코딩 에이전트로 결정 찾기') : t('Read a long tool response', '긴 도구 응답 다루기'),
		next: ltm ? t('Connect an AI client', 'AI 클라이언트 연결') : t('Choose a compression strategy', '압축 방식 선택'),
		t,
	};
}
