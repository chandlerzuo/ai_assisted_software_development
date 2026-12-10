# Design Doc Template

A design doc is how engineers agree on what to build before building it. It is also, increasingly, the main input you give to AI systems: a good design doc makes delegation precise. See [Module 25](../modules/25-design-documents-and-estimation/).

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

Numbered (FR1, FR2, …). Each must be testable.

### Non-functional requirements

Numbered (NFR1, …), each with a number: latency percentiles, throughput, availability, durability, data retention, security and privacy constraints, cost.

## 4. Estimates

Back-of-envelope numbers for the target scale. **Show the arithmetic and units.**

| Quantity | Assumption | Calculation | Result |
|---|---|---|---|
| Daily active users | | | |
| Peak requests/s (read, write) | | | |
| Storage per year | | | |
| Bandwidth | | | |
| Cache size | | | |
| Instances / workers needed | | | |

## 5. Proposed design

### 5.1 Architecture overview

A diagram (Mermaid or ASCII) of components and how they communicate. A sentence on each component's responsibility.

### 5.2 Key flows

For the two or three most important operations: a sequence diagram or numbered steps, including what happens on failure at each step.

### 5.3 Data model

Tables or collections, keys, indexes, constraints, and relationships. For each important piece of data: source of truth, consistency guarantee, retention.

### 5.4 API

Endpoints or interfaces, request and response shapes, error format, idempotency, pagination, versioning. Link to an OpenAPI file if you have one.

### 5.5 Invariants

Properties that must always hold (e.g., "a seat is never booked twice"), and the mechanism that enforces each one.

## 6. Alternatives considered

At least two. For each: a description, its advantages, and why it was rejected. "We didn't think of anything else" isn't acceptable.

## 7. Reliability

- **SLOs:** SLI definition, target, and window for each.
- **Failure-mode analysis:**

| Component | Failure | Effect on users | Detection | Mitigation |
|---|---|---|---|---|
| Database | Slow (p99 > 1 s) | | | |
| Queue | Unavailable | | | |
| Worker | Crashes mid-job | | | |

- **Timeouts, retries, backpressure:** values and reasoning.
- **Capacity and scaling:** what scales horizontally, what doesn't, and where the bottleneck will be.

## 8. Security and privacy

- Data-flow diagram with trust boundaries.
- STRIDE threats, each with a mitigation and the test that verifies it.
- Authentication and authorization model.
- Secrets management; what personal data is stored and why.

## 9. Observability

Logs, metrics, traces, dashboards, and alerts. For each alert: what condition, who responds, and what they do.

## 10. Testing plan

Unit, integration, contract, load, failure injection. What each layer is responsible for catching. Acceptance criteria for launch.

## 11. Rollout and rollback

How it gets deployed; migration plan (expand–contract if the schema changes); feature flags; how to roll back; what would trigger a rollback.

## 12. AI usage plan

Which parts will be delegated to AI tools, which won't (and why), and how AI output will be verified.

## 13. Open questions and risks

What's still undecided, and what could invalidate this design.

## 14. Work plan

Milestones, owners, and dependencies.

## Revisions

| Date | Change | Reason |
|---|---|---|
