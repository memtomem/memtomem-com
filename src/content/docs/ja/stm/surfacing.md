---
title: 関連メモリの自動提示
description: STM がツールの呼び出し時に関連メモリを選ぶ仕組みと、フィードバックに応じて選択基準を調整する方法を説明します。
---

memtomem-stm は、MCP ツールの呼び出し内容から作業に関連するメモリを LTM で検索し、応答に**自動で添えます**。この機能を「関連メモリの自動提示」（surfacing）と呼びます。エージェントが別途検索する必要はありません。Claude Code の対応する組み込みツールでは、`mms hook` が `PostToolUse` イベントを受け取り、関連メモリを `additionalContext` として渡します。

:::note[キーワード検索のみのストアでの自動提示]
デフォルト設定では、Minimal [プリセット](/ja/guides/installation/#preset-choice)（キーワード検索のみ）で作成したストアの通常の検索結果は提示されません。スコアがデフォルトの `min_score` を下回るためです。埋め込みも使って検索する English または Korean-optimized プリセットを使ってください。[スコアによる絞り込み](#relevance-gating)を参照してください。
:::

<a id="how-it-works"></a>
## 仕組み

エージェントが MCP ツールを呼び出すと、STM プロキシは次のパイプラインを実行します。

```
Tool call → Size check → Context extraction → Relevance gate → LTM search → Result filtering → Inject into response
```

`min_response_chars` より短い応答は、呼び出しに明示的な `_context_query` がない限り、関連メモリの提示をスキップします。サーキットブレーカーが開いている間は、すべての呼び出しで関連メモリの提示をスキップします。関連性の確認は LTM を呼び出す前に行われ、`exclude_tools` または `write_tool_patterns` に一致するツール、`context_tools` で無効にしたツール、レート制限を超えた呼び出し、最近のクエリと類似しすぎるクエリをスキップします（[安全のための仕組み](#safety-mechanisms)を参照）。結果の絞り込みは、LTM が返した内容に適用されます。

エージェントのコードを変更する必要はありませんが、呼び出しは STM または対応するホストのフックを通る必要があります。上流の MCP サーバーへの直接の呼び出しは STM を通りません。Claude Code の組み込みツールでは、`mms hook --host claude` をホストのフックとして登録してください（[`mms hook`](/ja/stm/cli/#mms-hook) を参照）。デフォルトで待機中のローカルデーモンを使うため、フックが繰り返し呼び出されても、LTM の起動を毎回待つ必要はありません。

| 呼び出しの種類 | 提示の経路 |
|---|---|
| `memtomem-stm` を経由する MCP サーバー | プロキシの応答に挿入 |
| 対応する Claude Code の `PostToolUse` イベント | `mms hook` → `additionalContext` |
| 上流の MCP を直接呼び出す | 提示されない |
| これらの経路の外にある、プロバイダー独自のメモリ | 自動的に読み取られず、インデックス化もされない |

<a id="5-level-context-extraction"></a>

<a id="context-extraction"></a>
## コンテキストの抽出

STM が LTM にメモリを問い合わせるには、検索クエリが必要です。ツールごとのクエリのテンプレートが設定されていれば、それを優先します。なければ、エージェントが渡した空白でない `_context_query` を使います。どちらもない場合、STM は呼び出しの引数から役立つ値を組み合わせて 1 つのクエリを作ります。プロキシ経由の呼び出しでは、引数だけで `min_query_tokens`（デフォルト `3`）に満たないときにツール名を追加します。それでも下限に満たないクエリでは、提示をスキップします。そのため、`fs__read_file(path=...)` のようなパスだけの呼び出しでも、十分な検索語を得られることがあります。

| 段階 | ソース | 説明 |
|---|---|---|
| 1 | ツールごとのクエリのテンプレート | ツール名に対応付けて事前に定義したクエリの形式。テンプレートを設定すると、これだけを使う |
| 2 | `_context_query` 引数 | エージェントが渡す明示的な検索クエリ |
| 3 | 呼び出しの引数の組み合わせ | 役立つ引数の値を組み合わせて 1 つのクエリにする。パスや検索パターンは単語に分割されることがあり（`/src/auth/jwt_handler.py` → `src auth jwt handler py`）、長いテキストからは最初の文を使い、`query` や `name` などのキーでは短い値も使う。正確なルールは[上流リポジトリのガイド](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/surfacing.md#how-context-extraction-works)にある |
| 4 | ツール名 | 引数のトークンが `min_query_tokens` に満たない場合に追加する（プロキシ経由の呼び出しのみ） |

0.7.7 以降、`mms hook` 経由で届く Claude Code の組み込みツールの呼び出しでは、手順 4 を省略します。呼び出しの引数（パスとシェルコマンド）からクエリを作り、`min_query_tokens` に満たない場合は提示をスキップします。ただし、`Read` だけの呼び出しなど、パスの引数のトークンだけで構成されるクエリに必要なトークン数は `max(1, min_query_tokens - 1)` です（デフォルトの `3` では `2`）。組み込みの `Read` で `tests/test_server_tools.py`（`server tools`）や `/etc/hosts`（`etc hosts`）を読み取ると提示の対象になりますが、`CHANGELOG.md`（`CHANGELOG`）は対象になりません。ルールの一覧は[上流リポジトリのガイド](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/surfacing.md#how-context-extraction-works)にあります。

プロキシは `_context_query` を受け付けますが、公開する上流ツールのスキーマにこれを追加するのは、`MEMTOMEM_STM_PROXY__ADVERTISE_CONTEXT_QUERY=true` の場合だけです。デフォルトは `false` なので、通常のエージェントがこの内部向けのヒントを作るよう求められることはありません。

<a id="relevance-gating"></a>

<a id="result-filtering"></a>
## 結果の絞り込み

[関連性の確認](#how-it-works)を通過すると、STM は LTM を検索し、返された結果を絞り込みます。

1. **LTM の検索** — ハイブリッド検索で候補のメモリを探します。遅延を抑えるため、デフォルトでは Core にリランクの省略を依頼します（`MEMTOMEM_STM_SURFACING__RERANK=false`）。`true` は Core に設定されたリランカーの使用を依頼し、`none` は何も依頼せず、Core 自体の設定に任せます。この値は、呼び出しごとのリランクの指定に対応していると示す Core にだけ送られます。古い Core は自身の設定に従います。
2. **スコアによる絞り込み** — RRF スコアの下限 `min_score` を下回る結果を除外します。デフォルトの `scale_gated_min_score=true` では、Core が報告した `score_scale` が、リランカーのスコアなど、RRF 以外の既知の尺度である場合、全体の `min_score` または自動調整した値は適用されません。尺度が異なると RRF のしきい値をそのまま使えないためです。取得するメモリの数は、引き続き `max_results` で制限されます。ツールごとの `context_tools.<tool>.min_score` は常に適用されます。`score_scale` がない、または認識できない場合は、絞り込みを維持します。スコアは換算しません。

   Core のデフォルトの RRF 設定では、1 つの検索結果リストから 1 件の結果に加算されるスコアは最大 `1/61`（約 0.0164）で、デフォルトの `0.017` を下回ります。そのため、通常の結果は、キーワード検索とベクトル検索の両方で見つかった場合にだけ通過します。Minimal プリセットのストアには埋め込みがなく、通常の結果はキーワード検索のリスト 1 つからしか加点されず、しきい値に届きません。自動提示を使うには、English または Korean-optimized プリセットに切り替えてください。既存のストアでは、ベクトルの再構築も必要です（[`mm init`](/ja/ltm/cli/#mm-init) を参照）。その後、新しい設定が読み込まれるように、AI クライアントと動作中のデーモンを再起動します（[`mms daemon`](/ja/stm/cli/#mms-daemon) を参照）。代わりに [`min_score`](/ja/stm/configuration/#surfacing-stage-3) を下げると、スコアがその値以上のキーワード検索の結果が通過します。
3. **名前空間の除外** — 名前空間が `exclude_namespaces` のパターンに一致する結果を除外します。Pinned Context は影響を受けません。
4. **重複の排除** — 同じセッション内でも、別のセッションとの間でも、重複を防ぎます（セッション間は 7 日間）

<a id="injection-modes"></a>
## 挿入モード

関連メモリを応答のどこに挿入するかは `MEMTOMEM_STM_SURFACING__INJECTION_MODE` で指定します。progressive 配信では、長い応答をチャンクに分けます。`stm_proxy_read_more` で続きを読み取るときは、前のチャンクに続くオフセットを指定します。

| モード | 動作 |
|---|---|
| `append`（デフォルト） | 応答の下にメモリを追加する。progressive 配信のオフセットを保ち、続きの読み取りでも動作する |
| `prepend` | 応答の先頭にメモリを追加する。`stm_proxy_read_more` のオフセットがずれるため、legacy の progressive 配信ではスキップする |
| `section` | 専用のセクションにメモリを置く。progressive の続きの読み取りでも関連メモリを提示する |

実験的な [structured 配信](/ja/stm/compression/#structured-chunk-delivery)では、メモリが別の `stm.supplements.surfacing` フィールドに入り、応答のテキストは変わりません。そのため、`prepend` を含むすべてのモードを使えます。

<a id="model-aware-defaults"></a>
## モデルに応じたデフォルト値

STM は、エージェントのコンテキストウィンドウの大きさに合わせて、次のデフォルト値を自動的に調整します。

| コンテキストウィンドウ | 圧縮 | 挿入するサイズ | 結果の件数 |
|---|---|---|---|
| ≤ 32K | 強い圧縮 | 小 | 少ない |
| 32K – 200K | デフォルト | 中 | デフォルト |
| > 200K | 弱い圧縮 | 大 | 多い |

<a id="feedback-loop"></a>
## フィードバックによる調整

提示したブロックの各メモリには、プロバイダーによって異なる生のスコアの代わりに、関連度の区分（`[weak]` / `[related]` / `[strong]`）が表示されます。区分は、`[min_score, top]` の範囲を 3 等分したものです。`rrf` と記録された結果では、上限は `sum(rrf_weights) / (rrf_k + 1)` で、検索を行った Core セッションの `runtime_profile` から計算します。プロファイルがない、無効である、2 系統（BM25 + 密ベクトル）の統合でない、または古いデーモンが記録を省略した場合は、基準値の `2/61`（約 0.033）を使います。`score_scale` の記録がない結果（compact 形式や古い Core）、または STM が認識しない尺度の結果では、`[min_score, 1.0]` の範囲を使います。リランカーのロジットなど、RRF 以外の既知の尺度が記録された結果には、意味のある範囲がないため、区分を表示しません。デフォルトの[ブロックの形式](#block-style)では、各メモリに固有の `memory_id`（バッククォートで囲んだトークン）も付くため、エージェントはイベント全体を評価することも、メモリを 1 件ずつ評価することもできます。

- イベント全体: `stm_surfacing_feedback(surfacing_id=..., rating="helpful")`
- 特定のメモリ: `stm_surfacing_feedback(surfacing_id=..., ratings=[{"memory_id": ..., "rating": "not_relevant"}])`

エージェントが提示の質を評価すると、自動調整がツールごとの関連度のしきい値を継続的に調整します。

- **helpful** → そのツールの `min_score` を維持または下げる
- **partially_helpful** → 中立の評価として集計する
- **not_relevant** → `min_score` を上げる（絞り込みを厳しくする）
- **already_known** → 否定的な評価として集計し、ローカルで優先度を下げたり重複を除いたりする際に使う

引き上げの上限は `min(auto_tune_score_ceiling, max(batch reference, min_score))` です。設定した `min_score` が結果の基準値を上回る場合はその値を保ち、下げることはありません。基準値は、Core がスコアを送る精度に合わせて切り捨てます。

- `rrf` の結果: `score_ceiling` の値（有効な値がない場合は `2/61`）を小数第 4 位まで（`2/61` → `0.0327`）。
- `score_scale` がない、または STM が認識しない尺度の結果: `2/61` を小数第 2 位まで（`0.03`）。
- 結果が空、または固定メモリだけの場合（LTM から取得したメモリがない場合）は、`min_score` を変更しません。RRF 以外の既知の尺度では、追加の上限を適用しません。

保存済みの調整値は書き換えません。すでに上限を超えて調整されているツールは、次の検索から上限の値で絞り込みますが、`stm_admin(action="surfacing_stats")` には保存された値が引き続き表示されます。この動作はプロキシに適用され、`hook.record_feedback_events` が有効な場合はデーモンにも適用されます。

個別のメモリを `not_relevant` または `already_known` と評価すると、次にキャッシュが使われるときに、そのメモリだけが無効になります。イベント全体ではなく、評価したメモリだけが挿入から除外されます。

<a id="block-style"></a>
## ブロックの形式

`MEMTOMEM_STM_SURFACING__BLOCK_STYLE`（0.8.4）は、メモリのブロックにプレビュー以外の情報をどれだけ含めるかを設定します。デフォルトの `full` は、評価の一覧とメモリごとの `memory_id` を表示します。`compact` はより短い形式です。

```
_surfacing_id: 0123456789abcdef_
> Rate: `stm_surfacing_feedback(surfacing_id='0123456789abcdef', rating='helpful')`

- **notes/auth_notes.md** [strong]: OAuth2 implementation uses PKCE flow...
```

- 評価の一覧の代わりに、コピーして使える評価の呼び出しを 1 行で表示します。メモリに ID が付かないため、エージェントはブロック全体を評価します。
- [リポジトリの範囲](#scoping-by-repository-and-namespace)で検索した場合、検索対象の名前空間のメモリには名前空間のラベルを付けません。そのほかのラベルは `[ns:<namespace>]` と表示します。
- YAML frontmatter で始まるメモリは、`description:` の行と本文をプレビューに使います。

この設定はデーモンのフィンガープリントに含まれるため、フック、デーモン、それらを共有するすべてのホストで同じ値にしてください。

<a id="scoping-surfacing-per-upstream"></a>
## 上流サーバーごとの設定

関連メモリの自動提示は、デフォルトですべての上流サーバーに適用されますが、上流サーバーごとに無効にでき（再び有効にもでき）、その設定は保存されます。呼び出しが LTM のメモリに一致することがなく遅延だけが増えるサードパーティーのサーバーや、リクエストの内容を LTM のクエリにしたくない、機密性の高い上流サーバーで役立ちます。

```bash
mms surfacing <server>          # show current state
mms surfacing <server> off      # disable surfacing for this upstream
mms surfacing <server> on       # re-enable
```

設定は、共有のプロキシ設定（`stm_proxy.json`）に、上流サーバーごとの `surfacing_enabled` フラグ（デフォルト `true`）として書き込まれます。そのため、この `mms` を通してプロキシするすべての MCP クライアントに同じ範囲が適用されます。動作中のプロキシは再起動せずに設定を読み込み直し、`mms list` の SURFACING 列に実際の状態が表示されます。無効にした上流サーバーの呼び出しは、LTM を検索する前にスキップされ、`stm_admin(action="surfacing_stats")` で正常なスキップ（`upstream_disabled`）として数えられます。

ツール単位、またはサーバーをまたぐ glob で範囲を指定するには、`MEMTOMEM_STM_SURFACING__EXCLUDE_TOOLS` を設定します（`server__tool` のパターンと照合）。

<a id="scoping-by-repository-and-namespace"></a>
## リポジトリと名前空間による範囲の指定

0.7.7 以降、`mms hook` 経由で届く Claude Code の組み込みツールの呼び出しは、ホストの `cwd` を含むリポジトリに検索を限定します。`project_scope_from_cwd`（デフォルト `true`）で、名前空間を固定していない場合、STM はすべての名前空間ではなく、次の名前空間だけを検索します。

- `claude:<slug>`: そのリポジトリのすべての Git ワークツリーと、`cwd` 自体
- `shared:<repository directory name>`（名前に `,` または `*` が含まれる場合は除外）
- `default`

この範囲が適用されるのは、Claude Code にそれらのワークツリーのいずれかのプロジェクトディレクトリがある場合だけです。ない場合は、範囲を限定せずに検索します。`default_namespace` または `context_tools.<tool>.namespace` の設定が優先されます。プロキシ経由の呼び出しには、この範囲は適用されません。

`exclude_namespaces` は、範囲の指定の有無や、フックかプロキシかに関係なく、すべての呼び出しに適用されます。取得した結果の名前空間が fnmatch パターンのいずれかに一致すると、その結果は挿入されません。該当する名前空間にある前後のチャンクも挿入されません。Pinned Context は、`["*"]` を設定した場合でも対象外です。デフォルトでは、`claude-plans`（以前のセッションの計画）と `codex`（別のホストのインデックス）を除外します。

```bash
# Inject plans and codex memories again, and search every namespace from hooks
export MEMTOMEM_STM_SURFACING__EXCLUDE_NAMESPACES='[]'
export MEMTOMEM_STM_SURFACING__PROJECT_SCOPE_FROM_CWD=false
```

<a id="safety-mechanisms"></a>
## 安全対策

関連メモリの自動提示は、安定性とプライバシーのため、次の仕組みのもとで動作します。

- **サーキットブレーカー**（closed / open / half-open の 3 状態）— 連続して `circuit_max_failures` 回（デフォルト `3`）失敗すると開き、`circuit_reset_seconds`（デフォルト `60s`）の後に half-open に移ります。LTM の応答の形式が正しくない場合も失敗と数えます。`{}`、`results` のない応答、形の異なる項目、空白だけの応答が該当します（`{"results": []}` は、正常な空の結果です）
- **提示のタイムアウト** — 1 回の呼び出しにつき最大 `3s` です。LTM への接続の開始中に届いた呼び出しは、この時間内で接続を待ち、接続した Core が対応するコンテキスト構成を使います
- **レート制限** — すべてのツールの合計で `15 calls / minute` が上限です
- **書き込みツールのスキップ** — 名前が、単独または `server__tool` の形で `write_tool_patterns` に一致するツールをスキップします。副作用のあるツール（ファイルの書き込みや削除）のための設定です
- **機密性のあるクエリのスキップ** — クエリが認証情報やメールアドレスのパターンに一致する呼び出しを、LTM に送る前にスキップします。ハングル、かな、漢字、アクセント付きラテン文字に隣接する認証情報や、助詞が付いたメールアドレスも対象です（`surfacing_stats` では `sensitive_query` と表示され、ダイジェストでの検索も行いません）。クエリが `query_template` または引数から作られる場合は、生の引数（とサーバー、ツール、テンプレートの文字列）を先に確認します。テンプレートのないツールでエージェントが渡したクエリ（`context_query` / `_context_query`）は、そのまま使われ、問題がなければ提示の対象になります。スキップした呼び出しでは、Pinned Context を含めて何も届かず、`surfacing_events` の行も webhook も作成されません。この動作を無効にする設定はありません
- **クエリの間隔** — 抽出したクエリと、直近 5 秒以内のクエリとの Jaccard 類似度が `> 0.95` の場合、提示をスキップします
- **セッションをまたぐ重複の排除** — TTL のデフォルトは `604800s`（7 日）で、`MEMTOMEM_STM_SURFACING__DEDUP_TTL_SECONDS` で変更できます
- **挿入サイズの上限** — 1 回の挿入につき、デフォルトで `3000 chars` です
- **ローカルのフィードバックによる除外** — `not_relevant` または `already_known` と繰り返し評価されたメモリは、`feedback_demotion_negative_threshold`（デフォルトは異なるイベント `3` 件）に達すると、挿入前に除外されます
- **クエリのテキストのプライバシー** — `query_retention_days` により、保存された生のクエリテキストはデフォルトで 30 日後に消去されます。`persist_query_text=false` を設定すると、生のクエリの代わりに、フィードバックデータベースの鍵を使った `hmac-sha256:` のダイジェストを保存します（0.7.9 より前に書き込まれた行は `sha256:` のままで、両者は比較できません）
- **自動提示の判定ログ** — フィードバックの記録機能を持つエンジン（デーモンと、`feedback_enabled` が有効なプロキシ）は、自動提示の処理に入った呼び出しごとに、`surfacing_opportunities` に 1 行を書き込みます。結果、引数の特徴（引数の数、パスの深さ、一般的な種類のファイルならその拡張子）、抽出したクエリのダイジェストを記録し、引数のキーや値は保存しません。1 行は約 320 バイトで、`stats_retention_days` に従って削除されます。無効にするには `MEMTOMEM_STM_SURFACING__OPPORTUNITIES_ENABLED=false` を、一部だけを残すには `opportunities_sample_rate` を設定します（ホールドアウトの対象になった呼び出しは必ず残ります）
- **呼び出しの識別子** — フックは、ホストの `session_id`、`cwd`、`tool_use_id`、`agent_id` をデーモンに渡しますが、ログには残しません。`surfacing_events` の行には `tool_use_id`、`host_session_id`、`host_agent_id` を保存し、`cwd` は保存しません。届けたメモリは、出典のパスとプレビューテキストを、インストールごとの鍵を使ってハッシュ化した値としてだけ記録します
- **ホールドアウト** — `holdout_rate` をデフォルトの `0.0` より大きくすると、デーモン経由の Claude Code フックのうち、自動提示の条件を満たす呼び出しから無作為に比較対象を選びます。効果を測るため、比較対象にはメモリを追加せず、ツールの応答をそのまま返して記録だけを残します。プロキシ経由の呼び出しは比較対象に含めません

<a id="ltm-transport"></a>
## LTM への接続方式

STM は MCP で LTM と通信します。デフォルトでは stdio で `memtomem-server` を起動しますが、`sse` または `streamable_http` で、常時動作している LTM サービスにも接続できます。

```bash
export MEMTOMEM_STM_SURFACING__LTM_MCP_TRANSPORT=streamable_http
export MEMTOMEM_STM_SURFACING__LTM_MCP_URL=https://ltm.example/mcp
export MEMTOMEM_STM_SURFACING__LTM_MCP_HEADERS='{"Authorization":"Bearer ..."}'
```

LTM の応答は自動提示のエンジンが使い、プロキシの圧縮 / キャッシュのパイプラインは通りません。

STM は、リクエストの `_meta` にある `com.memtomem/trace_id` で、トレース ID を LTM と上流サーバーに渡します（0.8.3 以降。以前のバージョンでは `_trace_id` 引数）。

`trace_id` は、自動提示と progressive 配信の経路全体に引き継がれます。そのため、Langfuse（または OpenTelemetry 形式のトレーサー）で、続きの読み取りを最初のチャンクと関連付けられます。

<a id="eligibility-and-observability"></a>
## 提示の条件と可観測性

自動提示の長さの条件には、圧縮前の整形済みの原文を使います。デフォルトでは、5,000 文字未満の場合にスキップします。明示的な `_context_query` が省略するのはこの長さの条件だけです。提示の無効化、関連度のしきい値、バックエンドが使えるかどうかの確認は省略しません。このクエリのパラメーターをスキーマに追加するには、明示的な有効化が必要です。

可観測性ツールは、デフォルトでは非表示です。起動する MCP プロセスの環境に `MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS=true` を設定し、接続し直してください。保存された集計値があっても、呼び出しごとのトレースがエクスポートされたことの証明にはなりません。Langfuse と OTLP は、それぞれ別に有効化する送信先です。
