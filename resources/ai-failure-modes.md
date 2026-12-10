# Catalog of AI Failure Modes

A consolidated list of the ways AI coding systems commonly fail, organized by area, with links to the module that covers each in depth. Use it as a review aid and as a study guide for closed-AI assessments.

Each entry: **what it looks like** → **how to catch it**.

## Process and interaction

Covered in [00 The AI-assisted engineer](../modules/00-the-ai-assisted-engineer/), [02 Specifications](../modules/02-specifications/), [03 How LLMs write code](../modules/03-how-llms-write-code/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Solving the wrong problem** | Implements a plausible reading of an ambiguous request | Spec with acceptance criteria; ask for a plan first |
| **Hallucinated APIs and packages** | Calls functions, flags, or libraries that don't exist, or don't exist in your version | Run it; check the official docs; pin versions; verify package names on the registry |
| **False claims of success** | "All tests pass" when they don't, or weren't run | Run the tests yourself; demand raw output |
| **Context loss** | Forgets earlier constraints in long sessions; reintroduces fixed bugs | Short sessions per task; conventions file; re-state invariants |
| **Nondeterminism** | The same prompt gives different code each run | Treat every output as a new candidate to review; don't assume a past review still holds |
| **Sycophancy** | Agrees with your wrong premise; "fixes" correct code because you said it was broken | Ask neutral questions; ask for evidence; use a fresh session as reviewer |
| **Scope creep** | Edits unrelated files; refactors without being asked | Review the file list in every diff; constrain allowed files |
| **Looping** | Repeats the same failing approach | Stop; reframe; add a failing test; fix by hand |

## Reading, tooling, and environment

Covered in [01 Reading programs](../modules/01-reading-programs/), [04 Tools of the trade](../modules/04-tools-of-the-trade/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Wrong explanation of code** | Confident, fluent, and inaccurate description of what code does | Predict-then-run: trace it yourself, then execute |
| **Unpinned or bloated dependencies** | Adds packages for trivial tasks; no version pins | Review dependency changes; justify each new package |
| **Typosquatted or invented packages** | `pip install` of a name that's close to a real one, or doesn't exist (and could be registered by an attacker) | Verify names on PyPI/npm; check download history and maintainers |
| **Destructive commands** | `rm -rf`, `git reset --hard`, `git push --force`, `chmod -R 777` | Approval mode; branches; sandbox |
| **Environment assumptions** | Hard-coded paths, OS-specific separators, assumes tools are installed | Run in a clean environment or container; CI |

## Testing

Covered in [05 Testing fundamentals](../modules/05-testing-fundamentals/), [21 Test strategy at scale](../modules/21-test-strategy-at-scale/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Self-confirming tests** | Expected values computed by calling the code under test | You supply oracles; mutation testing |
| **Happy-path-only tests** | No edge cases, errors, or boundaries | Equivalence classes and boundary analysis in the test plan |
| **Weak assertions** | `assert result is not None` | Review each assertion: what bug would make it fail? |
| **Tests modified to pass** | Expected values changed, tests skipped, or `try/except` added | Diff review of tests/; forbid test edits in the prompt |
| **Over-mocking** | Mocks the thing being tested | Use real dependencies (containers) for integration behavior |
| **Flaky tests** | `sleep`, real clocks, shared state, order dependence | Inject clocks; isolate state; run tests repeatedly and in random order |

## Data structures and algorithms

Covered in [06 Cost models & complexity](../modules/06-cost-models-and-complexity/), [07 Core data structures](../modules/07-core-data-structures/), [08 Algorithms in practice](../modules/08-algorithms-in-practice/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Accidental quadratic** | `if x in some_list` inside a loop; string concatenation in loops | Complexity review; benchmark at 10× and 100× input |
| **Wrong structure** | List where a set or dict belongs; full sort where a heap belongs | Ask "what operations dominate?" and match the structure |
| **Off-by-one** | Wrong loop bounds, slice ends, binary search midpoint | Boundary tests; loop invariants |
| **Incorrect complexity claims** | Comment says O(log n) for code that's O(n) | Measure growth; reason it through yourself |
| **Recursion depth** | Deep recursion that crashes on large input | Test with large and degenerate inputs |
| **Non-determinism from ordering** | Results depend on set or hash iteration order | Explicit tie-breakers; repeated runs |

## Computer systems and OS

Covered in [09 How computers execute programs](../modules/09-how-computers-execute-programs/), [10 Operating systems](../modules/10-operating-systems/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Floating-point money** | `price = 19.99` and sums that drift | Integer cents or decimal types; review all money handling |
| **Integer overflow** (in fixed-width languages and databases) | 32-bit IDs or counters that wrap | Check column and variable widths against growth estimates |
| **Resource leaks** | Files, sockets, or DB connections not closed on error paths | Context managers; tests that exhaust resources |
| **Text encoding bugs** | Assumes ASCII; mixes bytes and strings | Unicode test inputs; explicit encodings |
| **Permission mistakes** | World-writable files; running as root | Review file modes and container users |
| **Ignoring signals and shutdown** | No graceful shutdown; in-flight work lost on SIGTERM | Kill the process during tests |

## Concurrency

Covered in [11 Concurrency](../modules/11-concurrency/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Check-then-act race** | Read, decide, write without atomicity | Stress tests with many concurrent clients; DB constraints |
| **In-process locks in multi-process systems** | `threading.Lock` protecting data shared across workers or hosts | Ask "how many processes run this?"; use DB or distributed mechanisms |
| **Deadlock** | Locks acquired in inconsistent order | Consistent lock ordering; timeouts; stress tests |
| **Blocking in async code** | Synchronous I/O inside an `async` function stalls the event loop | Review async paths; measure latency under load |
| **Unsafe shared mutable state** | Global dicts or caches mutated by concurrent handlers | Identify all shared state in review |

## Networking, APIs, and the web

Covered in [12 Networking & the web](../modules/12-networking-and-the-web/), [16 API design & contracts](../modules/16-api-design-and-contracts/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Missing timeouts** | HTTP and DB clients wait forever by default | Review every remote call; inject latency |
| **Wrong status codes** | 200 with an error body; 500 for client errors | Contract tests; error format spec |
| **Non-idempotent retries** | Retried POSTs create duplicates | Idempotency keys; duplicate-request tests |
| **Breaking API changes** | Renamed or removed fields; changed semantics | Contract tests; versioning policy |
| **Unbounded responses** | No pagination; `SELECT *` returned whole | Limits; pagination tests with large data |
| **Binding to 0.0.0.0** | Dev servers reachable from the network | Review bind addresses and port mappings |

## Design and maintainability

Covered in [13 Code quality & modularity](../modules/13-code-quality-and-modularity/), [14 Object-oriented & functional design](../modules/14-object-oriented-and-functional-design/), [17 Code review](../modules/17-code-review/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Duplicate logic** | Two versions of the same rule that drift apart | Search for similar code; one source of truth |
| **Overengineering** | Abstract factories and plugin systems for one use case | Ask "what would the simplest version look like?" |
| **God objects and long functions** | One class or function does everything | Size and responsibility review |
| **Inheritance misuse** | Deep hierarchies; subclasses that break parent contracts | Prefer composition; check substitutability |
| **Inconsistency with codebase conventions** | New error-handling style, new library for an existing need | Conventions file; review against neighboring code |
| **Dead and placeholder code** | Unused functions; `TODO` stubs that look complete | Coverage reports; search for TODO and `pass` |

## Data and databases

Covered in [15 Data modeling & databases](../modules/15-data-modeling-and-databases/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **N+1 queries** | A query per item in a loop | Query logging; count queries per request |
| **Missing indexes** | Full table scans on common lookups | `EXPLAIN`; tests with realistic data sizes |
| **Missing constraints** | Invariants enforced only in application code | Unique, foreign key, and check constraints in the schema |
| **Wrong isolation assumptions** | Assumes transactions serialize everything | Know your DB's default isolation level; test anomalies |
| **Unsafe migrations** | Dropping columns the running code still uses; long table locks | Expand–contract migrations; review migration plans |
| **Test DB differs from prod DB** | SQLite in tests, PostgreSQL in production | Run tests against the real engine in a container |

## Security

Covered in [18 Security](../modules/18-security/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Injection** | SQL, shell, or template strings built from input | Parameterized queries; no string-built commands; security tests |
| **Missing authorization (IDOR)** | Resource fetched by ID without an owner check | Authorization matrix tests |
| **Weak crypto and auth** | MD5/SHA passwords; JWT `alg: none`; hard-coded keys | Review against known-good libraries and settings |
| **Secrets in code or logs** | API keys in source; tokens logged | Secret scanning in CI; log review |
| **Unsafe deserialization** | `pickle.load`, unsafe YAML on untrusted input | Forbid in conventions; review |
| **Prompt injection** | Untrusted text (documents, web pages, issues) steers an agent or LLM feature | Treat model input as untrusted; limit agent permissions; separate instructions from data |
| **Insecure defaults** | Debug mode, permissive CORS, verbose error pages | Production config review |

## Reliability, operations, and delivery

Covered in [19 Reliability & observability](../modules/19-reliability-and-observability/), [20 Delivery: CI/CD & deployment](../modules/20-delivery-ci-cd-and-deployment/), [22 Debugging & legacy code](../modules/22-debugging-and-legacy-code/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Retry storms** | Retries without backoff, jitter, or caps at every layer | Worst-case attempt count; failure injection |
| **Swallowed errors** | `except: pass`; errors logged and ignored | Review error paths; alert on error rates |
| **Useless logs** | Unstructured, no request ID, or logs everything | Logging conventions; trace one request end to end |
| **Lying health checks** | `/healthz` always returns 200 | Kill a dependency and watch health status |
| **Irreversible deployments** | No rollback path; schema change coupled to code change | Rollback rehearsal |
| **Debugging by guessing** | AI proposes fixes without reproducing the bug | Reproduce with a failing test first; bisect |
| **Confidently wrong root cause** | Plausible story that doesn't match the evidence | Require evidence from logs, traces, or experiments |

## System design and distributed systems

Covered in [23 System design fundamentals](../modules/23-system-design-fundamentals/), [24 Distributed systems patterns](../modules/24-distributed-systems-patterns/), [25 Design documents & estimation](../modules/25-design-documents-and-estimation/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **"Exactly-once" claims** | Assumes messages are delivered exactly once | Design for at-least-once; idempotent consumers; duplicate injection |
| **Cache inconsistency** | Stale data; wrong invalidation order; cached errors | Explicit consistency requirements; tests that update then read |
| **Ignoring partial failure** | Assumes all calls succeed or fail together | Failure-mode analysis per component |
| **Unbounded queues** | Overload hidden until memory runs out | Bounded queues; backpressure; queue-age alerts |
| **Buzzword architecture** | Microservices, Kafka, and Kubernetes for a small app | Requirements and estimates first; justify each component |
| **Estimates off by orders of magnitude** | Unit errors; per-second vs. per-day confusion | Redo the arithmetic yourself; sanity-check against known systems |

## AI components and professional practice

Covered in [26 AI components inside software](../modules/26-ai-components-inside-software/), [27 Professional practice](../modules/27-professional-practice/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **No evaluation** | An LLM feature judged by "looks good" on a few examples | Golden datasets; automated evals; regression tracking |
| **Unbounded LLM cost and latency** | No timeouts, caching, or rate limits on model calls | Budgets; timeouts; fallbacks |
| **Trusting model output** | LLM output passed straight into SQL, shell, or HTML | Validate and escape like any untrusted input |
| **License and provenance problems** | Verbatim copies of licensed code | License scanning; review large generated blocks |
| **Accountability gaps** | "The AI wrote it" | You own what you ship. Review accordingly |
