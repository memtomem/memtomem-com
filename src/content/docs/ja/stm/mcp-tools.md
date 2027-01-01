---
title: STM の MCP ツール
description: STM がモデルに公開する 5 つのツール、stm_admin で実行できる 8 つの監視・診断操作、必要に応じて有効にできるメモリ候補の作成ツールを紹介します。
---

memtomem-stm の**管理ツール**を使うと、MCP 経由で圧縮の効果を確認したり、古いキャッシュを削除したり、関連メモリの提示条件を調整したりできます。上流サーバーのツールに加え、モデル向けの **5** つのツールと `stm_admin` を利用できます。メモリ候補を作成する `stm_memory_propose` は、必要に応じて有効にしてください。

<a id="advertising-observability-tools"></a>
## 可観測性ツールの公開

モデル向けの 5 つのツールは、デフォルトで公開されます。可観測性と管理の機能は個別のツールではなく、**1 つの `stm_admin` ディスパッチャーにまとめた 8 つのアクション**です。このディスパッチャーは、`MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS=true` を設定するまで MCP の一覧に表示されません。`stm_memory_propose` を公開するには、別途 `MEMTOMEM_STM_FORMATION__ENABLED=true` を設定します。公開するかどうかはこのフラグだけで決まります。上流の LTM がレビューを先に行う提案に対応しているかは呼び出し時に確認され、互換性のない Core は `{"ok": false, "reason": "formation_unsupported"}` を返します。

| 分類 | デフォルトで公開 | フラグを有効にすると公開 |
|---|---|---|
| **モデル向け（5）** | `stm_proxy_select_chunks`, `stm_proxy_read_more`, `stm_proxy_describe_tool`, `stm_surfacing_feedback`, `stm_compression_feedback` | — |
| **可観測性 / 管理（1 ツール、8 アクション）** | — | `stm_admin` (`MEMTOMEM_STM_ADVERTISE_OBSERVABILITY_TOOLS`) |
| **メモリ候補の作成（明示的に有効化）** | — | `stm_memory_propose` (`MEMTOMEM_STM_FORMATION__ENABLED`) |

<a id="working-with-a-compressed-response"></a>
## 圧縮された応答を扱う

### `stm_proxy_select_chunks`

以前の呼び出しが返した `selective` / `hybrid` の目次から、特定のセクションを選びます。

| パラメーター | 型 | 必須 | 説明 |
|---|---|---|---|
| `key` | string | はい | 前の応答に含まれる目次のキー |
| `sections` | string[] | はい | 展開する目次の項目の正確なキー。内部のチャンク ID や表示用のラベルではない。有効なキーに一致するものがない場合、structured 配信は `no_matching_sections` を返し、legacy 配信は使えるキーの一覧を含むメッセージを返す |
| `response_format` | string | いいえ | `legacy` または `structured`（実験的）。省略すると、キーに保存された形式を使う（[structured 配信](/ja/stm/compression/#structured-chunk-delivery)を参照） |

### `stm_proxy_read_more`

`progressive` の応答の次のチャンクを読み取ります。

| パラメーター | 型 | 必須 | 説明 |
|---|---|---|---|
| `key` | string | はい | progressive の応答のキー |
| `offset` | integer | いいえ | 再開位置の文字オフセット（デフォルト `0`） |
| `limit` | integer | いいえ | この呼び出しで返す文字数。structured 配信では Unicode のコードポイント数で数え、シリアライズ後の上限に収めるため、返る内容が短くなることがある |
| `response_format` | string | いいえ | `legacy` または `structured`（実験的）。省略すると、キーに保存された形式を使う |

どちらのツールも、共通の出力スキーマ `ContinuationOutput` を宣言します。選択キーの TTL は、選択に成功した場合にだけ更新されます。

> legacy 配信では、エージェントは標準の `PROGRESSIVE_FOOTER_TOKEN`（`\n---\n[progressive: chars=`）で分割してください。`\n---\n` だけを使うと、Markdown の水平線や YAML の区切りと衝突します。

### `stm_proxy_describe_tool`

上流のツールを実行せずに、登録済みツールの完全なメタデータを、サイズに上限のあるページで読み取ります。ホストの説明文の長さ制限によって、エージェントに渡されたツールの説明が途中で切れた場合の復旧手段です。STM の `{prefix}__{tool}` という名前を、ホストが追加する `mcp__server__` の接頭辞を**付けずに**渡してください。

| パラメーター | 型 | 必須 | 説明 |
|---|---|---|---|
| `name` | string | はい | STM の `{prefix}__{tool}` という名前 |
| `part` | string | いいえ | `description`（デフォルト。上書きを反映した、実際に有効な説明）、`input_schema`、または `upstream_description` |
| `offset` | integer | いいえ | 再開位置の文字オフセット（デフォルト `0`） |
| `limit` | integer | いいえ | 1 ページの文字数。1～16000（デフォルト `4000`） |
| `generation` | string | いいえ | 前のページの継続トークン |

各ページには `text`、`format`、`total_chars`、`generation`、`next_offset` が含まれます。続きは、同じ `name`、`part`、`generation` を使い、`next_offset` を次の `offset` として渡して読み取ります。`next_offset` が null なら読み取りは完了です。`generation` が変わった場合はメタデータが更新されているため、`generation` を付けずに、オフセット `0` からやり直してください。引数の説明や例を取得するには、`input_schema` を明示的に選びます。各ページの `text` を連結してから JSON として解析してください。`limit` は上限であり、その文字数が必ず返るわけではありません。結果全体の 16384 バイトの上限により、ページが短くなることがあります。

`upstream_description` は、`description_override` によって置き換えられる前のテキストを返します。運用者が `MEMTOMEM_STM_PROXY__RECOVER_UPSTREAM_DESCRIPTION=true` を設定し、上書きも設定した場合にだけ使えます。デフォルトでは無効です。上書きは、モデルに何を伝えるかを決めるためのものです。元のテキストを渡すと、まさにその対象であるモデルに対して上書きが無意味になってしまいます。

<a id="feedback"></a>
## フィードバック

### `stm_surfacing_feedback`

関連メモリを評価すると、その結果がしきい値の自動調整に使われます。デフォルトの `full` の[ブロックの形式](/ja/stm/surfacing/#block-style)では、各メモリに `memory_id` があるので、1 件ずつ評価できます。`not_relevant` または `already_known` と評価すると、次の自動提示の際にそのメモリだけが無効になります。

| パラメーター | 型 | 必須 | 説明 |
|---|---|---|---|
| `surfacing_id` | string | はい | 関連メモリのフッターに表示される ID |
| `rating` | string | いいえ | `helpful` / `partially_helpful` / `not_relevant` / `already_known`（1 件だけ評価する場合） |
| `memory_id` | string | いいえ | 1 件の評価の対象となるメモリ |
| `ratings` | object[] | いいえ | メモリごとの評価をまとめて渡す。それぞれ `memory_id` と `rating` を含む（1 件だけ評価するフィールドとは同時に使えない） |

### `stm_compression_feedback`

圧縮で必要な情報が失われたときに報告します。このフィードバックは今後の圧縮の改善に使われます。今回の応答から失われた内容は復元できません。これまでの報告は `stm_admin(action="compression_stats")` で確認できます。

| パラメーター | 型 | 必須 | 説明 |
|---|---|---|---|
| `server` | string | はい | 上流サーバー名 |
| `tool` | string | はい | 上流のツール名。クライアント側の `prefix__tool` ではない。このプロキシに登録されていないツールを指定した報告は拒否される |
| `missing` | string | はい | エージェントに必要だったのに受け取れなかった内容。プライバシーの確認で検出されたテキストは `[not stored: withheld by the privacy screen]` として保存され、その旨が応答に示される |
| `kind` | string | いいえ | 分類のヒント |
| `trace_id` | string | いいえ | 使える場合は Langfuse のトレース ID |

<a id="observability-and-admin--stm_admin"></a>
## 可観測性と管理 — `stm_admin`

以前は 8 つの可観測性機能が、それぞれ独立した MCP ツールでした。現在は 1 つのディスパッチャーのアクションになっているため、可観測性を有効にしても、エージェントのツール一覧で使う枠は 8 つではなく 1 つで済みます。

| パラメーター | 型 | 必須 | 説明 |
|---|---|---|---|
| `action` | string | はい | アクション名。`help` を指定すると、すべてのアクションのパラメーターを一覧表示する |
| `params` | object | いいえ | アクションの引数。例: `{"tool": "mem_search"}` |

同じ内容を確認できる CLI コマンドは、`mms stats`、`mms health`、`mms tune` です。

| アクション | パラメーター | 報告する内容 |
|---|---|---|
| `proxy_stats` | — | トークンの節約量、キャッシュのヒット数、ツールごとの呼び出し履歴。実測値がある場合は `Stage latency` 行も表示する。これは、各呼び出しの整形 + 圧縮 + 関連メモリの提示の合計時間の p50/p95/p99 で、LTM の検索を含み、上流からの取得は含まない。Core の検索ヒントは、テキストではなく件数（`last: N hint(s)`）で表示する |
| `proxy_health` | — | 上流サーバーへの接続とプロキシの状態。上流サーバーごとに、**検出した**ツール数と実際に**公開した**ツール数を報告するため、公開条件によって生じた差がすぐにわかる。関連メモリのサーキットブレーカーの状態と、外部のツールグラフによる公開判定が有効な場合はその状態も表示する。`startup connect failed` 行とフィードバック DB のエラーには、メッセージではなく例外の種類（例: `ConnectError`、`DatabaseError (SQLITE_CORRUPT)`）を表示する |
| `proxy_cache_clear` | `server`, `tool` | キャッシュを消去する。絞り込みなしの場合は、SQLite の応答キャッシュとメモリ上の関連メモリのキャッシュの両方を消去する。絞り込み（`server`、`tool`）を指定した場合の対象は応答キャッシュだけ。関連メモリのキャッシュはクエリのハッシュをキーとし、サーバーやツールの区別がないため。起動時専用のツールグラフの問い合わせキャッシュには触れない |
| `surfacing_stats` | `tool`, `since`, `limit` | `events_total`、`distinct_tools`、`total_feedback`、ツールごとの内訳、評価の分布、役に立った割合、件数を設定できる最近の記録。`since` は ISO-8601 のタイムスタンプ。`limit` のデフォルトは `10` で、`0` にすると最近の記録を表示しない。該当する件数がある場合は、`Withheld:`（ホールドアウトのイベント。上の件数には含まない）と `Opportunities:`（保存された機会の行、このプロセスでサンプリング対象外になった件数、`by decision` の内訳）も表示する。正常なスキップの理由には、`empty_render`（表示する内容がない）、`sensitive_query`（クエリまたは生の引数が、LTM に送る前に認証情報やメールアドレスのパターンに一致）、`upstream_disabled`、`cancelled`（判定の前に呼び出しが取り消された）がある。状態の判定では、`empty_render` を完了した検索として数え、`cancelled` は除外する。STM が認識しない `score_scale` は `unrecognized` と表示し、リランカーはモデル ID ではなく `reranker reported` とだけ表示する。STM の定義にない評価や判定は `other` に数える |
| `selection_stats` | — | ツールの選択と実行のテレメトリ。`proxy.selection_telemetry.enabled = true` が必要で、設定するとプロキシが JSONL ログを書き込む。このアクションはログを読み取り、イベント数、順位付けのバージョンごとの選択数、サーバーとツールごとの選択数、実行の成功 / エラーとレイテンシーのパーセンタイル、公開条件による除外理由の件数を集計する。このプロセスの書き込みカウンター（書き込んだイベント / サンプリング対象外 / 秘匿化による破棄 / 書き込みエラー）も表示する。集計するのは使用中のログだけで、ローテーションしたバックアップは存在を示すだけで解析しない |
| `compression_stats` | `tool` | 圧縮に関するフィードバックの、ツールごとの件数。MCP のツール名の文法に合わない名前は、まとめて `(unrecognized)` に数える |
| `progressive_stats` | `tool` | progressive で圧縮した呼び出しの、応答ごとの続きの取得率と到達範囲。最初のチャンクと、続きを読む `stm_proxy_read_more` の呼び出しは、それぞれ `progressive_reads` の 1 行になる。集計はキャッシュのキーごとにまとめるため、続きを 5 回読んだ応答も、1 回も読まなかった応答も、同じ重みになる。合計の読み取り数、合計の応答数、続きの取得率、配信した平均文字数、全体の平均文字数、平均の到達範囲、ツールごとの内訳を報告する。主となる `PROGRESSIVE` ストアの経路が失敗し、キャッシュせずに全文をそのまま渡す動作に切り替わった回数も報告するため、ストアの障害を見落とさない。記録された最初と続きのペイロードの文字数、作成 / 続きの区別がない以前の読み取りイベントの数も報告する。文字数にはフッターと関連メモリを含まず、繰り返し読み取った分は再び数える |
| `tuning_recommendations` | `since_hours`, `tool` | 最近のフィードバックに基づく、ツールごとの自動調整の推奨。`since_hours` のデフォルトは `24.0` で、0 より大きい値が必要。`"inf"` を指定すると、保持されている行をすべて読み取る。空の `tool` に一致するツールはないため、すべてを分析するには省略する |

STM 自身のツールで、`tool` のように `null` を受け付けるテキスト引数に送った文字列は、そのまま値として使われます。たとえば `"tool": "null"` は、`null` という名前のツールを意味します。値を指定しない場合は、引数を省略するか、JSON の `null` を送ってください。

<a id="proxied-upstream-tools"></a>
## プロキシ経由の上流ツール

登録した上流の MCP サーバーのツールは、`{prefix}__{tool}` という形式の名前で STM を通してプロキシされます。たとえば次のとおりです。

```bash
mms add filesystem --command npx \
  --args "-y @modelcontextprotocol/server-filesystem ~/projects" \
  --prefix fs
# filesystem's read_file becomes fs__read_file
```

STM は上流のツールをすべて 1 対 1 で公開するわけではなく、公開時に条件を確認します。接続が切れたサーバーのツール、認証情報に見える文字列をメタデータに含むツール、名前が衝突するツールは、エージェントに公開されません。`stm_admin(action="proxy_health")` の検出数と公開数を比べると、差がわかります。名前が MCP のツール名の文法（`[A-Za-z0-9._-]`、1～128 文字）に合わないツールは、64 文字の上限とは別に、そもそもプロキシされません。`proxy_health` はこれを検出数に含め、そのサーバーに `not proxied` 行を追加します。

プロキシしたツールの**タイトル**、つまり MCP のツール選択 UI（例: Claude Code の `/mcp`）が表示する `annotations.title` フィールドには、出どころがわかるように `[{server}]` が自動的に付きます。`filesystem` サーバーの `Read file` ツールは `[filesystem] Read file` と表示されます。これは、ツールを呼び出すときに使う `{prefix}__{tool}` という名前とは別のもので、上流のツールに `annotations.title` がある場合にだけ適用されます。

エージェントが `fs__read_file` を呼び出すと、付属のプロキシは **CLEAN → COMPRESS → SURFACE** を実行します。圧縮した応答に、提示する関連メモリがあれば添えて返し、応答を LTM に書き戻すことはありません。注釈付きの複数ブロック応答と、実験的な structured 配信で上流の `structuredContent` またはテキスト以外の内容を含む成功応答は例外です（[圧縮方式](/ja/stm/compression/)を参照）。

> 仕組みの詳細は、[関連メモリの自動提示](/ja/stm/surfacing/)と[圧縮方式](/ja/stm/compression/)を参照してください。
