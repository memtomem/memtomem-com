---
title: サンプル · ユーザーごとの言語設定
description: ファイルストアを開き直し、2 つの名前空間を比較します。
---

[クイックスタート](/ja/developers/memtomem/)に従って memtomem と LangGraph をインストールし、デモ用のディレクトリを新しく作ります。`MemtomemBaseStore` では、タプルで指定した名前空間とキーで JSON の値を指定します。

```python
from memtomem.integrations import MemtomemBaseStore

namespace = ("preferences", "user-101")
store = MemtomemBaseStore(root="demo-store")
store.put(namespace, "language", {"value": "ko"})

reopened = MemtomemBaseStore(root="demo-store")
print(reopened.get(namespace, "language").value["value"])
print(reopened.get(("preferences", "user-102"), "language"))
```

**ko** と **None** が表示されます。1 人目のユーザーの設定は、ストアを開き直しても残っています。2 つ目の名前空間には、そのキーがありません。名前空間は認証済みのユーザー ID に基づいて決め、アクセス制御はアプリケーション側で別途行ってください。`demo-store` はローカルに置いたままにします。[グラフでストアを使う](/ja/developers/memtomem/langgraph/)
