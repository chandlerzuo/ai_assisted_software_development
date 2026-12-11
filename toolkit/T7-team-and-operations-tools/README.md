# T7: Team & Operations Tools

> **Slides:** [lecture deck](../../slides/T7-team-and-operations-tools/index.html), with an animated ticket lifecycle, incident timeline, dashboard, log search, and trace waterfall
> **Replaces / compresses:** what new engineers otherwise learn by watching others in their first months on a team: issue trackers, design docs and runbooks, CI dashboards, log/metric/trace UIs, paging, and incident channels.
> **Time:** 90-minute workshop (Semester 2, week 8) + 2–3 hours of practice
> **Prerequisites:** [T5 Command-line power tools](../T5-command-line-power-tools/) (`jq`, `sort | uniq -c`), [19 Reliability & observability](../../modules/19-reliability-and-observability/) (SLOs, logs, metrics, traces as concepts), [20 Delivery & CI/CD](../../modules/20-delivery-ci-cd-and-deployment/)

## Why this matters

Writing code is a small part of an engineer's week. The rest happens in tools around the code: a ticket explains what to build and why; a design doc records what was decided; CI tells you whether the change works; a dashboard tells you whether production is healthy; a page wakes you up when it isn't; an incident channel is where a team works through an outage together.

These tools are where **team communication** happens, and the quality of what you write in them decides how fast problems get solved. A vague bug report costs a teammate an hour. A dashboard you can't read costs ten minutes in the middle of an outage. A status update that guesses wrong costs customers' trust.

AI changes this work in two directions. It's excellent at the tedious parts: summarizing a 300-message incident channel, drafting a ticket from a stack trace, turning notes into a status update. It's also confidently wrong in exactly the places that matter: it will write a summary that blames the wrong system, invent an impact number, or turn "maybe the deploy?" into "root cause: the deploy". And every paste into an AI tool is a chance to leak a token or a customer's data. This module teaches the tools, and how to use AI with them without making things worse.

### Key terms (plain language)

- **Production:** the live system real customers use, as opposed to a test copy on your laptop.
- **Deploy:** copy a new version of the code onto the live servers so customers get it. A **rollback** deploys the previous version again.
- **Service / pod:** a *service* is a program that runs continuously on a server and answers requests from other programs (here, `checkout-api`). A *pod* is one running copy of it; busy services run several copies.
- **Log:** a text file where a program writes one line per event ("request came in, took 80 ms, failed"). **Structured logs** put each line in JSON (a text format of `key: value` pairs, read with `jq` from T5), so tools can filter by field.
- **Metric:** a number measured over time (requests per second, errors per minute), stored so you can graph it.
- **Trace:** the record of one request's journey through the program's steps, with the time each step took.
- **Pull request (PR):** a proposal to merge your code changes into the shared code, which teammates read first (see T2). **Code review** is that reading and commenting.
- **CI (continuous integration):** a robot that automatically builds your code and runs its tests on every change. **CD (continuous delivery/deployment)** extends it to shipping the passing change to users. A **CI pipeline** is the ordered list of automated steps (jobs) it runs.
- **Latency / timeout:** latency is how long a request takes; a timeout is the limit after which the caller gives up and reports an error.
- **HTTP status codes:** the number a server returns with each reply: 200 means success, 4xx means the caller made a mistake, 5xx (500, 504) means the server failed. 504 means "I waited too long on something else".
- **Endpoint:** one address a service answers, such as `POST /v1/holds/{id}/confirm`.
- **Database (DB) and connection pool:** a program that stores data durably. Opening a connection to it is slow, so a service keeps a fixed *pool* of open connections and lends them out; if all are in use, new requests wait.
- **SLO (service level objective):** a target for reliability, such as "99.9% of requests succeed". Module 19 covers it in depth.
- **On-call:** being the person responsible for responding to problems outside working hours this week.
- **Feature flag:** a setting that turns a feature on or off without redeploying.
- **Token / secret:** a string that proves identity (like a password). Anyone who sees it can act as you.

## Learning objectives

After this module, students can:

- **Write** a bug report someone else can reproduce, and a task small and specific enough to finish; use labels, priority, and links between issues and pull requests.
- **Choose** the right document (README, runbook, ADR, design doc), keep it current, and find what you need in other people's.
- **Read** a failed CI run: find the first real error, decide between re-run and fix, and quarantine a flaky test responsibly.
- **Search logs** by narrowing (time window, service, status, field), and **read a metrics graph**: axes, units, percentiles, rates, and deploy markers.
- **Read a trace waterfall** to find where a slow request spends its time.
- **Respond to a page**: acknowledge, open an incident channel, take a role (incident commander, comms), follow the runbook, mitigate before diagnosing.
- **Write status updates** customers can understand, and ask questions in team chat that get answered.
- **Use AI** to summarize and draft, then **verify** every claim against evidence and **redact** before pasting.

## Core concepts

### 1. Issue trackers

An **issue tracker** is a shared to-do list for a team where each piece of work or bug gets a record. GitHub Issues, GitLab, Jira, Linear: the tools differ, but the objects are the same. An **issue** (ticket) has a title, a description, a **state** (open, in progress, in review, done, closed), an **assignee**, **labels** (`bug`, `area:checkout`, `good first issue`), and a **priority**.

**A good bug report** answers five questions, and a teammate can reproduce it without asking you anything:

| Section | Bad | Good |
|---|---|---|
| Title | "Checkout broken" | "Confirm returns 504 for about 1 in 4 requests since the v2.31.0 deploy" |
| Steps to reproduce | (missing) | `POST /v1/holds/{id}/confirm` against a pod running v2.31.0, at normal traffic |
| Expected vs actual | "doesn't work" | Expected 200 in < 300 ms; actual 504 after 3000 ms for 26% of confirms, and seconds-long latency for the rest |
| Evidence | "see logs" | The query you ran and its result; a trace ID; the dashboard panel |
| Scope and impact | (missing) | 182 failed confirms in 31 min; every pod on v2.31.0; v2.30.4 unaffected |

**A well-scoped task** has one outcome, a definition of done, and fits in a few days: not "improve checkout performance" but "Replace the per-seat SELECT in `confirm_hold` with one `WHERE id IN (...)` query; add a test asserting at most 2 queries per confirm."

**Priority vs severity.** Severity is how bad the impact is (S1: outage for everyone … S4: cosmetic). Priority is how soon you'll work on it (P0: now … P3: someday). They usually move together, but a severe bug in a feature nobody uses may be low priority.

**Link everything.** PRs reference the issue (`Fixes #1490` closes it automatically on merge on GitHub and GitLab; a *merge* combines the PR's changes into the main code). Incident follow-ups link to the incident. Design docs link to the tickets that implement them. A reader six months from now should be able to follow the trail from a line of code to why it exists.

### 2. Team documents

| Document | Answers | Lifetime | Example |
|---|---|---|---|
| **README** | What is this, and how do I run it? | As long as the code | Setup, `make test`, where config lives |
| **Runbook** | An alert fired. What do I do, step by step? | Updated after every incident that used it | "Checkout latency high" |
| **ADR** (architecture decision record: a short note recording one design decision and its reasons) | Why did we choose X over Y? | Permanent; superseded, never edited | "ADR-012: Use Postgres advisory locks for seat holds" |
| **Design doc** | What will we build, what are the alternatives, and what are the risks? | Written before building; frozen after | Module 25 covers these in depth |
| **Postmortem** | What happened, why, and what we'll change | Permanent | *Blameless* (focuses on how the system allowed the failure, not who erred); timeline, impact, root cause, follow-ups |

**Keeping docs current.** Put docs next to the code (`docs/`, `README.md`) so a PR can update both together. Add "docs updated?" to your PR template. Put a "last reviewed" date on runbooks. Delete what's wrong: a stale runbook is worse than none, because people trust it at 3 a.m.

### 3. CI dashboards

When a CI run (one execution of the pipeline, made of *jobs*, each a group of steps on a fresh machine) fails (GitHub Actions, GitLab CI, Jenkins, Buildkite are CI products), read it in this order:

1. **Which job failed**, and was it the first failure? Later jobs often fail *because* an earlier one did.
2. **Scroll to the first error**, not the last line. The last lines are usually cleanup or "exit code 1".
3. **Is it your change?** Does `main` pass? Did the same test fail on other people's PRs today?
4. **Re-run or fix?** Re-run only if you have evidence it's flaky (it failed on `main` too, it passes locally, the error is a timeout or network blip). Re-running a real failure until it passes ships the bug.

**Flaky tests** (tests whose result changes between runs with no code change) pass and fail on the same code. They train everyone to ignore red builds. The responsible response: **quarantine** (mark it skipped or move it to a non-blocking job) **and** file a ticket with the failure log and an owner, then fix it within days. Quarantine without a ticket is deletion with extra steps.

### 4. Observability UIs: logs, metrics, traces

Together these are called **observability** (being able to tell what a running system is doing from its outputs). The three signals from Module 19, and the open-source UIs you'll meet:

| Signal | Answers | Open-source tools | Query style |
|---|---|---|---|
| **Metrics** | How much, how fast, how often, over time? | Prometheus (storage and queries), Grafana (dashboards) | PromQL (Prometheus's query language; `rate(...[5m])` means per-second change over 5 minutes): `histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))` |
| **Logs** | What exactly happened to *this* request? | Loki, OpenSearch/Elasticsearch, with Grafana or Kibana | LogQL (Loki's query language; `\| json` parses each line, then the filter keeps matching ones): `{service="checkout-api"} \| json \| status >= 500` |
| **Traces** | Where did the time go across services? | Jaeger, Grafana Tempo, Zipkin (OpenTelemetry is the standard toolkit apps use to emit traces) | By trace ID, or search by service, operation, and duration |

**Reading a metrics graph.** Before interpreting a line, read the **title, the units, the y-axis range, and the time range**. Then ask:

- **Percentile or average?** A *percentile* is the value below which that share of requests fall: p50 (the median) is the typical request; p99 is the slowest 1%. If p99 rises but p50 doesn't, a few requests are very slow. If both rise, everyone is slow.
- **Rate or count?** Errors per second, or error *rate* (errors ÷ requests)? A traffic spike raises the count without changing the rate.
- **What happened at the inflection?** Look for a **deploy marker** (annotation), a config change, or a traffic change at the moment the line bends.
- **Is the axis lying?** An auto-scaled y-axis makes noise look like a spike. A line flat at exactly 3000 ms is a timeout ceiling, not a measurement.

**Searching logs: narrow, don't scroll.** Start with the alert's time window and service, then add one filter at a time and watch the count drop: status ≥ 500 → endpoint → version → message. Every step should be a query you can paste into the ticket. In the lab, 10,921 lines narrow to 255 failures, 182 of them on one endpoint, all on one version.

**Reading a trace waterfall.** (A *waterfall* is the chart of a trace: one horizontal bar per step.) Each bar is a **span** (one unit of work), indented under its parent, positioned by start time, with width equal to its duration. Look for the **widest bar**, for **gaps** (time nobody accounted for), and for **staircases** (many sequential spans doing the same thing, often a loop doing one query per item, the "N+1" pattern).

### 5. Alerts, paging, and on-call

- An **alert** is a rule on a metric (`p99 > 1500 ms for 5 min`, where p99 is the latency that 99% of requests beat). Good alerts fire on **symptoms users feel** (latency, errors), not on causes (CPU), and each one links to a **runbook**.
- A **page** is an alert routed to a person's phone by an on-call tool (PagerDuty, Opsgenie, Grafana OnCall). The on-call person **acknowledges** it, which stops the paging and tells everyone a human is on it.
- **Escalation** (passing the problem up the chain): if nobody acknowledges within N minutes, the tool pages the secondary, then the manager. In the lab, the primary missed the page and it escalated after 5 minutes: that's a finding for the postmortem, not a blame item.
- **Alert fatigue** is the main failure mode: if pages are often false or unactionable, people stop responding to them. Every page should be urgent, real, and actionable. Everything else is a ticket or a dashboard.

### 6. Incident channels and status updates

An **incident** is an unplanned problem in production that harms users and needs a coordinated response. When one starts:

1. **Acknowledge** the page.
2. **Open a channel** (`#inc-checkout-latency`), and post the alert and the dashboard link.
3. **Assign roles**: an **incident commander** (IC) coordinates and decides; **comms** writes status updates; others investigate. On a small team one person may hold two roles, but say so explicitly.
4. **Mitigate first** (reduce customer harm, even without understanding the cause). Roll back, fail over, or turn off a feature flag. Find the root cause after customers are okay.
5. **Post status updates** on a schedule (every 15–30 minutes), each with what's known, what's being done, and when the next update comes.
6. **Write it down as you go.** Timestamps of decisions ("14:27 decided to roll back") make the postmortem possible.

**Status updates for customers** use plain language and only confirmed facts, contain no internal names and no blame, and always say when the next update is. "We're investigating elevated errors at checkout. Some payments may fail; you won't be charged twice. Next update by 14:45 UTC." is better than "checkout-api pods are hitting pool exhaustion, possibly due to the DB drill."

### 7. Chat etiquette and asking good questions

- **Don't ask to ask.** Not "Anyone know about checkout?", but the question itself, with context.
- **A good question** says what you're trying to do, what you tried, what happened (exact error, link to logs or CI run), and what you expected.
- **Threads** (replies grouped under one message) for discussions; **channels** for things many people need. During an incident, keep the incident channel for the incident.
- **Never paste secrets or customer data** into chat, even "just this once". Channels are archived, searchable, and often exported to other tools. If it happens, say so, delete the message, and rotate the secret: it's already been seen.

### 8. Using AI with team tools

| Good uses | Risks | Mitigation |
|---|---|---|
| Summarize a long incident channel or thread | **Hallucinated or overconfident summaries**: blaming the loudest theory, inventing numbers, turning "maybe" into "root cause" | Ask it to quote sources and mark uncertainty; check every claim against evidence |
| Draft a ticket from a stack trace or chat | Missing repro steps; plausible but wrong scope | Use a template; you own the final text |
| Draft status updates | Leaking internal details; sounding certain too early | Rules in the prompt; a human approves every public post |
| Explain an unfamiliar dashboard or query language | Invented metric names or query functions | Run the query; check the docs |
| Write log/metric queries | Subtly wrong filters (time zones, `>=` vs `>`) | Check the count makes sense; test against a known case |
| Any of the above | **Pasting sensitive data**: tokens, customer emails, internal hostnames, unreleased plans | Use only approved tools; **redact first**; scan before pasting |

## What we skip (and why)

- **Administering these tools** (setting up Jira workflows, Prometheus storage, PagerDuty schedules). You'll be a user long before you're an admin.
- **Writing PromQL/LogQL in depth.** We read queries and write simple ones. The narrowing habit transfers to every query language.
- **Agile ceremony** (story points, sprint planning, velocity charts). Teams vary widely; the durable skill is writing a clear, scoped ticket.
- **Postmortem facilitation.** [Module 19](../../modules/19-reliability-and-observability/) and [Module 27](../../modules/27-professional-practice/) cover blameless postmortems and incident leadership in more depth.

## How AI gets this wrong

| Failure | Example | Detect / prevent |
|---|---|---|
| **Hallucinated root cause** | "The incident was caused by the database failover drill" (the loudest theory in the channel) | Check each claim against logs, metrics, and traces; ask for quotes |
| **Invented numbers** | "About 500 customers were affected" when nobody counted | Compute it yourself; the model should say "not stated" |
| **Wrong times** | Uses when someone *said* "mitigated" (14:36), not when metrics recovered (14:33) | Times come from data, not chat |
| **Dropped threads** | The summary omits the token leak found at 14:41 | Diff the summary against the follow-up list |
| **Leaking sensitive data** | You paste the raw channel, token and email included, into an unapproved tool | Redact; scan; use approved tools only |
| **Over-certain status updates** | "Root cause identified: database" posted publicly at 14:22 | Only confirmed facts go public |
| **Vague generated tickets** | "Investigate checkout slowness" with no repro or evidence | Ticket template; you own the final version |
| **Plausible but wrong queries** | Filters on a field that doesn't exist, which silently matches nothing | Check that the count is non-zero and sensible |

## Labs (open-source LLM)

### Lab T7.1: Work a mock incident

- **Goal:** Triage a realistic (synthetic) incident from raw artifacts, then write the ticket and status updates.
- **Setup:** [`lab/make_incident.py`](lab/make_incident.py) generates `incident/`: an alert with pager events, a dashboard (self-contained HTML/SVG), about 11,000 structured logs, per-minute metrics, two traces, the runbook, and an exported incident channel. [`lab/check_incident.py`](lab/check_incident.py) checks 12 facts against the data and scans your writing for tokens and emails.
- **Steps:** follow [`lab/TASKS.md`](lab/TASKS.md). Part 1: triage with the dashboard, log queries, and traces, and record 12 facts. Part 2: write the bug ticket, a separate security ticket, and three status updates; scan them. Part 3: redact the channel, have the model summarize it and draft a ticket, and fact-check every claim.
- **What to look for:** a red herring (the DB drill), a gap between "said mitigated" and "metrics recovered", a slow acknowledgment, and a second, quieter problem in the logs.
- **Deliverable:** `my_facts.txt` (12/12), queries, tickets, status updates, scan output, and the AI fact-check.

### Lab T7.2: Tickets and docs for your project

- **Goal:** Practice the writing on a real codebase.
- **Steps:** in your P2 repo, (1) file three issues from real problems you know about: a bug report with repro steps, a well-scoped task, and a "good first issue" for a classmate; (2) write one ADR for a decision you already made (database, framework, auth approach), with the alternatives you rejected; (3) write a runbook for the most likely failure of your service. Ask your model to draft the runbook too, and compare.
- **Deliverable:** links to the issues, the ADR, both runbooks, and a list of what the AI's runbook got wrong or left out.

### Lab T7.3: Read a red CI run

- **Goal:** Diagnose CI failures without guessing.
- **Steps:** your instructor provides three failed CI logs (a real test failure, a flaky timeout, and a failure caused by an earlier job). For each, find the first real error, decide re-run vs fix with evidence, and write the PR comment or flaky-test ticket you'd post. Then ask the model to diagnose each from the raw log and compare.
- **Deliverable:** three diagnoses, three comments or tickets, and the comparison.

## Review checklist

- [ ] Can someone who wasn't there reproduce the bug from the ticket alone?
- [ ] Does the ticket have evidence (queries, trace IDs, panels) rather than "see logs"?
- [ ] Is every number and time in the ticket or summary computed from data, not taken from chat?
- [ ] Is the task scoped to one outcome, with a definition of done?
- [ ] Are the PR, the issue, and the incident linked to each other?
- [ ] Do status updates use plain language, confirmed facts only, no internal names, and a next-update time?
- [ ] Is a flaky-test quarantine paired with a ticket and an owner?
- [ ] Was every paste into chat or an AI tool **redacted**, and into an **approved** tool?
- [ ] Does every AI-written summary claim trace back to a message, log line, or metric?
- [ ] Did the runbook get updated after this incident?

## Exercises

1. Rewrite this bug report so it's actionable: "Search is slow sometimes. Please fix."
2. A graph of p99 latency jumps from 200 ms to 3000 ms and stays perfectly flat at 3000. What does the flat line most likely mean?
3. p99 doubled but p50 is unchanged. What does that tell you about who is affected? What if both doubled?
4. Error *count* tripled during a marketing campaign, but error *rate* didn't change. Is something broken?
5. A trace shows 40 nearly identical 15 ms `SELECT` spans in a row. What's the likely bug, and what's the fix?
6. CI failed on your PR in `test_payment_timeout`, which also failed twice on `main` this week. What do you do, and what do you file?
7. Write the first status update for an incident where image uploads have been failing for 10 minutes and you don't know why yet.
8. Your teammate pastes a log line containing `Authorization: Bearer …` into the team channel. List what you do, in order.
9. ★ Your model's incident summary says "Root cause: database failover. Impact: ~500 users." List the questions you'd ask before accepting either claim, and where you'd look for each answer.
10. ★ Design an alert for checkout that would have fired earlier than `p99 > 1500 ms for 5 min` without paging people for noise. What are the trade-offs?

## Key takeaways

- The tools around the code are where a team communicates. Clear tickets, current docs, and good questions save hours.
- A bug report someone else can reproduce, with evidence, beats a long description.
- Read graphs carefully: units, percentiles, rate vs count, deploy markers, ceilings.
- Search logs by narrowing one filter at a time; read traces for the widest bar and the staircase.
- In an incident: acknowledge, open a channel, assign roles, mitigate first, update on a schedule, write down decisions.
- AI is a fast drafter and an unreliable witness. Verify every claim, compute every number, and redact before you paste.

## Further reading

- [Google SRE Book: Managing Incidents](https://sre.google/sre-book/managing-incidents/) and [Postmortem Culture](https://sre.google/sre-book/postmortem-culture/)
- [PagerDuty Incident Response documentation](https://response.pagerduty.com/) (open-source process guide)
- [Grafana documentation: dashboards and annotations](https://grafana.com/docs/grafana/latest/dashboards/)
- [Prometheus: Querying basics](https://prometheus.io/docs/prometheus/latest/querying/basics/)
- [Jaeger documentation](https://www.jaegertracing.io/docs/) and [OpenTelemetry concepts](https://opentelemetry.io/docs/concepts/)
- Michael Nygard, [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) (the original ADR post)
- Simon Tatham, [How to Report Bugs Effectively](https://www.chiark.greenend.org.uk/~sgtatham/bugs.html)
