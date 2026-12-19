---
title: アプリケーションを接続する
description: 予測を記録し、確認済みのラベルを後から付け、失敗した呼び出しを調べます。
---

[クイックスタート](/ja/developers/s1ops/)を終えたら、次のコードを `app.py` として保存し、`python app.py` を実行します。`app` という名前の別のデータセットを使います。架空のイベントは、サポートアプリケーションの 2 つのコールバックに相当します。

<a id="record-at-prediction-and-review-time"></a>
## 予測時とレビュー時に記録する

```python
import s1ops as s1

store = s1.DecisionStore("monitor")
qid = s1.question_id(s1.NoulQuestion(instructions="Is this a refund request?"))

def record_prediction(event_id, probability, served, elapsed_ms):
    row = s1.build_record(
        item_id=event_id, dataset="app", trace_id=event_id,
        question_id=qid, primitive="noul",
        model_requested="refund-v1", model_served=served,
        answer={"p": probability}, latency_ms=elapsed_ms,
    )
    store.sync([row])
    return row

def on_review(row, verified_label):
    store.sync([dict(row, label=verified_label)])

original = record_prediction("evt-101", 0.61, "refund-v1", 45)
on_review(original, False)
store.sync([s1.build_record(
    dataset="app", item_id="evt-102", trace_id="evt-102",
    question_id=qid, primitive="noul", model_requested="refund-v1",
    model_served=None, error_code="TIMEOUT",
)])
dataset = next(d["id"] for d in store.datasets()["items"]
               if d["name"] == "app")
summary = store.analysis(dataset)["current"]
print(summary["calls"], summary["labeled"], summary["correct"])
print(store.logs(dataset, failed=True)["rows"][0]["error_code"])
```

**2 1 0** と **TIMEOUT** が表示されます。呼び出しは 2 回です。レビュー担当者がラベルを付けた予測は 1 件で、結果は不正解でした。タイムアウトは失敗として数えられ、ラベルに基づく正解率には影響しません。

<a id="replace-the-sample-events"></a>
## サンプルのイベントを置き換える

- 推論の後で、内容を推測できないイベント ID、yes の確率（補正前）、実際に応答したモデル、処理時間（ミリ秒）を `record_prediction` に渡します。モデル名と質問は、実際のリクエストに合わせて変更してください。チケットの本文や顧客の識別子は記録に含めないでください。
- 返された行を、アプリケーション側でイベントと一緒に保存します。レビュー担当者がラベルを確定したら、その行を `on_review` で再送します。再送した内容が元の記録と矛盾すると、バッチ全体が拒否されることがあります。新しい試行には新しいアイテム ID を付け、再試行をまとめるには同じトレース ID を使います。
- レビュー担当者や推論モデルが振り分け先を変更しても、モデルの元の出力は残してください。レビューを依頼しただけでは、確認済みのラベルにはなりません。
- 件数が多い場合は、少量ずつバッチに分け、バッチごとにレコードを生成するジェネレーターを `sync` に渡します。バッチが失敗したら、問題のあるレコードを修正してから再送してください。[Workbench で結果を確認する](/ja/developers/s1ops/workbench/)
