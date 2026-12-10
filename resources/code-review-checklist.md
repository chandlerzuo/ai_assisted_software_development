# Code Review Checklist

Use this for every diff. You won't need every item every time; skim the headings and go deep on the ones that apply. Modules add topic-specific checklists; this is the main list. See [Module 17](../modules/17-code-review/) for how to run a review.

## 0. Before reading the code

- [ ] I know **what this change is supposed to do**: the spec, ticket, or PR description. If I can't state it in one sentence, I ask before reviewing.
- [ ] The change is **small enough to review** (roughly under 400 changed lines). If not, I ask for it to be split.
- [ ] I have **run it**, or at least run the tests, myself. CI passing isn't the same as working.
- [ ] I've checked **what files changed**. Unexpected files (lockfiles, configs, unrelated modules, deleted tests) are a red flag.

## 1. Correctness

- [ ] Does the code do what the spec says, for **every** stated requirement, and not something adjacent?
- [ ] **Edge cases:** empty input, one element, maximum size, zero, negative numbers, duplicates, `None`/`null`, Unicode, very long strings.
- [ ] **Boundaries:** off-by-one in loops, slices, ranges, pagination, and time windows (`<` vs `<=`).
- [ ] **Error paths:** what happens when the file is missing, the network fails, or the input is malformed? Are errors handled, propagated, or swallowed?
- [ ] **State:** are mutable shared objects modified unexpectedly? Is there hidden global state? Are default arguments mutable?
- [ ] **Types and units:** money in integer cents, times in UTC, explicit units (ms vs. s, bytes vs. KB), and integer vs. float division.
- [ ] **Concurrency:** is any shared state accessed from multiple threads, processes, or requests? Is there a check-then-act sequence that needs a lock, transaction, or atomic operation? Is lock ordering consistent? ([Module 11](../modules/11-concurrency/))
- [ ] **Determinism:** does the output depend on iteration order of sets or dicts, on time, or on randomness without a seed?

## 2. Tests

- [ ] Are there tests for the **new behavior**, and do they fail without the change? (Revert the fix mentally or actually, and check whether a test goes red.)
- [ ] Do expected values come from an **independent oracle** (the spec, a hand calculation, a known-good reference), not from running the code under test?
- [ ] Are **edge cases and error paths** tested, not just the happy path?
- [ ] Are assertions **specific**? `assert result` and `assert len(x) > 0` rarely catch bugs.
- [ ] Is anything **mocked that shouldn't be**? Mocking the database in a test about database behavior proves nothing.
- [ ] Were any existing tests **deleted, skipped, or weakened**? This is a common AI "fix."
- [ ] Are tests **deterministic**: no `sleep`, real clock, network, or test-order dependence?

## 3. Security ([Module 18](../modules/18-security/))

- [ ] **Untrusted input** (request bodies, query params, headers, files, LLM output, document contents) is validated before use.
- [ ] **No injection:** SQL uses parameterized queries; no shell commands built from strings; no `eval`/`exec`; HTML output is escaped.
- [ ] **Authentication and authorization:** every endpoint checks *who* is calling and *whether they may access this specific resource* (no IDOR).
- [ ] **Secrets:** none in code, tests, logs, error messages, or commit history. Config comes from the environment.
- [ ] **Passwords** hashed with argon2id, bcrypt, or scrypt, never with plain SHA/MD5 or reversible encryption.
- [ ] **Deserialization:** no `pickle`, `yaml.load` without a safe loader, or similar on untrusted data.
- [ ] **Dependencies:** each new dependency exists, is spelled correctly (typosquatting), is maintained, is license-compatible, and is pinned.
- [ ] **Exposure:** servers bind to `127.0.0.1` unless exposure is intended; no debug mode in production config; CORS isn't `*` with credentials.
- [ ] **Logs** contain no passwords, tokens, or personal data.

## 4. Performance ([Modules 06](../modules/06-cost-models-and-complexity/), [07](../modules/07-core-data-structures/), [15](../modules/15-data-modeling-and-databases/))

- [ ] What is the **complexity** of the main operations as input grows? Any accidental O(n²), like a list lookup inside a loop?
- [ ] **Database:** any N+1 query patterns? Do queries use indexes? Unbounded `SELECT *` without `LIMIT`?
- [ ] **I/O:** repeated work in loops (opening files, network calls, recompiling regexes)? Large files read fully into memory when streaming would work?
- [ ] Are there performance claims in comments or the PR? Is there a **measurement** to back them?

## 5. Reliability ([Modules 19](../modules/19-reliability-and-observability/), [24](../modules/24-distributed-systems-patterns/))

- [ ] Every network or remote call has a **timeout**.
- [ ] **Retries** use backoff with jitter and a cap, and only for operations that are safe to retry (idempotent).
- [ ] Queues, buffers, caches, and in-memory collections are **bounded**.
- [ ] **Partial failure:** if step 2 of 3 fails, is the system left consistent? Is there a transaction or compensation?
- [ ] **Resources** (files, connections, locks) are released on every path, including exceptions (`with`, `finally`).
- [ ] **Observability:** can we tell from logs and metrics that this code is failing in production? Are errors logged with context?
- [ ] **Rollout:** can this change be rolled back safely? Are schema migrations backward compatible with the previous version of the code?

## 6. Maintainability ([Modules 13](../modules/13-code-quality-and-modularity/), [14](../modules/14-object-oriented-and-functional-design/))

- [ ] **Names** say what things are and do. A reader can follow the code without the PR description.
- [ ] Each function or class has **one job**; nothing is excessively long or deeply nested.
- [ ] **No duplication** of logic that must stay in sync (two tokenizers, two validation routines).
- [ ] **Abstractions earn their keep**: no speculative interfaces, factories, or layers for a single use.
- [ ] **Comments explain why**, not what. No stale or misleading comments.
- [ ] Consistent with the **existing code's conventions**: style, error handling, libraries, project structure.
- [ ] No **dead code**, commented-out blocks, debug prints, or leftover TODOs without a ticket.

## 7. AI-specific smells

These patterns show up far more often in AI-generated code. Each one is a cue to look harder.

- [ ] **Hallucinated APIs:** functions, parameters, flags, or packages that don't exist in the pinned version. Check the docs or run it.
- [ ] **Confident wrong comments:** a docstring says "thread-safe," "O(1)," or "handles all edge cases." Verify every claim.
- [ ] **Silent scope creep:** changes to files or behavior nobody asked for; "while I was here" refactors.
- [ ] **Tests bent to pass:** assertions loosened, expected values updated to match buggy output, tests marked `skip`, broad `try/except` added.
- [ ] **Swallowed exceptions:** `except Exception: pass`, or returning a default value that hides the failure.
- [ ] **Placeholder logic:** `# TODO: implement`, hard-coded return values, or stubs that look complete at a glance.
- [ ] **Inconsistent duplicates:** the same concept implemented twice in slightly different ways because the agent lost track of context.
- [ ] **Outdated idioms:** deprecated APIs or old library patterns from training data.
- [ ] **Overengineering:** layers, generics, or config systems far beyond what the task needs.
- [ ] **Plausible but unverified numbers:** constants, limits, or formulas that look reasonable but don't match the spec.
- [ ] **License and provenance:** large verbatim blocks that might be copied from licensed code.

## Writing the review

- Lead with the **most severe** issues. Mark each comment's severity: **blocking**, **should fix**, or **nit**.
- Make comments **actionable**: say what's wrong, why it matters, and what would fix it. "This SELECT then INSERT can double-book under concurrent requests; use a unique constraint or `SELECT … FOR UPDATE`" beats "concurrency issue?"
- Ask questions when unsure, and **approve only what you'd be willing to be paged for.**
