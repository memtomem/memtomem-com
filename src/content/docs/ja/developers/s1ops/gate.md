---
title: DecisionGate で振り分ける
description: ラベル付きの予測からしきい値を決め、信頼度の低い予測をレビューに回します。
---

<a id="choose-a-threshold"></a>
## しきい値を選ぶ

[クイックスタート](/ja/developers/s1ops/)の **refunds** データセットを使います。`gate.py` として保存し、`python gate.py` を実行します。この小さなサンプルは、ラベル付きの評価用データをメモリに読み込みます。観測された信頼度の中から、採用した予測の誤り率が 10% 以下に収まり、カバー範囲が最も広いものを選びます。

```python
from tempfile import TemporaryDirectory
from pathlib import Path
import s1ops as s1

store = s1.DecisionStore("monitor")
dataset = next(d["id"] for d in store.datasets()["items"]
               if d["name"] == "refunds")
with TemporaryDirectory() as folder:
    path = Path(folder) / "eval.jsonl"
    with path.open("w", encoding="utf-8") as output:
        store.export_records(output, dataset_id=dataset)
    group, = s1.select(s1.read_records(path), split="eval").groups

confidence = group.P.max(axis=1)
correct = group.P.argmax(axis=1) == group.y
cut = s1.select_threshold(confidence, correct, budget=0.10)
if cut is None:
    raise RuntimeError("No eligible threshold. Route all calls to review.")

policy = s1.PolicyEntry(
    question_id=group.question_id, model_served=group.model_served,
    primitive="noul", mode="error_budget", split="eval",
    n=len(group.y), threshold=cut, error_budget=0.10,
)
gate = s1.DecisionGate([policy])

def route(p):
    result = gate.evaluate_noul(
        question_id=group.question_id, model_served="refund-v1", p_raw=p,
    )
    if result.escalated:
        return "review"
    return "refund" if result.predicted else "other"

print(round(cut, 2), route(0.96), route(0.55), route(0.04))
```

<a id="interpret-the-route"></a>
## 振り分け結果を読み取る

**0.9 refund review other** が表示されます。Workbench では固定値の 0.8 を試しました。ここでは観測された信頼度（0.6 と 0.9）を試すため、0.9 が選ばれます。どちらも同じ 30 件を採用します。yes の確率が 0.04 なら、no に対する信頼度は 96% です。

最初に `escalated` を確認します。**review** に分岐した場合は、アプリケーションが担当者または System 2 モデルに送ります。ゲート自体はネットワーク呼び出しを行いません。条件を満たすしきい値がない場合は、自動振り分けを止め、すべてのアイテムをレビューに回してください。

<a id="before-production"></a>
## 本番で使う前に

選んだポリシーを、別に取り分けたデータセットで測定してください。この 40 件のサンプルデータで観測した誤り率は、将来の性能を保証しません。質問と実際に応答するモデルは、正確に一致させます。`DecisionGate.from_files` を使う場合は、レビュー済みのポリシーと較正ファイルを一緒に管理してください。[API リファレンス](/ja/developers/s1ops/api/)
