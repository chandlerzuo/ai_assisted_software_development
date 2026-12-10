# Lab 18.2 answer key (instructors)

Planted vulnerabilities in `vulnerable_notes_app.py`:

| # | Vulnerability | Location | OWASP | Fix |
|---|---|---|---|---|
| 1 | SQL injection: `q` interpolated into a `LIKE` clause. `q = %' OR '1'='1` returns every user's notes. | `/search` | A03 | Parameterize: `... AND body LIKE ?` with `(f"%{q}%",)` |
| 2 | IDOR: note fetched by ID without an owner check | `GET /notes/{id}` | A01 | `WHERE id = ? AND owner_id = ?`; return 404 |
| 3 | Forgeable tokens: token is `sha256(username)`, so anyone can compute any user's token | `make_token` | A07 / A02 | Random tokens from `secrets.token_urlsafe(32)`, stored server-side with expiry |
| 4 | Hard-coded admin token in source | `ADMIN_TOKEN` | A07 / A05 | Load from env or secrets manager; prefer a role on the user |
| 5 | Non-constant-time token comparison | `/admin/users`, `user_from_token` | A07 | `hmac.compare_digest` |
| 6 | Unsalted MD5 password hashing | `hash_password` | A02 | argon2id or bcrypt via a library |
| 7 | Path traversal: `file=../notes_lab.db` or `../../...` | `/export` | A01 | Resolve the path, confirm it's inside `EXPORT_DIR`, and only allow the caller's own file |
| 8 | Export not scoped to caller: `file=bob.txt` works for alice | `/export` | A01 | Derive the filename from the authenticated user, not a parameter |
| 9 | Stack traces returned to clients | `except` blocks | A05 | Generic 500 body; log details server-side |
| 10 | User enumeration: different errors for "no such user" vs. "wrong password" | `/login` | A07 | Same error and similar timing for both |
| 11 | Wildcard CORS | `_send` | A05 | Restrict origins, or omit for a non-browser API |
| 12 | `/admin/users` returns password hashes | `/admin/users` | A02 / A01 | Select only needed columns |
| 13 | No rate limiting on `/login` | `/login` | A04 / A07 | Rate limit and lockout or backoff |

Strong students find 7 or more. Common AI "fixes" to watch for: escaping quotes instead of parameterizing (1), adding an owner check to `/notes/{id}` but not to `/export` (2 and 8), and switching MD5 to SHA-256 (6, still fast and unsalted).
