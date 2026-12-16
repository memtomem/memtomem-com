---
title: 예제 · 사용자별 언어 설정
description: 파일 저장소를 다시 열고 두 사용자의 네임스페이스에서 같은 키를 조회해 결과를 비교합니다.
---

[빠른 시작](/ko/developers/memtomem/)의 LangGraph 설치를 마치고 빈 실습 폴더에서 실행하세요. `MemtomemBaseStore`는 튜플 네임스페이스와 키로 JSON 값을 저장합니다.

```python
from memtomem.integrations import MemtomemBaseStore

namespace = ("preferences", "user-101")
store = MemtomemBaseStore(root="demo-store")
store.put(namespace, "language", {"value": "ko"})

reopened = MemtomemBaseStore(root="demo-store")
print(reopened.get(namespace, "language").value["value"])
print(reopened.get(("preferences", "user-102"), "language"))
```

**ko**와 **None**이 출력됩니다. 저장소를 다시 열어도 첫 번째 사용자의 값은 남아 있습니다. 두 번째 사용자에게는 같은 키가 없습니다. 실제 앱에서는 인증된 사용자로 네임스페이스를 결정하고 접근 권한을 별도로 확인하세요. `demo-store`는 실습용 로컬 데이터입니다. [그래프에서 사용하기](/ko/developers/memtomem/langgraph/)
