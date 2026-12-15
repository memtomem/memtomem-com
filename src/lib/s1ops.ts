import type { Locale } from './landing';

export const productCopy = (locale: Locale) => locale === 'ko' ? {
	title: 's1ops · AI 판단 품질 분석',
	headline: '어떤 문의를 AI에 맡길까요?',
	description: 's1ops로 AI의 판단을 기록하고, 자동 처리 오류와 사람이 검토할 업무량을 비교하세요. 신뢰도 기준을 바꿔 우리 서비스에 맞는 균형을 찾을 수 있습니다.',
	try: 'Community 데모 열기', start: '시작하기', note: '설치와 로그인 없이 체험할 수 있는 영어 데모입니다.',
	example: '문의 자동 분류', sample: '합성 티켓 1,200건', threshold: '자동 분류에 필요한 최소 신뢰도',
	policies: ['완화', '균형', '엄격'], automated: '자동 분류', review: '직접 검토', errors: '자동 분류 오류', accuracy: '자동 분류 정확도',
	tip: '데모에서 Strict를 선택한 뒤 After drift로 바꿔 보세요. 같은 기준도 문의 유형이 달라지면 결과가 달라집니다.',
	heading: '판단을 기록하고 오류 원인 찾기',
	steps: [
		['판단 기록', 'Python SDK로 모델의 예측과 응답 시간을 저장하세요. 정답은 나중에 추가하거나 CSV·JSONL로 가져올 수 있습니다.'],
		['실패 추적', 'Workbench에서 데이터셋을 선택하고 오류 코드나 지연 시간으로 호출을 찾으세요. 트레이스를 열면 관련 호출이 순서대로 보입니다.'],
		['결과 공유', '모델별 정확도와 응답 시간의 95백분위수를 확인하세요. 개별 호출을 제외한 집계 결과를 CSV나 JSON으로 내보낼 수 있습니다.'],
	],
	install: '내 데이터로 시작하기', sdk: '앱에서 기록하기', sdkNote: 'Python 3.11 이상에서 SDK를 설치하세요. 데이터 수집에는 Docker가 필요하지 않습니다.',
	sdkLink: 'SDK 예제 보기', workbench: 'Workbench에서 분석하기', docker: 'Docker에서 Workbench와 CLI를 실행하세요. 실제 데이터를 연결할 때는 인증된 모니터를 사용하세요.',
	download: 'Docker 이미지 받기', guide: '모니터 설정 가이드', privacy: 'Community는 로컬에 기록을 저장합니다. 집계 결과의 외부 공유는 기본적으로 꺼져 있습니다.',
} : {
	title: 's1ops · AI decision quality',
	headline: 'Which tickets should AI handle?',
	description: 'Use s1ops to track AI decisions and compare routing mistakes with the workload for human reviewers. Adjust the confidence threshold to find a balance that fits your service.',
	try: 'Open Community demo', start: 'Get started', note: 'Try it in your browser. No installation or account needed.',
	example: 'Ticket routing', sample: '1,200 synthetic tickets', threshold: 'Minimum confidence for automatic routing',
	policies: ['Relaxed', 'Balanced', 'Strict'], automated: 'Auto-routed', review: 'Human review', errors: 'Routing errors', accuracy: 'Auto accuracy',
	tip: 'In the demo, choose Strict and switch to After drift. See how a change in incoming tickets affects the same policy.',
	heading: 'From a routing error to the call behind it',
	steps: [
		['Record decisions', 'Capture predictions and latency with the Python SDK. Add labels later or import existing CSV and JSONL files.'],
		['Trace a failure', 'Choose a dataset in Workbench, filter calls by error code or latency, then open a trace to follow related calls in order.'],
		['Share findings', 'Compare accuracy and p95 latency by model. Export aggregate reports as CSV or JSON without individual calls.'],
	],
	install: 'Start with your data', sdk: 'Record from your app', sdkNote: 'Install the SDK with Python 3.11 or later. Recording decisions works without Docker.',
	sdkLink: 'View SDK examples', workbench: 'Analyze in Workbench', docker: 'Run Workbench and the CLI in Docker. Use the authenticated monitor when connecting your own data.',
	download: 'Download Docker images', guide: 'Set up the monitor', privacy: 'Community stores records locally. External sharing of aggregate reports is off by default.',
};
