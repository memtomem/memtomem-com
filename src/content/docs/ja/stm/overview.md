---
title: STM の概要
description: memtomem-stm は、AI エージェントに関連メモリの自動提示と応答の圧縮を追加する MCP プロキシです。
---

[STM をブラウザで試す](/ja/stm/)

<a id="what-is-memtomem-stm"></a>
## memtomem-stm とは

memtomem-stm は、AI エージェントと既存の MCP サーバーの間に入る**短期記憶（STM）プロキシ**です。エージェント側のコードを変更しなくても、プロキシを経由する呼び出しに**応答の圧縮**、**関連メモリの自動挿入**、**公開するツールの整理**を追加します。トークンの削減量は、応答の形、設定した上限、作業内容によって異なります。

<a id="use-it-when"></a>
## 役に立つ場面

- **MCP ツールの応答がコンテキストウィンドウからあふれる** — STM は、経由するファイルシステム、GitHub、その他の MCP の応答に、内容に応じた文字数またはトークン数の上限を適用します。
- **エージェントに頼まなくてもメモリを挿入したい** — LTM だけの場合は、エージェントが検索ツールを呼び出します。前段に STM を置くと、条件を満たす応答に、エージェントが別途検索しなくても関連メモリを添えられます。
- **エージェントに見せるツールを整理したい** — STM は公開時に、応答しないサーバー、認証情報を含む説明、名前が重複するツールを一覧から除外します。
- **すぐに元に戻せる形でプロキシを試したい** — STM は既存の MCP サーバーを取り込んでプロキシし、この変更は元に戻せます。`mms eject` は、取り込んだサーバーを元のホスト設定に復元し、STM 導入前の状態に戻します。

<a id="start-in-3-steps"></a>
## 3 ステップで始める

```bash
uv tool install memtomem-stm                             # 1. install
mms init --demo --client auto                            # 2. create a runnable demo + register a detected client
mms doctor                                               # 3. diagnose the complete setup
```

`mms init --demo` は、常に同じ結果を返すデモ用の上流サーバーを作成します。`--client auto` は、検出した対応ホストに登録します。後から登録を変更するには、`mms register --client claude`、`--client codex`、`--client auto` を使います。プロキシ経由の呼び出し、メトリクス、重複の整理、ロールバックまでの全手順は、[MCP サーバーに STM を追加](/ja/stm/first-proxy/)にあります。

<a id="core-capabilities"></a>
## 主な機能

- **関連メモリの自動提示** — STM は、条件を満たす呼び出しからクエリを抽出します。LTM を検索する前にツール名のパターン、レート制限、クエリの間隔を確認し、取得したメモリも挿入前に絞り込みます。自動提示は上流サーバーごとに切り替えられるため（`mms surfacing <server> on|off`）、特定のサーバーの応答だけを対象から外せます。[関連メモリの自動提示](/ja/stm/surfacing/)を参照してください。
- **応答の圧縮** — 内容の種類（JSON、Markdown、API ドキュメント、自由形式のテキストなど）に応じて 10 種類の方式から自動選択します。クエリを踏まえた順位付けと、より安全な JSON 出力の段階も備えています。[圧縮方式](/ja/stm/compression/)を参照してください。
- **公開するツールの整理** — STM は、すべての上流ツールをそのまま中継せず、公開時に一覧を整理します。応答しないサーバーのツール、認証情報を漏らす説明、重複した名前や長すぎる名前は、エージェントに表示されません。名前が MCP のツール名の文法（`[A-Za-z0-9._-]`、1～128 文字）に合わないツールは、プロキシされません。ポリシーは `exposure.profile`（`strict` がデフォルト / `review` / `explore`）で調整します。`stm_admin(action="proxy_health")` は「N discovered / M advertised」を報告します。
- **元に戻せる取り込み** — 取り込んだ上流サーバーは元の登録先を記録しているため、`mms list` の ORIGIN 列で、直接登録したサーバーと取り込んだサーバーを区別できます（`*` はホスト側の元の登録を prune 済みであることを示します）。`mms eject` は、復元を検証してから STM のエントリを削除します。

<a id="how-it-works"></a>
## 仕組み

<figure class="flow-diagram">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 430" role="img" aria-labelledby="stm-flow-title stm-flow-desc">
<title id="stm-flow-title">ツール呼び出しが memtomem-stm を通る流れ</title>
<desc id="stm-flow-desc">AI エージェントがツール呼び出しを memtomem-stm プロキシに送り、プロキシが上流の MCP サーバーに転送します。テキストの応答は通常、CLEAN、COMPRESS、SURFACE の 3 段階を通って戻ります。一覧の後で説明する応答は、COMPRESS と SURFACE を省略します。SURFACE は memtomem（LTM）を検索し、関連性の確認を通過したメモリがあれば追加します。エージェントは、そのメモリが付いた応答を受け取ります。</desc>
<defs><marker id="stm-flow-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="fd-head" d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
<rect class="fd-box" x="90" y="16" width="300" height="56" rx="8"/>
<text class="fd-title" x="240" y="40" text-anchor="middle">AI エージェント</text>
<text class="fd-note" x="240" y="60" text-anchor="middle">Claude Code · Codex CLI などのクライアント</text>
<path class="fd-arrow" d="M 135 72 V 120" marker-end="url(#stm-flow-head)"/>
<text class="fd-label" x="145" y="100">呼び出し</text>
<path class="fd-arrow" d="M 345 160 V 74" marker-end="url(#stm-flow-head)"/>
<text class="fd-label" x="335" y="94" text-anchor="end">応答</text>
<text class="fd-label" x="335" y="110" text-anchor="end">+ メモリ（あれば）</text>
<rect class="fd-proxy" x="20" y="122" width="440" height="188" rx="10"/>
<text class="fd-title" x="36" y="148">memtomem-stm</text>
<text class="fd-note" x="36" y="167">任意のプロキシ</text>
<text class="fd-label" x="36" y="232">呼び出しを転送</text>
<rect class="fd-stage" x="250" y="160" width="170" height="32" rx="6"/>
<text class="fd-stage-text" x="335" y="181" text-anchor="middle">SURFACE</text>
<rect class="fd-stage" x="250" y="208" width="170" height="32" rx="6"/>
<text class="fd-stage-text" x="335" y="229" text-anchor="middle">COMPRESS</text>
<rect class="fd-stage" x="250" y="256" width="170" height="32" rx="6"/>
<text class="fd-stage-text" x="335" y="277" text-anchor="middle">CLEAN</text>
<path class="fd-arrow" d="M 335 256 V 242" marker-end="url(#stm-flow-head)"/>
<path class="fd-arrow" d="M 335 208 V 194" marker-end="url(#stm-flow-head)"/>
<path class="fd-arrow" d="M 135 310 V 348" marker-end="url(#stm-flow-head)"/>
<path class="fd-arrow" d="M 200 350 V 272 H 248" marker-end="url(#stm-flow-head)"/>
<text class="fd-label" x="208" y="334">応答</text>
<path class="fd-arrow" d="M 440 350 V 176 H 422" marker-start="url(#stm-flow-head)" marker-end="url(#stm-flow-head)"/>
<rect class="fd-box" x="20" y="350" width="210" height="64" rx="8"/>
<text class="fd-title" x="125" y="376" text-anchor="middle">上流の MCP サーバー</text>
<text class="fd-note" x="125" y="396" text-anchor="middle">filesystem、GitHub、…</text>
<rect class="fd-mem" x="270" y="350" width="190" height="64" rx="8"/>
<text class="fd-title" x="365" y="376" text-anchor="middle">memtomem (LTM)</text>
<text class="fd-note" x="365" y="396" text-anchor="middle">MCP 経由で検索</text>
</svg>
<figcaption>テキストの応答が通る通常の経路です。下で説明するとおり、COMPRESS と SURFACE を省略する応答もあります。</figcaption>
</figure>

STM は、すべての MCP ツール呼び出しを次のパイプラインで処理します。

1. **CLEAN** — 上流の応答を整形する（不要な部分を除き、形式を統一）
2. **COMPRESS** — 応答を短くする（10 種類の方式から自動選択）
3. **SURFACE** — LTM から関連メモリを取得して挿入する（関連性の確認と結果の絞り込み）

テキストブロックが 2 つ以上あり、そのいずれかに `annotations` または `_meta` が付いた成功応答は、COMPRESS と SURFACE を通らず、ブロックごとに整形して上限に収まるよう切り詰められます。実験的な structured 配信では、上流の `structuredContent` またはテキスト以外の内容を含む成功応答も同じ扱いになります。[圧縮方式](/ja/stm/compression/)を参照してください。

付属の `mms` ランタイムは、メモリを LTM に書き戻しません。実際に動作する応答のパイプラインは **CLEAN → COMPRESS → SURFACE** で、関連メモリは MCP 経由で LTM から読み取ります。

<a id="relationship-to-ltm"></a>
## LTM との関係

STM と LTM は**独立したパッケージ**で、Python の依存関係はありません。MCP だけで通信し、それぞれ別々に導入、アップグレードできます。

| | LTM (memtomem) | STM (memtomem-stm) |
|---|---|---|
| **役割** | 永続的な保存と検索 | リアルタイムのプロキシと圧縮 |
| **必須か** | はい（中核） | 任意 |
| **通信** | 直接接続する MCP サーバー | MCP プロキシ → LTM に問い合わせ |

<a id="package-info"></a>
## パッケージ情報

| | |
|---|---|
| **PyPI** | [`memtomem-stm`](https://pypi.org/project/memtomem-stm/) |
| **最新リリース** | `0.8.0` |
| **CLI** | `mms` |
| **ライセンス** | Apache 2.0 |
| **GitHub** | [memtomem/memtomem-stm](https://github.com/memtomem/memtomem-stm) |

<a id="limits-and-retry-safety"></a>
## 制限と再試行の安全性

`proxy.max_upstream_bytes` のデフォルトの上限は 40 MiB（41,943,040 バイト）です。メタデータ、テキスト以外のブロック、エラーの内容を含む、デコード後の圧縮形式 JSON の大きさを測ります。通信量や最大メモリ使用量を保証するものではありません。

タイムアウトや切断が起きた呼び出しも、上流では実行済みの可能性があります。結果が不明な失敗を再試行するには、再送しても安全だとするポリシーと、再試行回数や期限の残りが必要です。注釈のないツールが自動的に安全とみなされることはありません。セッションを再起動しても、副作用は取り消されません。終了時のウォッチドッグと親プロセスの生存確認の設定は、[環境変数のリファレンス](/ja/stm/configuration/)にあります。

<a id="next-steps"></a>
## 次のステップ

- [MCP サーバーに STM を追加](/ja/stm/first-proxy/) — デモ、実際のプロキシ呼び出し、メトリクス、ロールバック
- [関連メモリの自動提示](/ja/stm/surfacing/) — コンテキストの抽出、関連性の確認、結果の絞り込み、フィードバックによる自動調整
- [圧縮方式](/ja/stm/compression/) — 10 種類の方式と自動選択の仕組み
- [MCP ツール](/ja/stm/mcp-tools/) — STM の管理と可観測性のためのツール
- [CLI リファレンス](/ja/stm/cli/) — `mms` コマンドのリファレンス
- [活用例 · 長いツール応答から必要なセクションだけを読む](/ja/use-cases/large-tool-output/)
