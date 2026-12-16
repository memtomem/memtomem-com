---
title: 示例 · 每位用户的语言偏好
description: 重新打开文件存储，并比较两个命名空间。
---

请先按[快速上手](/zh-cn/developers/memtomem/)完成包含 LangGraph 的安装，并使用全新的演示目录。`MemtomemBaseStore` 通过元组形式的命名空间和键来定位 JSON 值。

```python
from memtomem.integrations import MemtomemBaseStore

namespace = ("preferences", "user-101")
store = MemtomemBaseStore(root="demo-store")
store.put(namespace, "language", {"value": "ko"})

reopened = MemtomemBaseStore(root="demo-store")
print(reopened.get(namespace, "language").value["value"])
print(reopened.get(("preferences", "user-102"), "language"))
```

预期输出为 **ko** 和 **None**。第一位用户的偏好在重新打开后仍然存在，而第二个命名空间中没有这个键。请根据已通过身份验证的用户身份生成命名空间，并在应用中另行实施访问控制。`demo-store` 请只保留在本地。[在图中使用存储](/zh-cn/developers/memtomem/langgraph/)。
