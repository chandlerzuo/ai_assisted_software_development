# P2: Event Ticketing Service

> **Individual or pairs** · Out: Semester 1, week 13 · Design doc: Semester 1, week 14 · Due: Semester 2, week 4 · Weight: 15%
> **Builds on:** [10 Operating systems](../../modules/10-operating-systems/), [11 Concurrency](../../modules/11-concurrency/), [12 Networking & the web](../../modules/12-networking-and-the-web/), [13 Code quality & modularity](../../modules/13-code-quality-and-modularity/), [14 Object-oriented & functional design](../../modules/14-object-oriented-and-functional-design/), [15 Data modeling & databases](../../modules/15-data-modeling-and-databases/), [16 API design & contracts](../../modules/16-api-design-and-contracts/). Security review uses [18 Security](../../modules/18-security/).

## Overview

You'll build `tixd`, an HTTP API for selling seats to events. An API (application programming interface) is a menu of requests that a program offers to other programs; HTTP is the request-and-response language of the web, so clients send requests such as "list events" and the service (a program that keeps running and answers them) sends back responses. Users browse events, place a **temporary hold** on specific seats, and **confirm** the hold to complete a booking. Holds expire if they aren't confirmed.

The service sounds simple. The hard part is that **two people must never end up with the same seat**, even when hundreds of requests arrive at the same moment (concurrently), clients retry after timeouts (giving up waiting and sending the request again), and holds expire mid-request. AI systems routinely write code that passes every single-user test and double-books under load (heavy simultaneous traffic). You'll prove yours doesn't.

## Learning goals

- Model a domain (the real-world subject, here tickets) with entities (the things it tracks), invariants (facts that must always hold), and state transitions (allowed moves between statuses) (14, 15).
- Design a REST API (a web API built around named resources and standard HTTP methods) with clear contracts (exact rules for requests and responses), error semantics (what each failure looks like), and idempotency (repeating a request is safe) (12, 16).
- Use database transactions (groups of changes that succeed or fail together), constraints (rules the database itself enforces), and isolation levels (how much simultaneous transactions can see of each other) to enforce invariants (15).
- Find and eliminate race conditions (bugs that depend on the timing of simultaneous requests); build a concurrency test harness (a program that stresses the service with many simultaneous clients) (11).
- Implement authentication (who you are) and authorization (what you may do) correctly; threat-model a service (list what could go wrong and how to prevent it) (18).
- Package a service with a database so it runs with one command, using containers (packaged, isolated programs) (10, and preview of 20).

## Specification

### Domain

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE
    AVAILABLE --> HELD: hold
    HELD --> AVAILABLE: hold expires / released
    HELD --> BOOKED: confirm (before expiry)
    BOOKED --> AVAILABLE: booking cancelled
```

- **Event:** `id`, `name`, `venue`, `starts_at` (UTC, the world time standard; ISO 8601, a standard text format for dates and times), `status` (`DRAFT`, `ON_SALE`, `CLOSED`).
- **Seat:** belongs to exactly one event; `section`, `row`, `number`, `price_cents` (an integer, never floating point, which stores decimals only approximately).
- **Hold:** a set of 1–8 seats from one event, owned by one user, with `expires_at = created_at + 5 minutes`.
- **Booking:** created by confirming a hold; owned by the hold's user; references the same seats.
- **User:** `id`, `email`, `password_hash` (a one-way scrambled form of the password), `role` (`CUSTOMER` or `ORGANIZER`).

### Invariants (must hold at all times, under any interleaving of requests)

- **I1.** A seat is in at most one active hold or one active booking, never both and never two of either. (Active means not expired, released, or cancelled.)
- **I2.** A booking can only be created from an unexpired hold owned by the requesting user.
- **I3.** An expired hold never blocks a new hold on the same seats, *whether or not a cleanup job (a background task that tidies old records) has run yet*.
- **I4.** The same idempotency key with the same request body never creates more than one hold or booking.
- **I5.** Money amounts are integers in cents, and a booking's total equals the sum of its seat prices at hold time.

### Functional requirements and API

All endpoints (URLs that accept requests) are under `/v1` (version 1 of the API), accept and return JSON (a text format for structured data), and use the error format below. Times are UTC ISO 8601. `GET`, `POST`, `PATCH`, and `DELETE` are HTTP methods that say what the request does (read, create, partly update, remove); `{id}` in a path stands for a specific item's ID.

| Method & path | Auth | Description |
|---|---|---|
| `POST /v1/users` | none | Register `{email, password}`. Passwords: minimum 12 characters; stored with argon2id or bcrypt (deliberately slow password-scrambling methods that resist guessing). |
| `POST /v1/sessions` | none | Log in; returns a bearer token (a string the client sends with later requests to prove who it is): either an opaque random token stored on the server, or a signed JWT (a self-contained token the server signs so it can't be forged) with ≤ 1 h expiry. |
| `GET /v1/events?status=ON_SALE&cursor=…&limit=…` | none | List events with cursor-based pagination (returning results in pages, using a bookmark called a cursor; `limit` ≤ 100 is the maximum page size). |
| `POST /v1/events` | ORGANIZER | Create an event with its seat map. |
| `PATCH /v1/events/{id}` | ORGANIZER (owner) | Change `status`. You can't move an event back to `DRAFT` once it has bookings. |
| `GET /v1/events/{id}/seats` | none | Seat availability. A seat with an expired hold is reported as `AVAILABLE`. |
| `POST /v1/holds` | CUSTOMER | `{event_id, seat_ids[]}`, with required header `Idempotency-Key` (extra information sent along with the request; see Idempotency below). All-or-nothing: either every seat is held or none is. Returns `201` with the hold, or `409` listing the unavailable seats. |
| `DELETE /v1/holds/{id}` | owner | Release a hold. |
| `POST /v1/holds/{id}/confirm` | owner | Requires `Idempotency-Key`. Creates a booking. `410 Gone` (the item existed but is no longer available) if the hold has expired. |
| `GET /v1/bookings` | CUSTOMER | The caller's bookings only. |
| `POST /v1/bookings/{id}/cancel` | owner | Allowed until 24 h before `starts_at`. Seats become `AVAILABLE`. |
| `GET /healthz` | none | `200` if the service can reach the database (a health check: a simple endpoint that monitoring tools call to see whether the service is working). |

**Error format** (all 4xx and 5xx responses):

```json
{ "error": { "code": "SEAT_UNAVAILABLE", "message": "human-readable", "details": { "seat_ids": ["..."] } } }
```

Status codes (the three-digit number in each response saying how the request went): `400` validation (the request was malformed), `401` unauthenticated, `403` authenticated but not allowed, `404` not found (also used when the resource exists but belongs to someone else, so IDs aren't leaked), `409` conflict, `410` expired hold, `422` the same idempotency key reused with a different body, `429` rate limited (too many requests from one client).

**Idempotency** (doing a request twice has the same effect as once): the server stores `(user_id, idempotency_key) → (request_hash, response)` for 24 hours. A repeated key with the same body returns the original response. A repeated key with a different body returns `422`.

### Non-functional requirements

| ID | Requirement |
|---|---|
| NFR1 | **Zero invariant violations** in the concurrency harness (below): 500 concurrent (simultaneous) clients competing for 100 seats, run 20 times. |
| NFR2 | p95 latency under 150 ms for `POST /v1/holds` at 50 concurrent clients on a laptop. Latency is how long a request takes; p95 means 95% of requests are faster than this. Report p50/p95/p99 (the median, and the 95th and 99th percentiles). |
| NFR3 | `docker compose up` (Docker Compose starts several containers together from one configuration file) starts the service and a PostgreSQL database (a widely used database program). Migrations (scripted changes to the database's structure) run automatically. The service binds to `127.0.0.1:8080` only, meaning it accepts connections from your own computer on port 8080 and from nowhere else. |
| NFR4 | Configuration and secrets (such as passwords and keys) come from environment variables (named settings supplied from outside the code) or a `.env` file that is git-ignored (listed so git never saves it). `.env.example`, a copy with fake values, is committed. |
| NFR5 | Structured JSON logs (a program's written record of what it did, one machine-readable entry per line) with a request ID (a unique label for each request) on every line. Passwords, tokens, and full card-like numbers never appear in logs. |
| NFR6 | Per-user rate limit (a cap on how often one user may call) on `POST /v1/holds` (e.g., 10/min), returning `429` with a `Retry-After` header (a response header telling the client how long to wait). |
| NFR7 | Schema changes are made through versioned migration files, never by hand. |

**Stack** (the technologies you build with): Python with FastAPI (or Flask), or TypeScript with Fastify/Express. These are web frameworks, libraries that handle the routine parts of a web service. PostgreSQL is the database. You may use an ORM (object-relational mapper, a library that turns code objects into database rows and writes the SQL, the database query language, for you), but you must be able to show the SQL it generates for the hold and confirm paths.

**Payment** is out of scope for P2. Treat confirmation as instantly paid. (In Module 19, Lab 19.2, you will extend `confirm` to call a fake payment provider so you can practice timeouts and retries; Module 21 reuses it.)

## The concurrency harness (required)

Write `harness/` (a folder) as a separate program that:

1. Resets the database (erases and recreates it) and creates one event with 100 seats.
2. Launches N concurrent clients (default 500), each logging in and trying to hold 1–4 random seats, then confirming with probability 0.7, releasing with probability 0.1, or letting the hold expire. (For testing, set the expiry to 2 seconds through configuration.)
3. Randomly retries ~10% of requests with the same idempotency key, simulating client timeouts.
4. When done, queries the database directly and **checks invariants I1–I5**, printing any violations.
5. Prints a summary: requests, outcomes by status code, violations (must be 0), and latency percentiles.

**Prove the harness works.** Create a git branch (a separate line of work), `broken-on-purpose`, where you (or the AI) remove the locking or constraint (database rule) that protects I1. Show that the harness detects violations there. A harness that never fails proves nothing.

## Milestones

| Date | Milestone | What you submit |
|---|---|---|
| Sem 1, week 14 | **M1: Design doc** ([template](../../resources/design-doc-template.md)) | Data model (tables, keys, constraints), API contract (an OpenAPI file, a standard machine-readable description of every request and response, is encouraged), how each invariant is enforced, concurrency strategy (how simultaneous requests are kept from conflicting), a first-draft threat model, and the test plan. Reviewed in class. |
| Sem 2, week 2 | **M2: Core service** | Auth (login and permissions), events, holds, and confirm working with tests; `docker compose up` works. |
| Sem 2, week 3 | **M3: Concurrency and idempotency** | Harness passing; `broken-on-purpose` branch demonstrates detection. |
| Sem 2, week 4 | **M4: Final** | Rate limiting, logging, an updated threat model with mitigations (the defenses), load results, `AI_LOG.md`, and a reflection. |

> **Note on sequencing:** the design doc is due before Modules 15–16 are taught. Treat M1 as a first draft. You're expected to revise the data model and API after those modules; document what changed and why.

## Required AI workflow

1. **Design before code.** M1 contains no implementation. Use the AI as a reviewer of the design: "Here is my schema and hold flow. Describe three interleavings of concurrent requests that would violate I1."
2. **Invariants as the spec.** Give the AI the invariants explicitly when delegating. Then *assume it ignored them* and check.
3. **Read the SQL.** For the hold and confirm paths, put the exact SQL statements executed (from logs or the ORM's echo mode, which prints each statement) in `DESIGN.md`, annotated with the locks (mechanisms letting one task at a time use data) or constraints they rely on.
4. **Review every diff,** with special attention to the security and concurrency sections of the [checklist](../../resources/code-review-checklist.md).
5. **AI log:** document at least **three concurrency or security defects** the AI introduced and how you found them.

## Required test plan

- **Unit tests** (checks of small pieces of code in isolation) for domain logic: state transitions, expiry boundaries (exactly at `expires_at`, 1 ms before and after), and price totals.
- **API tests** against a real PostgreSQL instance (in a container), not SQLite (a small file-based database) or mocks (stand-in fakes): every endpoint, every documented error code, and pagination edges (first page, last page, empty result).
- **Authorization matrix:** for every endpoint × {anonymous, other customer, owner, organizer, other organizer}, the expected status code. Generate the matrix as a table and test every cell.
- **Idempotency tests:** same key and same body; same key and different body; concurrent requests with the same key.
- **Concurrency harness** (above), including the `broken-on-purpose` demonstration.
- **Security tests:** SQL injection attempts (crafted input that tricks the database into running attacker-chosen commands) on every string input, oversized bodies, a token for a deleted user, an expired token, tampered JWTs (if you use JWTs), and IDOR attempts (Insecure Direct Object Reference: reading another user's hold just by changing the ID in the request).
- **Time:** inject a clock (pass in a fake clock you control, instead of reading the real one) so expiry can be tested without `sleep` (pausing the program).

## Threat model (required)

A threat model is a structured list of what could go wrong, and how you prevent it. Use STRIDE (a checklist of six threat types, taught in Module 18) over a data-flow diagram (a drawing of how data moves between parts of your service). At minimum, address: credential stuffing on login (attackers trying leaked passwords from other sites), IDOR on holds and bookings, seat scalping by bots holding everything (holds-per-user limits), token theft, injection, secrets in the repo, and dependency vulnerabilities (known security flaws in the libraries you use; run `pip-audit` or `npm audit`, tools that check for them, and record the results). For each threat: likelihood, impact, mitigation (the defense), and the test that verifies the mitigation.

## Deliverables

```
README.md            run, test, harness, and load instructions
docs/DESIGN.md       final design (and a "changes since M1" section)
docs/THREAT_MODEL.md
docs/openapi.yaml    (encouraged; the OpenAPI description of the API)
docs/LOAD.md         NFR1, NFR2 results and method
AI_LOG.md
REFLECTION.md
docker-compose.yml  .env.example  migrations/  src/  tests/  harness/   (src = source code)
```

## Grading rubric (100 points)

| Category | Points | Excellent | Weak |
|---|---|---|---|
| **Design doc (M1) and revisions** | 10 | Invariants mapped to mechanisms; races anticipated; honest revision log | Schema only; concurrency not addressed |
| **API correctness & contract** | 15 | Matches spec, including error codes and pagination; passes hidden staff API tests | Inconsistent status codes; missing validation |
| **Concurrency correctness** | 20 | Zero violations across hidden staff harness runs; mechanism explained with the actual SQL; broken branch demonstrates detection | Violations under load, or "it seems fine" with no evidence |
| **Idempotency & expiry** | 10 | I3 and I4 hold even without a cleanup job running and under concurrent duplicate requests | Retries double-book; expired holds block seats |
| **Security** | 15 | Auth matrix fully tested; no IDOR; passwords hashed correctly; secrets out of git; threat model with verified mitigations | Any IDOR or injection; plaintext or fast-hashed passwords |
| **Tests** | 10 | Real DB; injected clock; full matrix; meaningful assertions | Mocks hide the DB behavior under test; sleeps; flaky tests |
| **Operability** | 10 | One-command startup; structured logs with request IDs; health check; rate limiting; localhost binding | Manual setup; logs leak secrets; binds `0.0.0.0` |
| **Process, git & AI log** | 10 | Small reviewed PRs kept up to date with `main` ([T2](../../toolkit/T2-git-collaboration/)); history cleaned before merge ([T3](../../toolkit/T3-git-recovery-and-power-tools/)); a pre-commit secret scan; at least 3 well-documented caught defects; clear reflection | Single commit; force-pushed over others' work; no log |

**Automatic caps:** a reproducible double-booking in the staff harness caps the grade at 70. Committed secrets: −10.

## Common pitfalls and AI failure modes

- **Check-then-act race.** `SELECT` (a SQL command that reads data) to check that a seat is free, then `INSERT` (a SQL command that adds a row) the hold, in two statements without a lock or unique constraint (a rule that no two rows may have the same value). It passes every sequential test and fails under concurrency. Fix it with a database-level guarantee: a unique or exclusion constraint, `SELECT … FOR UPDATE` (reads rows and locks them so no one else changes them), or a conditional `UPDATE … WHERE status = 'AVAILABLE'` that checks how many rows it actually changed.
- **Application-level locks.** A Python `threading.Lock` or JS mutex (a lock held by one thread at a time) "protects" the seat. It doesn't work across multiple worker processes (separate copies of the running program), which is how the service will actually run.
- **Expiry by cron only.** (cron is a scheduler that runs tasks at set times.) Seats stay blocked until a cleanup job runs, violating I3. Availability must be computed as "booked, or held with `expires_at > now()`".
- **Clock confusion.** Mixing the database's `now()` with the application's clock, or using local time instead of UTC. Pick one source of truth for expiry comparisons.
- **Partial holds.** Holding 3 of 4 seats when the 4th is taken. Holds must be all-or-nothing within one transaction (a group of database operations that succeed or fail together).
- **Deadlocks.** Two transactions each wait for a lock the other holds, because they lock seats in different orders. Lock rows in a consistent order (for example, by seat ID).
- **Idempotency stored after the side effect** in a separate transaction. A crash or concurrent retry between the two leaves duplicates. Store the key in the same transaction, or reserve it with a unique constraint first.
- **IDOR.** `GET /holds/{id}` returns any user's hold because the query filters by `id` only. AI-generated handlers frequently omit the owner check.
- **Weak auth defaults.** JWTs with `alg: none` (a setting meaning "no signature") accepted, hard-coded signing secrets, tokens that never expire, or MD5/SHA-256 password hashing.
- **Floats for money.** `price: float`. Always integer cents.
- **Tests on SQLite.** The AI swaps in SQLite "for speed", whose locking semantics differ from PostgreSQL's, so concurrency tests prove nothing.
- **Binding to `0.0.0.0`** (an address meaning "listen on every network interface", so other machines can connect) in Dockerfiles (container build recipes) and compose port mappings. Use `127.0.0.1:8080:8080`.

## Stretch goals (up to +10, capped at 100)

- A waitlist: when seats free up, notify the earliest waiting user (an in-process queue, a first-in, first-out line kept inside the program, is fine for P2).
- Optimistic concurrency (proceed without locking, and detect conflicts afterwards using a version number stored with each row), benchmarked against pessimistic locking (lock first) at different contention levels (how many clients compete for the same seats).
- OpenAPI-driven contract tests (automatic checks that the service matches its OpenAPI description, e.g., with Schemathesis).
- A minimal web front end. Review its XSS (injecting malicious scripts into a web page) and CSRF (tricking a logged-in browser into sending unwanted requests) defenses.
