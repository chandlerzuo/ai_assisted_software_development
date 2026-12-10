# P3 Capstone: A Production-Grade System

> **Teams of 3–4** · Out: Semester 2, week 9 · Design doc: Semester 2, week 10 · Due: Semester 2, week 14 (demo + postmortem) · Weight: 15%
> **Builds on:** everything, especially [17 Code review](../../modules/17-code-review/), [18 Security](../../modules/18-security/), [19 Reliability & observability](../../modules/19-reliability-and-observability/), [20 Delivery: CI/CD & deployment](../../modules/20-delivery-ci-cd-and-deployment/), [21 Test strategy at scale](../../modules/21-test-strategy-at-scale/), [22 Debugging & legacy code](../../modules/22-debugging-and-legacy-code/), [23 System design fundamentals](../../modules/23-system-design-fundamentals/), [24 Distributed systems patterns](../../modules/24-distributed-systems-patterns/), [25 Design documents & estimation](../../modules/25-design-documents-and-estimation/), [26 AI components inside software](../../modules/26-ai-components-inside-software/), [27 Professional practice](../../modules/27-professional-practice/)

## Overview

Your team designs, builds, tests, operates, and breaks a small multi-component system the way a real engineering team would. Features are secondary. What's graded is whether you can **show** the system meets its stated reliability, performance, and security goals, and whether you respond well when it doesn't.

Everything runs on a laptop with `docker compose`. "Scale" means your design reasons about production scale with explicit estimates, and your load tests demonstrate the *mechanisms* (caching, queuing, horizontal workers, backpressure) at laptop scale.

## Learning goals

- Write a design doc with requirements, back-of-envelope estimates, alternatives, and trade-offs (25).
- Define SLOs, then instrument and alert against them (19).
- Use asynchronous processing with queues, idempotent consumers, retries, and dead-letter handling (24).
- Use caching and horizontal scaling correctly, including invalidation and hot-key concerns (23).
- Run CI/CD with automated tests, a container build, and a staged rollout with rollback (20).
- Plan and run integration, contract, load, and failure-injection tests (21).
- Run an incident drill and write a blameless postmortem (19, 27).
- Divide work across a team, review each other's AI-assisted changes, and keep a shared standard (17, 27).

## Choose a project

Pick one option, or propose your own. Each option lists a **minimum architecture**. You may add components but not remove these.

### Option A: Notification and job-processing platform

Other services submit jobs (send an email, resize an image, generate a report) over an HTTP API. Workers process them asynchronously. Clients poll for status or receive a webhook.

- **Minimum architecture:** API service → durable queue (Redis Streams, RabbitMQ, or a PostgreSQL-backed queue) → horizontally scalable workers → PostgreSQL for job state; a webhook dispatcher with retries.
- **Interesting problems:** at-least-once delivery and idempotent handlers; retry with exponential backoff and jitter; poison messages and a dead-letter queue; per-tenant fairness and rate limits; webhook signing (HMAC) and replay protection.
- **Fake the outside world:** use a local SMTP sink such as Mailpit, and a "flaky external service" container you write that randomly slows down or fails.

### Option B: URL shortener with analytics at scale

Create short links, redirect at very low latency, and show click analytics per link.

- **Minimum architecture:** API service (create and redirect) with a cache (Redis) in front of PostgreSQL; click events published to a queue; an analytics worker that aggregates into rollup tables; a read API for dashboards.
- **Interesting problems:** ID generation without collisions across multiple API instances; cache-aside with invalidation on link edit or delete; hot keys (one viral link); read-heavy vs. write-heavy paths; keeping click collection off the redirect latency path; abuse (malicious target URLs, enumeration of IDs).
- **Targets to design for:** 100:1 read:write ratio; p99 redirect latency under 20 ms at laptop scale with a warm cache.

### Option C: Collaborative feed / document service

Users follow each other and post short documents. Each user sees a timeline. Edits to a shared document are merged without lost updates.

- **Minimum architecture:** API service; PostgreSQL; a cache for timelines; a fan-out worker fed by a queue; optimistic concurrency (version numbers) for document edits.
- **Interesting problems:** fan-out-on-write vs. fan-out-on-read (and a hybrid for users with many followers); cursor pagination over a changing feed; lost-update prevention; cache stampedes; consistency guarantees users can see (read-your-writes).

### Option D: Retrieval-augmented Q&A over course materials

Index the course repository and answer student questions with citations, using a **local open-weight model** served by Ollama.

- **Minimum architecture:** ingestion worker (chunk + embed) fed by a queue; a vector store (pgvector, or similar); a query API with a response cache; an LLM call with timeout, fallback, and concurrency limit; an evaluation harness.
- **Interesting problems:** evaluation (a golden question set with expected citations and a groundedness check); prompt injection via indexed documents; latency budgets with a slow model; cost and capacity planning for GPU-bound inference; graceful degradation when the model is unavailable (Module 26).

### Option E: Propose your own

Submit a one-page proposal by the end of **Semester 2, week 9**. It must include at least: two independently deployable services, a queue with asynchronous workers, a persistent datastore, a cache, and at least one real consistency or concurrency problem. Staff approve, reject, or adjust proposals within two days.

## Required for every option

### 1. Design doc (Semester 2, week 10)

Use the [design doc template](../../resources/design-doc-template.md). It must include:

- **Requirements:** functional, plus non-functional with numbers.
- **Back-of-envelope estimates** for a stated *production* scenario (for example, 10M users and 1k writes/s peak): QPS, storage over a year, bandwidth, cache size, and number of worker instances. Show the arithmetic.
- **Architecture diagram** and data flow for the two most important requests.
- **Data model** and the consistency guarantee for each piece of data.
- **At least two alternatives considered**, with the reason each was rejected.
- **SLOs** (below), plus a failure-mode analysis: what happens when each component is slow, down, or returning errors.
- **Threat model** (STRIDE, short form).
- **Test plan and rollout plan.**
- **Work breakdown** across team members.

The design review is a 20-minute session with staff and another team acting as reviewers.

> **Note on sequencing:** Modules 23–24 (system design and distributed patterns) are taught in weeks 11–12, after the design doc is due. Pre-read those modules, and the design doc and estimation sections of [Module 25](../../modules/25-design-documents-and-estimation/), before week 10. You'll revise the doc after they are taught; keep a "Revisions" section.

### 2. SLOs and observability

- Define **at least three SLOs**, for example: "99.5% of redirects succeed in under 50 ms over a rolling 1-hour window" and "99% of jobs complete within 60 s of submission."
- Instrument with **structured logs** (request ID propagated across services and into queue messages), **metrics** (Prometheus format), and **traces** (OpenTelemetry; a local Jaeger or Tempo container).
- Provide a **dashboard** (Grafana, provisioned from files in the repo) showing the four golden signals for each service, queue depth and age, and each SLO with its error budget.
- Configure **at least two alerts** tied to SLO burn rate, and show them firing during the incident drill.

### 3. CI/CD

- CI on every pull request: lint, type check, unit and integration tests, container build, a dependency vulnerability scan, and a secret scan. Use GitHub Actions or a local runner.
- Branch protection: nothing merges without a passing build and at least one teammate's review.
- A deployment script that performs a **rolling or canary update** of one service in docker compose, checks health and SLO metrics, and **automatically rolls back** when they degrade. Demonstrate a rollback.

### 4. Testing

- Unit and integration tests with a real datastore and queue in containers.
- **Contract tests** between your services (or between the API and its OpenAPI spec).
- **Load test** (k6 or Locust) with a written plan: target load, ramp profile, success criteria tied to SLOs. Report throughput, latency percentiles, error rate, and resource use, at 1 and at N worker or API instances, showing how the system scales and where it saturates. Identify the bottleneck with evidence.
- **Failure injection:** at minimum, kill a worker mid-job, make the database slow (e.g., Toxiproxy or `tc` latency), take the cache down, and fill the queue faster than workers drain it. For each, state the expected behavior first, then report what actually happened.

### 5. Incident drill and postmortem (week 13)

Course staff inject a fault into your running system without telling you what it is (a bad config push, a slow dependency, a poison message, a full disk, or similar). Your team detects it with your alerts, mitigates it, finds the root cause, and then writes a **blameless postmortem** using the [postmortem template](../../resources/postmortem-template.md): timeline, impact against your SLOs, root cause and contributing factors, what went well and what didn't, and action items with owners.

### 6. Final demo (week 14)

A 15-minute demo plus 10 minutes of Q&A: architecture walkthrough, live request flow with traces, a load test with the dashboard visible, a live failure injection and recovery, and the postmortem's key lessons. Every team member must be able to answer questions about any part of the system.

## Constraints

- `docker compose up` from a clean clone brings up the whole system, including observability, with documented commands.
- All published ports bind to `127.0.0.1`. No service is exposed to other machines.
- Only local open-weight models (Ollama) for any AI features; no paid APIs. Development tools follow the [setup guide](../../setup/).
- No real personal data. Use generated test data.
- Secrets live in a git-ignored `.env`; `.env.example` is committed; CI uses repository secrets.

## Required AI workflow (team)

1. **Team AI conventions.** In the first week, write `CONTRIBUTING.md` with your team's rules: which tools and models you use, required review steps, what may never be delegated (for example, test oracles, threat model decisions, SLO definitions), and how prompts and context files are shared (e.g., a checked-in `CONVENTIONS.md` that agents read).
2. **Every PR description** states what was AI-generated, how it was verified, and any risks the reviewer should examine closely.
3. **Cross-review:** every PR is reviewed by a teammate who didn't author or prompt it.
4. **Shared `AI_LOG.md`:** at least **two documented caught defects per team member**, with at least one each in concurrency, security, and reliability across the team.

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
docs/slo.md              SLOs, SLIs, alerting rules, error budget policy
docs/load-test.md        plan and results
docs/failure-injection.md
docs/postmortem.md
docs/threat-model.md
AI_LOG.md
reflections/<name>.md    one per team member
docker-compose.yml  .github/workflows/  services/  tests/  load/  chaos/  observability/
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

- **"Exactly once" claims.** The AI writes "this guarantees exactly-once processing." It doesn't. Design for at-least-once delivery with idempotent handlers, and test with deliberate duplicates.
- **Retry storms.** Retries without backoff, jitter, or a cap, layered at every tier, multiply load during an outage. Count the total attempts in the worst case.
- **Missing timeouts.** HTTP clients, database calls, and LLM calls default to waiting forever (or minutes). Every remote call needs an explicit timeout smaller than its caller's.
- **Unbounded queues and in-memory buffers** that hide overload until the process runs out of memory. Bound them and decide what happens when they're full.
- **Cache inconsistency.** Updating the database and the cache in the wrong order, never invalidating, or caching errors and negative results forever.
- **Metrics with unbounded label cardinality** (user ID or URL as a label), which crash the metrics backend.
- **Trace context lost at the queue boundary.** The AI instruments HTTP but doesn't propagate context into messages, so traces stop at the producer.
- **Health checks that lie.** `/healthz` returns 200 without checking dependencies, or checks *every* dependency so one slow cache marks every instance unhealthy and takes down the fleet. Distinguish liveness from readiness.
- **Load testing the load generator.** Running k6 and the system on the same laptop without checking whether the generator itself is the bottleneck.
- **Docker defaults.** Ports published on `0.0.0.0`, containers running as root, `latest` image tags, and secrets baked into images.
- **Mega-PRs from agents.** An agent rewrites ten files at once and the reviewer rubber-stamps it. Enforce small PRs in `CONTRIBUTING.md`.
- **Option D specifically:** no evaluation set ("it looks right"), document text concatenated into the prompt without treating it as untrusted input, and no fallback when the model times out.

## Stretch goals (up to +10, capped at 100)

- Multi-region thinking: a written design (not an implementation) for running in two regions, with the consistency trade-offs.
- Autoscaling workers based on queue age, demonstrated under load.
- Feature flags with a kill switch for a risky feature.
- Formal capacity model: predict saturation from per-request resource cost, then validate it with the load test.
- A game day run *by your team* against another team's system, with a joint postmortem.
