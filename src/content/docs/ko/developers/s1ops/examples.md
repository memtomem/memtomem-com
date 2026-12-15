---
title: 고객 앱 연동
description: 예측을 기록하고 나중에 정답을 연결한 뒤 실패한 호출을 조회합니다.
---

[빠른 시작](/ko/developers/s1ops/)을 마친 폴더에 아래 코드를 `app.py`로 저장하고 `python app.py`를 실행하세요. 고객 지원 앱에서 모델이 응답할 때와 상담원이 정답을 확인할 때를 합성 이벤트로 재현합니다. 데이터셋은 `app`으로 분리합니다.

## 예측 시점과 검토 시점 연결하기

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

첫 줄의 **2 1 0**은 전체 호출 2건, 정답을 확인한 예측 1건, 그중 맞힌 예측 0건을 뜻합니다. 두 번째 호출은 시간 초과로 실패해 다음 줄에 **TIMEOUT**이 표시됩니다. 이 호출은 실패 건수에는 포함되지만 정확도 계산에서는 제외됩니다.

## 실제 앱에 적용하기

- 모델 응답 직후 `record_prediction`에 외부에서 의미를 알 수 없는 이벤트 ID, 원본 ‘예’ 확률, 실제 응답 모델명과 지연 시간(ms)을 넘기세요. 요청 모델명과 질문은 앱에 맞게 바꿉니다. 문의 원문과 고객 식별자는 기록에서 제외하세요.
- 반환된 행을 앱의 이벤트와 함께 보관하세요. 상담원이 정답을 확인하면 `on_review`로 같은 행에 정답을 추가합니다. 내용이 충돌하면 전체 배치가 거절될 수 있습니다. 재시도는 항목 ID를 새로 만들고 같은 트레이스 ID로 묶으세요.
- 상담원이나 추론 모델이 분류를 바꿔도 첫 예측은 보존하세요. 검토를 요청한 시점에는 아직 정답이 없습니다.
- 대량 기록은 제너레이터로 나누어 `sync`에 짧은 배치로 전달합니다. 배치가 실패하면 오류가 난 행을 수정하고 다시 보내세요. [Workbench에서 결과 확인하기](/ko/developers/s1ops/workbench/)
