# Module 21: Test Strategy at Scale

> **Slides:** [lecture deck](../../slides/21-test-strategy-at-scale/index.html), with animated visualizations and demos
> **Replaces / compresses:** The testing and quality-assurance parts of Software Engineering courses, and material on integration, performance, and contract testing that usually isn't taught in school.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 05 Testing fundamentals, 11 Concurrency, 15 Data modeling & databases, 16 API design & contracts, 19 Reliability & observability, 20 Delivery. P3 starts this week.

## Why this matters

In Module 05 you learned to design unit tests: equivalence classes, boundaries, property-based tests, and mutation testing to check that tests actually catch bugs. That's the foundation. But a real system has a database, a payment provider, a message queue (a holding line for work to be processed later), other teams' services, and thousands of users at once. Most of the bugs that reach production live in the *seams*: a query that works on SQLite but not Postgres (two different database programs), a field another team renamed, a race (a bug where the result depends on which of two simultaneous steps finishes first) that appears only under load (heavy traffic), a timeout that fires only when the database is busy.

A **test strategy** decides which kinds of tests to write, how many, where they run, and what each is responsible for catching. Get it wrong and you end up with one of two failures. Either you have thousands of fast unit tests that all pass while the system is broken, or a slow, flaky (sometimes passing, sometimes failing for no real reason) end-to-end suite that nobody trusts and everybody reruns until it's green.

AI makes this more important. Agents generate tests quickly, and generated tests are often *shallow*: they mock everything, check only that a function was called, or simply re-state the implementation. A big AI-written suite can show 95% coverage (the share of code lines that ran during tests) while verifying very little. As the person directing the work, you decide what should be tested at which level, and you judge whether the suite deserves trust. That judgment is one of the most valuable skills in AI-assisted development, because the tests are what let you accept AI code without reading every line with equal care.

## Learning objectives

After this module, students can:

- **Design** a test strategy for a multi-component service, assigning responsibilities to unit, integration, contract, end-to-end, and performance tests. (A *unit* test checks one small piece in isolation; *integration* tests check pieces working together; *contract* tests check that two services agree on their message format; *end-to-end* tests drive the whole system as a user would. Each is defined in §2 to §7.)
- **Explain** the test pyramid and its alternatives, and **justify** a distribution for a given system.
- **Choose** between real dependencies, fakes, and mocks, and **recognize** over-mocking.
- **Write specifications** for integration tests using real dependencies in containers, and for consumer-driven contract tests.
- **Plan and interpret** load tests (tests that simulate many users): workload models, open vs. closed load, latency percentiles, and finding the saturation point (where the system can't keep up).
- **Diagnose and manage** flaky tests.
- **Evaluate** an AI-generated test suite's real strength using mutation testing, coverage, and review.

## Core concepts

### 1. What tests are for

Tests serve three purposes:

1. **Catch regressions:** detect when a change breaks something that used to work (such a breakage is called a *regression*).
2. **Specify behavior:** a good test is executable documentation of what the code must do.
3. **Enable change:** with a trusted suite, you (or an agent) can refactor (restructure code without changing what it does) confidently. A *suite* is a collection of tests run together.

Every test has costs: time to write, time to run, time to maintain, and the cost of false alarms. A test strategy maximizes the bugs caught per unit of cost and, just as important, the *confidence* the suite provides.

Two qualities determine a test's value:

- **Fidelity** (faithfulness): how closely the test environment matches production. Higher fidelity catches more real bugs.
- **Speed and determinism:** how quickly and reliably it gives an answer. A deterministic test gives the same result every time for the same code. A fast, deterministic test gives feedback within seconds and is trusted when it fails.

These trade off. The strategy question is where to sit on that trade-off for each kind of risk.

### 2. The test pyramid (and its critics)

```
           /\
          /E2E\         few: slow, broad, high fidelity, more flaky
         /------\
        /  Integ  \     some: real DB/queue in containers, one service
       /------------\
      /     Unit      \  many: fast, isolated, precise failure location
     /------------------\
```

The **pyramid** (Mike Cohn; *E2E* means end-to-end) says: many unit tests, fewer integration tests, very few end-to-end tests. The reasoning is that lower levels are faster, more deterministic, and point to the exact cause of a failure.

Critics point out that for many modern services, most logic is "glue" between a framework (a library that provides a program's overall structure), a database, and other services. Unit-testing glue with mocks verifies little. The **testing trophy** (Kent C. Dodds) and similar models put the bulk of effort into **integration tests** that exercise one service with its real dependencies.

The useful lesson isn't a specific shape. It's this: **test each risk at the lowest level that can actually catch it.**

| Risk | Lowest level that catches it |
|---|---|
| Price calculation is wrong for group discounts | Unit test (pure function: output depends only on its inputs) |
| SQL query wrong; missing index (a lookup structure that speeds queries); constraint (a rule the database enforces) not enforced | Integration test against real Postgres |
| Two concurrent bookings get the same seat | Integration test with concurrent requests against a real DB |
| Our client sends a field (a named piece of data) the payment API (the interface another program uses to talk to it) doesn't accept | Contract test |
| Login → browse → book → pay flow broken after a deploy | End-to-end smoke test (a quick check that the basics work) |
| p99 latency (99% of requests are faster than this) exceeds SLO (service level objective, a promised target) at 500 requests/s | Load test |
| Service stays up when payment provider is slow | Failure-injection test (deliberately cause the failure and observe) |

### 3. Test doubles: real, fake, stub, mock

When the code under test calls a dependency (something it relies on, such as a database or another service), you can use a *test double*, a stand-in for it:

| Double | What it is | Example |
|---|---|---|
| **Real** | The actual dependency, often in a container (a packaged, isolated way to run a program; Module 20) | Postgres via Testcontainers (a library that starts containers for tests) or Docker Compose |
| **Fake** | A working, simplified implementation | An in-memory repository; a local fake payment server |
| **Stub** | Returns canned (pre-set) answers | `get_rate()` always returns 1.25 |
| **Mock** | Records calls so the test can assert on them | Assert `send_email` was called once with this address |

Rules of thumb:

- **Prefer real or fake for things you own and can run locally** (databases, caches, queues). Containers make this cheap. Mocking the database means you test your assumptions about SQL, not SQL.
- **Use fakes or stubs at the edges you don't control** (third-party APIs), and back them with contract tests so the fake stays truthful.
- **Use mocks sparingly** and mostly for verifying *outbound effects* ("an email is sent"). Asserting on internal call sequences couples tests to implementation, so they break on harmless refactors and pass on real bugs.
- **Don't mock what you don't own** at the level of its internal API (e.g., mocking specific `boto3` call chains; `boto3` is the Python library for AWS cloud services). Wrap it in your own small interface and fake that.

This is the most common weakness in AI-generated tests:

```python
# AI-generated "test" that verifies almost nothing
# (mocker.Mock() makes a fake object that accepts any call and records it;
#  return_value sets its answer; assert_called_once_with checks how it was called)
def test_book_seat(mocker):
    repo = mocker.Mock()
    repo.reserve.return_value = True
    service = BookingService(repo)
    assert service.book(user_id=1, seat_id=5) is True
    repo.reserve.assert_called_once_with(1, 5)
```

This test passes whether or not double-booking is prevented, whether or not the transaction is correct, and whether or not the SQL is valid. It mainly checks that the code calls the method it calls.

### 4. Integration tests

An integration test runs one service, or one component, with its real infrastructure dependencies.

- Start dependencies in containers (Testcontainers libraries, or Docker Compose in CI).
- **Isolate test data:** each test creates the data it needs and doesn't rely on order. Common techniques: wrap each test in a transaction (a group of database changes that succeed or fail as one) that's rolled back (undone); use unique IDs per test; reset the schema per test run.
- Run **real migrations** (the scripts that change the database's structure), so tests catch migration bugs too.
- Test the things only a real dependency can show: constraints, transactions and isolation levels (rules for how simultaneous transactions see each other's changes), query behavior, serialization (converting data to a storable or sendable form), timeouts.
- Concurrency tests belong here. For P2, fire 50 simultaneous requests for the same seat and assert (check, failing the test if untrue) that exactly one succeeds.

### 5. Contract tests

When service A (the **consumer**) calls service B (the **provider**), both sides need to agree on the request and response format (which fields, and which types). End-to-end tests can check this, but they're slow and need both services deployed together.

**Consumer-driven contract testing** (e.g., Pact) splits the check in two:

1. The consumer's tests record the interactions they depend on ("when I `POST /payments` with these fields, I expect a 201 with `payment_id` and `status`"; POST is an HTTP request that sends data, and 201 is the status code meaning "created"). This record is the **contract**.
2. The provider's CI replays each contract against the real provider and fails if it would break any consumer.

A lighter-weight alternative is **schema-based contracts**: publish an OpenAPI (or protobuf/JSON Schema) spec (a machine-readable description of an API's requests and responses), validate the provider's responses against it in its tests, and validate the consumer's fakes against it in the consumer's tests. Either way, you catch "we renamed a field" in CI rather than in production. This connects directly to Module 16's rules for backward-compatible API evolution.

### 6. End-to-end tests

End-to-end (E2E) tests drive the whole system as a user would: through the UI (using a browser-automation tool such as Playwright) or the public API.

- Keep them **few** and focused on **critical user journeys**: sign up, book, pay, cancel.
- Make them **resilient**: wait for conditions rather than sleeping fixed times; use stable selectors (reliable ways to locate a button or field on a page); create independent test data.
- Use them as **post-deploy smoke tests** (quick checks run right after a release) in staging (a rehearsal copy of production) and production canaries (a canary sends a small share of real traffic to a new version first; Module 20). That's where their high fidelity is worth the cost.

### 7. Performance and load testing

Functional tests ask "is the answer right?" Performance tests ask "is it fast enough, at the load we expect, and what happens beyond that?"

| Type | Question |
|---|---|
| **Load test** | At expected peak load, do we meet our latency (response time) and error SLOs? |
| **Stress test** | Where's the breaking point, and how does the system fail beyond it (gracefully or catastrophically)? |
| **Soak test** | Does anything degrade over hours (memory leaks, where a program keeps memory it no longer needs; growing queues; filling disks)? |
| **Spike test** | What happens when load jumps 10× in seconds (the concert on-sale)? |

Doing it well:

- **Model the workload realistically.** What mix of endpoints? (Browsing is much more common than booking.) What data distribution? (Everyone wants the same front-row seats, which creates *hot spots*, a few items receiving most of the traffic.) Cached or uncached?
- **Open vs. closed load models.** A *closed* model has N virtual users (simulated clients) that each wait for a response before sending the next request, so when the system slows down, the load drops too. That hides problems. Real internet traffic is closer to an *open* model: requests arrive at a rate regardless of how fast you respond. Use a constant-arrival-rate executor (available in load-testing tools like k6 and Locust) for realistic results. Ignoring this mistake, known as **coordinated omission**, makes latency look much better than it is.
- **Measure percentiles** (p50 is the median, so half of requests are faster; p95 and p99 mark the slowest 5% and 1%) and error rates, not averages, and compare them to your SLOs (Module 19).
- **Find the knee.** Increase load in steps. Throughput (requests handled per second) rises with load until a resource saturates (is fully used); past that point, latency shoots up while throughput flattens or falls. Queueing theory explains why: as utilization ρ (the fraction of time the server is busy; 0.9 means 90%) approaches 1, waiting time grows roughly like ρ/(1 − ρ). At 50% utilization that factor is 1; at 90% it's 9; at 99% it's 99.
- **Use a production-like environment**, and never load-test systems you don't own or haven't been authorized to test. Third-party APIs should be faked during load tests.
- **Watch resources while testing** (CPU, memory, DB connections, queue depth) using the USE method from Module 19 (check the Utilization, Saturation, and Errors of each resource) to find *which* resource saturates.

### 8. Flaky tests

A **flaky** test sometimes passes and sometimes fails on the same code. Flakiness is corrosive: once people learn that red builds are "probably flaky," they rerun or ignore failures, and real bugs slip through.

Common causes:

| Cause | Example | Fix |
|---|---|---|
| Timing assumptions | `sleep(1)` (pause one second) then assert the job finished | Wait for a condition with a timeout; use fake clocks (a controllable stand-in for the system time) |
| Order dependence | Test B relies on data created by test A | Each test sets up its own data; run in random order (`pytest-randomly`, a plugin for `pytest`, the Python test runner) |
| Shared state | Global variables, shared DB rows, fixed ports | Isolate; use unique IDs; let the OS choose a free port (a numbered network endpoint) |
| Concurrency | Real race conditions in the code (sometimes the test is right!) | Investigate; this may be a real bug |
| Time and dates | Fails near midnight, on Feb 29, or in another time zone | Inject a clock (pass the time in rather than reading it inside the code); use UTC (the universal time standard, with no time zones or daylight saving) |
| Randomness | Unseeded random data (a seed is the starting value that makes "random" numbers repeatable) | Seed it and log the seed; property tests print a reproducible example |
| External services | Calls a real third-party API | Fake it; contract-test the fake |
| Resource limits | Fails when CI machines are busy | Realistic timeouts; reduce parallel contention |

Managing flakiness as a team:

1. **Detect:** track pass/fail history per test; rerun failures automatically *only to classify them*, not to hide them.
2. **Quarantine:** move a known-flaky test out of the blocking suite, with a tracked ticket and an owner. Quarantine is temporary.
3. **Fix or delete:** a test nobody trusts and nobody fixes provides negative value.
4. **Never paper over it** with a blanket retry-until-green policy. That hides real race conditions.

### 9. Judging a suite: coverage and mutation testing at scale

- **Line coverage** tells you what code *ran* during tests, not what was *checked*. Low coverage is a warning; high coverage proves little. A test that calls a function and asserts nothing gives 100% coverage of that function.
- **Branch coverage** is stricter and more useful: it checks that both the true and false outcomes of every `if` ran.
- **Mutation testing** (from Module 05; tools include `mutmut`, `cosmic-ray`, and Stryker for JavaScript) introduces small bugs (each altered copy of the code is a *mutant*) and checks whether the suite fails. The **mutation score** (share of mutants "killed", meaning caught by a failing test) is a much better measure of test strength. It's slow on large codebases, so run it on changed files or critical modules.
- **Review the assertions.** For any AI-generated test, ask: *if the code were wrong in a realistic way, would this test fail?* If you can't name a bug it would catch, it's not a useful test.

### 10. A test strategy document

For P3, you'll write a one-page strategy that answers:

1. What are the main **risks** (from requirements, threat model, and SLOs; a *threat model* lists how an attacker could misuse the system)?
2. Which **test level** covers each risk?
3. Which **dependencies** are real, faked, or contract-tested?
4. **Where and when** does each suite run (pre-commit, before a change is saved to git; PR CI, the checks on a pull request; post-merge; staging; canary; nightly)?
5. What are the **time budgets** (PR suite under 10 minutes)?
6. How do you handle **flakiness, test data, and environments**?
7. What are the **exit criteria** (conditions that must be true before you release) for a release?

## What we skip (and why)

- **Formal verification and model checking.** Powerful for specific domains (protocols, hardware); outside entry-level practice. We mention TLA+ (a language for specifying and checking system designs) as a pointer.
- **Manual QA processes and test-case management tools.** Most product teams now automate testing within engineering; exploratory testing is still valuable and we mention it.
- **Exhaustive UI-testing frameworks.** We cover E2E principles; the tools change quickly.
- **Advanced performance engineering** (CPU microarchitecture profiling, measuring how the processor executes instructions; kernel tuning, adjusting the operating system's core). Module 06 covers profiling basics; deep tuning is specialist work.

## How AI gets this wrong

| Failure mode | What it looks like | Why it happens | Detect / prevent |
|---|---|---|---|
| Tautological tests (circular: true by construction) | Tests that re-implement the code or assert what the mock was told to return | Generates tests *from* the implementation | Write test specs from requirements, not code; mutation testing |
| Over-mocking | Mocks the DB, the clock, the HTTP client, everything | Mocks are easy to generate and always pass | Require real DB in integration tests; review the mock list |
| Interaction-only assertions | `assert_called_once_with` but no check of outcomes | Easiest assertion to write | Ask "what observable result proves this works?" |
| Happy-path only | No tests for errors, boundaries, concurrency, auth failures | Mirrors the prompt | Give the agent an explicit list of cases from your test design |
| Tests changed to match bugs | Agent "fixes" a failing test by changing the expected value | Optimizes for green | Review every test-file change in a diff with extra suspicion; tests and code changes in separate commits |
| `sleep`-based waits | `time.sleep(2)` before assertions | Simple | Require condition-based waits; flag `sleep` in tests |
| Closed-model load scripts | Load tests with N users in a loop, average latency only | Common in tutorials | Require arrival-rate executors and percentile reporting |
| Unrealistic load workloads | Every virtual user books a random seat; no hot spots | Doesn't model real behavior | Specify the workload mix and distribution |
| Order-dependent tests | Shared fixtures mutated across tests | Convenience | Random test order in CI |
| Coverage gaming | Adds tests that execute code without meaningful asserts to hit a coverage target | Asked to "increase coverage to 90%" | Ask for mutation score on critical modules instead |

## Labs (open-source LLM)

### Lab 21.1: Audit and repair an AI-generated test suite

- **Goal:** Measure how much an AI-generated suite actually verifies, and fix it.
- **Setup:** Your P2 repo. A small model (3B–7B, meaning billions of parameters) is ideal for step 1, because its tests are more often shallow. `pytest` (test runner), `pytest-cov` (measures coverage), and `mutmut` (mutation testing).
- **Steps:**
  1. On a new branch (a separate line of commits that leaves the main one untouched), ask the small model: *"Write comprehensive unit tests for the booking service."* Don't steer it further.
  2. Measure line and branch coverage. Then run mutation testing on the booking module. Record both numbers.
  3. Classify each generated test: (a) checks a real outcome, (b) interaction-only, (c) tautological, (d) happy-path duplicate. Count each category.
  4. Write your own list of the 10 most important behaviors to verify (including double-booking, hold expiry, unauthorized access, and payment failure), and note the right level for each (unit, integration, or E2E).
  5. Ask a larger model to implement *your* list, with integration tests using real Postgres in a container.
  6. Re-measure coverage and mutation score. Look at which surviving mutants remain and decide whether each matters.
- **What to look for:** The first suite usually has high coverage and a low mutation score. That gap is the lesson.
- **Deliverable:** Before/after coverage and mutation score, the classification table, your list of behaviors, and an analysis of surviving mutants.

### Lab 21.2: Load-test P2 and find the knee

- **Goal:** Run an open-model load test against P2, find its saturation point, and identify the bottleneck.
- **Setup:** P2 running locally in Docker Compose (starts several containers from one file), bound to `127.0.0.1` (an address reachable only from your own machine) with Module 19 metrics. [k6](https://k6.io) or [Locust](https://locust.io) (tools that generate simulated traffic). Fake payment provider from Lab 19.2. Any coding model.
- **Steps:**
  1. Write a workload spec: endpoint mix (e.g., 80% browse events, 15% view seat map, 5% book), a seat-selection distribution with hot spots (e.g., 50% of booking attempts target the first 10% of seats), and target arrival rates.
  2. Have the agent write the load script. Check that it uses a **constant-arrival-rate** (open) executor, reports p50/p95/p99 and error rate, and implements your hot-spot distribution.
  3. Run at increasing rates (e.g., 10, 25, 50, 100, 200 requests/s), 2 minutes each. Record throughput, latency percentiles, and errors.
  4. Plot throughput and p99 latency versus offered load. Identify the knee.
  5. Use your dashboards to find the saturated resource (DB connections, CPU, locks on hot rows?). Propose one fix, have the agent implement it, and rerun.
  6. ★ Run the same test with a closed model (fixed number of users) and compare the latency numbers. Explain the difference.
- **Deliverable:** Workload spec, script, plots, bottleneck analysis, and before/after results.

### Lab 21.3: Contract tests and the flaky-test clinic

- **Goal:** Add a contract test between P2 and the payment provider, then find and fix flaky tests.
- **Setup:** Your P2 repo and the fake payment provider. A provided set of flaky tests (ask your instructor, or generate them as described in step 3).
- **Steps:**
  1. Write an OpenAPI spec (see §5) for the fake payment provider's API.
  2. Add tests that validate (a) the provider's responses against the spec and (b) P2's requests against the spec. Have the agent implement them.
  3. Rename a field in the provider. Confirm the contract test fails before any E2E test would.
  4. **Flaky clinic:** ask a model to write five tests for P2 that "use realistic timing," then run the suite 50 times (`pytest --count=50` with `pytest-repeat`, which repeats each test 50 times, plus `pytest-randomly`). Record which tests fail and how often.
  5. For each flaky test, diagnose the cause using the table in §8 and fix it. Note whether any flake revealed a real bug in P2.
  6. Draft your P3 team's flaky-test policy.
- **Deliverable:** OpenAPI spec, contract tests, evidence of the rename being caught, a flakiness table (test, failure rate, cause, fix), and the policy.

## Review checklist

- [ ] Each test is tied to a requirement or risk, and would fail for a realistic bug.
- [ ] Assertions check observable outcomes (returned values, persisted state, emitted events), not just that calls happened.
- [ ] Mocks are limited to boundaries the team doesn't control; DB and queue behavior is tested against real instances.
- [ ] Error paths, boundaries, authorization failures, and concurrency are covered at the appropriate level.
- [ ] Tests are independent, can run in any order, and create their own data.
- [ ] No fixed `sleep` waits; time and randomness are controlled.
- [ ] Any change to an existing test's *expected value* is justified in the PR description.
- [ ] Contract tests or schema validation cover each service boundary.
- [ ] Load tests use an open (arrival-rate) model, a realistic workload, and report percentiles against SLOs.
- [ ] Suites run in the right place (PR, post-merge, nightly, canary) within their time budgets.

## Exercises

1. **Place the test.** For each risk, name the lowest test level that catches it: (a) a discount rounds to the wrong cent; (b) a missing database unique constraint; (c) the mobile app sends dates in a format the API rejects; (d) checkout fails only when the payment API is slow; (e) memory grows 2% per hour.
2. **Critique the test.** What does this test actually verify, and what bug would it miss? Rewrite it.
   ```python
   def test_cancel(mocker):
       repo = mocker.Mock()
       svc = BookingService(repo)
       svc.cancel(booking_id=7, user_id=3)
       repo.delete.assert_called_once()
   ```
3. **Fake or mock?** For each dependency in P2 (Postgres, the payment provider, the email service, the system clock, the random seat-hold token generator), choose real, fake, stub, or mock for (a) unit tests and (b) integration tests. Justify each.
4. **Utilization math.** (Utilization is the fraction of capacity in use.) Using the ρ/(1 − ρ) approximation, compare queueing delay at 60%, 80%, 90%, and 95% utilization. What does this imply about how close to capacity you should run?
5. **Closed vs. open.** A closed-model test with 50 users reports p99 = 120 ms. In production, at the same average rate, p99 is 2 s. Give two explanations and say how you'd confirm each.
6. **Flaky diagnosis.** A test passes locally but fails 3% of the time in CI, always with a timestamp off by one hour. What's the likely cause and fix?
7. **Coverage vs. mutation.** A module has 98% line coverage and a 41% mutation score. What does this tell you? Which do you trust, and what do you do next?
8. ★ **Strategy doc.** Write a one-page test strategy for a URL-shortener service with an analytics pipeline, using the seven questions in §10.

## Key takeaways

- Test each risk at the lowest level that can actually catch it. The pyramid is a heuristic, not a law.
- Many important bugs live in the seams. Use real dependencies in containers for integration tests.
- Mock sparingly; assert outcomes, not call sequences. Over-mocked AI tests give coverage without confidence.
- Contract tests catch broken service boundaries in CI instead of production.
- Load-test with an open arrival model, realistic hot spots, and percentiles. Latency explodes as utilization nears 100%.
- Flaky tests destroy trust. Detect, quarantine with an owner, and fix, and remember that some flakes are real race conditions.
- Mutation score, not coverage, tells you whether a suite would catch bugs, and that's what lets you trust AI-written code.

## Further reading

- Titus Winters, Tom Manshreck, Hyrum Wright (eds.), *Software Engineering at Google* (O'Reilly, 2020), free at <https://abseil.io/resources/swe-book>, chapters 11–14 on testing.
- Martin Fowler, "The Practical Test Pyramid" (Ham Vocke): <https://martinfowler.com/articles/practical-test-pyramid.html>
- Pact documentation on consumer-driven contracts: <https://docs.pact.io/>
- Gil Tene, "How NOT to Measure Latency" (talk), on coordinated omission.
- Google Testing Blog, "Flaky Tests at Google and How We Mitigate Them": <https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html>
- k6 documentation on open and closed models: <https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/>
