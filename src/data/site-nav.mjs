// Site navigation: the product tabs (sidebar topics) and the sidebar inside each.
// The single source for starlight-sidebar-topics (astro.config.mjs) and for the
// sidebar coverage check in scripts/check-doc-contract.mjs.

/**
 * @typedef {{ label: string, slug: string, translations?: Record<string, string> }} SidebarLink
 * @typedef {{ label: string, translations?: Record<string, string>, items: SidebarItem[] }} SidebarGroup
 * @typedef {SidebarLink | SidebarGroup} SidebarItem
 * @typedef {{ id: string, label: { en: string, ko: string, 'zh-CN': string }, link: string, items: SidebarItem[] }} Topic
 */

/** @type {Topic[]} */
export const topics = [
	{
		id: 'developers',
		label: { en: 'Developers', ko: '개발자', 'zh-CN': '开发者' },
		link: '/developers/',
		items: [
			{ label: 'Developers', slug: 'developers', translations: { ko: '개발자 홈', 'zh-CN': '开发者' } },
			{
				label: 'memtomem · 0.7.18',
				items: [
					{ label: 'Quickstart', slug: 'developers/memtomem', translations: { ko: '빠른 시작', 'zh-CN': '快速上手' } },
					{ label: 'Choose a store', slug: 'developers/memtomem/stores', translations: { ko: '저장소 선택', 'zh-CN': '选择存储' } },
					{ label: 'Examples', slug: 'developers/memtomem/examples', translations: { ko: '예제', 'zh-CN': '示例' } },
					{ label: 'LangGraph', slug: 'developers/memtomem/langgraph' },
					{ label: 'Python API', slug: 'developers/memtomem/api' },
				],
			},
			{
				label: 's1ops · 0.22.0',
				items: [
					{ label: 'Quickstart', slug: 'developers/s1ops', translations: { ko: '빠른 시작', 'zh-CN': '快速上手' } },
					{ label: 'App example', slug: 'developers/s1ops/examples', translations: { ko: '고객 앱 예제', 'zh-CN': '应用示例' } },
					{ label: 'Workbench', slug: 'developers/s1ops/workbench', translations: { ko: 'Workbench 분석', 'zh-CN': 'Workbench 分析' } },
					{ label: 'DecisionGate', slug: 'developers/s1ops/gate', translations: { ko: 'DecisionGate 적용', 'zh-CN': '使用 DecisionGate' } },
					{ label: 'Python API', slug: 'developers/s1ops/api' },
				],
			},
		],
	},
	{
		id: 'guides',
		label: { en: 'Guides', ko: '가이드', 'zh-CN': '指南' },
		link: '/guides/quickstart/',
		items: [
			{
				label: 'Get Started',
				translations: { ko: '시작하기', 'zh-CN': '开始使用' },
				items: [
					{ label: 'Quick Start', slug: 'guides/quickstart', translations: { ko: '빠른 시작', 'zh-CN': '快速上手' } },
					{ label: 'Connect an AI Client', slug: 'guides/connect-ai-client', translations: { ko: 'AI 클라이언트 연결', 'zh-CN': '连接 AI 客户端' } },
					{ label: 'Installation', slug: 'guides/installation', translations: { ko: '설치', 'zh-CN': '安装' } },
					{ label: 'Choose Your Path', slug: 'guides/choose-your-path', translations: { ko: '목적에 맞는 시작 경로', 'zh-CN': '选择适合的起点' } },
				],
			},
			{
				label: 'Use Cases',
				translations: { ko: '활용 사례', 'zh-CN': '使用场景' },
				items: [
					{ label: 'Coding Agent', slug: 'use-cases/vibe-coding', translations: { ko: '코딩 에이전트', 'zh-CN': '编程智能体' } },
					{ label: 'LangGraph Beginner Labs', slug: 'use-cases/langgraph', translations: { ko: 'LangGraph 입문 실습', 'zh-CN': 'LangGraph 入门实验' } },
					{ label: 'Hermes Agent Recall', slug: 'use-cases/hermes-agent', translations: { ko: 'Hermes Agent 기억 자동 불러오기', 'zh-CN': 'Hermes Agent 自动召回记忆' } },
					{ label: 'Large Tool Output (STM)', slug: 'use-cases/large-tool-output', translations: { ko: '긴 도구 응답 (STM)', 'zh-CN': '超长工具响应 (STM)' } },
					{ label: 'Shared Memory Across Clients', slug: 'use-cases/shared-memory', translations: { ko: '클라이언트 간 기억 공유', 'zh-CN': '跨客户端共享记忆' } },
					{ label: 'System 1 Quality (s1ops)', slug: 'use-cases/s1ops', translations: { ko: 'System 1 품질 관리 (s1ops)', 'zh-CN': 'System 1 质量管理 (s1ops)' } },
				],
			},
			{
				label: 'Help',
				translations: { ko: '도움말', 'zh-CN': '帮助' },
				items: [
					{ label: 'Local-First & Privacy', slug: 'guides/privacy', translations: { ko: '로컬 우선 · 정보 보호', 'zh-CN': '本地优先与隐私' } },
					{ label: 'Troubleshooting', slug: 'guides/troubleshooting', translations: { ko: '문제 해결', 'zh-CN': '故障排查' } },
					{ label: 'Use These Docs', slug: 'guides/use-these-docs', translations: { ko: 'AI 도구로 memtomem 문서 읽기', 'zh-CN': '通过 MCP 使用本文档' } },
				],
			},
		],
	},
	{
		id: 'ltm',
		label: { en: 'LTM', ko: 'LTM', 'zh-CN': 'LTM' },
		link: '/ltm/overview/',
		items: [
			{ label: 'Overview', slug: 'ltm/overview', translations: { ko: '개요', 'zh-CN': '概览' } },
			{ label: 'Memory Across Sessions', slug: 'ltm/memory-persistence', translations: { ko: '세션을 넘나드는 기억', 'zh-CN': '跨会话记忆' } },
			{ label: 'Project Workflows', slug: 'ltm/project-workflows', translations: { ko: '프로젝트 워크플로', 'zh-CN': '项目工作流' } },
			{ label: 'Index & Import Content', slug: 'ltm/index-and-import', translations: { ko: '기존 자료 인덱싱·가져오기', 'zh-CN': '索引与导入内容' } },
			{ label: 'Multi-Agent Collaboration', slug: 'ltm/multi-agent', translations: { ko: '멀티 에이전트 협업', 'zh-CN': '多智能体协作' } },
			{ label: 'Context Gateway', slug: 'ltm/context-gateway' },
			{ label: 'Hybrid Search', slug: 'ltm/hybrid-search', translations: { ko: '하이브리드 검색', 'zh-CN': '混合检索' } },
			{ label: 'Pinned Context', slug: 'ltm/pinned-context', translations: { ko: '고정 컨텍스트', 'zh-CN': 'Pinned Context' } },
			{
				label: 'Reference',
				translations: { ko: '레퍼런스', 'zh-CN': '参考' },
				items: [
					{ label: 'MCP Tools', slug: 'ltm/mcp-tools', translations: { ko: 'MCP 도구', 'zh-CN': 'MCP 工具' } },
					{ label: 'CLI', slug: 'ltm/cli', translations: { ko: 'CLI', 'zh-CN': 'CLI' } },
					{ label: 'Environment Variables', slug: 'ltm/configuration', translations: { ko: '환경 변수', 'zh-CN': '环境变量' } },
					{ label: 'Operations & API', slug: 'ltm/operations', translations: { ko: '운영 및 API', 'zh-CN': '运维与 API' } },
				],
			},
		],
	},
	{
		id: 'stm',
		label: { en: 'STM', ko: 'STM', 'zh-CN': 'STM' },
		link: '/stm/overview/',
		items: [
			{ label: 'Overview', slug: 'stm/overview', translations: { ko: '개요', 'zh-CN': '概览' } },
			{ label: 'Add STM to an MCP Server', slug: 'stm/first-proxy', translations: { ko: 'MCP 서버에 STM 추가', 'zh-CN': '为 MCP 服务器添加 STM' } },
			{ label: 'Proactive Surfacing', slug: 'stm/surfacing', translations: { ko: '관련 기억 자동 표시', 'zh-CN': '主动呈现相关记忆' } },
			{ label: 'Compression Strategies', slug: 'stm/compression', translations: { ko: '압축 전략', 'zh-CN': '压缩策略' } },
			{
				label: 'Reference',
				translations: { ko: '레퍼런스', 'zh-CN': '参考' },
				items: [
					{ label: 'MCP Tools', slug: 'stm/mcp-tools', translations: { ko: 'MCP 도구', 'zh-CN': 'MCP 工具' } },
					{ label: 'CLI', slug: 'stm/cli', translations: { ko: 'CLI', 'zh-CN': 'CLI' } },
					{ label: 'Environment Variables', slug: 'stm/configuration', translations: { ko: '환경 변수', 'zh-CN': '环境变量' } },
				],
			},
		],
	},
];

/**
 * Every slug in the topics' sidebars, in order, with the topic it belongs to.
 * @returns {{ slug: string, topic: string }[]}
 */
export function topicSlugs() {
	/** @param {SidebarItem[]} items @param {string} topic @returns {{ slug: string, topic: string }[]} */
	const walk = (items, topic) => items.flatMap((item) => 'slug' in item ? [{ slug: item.slug, topic }] : walk(item.items, topic));
	return topics.flatMap((topic) => walk(topic.items, topic.id));
}

/**
 * The sidebar label of a document in a locale, so other navigation (the landing
 * footer) names a page exactly as the sidebar does.
 * @param {string} slug
 * @param {'en' | 'ko' | 'zh-cn'} locale
 */
export function navLabel(slug, locale) {
	/** @param {SidebarItem[]} items @returns {SidebarLink | undefined} */
	const find = (items) => {
		for (const item of items) {
			const hit = 'slug' in item ? (item.slug === slug ? item : undefined) : find(item.items);
			if (hit) return hit;
		}
		return undefined;
	};
	const link = topics.map((topic) => find(topic.items)).find(Boolean);
	if (!link) throw new Error(`src/data/site-nav.mjs has no sidebar entry for ${slug}`);
	return (locale === 'en' ? undefined : link.translations?.[locale === 'zh-cn' ? 'zh-CN' : locale]) ?? link.label;
}
