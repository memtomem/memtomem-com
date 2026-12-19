---
title: 用 DecisionGate 分流
description: 根据带标签的预测选择阈值，将置信度低的预测交给人工复核。
---

<a id="choose-a-threshold"></a>
## 选定阈值

请使用[快速上手](/zh-cn/developers/s1ops/)中的 **refunds** 数据集。保存为 `gate.py` 并运行 `python gate.py`。示例将一批带标签的评估数据读入内存，逐一测试数据中出现过的置信度。在自动接受的预测中，实测错误率必须不超过 10%。程序从满足此条件的阈值中选择覆盖率最高的一个。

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
## 解读分流结果

预期输出为 **0.9 refund review other**。Workbench 检验的是固定阈值 0.8，而选择器只检验实际出现过的置信度（0.6 和 0.9），因此选出 0.9。两者接受的是同样的 30 条示例。“是”的概率为 0.04，意味着对“否”有 96% 的置信度。

请先检查 `escalated`。**review** 分支由你的应用转交给人工或 System 2 模型，DecisionGate 本身不发起网络调用。如果没有符合条件的阈值，请停止自动分流，把所有条目都转交复核。

<a id="before-production"></a>
## 用于生产之前

请在另一份预留的数据集上评估选定的策略。即使这 40 条模拟数据的错误率符合要求，也不能保证今后仍能达标。问题和实际提供服务的模型必须完全一致。使用 `DecisionGate.from_files` 时，请把经过审核的策略文件和校准文件放在一起保管。[API 参考](/zh-cn/developers/s1ops/api/)。
