---
title: 長い MCP 応答から必要な箇所を選び、関連する決定事項も確認する
description: 架空の運用手順書を使い、STM で 18,000 文字の応答から必要な節だけを取得します。目次の表示と、関連する過去の決定事項が自動で添えられる様子を確認できます。
---

**対象**: すでに MCP サーバーを使っているエージェントの利用者。**形式**: セットアップのコマンド、短いサンプル MCP サーバー、2 回のツール呼び出し。

<a id="the-problem"></a>
## 課題

ドキュメント検索の MCP ツールが、運用手順書を 1 ページ丸ごと返します。18,000 文字のうち必要なのは末尾のロールバック手順だけですが、残りもコンテキストを占めます。さらに、先月決めた「ロールバックの前に台帳のエクスポートを一時停止する」という決定は、手順書には載っていません。memtomem にだけ残っているため、エージェントは別途検索しない限り見落とします。

memtomem-stm（STM）は、MCP サーバーとエージェントの間に入るプロキシです。`selective` 圧縮を設定したサーバーでは、長い応答を目次（TOC）に変換し、エージェントが選んだセクションだけを送ります。応答が十分に長い場合は、そのツール呼び出しに関連するメモリを memtomem（LTM）から探し、末尾に添えます。これが「関連メモリの自動提示」（surfacing）です。

このデモでは**架空のデータ**を使います。実際の顧客事例やトークン削減量の実測値は含みません。

<a id="the-working-example"></a>
## 実際に試す例

1. [クイックスタート](/ja/guides/quickstart/)を、Minimal プリセットを使わずに完了します。手順ごとにインストールする場合は、代わりに `mm init --preset english --non-interactive --mcp skip` で初期化してください。`mm status` の `Embedding` の行が `none` でないことを確認します。プリセットの違いは[プリセットの選択](/ja/guides/installation/#preset-choice)で比較しています。検証では、キーワード検索だけの Minimal プリセットの場合、最も関連する結果でもスコアが 0.0164 で、自動提示のデフォルトのしきい値（`min_score` 0.017）を下回ったため、何も添えられませんでした。すでに Minimal で作成したストアを変更する前に、[インストール](/ja/guides/installation/)を確認してください。
2. [MCP サーバーに STM を追加](/ja/stm/first-proxy/)に従って STM をインストールし、AI クライアントに登録します。そのガイドでは LTM の警告があっても成功とみなしますが、この例では LTM への接続が必要です。`mms health` で確認してください。このコマンドは CLI の設定と環境で動作するため、クライアントが STM を起動するときの `PATH`、LTM コマンド、ストアも一致していることを確認します。接続オプションは [LTM への接続方式](/ja/stm/surfacing/#ltm-transport)にあります。
3. 次のサンプルサーバーを `docs_fixture.py` として保存します。検証に使ったこのサーバーには、読み取り専用のツールが 1 つあります。ツールは 8 つのセクションからなる手順書を、1 つの Markdown テキストブロックとして返します。最後のセクションの末尾には目印があります。

   ```python
   """Read-only MCP server that returns one long Markdown runbook (needs mcp>=2)."""
   from mcp.server.mcpserver import MCPServer
   from mcp.types import ToolAnnotations

   mcp = MCPServer("docs-fixture")
   SECTIONS = ["Service overview", "Ownership and escalation", "Dashboards", "Deploy procedure",
               "Scaling", "Known alerts", "Data retention", "Rollback procedure"]


   def section(title: str) -> str:
       steps = " ".join(f"{title}, step {i}: record the owner, the expected duration and the "
                        f"dashboard to watch before moving on." for i in range(1, 21))
       last = " Last step: roll back with the gate ROLLBACK_GATE_TERN58." if title == SECTIONS[-1] else ""
       return f"## {title}\n\n{steps}{last}\n"


   @mcp.tool(annotations=ToolAnnotations(read_only_hint=True), structured_output=False)
   def search_docs(query: str) -> str:
       """Search the operations docs and return the best-matching page in full."""
       return "# Billing service runbook\n\n" + "\n".join(section(t) for t in SECTIONS)


   if __name__ == "__main__":
       mcp.run()
   ```

   ファイルの絶対パスを使い、`selective` 圧縮を指定して STM に追加します。

   ```bash
   mms add docs --command uv --args "run --no-project --with mcp==2.3.0 python '/ABSOLUTE/PATH/docs_fixture.py'" --prefix docs --compression selective --validate
   ```

   自分のサーバーを使う場合は、サンプルのように長い Markdown ページをテキストとして返す必要があります。テキストブロックが 2 つ以上あり、`_meta` が付いたブロックがある場合や、ブロックごとに `annotations` が異なる場合は、圧縮と関連メモリの提示が行われません。Python MCP SDK は、`str` を返すツールの `structuredContent` に、デフォルトで本文のコピーを追加します（そのため、上では `structured_output=False` を指定しています）。STM 0.8.1 より前は、このコピーが目次と一緒にそのままエージェントに届いていましたが、[以降のバージョンでは SDK のデフォルトのコピーも圧縮します](/ja/stm/compression/)。

   STM は起動時に、新しく追加した上流サーバーに接続します。追加した後は AI クライアントを再起動してください。

4. 関連する決定事項を memtomem に保存します。

   ```bash
   mm add "Billing rollback decision: before rolling back the billing service, pause the nightly ledger export with EXPORT_PAUSE_PLOVER5. Reason: a rollback during an export produced duplicate invoices in October." --title "Billing rollback decision" --tags decision,billing
   ```

5. `query="billing rollback"` を指定して `docs__search_docs` を呼び出すよう、エージェントに依頼します。

自分のサーバーを使う場合は、実際の応答にあるセクションのタイトルを使い、ツール呼び出しのクエリに一致する決定事項を保存してください。関連メモリの検索クエリは、応答の本文ではなくツールの引数から作られます。

最初に目次が返ります。目次にはセクションごとにタイトル（`key`）、サイズ、冒頭のプレビューが含まれます。

```text
{"type": "toc", "selection_key": "592ced31231646cf", "total_chars": 17875, "ttl_seconds_remaining": 300,
 "entries": [{"key": "Service overview", "size": 2253, ...}, ..., {"key": "Rollback procedure", "size": 2350, ...}],
 "hint": "Call stm_proxy_select_chunks(key='592ced31231646cf', sections=[...]) to retrieve."}
```

目次の下に、保存した決定事項が `<surfaced-memories>` ブロックとして添えられます。

```text
<surfaced-memories>
## Relevant Memories
...
- **memories/2026-12-11.md** [default] `9e71e01c-...` [weak]: Billing rollback decision: before rolling back the billing service, pause the nightly ledger export ...
</surfaced-memories>
```

エージェントは目次の `hint` に従って `stm_proxy_select_chunks(key="592ced31231646cf", sections=["Rollback procedure"])` を呼び出し、ロールバックのセクションだけを受け取ります。実際に試すときは、自分の目次で返された `selection_key` を使ってください。選択キーはデフォルトではメモリ上にだけ保持され、同じ STM プロセスの中で、デフォルトで 300 秒間有効です。選択に成功するたびに期限が延長されます。

<a id="when-each-part-applies"></a>
## それぞれが働く条件

- **圧縮**: 整形後の応答が文字数の上限（デフォルトで最大 16,000 文字）に収まる場合、目次には変換されません。
- **関連メモリの提示**: デフォルトでは、整形後の応答が 5,000 文字以上（`min_response_chars`）の場合にだけ自動的に試みます。エージェントが `_context_query` 引数を明示すると、この長さの確認だけが省略されます。検索クエリは `query` や `path` などのツール引数から作られ、デフォルトで 3 語（`min_query_tokens`）に満たない場合は、ツール名の語が追加されます。この例の `billing rollback` には `search docs` が追加されます。それでも短すぎる場合、検索は行われません。一度添えたメモリは、セッションをまたぐ重複排除の期間内（デフォルトで 7 日間）は再び添えられません。
- **キャッシュ**: 目次のように、後続の呼び出しに使うキーを含む応答はキャッシュされません。同じ引数で繰り返される、応答の短い読み取り専用の呼び出しは、キャッシュから返されることがあります。

すべての設定は[圧縮方式](/ja/stm/compression/)と[関連メモリの自動提示](/ja/stm/surfacing/)にあります。セクション構造がなく順に読む長いテキストには、オフセットを指定する `stm_proxy_read_more` を使う `progressive` 配信を参照してください。

<a id="what-counts-as-success"></a>
## 成功の条件

- 最初の応答が本文ではなく `"type": "toc"` の目次になっており、MCP の結果全体（`structuredContent` を含む）に、最後のセクションのプレビューより後の内容（サンプルサーバーでは `ROLLBACK_GATE_TERN58`）が含まれていない。
- その下の `<surfaced-memories>` ブロックに、保存した決定事項が含まれている。
- `stm_proxy_select_chunks` の応答に、選んだセクションの本文が含まれている。
- `mms stats` のそのツールの行で、圧縮後の文字数（`COMP`）が圧縮前（`ORIG`）より少ない。`COMP` は最初の応答だけを数え、関連メモリのブロックが添えられる前の値です。

<a id="where-this-was-verified"></a>
## 検証した環境

上の流れは、memtomem-stm 0.7.10 と memtomem 0.7.13（English プリセット）で、1 件の決定事項と上のサンプルサーバーを使って動作を確認しました。ツールを呼び出したのは LLM エージェントではなく、MCP クライアントのスクリプトです。表の数値は、テキストブロックの文字数です。

| 手順 | 文字数 |
|---|---|
| サンプルサーバーを直接呼び出した応答 | 17,876 |
| STM が最初に返した応答（目次 1,740 + 関連メモリのブロック） | 2,536 |
| `stm_proxy_select_chunks` で受け取ったロールバックのセクション | 2,350 |

- `ROLLBACK_GATE_TERN58` は、最初の MCP の結果全体には含まれず、セクションを選んだ応答にだけ含まれていました。関連メモリのブロックにあるチャンク ID は、保存した決定事項と一致しました。
- 以前の検証では、Python MCP SDK（`mcp` 2.3.0）のデフォルトのままのサーバーが、本文のコピーを `structuredContent` にも入れました。STM が目次に変換したのはテキストブロックだけで、このコピーはそのまま渡されました。STM 0.8.1 以降は、このコピーも圧縮します。
- 同じストアを Minimal プリセット（キーワード検索のみ）にすると、STM は関連メモリの提示をスキップしました（`no_results_score`）。
- 以前の検証で、応答の短いステータスツールを追加して 2 回呼び出したところ、2 回目はキャッシュから返され、目次の応答はキャッシュされませんでした（`stm_admin` `proxy_stats`: `Cache hits: 1`、`Unstorable: 1`）。

このデモでは、実際の作業でどれだけトークンを削減できるかは測定していません。エージェントが常に正しいセクションを選ぶか、毎回関連性の高いメモリが提示されるかも検証の対象外です。手順に失敗した場合は、[トラブルシューティング](/ja/guides/troubleshooting/)を参照してください。

**次のステップ**: [STM の概要](/ja/stm/overview/)、[Hermes Agent のメモリ自動呼び出し](/ja/use-cases/hermes-agent/)、[クライアント間でメモリを共有](/ja/use-cases/shared-memory/)
