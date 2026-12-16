import type { Locale } from './landing';

export type Product = 'ltm' | 'stm';

export function memoryCopy(locale: Locale, product: Product) {
	const t = (en: string, ko: string, zh: string, ja: string) => ({ en, ko, 'zh-cn': zh, ja })[locale];
	const ltm = product === 'ltm';
	const decisions = [
		{
			label: t('Retries', '재시도', '重试', '再試行'),
			question: t('Why limit retries to two?', '재시도를 두 번으로 제한한 이유는?', '为什么重试最多两次？', '再試行を 2 回までにした理由は？'),
			answer: t('A third retry pushed checkout past the five-second timeout. Retry twice, then show the order status.', '세 번째 재시도에서 결제 제한 시간 5초를 넘겼습니다. 두 번까지 시도한 뒤 주문 상태를 표시합니다.', '第三次重试会让结账超过 5 秒超时。最多重试两次，然后显示订单状态。', '3 回目の再試行で、決済処理が 5 秒のタイムアウトを超えました。再試行は 2 回までとし、その後は注文状況を表示します。'),
			source: 'decisions/checkout.md',
		},
		{
			label: t('Cache', '캐시', '缓存', 'キャッシュ'),
			question: t('How long can we cache prices?', '가격을 얼마나 오래 캐시해도 될까?', '价格可以缓存多久？', '価格はどのくらいキャッシュできる？'),
			answer: t('Use a 30-second cache. The previous five-minute window kept expired discounts on screen.', '30초만 캐시합니다. 기존 5분 설정에서는 할인이 끝난 뒤에도 이전 가격이 보였습니다.', '只缓存 30 秒。之前设为 5 分钟时，折扣过期后页面仍显示旧价格。', 'キャッシュは 30 秒とします。以前の 5 分の設定では、割引の終了後も古い価格が表示されていました。'),
			source: 'decisions/pricing.md',
		},
		{
			label: t('Release', '배포', '发布', 'リリース'),
			question: t('When can we switch traffic?', '언제 트래픽을 전환해도 될까?', '什么时候可以切换流量？', 'トラフィックはいつ切り替えられる？'),
			answer: t('Verify login and checkout on the new version first. The last release passed health checks but broke sign-in.', '새 버전에서 로그인과 결제를 먼저 확인합니다. 지난 배포에서는 상태 검사를 통과했지만 로그인에 실패했습니다.', '先在新版本上验证登录和结账。上次发布通过了健康检查，登录却失败了。', '先に新バージョンでログインと決済を確認します。前回のリリースは、ヘルスチェックには通ったもののログインできませんでした。'),
			source: 'decisions/release.md',
		},
	];
	const sections = [
		{ label: t('Prepare', '준비', '准备', '準備'), body: t('Record the current version and export the routing table. Verify that the previous build is available.', '현재 버전을 기록하고 라우팅 표를 내보냅니다. 이전 빌드를 사용할 수 있는지 확인합니다.', '记录当前版本并导出路由表。确认上一个构建仍然可用。', '現在のバージョンを記録し、ルーティングテーブルを書き出します。前のビルドが使えることを確認します。') },
		{ label: t('Verify', '검증', '验证', '確認'), body: t('Sign in with a test account. Place a test order and check that the order number appears in the activity log.', '테스트 계정으로 로그인합니다. 시험 주문을 넣고 활동 로그에 주문 번호가 나타나는지 확인합니다.', '用测试账号登录。提交一笔测试订单，确认活动日志中出现订单号。', 'テスト用アカウントでログインします。テスト注文を行い、アクティビティログに注文番号が表示されることを確認します。') },
		{ label: t('Rollback', '복구', '回滚', 'ロールバック'), body: t('Restore the previous build, repeat the login check and confirm that the test order is still visible.', '이전 빌드를 복원하고 다시 로그인한 뒤 시험 주문이 그대로 보이는지 확인합니다.', '恢复上一个构建，重新检查登录，并确认测试订单仍然可见。', '前のビルドに戻し、ログインを再確認します。テスト注文が引き続き表示されることも確認します。') },
	];
	return {
		decisions, sections,
		title: ltm ? t('Pick up where your last session ended', '지난 대화에서 내린 결정, 다음 세션에서 이어가세요', '从上次会话结束的地方继续', '前回のセッションの続きから始める') : t('Give your agent the section it needs', '긴 도구 응답에서 필요한 부분만 전달하세요', '只把需要的部分交给智能体', 'エージェントに必要な部分だけを渡す'),
		description: ltm ? t('LTM gives AI agents long-term memory. Save a decision once and retrieve its reasoning and source from another session or connected client.', 'LTM은 AI 에이전트의 장기 기억입니다. 결정을 한 번 기록하면 새 세션이나 같은 저장소에 연결된 다른 클라이언트에서 근거와 출처까지 다시 찾을 수 있습니다.', 'LTM 为 AI 智能体提供长期记忆。决策只需保存一次，之后在其他会话或已连接的客户端中都能找回其理由和来源。', 'LTM は AI エージェントに長期記憶を提供します。決定事項を一度保存しておけば、別のセッションや接続済みのクライアントからも、その理由と出典を確認できます。') : t('STM is a short-term memory proxy for MCP. It can turn a long tool response into a contents list so your agent can fetch a specific section.', 'STM은 AI 에이전트와 MCP 서버 사이에서 단기 기억을 관리합니다. 긴 도구 응답을 목차로 바꾸고 에이전트가 요청한 부분만 가져올 수 있습니다.', 'STM 是面向 MCP 的短期记忆代理。它可以把很长的工具响应转换成目录，让智能体只读取需要的部分。', 'STM は MCP 向けの短期記憶プロキシです。長いツール応答を目次に変換し、エージェントが必要なセクションだけを取得できるようにします。'),
		preview: ltm ? t('Recall a decision', '이전 결정 찾기', '找回决策', '決定事項を探す') : t('Compare responses', '응답 비교하기', '对比响应', '応答を比較する'),
		prompt: ltm ? t('New session · Choose a question', '새 세션 · 궁금한 주제를 선택하세요', '新会话 · 选择一个问题', '新しいセッション · 質問を選んでください') : t('Release runbook · Select a section', '배포 매뉴얼 · 필요한 항목을 선택하세요', '发布手册 · 选择一个部分', 'リリース手順書 · セクションを選んでください'),
		note: ltm ? t('These decisions are sample records. Your agent must save or index information before it can recall it.', '미리 저장해 둔 예시 기록입니다. 실제로는 먼저 저장하거나 인덱싱한 정보만 찾을 수 있습니다.', '这些决策是示例记录。实际使用时，智能体只能找回已经保存或索引过的信息。', 'ここに表示する決定事項はサンプルです。エージェントが検索できるのは、事前に保存またはインデックス化した情報だけです。') : t('Counts include the contents list and the selected section. This text example excludes protocol overhead and does not measure tokens.', '목차와 선택한 본문의 글자 수를 합산했습니다. 통신에 필요한 부가 정보는 제외했으며 토큰 수를 측정한 값은 아닙니다.', '字符数包含目录和所选部分。此文本示例不计协议开销，也不代表 token 数。', '文字数は、目次と選択したセクションの合計です。テキストのみのサンプルなので、プロトコルのオーバーヘッドは含まず、トークン数とも異なります。'),
		setup: ltm ? t('Save and find your first memory', '첫 기억을 저장하고 검색하기', '保存并找回第一条记忆', '最初のメモリを保存して検索する') : t('Compare both paths on your machine', '내 컴퓨터에서 두 경로 비교하기', '在自己的电脑上对比两条路径', '手元の環境で 2 つの経路を比較する'),
		setupNote: ltm ? t('With uv and Python 3.12, try keyword search in a fresh local store. Connect an AI client separately when you are ready.', 'uv와 Python 3.12로 새 로컬 저장소에서 키워드 검색을 해 보세요. AI 클라이언트는 나중에 따로 연결할 수 있습니다.', '使用 uv 和 Python 3.12，在全新的本地存储中试用关键词检索。准备好后再单独连接 AI 客户端。', 'uv と Python 3.12 を使い、新しいローカルストアでキーワード検索を試します。AI クライアントは、準備ができてから別の手順で接続します。') : t('After installation, mms try runs a bundled example locally without LTM or client registration. Only MCP calls routed through STM use the proxy.', '설치 후 mms try로 내장 예시를 실행합니다. LTM이나 클라이언트 등록은 필요 없습니다. STM을 거치는 MCP 호출에만 프록시 기능이 적용됩니다.', '安装后，mms try 会在本地运行内置示例，无需 LTM，也无需注册客户端。只有经由 STM 转发的 MCP 调用才会使用代理。', 'インストール後に mms try を実行すると、付属のサンプルがローカルで動作します。LTM やクライアントの登録は不要です。実際の利用では、STM を経由する MCP 呼び出しだけがプロキシの対象になります。'),
		guide: ltm ? t('Quick start', '빠른 시작', '快速上手', 'クイックスタート') : t('Connect an MCP server', 'MCP 서버 연결', '连接 MCP 服务器', 'MCP サーバーを接続'),
		scenario: ltm ? t('Recall a coding decision', '코딩 에이전트로 결정 찾기', '找回编码决策', 'コーディングの決定事項を探す') : t('Read a long tool response', '긴 도구 응답 다루기', '读取超长工具响应', '長いツール応答を読む'),
		next: ltm ? t('Connect an AI client', 'AI 클라이언트 연결', '连接 AI 客户端', 'AI クライアントを接続') : t('Choose a compression strategy', '압축 방식 선택', '选择压缩策略', '圧縮方式を選ぶ'),
		t,
	};
}
