---
title: 接入你的应用
description: 记录预测，稍后补上经过确认的标签，并查看失败的调用。
---

完成[快速上手](/zh-cn/developers/s1ops/)后，把下面的代码保存为 `app.py` 并运行 `python app.py`。它使用名为 `app` 的独立数据集，用模拟事件代替客服应用中的两个回调。

<a id="record-at-prediction-and-review-time"></a>
## 在预测和复核时记录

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

预期输出为 **2 1 0** 和 **TIMEOUT**。共尝试调用两次。复核人员只给一条预测加了标签，这条预测有误。超时计入失败，不计入带标签数据的准确率。

<a id="replace-the-sample-events"></a>
## 替换示例事件

- 推理完成后，把不含业务含义的事件 ID、“是”的原始概率、实际提供服务的模型和耗时（毫秒）传给 `record_prediction`。请把所请求的模型名称和问题换成你自己的，不要把工单正文和客户标识写入记录。
- 在应用中把返回的记录行与事件一起保存。复核人员确认标签后，用 `on_review` 重新发送该行。重发的内容若有冲突，整批都可能被拒绝。新的尝试请使用新的条目 ID，并用相同的追踪 ID 把多次重试归为一组。
- 即使复核人员或推理模型改变了分流结果，也请保留模型的原始输出。仅有复核请求并不等于已确认的标签。
- 数据量较大时，请分成小批，每批向 `sync` 传入一个记录生成器。某一批失败时，先修正有问题的记录再重发。[在 Workbench 中查看结果](/zh-cn/developers/s1ops/workbench/)。
