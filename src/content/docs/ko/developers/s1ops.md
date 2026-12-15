---
title: s1ops Python SDK · 빠른 시작
description: 로컬 Python SDK로 예측 40건을 기록하고 검토가 필요한 10건을 찾습니다.
---

**Community 0.22.0 · Python 3.11 이상** · [PyPI](https://pypi.org/project/s1ops/0.22.0/) · [API 레퍼런스](/ko/developers/s1ops/api/)

빠르게 응답하는 **System 1** 모델이 고객 문의를 분류합니다. 어떤 문의까지 자동으로 처리해도 될까요? 합성 환불 문의 40건으로 먼저 확인해 보세요. Python 예제는 Docker나 모델 API 키 없이 실행되며 결과는 내 컴퓨터에 저장됩니다.

## 새 폴더에서 설치하기

빈 폴더에서 Python 가상 환경을 활성화하세요. 이후 예제도 모두 같은 폴더에서 실행합니다.

```bash
python -m pip install s1ops==0.22.0
```

## 첫 예측 기록하기

아래 코드를 `quickstart.py`로 저장하고 `python quickstart.py`를 실행하세요. 이진 질문(`noul`)의 `p`는 ‘예’일 확률입니다. 0.1이면 ‘아니요’에 대한 신뢰도가 90%입니다.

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

## 결과 읽기

**40 30 30 0**이 출력됩니다. 40건 중 30건을 맞혔습니다. 신뢰도 80% 이상만 자동 분류하면 30건을 처리하고 그중 오답은 0건입니다. 나머지 10건은 검토 대상으로 남습니다. 이 수치는 합성 데이터에서 나온 결과입니다.

다시 실행해도 항목 ID가 같아 40건이 유지됩니다. Workbench도 같은 `monitor/decisions.sqlite3` 파일을 사용합니다. 이 파일은 Git에서 제외하세요.

| 하고 싶은 작업 | 다음 단계 |
| --- | --- |
| 실제 예측 기록 | [고객 앱 연동](/ko/developers/s1ops/examples/) |
| 불확실한 10건 확인 | [Workbench 분석](/ko/developers/s1ops/workbench/) |
| System 2로 넘길 조건 설정 | [DecisionGate 적용](/ko/developers/s1ops/gate/) |

설치 없이 둘러보려면 별도 합성 데이터를 사용하는 [브라우저 데모](https://memtomem.github.io/s1ops/?lang=ko)를 여세요.
