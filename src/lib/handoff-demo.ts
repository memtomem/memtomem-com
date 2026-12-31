import type { Locale } from './landing';

/** The sample handoff shown on the home page (HandoffStage) and on the LTM page (AgentJourney). */
export function handoffSteps(locale: Locale) {
	const t = (en: string, ko: string, zh: string, ja: string) => ({ en, ko, 'zh-cn': zh, ja })[locale];
	return [
		{
			name: t('Save', '인계 저장', '保存', '保存'), action: 'handoff save',
			title: t('Save a checkpoint', '작업을 넘길 때', '保存检查点', 'チェックポイントを保存'),
			body: t('The retry limit is in place. Two tests passed. Save the remaining task before closing this session.', '재시도 횟수를 제한하고 테스트 두 개를 통과했습니다. 세션을 닫기 전에 남은 작업을 기록하세요.', '已设置重试次数上限，两项测试都已通过。结束会话前，先记下待办事项。', '再試行の上限を設定し、テスト 2 件が通りました。セッションを閉じる前に、残りの作業を保存します。'),
			key: t('Handoff saved', '인계 기록 저장', '已保存交接记录', '引き継ぎを保存しました'),
			result: t('Next task · Test what happens on a third retry.', '다음 작업 · 세 번째 재시도가 차단되는지 확인하기', '下一步 · 检查系统是否会阻止第三次重试。', '次の作業 · 3 回目の再試行がブロックされるか確認する'),
		},
		{
			name: t('Brief', '현황 확인', '查看简报', '状況を確認'), action: 'brief',
			title: t('Start a new session', '새 세션을 열 때', '开始新会话时', '新しいセッションを始めるとき'),
			body: t('Open the same Git repository in the second agent. Run brief to list recent decisions and pending handoff IDs without changing the store.', '작업을 이어 갈 도구에서 같은 Git 프로젝트를 엽니다. brief는 저장소를 변경하지 않고 최근 결정과 대기 중인 인계 ID를 보여 줍니다.', '用另一个智能体打开同一个 Git 项目。brief 会列出近期决策和待处理的交接记录 ID，不会修改存储内容。', '引き継ぎ先のエージェントで同じ Git プロジェクトを開きます。brief を実行すると、最近の決定事項と未処理の引き継ぎ ID を確認できます。ストアの内容は変わりません。'),
			key: t('Pending handoff', '대기 중인 인계', '待处理的交接记录', '未処理の引き継ぎ'),
			result: t('One handoff matches. Run resume to load the checkpoint.', '대상과 일치하는 ID가 하나 있습니다. 아직 작업 내용은 불러오지 않았습니다.', '找到一个匹配的 ID，尚未加载检查点内容。', '一致する ID が 1 件あります。チェックポイントの内容はまだ読み込まれていません。'),
		},
		{
			name: t('Resume', '이어받기', '继续', '再開'), action: 'handoff resume',
			title: t('Check the work before continuing', '작업을 이어받을 때', '继续上次的任务', '作業を再開するとき'),
			body: t('Load the latest matching checkpoint and compare it with the current Git state. To choose a specific record, append its full UUID to resume.', '가장 최근의 일치하는 기록을 불러와 현재 Git 상태와 대조합니다. 특정 기록을 고르려면 resume 뒤에 실제 UUID 전체를 붙이세요.', '加载符合条件的最新检查点，核对当前 Git 状态。要选择其他检查点，请在 resume 后加上完整的 UUID。', '条件に一致する最新のチェックポイントを読み込み、現在の Git の状態と照合します。特定の記録を読み込むには、resume の後に UUID を省略せずに入力します。'),
			key: t('Commit matches', '커밋 일치', '提交一致', 'コミットが一致'),
			result: t('Two tests passed. Add a test for a third retry and run it before committing.', '테스트 두 개가 통과했습니다. 세 번째 재시도를 막는 테스트를 추가해 실행한 뒤 커밋하세요.', '两项测试都已通过。再添加一项测试，检查第三次重试是否会被阻止。运行测试后再提交。', 'テストは 2 件とも通りました。3 回目の再試行を防げるか確認するテストを追加し、実行してからコミットします。'),
		},
		{
			name: t('Harvest', '결정 기록', '记录决策', '決定事項を記録'), action: 'harvest',
			title: t('Save the decision', '작업을 마쳤을 때', '任务完成时', '作業が終わったとき'),
			body: t('The new test passed and the fix is committed. Review the session and recent commits for decisions worth keeping.', '새 테스트가 통과해 수정 사항을 커밋했습니다. 세션과 최근 커밋에서 오래 남길 결정을 추립니다.', '新测试已通过，修复已提交。回顾本次会话和近期提交，选出需要保留的决策。', '追加したテストが通ったので、修正をコミットしました。今回の作業と最近のコミットを振り返り、記録に残す決定事項を選びます。'),
			key: t('Project decision', '프로젝트 결정', '项目决策', 'プロジェクトの決定事項'),
			result: t('Limit retries to two because a third retry exceeds the five-second timeout.', '세 번째 재시도는 제한 시간 5초를 넘기므로 재시도는 두 번까지 허용합니다.', '最多重试两次。第三次重试会超出 5 秒的时限。', '3 回目の再試行で制限時間の 5 秒を超えるため、再試行は 2 回までとします。'),
		},
	];
}
