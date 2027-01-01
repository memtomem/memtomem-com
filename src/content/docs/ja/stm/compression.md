---
title: 圧縮方式
description: 10 種類の圧縮方式、自動選択の仕組み、クエリを踏まえた上限の配分を説明します。
---

> 初めて使う場合は、先に [STM の概要](/ja/stm/overview/)でパイプライン全体を確認してください。

STM を経由する MCP ツールの応答は、エージェントに届く前にすべて圧縮の段階を通ります。上流サーバーへの直接の呼び出しは STM を通りません。経由した応答が設定した上限を超えると、STM は内容の種類に応じた方式で圧縮します。

**例外: 注釈付きの複数ブロック応答** — 成功応答（`isError` ではないもの）にテキストブロックが 2 つ以上あり、そのいずれかにメタデータ（`annotations` または `_meta`）が付いている場合、STM は応答を 1 つの文字列として圧縮せず、ブロックの区切りを保ちます。各テキストブロックを個別に整形し、生のテキストを `max_upstream_chars` で制限し、整形後のテキストをツールの文字数の上限（`max_result_chars`。トークン数の上限を設定している場合は `max_result_tokens`）で切り詰めます。保持率の下限は適用しません。ブロックのメタデータ、テキスト以外の内容、`structuredContent`、`_meta` は保持され、応答は圧縮、関連メモリの提示、キャッシュなしで返されます（メトリクスの方式は `none→metadata_bypass`）。より多く受け取るには、ツールの上限を引き上げます。`max_upstream_chars` の方が低い場合は、そちらも引き上げてください。[structured 配信](#structured-chunk-delivery)では、上流の `structuredContent` またはテキスト以外の内容を含む成功応答も、同じ経路を通ります。

0.8.1 以降の `legacy` 配信では、テキストブロックだけで構成され、すべてのブロックの `annotations` が同じで、`_meta` も `structuredContent` もない応答には、この例外を適用しません。STM はブロックを 1 つにまとめ、通常どおり圧縮、関連メモリの提示、キャッシュを行います。

Python MCP SDK は、`str` を返すツールのテキストを `structuredContent.result` にもコピーします。0.8.1 以降の `legacy` 配信では、このコピーにも圧縮後のテキストを入れるため、全文がもう一度エージェントに届くことはありません。このような応答はキャッシュされません。ツールの出力スキーマが SDK のデフォルトと異なる場合や、圧縮後のテキストが短くならない場合は、上流のテキストを残します。すべての条件は[上流リポジトリのガイド](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/compression.md#the-sdks-text-copy-in-structuredcontent)にあります。テキストを変更しないようにするには、そのツールに `compression: none` を設定してください。

memtomem-stm は、MCP ツールの応答を内容の種類に応じて自動的に圧縮し、トークンを節約します。方式は合計 10 種類で、内容の種類に応じた 8 種類の圧縮に、自動選択の `auto` と、そのまま渡す `none` が加わります。エージェントに必要な情報を保ちながら、応答を小さくします。どれを選べばよいかわからない場合は、`auto` のままにしてください。その場で結果を返せる方式の中から、応答ごとに適切なものを選びます。STM の各ページでは、デフォルトの `legacy` 配信を説明しています。実験的な structured 形式は[チャンクの structured 配信](#structured-chunk-delivery)で説明します。

<a id="compression-strategies"></a>
## 圧縮方式の一覧

| 方式 | 対象の内容 | 動作 |
|---|---|---|
| **truncate** | 短いテキスト | 長さの上限で切り詰める（デフォルトの代替方式） |
| **hybrid** | Markdown | 構造を保ち、重要でないセクションを短縮する |
| **selective** | 大きな構造化データ | 2 段階で配信する。先に目次を返し、選ばれたセクションを必要に応じて取得する |
| **progressive** | 大きな内容 | 保持した原文を、カーソルを使って順に配信する |
| **extract_fields** | JSON の辞書 | 最上位の構造を保ち、入れ子の値は代表的なものを残す（0.8.4 以降、省略した文字列は `"..."` と表示） |
| **schema_pruning** | JSON の配列 | スキーマを保ちながら再帰的に抜き出す |
| **skeleton** | API ドキュメント | 見出しと本文の最初の行を残す |
| **llm_summary** | 複雑なテキスト | LLM による要約（OpenAI/Anthropic/Ollama）。タイムアウトあり（デフォルト 60 秒） |
| **auto** | すべての種類 | 内容に応じて圧縮方式を自動で選ぶ |
| **none** | — | 圧縮せずに原文をそのまま渡す |

`selective` の目次では、各 Markdown セクションに見出し行が残ります。見出しは Markdown の規則に従います。コードフェンス内の `#` の行は見出しとみなさず、見出しは 3 文字までの空白で字下げでき、末尾の `#` はキーに含まれません（`## Title ##` のキーは `Title`）。JSON の目次では、`number`、`boolean`、`null` など、各値の実際の型を示します。

<a id="auto-selection-logic"></a>
## 自動選択の仕組み

既定の `auto` では、応答の内容に応じて圧縮方式が決まります。

| 内容の種類 | 選ばれる方式 |
|---|---|
| すでに上限に収まっている | `none` |
| 大きな JSON 配列、または大きな配列を含む辞書 | `schema_pruning` |
| 入れ子の JSON 辞書 | `extract_fields` |
| HTTP エンドポイントを含む API ドキュメント | `skeleton` |
| 大きな構造化 Markdown / コードの多いテキスト | `hybrid` |
| その他のテキストまたは単純な JSON | `truncate` |

`selective`、`progressive`、`llm_summary` は、明示的に指定した場合にだけ使われます。やり取りの手順が変わったり、外部の遅延が加わったりするため、`auto` がこれらを選ぶことはありません。

512 階層を超えて入れ子になった JSON は、JSON として扱いません。JSON 用の圧縮はテキストとしての処理に切り替わるため、そのような応答でも呼び出しは失敗せず、ほかのテキストと同じように圧縮されます。

<a id="query-aware-budget-allocation"></a>
## クエリを踏まえた上限の配分

圧縮では、エージェントの現在のクエリを考慮し、関連するセクションに多くのトークンを割り当てます。`selective` / `hybrid` / `schema_pruning` / `skeleton` は、目次の項目も、現在のクエリに対する BM25 の関連度で順位付けします。同じ条件なら BM25 スコアは一定です。このスコアはオフラインで分析できるよう、選択テレメトリに記録されます（[環境変数](/ja/stm/configuration/)を参照）。

上限は `max_result_chars` または `max_result_tokens` で指定できます。トークン数の上限には `chars_per_token` と `token_estimation_mode`（`static` または Unicode を考慮する `unicode`）を使います。`consumer_model` と `context_budget_ratio` を設定すると、受け取るモデルのコンテキストウィンドウに合わせて結果を制限できます。上流サーバーごと、ツールごとの値は、プロキシのデフォルトより優先されます。

<a id="json-safety"></a>
## JSON の安全性

JSON 用の段階では、圧縮後に厳密な JSON として再びシリアライズします。`NaN`、`Infinity`、`-Infinity` などの有限でない値は、JSON として出力する前に `null` に変換されるため、後続のパーサーが Python 独自の拡張表記を受け取ることはありません。JSON の各段階では、上限が小さくなるにつれて出力も段階的に小さくなります。legacy 配信での例外は、単独の `selective` です。まず各項目のプレビューを縮めますが、項目を省くと選択の仕組みが成り立たなくなるため、セクション数が非常に多い場合は、プレビューがなくても目次全体が上限を超えることがあります。

<a id="zero-information-loss-progressive-delivery"></a>

<a id="progressive-delivery"></a>
## progressive 配信

`progressive` は、保持した内容を順に配信します。ただし、下の復元できる範囲に従います。

1. 最初の応答で、目次（TOC）と最初のチャンクを配信する
2. エージェントが `stm_proxy_read_more(key, offset)` を呼び出し、カーソルを使って続きのチャンクを受け取る
3. 内容全体を順に確認できる

legacy 配信では、progressive のすべてのチャンクが標準のフッター `\n---\n[progressive: chars=<n>]` で終わります。エージェントは、`memtomem_stm.proxy.progressive` からエクスポートされる `PROGRESSIVE_FOOTER_TOKEN` の文字列全体で分割する必要があります。`\n---\n` だけで分割すると、内容に Markdown の水平線や YAML の区切りが含まれる場合、気付かないうちにデータが失われます。

`stm_admin(action="progressive_stats")` では、progressive 配信で応答ごとに続きを取得した割合と取得範囲を確認できます。主ストアの障害で応答をそのまま渡した件数も表示されます（[MCP ツール](/ja/stm/mcp-tools/)を参照）。[`mms stats`](/ja/stm/cli/#mms-stats) は同じテレメトリをディスクから読み取り、生成した文字数と配信した文字数を比べる **Progressive delivery** ブロックを表示します（`--json` では `progressive`）。

応答キャッシュは、`content`、`structuredContent`、`_meta` を含む標準の MCP エンベロープを保持します。古いキースキーマのキャッシュは、異なるバージョンを混在させずに、一度だけ空になります。0.8.5 または 0.8.6 へのアップグレードでも一度空になります。STM の progressive のフッター（`\n---\n[progressive: chars=`）を引用した上流の結果は、`stm_proxy_read_more(key="…")` の呼び出しも含む場合を除いてキャッシュされます。

<a id="structured-chunk-delivery"></a>
## チャンクの structured 配信

:::caution[実験的機能]
チャンクの structured 配信（`delivery_format: "structured"`）は 0.7.0 で追加された実験的な機能で、既定では無効です。テストは実施していますが、実運用での利用例がまだ少ないため、既定の `legacy` 配信に比べて仕様が大きく変わる可能性があります。
:::

`delivery_format: "structured"` は、全体（`MEMTOMEM_STM_PROXY__DELIVERY_FORMAT`）、上流サーバー、`tool_overrides` のエントリのいずれかに設定します。最も範囲の狭い設定が優先されます。progressive、selective、hybrid のキーは、発行時の形式を保ちます。続きを取得するツールでは、呼び出しごとに `response_format`（`legacy` または `structured`）で形式を変更できます。

- **ペイロード**: 条件を満たすテキストだけの応答では、STM はバージョン付きの JSON エンベロープをテキストブロックに入れます。続きの応答では、テキストと `structuredContent` の両方で返します。内容と制御フィールドは `stm.payload` から読み取ってください。progressive で読み取る場合は、`content` フィールドをそのまま連結し、`next_offset` を変更せずに次の呼び出しに渡します。上のフッターの規則は legacy 配信にだけ適用され、本文のテキストにフッターの文字列が含まれることもあります。オフセットと上限は Unicode のコードポイント数で数えます。
- **ネイティブのペイロード**: 上流の `structuredContent` またはテキスト以外の内容を含む成功応答（`isError` ではないもの）では、その内容がそのまま保持されます。各テキストブロックは個別に整形され、テキストの合計がツールの文字数の上限で制限されます。圧縮、関連メモリの提示、インデックス化、キャッシュは行われず、続きを取得するキーも付きません。
- **上限**: 文字数の上限は、JSON のエスケープと、続きの応答では両方の表現を含む、シリアライズ後の MCP の結果に適用されます。任意の関連メモリとインデックスの補足情報は、この確認の後に追加されるため、最終的な結果はこれより大きくなることがあります。`selective` と `hybrid` は、圧縮せずに渡す応答にもこの上限を適用します（上限を超えた成功応答の代わりに、目次、progressive 配信、または `budget_exceeded` を返します）。すべてのキーを含む目次が収まらない場合は progressive 配信に切り替わり、内容を 1 文字も届けられないほど上限が小さい場合は `budget_exceeded` を返します。保留中ストアに障害が起きると、`selective` と `hybrid` は上限に収まる短い切り詰めまたは `budget_exceeded` に切り替わります。`progressive` は、全文をそのまま渡さず、続きのキーがない、境界を考慮した切り詰めに切り替わります（収まるものがない場合は `budget_exceeded`）。`legacy` 配信の動作は変わりません。structured の selective と目次モードの hybrid では、キーを使って原文を取得できるため、`retention_floor` を満たす目的で上限を広げることはありません。
- **選択**: 選んだセクションが切り詰められることはありません。選んだキーの内容が保存された上限を超える場合は、キーを減らすか、`response_format: "legacy"` を指定してください。
- **関連メモリ**: メモリは応答のテキストではなく `stm.supplements.surfacing` に入るため、`prepend` を含むすべての `injection_mode` を使えます。
- **キャッシュと統計**: 応答キャッシュのキーには配信形式が含まれます。`mms stats` は、structured の呼び出しを legacy の削減率とは別の `Structured delivery:` 行（`--json` では `compression.structured_delivery`）に表示し、自動調整の保持率の計算にも含めません。

エンベロープのフィールドとエラーコードの一覧は、上流リポジトリの[チャンクの structured 配信のリファレンス](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/compression.md#structured-chunk-delivery)にあります。

<a id="fallback-ladder"></a>
## 段階的な代替処理

保持率の下限（`MEMTOMEM_STM_PROXY__MIN_RESULT_RETENTION`、デフォルト `0.65`）は、過度な圧縮を防ぎます。出力が下限を下回ると、3 段階の代替処理が自動的に動作します。

```
progressive → hybrid → truncate
```

各段階で下限を確認し、満たしていればその方式の出力を使います。ツールごとの `max_result_chars` で切り詰めると保持率が下限を下回る場合は、切り詰める前に文字数の上限を `len(response) * min_result_retention` に引き上げます。

- **最小文字数の切り上げ**: 最小文字数は整数に切り上げられ、プレーンテキストの切り詰めに渡されます。切り詰めは、最小文字数以上の位置にある文または単語の区切りだけを選び、なければ上限で切ります。これは `truncate`、LLM を設定していない `llm_summary`、schema-pruning と skeleton のプレーンテキストへの代替処理、ストアのエラー時の切り替え、最後の truncate の段階に適用されます。
  - 以前は下限に数文字足りずに progressive 配信へ切り替わっていたプレーンテキストの切り詰めも、下限以上の 1 つの結果として届くようになりました。
  - 構造に沿った切り詰めなど、それでも足りない結果では、従来どおり代替処理が行われます。
- **長い文字列を含む JSON オブジェクト**: `truncate` は、キーが 2 つ以上ある JSON オブジェクトで、ほかの内容がすべて上限に収まる場合、すべてのキーを残して最上位の長い文字列だけを切り詰めることができます。0.8.6 以降は、入れ子のオブジェクトや配列を含む場合にも適用され、入れ子の値はそのまま残ります。0.8.5 では、入れ子のないオブジェクトだけが対象でした。それ以外の場合は、テキストを位置で切ることがあります。正確なルールは[上流リポジトリのガイド](https://github.com/memtomem/memtomem-stm/blob/v0.8.6/docs/compression.md#truncate-on-a-json-object-with-long-strings)を参照してください。
- **同じ内容の JSON**: 0.8.5 以降、下限を下回る結果でも、元の応答と同じ JSON であれば（インデントや `\uXXXX` エスケープがなくなっただけの場合など）、代わりの方式に切り替えず、そのまま送ります。
- **明示的な `retention_floor`**: ツールの `retention_floor` はサーバーの設定より優先され、サーバーの設定は全体の段階的な処理より優先されます。`null` は上位の設定を引き継ぎ、明示的な `0` はその階層で無効にします。明示的な `retention_floor` は、`min_result_retention: 0` の場合にも適用されます（上の注釈付きの複数ブロック応答の例外には適用されません）。たとえば `1.0` を設定したツールは、文字数の上限で切り詰められず、全文が保持されます。

`llm_summary` には独自の**タイムアウト**があります。サーバーごと / ツールごとの `llm` ブロックにある `llm_timeout_seconds` フィールド（デフォルト `60` 秒）です。LLM のエンドポイントが遅い場合や応答しない場合でも、プロキシは止まりません。タイムアウトすると STM は `truncate` に切り替え、エージェントには上限に収まる応答が届きます。要約が空、または空白だけの場合は、切り詰めた原文に切り替わります。その結果が保持率の下限を満たせば `llm_summary→llm_empty_fallback` と記録され、満たさなければ、ほかの結果と同じく保持率の確認によって置き換えられます（例: `llm_summary→progressive_fallback`）。エンドポイント自体は応答しているため、空の要約はサーキットブレーカーの失敗に数えません。Anthropic の応答は、最初のブロックだけでなく、すべてのテキストブロックから読み取ります。

<a id="compression-budget-tuning"></a>
## 圧縮の上限の調整

エージェントのフィードバックに応じて、ツールごとの圧縮の上限を自動的に調整します。

- エージェントが**情報の欠落**を報告 → そのツールの保持率を上げる
- エージェントが**応答が長すぎる**と報告 → 保持率を下げる

この調整には `stm_compression_feedback` ツールを使います。蓄積したフィードバックとツールごとの調整は、`stm_admin(action="compression_stats")` で確認できます（[MCP ツール](/ja/stm/mcp-tools/)を参照）。

<a id="recovery-boundaries"></a>
## 復元できる範囲

progressive 配信が保持するのは、上流の上限を適用して整形した原文です。元の応答をバイト単位で無制限に複製したものではありません。保留中の選択データは、デフォルトではメモリ上に置かれ、SQLite への保存は明示的に有効にします。`pending_store: "sqlite"` の場合、保存対象の `selective`、`hybrid`、`progressive` の応答が STM の認証情報のパターンに一致すると、`pending_selections.db` には書き込まれません。SELECTIVE/HYBRID では境界を考慮した切り詰め（`truncate_on_sensitive`）として、PROGRESSIVE では整形後の応答全体（`passthrough_on_sensitive`）として、キャッシュせずに返します。メールアドレスは対象になりません。エントリは TTL に従って期限切れになります。`progressive.ttl_seconds: 0` は直ちに期限切れとなり、最初のチャンクと期限切れの通知が届きます。期限切れの ID を使うとエラーが返り、上流から自動的に再取得することはありません。元の読み取り専用の呼び出しを繰り返すことは、別の明示的な操作です。内容を取り戻すためだけに書き込みを再実行しないでください。

キャッシュのキーは、長さを前置したキーの区切り方と Unicode のシリアライズを使います。キャッシュした応答を上流の接続設定（URL、ヘッダー、接続方式、コマンド）に結び付けるため、設定を変更した後に古い接続の応答が返ることはありません。各行のキーには、データベースの隣に置いた鍵ファイル（データベースのパスに `.key` を付けたもの。デフォルトは `proxy_cache.db.key`）による HMAC を使います。古いキャッシュの行は初期化時に破棄されます（メトリクスとフィードバックは残ります）。そのため、0.7.9 にアップグレードした後、応答キャッシュとツールグラフの問い合わせキャッシュは一度だけ空になります。前のリリースのプロセスが鍵なしの行を書き込み続けないよう、動作中のプロキシを再起動してください。これは LTM のメモリの削除とは別のものです。
