# Catalog of AI Failure Modes

A consolidated list of the ways AI coding systems commonly fail, organized by area, with links to the module that covers each in depth. Use it as a review aid and as a study guide for closed-AI assessments (exams where AI tools are not allowed). Terms you haven't met yet are taught in the module named for each section; the [glossary](glossary.md) has plain-language definitions.

Each entry: **what it looks like** → **how to catch it**.

## Process and interaction

Covered in [00 The AI-assisted engineer](../modules/00-the-ai-assisted-engineer/), [02 Specifications](../modules/02-specifications/), [03 How LLMs write code](../modules/03-how-llms-write-code/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Solving the wrong problem** | Implements a plausible reading of an ambiguous request | Spec with acceptance criteria; ask for a plan first |
| **Hallucinated APIs and packages** | Calls functions, command options (flags), or libraries (code written by others) that don't exist, or don't exist in your version | Run it; check the official docs; pin versions (fix exact version numbers); verify package names on the registry (the public catalog of packages) |
| **False claims of success** | "All tests pass" when they don't, or weren't run | Run the tests yourself; demand raw output |
| **Context loss** | Forgets earlier constraints in long sessions (the model can only keep so much text in view); reintroduces fixed bugs | Short sessions per task; conventions file (a text file of project rules the AI reads); re-state invariants (facts that must always hold) |
| **Nondeterminism** | The same prompt (the text you give the AI) gives different code each run | Treat every output as a new candidate to review; don't assume a past review still holds |
| **Sycophancy** (telling you what you want to hear) | Agrees with your wrong premise; "fixes" correct code because you said it was broken | Ask neutral questions; ask for evidence; use a fresh session as reviewer |
| **Scope creep** | Edits unrelated files; refactors (reorganizes code) without being asked | Review the file list in every diff (the set of changes); constrain allowed files |
| **Looping** | Repeats the same failing approach | Stop; reframe; add a failing test; fix by hand |

## Reading, tooling, and environment

Covered in [01 Reading programs](../modules/01-reading-programs/), [04 Tools of the trade](../modules/04-tools-of-the-trade/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Wrong explanation of code** | Confident, fluent, and inaccurate description of what code does | Predict-then-run: trace it yourself, then execute |
| **Unpinned or bloated dependencies** | Adds packages (bundles of other people's code) for trivial tasks; no version pins | Review dependency changes (outside code your project relies on); justify each new package |
| **Typosquatted or invented packages** | `pip install` (the command that downloads a Python package) of a name that's close to a real one, or doesn't exist (and could be registered by an attacker) | Verify names on PyPI/npm (the public package catalogs for Python and JavaScript); check download history and maintainers |
| **Destructive commands** | `rm -rf` (deletes files without recovery), `git reset --hard` (throws away uncommitted work), `git push --force` (overwrites shared history), `chmod -R 777` (lets everyone modify everything) | Approval mode (the AI asks before acting); branches (separate lines of work); sandbox (an isolated place where mistakes can't escape) |
| **Environment assumptions** | Hard-coded paths, OS-specific separators (`/` vs. `\`), assumes tools are installed | Run in a clean environment or container (a packaged, isolated program); CI (automatic builds and tests on every change) |

## Testing

Covered in [05 Testing fundamentals](../modules/05-testing-fundamentals/), [21 Test strategy at scale](../modules/21-test-strategy-at-scale/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Self-confirming tests** | Expected values computed by calling the code under test | You supply oracles (independent sources of the correct answer); mutation testing (planting small bugs to see whether tests notice) |
| **Happy-path-only tests** | Only the normal, expected input is tested; no edge cases, errors, or boundaries | Equivalence classes (groups of inputs that behave alike) and boundary analysis (testing the edges) in the test plan |
| **Weak assertions** | `assert result is not None` | Review each assertion: what bug would make it fail? |
| **Tests modified to pass** | Expected values changed, tests skipped, or `try/except` (code that hides errors) added | Diff review of tests/; forbid test edits in the prompt |
| **Over-mocking** | Replaces the thing being tested with a fake (a mock) | Use real dependencies (containers) for integration behavior (how parts work together) |
| **Flaky tests** (sometimes pass, sometimes fail) | `sleep` (pausing the program), real clocks, shared state, order dependence | Inject clocks (pass in a fake you control); isolate state; run tests repeatedly and in random order |

## Data structures and algorithms

Covered in [06 Cost models & complexity](../modules/06-cost-models-and-complexity/), [07 Core data structures](../modules/07-core-data-structures/), [08 Algorithms in practice](../modules/08-algorithms-in-practice/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Accidental quadratic** (running time grows with the square of the input) | `if x in some_list` inside a loop; string concatenation in loops | Complexity review; benchmark (measure) at 10× and 100× input |
| **Wrong structure** | List where a set (no duplicates, fast membership check) or dict (key-value table) belongs; full sort where a heap (structure that keeps the best item handy) belongs | Ask "what operations dominate?" and match the structure |
| **Off-by-one** | A loop or range runs one step too many or too few: wrong loop bounds, slice ends, binary search midpoint | Boundary tests; loop invariants (facts true on every pass of a loop) |
| **Incorrect complexity claims** | Comment says O(log n) (cost grows very slowly with input) for code that's O(n) (cost grows in step with input) | Measure growth; reason it through yourself |
| **Recursion depth** | A function calling itself too many levels deep, which crashes on large input | Test with large and degenerate inputs |
| **Non-determinism from ordering** | Results depend on the order a set or hash map happens to list items | Explicit tie-breakers; repeated runs |

## Computer systems and OS

Covered in [09 How computers execute programs](../modules/09-how-computers-execute-programs/), [10 Operating systems](../modules/10-operating-systems/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Floating-point money** | `price = 19.99` stored as an approximate decimal (floating point), so sums drift | Integer cents or decimal types; review all money handling |
| **Integer overflow** (a number too big for the space reserved for it) | 32-bit IDs or counters that wrap around to negative or zero | Check column and variable widths against growth estimates |
| **Resource leaks** | Files, sockets (network connections), or database connections not closed on error paths | Context managers (a Python construct that guarantees cleanup); tests that exhaust resources |
| **Text encoding bugs** | Assumes only basic English characters (ASCII); mixes raw bytes and text | Unicode (all-language character set) test inputs; explicit encodings (the rule mapping characters to bytes) |
| **Permission mistakes** | Files anyone can modify; running as root (the all-powerful administrator account) | Review file modes (permission settings) and container users |
| **Ignoring signals and shutdown** | No graceful shutdown (finishing current work before exiting); in-flight work lost on SIGTERM (the operating system's "please stop" message) | Kill the process during tests |

## Concurrency

Covered in [11 Concurrency](../modules/11-concurrency/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Check-then-act race** | Read, decide, write without atomicity (as one indivisible step), so another request can slip in between | Stress tests with many concurrent clients; DB (database) constraints |
| **In-process locks in multi-process systems** | `threading.Lock` (a lock that works inside one running program) protecting data shared across workers or hosts | Ask "how many processes (running copies) run this?"; use DB or distributed mechanisms |
| **Deadlock** | Locks acquired in inconsistent order | Consistent lock ordering; timeouts; stress tests |
| **Blocking in async code** | Waiting on a slow operation (file or network) inside an `async` function stalls the event loop (the single scheduler that runs all async tasks) | Review async paths; measure latency (response time) under load |
| **Unsafe shared mutable state** | Global dicts (key-value tables) or caches (stored copies of data) changed by several handlers at once | Identify all shared state in review |

## Networking, APIs, and the web

Covered in [12 Networking & the web](../modules/12-networking-and-the-web/), [16 API design & contracts](../modules/16-api-design-and-contracts/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Missing timeouts** | HTTP and DB clients wait forever by default for a reply | Review every remote call; inject latency (add artificial delay) |
| **Wrong status codes** (the three-digit result number in an HTTP response) | 200 (success) with an error body; 500 (server failure) for client errors | Contract tests; error format spec |
| **Non-idempotent retries** | Retried POSTs (HTTP requests that create things) create duplicates | Idempotency keys (unique labels that let a server recognize a repeat); duplicate-request tests |
| **Breaking API changes** | Renamed or removed fields; changed meaning | Contract tests (checks that the interface is kept); versioning policy |
| **Unbounded responses** | No pagination (returning results in pages); `SELECT *` (a SQL command that reads every column of every row) returned whole | Limits; pagination tests with large data |
| **Binding to 0.0.0.0** | Dev servers listening on every network interface, so other machines can reach them | Review bind addresses and port mappings (which doors are open to the network) |

## Design and maintainability

Covered in [13 Code quality & modularity](../modules/13-code-quality-and-modularity/), [14 Object-oriented & functional design](../modules/14-object-oriented-and-functional-design/), [17 Code review](../modules/17-code-review/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Duplicate logic** | Two versions of the same rule that drift apart | Search for similar code; one source of truth |
| **Overengineering** | Elaborate design machinery (abstract factories, plugin systems) for one use case | Ask "what would the simplest version look like?" |
| **God objects and long functions** | One class (a blueprint for objects) or function does everything | Size and responsibility review |
| **Inheritance misuse** | Deep hierarchies of classes built on one another; subclasses that break the parent's promises | Prefer composition (building from parts); check substitutability (a subclass works wherever its parent does) |
| **Inconsistency with codebase conventions** | New error-handling style, new library for an existing need | Conventions file; review against neighboring code |
| **Dead and placeholder code** | Unused functions; `TODO` stubs (unfinished placeholders) that look complete | Coverage reports (which lines tests ran); search for TODO and `pass` (Python's "do nothing") |

## Data and databases

Covered in [15 Data modeling & databases](../modules/15-data-modeling-and-databases/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **N+1 queries** | One database query to get a list, then one more query per item | Query logging; count queries per request |
| **Missing indexes** | Full table scans (reading every row) on common lookups because no index (a lookup shortcut) exists | `EXPLAIN` (a command showing how the database runs a query); tests with realistic data sizes |
| **Missing constraints** | Rules that must always hold enforced only in application code | Unique, foreign key (links between tables), and check constraints in the schema (the database's structure) |
| **Wrong isolation assumptions** | Assumes transactions (groups of changes that succeed or fail together) run one at a time | Know your DB's default isolation level (how much simultaneous transactions see of each other); test anomalies (surprising results) |
| **Unsafe migrations** (scripted changes to a database's structure) | Dropping columns the running code still uses; long table locks | Expand–contract migrations (add new, move over, remove old); review migration plans |
| **Test DB differs from prod DB** (production, the live system) | SQLite (a small file-based database) in tests, PostgreSQL (a larger database program) in production | Run tests against the real engine in a container |

## Security

Covered in [18 Security](../modules/18-security/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Injection** | SQL, shell, or template strings built from user input, letting an attacker slip in commands | Parameterized queries (input passed separately from the command); no string-built commands; security tests |
| **Missing authorization (IDOR: Insecure Direct Object Reference)** | Resource fetched by ID without checking that the caller owns it | Authorization matrix tests (a table of who may do what, each cell tested) |
| **Weak crypto and auth** | Passwords scrambled with fast methods (MD5/SHA); JWT (a signed login token) with `alg: none` (no signature); hard-coded keys | Review against known-good libraries and settings |
| **Secrets in code or logs** | API keys (passwords for programs) in source; tokens logged | Secret scanning in CI; log review (logs: a program's record of what it did) |
| **Unsafe deserialization** (rebuilding objects from stored data) | `pickle.load`, unsafe YAML (a text data format) on untrusted input, which can run attacker code | Forbid in conventions; review |
| **Prompt injection** | Untrusted text (documents, web pages, issues) steers an agent or LLM feature | Treat model input as untrusted; limit agent permissions; separate instructions from data |
| **Insecure defaults** | Debug mode, permissive CORS (a browser rule about which websites may call yours), verbose error pages | Production config review |

## Reliability, operations, and delivery

Covered in [19 Reliability & observability](../modules/19-reliability-and-observability/), [20 Delivery: CI/CD & deployment](../modules/20-delivery-ci-cd-and-deployment/), [22 Debugging & legacy code](../modules/22-debugging-and-legacy-code/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Retry storms** | Retries without backoff (growing waits), jitter (random variation), or caps at every layer | Worst-case attempt count; failure injection (deliberately breaking things) |
| **Swallowed errors** | `except: pass` (catch any error and do nothing); errors logged and ignored | Review error paths; alert on error rates |
| **Useless logs** | Unstructured, no request ID (a unique label per request), or logs everything | Logging conventions; trace one request end to end |
| **Lying health checks** | The `/healthz` status page always returns 200 (OK) even when broken | Kill a dependency and watch health status |
| **Irreversible deployments** | No rollback path (way to return to the previous version); database change tied to code change | Rollback rehearsal |
| **Debugging by guessing** | AI proposes fixes without reproducing the bug | Reproduce with a failing test first; bisect (halve the range of changes until the culprit is found) |
| **Confidently wrong root cause** | Plausible story that doesn't match the evidence | Require evidence from logs, traces, or experiments |

## System design and distributed systems

Covered in [23 System design fundamentals](../modules/23-system-design-fundamentals/), [24 Distributed systems patterns](../modules/24-distributed-systems-patterns/), [25 Design documents & estimation](../modules/25-design-documents-and-estimation/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **"Exactly-once" claims** | Assumes messages are delivered exactly once | Design for at-least-once (a message may repeat); idempotent consumers (safe to run twice); duplicate injection (test with deliberate repeats) |
| **Cache inconsistency** | Stale (out-of-date) data; wrong invalidation order (invalidation: removing outdated cached copies); cached errors | Explicit consistency requirements; tests that update then read |
| **Ignoring partial failure** | Assumes all calls succeed or fail together | Failure-mode analysis per component |
| **Unbounded queues** | Overload hidden until memory runs out | Bounded queues; backpressure (slowing senders down); queue-age alerts |
| **Buzzword architecture** | Microservices (many small cooperating services), Kafka (a message system), and Kubernetes (a system for running many containers) for a small app | Requirements and estimates first; justify each component |
| **Estimates off by orders of magnitude** | Unit errors; per-second vs. per-day confusion | Redo the arithmetic yourself; sanity-check against known systems |

## AI components and professional practice

Covered in [26 AI components inside software](../modules/26-ai-components-inside-software/), [27 Professional practice](../modules/27-professional-practice/).

| Failure | What it looks like | How to catch it |
|---|---|---|
| **No evaluation** | An LLM (large language model) feature judged by "looks good" on a few examples | Golden datasets (hand-checked reference examples); automated evals (repeatable quality tests); regression tracking (spotting things that got worse) |
| **Unbounded LLM cost and latency** | No timeouts, caching (reusing earlier answers), or rate limits (caps on call frequency) on model calls | Budgets; timeouts; fallbacks |
| **Trusting model output** | LLM output passed straight into SQL, shell, or HTML | Validate and escape (make harmless) like any untrusted input |
| **License and provenance problems** | Verbatim copies of code whose license forbids that use, or whose origin is unknown | License scanning; review large generated blocks |
| **Accountability gaps** | "The AI wrote it" | You own what you ship. Review accordingly |
