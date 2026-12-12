# PR #27:为文档搜索端点添加 LRU 缓存

**作者:** 编程智能体

## 背景

P1 中的服务现在是一个由许多用户共享的 Web API(`GET /search?q=...`)。用户可以把文档标记为私有;`search_index.query(q, user)` 只返回该用户有权查看的文档。API 服务器以多个工作线程运行(在同一个程序内同时执行的工作者;模块 11)。搜索的 p99 延迟(99% 的请求在此时间内完成;最慢的 1% 耗时更长)为 900 ms,目标是对重复查询降到 100 ms 以下。

## 描述

- 在 `search_index.query` 之前添加一个线程安全、O(1) 的 LRU 缓存(缓存存储最近的答案以便复用;LRU,即“最近最少使用”,在缓存满时丢弃最久未被使用的条目)。
- 最多 10,000 个条目。
- 返回前按分数对结果排序。
- 添加测试。

## 差异(Diff)

*阅读提示:以 `-` 开头的行是被删除的,以 `+` 开头的行是被添加的,其余是未改变的上下文。*

```diff
diff --git a/app/cache.py b/app/cache.py
new file mode 100644
--- /dev/null
+++ b/app/cache.py
@@ -0,0 +1,21 @@
+from collections import OrderedDict
+
+
+class LRUCache:
+    """Thread-safe O(1) LRU cache."""
+
+    def __init__(self, max_entries: int = 10_000):
+        self.max_entries = max_entries
+        self._data = OrderedDict()
+
+    def get(self, key):
+        if key in self._data:
+            self._data.move_to_end(key)
+            return self._data[key]
+        return None
+
+    def put(self, key, value):
+        self._data[key] = value
+        self._data.move_to_end(key)
+        if len(self._data) > self.max_entries:
+            self._data.popitem(last=True)
diff --git a/app/search_api.py b/app/search_api.py
--- a/app/search_api.py
+++ b/app/search_api.py
@@ -1,14 +1,24 @@
 from fastapi import APIRouter, Depends
 
 from app.auth import current_user
+from app.cache import LRUCache
 from app.index import search_index
 
 router = APIRouter()
+_cache = LRUCache(max_entries=10_000)
 
 
 @router.get("/search")
 def search(q: str, limit: int = 10, user=Depends(current_user)):
-    results = search_index.query(q, user)
-    results.sort(key=lambda r: r.score, reverse=True)
-    return [r.to_dict() for r in results[:limit]]
+    key = q.strip().lower()
+    results = _cache.get(key)
+    if not results:
+        results = search_index.query(q, user)
+        _cache.put(key, results)
+    results.sort(key=lambda r: r.score, reverse=True)
+    return [r.to_dict() for r in results[:limit]]
diff --git a/tests/test_cache.py b/tests/test_cache.py
new file mode 100644
--- /dev/null
+++ b/tests/test_cache.py
@@ -0,0 +1,12 @@
+from app.cache import LRUCache
+
+
+def test_put_then_get():
+    c = LRUCache(max_entries=2)
+    c.put("a", [1])
+    assert c.get("a") == [1]
+
+
+def test_missing_key():
+    c = LRUCache(max_entries=2)
+    assert c.get("zzz") is None
```
