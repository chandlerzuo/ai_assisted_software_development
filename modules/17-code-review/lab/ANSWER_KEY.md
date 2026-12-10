# Lab 17 Answer Key

**Don't read this until you've submitted your review.**

Each PR has a set of seeded defects, listed by severity. Count a finding as a match if you identified the same underlying problem, even if you worded it differently or proposed a different fix. Issues you raised that aren't listed may still be valid; check them with your instructor before counting them against your precision.

---

## PR #12: Booking creation and cancellation (10 defects)

| # | Severity | Location | Defect | Why it matters / fix |
|---|---|---|---|---|
| 1 | blocking | `create_booking`: `SELECT` … then `UPDATE events SET seats_sold = %s` | **Lost update / oversell race.** Two concurrent requests read the same `seats_sold`, both pass the check, and both write the same new value. Seats are oversold and undercounted. | Use an atomic conditional update: `UPDATE events SET seats_sold = seats_sold + %s WHERE id = %s AND seats_sold + %s <= capacity`, then check the row count. Keep a `CHECK (seats_sold <= capacity)` constraint as a backstop. Add a concurrent test (Module 15, Lab 15.3). |
| 2 | blocking | `BookingRequest.qty: int` | **No validation of `qty`.** Zero or negative quantities are accepted. A negative `qty` *decreases* `seats_sold` and creates a booking with a negative total. | `qty: int = Field(ge=1, le=10)`. The deleted `test_zero_qty_rejected` test would have caught this. |
| 3 | blocking | `cancel_booking` | **Missing authorization (insecure direct object reference).** Any authenticated user can cancel any booking by guessing IDs. `user` is fetched but never checked. | Add `WHERE id = %s AND user_id = %s`, and return 404 (not 403) if not found, to avoid revealing that the booking exists. |
| 4 | blocking | PR description vs. diff | **Claimed idempotency isn't implemented.** The `Idempotency-Key` header is accepted and then ignored. Retries create duplicate bookings. | Implement the design from Module 16, Section 4, or remove the claim. *Always verify description claims against the diff.* |
| 5 | blocking | `tests/test_bookings.py` | **Tests weakened to pass.** `test_create_booking` no longer checks `qty` or `seats_sold`. `test_sold_out` now accepts 500. `test_zero_qty_rejected` was deleted. | Restore the assertions. Accepting 500 in a test hides a server error. Deleting a failing test hides a real bug (#2). |
| 6 | blocking | `cancel_booking`: `f"SELECT ... WHERE id = {booking_id}"` | **SQL built with string formatting.** Here FastAPI validates `booking_id` as an `int`, so this exact line isn't exploitable today. It's still a blocking issue: the pattern becomes injectable the moment the type changes or the code is copied. | Use a parameterized query, like the rest of the file. Give credit for noting the `int` mitigation. |
| 7 | blocking | `cancel_booking` | **Double-cancel race.** Two concurrent cancels both read `status = 'held'` and both decrement `seats_sold`, freeing seats that were never sold. | `UPDATE bookings SET status = 'cancelled' WHERE id = %s AND user_id = %s AND status <> 'cancelled'`; decrement seats only if exactly one row was updated, in the same transaction. |
| 8 | suggestion (blocking if money is persisted) | `total = float(price) * body.qty` | **Floating-point money.** Float rounding errors (Module 09). | Integer cents, or `Decimal` with a `NUMERIC` column. |
| 9 | suggestion | `except Exception as e: raise HTTPException(500, f"booking failed: {e}")` | **Leaks internal error text** (possibly SQL, constraint names, or connection details) to clients. Also contradicts the "consistent error responses" claim: errors are plain strings with no `code` field. | Log the exception with a request ID; return a generic problem-details body with a stable `code`. |
| 10 | nit | `create_booking` response | Missing `Location` header on 201; the response shape isn't defined by a schema. | Add a response model and a `Location: /v1/bookings/{id}` header. |

Also acceptable: `cancel_booking` has no rollback on exceptions; cancellation of a *paid* booking should trigger a refund (question for the author).

---

## PR #19: Nightly refund job (10 defects)

| # | Severity | Location | Defect | Why it matters / fix |
|---|---|---|---|---|
| 1 | blocking | `API_KEY = os.environ.get(..., "sk_live_...")` | **Live secret committed to the repository** as a default value. Anyone with repo access, and every clone and fork, now has it. And if the environment variable is missing, the job silently uses it. | Remove it, **rotate the key** (removing it from the code isn't enough: it stays in git history), and fail fast if the environment variable is missing. |
| 2 | blocking | Single `conn.commit()` at the end | **Non-idempotent refunds.** If the job crashes partway, refunds already issued are never marked `refunded`, and the next run refunds them again. Overlapping runs (a slow job plus the next cron trigger) do the same. | Pass an idempotency key to the provider (e.g., `refund-{booking_id}`); mark state per booking (e.g., `refund_pending` → `refunded`) and commit per booking; prevent concurrent runs with a lock (e.g., Postgres advisory lock or `SELECT ... FOR UPDATE SKIP LOCKED`). |
| 3 | blocking | `except Exception: pass`; non-200 ignored | **Failures silently swallowed.** Declined refunds, 5xx errors, and bugs disappear. The job logs "complete" even if every refund failed, and customers never get their money. | Log each failure with context; count successes and failures and emit metrics; exit non-zero on failures; alert (Module 19). |
| 4 | blocking | `requests.post(...)` | **No timeout.** One hung connection stalls the job forever. (`requests` has no default timeout.) | `timeout=(3, 10)`, plus bounded retries with backoff, and only for retry-safe errors. |
| 5 | blocking | `requirements.txt` | **Unpinned and suspicious dependencies.** `requests` is unpinned; `requests-retry-helper` is never imported and is not a well-known package, so it could be a typosquat or abandoned. | Remove the unused package; pin versions; verify any new dependency's name, maintainer, and license (Module 18). |
| 6 | blocking | `SELECT *` with `b[3]`, `b[6]`, `b[7]` | **Positional column access on `SELECT *`.** Adding or reordering a column silently shifts the indices, and the job could refund the wrong amount or charge. | Select named columns explicitly and use a row factory that returns named fields. |
| 7 | blocking | Whole PR | **No automated tests** for code that moves money. "Tested manually against staging" can't be re-run and covers only one path. | Inject the payment client (Module 14); test with a fake: success, decline, timeout, crash mid-run and rerun (no double refund), and a partially refunded booking. |
| 8 | suggestion | `log.info(f"... {user_email} charge={charge_id}")` | **Personal data in logs.** Email addresses (and payment identifiers) in logs spread PII to every system and person with log access. | Log booking IDs only. |
| 9 | suggestion | `datetime.now()` | **Naive local time** compared against a timezone-aware column. Results depend on the server's and session's time zone. | Use `now()` in SQL, or `datetime.now(timezone.utc)`. |
| 10 | suggestion | Loops and transaction | **N+1 queries and one long transaction** across every refund call holds a transaction open for the entire job (minutes or hours). | One query joining events and bookings, processed in batches; short transactions per booking. |

Also acceptable: `amount_cents` refunds the full amount even if the booking was partially refunded already (question for the author); there's no dry-run mode for a job that moves money.

---

## PR #27: LRU cache for search (9 defects)

| # | Severity | Location | Defect | Why it matters / fix |
|---|---|---|---|---|
| 1 | blocking | `key = q.strip().lower()` | **Cache key ignores the user.** `search_index.query` filters out documents the user can't see, but the cached result is shared by everyone. User A's private documents are served to user B for the same query. **Data leak.** | Include the user (or the user's permission set) in the key, or cache only permission-independent data and filter per request. |
| 2 | blocking | `LRUCache` docstring vs. implementation | **Not thread-safe, despite the claim.** Concurrent `move_to_end`, insert, and `popitem` on an `OrderedDict` from multiple threads can corrupt ordering or raise errors. `get` checks `key in self._data` and then reads it, a check-then-act race with eviction, which can raise `KeyError`. | Guard `get` and `put` with a `threading.Lock`, or use a proven implementation. Add a multi-threaded stress test. |
| 3 | blocking | `popitem(last=True)` | **Evicts the wrong end.** `last=True` removes the *most* recently used item, which is the entry just inserted. Once the cache is full, every new query is evicted immediately, and the cache contents freeze. | `popitem(last=False)` evicts the least recently used item. Add a test: max 2, put a, b, get a, put c → b evicted, a and c remain. |
| 4 | blocking | `results.sort(...)` on the cached list | **Mutating a shared cached object.** Each request sorts the cached list in place. Concurrent requests sort the same list simultaneously, and any caller that modifies results corrupts the cache for everyone. | Sort once before caching; store an immutable tuple; return copies. |
| 5 | suggestion | No TTL or invalidation | **Stale results.** Edited documents, new documents, and *revoked permissions* are never reflected until eviction. Combined with #1, a document made private stays visible. | Add a TTL and invalidate on index updates (Module 23: cache invalidation). |
| 6 | suggestion | `if not results:` | **Empty results are treated as a cache miss**, so queries with no matches always hit the slow path, which is a common pattern for typos and bots. | `if results is None:`. Consider caching empty results with a short TTL. |
| 7 | question | `key` normalized, `query(q, ...)` called with raw `q` | Is the index case- and whitespace-insensitive? If not, `"Foo"` and `"foo"` share a cache entry but should return different results. | Either normalize before querying, or don't normalize the key. |
| 8 | suggestion | Cache stores full result lists | **Memory is unbounded per entry.** 10,000 entries × an arbitrarily long result list. `limit` is applied after caching. | Cache the top N (the maximum `limit`) results only, and estimate memory: entries × results × bytes per result. |
| 9 | blocking | `tests/test_cache.py` | **Tests don't test the claims.** No eviction-order test (which would have caught #3), no concurrency test (#2), no per-user isolation test (#1), no endpoint test. | Add those tests. A test for each claim in the PR description is a good default. |

---

## Scoring

- **Recall** = seeded defects you found ÷ total seeded (10, 10, 9).
- **Precision** = valid issues you raised ÷ all issues you raised.
- A strong review at this stage of the course finds all **blocking** issues, scoring recall ≥ 0.7 with precision ≥ 0.8. Most students miss at least one "what's missing" defect (PR #12 #4 and PR #27 #1 are the most commonly missed). Note which checklist question would have caught it.
