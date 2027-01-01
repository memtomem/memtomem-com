---
title: ハイブリッド検索
description: BM25 によるキーワード検索と密ベクトル検索の結果を RRF で統合する仕組みと、検索の調整方法を説明します。
---

> memtomem を初めて使う場合は、先に[セッションをまたぐメモリ](/ja/ltm/memory-persistence/)のチュートリアルで、基本的な検索の流れを体験してください。

memtomem のハイブリッド検索は、キーワード検索とセマンティック検索を組み合わせます。1 つのクエリで、語句の正確な一致と意味の近さの両方を使えます。

<a id="why-both"></a>
## 両方を使う理由

キーワード検索は、`mem_search` や `FastAPI` のような正確な名前を見つけます。ベクトルモデルは、意味が埋め込み空間に分散しにくいこうした名前をよく見落とします。セマンティック検索は、「デプロイの方法は？」のような質問から、別の言い回しで書かれた文書を見つけます。両方を実行して順位を統合すれば、どちらの場合にも対応できます。

<a id="search-architecture"></a>
## 検索の構成

埋め込みプロバイダーが有効な場合、BM25 とベクトル検索を並行して実行し、RRF で統合します。`embedding.provider=none` の場合（Minimal プリセットを含む）は、キーワード検索だけを行います。

<figure class="flow-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 542" role="img" aria-labelledby="search-flow-title search-flow-desc">
<title id="search-flow-title">memtomem が検索結果を順位付けする流れ</title>
<desc id="search-flow-desc">mem_search または mm search のクエリは、BM25 のキーワード検索とベクトル検索を並行して実行します。RRF 統合が 2 つの順位を 1 つにまとめます。リランクを有効にした場合だけ、次にクロスエンコーダーのリランカーが動作します。デフォルトでは無効です。どちらの検索も出典フィルターを適用し、BM25 は候補数の上限より前に、ベクトル検索は最近傍の候補プールの中で適用します。リランクの後に出典フィルターをもう一度確認し、有効期間フィルターを実行して、上位の結果をデフォルトで 10 件返します。embedding.provider=none の場合は、BM25 だけが動作します。</desc>
<defs><marker id="search-flow-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fd-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
<rect class="fd-box" x="140" y="16" width="200" height="48" rx="8"/>
<text class="fd-title" x="240" y="38" text-anchor="middle">クエリ</text>
<text class="fd-note" x="240" y="56" text-anchor="middle">mem_search · mm search</text>
<path class="fd-arrow" d="M 240 64 V 84 H 130 V 104" marker-end="url(#search-flow-head)"/>
<path class="fd-arrow" d="M 240 84 H 350 V 104" marker-end="url(#search-flow-head)"/>
<rect class="fd-stage" x="30" y="106" width="200" height="72" rx="8"/>
<text class="fd-title" x="130" y="132" text-anchor="middle">BM25</text>
<text class="fd-note" x="130" y="152" text-anchor="middle">SQLite FTS5</text>
<text class="fd-note" x="130" y="169" text-anchor="middle">正確な語句</text>
<rect class="fd-stage" x="250" y="106" width="200" height="72" rx="8"/>
<text class="fd-title" x="350" y="132" text-anchor="middle">ベクトル検索</text>
<text class="fd-note" x="350" y="152" text-anchor="middle">sqlite-vec</text>
<text class="fd-note" x="350" y="169" text-anchor="middle">意味の近さ</text>
<path class="fd-arrow" d="M 130 178 V 196 H 240 V 214" marker-end="url(#search-flow-head)"/>
<path class="fd-arrow" d="M 350 178 V 196 H 240"/>
<rect class="fd-box" x="140" y="216" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="239" text-anchor="middle">RRF 統合</text>
<text class="fd-note" x="240" y="258" text-anchor="middle">1 つの順位 · k = 60</text>
<path class="fd-arrow" d="M 240 268 V 300" marker-end="url(#search-flow-head)"/>
<rect class="fd-optional" x="140" y="302" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="325" text-anchor="middle">リランク</text>
<text class="fd-note" x="240" y="344" text-anchor="middle">任意 · デフォルトで無効</text>
<path class="fd-arrow" d="M 240 354 V 386" marker-end="url(#search-flow-head)"/>
<rect class="fd-box" x="140" y="388" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="411" text-anchor="middle">フィルター</text>
<text class="fd-note" x="240" y="430" text-anchor="middle">出典の再確認 · 有効期間</text>
<path class="fd-arrow" d="M 240 440 V 472" marker-end="url(#search-flow-head)"/>
<rect class="fd-mem" x="140" y="474" width="200" height="52" rx="8"/>
<text class="fd-title" x="240" y="497" text-anchor="middle">結果</text>
<text class="fd-note" x="240" y="516" text-anchor="middle">top_k、デフォルト 10</text>
</svg>
<figcaption>デフォルトの検索経路です。出典フィルターは両方の検索の中で動作し、リランクの後にもう一度確認されます。<code>embedding.provider=none</code> の場合（Minimal プリセットを含む）は、BM25 だけが動作します。</figcaption>
</figure>

| エンジン | 基盤 | 得意なこと |
|---|---|---|
| **BM25** | SQLite FTS5 | 正確なキーワードや語句の一致。「FastAPI」「mem_search」のような固有の識別子に強い。デフォルトの `unicode61` トークナイザーでは、0.8.1 以降でインデックス化した日本語と中国語のテキストの中の単語も見つかる |
| **ベクトル検索** | sqlite-vec + ONNX/Ollama/OpenAI の埋め込み | 意味の近さ。「デプロイの方法」→「デプロイのチェックリスト」を見つけられる |
| **RRF 統合** | Reciprocal Rank Fusion | 両方のエンジンの順位を統合し、最終スコアにする |

BM25 でパスを使って補助的に検索する際は、拡張子を除いたファイル名だけをインデックス化します（`octopus` で `octopus.md` が見つかります）。そのため、メモリディレクトリ内のサブフォルダ名で検索しても、その中のファイルは見つかりません。既存のデータベースは、0.7.9 で初めて開いたときに、このフィールドを一度だけ書き換えます。その後、0.7.8 以前のバージョンで同じデータベースにファイルを書き込んだり移動したりすると、`mm index <memory dir> --force` または FTS の再構築を実行するまで、その行ではパス全体が一致の対象に戻ります。

埋め込みサーバーに接続できないなど、ベクトル検索でエラーが発生しても、残りの結果は返されます。結果がある場合は、`semantic search failed for this query — results may be incomplete` という通知が付きます。通知は、`mem_search` の compact 出力の末尾、structured 出力の `hints` 配列、`mm search` の stderr、`mem_ask` の根拠付きプロンプトに表示されます。結果がキーワード検索だけによるものとは限りません。セッション要約の補助検索が、ベクトル検索の結果を追加することがあります。埋め込みの不一致によってベクトル検索がスキップされた場合は、対処方法を示す別の通知が表示されます。結果が空の場合の表示は従来どおりです。

<a id="reranker-pool-tuning"></a>
## リランカーの候補プールの調整

リランクを有効にすると、リランカーは `max(response_top_k, min_pool, min(max_pool, int(oversample * response_top_k)))` で求めた件数の候補を評価します。デフォルト（oversample `2.0`、min_pool `20`、max_pool `200`）では、`top_k=10` のときに要求件数の 2 倍の候補を評価し、`top_k` が大きいほどプールも広がります。プールが要求した `top_k` を下回ることはないため、`max_pool` によって大きなリクエストが切り詰められることはなくなりました。ただし、返る件数は一致した候補の数までです。デフォルトのモデルを含め、英語専用とわかっているモデルは、ほかの文字で書かれた単語を含むクエリには使われません（0.8.1）。次の設定で調整します。

| キー | 環境変数 | デフォルト | 説明 |
|---|---|---|---|
| `rerank.oversample` | `MEMTOMEM_RERANK__OVERSAMPLE` | `2.0` | `response_top_k` に対するプールの倍率 |
| `rerank.min_pool` | `MEMTOMEM_RERANK__MIN_POOL` | `20` | 下限。リランカーが評価する候補はこれより少なくならない |
| `rerank.max_pool` | `MEMTOMEM_RERANK__MAX_POOL` | `200` | 倍率を掛けたプールの上限。`top_k` または `min_pool` の方が大きければ、そちらを優先 |

`mem_config` と Web UI の設定は、動作中のプロセスでこれらのキーと `rerank.enabled` を変更します。`mm config set`（例: `mm config set rerank.oversample 3.0`）は値を保存しますが、動作中の MCP サーバーは再起動するまで現在の値を使い続けます。この方法で Cohere のリランクを無効にした場合、再起動するまで、サーバーがクエリと候補のテキストを Cohere に送り続けることがあります。リランカーのモデル選択を含むその他の `rerank.*` キーは、[環境変数のリファレンス](/ja/ltm/configuration/)で説明しています。

<a id="semantic-chunking"></a>
## 意味のまとまりでのチャンク分割

インデックス化では、対応する文書を構造に基づいて意味のある単位に分割し、その後で短いセクションを結合します。

| チャンカー | 対象 | 動作 |
|---|---|---|
| **Markdown** | `.md` ファイル | 見出しのレベルで分割し、階層を保持する |
| **構造化データ** | `.json`、`.yaml`、`.yml`、`.toml` ファイル | 最上位のキーで分割する。設定で再帰モードも使える |
| **コード** | Python、JavaScript、TypeScript、Go、Rust、Java、C、C++、C#、Kotlin、Swift、Ruby、シェルのファイル | `code` extra をインストールしていれば関数 / クラス単位で、なければ空行と行数の上限で分割する |

非常に短いセクションは、隣り合う兄弟セクションと `indexing.target_chunk_tokens`（デフォルトは `384`）まで順にまとめ、各チャンクに検索に十分な情報を持たせます。`target_chunk_tokens=0` を設定するとこの処理が無効になり、小さなセクションもそれぞれ独立したチャンクになります。

ディレクトリのインデックス化では、[`indexing.supported_extensions`](/ja/ltm/configuration/) にある拡張子だけを対象にし、ほかのファイルはスキップします。専用の分割方法がないテキスト形式をリストに追加した場合は、空行と行数の上限で分割します。

<a id="incremental-indexing"></a>
## 差分インデックス化

全体を再インデックス化せず、変更されたチャンクだけを更新します。

1. 各チャンクの **SHA-256 ハッシュ**を保存する
2. 再インデックス化のときにハッシュを比較し、変更を検出する
3. 変更されたチャンクだけを再び埋め込む

大量の文書でも、インデックス化の負荷を最小限に抑えられます。

<a id="search-scope-and-maintenance"></a>
## 検索範囲と保守

検索範囲は名前空間で指定できます。フォルダからの自動設定はデフォルトで無効です（`namespace.enable_auto_ns=false`）。名前空間を明示するか、パスのルールを使うか、自動設定を有効にしてください。エージェントごとの名前空間は、範囲を指定しない検索にはデフォルトで含まれません。詳しくは[マルチエージェント連携](/ja/ltm/multi-agent/)を参照してください。

structured 形式の検索応答は、使われた `score_scale`（`rrf`、`bm25`、`dense`、`none`、`rerank`）を示します。異なる尺度を 1 つの固定しきい値で比べないでください。STM などのクライアントは、このメタデータを使って、尺度に応じた絞り込みを適用または停止します。

`mem_search` の structured 応答は、空の場合も含めて、常に最上位に `recorded` キーを持ちます。デフォルトの記録モードでは `true`、`record=false` では `false` です。この値でわかるのは記録モードだけです。実際に書き込まれたかどうかは判断できません。compact と verbose の出力は変わらず、0.6.8 より前のサーバーはこのキーを返しません。応答時間に厳しい上限がある呼び出し元は、`deadline_ms`（ミリ秒単位の正の整数）を渡して、サーバー側の処理時間を制限できます。

0.8.1 以降、compact と verbose の出力は、一致ごとに 500 文字ではなく最大 2,000 文字を表示します。それより長い一致の末尾には、残りを返す呼び出しが示されます。

検索の品質に影響する保守機能と統合後の処理には、ほぼ重複する内容の検出、時間による減衰、アクセス / 重要度 / エンティティによる加点、MMR による多様性のリランク（時間による減衰とスコアの加点の後に実行）、TTL による期限切れ、自動タグ付けがあります。それぞれの環境変数と一緒に、[環境変数のリファレンス](/ja/ltm/configuration/)で説明しています。

<a id="retrieval-benchmark-v2"></a>
## 検索ベンチマーク v2

現在のホールドアウト評価では、移植可能な qrels と、ハッシュで固定したコーパスおよびクエリを使い、英語、韓国語、言語間の各トラックで合計 120 件の二言語クエリを評価します。従来の 48 ファイル、192 チャンク、100 クエリの回帰テストを置き換えるものではなく、補完するものです。

1 回の段階的な k スイープの結果、製品のデフォルトを維持しました。`top_k=10`、BM25 / 密ベクトルの候補数 `50/50`、`rrf_k=60`、リランク無効です。`top_k=5` で候補数 100 とする設定は、今後検証する候補にすぎません。デフォルトを変更する前に、5 回 / 10 回の反復検証が必要です。

<a id="filter-boundaries"></a>
## フィルターの適用範囲

プロジェクトのスコープは検索時に適用されます。タグのフィルターは、BM25 と recall では SQL で適用されます。一方、密ベクトル検索では、件数に上限のある最近傍プールを取得した後に確認するため、プールの外にあるまれなタグの一致を見逃すことがあります。BM25 でタグを使って絞り込む場合も、クエリの語句が一致する必要があります。タグのテキスト自体は FTS でインデックス化されません。

出典の部分文字列 / glob フィルターは、両方の検索の中で適用され、リランクの後にもう一度確認されます。BM25 は、候補数の上限より前に SQL で適用します。ベクトル検索は、件数に上限のある最近傍プールの中で確認するため、タグと同じく、プールの外にあるまれな出典の一致を見逃すことがあります。有効期間フィルターは、リランクの後に実行されます。すべてのフィルターを同じ SQL の事前フィルターとみなしたり、絞り込んでも必ず `top_k` 件の結果が返ると考えたりしないでください。
