# P3 Capstone: A Production-Grade System

> **Teams of 3–4** · Out: Semester 2, week 9 · Design doc: Semester 2, week 10 · Due: Semester 2, week 14 (demo + postmortem) · Weight: 15%
> **Builds on:** everything, especially [17 Code review](../../modules/17-code-review/), [18 Security](../../modules/18-security/), [19 Reliability & observability](../../modules/19-reliability-and-observability/), [20 Delivery: CI/CD & deployment](../../modules/20-delivery-ci-cd-and-deployment/), [21 Test strategy at scale](../../modules/21-test-strategy-at-scale/), [22 Debugging & legacy code](../../modules/22-debugging-and-legacy-code/), [23 System design fundamentals](../../modules/23-system-design-fundamentals/), [24 Distributed systems patterns](../../modules/24-distributed-systems-patterns/), [25 Design documents & estimation](../../modules/25-design-documents-and-estimation/), [26 AI components inside software](../../modules/26-ai-components-inside-software/), [27 Professional practice](../../modules/27-professional-practice/)

## Overview

Your team designs, builds, tests, operates, and breaks a small multi-component system (several programs that work together) the way a real engineering team would. Features are secondary. What's graded is whether you can **show** the system meets its stated reliability, performance, and security goals, and whether you respond well when it doesn't.

Everything runs on a laptop with `docker compose` (a tool that starts several containers, which are packaged, isolated programs, together from one configuration file). "Scale" means your design reasons about production scale (the live system real users rely on, at its real size) with explicit estimates, and your load tests (tests that send heavy traffic) demonstrate the *mechanisms* (caching: keeping fast copies of data; queuing: letting work wait in line; horizontal workers: adding more copies of a program; backpressure: slowing senders down when receivers are overloaded) at laptop scale.

## Learning goals

- Write a design doc (a written plan agreed before building) with requirements, back-of-envelope estimates (rough arithmetic about expected scale), alternatives, and trade-offs (25).
- Define SLOs (service level objectives: measurable reliability targets), then instrument (add measurement code) and alert (send a notification) against them (19).
- Use asynchronous processing (work done in the background rather than while the caller waits) with queues (buffers of waiting messages), idempotent consumers (workers that are safe to run twice on the same message), retries, and dead-letter handling (setting aside messages that keep failing) (24).
- Use caching and horizontal scaling (adding more machines or copies) correctly, including invalidation (removing stale cached data) and hot-key concerns (one item getting far more traffic than the rest) (23).
- Run CI/CD (continuous integration and delivery: automatic building, testing, and releasing) with automated tests, a container build, and a staged rollout with rollback (returning to the previous version) (20).
- Plan and run integration (several components together), contract (agreed interface between services), load, and failure-injection (deliberately breaking things) tests (21).
- Run an incident drill (a practice outage) and write a blameless postmortem (a written review of an outage that examines the system, not individuals) (19, 27).
- Divide work across a team, review each other's AI-assisted changes, and keep a shared standard (17, 27).

## Choose a project

Pick one option, or propose your own. Each option lists a **minimum architecture** (the parts your design must include, and how they connect). You may add components but not remove these.

### Option A: Notification and job-processing platform

Other services submit jobs (send an email, resize an image, generate a report) over an HTTP API (a menu of web requests the service accepts). Workers (background programs that take jobs from a queue) process them asynchronously. Clients poll (repeatedly ask) for status or receive a webhook (the service sends the client a web request when the job finishes).

- **Minimum architecture:** API service → durable queue (a queue that keeps messages even if it restarts; Redis Streams, RabbitMQ, or a PostgreSQL-backed queue are three options) → horizontally scalable workers (you can add more copies) → PostgreSQL (a database program) for job state; a webhook dispatcher with retries.
- **Interesting problems:** at-least-once delivery (a message may arrive more than once, never zero times) and idempotent handlers; retry with exponential backoff (waiting longer after each failure) and jitter (random variation in the wait); poison messages (messages that fail every time) and a dead-letter queue (where they are set aside); per-tenant fairness (one customer can't hog capacity) and rate limits (caps on request frequency); webhook signing (HMAC, a code proving the message wasn't forged) and replay protection (rejecting copies of old messages).
- **Fake the outside world:** use a local SMTP sink (SMTP is the email-sending protocol; a sink such as Mailpit catches emails instead of delivering them), and a "flaky external service" container you write that randomly slows down or fails.

### Option B: URL shortener with analytics at scale

Create short links, redirect at very low latency, and show click analytics per link.

- **Minimum architecture:** API service (create and redirect) with a cache (Redis, a very fast in-memory data store) in front of PostgreSQL; click events published to a queue; an analytics worker that aggregates (totals up) into rollup tables (pre-computed summary tables); a read API for dashboards (web pages of live charts).
- **Interesting problems:** ID generation without collisions (two instances creating the same ID) across multiple API instances; cache-aside (check the cache first, fall back to the database) with invalidation on link edit or delete; hot keys (one viral link); read-heavy vs. write-heavy paths; keeping click collection off the redirect latency path (so counting clicks doesn't slow down redirects); abuse (malicious target URLs, and enumeration of IDs, meaning guessing sequential IDs).
- **Targets to design for:** 100:1 read:write ratio (100 reads for every write); p99 redirect latency (99% of redirects complete faster than this) under 20 ms (milliseconds) at laptop scale with a warm cache (one already filled with data).

### Option C: Collaborative feed / document service

Users follow each other and post short documents. Each user sees a timeline. Edits to a shared document are merged without lost updates.

- **Minimum architecture:** API service; PostgreSQL; a cache for timelines; a fan-out worker (copies each new post into followers' feeds) fed by a queue; optimistic concurrency (version numbers that let a write fail if someone else changed the document first) for document edits.
- **Interesting problems:** fan-out-on-write (copy posts to followers when posted) vs. fan-out-on-read (collect posts when a follower opens their feed), and a hybrid for users with many followers; cursor pagination (returning results in pages using a bookmark) over a changing feed; lost-update prevention (two simultaneous edits overwriting each other); cache stampedes (many requests missing the cache at once); consistency guarantees users can see (read-your-writes: you always see your own latest change).

### Option D: Retrieval-augmented Q&A over course materials

Index the course repository and answer student questions with citations, using a **local open-weight model** (an AI language model you download and run yourself) served by Ollama (a program that runs such models).

- **Minimum architecture:** ingestion worker (splits documents into chunks and turns each into an embedding, a list of numbers that captures its meaning) fed by a queue; a vector store (a database that finds the embeddings most similar to a question; pgvector is an add-on that gives PostgreSQL this ability); a query API with a response cache; an LLM call (a request to the language model) with timeout, fallback (a backup behavior), and concurrency limit; an evaluation harness (a program that scores answer quality automatically).
- **Interesting problems:** evaluation (a golden question set with expected citations, and a groundedness check that the answer is supported by the retrieved text); prompt injection (text that tricks the model) via indexed documents; latency budgets (how much of the time limit each step may use) with a slow model; cost and capacity planning for GPU-bound inference (limited by the graphics processor that runs the model); graceful degradation (still offering something useful) when the model is unavailable (Module 26).

### Option E: Propose your own

Submit a one-page proposal by the end of **Semester 2, week 9**. It must include at least: two independently deployable services (parts you can release separately), a queue with asynchronous workers, a persistent datastore (storage that keeps data across restarts), a cache, and at least one real consistency (everyone seeing the same data) or concurrency (simultaneous actions interfering) problem. Staff approve, reject, or adjust proposals within two days.

## Required for every option

### 1. Design doc (Semester 2, week 10)

Use the [design doc template](../../resources/design-doc-template.md). It must include:

- **Requirements:** functional (what the system does), plus non-functional (how well it must do it: speed, reliability, security) with numbers.
- **Back-of-envelope estimates** for a stated *production* scenario (for example, 10M users and 1k writes/s peak): QPS (queries per second), storage over a year, bandwidth (data moved per second), cache size, and number of worker instances. Show the arithmetic.
- **Architecture diagram** and data flow for the two most important requests.
- **Data model** and the consistency guarantee for each piece of data.
- **At least two alternatives considered**, with the reason each was rejected.
- **SLOs** (below), plus a failure-mode analysis: what happens when each component is slow, down, or returning errors.
- **Threat model** (a list of what could go wrong security-wise, using the STRIDE checklist, short form).
- **Test plan and rollout plan.**
- **Work breakdown** across team members.

The design review is a 20-minute session with staff and another team acting as reviewers.

> **Note on sequencing:** Modules 23–24 (system design and distributed patterns) are taught in weeks 11–12, after the design doc is due. Pre-read those modules, and the design doc and estimation sections of [Module 25](../../modules/25-design-documents-and-estimation/), before week 10. You'll revise the doc after they are taught; keep a "Revisions" section.

### 2. SLOs and observability

- Define **at least three SLOs** (targets such as "most requests are fast and succeed"), for example: "99.5% of redirects succeed in under 50 ms over a rolling 1-hour window" and "99% of jobs complete within 60 s of submission."
- Instrument (add measurement) with **structured logs** (machine-readable records of events; the request ID, a unique label for each request, is passed along across services and into queue messages), **metrics** (numbers measured over time, in Prometheus format, a common standard), and **traces** (a record of one request's path through several services; OpenTelemetry is the toolkit, and a local Jaeger or Tempo container stores and displays them).
- Provide a **dashboard** (Grafana, a charting tool, set up from files in the repo) showing the four golden signals for each service (latency, traffic, errors, and saturation, meaning how full its resources are), queue depth and age, and each SLO with its error budget (the amount of failure the SLO still allows).
- Configure **at least two alerts** tied to SLO burn rate (how fast you are using up the error budget), and show them firing during the incident drill.

### 3. CI/CD

- CI (continuous integration) on every pull request (a proposed change that others review): lint (automatic style and mistake checks), type check (checks that values are used as the right kind), unit and integration tests, container build, a dependency vulnerability scan (a check for known flaws in the libraries you use), and a secret scan (a check for accidentally committed passwords). Use GitHub Actions (GitHub's built-in automation) or a local runner.
- Branch protection (a setting that blocks changes to the main branch unless rules are met): nothing merges without a passing build and at least one teammate's review.
- A deployment script that performs a **rolling or canary update** (replace running copies gradually, or release to a small share of traffic first) of one service in docker compose, checks health and SLO metrics, and **automatically rolls back** (returns to the previous version) when they degrade. Demonstrate a rollback.

### 4. Testing

- Unit (small piece alone) and integration (pieces together) tests with a real datastore and queue in containers.
- **Contract tests** (checks that a service keeps the interface others rely on) between your services (or between the API and its OpenAPI spec, a machine-readable description of its requests and responses).
- **Load test** (using k6 or Locust, tools that simulate many users) with a written plan: target load, ramp profile, success criteria tied to SLOs. Report throughput (requests per second), latency percentiles (such as p95: 95% of requests are faster), error rate, and resource use, at 1 and at N worker or API instances, showing how the system scales and where it saturates. Identify the bottleneck with evidence.
- **Failure injection:** at minimum, kill a worker mid-job, make the database slow (e.g., with Toxiproxy, a tool that adds delay or faults to network connections, or `tc`, a Linux command that adds network delay), take the cache down, and fill the queue faster than workers drain it. For each, state the expected behavior first, then report what actually happened.

### 5. Incident drill and postmortem (week 13)

Course staff inject a fault into your running system without telling you what it is (a bad config push, meaning a faulty settings change; a slow dependency, meaning a slow service you rely on; a poison message; a full disk; or similar). Your team detects it with your alerts, mitigates it, finds the root cause, and then writes a **blameless postmortem** using the [postmortem template](../../resources/postmortem-template.md): timeline, impact against your SLOs, root cause and contributing factors, what went well and what didn't, and action items with owners.

### 6. Final demo (week 14)

A 15-minute demo plus 10 minutes of Q&A (questions and answers): architecture walkthrough, live request flow with traces, a load test with the dashboard visible, a live failure injection and recovery, and the postmortem's key lessons. Every team member must be able to answer questions about any part of the system.

## Constraints

- `docker compose up` from a clean clone brings up the whole system, including observability, with documented commands.
- All published ports (network doors a container opens to the outside) bind to `127.0.0.1` (the address meaning "this computer only"). No service is exposed to other machines.
- Only local open-weight models (Ollama) for any AI features; no paid APIs. Development tools follow the [setup guide](../../setup/).
- No real personal data. Use generated test data.
- Secrets (passwords and keys) live in a git-ignored `.env` file (git never saves it); `.env.example`, with fake values, is committed; CI uses repository secrets (values stored securely in GitHub's settings).

## Required AI workflow (team)

1. **Team AI conventions.** In the first week, write `CONTRIBUTING.md` (a file stating how your team works) with your team's rules: which tools and models you use, required review steps, what may never be delegated (for example, test oracles, the independent sources of correct expected answers; threat model decisions; SLO definitions), and how prompts and context files are shared (e.g., a checked-in `CONVENTIONS.md` that agents read).
2. **Every PR (pull request) description** states what was AI-generated, how it was verified, and any risks the reviewer should examine closely.
3. **Cross-review:** every PR is reviewed by a teammate who didn't author or prompt it.
4. **Shared `AI_LOG.md`:** at least **two documented caught defects per team member**, with at least one each in concurrency (simultaneous-task bugs), security, and reliability across the team.

## Milestones

| Date | Milestone | What you submit |
|---|---|---|
| Sem 2, week 9 | **M0: Team and proposal** | Team, option chosen (or Option E proposal), `CONTRIBUTING.md` |
| Sem 2, week 10 | **M1: Design doc and review** | Design doc; review notes and responses |
| Sem 2, week 11 | **M2: Walking skeleton** | Every component running end to end on one simple request; CI green; logs, metrics, and traces flowing |
| Sem 2, week 12 | **M3: Feature-complete** | Core features done; integration and contract tests; dashboard and alerts; revised design doc |
| Sem 2, week 13 | **M4: Hardening** | Load test and failure-injection reports; incident drill (staff-run); postmortem draft |
| Sem 2, week 14 | **M5: Final** | Demo; final postmortem; reflection (one per person); peer evaluation |

## Deliverables

```
README.md                quick start, architecture summary, how to run tests/load/chaos
CONTRIBUTING.md          team conventions, including AI usage
docs/design.md           (with Revisions section)
docs/slo.md              SLOs, SLIs (the measured quantities), alerting rules, error budget policy
docs/load-test.md        plan and results
docs/failure-injection.md
docs/postmortem.md
docs/threat-model.md
AI_LOG.md
reflections/<name>.md    one per team member
docker-compose.yml  .github/workflows/ (CI configuration)  services/  tests/  load/  chaos/ (failure injection)  observability/
```

## Grading rubric (100 points)

| Category | Points | Excellent | Weak |
|---|---|---|---|
| **Design doc & review** | 15 | Estimates sound and shown; alternatives real; failure modes analyzed; revisions reflect what the team learned | Diagram-only; no numbers; no alternatives |
| **Correctness & core features** | 10 | Core flows work, including concurrency and consistency edge cases; hidden staff tests pass | Happy path only |
| **Reliability mechanisms** | 15 | Idempotent consumers; retries with backoff and jitter; timeouts everywhere; DLQ; backpressure; graceful degradation, each demonstrated | Retries without idempotency; unbounded queues; missing timeouts |
| **Observability & SLOs** | 15 | Meaningful SLOs; end-to-end traces across the queue; dashboard and burn-rate alerts that fired in the drill | Metrics with no SLOs; alerts nobody would act on |
| **Testing (incl. load and failure injection)** | 15 | Plans written before results; bottleneck identified with evidence; scaling demonstrated; failure expectations stated, then compared to reality | Load test without a plan or analysis; chaos as theater |
| **CI/CD & delivery** | 10 | Full pipeline with scans; branch protection; automated rollback demonstrated | Manual deployment; no rollback |
| **Security** | 5 | Threat model with verified mitigations; no secrets; localhost binding; dependencies scanned | Committed secrets; exposed ports |
| **Incident drill & postmortem** | 10 | Detected via alerts; calm mitigation; genuinely blameless postmortem; concrete action items | Found by accident; blame-oriented or vague |
| **Process, collaboration & AI log** | 5 | Cross-reviewed PRs; protected `main`; each AI agent works on its own branch or worktree ([T3](../../toolkit/T3-git-recovery-and-power-tools/)); issues linked to PRs ([T7](../../toolkit/T7-team-and-operations-tools/)); balanced contributions; caught defects well documented | One person did most of the work; rubber-stamp reviews; direct pushes to `main` |

Individual grades may be adjusted ±15% based on peer evaluation, commit and review history, and Q&A performance at the demo.

## Common pitfalls and AI failure modes

- **"Exactly once" claims.** The AI writes "this guarantees exactly-once processing." It doesn't. Design for at-least-once delivery (messages may repeat) with idempotent handlers (safe to run twice), and test with deliberate duplicates.
- **Retry storms.** Retries without backoff (growing waits), jitter (random variation), or a cap, layered at every tier (each layer of the system), multiply load during an outage. Count the total attempts in the worst case.
- **Missing timeouts.** HTTP clients, database calls, and LLM calls default to waiting forever (or minutes). Every remote call needs an explicit timeout smaller than its caller's.
- **Unbounded queues and in-memory buffers** (with no size limit) that hide overload until the process runs out of memory. Bound them and decide what happens when they're full.
- **Cache inconsistency.** Updating the database and the cache in the wrong order, never invalidating, or caching errors and negative results forever.
- **Metrics with unbounded label cardinality** (a label such as user ID or URL that can take millions of values, each creating a separate series to store), which crashes the metrics backend (the system that stores metrics).
- **Trace context lost at the queue boundary** (the identifiers that link steps of one trace). The AI instruments HTTP but doesn't propagate context into messages, so traces stop at the producer.
- **Health checks that lie.** `/healthz` returns 200 without checking dependencies, or checks *every* dependency so one slow cache marks every instance unhealthy and takes down the fleet. Distinguish liveness ("is the program running?") from readiness ("can it serve requests right now?").
- **Load testing the load generator.** Running k6 and the system on the same laptop without checking whether the generator itself is the bottleneck.
- **Docker defaults.** Ports published on `0.0.0.0` (all network interfaces), containers running as root (with full administrator rights), `latest` image tags (an unpinned version of a container image, the packaged template a container starts from), and secrets baked into images.
- **Mega-PRs from agents** (agents are AI tools that act on their own). An agent rewrites ten files at once and the reviewer rubber-stamps it. Enforce small PRs in `CONTRIBUTING.md`.
- **Option D specifically:** no evaluation set ("it looks right"), document text concatenated into the prompt without treating it as untrusted input, and no fallback when the model times out.

## Stretch goals (up to +10, capped at 100)

- Multi-region thinking: a written design (not an implementation) for running in two regions (separate geographic data centers), with the consistency trade-offs.
- Autoscaling (automatically adding or removing copies) workers based on queue age, demonstrated under load.
- Feature flags (switches that turn behavior on or off without a new release) with a kill switch for a risky feature.
- Formal capacity model: predict saturation (the load at which the system runs out of capacity) from per-request resource cost, then validate it with the load test.
- A game day (a planned practice outage) run *by your team* against another team's system, with a joint postmortem.
