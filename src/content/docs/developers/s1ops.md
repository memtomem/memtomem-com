---
title: s1ops Python SDK · Quickstart
description: Use the local Python SDK to check 40 predictions and identify the 10 that need review.
---

**Community 0.22.0 · Python 3.11+** · [PyPI](https://pypi.org/project/s1ops/0.22.0/) · [API Reference](/developers/s1ops/api/)

A fast **System 1** model scores incoming refund requests. Which ones can your app route automatically? Try the classifier with synthetic data before connecting a model. The SDK saves the results locally. You can run the Python example without Docker or a provider key.

## Install in a clean directory

Use a new empty folder and an active virtual environment. Keep this working directory for all four lessons.

```bash
python -m pip install s1ops==0.22.0
```

## Record a batch

Save the example as `quickstart.py` and run `python quickstart.py`. Each prediction answers a yes-or-no question (`noul`). The value `p` is the probability of **yes**, so a value of 0.1 means the model is 90% confident the answer is **no**.

```python
import s1ops as s1

store = s1.DecisionStore("monitor")
question = s1.NoulQuestion(instructions="Is this a refund request?")
qid = s1.question_id(question)

def sample(i):
    p = (0.9, 0.9, 0.1, 0.6)[i % 4]
    return s1.build_record(
        dataset="refunds", item_id=f"demo-{i}", trace_id=f"trace-{i}",
        question_id=qid, primitive="noul", split="eval",
        model_requested="refund-v1", model_served="refund-v1",
        answer={"p": p}, label=i % 4 < 2, latency_ms=30 + i,
    )

store.sync(sample(i) for i in range(40))
dataset = next(d["id"] for d in store.datasets()["items"]
               if d["name"] == "refunds")
stats = store.analysis(dataset, threshold=0.8)["current"]
print(stats["calls"], stats["correct"], stats["accepted"], stats["mistakes"])
```

## Read the result

The expected output is **40 30 30 0**. The model gets 30 of the 40 predictions right. With an 80% confidence threshold, the app would route 30 requests automatically, all correctly, and send the other 10 for review. These results apply only to the sample data.

Run the script again. The count stays at 40 because each prediction keeps its ID. The local Workbench uses the same database, `monitor/decisions.sqlite3`. Keep this file out of version control.

| What do you want to do? | Next step |
| --- | --- |
| Capture real predictions | [Connect your app](/developers/s1ops/examples/) |
| Inspect the 10 uncertain tickets | [Open Workbench](/developers/s1ops/workbench/) |
| Decide when to call System 2 | [Apply DecisionGate](/developers/s1ops/gate/) |

[Try the browser demo](https://memtomem.github.io/s1ops/?lang=en) to explore a separate synthetic dataset without installing anything.
