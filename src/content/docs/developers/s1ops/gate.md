---
title: Route with DecisionGate
description: Select a threshold from labeled predictions and route uncertain calls to review.
---

## Choose a threshold

Use the **refunds** dataset from [Quickstart](/developers/s1ops/). Save as `gate.py` and run `python gate.py`. This small example reads the labeled evaluation split into memory. It chooses the widest coverage among observed confidence levels with at most 10% observed errors in the accepted set.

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

## Interpret the route

Expect **0.9 refund review other**. Workbench tested a fixed 0.8. The selector tests observed confidence levels (0.6 and 0.9), so it chooses 0.9. Both accept the same 30 examples. A yes probability of 0.04 means 96% confidence in no.

Check `escalated` first. Your application sends the **review** branch to a human or a System 2 model. The gate itself makes no network call. If no threshold qualifies, stop automatic routing and delegate all items.

## Before production

Measure the chosen policy on a separate held-out dataset. The observed error budget on these 40 synthetic examples cannot guarantee future performance. Match the question and served model exactly. Keep reviewed policy and calibration files together when using `DecisionGate.from_files`. [API Reference](/developers/s1ops/api/).
