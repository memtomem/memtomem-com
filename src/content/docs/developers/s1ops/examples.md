---
title: Connect your application
description: Log a prediction, attach a verified label later and inspect a failed call.
---

After [Quickstart](/developers/s1ops/), save this as `app.py` and run `python app.py`. It uses a separate dataset named `app`. The synthetic events stand in for two callbacks in a support application.

## Record at prediction and review time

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

Expect **2 1 0** and **TIMEOUT**. Two calls were attempted. The reviewer labeled one prediction and it was wrong. The timeout contributes to failures, not labeled accuracy.

## Replace the sample events

- After inference, pass the opaque event ID, raw yes probability, actual served model and elapsed milliseconds to `record_prediction`. Replace the requested model name and question with your own. Keep ticket text and customer identifiers out of the record.
- Save the returned row with the event in your application. When a reviewer confirms the label, replay that row with `on_review`. A conflicting replay can reject the whole batch. Give a new attempt a new item ID, and use the same trace ID to group retries.
- Keep the original model output even if a reviewer or a reasoning model changes the route. A review request alone is not a verified label.
- For volume, pass a generator of records to `sync` in short batches. On a failed batch, fix the offending record before replaying. [Inspect the results in Workbench](/developers/s1ops/workbench/).
