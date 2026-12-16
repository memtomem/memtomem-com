---
title: Pinned Context とレビュー優先のメモリ
description: サイズを制限した指示を検索の前に組み込み、提案されたメモリを永続化の前にレビューします。
---

Pinned Context には、通常の検索より先に必ず渡したい短い Markdown の事実や指示を保存します。ユーザー、プロジェクトローカル、プロジェクト共有の各ブロックには、memtomem のほかの書き込みと同じプライバシー規則と確認規則が適用されます。

```bash
mm pinned set response-style \
  --content "Prefer concise answers with runnable commands." --priority 10
mm pinned get response-style --scope user
mm pinned compose "deployment checklist"
mm pinned delete response-style --scope user
```

スコープを正確に指定して操作するには `--scope user|project_local|project_shared` を使います。Git で追跡される共有スコープへの書き込みには `--confirm-project-shared` が必要です。プロジェクトスコープ（`project_shared` と `project_local`）の書き込みと削除は、`.memtomem`、階層のディレクトリ、`pinned`、またはその配下のディレクトリがシンボリックリンクかジャンクションの場合は拒否されます。そのため、リポジトリ内のリンクを使ってプロジェクトの外を変更することはできません。ユーザースコープのブロックと読み取りには影響しません。

各ブロックの上限は 2,000 文字です。6,000 文字は 1 回の compose リクエストで使える固定コンテキストの上限で、ストレージ全体の上限ではありません。バンドル全体のデフォルト上限は 12,000 文字で、ブロックが途中で切れることはありません。

`mem_context_compose` のスキーマ 4 は、隣接するコンテキストウィンドウのチャンクを残しつつ、共有する上限の中では一致したチャンクを周辺のコンテキストより優先します。検索結果が空でないバンドルには `score_scale`（`rrf`、`bm25`、`dense`、`none`、`rerank`）も含まれます。リランクした出力には、リランカーのモデル名が示されます。

<a id="review-first-proposals"></a>
## レビュー優先の提案

`mem_candidate_propose(content, source, source_ref, idempotency_key)` は、プライバシースキャンを通した保留中の候補を作成するだけで、永続メモリには書き込みません。保留中の候補は 30 日で失効します。同じ提案に同じ冪等キーを再利用すると元の候補が返され、内容が異なる場合は拒否されます。通常の永続書き込みが行われるのは、明示的に承認したときだけです。

```bash
mm review list
mm review show CANDIDATE_ID
mm review approve CANDIDATE_ID --reviewer "$USER"
mm review recover --stale-after-minutes 15 --actor "$USER"
```
