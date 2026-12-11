# 实验 18.2 参考答案(教师用)

`vulnerable_notes_app.py` 中埋入的漏洞:

| # | 漏洞 | 位置 | OWASP | 修复 |
|---|---|---|---|---|
| 1 | SQL 注入:`q` 被直接拼进 `LIKE` 子句。`q = %' OR '1'='1` 会返回所有用户的笔记。 | `/search` | A03 | 参数化:`... AND body LIKE ?`,参数为 `(f"%{q}%",)` |
| 2 | IDOR:按 ID 获取笔记时没有检查所有者 | `GET /notes/{id}` | A01 | `WHERE id = ? AND owner_id = ?`;返回 404 |
| 3 | 可伪造的令牌:令牌是 `sha256(username)`,任何人都能算出任意用户的令牌 | `make_token` | A07 / A02 | 使用 `secrets.token_urlsafe(32)` 生成随机令牌,存放在服务端并设置过期时间 |
| 4 | 源码中硬编码的管理员令牌 | `ADMIN_TOKEN` | A07 / A05 | 从环境变量或密钥管理器加载;更好的做法是给用户赋予角色 |
| 5 | 令牌比较不是常量时间 | `/admin/users`、`user_from_token` | A07 | `hmac.compare_digest` |
| 6 | 未加盐的 MD5 密码哈希 | `hash_password` | A02 | 通过库使用 argon2id 或 bcrypt |
| 7 | 路径穿越:`file=../notes_lab.db` 或 `../../...` | `/export` | A01 | 解析路径,确认它位于 `EXPORT_DIR` 内,并且只允许访问调用者自己的文件 |
| 8 | 导出没有限定在调用者范围内:`file=bob.txt` 对 alice 也有效 | `/export` | A01 | 由已认证的用户推导文件名,而不是用参数 |
| 9 | 向客户端返回堆栈跟踪 | `except` 代码块 | A05 | 返回通用的 500 响应体;细节记录在服务端日志中 |
| 10 | 用户枚举:“用户不存在”与“密码错误”返回不同的错误 | `/login` | A07 | 两种情况返回相同的错误和相近的耗时 |
| 11 | 通配符 CORS | `_send` | A05 | 限制来源;对非浏览器 API 则直接省略 |
| 12 | `/admin/users` 返回密码哈希 | `/admin/users` | A02 / A01 | 只查询需要的列 |
| 13 | `/login` 没有速率限制 | `/login` | A04 / A07 | 速率限制,加上锁定或退避 |

优秀的学生能找到 7 个或更多。需要留意的常见 AI“修复”:用转义引号代替参数化(1);只给 `/notes/{id}` 加了所有者检查而没有给 `/export` 加(2 和 8);把 MD5 换成 SHA-256(6,仍然很快且未加盐)。
