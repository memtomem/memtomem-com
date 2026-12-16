---
title: s1ops Python SDK · 快速上手
description: 用本地 Python SDK 评估 40 条预测，找出其中需要复核的 10 条。
---

**Community 0.22.0 · Python 3.11+** · [PyPI](https://pypi.org/project/s1ops/0.22.0/) · [API 参考](/zh-cn/developers/s1ops/api/)

假设一个快速的 **System 1** 模型正在为新工单打分，哪些预测可以由应用自动分流？在接入真实模型之前，先运行这个使用合成数据的退款分类示例。SDK 把结果保存在你的机器上，Python 步骤既不需要 Docker，也不需要服务商密钥。

<a id="install-in-a-clean-directory"></a>
## 在干净的目录中安装

请使用新的空文件夹，并激活虚拟环境。四节课程都使用同一个工作目录。

```bash
python -m pip install s1ops==0.22.0
```

<a id="record-a-batch"></a>
## 记录一批预测

保存为 `quickstart.py` 并运行 `python quickstart.py`。示例使用一个二元问题（`noul`），数值 `p` 是答案为**是**的概率。预测值为 0.1，意味着对**否**有 90% 的置信度。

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

<a id="read-the-result"></a>
## 解读结果

预期输出为 **40 30 30 0**。40 次调用中有 30 次正确。以 80% 置信度为准，30 条会自动分流，其中没有错误，其余 10 条需要复核。这些数字只描述本示例的数据集。

再运行一次，由于 ID 固定，总数仍是 40。文件 `monitor/decisions.sqlite3` 与本地 Workbench 共用，请不要提交到版本库。

| 你想做什么？ | 下一步 |
| --- | --- |
| 采集真实预测 | [接入你的应用](/zh-cn/developers/s1ops/examples/) |
| 查看 10 条不确定的工单 | [打开 Workbench](/zh-cn/developers/s1ops/workbench/) |
| 决定何时调用 System 2 | [应用 DecisionGate](/zh-cn/developers/s1ops/gate/) |

想先看看另一组合成数据，可以[试用浏览器中的演示](https://memtomem.github.io/s1ops/?lang=en)，无需安装（界面为英文）。
