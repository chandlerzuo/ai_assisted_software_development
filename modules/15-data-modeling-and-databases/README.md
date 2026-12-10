# Module 15: Data Modeling & Databases

> **Slides:** [lecture deck](../../slides/15-data-modeling-and-databases/index.html), with animated visualizations and demos
> **Replaces / compresses:** an undergraduate databases course (relational model, SQL, normalization, indexing, transactions) plus the practical parts of a NoSQL/data-systems elective.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 07 Core data structures (B-trees and hash tables, at the concept level), 10 Operating systems (files, durability), 11 Concurrency, 14 Object-oriented & functional design.

## Why this matters

Code is easy to change; data is not. A bad function can be rewritten in an afternoon. A bad schema with ten million rows in it takes a careful, multi-week migration, and every service that reads it has to change too. The database is usually the longest-lived and most critical part of a system, and most serious production incidents involve it: a missing index that brings the site down under load, a race condition that sells the same seat twice, a migration that locks a table for an hour.

AI tools generate SQL and ORM code fluently, and that code usually works on a laptop with 50 rows and one user. The failures appear at scale and under concurrency, which is exactly where you won't see them in a quick test. This module gives you the judgment to design a schema, read a query plan, and know which concurrency anomalies your transactions do and don't prevent. That last point is the heart of P2's seat-booking requirement.

## Learning objectives

After this module, students can:

- **Model** a domain as tables with keys, relationships, and constraints, and normalize it to avoid update anomalies.
- **Read and review** SQL queries involving joins, aggregation, and subqueries, and predict their results.
- **Explain** how a B-tree index speeds up lookups, and **choose** indexes (including composite indexes) for a given query workload.
- **Read** an `EXPLAIN` plan and identify full scans and missing indexes.
- **Explain** ACID and the standard isolation levels, and **reproduce** lost updates, non-repeatable reads, phantoms, and write skew.
- **Choose** a concurrency-control approach (atomic conditional update, row locks, optimistic versioning, constraints, serializable isolation) for a given race.
- **Plan** a backward-compatible schema migration.
- **Compare** relational and non-relational stores and justify a choice for a given access pattern.

## Core concepts

### 1. The relational model

A relational database stores data in **tables** (relations). Each **row** is a record; each **column** has a type. Three kinds of constraints do most of the work:

- **Primary key:** uniquely identifies a row (`events.id`).
- **Foreign key:** a column that must match a primary key in another table (`tickets.event_id → events.id`). The database refuses orphans.
- **Check, unique, and not-null constraints:** rules the database enforces on every write, no matter which code path does the writing.

```sql
CREATE TABLE events (
    id           BIGSERIAL PRIMARY KEY,
    name         TEXT        NOT NULL,
    starts_at    TIMESTAMPTZ NOT NULL,
    capacity     INTEGER     NOT NULL CHECK (capacity > 0),
    seats_sold   INTEGER     NOT NULL DEFAULT 0,
    CHECK (seats_sold >= 0 AND seats_sold <= capacity)
);

CREATE TABLE users (
    id     BIGSERIAL PRIMARY KEY,
    email  TEXT NOT NULL UNIQUE
);

CREATE TABLE bookings (
    id          BIGSERIAL PRIMARY KEY,
    event_id    BIGINT  NOT NULL REFERENCES events(id),
    user_id     BIGINT  NOT NULL REFERENCES users(id),
    qty         INTEGER NOT NULL CHECK (qty > 0),
    status      TEXT    NOT NULL CHECK (status IN ('held', 'paid', 'cancelled')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

**Constraints are your last line of defense.** Application code has bugs, several services may write the same table, and an engineer might fix data by hand at 2 a.m. A `CHECK (seats_sold <= capacity)` constraint makes overselling *impossible*, no matter what the code does. AI-generated schemas frequently omit constraints. Add them.

Relationships come in three shapes:

- **One-to-many:** one event has many bookings. A foreign key goes on the "many" side.
- **Many-to-many:** users can favorite many events, and events have many fans. Use a **join table** `favorites(user_id, event_id)` with a composite primary key.
- **One-to-one:** rare; often just extra columns on the same table.

### 2. Normalization, in practice

**Normalization** means each fact is stored in exactly one place. It's DRY (Module 13) for data. If the event name is copied into every booking row, renaming the event requires updating thousands of rows, and if one update is missed the data contradicts itself (an *update anomaly*).

The practical rule (roughly third normal form): **every non-key column should describe the key, the whole key, and nothing but the key.** `bookings.event_name` describes the event, not the booking, so it belongs in `events`.

**Denormalization** (deliberately duplicating data) is a legitimate performance trade-off, for example caching `seats_sold` on `events` rather than computing `SUM(qty)` over bookings every time. When you do it, you take on the job of keeping copies consistent: update both in the same transaction, and ideally have a reconciliation check.

### 3. SQL you need to read fluently

```sql
-- Filter, sort, limit
SELECT id, name, starts_at FROM events
WHERE starts_at > now() ORDER BY starts_at LIMIT 20;

-- Join: bookings with their event and user
SELECT b.id, e.name, u.email, b.qty
FROM bookings b
JOIN events e ON e.id = b.event_id
JOIN users  u ON u.id = b.user_id
WHERE b.status = 'paid';

-- Aggregate: seats sold per event, including events with no bookings
SELECT e.id, e.name, COALESCE(SUM(b.qty), 0) AS sold
FROM events e
LEFT JOIN bookings b ON b.event_id = e.id AND b.status = 'paid'
GROUP BY e.id, e.name
HAVING COALESCE(SUM(b.qty), 0) < e.capacity;
```

Things to watch for in review:

- **`JOIN` vs. `LEFT JOIN`:** an inner join silently drops events with no bookings. Is that intended?
- **Filter placement in a `LEFT JOIN`:** putting `b.status = 'paid'` in the `WHERE` clause instead of the `ON` clause turns the left join back into an inner join.
- **`NULL` semantics:** `NULL = NULL` is not true; use `IS NULL`. `COUNT(column)` skips nulls; `COUNT(*)` doesn't.
- **Accidental fan-out:** joining two one-to-many tables at once multiplies rows, so a `SUM` double-counts.
- **No `ORDER BY` means no guaranteed order**, even if results look sorted in testing.

### 4. Indexes

Without an index, finding rows matching `WHERE email = 'a@b.com'` requires reading every row: a **full table scan**, O(n). An **index** is a separate data structure, usually a **B-tree** (a balanced, wide search tree, Module 07), mapping column values to row locations. Lookup becomes O(log n), and with a high branching factor, a billion-row index is only about 4–5 levels deep.

Indexes also make **range queries** (`starts_at BETWEEN ...`) and **sorting** fast, because B-tree entries are stored in order.

**Composite indexes** are on multiple columns, ordered like a phone book (last name, then first name). An index on `(event_id, status)` helps queries filtering on `event_id` alone, or on `event_id` and `status`, but *not* queries filtering on `status` alone. This is the **leftmost-prefix rule**.

**Indexes aren't free.** Every insert and update must also update every index, and indexes consume disk and memory. Index for the queries you actually run.

**Reading a query plan:** every serious database can show how it will execute a query.

```sql
EXPLAIN ANALYZE
SELECT * FROM bookings WHERE user_id = 42 AND status = 'paid';

-- Before an index:
--   Seq Scan on bookings  (actual time=0.02..183.4 rows=12 loops=1)
--     Filter: ((user_id = 42) AND (status = 'paid'))
--     Rows Removed by Filter: 999988
-- After CREATE INDEX ON bookings (user_id, status):
--   Index Scan using bookings_user_id_status_idx on bookings (actual time=0.03..0.05 rows=12)
```

"Seq Scan" with millions of "Rows Removed by Filter" on a frequent query means a missing index.

**Foreign keys are not indexed automatically in PostgreSQL.** `bookings.event_id` needs its own index if you look up bookings by event, which you will.

**The N+1 query problem:** an ORM loop like `for event in events: event.bookings.count()` issues one query for the list and then one per item. With 1,000 events, that's 1,001 round trips. Fix it with a join, an aggregate query, or the ORM's eager-loading option. AI-generated ORM code does this constantly.

### 5. Transactions and ACID

A **transaction** groups operations so they succeed or fail together:

```sql
BEGIN;
UPDATE events SET seats_sold = seats_sold + 2 WHERE id = 7;
INSERT INTO bookings (event_id, user_id, qty, status) VALUES (7, 42, 2, 'held');
COMMIT;   -- or ROLLBACK on error
```

**ACID:**

- **Atomicity:** all or nothing. If the insert fails, the update is undone.
- **Consistency:** constraints hold after every committed transaction.
- **Isolation:** concurrent transactions don't interfere with each other, *to a degree set by the isolation level* (see below).
- **Durability:** once committed, data survives crashes. This is implemented with a write-ahead log flushed to disk (`fsync`, Module 10).

### 6. Isolation levels and anomalies

Isolation is where AI-generated code and new engineers most often go wrong. Running transactions one at a time (**serially**) would be perfectly safe but slow, so databases allow overlap, which permits certain **anomalies**:

| Anomaly | What happens | Ticketing example |
|---|---|---|
| **Dirty read** | T1 reads T2's uncommitted write, then T2 rolls back | You see seats as sold that were never paid for |
| **Non-repeatable read** | T1 reads a row twice and gets different values because T2 committed in between | Price checked at the start differs from the price at checkout |
| **Phantom** | T1 runs a query twice; T2 inserted rows matching it in between | "Count of bookings for this event" changes mid-transaction |
| **Lost update** | T1 and T2 both read a value, compute, and write; one write overwrites the other | Two buyers both read `seats_sold = 99` and both write `100`: two seats sold, one counted |
| **Write skew** | T1 and T2 read overlapping data, each checks a condition, then each writes a *different* row; together they violate the rule | Two buyers each check "is seat A12 free?" (yes), each insert a booking row for A12 |

Standard isolation levels, and how PostgreSQL implements them:

| Level | Prevents | Postgres notes |
|---|---|---|
| Read Uncommitted | (nothing guaranteed) | Treated as Read Committed |
| **Read Committed** | Dirty reads | **Postgres default.** Each statement sees data committed before it began |
| Repeatable Read | + non-repeatable reads (the SQL standard still allows phantoms here) | Snapshot isolation: the transaction sees one snapshot, so in Postgres phantoms are prevented too. Concurrent writes to the same row cause a serialization error. **Write skew still possible** |
| **Serializable** | All of the above, including write skew | Behaves as if transactions ran one at a time; aborts some transactions with serialization errors that **the application must retry** |

Other databases differ. MySQL InnoDB's default is Repeatable Read with different locking behavior, and SQLite allows only one writer at a time. Always check your database's documentation rather than assuming.

**The lost-update bug in application code.** This is the classic bug AI produces for "book a seat":

```python
# BUG: read-modify-write across two statements, at Read Committed
row = db.execute("SELECT seats_sold, capacity FROM events WHERE id = %s", (event_id,)).fetchone()
if row.seats_sold + qty <= row.capacity:
    db.execute("UPDATE events SET seats_sold = %s WHERE id = %s", (row.seats_sold + qty, event_id))
```

Two concurrent requests both read 99, both pass the check, and both write 100. Fixes, from simplest to most general:

1. **Atomic conditional update:** let the database do the check and the write in one statement.

   ```sql
   UPDATE events SET seats_sold = seats_sold + %(qty)s
   WHERE id = %(event_id)s AND seats_sold + %(qty)s <= capacity
   RETURNING seats_sold;
   -- 0 rows updated means sold out
   ```

   In Postgres, the second concurrent update waits for the first's row lock, then re-evaluates the `WHERE` clause against the new value.

2. **Pessimistic locking:** `SELECT ... FOR UPDATE` locks the row until the transaction ends, so other transactions trying to lock it wait.
3. **Optimistic concurrency:** add a `version` column; `UPDATE ... SET ..., version = version + 1 WHERE id = ? AND version = ?`. If zero rows are updated, someone else changed it first: re-read and retry. This works well when conflicts are rare.
4. **Unique constraints for assigned seats:** `UNIQUE (event_id, seat_id)` on a seat-assignment table makes double-booking a specific seat impossible, which turns the write-skew case into a constraint violation you handle as "seat taken."
5. **Serializable isolation plus retries:** the most general option. The database detects dangerous interleavings, and the application retries aborted transactions.

The `CHECK (seats_sold <= capacity)` constraint is the backstop: even if every other mechanism has a bug, the database rejects the oversell.

### 7. Schema migrations

Schemas evolve. A **migration** is a versioned script that changes the schema (tools: Alembic, Flyway, Prisma Migrate, Django migrations). Rules for production migrations:

- **Migrations are code:** checked in, reviewed, and tested on a copy of production-shaped data.
- **Be backward compatible across a deploy.** During a rolling deploy, old and new application code run at the same time against the same database (Module 20). Use **expand/contract**:
  1. *Expand:* add the new column (nullable, or with a default) and deploy code that writes both old and new.
  2. *Backfill* existing rows in small batches.
  3. Switch reads to the new column.
  4. *Contract:* once nothing reads the old column, drop it in a later release.
- **Beware locking.** Some operations lock or rewrite a whole table (certain column type changes; adding an index without `CONCURRENTLY` in Postgres). On a large hot table, that's an outage.
- **Destructive changes are hard to reverse.** Dropping a column deletes data. Take a backup and plan the rollback.

### 8. Beyond relational

| Store type | Model | Good for | Examples |
|---|---|---|---|
| Relational (SQL) | Tables, joins, transactions | Most application data; the default choice | PostgreSQL, MySQL, SQLite |
| Key-value | `get/put` by key | Caches, sessions, very high-throughput simple lookups | Redis, DynamoDB |
| Document | JSON-like documents | Data read and written as one self-contained unit | MongoDB, DynamoDB |
| Wide-column | Partitioned rows, column families | Massive write-heavy, time-series workloads | Cassandra, Bigtable |
| Search | Inverted indexes | Full-text search and ranking (you built one in P1) | Elasticsearch, OpenSearch |
| Analytical (columnar) | Column-oriented storage | Aggregations over billions of rows | BigQuery, ClickHouse, DuckDB |

**Default to a relational database** unless you can name the specific access pattern or scale requirement it can't meet. NoSQL stores usually require you to **design around your access patterns up front** (for example, DynamoDB key design), give up joins, and often give up multi-item transactions or offer weaker consistency (Module 23). Those trade-offs are fine when chosen deliberately, and painful when chosen because "NoSQL scales."

## What we skip (and why)

- **Relational algebra and calculus notation.** SQL is what you read in practice.
- **Formal normal forms beyond 3NF** (BCNF, 4NF, 5NF). Rarely the deciding factor in real schemas.
- **Storage engine and query optimizer internals** (buffer pool management, join-algorithm costing in detail). We cover enough to read a plan, not to build an engine.
- **Hand-writing large amounts of SQL or ORM boilerplate.** AI does this well; reviewing it is what you need.
- **ER-diagram notation drills.** A simple diagram with tables, keys, and arrows is enough.

## How AI gets this wrong

| Failure mode | What it looks like | How to detect / prevent |
|---|---|---|
| **Read-modify-write races** | `SELECT`, check in Python, then `UPDATE` | Look for any check-then-write; require atomic updates, locks, or constraints; run concurrent tests |
| **Missing constraints** | No `NOT NULL`, `UNIQUE`, `CHECK`, or foreign keys | Review the schema DDL explicitly, not just the ORM models |
| **Missing indexes** | Lookups by foreign key or email without indexes | `EXPLAIN` the main queries at realistic data sizes |
| **N+1 queries** | ORM attribute access inside loops | Log query counts per request in tests |
| **SQL injection** | String formatting: `f"... WHERE email = '{email}'"` | Require parameterized queries everywhere (Module 18) |
| **Wrong isolation assumptions** | "We're in a transaction, so it's safe" | Name the anomaly the code must prevent and the mechanism that prevents it |
| **Floats for money** | `price FLOAT` | Integer cents or `NUMERIC` |
| **Timezone bugs** | `TIMESTAMP` without time zone; local times in the database | Store UTC (`TIMESTAMPTZ`); convert at the edges |
| **Unsafe migrations** | Drop and recreate; non-concurrent index on a large table; renames that break running code | Review every migration for locking, reversibility, and old/new code compatibility |
| **Swallowed transaction errors** | Catching an exception but not rolling back, or retrying without restarting the transaction | Check error-handling paths around every transaction |

## Labs (open-source LLM)

All labs use PostgreSQL in a container, bound to localhost only:

```bash
docker run --name pg-lab -e POSTGRES_PASSWORD=lab -p 127.0.0.1:5432:5432 -d postgres:16
docker exec -it pg-lab psql -U postgres
```

### Lab 15.1: Schema design review

- **Goal:** Design the P2 schema, then compare it with an AI's design.
- **Setup:** Any 7B+ model.
- **Steps:**
  1. Without AI, design tables for P2: users, events, seats or capacity, bookings or holds, and payments. Write the DDL with all keys and constraints.
  2. Prompt the model with the P2 requirements and ask for a PostgreSQL schema.
  3. Diff the two designs. For every difference, decide who is right and why. Check specifically for missing constraints, floats for money, timezone handling, and denormalization without a consistency plan.
  4. Load both schemas into Postgres and try to insert five kinds of invalid data (negative qty, oversold event, booking for a nonexistent user, duplicate email, unknown status). Which schema rejects more?
- **Deliverable:** Your final schema, the comparison, and the invalid-insert results table.

### Lab 15.2: Indexes and query plans

- **Goal:** See the effect of indexes at realistic scale.
- **Steps:**
  1. Ask the model for a script that generates 1,000 events, 100,000 users, and 2,000,000 bookings using `generate_series`. Review it before running it.
  2. Write (or have the model write) the five queries P2 runs most often: a user's bookings, an event's remaining capacity, upcoming events, bookings by status for an event, and lookup by email.
  3. Run `EXPLAIN ANALYZE` on each. Record the plan type and time.
  4. Ask the model which indexes to add. Before accepting, predict for each index which queries it helps, using the leftmost-prefix rule. Add them, re-run, and record the results.
  5. Measure the cost: time a bulk insert of 100,000 bookings with and without the indexes.
- **What to look for:** Did the model suggest redundant indexes (for example, `(event_id)` and `(event_id, status)`)? Indexes on low-selectivity columns alone?
- **Deliverable:** A before/after table of plans and timings, plus the write-cost measurement.

### Lab 15.3: Reproduce isolation anomalies

- **Goal:** Make lost updates and write skew happen, then prevent them.
- **Steps:**
  1. Open two `psql` sessions side by side. In both, `BEGIN;` and `SELECT seats_sold FROM events WHERE id = 1;`. Then in each, update `seats_sold` to the value read plus 1 and `COMMIT`. Observe the lost update.
  2. Repeat at `BEGIN ISOLATION LEVEL REPEATABLE READ;`. What error does the second session get?
  3. Create a write-skew scenario: a `seat_assignments(event_id, seat_label, booking_id)` table without a unique constraint. In two sessions at Repeatable Read, each checks that seat A12 is free and inserts a row for it. Both succeed. Repeat at `SERIALIZABLE`, then fix it properly with `UNIQUE (event_id, seat_label)`.
  4. Ask the model to write a Python `book_seats(event_id, qty)` function. Write a test that runs 50 concurrent bookings (threads, each with its own connection) against an event with capacity 10. Does it oversell? Fix it with an atomic conditional update and rerun.
- **Deliverable:** Session transcripts for each anomaly, the concurrent test, and the before/after oversell counts. Carry the fix and the test into P2.

## Review checklist

- [ ] Does every table have a primary key? Are relationships enforced with foreign keys?
- [ ] Are business rules that *must* hold enforced by constraints (`NOT NULL`, `UNIQUE`, `CHECK`)?
- [ ] Is each fact stored once? Where data is denormalized, is consistency maintained in the same transaction?
- [ ] Money as integers or `NUMERIC`; times as UTC `TIMESTAMPTZ`?
- [ ] Are all queries parameterized?
- [ ] Do the frequent queries have supporting indexes (checked with `EXPLAIN` at realistic size)? Are there unused or redundant indexes?
- [ ] Any N+1 query patterns?
- [ ] For every check-then-write: which anomaly could occur, and what prevents it?
- [ ] Do transaction error paths roll back, and are serialization failures retried?
- [ ] Is each migration backward compatible with the running code, non-locking on large tables, and reversible or backed up?

## Exercises

1. **Model it.** Design tables for a course-registration system (students, courses, sections, enrollments, waitlists) with keys and constraints.
2. **Normalize.** Given a single wide `orders` table with repeated customer and product data, list the update anomalies it allows and split it into normalized tables.
3. **Predict the result.** For five queries over a small provided dataset (joins, `LEFT JOIN` with filters, `GROUP BY`/`HAVING`, `NULL` comparisons), write the exact result rows.
4. **Find the fan-out.** A query joins `events` to both `bookings` and `reviews` and reports `SUM(qty)`. Explain why the sum is wrong and rewrite the query.
5. **Pick the index.** For a list of six queries, propose the minimal set of indexes, and say which queries each index serves.
6. **Read the plan.** Given three `EXPLAIN ANALYZE` outputs, identify the bottleneck in each and propose a fix.
7. **Name the anomaly.** For five described interleavings of two transactions, name the anomaly (if any), and give the weakest Postgres isolation level that prevents it.
8. ★ **Fix the race.** Given an AI-written `transfer(from, to, amount)` function that reads both balances and then writes both, explain two distinct concurrency bugs (including a deadlock risk) and fix them.
9. ★ **Plan a migration.** Rename `bookings.qty` to `bookings.quantity` on a 50M-row table with zero downtime. Write the expand/contract steps and the deploy order.
10. ★ **SQL or not?** For three described systems (a chat app's message history, an e-commerce order system, a clickstream analytics pipeline), choose a store type and justify the choice by access pattern and consistency needs.

## Key takeaways

- Data outlives code. Design schemas carefully and enforce invariants with constraints.
- Read SQL critically: join types, `NULL` handling, and fan-out are common sources of silently wrong results.
- Indexes turn O(n) scans into O(log n) lookups at a write cost. Verify with `EXPLAIN` at realistic sizes.
- "It's in a transaction" is not a safety argument. Name the anomaly and the mechanism that prevents it.
- Check-then-write in application code is the most common AI-generated database bug. Use atomic updates, locks, constraints, or serializable isolation with retries.
- Migrations must be backward compatible with the code still running during a deploy.
- Default to relational. Choose other stores for specific, named access patterns.

## Further reading

- Martin Kleppmann, *Designing Data-Intensive Applications* (2017). Chapters 2, 3, and 7 (data models, storage and indexes, transactions). The 2nd edition is in progress; use the latest available.
- PostgreSQL documentation: [Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html) and [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html).
- Markus Winand, [*Use The Index, Luke*](https://use-the-index-luke.com/). The best practical guide to SQL indexing.
- Hal Berenson et al., "A Critique of ANSI SQL Isolation Levels" (1995). The classic paper defining the anomalies.
- Alex DeBrie, *The DynamoDB Book* (2020). For seeing how access-pattern-first NoSQL design differs.
