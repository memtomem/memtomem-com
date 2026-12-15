---
title: Example · Per-user language preferences
description: Reopen a file store and compare two namespaces.
---

Complete the [Quickstart](/developers/memtomem/) installation with LangGraph and use a fresh demo directory. `MemtomemBaseStore` addresses JSON values by tuple namespace and key.

```python
from memtomem.integrations import MemtomemBaseStore

namespace = ("preferences", "user-101")
store = MemtomemBaseStore(root="demo-store")
store.put(namespace, "language", {"value": "ko"})

reopened = MemtomemBaseStore(root="demo-store")
print(reopened.get(namespace, "language").value["value"])
print(reopened.get(("preferences", "user-102"), "language"))
```

Expect **ko** and **None**. The first user’s preference survives reopening. The second namespace has no such key. Derive namespaces from authenticated identities and enforce access separately in your application. Keep `demo-store` local. [Use the store in a graph](/developers/memtomem/langgraph/).
