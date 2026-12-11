# Design Doc Template

A design doc is how engineers agree on what to build before building it. Terms you haven't met yet are taught in the module named in each section's reference, and defined in the [glossary](glossary.md). It is also, increasingly, the main input you give to AI systems: a good design doc makes delegation precise. See [Module 25](../modules/25-design-documents-and-estimation/).

Aim for clarity over length. P2 docs are typically 4–8 pages; P3 docs 8–15 pages. Delete sections that genuinely don't apply, and say why.

---

# [System name]: Design

- **Authors:**
- **Reviewers:**
- **Status:** Draft / In review / Approved / Superseded
- **Last updated:**

## 1. Context and problem

What problem are we solving, for whom, and why now? What exists today? Two or three paragraphs, written for a reader who doesn't know the project.

## 2. Goals and non-goals

- **Goals:** what this design must achieve.
- **Non-goals:** things deliberately out of scope. These prevent scope creep from humans and agents alike.

## 3. Requirements

### Functional requirements

What the system does. Numbered (FR1, FR2, …). Each must be testable.

### Non-functional requirements

How well the system must do it. Numbered (NFR1, …), each with a number: latency percentiles (e.g., 95% of requests answered within 200 ms), throughput (operations per second), availability (the fraction of time it works), durability (data isn't lost), data retention (how long data is kept), security and privacy constraints, cost.

## 4. Estimates

Back-of-envelope numbers for the target scale. **Show the arithmetic and units.**

| Quantity | Assumption | Calculation | Result |
|---|---|---|---|
| Daily active users | | | |
| Peak requests/s (read, write) (the busiest moment) | | | |
| Storage per year | | | |
| Bandwidth (data moved per second) | | | |
| Cache size (memory for stored copies of hot data) | | | |
| Instances / workers needed (copies of a program running at once) | | | |

## 5. Proposed design

### 5.1 Architecture overview

A diagram (Mermaid, a text-based diagram language, or ASCII art) of components and how they communicate. A sentence on each component's responsibility.

### 5.2 Key flows

For the two or three most important operations: a sequence diagram (a drawing of messages between components in time order) or numbered steps, including what happens on failure at each step.

### 5.3 Data model

Tables or collections, keys (columns that identify rows), indexes (lookup shortcuts), constraints (rules the database enforces), and relationships. For each important piece of data: source of truth (the one authoritative copy), consistency guarantee (what readers are promised about seeing the latest value), retention.

### 5.4 API

Endpoints or interfaces (the operations clients can call), request and response shapes, error format, idempotency (repeating a request is safe), pagination (returning results in pages), versioning. Link to an OpenAPI file (a standard machine-readable API description) if you have one.

### 5.5 Invariants

Invariants: properties that must always hold (e.g., "a seat is never booked twice"), and the mechanism that enforces each one.

## 6. Alternatives considered

At least two. For each: a description, its advantages, and why it was rejected. "We didn't think of anything else" isn't acceptable.

## 7. Reliability

- **SLOs** (service level objectives): the SLI (the quantity you measure), the target, and the time window for each.
- **Failure-mode analysis** (for each component, what happens when it breaks):

| Component | Failure | Effect on users | Detection | Mitigation |
|---|---|---|---|---|
| Database | Slow (p99 > 1 s) | | | |
| Queue | Unavailable | | | |
| Worker | Crashes mid-job | | | |

- **Timeouts, retries, backpressure** (maximum waits, repeat attempts, and slowing senders when receivers are overloaded): values and reasoning.
- **Capacity and scaling:** what scales horizontally (by adding more copies), what doesn't, and where the bottleneck (the slowest limiting part) will be.

## 8. Security and privacy

- Data-flow diagram (how data moves between parts) with trust boundaries (lines where data passes between more and less trusted parts).
- STRIDE threats (STRIDE is a checklist of six kinds of security threat), each with a mitigation and the test that verifies it.
- Authentication and authorization model (how you verify who someone is, and what they may do).
- Secrets management (where passwords and keys are kept safe); what personal data is stored and why.

## 9. Observability

Logs (records of events), metrics (measurements over time), traces (one request's path through services), dashboards (pages of live charts), and alerts (automatic notifications). For each alert: what condition, who responds, and what they do.

## 10. Testing plan

Unit (one small piece), integration (pieces together), contract (agreed interfaces between services), load (heavy traffic), failure injection (deliberately breaking things). What each layer is responsible for catching. Acceptance criteria for launch.

## 11. Rollout and rollback

How it gets deployed; migration plan (expand–contract: add the new thing, move over, then remove the old, if the database structure changes); feature flags (switches that turn behavior on or off without a new release); how to roll back; what would trigger a rollback.

## 12. AI usage plan

Which parts will be delegated to AI tools, which won't (and why), and how AI output will be verified.

## 13. Open questions and risks

What's still undecided, and what could invalidate this design.

## 14. Work plan

Milestones, owners, and dependencies.

## Revisions

| Date | Change | Reason |
|---|---|---|
