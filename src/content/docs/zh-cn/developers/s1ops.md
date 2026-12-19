---
title: s1ops Python SDK · 快速上手
description: 用本地 Python SDK 评估 40 条预测，找出其中需要复核的 10 条。
---

**Community 0.22.0 · Python 3.11+** · [PyPI](https://pypi.org/project/s1ops/0.22.0/) · [API 参考](/zh-cn/developers/s1ops/api/)

**System 1** 模型给新工单打分后，应用可以自动分配哪些工单？先用模拟的退款请求测试分类流程，再接入实际模型。SDK 将结果保存在本地。运行 Python 示例无需 Docker 或服务商密钥。

<a id="install-in-a-clean-directory"></a>
## 在空目录中安装

新建一个空文件夹并激活虚拟环境。接下来的四节都在这个目录中操作。

```bash
python -m pip install s1ops==0.22.0
```

<a id="record-a-batch"></a>
## 记录一批预测

保存为 `quickstart.py` 并运行 `python quickstart.py`。示例使用一个二元问题（`noul`），数值 `p` 是答案为**是**的概率。预测值为 0.1 时，模型对**否**有 90% 的置信度。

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

预期输出为 **40 30 30 0**。40 次调用中有 30 次正确。将置信度阈值设为 80% 后，系统自动分流的 30 条全部正确，剩下的 10 条需要复核。以上结果仅适用于这组示例数据。

再运行一次，由于 ID 固定，总数仍是 40。文件 `monitor/decisions.sqlite3` 与本地 Workbench 共用，请不要提交到版本库。

| 你想做什么？ | 下一步 |
| --- | --- |
| 采集真实预测 | [接入你的应用](/zh-cn/developers/s1ops/examples/) |
| 查看 10 条不确定的工单 | [打开 Workbench](/zh-cn/developers/s1ops/workbench/) |
| 决定何时调用 System 2 | [应用 DecisionGate](/zh-cn/developers/s1ops/gate/) |

想先看看另一组模拟数据，可以[试用浏览器中的演示](https://memtomem.github.io/s1ops/?lang=en)，无需安装（界面为英文）。
