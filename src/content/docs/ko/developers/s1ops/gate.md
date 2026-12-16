---
title: DecisionGate 적용
description: 정답을 아는 예측 사례로 임계값을 정하고 신뢰도가 낮은 결과를 검토 대상으로 분류합니다.
---

## 임계값 선택하기

[빠른 시작](/ko/developers/s1ops/)의 **refunds** 데이터셋을 사용합니다. 아래 코드를 `gate.py`로 저장하고 `python gate.py`를 실행하세요. 소규모 예제라 정답이 있는 평가 데이터를 메모리로 읽습니다. 관측된 신뢰도 중 자동 승인된 항목의 오답률이 10% 이하이면서 가장 많은 건을 처리하는 기준을 찾습니다.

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

## 분류 결과 해석하기

**0.9 refund review other**가 출력됩니다. Workbench에서는 0.8을 직접 지정했습니다. 여기서는 예제에 나온 0.6과 0.9 중 0.9를 선택합니다. 두 기준 모두 예제 30건을 자동 처리합니다. ‘예’일 확률이 0.04이면 ‘아니요’의 신뢰도는 96%입니다.

먼저 `escalated`를 확인하세요. **review**로 분류된 건은 앱이 직접 상담원이나 System 2 모델로 넘깁니다. 게이트 자체는 네트워크 요청을 보내지 않습니다. 조건을 만족하는 임계값이 없으면 자동 처리를 멈추고 전부 검토로 보내세요.

## 운영에 적용하기 전

임계값을 정할 때 쓰지 않은 별도 데이터로 정책을 검증하세요. 합성 데이터 40건의 오답률이 실제 서비스의 오답률을 보장하지는 않습니다. 질문과 실제 응답 모델이 일치해야 합니다. `DecisionGate.from_files`를 사용한다면 검증한 정책과 보정 파일을 함께 관리하세요. [API 레퍼런스](/ko/developers/s1ops/api/).
