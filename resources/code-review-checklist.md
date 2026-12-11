# Code Review Checklist

Use this for every diff (the list of lines a change adds and removes). A code review is a careful reading of someone else's change before it joins the main project. You won't need every item every time; skim the headings and go deep on the ones that apply. Modules add topic-specific checklists; this is the main list. See [Module 17](../modules/17-code-review/) for how to run a review. Unfamiliar terms are defined in the [glossary](glossary.md).

## 0. Before reading the code

- [ ] I know **what this change is supposed to do**: the spec (the precise description of required behavior), ticket (a tracked task), or PR (pull request, a proposed change) description. If I can't state it in one sentence, I ask before reviewing.
- [ ] The change is **small enough to review** (roughly under 400 changed lines). If not, I ask for it to be split.
- [ ] I have **run it**, or at least run the tests, myself. CI (the automatic build-and-test system) passing isn't the same as working.
- [ ] I've checked **what files changed**. Unexpected files (lockfiles, which record exact dependency versions; configs, meaning settings files; unrelated modules; deleted tests) are a red flag.

## 1. Correctness

- [ ] Does the code do what the spec says, for **every** stated requirement, and not something adjacent?
- [ ] **Edge cases** (unusual but valid inputs): empty input, one element, maximum size, zero, negative numbers, duplicates, `None`/`null` ("no value"), Unicode (non-English characters), very long strings.
- [ ] **Boundaries:** off-by-one (one step too many or too few) in loops, slices (sub-ranges of a list), ranges, pagination (results in pages), and time windows (`<` vs `<=`).
- [ ] **Error paths:** what happens when the file is missing, the network fails, or the input is malformed? Are errors handled, passed up to the caller, or silently swallowed?
- [ ] **State:** are mutable shared objects modified unexpectedly? Is there hidden global state (values any code can change)? Are default arguments mutable (changeable, and so shared between calls)?
- [ ] **Types and units:** money in integer cents, times in UTC (the world time standard), explicit units (ms vs. s, bytes vs. KB), and integer vs. float (decimal) division.
- [ ] **Concurrency:** is any shared state accessed from multiple threads, processes, or requests? Is there a check-then-act sequence (look, then change) that needs a lock (one-at-a-time access), transaction (changes that succeed or fail together), or atomic operation (one indivisible step)? Is lock ordering consistent? ([Module 11](../modules/11-concurrency/))
- [ ] **Determinism** (same input, same output): does the output depend on the order a set or dict happens to list its items, on time, or on randomness without a seed (a starting value that makes randomness repeatable)?

## 2. Tests

- [ ] Are there tests for the **new behavior**, and do they fail without the change? (Undo the fix, in your head or for real, and check whether a test fails.)
- [ ] Do expected values come from an **independent oracle** (a source of correct answers: the spec, a hand calculation, a known-good reference), not from running the code under test?
- [ ] Are **edge cases and error paths** tested, not just the happy path (the normal, error-free case)?
- [ ] Are assertions **specific**? `assert result` and `assert len(x) > 0` rarely catch bugs.
- [ ] Is anything **mocked that shouldn't be**? (A mock is a fake stand-in for a real component.) Mocking the database in a test about database behavior proves nothing.
- [ ] Were any existing tests **deleted, skipped, or weakened**? This is a common AI "fix."
- [ ] Are tests **deterministic**: no `sleep` (pausing for a fixed time), real clock, network, or test-order dependence?

## 3. Security ([Module 18](../modules/18-security/))

- [ ] **Untrusted input** (request bodies, query params, headers, which are the parts of a web request; files; LLM output; document contents) is validated (checked for being well-formed and allowed) before use.
- [ ] **No injection** (attacker input being run as commands): SQL uses parameterized queries (input passed separately from the command); no shell commands built from strings; no `eval`/`exec` (functions that run text as code); HTML output is escaped (special characters made harmless).
- [ ] **Authentication and authorization:** every endpoint checks *who* is calling and *whether they may access this specific resource* (no IDOR: reading someone else's data by changing an ID).
- [ ] **Secrets** (passwords, keys, tokens): none in code, tests, logs, error messages, or commit history (the saved record of changes). Configuration comes from the environment (settings supplied from outside the code).
- [ ] **Passwords** hashed (scrambled one-way) with argon2id, bcrypt, or scrypt (deliberately slow methods), never with plain SHA/MD5 or reversible encryption.
- [ ] **Deserialization:** no `pickle` (a Python format that can run code when loaded), `yaml.load` without a safe loader, or similar on untrusted data. (Deserialization means rebuilding objects from stored data.)
- [ ] **Dependencies:** each new dependency exists, is spelled correctly (typosquatting), is maintained, is license-compatible (its license allows your use), and is pinned (locked to an exact version).
- [ ] **Exposure:** servers bind to `127.0.0.1` (listen only for connections from this computer) unless exposure is intended; no debug mode in production config (the live system's settings); CORS (the browser rule on which websites may call yours) isn't `*` (everyone) with credentials.
- [ ] **Logs** contain no passwords, tokens, or personal data.

## 4. Performance ([Modules 06](../modules/06-cost-models-and-complexity/), [07](../modules/07-core-data-structures/), [15](../modules/15-data-modeling-and-databases/))

- [ ] What is the **complexity** (how cost grows as input grows) of the main operations? Any accidental O(n²) (cost grows with the square of the input), like a list lookup inside a loop?
- [ ] **Database:** any N+1 query patterns (one query for a list, then one more per item)? Do queries use indexes (lookup shortcuts)? Unbounded `SELECT *` (read every column of every row) without `LIMIT` (a cap on rows returned)?
- [ ] **I/O:** repeated work in loops (opening files, network calls, recompiling regexes)? Large files read fully into memory when streaming (processing piece by piece) would work?
- [ ] Are there performance claims in comments or the PR? Is there a **measurement** to back them?

## 5. Reliability ([Modules 19](../modules/19-reliability-and-observability/), [24](../modules/24-distributed-systems-patterns/))

- [ ] Every network or remote call has a **timeout** (a maximum wait before giving up).
- [ ] **Retries** use backoff (growing waits) with jitter (random variation) and a cap, and only for operations that are safe to retry (idempotent: doing it twice has the same effect as once).
- [ ] Queues (lines of waiting work), buffers (temporary holding areas), caches (stored copies of data), and in-memory collections are **bounded** (have a size limit).
- [ ] **Partial failure:** if step 2 of 3 fails, is the system left consistent? Is there a transaction or compensation?
- [ ] **Resources** (files, connections, locks) are released on every path, including when an error (exception) occurs (`with` and `finally` are Python constructs that guarantee cleanup).
- [ ] **Observability:** can we tell from logs (records of events) and metrics (measurements over time) that this code is failing in production? Are errors logged with context?
- [ ] **Rollout:** can this change be rolled back (undone by going back to the previous version) safely? Are schema migrations (changes to a database's structure) backward compatible with the previous version of the code?

## 6. Maintainability ([Modules 13](../modules/13-code-quality-and-modularity/), [14](../modules/14-object-oriented-and-functional-design/))

- [ ] **Names** say what things are and do. A reader can follow the code without the PR description.
- [ ] Each function or class has **one job**; nothing is excessively long or deeply nested.
- [ ] **No duplication** of logic that must stay in sync (two tokenizers, two validation routines).
- [ ] **Abstractions earn their keep**: no speculative interfaces (declared operations of a component), factories (code that creates objects), or layers for a single use.
- [ ] **Comments explain why**, not what. No stale or misleading comments.
- [ ] Consistent with the **existing code's conventions**: style, error handling, libraries, project structure.
- [ ] No **dead code**, commented-out blocks, debug prints, or leftover TODOs without a ticket.

## 7. AI-specific smells

These patterns show up far more often in AI-generated code. Each one is a cue to look harder.

- [ ] **Hallucinated APIs** (invented functions): functions, parameters, command options, or packages that don't exist in the pinned version. Check the docs or run it.
- [ ] **Confident wrong comments:** a docstring says "thread-safe," "O(1)," or "handles all edge cases." Verify every claim.
- [ ] **Silent scope creep:** changes to files or behavior nobody asked for; "while I was here" refactors.
- [ ] **Tests bent to pass:** assertions (the checks inside tests) loosened, expected values updated to match buggy output, tests marked `skip`, broad `try/except` (catch-all error handling) added.
- [ ] **Swallowed exceptions:** `except Exception: pass`, or returning a default value that hides the failure.
- [ ] **Placeholder logic:** `# TODO: implement`, hard-coded return values, or stubs that look complete at a glance.
- [ ] **Inconsistent duplicates:** the same concept implemented twice in slightly different ways because the agent lost track of context.
- [ ] **Outdated idioms:** deprecated APIs or old library patterns from training data.
- [ ] **Overengineering:** layers, generics (code written to work with many types), or config systems far beyond what the task needs.
- [ ] **Plausible but unverified numbers:** constants, limits, or formulas that look reasonable but don't match the spec.
- [ ] **License and provenance:** large verbatim blocks that might be copied from licensed code.

## Writing the review

- Lead with the **most severe** issues. Mark each comment's severity (how serious it is): **blocking**, **should fix**, or **nit**.
- Make comments **actionable**: say what's wrong, why it matters, and what would fix it. "This SELECT then INSERT can double-book under concurrent requests; use a unique constraint or `SELECT … FOR UPDATE`" beats "concurrency issue?"
- Ask questions when unsure, and **approve only what you'd be willing to be paged for** (woken up about if it breaks in production).
