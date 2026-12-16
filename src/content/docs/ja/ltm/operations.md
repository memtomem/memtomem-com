---
title: 運用と Web API
description: 稼働状態の確認、API の検証、インデックス作成の結果、アップグレード、本番運用の安全性を説明します。
---

<a id="readiness-and-api-documentation"></a>
## 稼働状態の確認と API ドキュメント

`mm web` を実行して `/api/docs` を開くと、ローカルの OpenAPI 画面を利用できます。自動化では `GET /api/readiness` を確認してください。準備ができていれば `200`、起動に必要なコンポーネントが使えない間は `503` と `startup_unavailable` を返します。

検索では `source_exact`、`chunk_type`、`created_from`、`created_before` を指定できます。タイムスタンプにはタイムゾーンが必要で、範囲が無効または逆転している場合は `422` を返します。エクスポートは名前空間で絞り込めます。初回のインデックス作成は、結果をひとまとめに成功とせず、`success`、`partial`、`failed` のいずれかで報告します。

<a id="operational-checks"></a>
## 運用時の確認

```bash
mm status
mm status --json
mm warmup
mm web status
```

CI では、`mm status --json` の最上位に `error` フィールドがあれば失敗として扱ってください。このコマンドは JSON の出力形式を一定に保つため、初期化エラーでも終了コード 0 を返すことがあります。`mm status` は、設定されているリモートの埋め込み、LLM、リランカーのエンドポイントも表示するため、ローカル以外の推論先を確認できます。

`mm upgrade` は `uv tool` によるインストールを管理します。pipx の場合は `pipx upgrade memtomem` を使い、プロジェクトの依存関係として使う場合はロックファイルを更新して `uv sync` を実行します。ソースのチェックアウトでは、Git を更新してルートで `uv sync --dev` を実行します（`dev` グループが `memtomem[all]` をインストールします。ワークスペースのルートには extras が定義されていないため、そこで `--extra all` を指定すると失敗します）。

Web UI はデフォルトでループバックにバインドし、`Origin`（`Origin` がない場合は `Referer`）が UI 自身のオリジン（スキーム、ホスト、ポート）と一致しないブラウザからの `/api/*` へのクロスオリジンリクエスト（`GET` と書き込み）を `403` で拒否します。別オリジンのブラウザ用フロントエンドから意図的に `/api/*` を呼び出す場合は、`--trusted-origin <hostname>` を指定してください。`Origin` も `Referer` も送らない、ブラウザ以外の HTTP クライアントは、この検査を通過します。そのようなクライアントの `GET /api/search` には応答しますが、記録は残りません（アクセス回数、検索履歴、`query_run_id` のいずれもなし）。また、`GET /api/session` の `csrf` の値を `X-Memtomem-CSRF` ヘッダーで送らない限り、検索結果とクエリ拡張のキャッシュは使われません。ループバックの外からアクセスするには、リモート UI、信頼するオリジン、信頼するホストのフラグを明示的に指定する必要があり、認証付きのリバースプロキシの背後に置いてください。
