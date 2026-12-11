# Module 19: Reliability & Observability

> **Slides:** [lecture deck](../../slides/19-reliability-and-observability/index.html), with animated visualizations and demos
> **Replaces / compresses:** Material from Site Reliability Engineering practice that most CS degrees don't teach at all, plus the error-handling and fault-tolerance parts of Distributed Systems and Software Engineering courses.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 10 Operating systems, 11 Concurrency, 12 Networking & the web, 16 API design & contracts. A working P2 service.

## Why this matters

Your P2 ticketing service works on your laptop. Now imagine it in production (running live for real users, as opposed to on your own computer) on the morning a popular concert goes on sale. The payment provider slows from 200 ms to 20 seconds per call. Every request thread (one independent line of execution handling one request; Module 11) ends up waiting on it. New requests queue (wait in line) behind them, the load balancer (a machine that spreads incoming requests across several copies of the service) marks the service unhealthy, and users hit "retry," which doubles the traffic. Nothing in your code is *wrong* in the usual sense, but the system is down. When your manager asks "what happened and when did it start?", you have no logs (a written record of what the program did) with request IDs, no latency graphs (latency is how long a request takes), and no alerts (automatic notifications when something looks wrong). You find out from social media.

Reliability is about how software behaves when the world misbehaves: slow dependencies, crashed machines, full disks, bad deploys, traffic spikes. Observability is your ability to *see* what the system is doing from the outside, so that you can tell it's broken and find out why. These are some of the most important skills for an entry-level engineer, because new-grad engineers usually join an on-call rotation (a schedule in which engineers take turns being the one who responds when the service breaks) within months.

AI tools are particularly weak here. Generated code typically calls dependencies (other services or systems your code relies on) with no timeout (a limit on how long to wait for a reply), retries in a tight loop (immediately and repeatedly, with no pause), swallows exceptions (errors) with `except: pass` (Python for "ignore any error"), and logs with `print` (plain text output). These choices look fine in a demo and cause outages in production. You need to know the correct patterns well enough to demand them.

## Learning objectives

After this module, students can:

- **Define** SLIs, SLOs, and error budgets (all defined in Section 1) for a service, and **compute** allowed downtime from an availability target.
- **Explain** common failure modes (crash, hang, slowness, overload, partial failure, cascading failure) and the patterns that contain them.
- **Specify** correct timeouts, retries with exponential backoff and jitter, and idempotency for calls to dependencies.
- **Instrument** (add measurement code to) a service with structured logs, metrics (RED/USE), and distributed traces (all defined in Section 5), and **choose** which signal answers a given question.
- **Design** actionable alerts based on symptoms and SLO burn rate rather than causes.
- **Run** a basic incident response (the organized effort to stop and fix a live problem) and **write** a blameless postmortem (a written review of what went wrong, without blaming individuals).
- **Review** AI-generated code for missing timeouts, unsafe retries, swallowed errors, and unhelpful logging.

## Core concepts

### 1. What "reliable" means: SLIs, SLOs, error budgets

"The service should be reliable" isn't a requirement. Make it measurable:

- **SLI (Service Level Indicator):** a measured quantity that reflects user experience. Usually a ratio of good events to total events.
  - *Availability* (the fraction of time the service works) *SLI:* fraction of requests that succeed (not 5xx: an HTTP status code starting with 5 means the server failed; Module 12).
  - *Latency SLI:* fraction of requests served faster than a threshold (e.g., < 300 ms).
- **SLO (Service Level Objective):** a target for an SLI over a window. "99.9% of booking requests succeed, measured over 28 days."
- **SLA (Service Level Agreement):** a *contract* with consequences (refunds) if missed. SLAs are looser than internal SLOs. ("Service" here just means a running program that others depend on.)
- **Error budget:** `1 − SLO`. With a 99.9% SLO, 0.1% of requests may fail. The budget is a tool for decisions: if you've spent it, slow down feature launches and fix reliability; if there's plenty left, you can take more risk.

The "nines" table (99.9% is "three nines") uses only multiplication, but every engineer should be able to produce it from memory:

| Availability | Downtime per 30 days | Per year |
|---|---|---|
| 99% | 7.2 hours | 3.65 days |
| 99.9% | 43.2 minutes | 8.8 hours |
| 99.99% | 4.3 minutes | 53 minutes |
| 99.999% | 26 seconds | 5.3 minutes |

Two math facts matter in design:

- **Serial dependencies multiply.** If your service needs the database (99.95%) *and* the payment API (99.9%) *and* itself (99.95%) for every request, the best you can do is about 0.9995 × 0.999 × 0.9995 ≈ 99.8%. Adding a hard dependency can only lower availability.
- **Redundancy helps when failures are independent.** Two replicas (identical running copies) that are each up 99% give 1 − 0.01² = 99.99% *if* their failures are independent. Shared failure causes (same server rack, same bad deploy (release of new code), same config (settings file)) break that assumption, which is why correlated failures matter more than component reliability.

**Latency: use percentiles, not averages.** If 99 requests take 50 ms and one takes 5 s, the mean is ~100 ms, which describes nobody's experience. Report p50 (median: half of requests are faster), p95 (95% are faster), p99, and p99.9 (percentiles). At scale, tail latency *is* user experience: a page that makes 50 backend calls will hit the p98 of at least one call on most loads (1 − 0.98⁵⁰ ≈ 64%).

### 2. How systems fail

| Failure | Description | Example |
|---|---|---|
| Crash | Process (a running program; Module 10) dies | Out-of-memory kill (the operating system stops a program that uses too much memory), unhandled exception |
| Hang | Process alive but making no progress | Deadlock (two tasks each waiting for the other; Module 11); waiting on a socket (a network connection) with no timeout |
| Slowness (gray failure) | Works, but too slowly | Dependency degraded; GC pauses (the memory cleaner briefly freezes the program; Module 09); a disk filling up |
| Overload | More work than capacity | Ticket on-sale traffic spike |
| Partial failure | Some operations succeed, some fail | One of three database replicas (copies kept in sync) has a bad disk |
| Cascading failure | One failure causes others | Slow payments → thread exhaustion → health checks (see Section 3) fail → load shifts to other nodes (machines) → they overload too |
| Bad change | A deploy or config change breaks things | Most production incidents begin with a change |

Slowness is usually more dangerous than crashing. A crashed server is quickly detected and removed; a slow one keeps accepting work and ties up resources across the system.

### 3. Patterns that contain failure

**Timeouts: every network call needs one.** Without a timeout, a slow dependency makes *your* service hang. Many popular clients (libraries that call other services) default to *no* timeout (Python's `requests` library, for instance). Choose a timeout from the dependency's measured latency (somewhat above its p99.9) and from your own latency budget: if your endpoint promises 1 s, you can't spend 5 s waiting on one call.

In the examples, `timeout=(1.0, 3.0)` means: give up connecting after 1 second and give up waiting for the reply after 3 more.

```python
# AI default: no timeout. Hangs forever if the server stops responding.
resp = requests.post(PAYMENT_URL, json=payload)

# Better: connect timeout and read timeout
resp = requests.post(PAYMENT_URL, json=payload, timeout=(1.0, 3.0))
```

**Retries: only for transient errors, with backoff and jitter, and only when safe.**

- Retry only on errors that might succeed next time: connection errors, timeouts, 429, 503. Never retry a 400 (your request is wrong) or a 401 (not logged in). (429 means "too many requests"; 503 means "temporarily unavailable".)
- Retry only **idempotent** operations, or make them idempotent with an idempotency key (Module 16). Retrying a non-idempotent "charge card" call after a timeout can charge twice, because the timeout doesn't tell you whether the first call succeeded.
- Use **exponential backoff** (wait 100 ms, 200 ms, 400 ms, …) so you don't hammer a struggling service, and **jitter** (randomize the wait) so a thousand clients don't all retry at the same instant (the "thundering herd"). Backoff means waiting longer after each failure.
- **Cap** attempts (e.g., 3) and total time.
- Retry at **one** layer. If the browser, the API gateway (the front door that routes requests to services), your service, and your client library each retry 3 times, one failure can turn into 3⁴ = 81 calls downstream.

In the code below, `2 ** attempt` is 2 raised to the power `attempt` (1, 2, 4, ...), and `random.uniform(0, x)` picks a random number between 0 and x.

```python
import random, time

def call_with_retries(fn, attempts=3, base=0.1, cap=2.0):
    for attempt in range(attempts):
        try:
            return fn()
        except TransientError:
            if attempt == attempts - 1:
                raise
            # "full jitter": sleep a random amount up to the exponential bound
            time.sleep(random.uniform(0, min(cap, base * 2 ** attempt)))
```

**Circuit breakers.** If a dependency keeps failing, stop calling it for a while (the circuit is "open"), fail fast, and periodically let a test request through ("half-open"). This protects both you and the struggling dependency.

**Bulkheads** (named after the watertight compartments in a ship). Isolate resources so one slow dependency can't consume all of them, e.g., a separate, bounded connection pool (a fixed set of reusable connections) for the payment provider.

**Load shedding and backpressure** (pushing back on senders when you are full). When overloaded, it's better to reject some requests quickly (HTTP 503 or 429) than to accept all of them and serve none in time. Bounded queues (waiting lines with a maximum length) are the basic tool. An unbounded queue just converts overload into unbounded latency and, eventually, running out of memory (the program crashes).

**Graceful degradation.** Decide in advance what to turn off under stress. If the recommendations service is down, show the event page without recommendations rather than an error page.

**Health checks** (a URL or command that the platform calls regularly to ask "are you okay?"). Distinguish *liveness* ("the process is running; restart me if not") from *readiness* ("I can serve traffic right now; send me requests"). A readiness check that calls every dependency can take your whole fleet (all running copies) out of rotation (removed from the set receiving traffic) when one non-critical dependency hiccups.

### 4. Error handling in code

- **Fail loudly at the boundary of what you understand.** Catch exceptions you can actually handle; let others propagate (pass upward) to a top-level handler that logs them and returns a 500 (the HTTP code for server error).
- **Never swallow errors.** `except Exception: pass` turns a visible failure into silent data corruption.
- **Preserve context.** Re-raise with the cause (`raise BookingError(...) from e`) so the stack trace (the list of function calls leading to the error) shows the original problem.
- **Distinguish caller errors (4xx) from server errors (5xx).** Only 5xx should count against your availability SLI.

### 5. Observability: logs, metrics, traces

Monitoring (watching known indicators) tells you *whether* something is wrong; observability lets you ask *why* without shipping (releasing) new code. The three main signals:

| Signal | What it is | Good for | Cost |
|---|---|---|---|
| **Logs** | Timestamped records of discrete events | Details of a specific request or error | High volume; expensive to store and search |
| **Metrics** | Numeric time series (numbers recorded over time: counters only go up, gauges go up and down, histograms count values in ranges) | Dashboards, alerts, trends, SLOs | Cheap; aggregated, so detail is lost |
| **Traces** | The path of one request across services, as a tree of timed *spans* (one span per step, such as a database call) | Finding *where* time goes in a distributed request | Moderate; usually sampled (only a fraction of requests are recorded) |

**Structured logging.** Log machine-parseable key-value pairs (usually JSON, a text format of named fields), not free-form sentences. Always include a **request/correlation ID** so you can find every line for one request across services.

```python
# Hard to search, missing context
print("booking failed")

# Structured: searchable, aggregatable, correlatable
log.error("booking_failed", extra={
    "request_id": req_id, "event_id": event_id, "user_id": user_id,
    "seats": len(seat_ids), "reason": "payment_timeout", "duration_ms": 3012,
})
```

Use levels deliberately (DEBUG, INFO, WARNING, ERROR: the severity labels on each log line, from most chatty to most serious). Never log secrets, passwords, tokens, or full personal data (Module 18).

**Metrics.** Two standard sets:

- **RED** for request-driven services: **R**ate (requests/s), **E**rrors (failed requests/s), **D**uration (latency distribution).
- **USE** for resources: **U**tilization, **S**aturation (queue length), **E**rrors.

Record latency as a **histogram** (counts of how many requests fell in each time range) so you can compute percentiles. You can't average percentiles across servers, but you can merge histograms. Be careful with **cardinality**: the number of distinct label values; a metric labeled by `user_id` creates one time series per user and can bring down a metrics system. Label by low-cardinality dimensions like endpoint and status code.

**Tracing.** A trace ID is created at the edge (where the request first enters your system) and propagated (passed along) in headers (labeled metadata lines on a request; the W3C `traceparent` standard) to every downstream call. Each service records spans. The resulting waterfall shows that, say, 2.8 s of a 3 s request was spent waiting on the payment provider. **OpenTelemetry** is the vendor-neutral (works with any monitoring product) standard for emitting all three signals.

### 6. Alerting

An **alert** is an automatic notification (a "page", sent to the on-call engineer's phone) when a measured signal crosses a threshold. Every alert should be **urgent, actionable, and user-impacting**. If the on-call engineer can't do anything about it, it shouldn't page them.

- **Alert on symptoms, not causes.** Page (notify urgently) on "error rate above SLO" or "p99 latency above threshold," not "CPU at 80%." High CPU that doesn't hurt users isn't an emergency. Causes are for dashboards (screens of live graphs) and debugging.
- **Burn-rate alerts.** Instead of alerting on any error, alert when you are consuming the error budget too fast. A burn rate of 14.4 sustained for one hour spends 2% of a 30-day budget, which is fast enough to wake someone up. A slower burn can open a ticket instead of paging.
- **Avoid alert fatigue.** Noisy alerts train people to ignore pages. Delete or fix any alert that fires without requiring action.
- **Every page has a runbook** (a step-by-step guide for responding to a specific alert): what this alert means, how to check impact, and the first mitigation steps.

### 7. Incidents and postmortems

When things break, the priority is **mitigate first, then diagnose.** Roll back the deploy (return to the previous version), fail over (switch to a backup), or shed load (drop some requests) to stop the user impact, then find the root cause.

Basic incident roles (even on a small team): an **incident commander** who coordinates and makes decisions, someone who **communicates** status, and people **doing the work**. Keep a timestamped log in a shared channel.

A **blameless postmortem** follows every significant incident:

1. Summary and impact (who was affected, for how long, how badly, how much error budget was consumed)
2. Timeline (detection, escalation, mitigation, resolution)
3. Root cause and contributing factors (use "five whys": ask "why?" repeatedly to dig past the surface cause, and expect more than one cause)
4. What went well, what went poorly, where we got lucky
5. Action items, each with an owner and a due date, focused on *systems* (better alerts, safer deploys, guardrails), not on "be more careful"

"Blameless" doesn't mean nobody is responsible. It means assuming people acted reasonably given what they knew, and fixing the system that let a reasonable action cause an outage.

## What we skip (and why)

- **Formal reliability engineering math** (Markov availability models, MTBF distributions: mean time between failures). The multiplication rules above cover most practical reasoning.
- **Vendor-specific monitoring products** in depth. Tools change; RED/USE, SLOs, and OpenTelemetry concepts transfer.
- **Large-scale chaos engineering platforms** (tools that break production on purpose to test resilience). We do simple failure injection (deliberately breaking things to see what happens) here and in P3; the concepts scale.
- **Capacity planning models in detail.** Module 25 covers back-of-envelope estimation, which is what entry-level engineers need.

## How AI gets this wrong

| Failure mode | What it looks like | Why it happens | Detect / prevent |
|---|---|---|---|
| No timeouts | `requests.get(url)`, DB (database) clients with default infinite waits | Defaults in examples | Review checklist; lint rules; spec says "every outbound call has a timeout of X" |
| Naive retries | `while True: try ... except: continue` (loop forever, ignoring all errors); retries on 400s; no backoff or jitter | Simplest code that "handles" errors | Require a shared retry helper with a cap, backoff, jitter, and a retryable-error list |
| Retrying non-idempotent calls | Retry around "charge card" | Doesn't reason about side effects | Ask "what if the first call succeeded?"; require idempotency keys |
| Swallowed exceptions | `except Exception: pass` or `return None` | Makes the demo stop crashing | Treat as blocking review comment |
| Print-statement logging | `print(f"error {e}")` with no context or request ID | Tutorials | Require structured logger with request ID |
| Logging sensitive data | Logging full request bodies, including passwords or tokens | "Helpful" debugging | Redaction; review log lines |
| High-cardinality metrics | Labels with user IDs or raw URLs | Doesn't know metrics-system costs | Review label sets |
| Cause-based alerts | "Alert if CPU > 70%" | Common in old blog posts | Ask "what user impact does this indicate?" |
| Deep health checks | Readiness probe (the check that asks "can you take traffic?") calls every dependency | Seems thorough | Separate liveness/readiness; include only critical deps |
| Unbounded queues and pools | `queue.Queue()` (a Python waiting line) with no maxsize; unlimited thread creation | Works under test load | Load test (simulate heavy traffic; Module 21); require explicit bounds |

## Labs (open-source LLM)

### Lab 19.1: Instrument P2

- **Goal:** Add structured logging, RED metrics, and tracing to your P2 service, and build a dashboard that answers "is it healthy?"
- **Setup:** Aider with a 14B+ model if possible. Your P2 repo. Optionally run Prometheus (collects and stores metrics) and Grafana (draws dashboards) (or Jaeger for traces) locally via Docker Compose (a tool that starts several containers from one config file; Module T6), with every port bound to `127.0.0.1` (only this computer can connect; `"127.0.0.1:9090:9090"`).
- **Steps:**
  1. Write the spec yourself first. Example: *"Every request gets a request ID (accept an incoming `X-Request-ID` header (a custom metadata line) if present, otherwise generate one) and returns it in the response. All logs are JSON with fields `ts, level, msg, request_id, route, status, duration_ms`. Never log request bodies or the `Authorization` header. Expose Prometheus metrics at `/metrics` (a URL that Prometheus reads regularly): a counter `http_requests_total{route,method,status}` and a histogram `http_request_duration_seconds{route,method}`. Route labels use the route template (`/events/{id}`, with a placeholder), never the raw path (`/events/123`)."*
  2. Give the agent that spec and let it implement. Review the diff against the spec line by line.
  3. Generate traffic (a simple loop of `curl` requests, where `curl` is a terminal command that sends a web request, including some bad ones that return 4xx). Check that the request ID shows up in both the response and the logs, and that the metric labels use templates.
  4. Ask the agent (the AI coding assistant) to add OpenTelemetry tracing for incoming requests and database calls. View one trace.
  5. Build (or describe, if not running Grafana) three panels: request rate, error ratio, and p50/p95/p99 latency per route.
- **What to look for:** Agents often label metrics with the raw path (`/events/123`, so cardinality explodes), log the whole request including auth headers, or forget to propagate the request ID into background tasks.
- **Deliverable:** Spec, diff review notes, sample log lines, a screenshot or description of the dashboard, and a list of spec violations you caught.

### Lab 19.2: Timeouts, retries, and a misbehaving dependency

- **Goal:** Watch a slow dependency take down your service, then fix it with timeouts, bounded retries with jitter, and a fallback.
- **Setup:** A tiny fake "payment provider" server (ask the AI to write one, about 30 lines) on `127.0.0.1:9100` (this computer, port 9100), with a configurable delay and error rate. P2's spec treats confirmation as instantly paid, so for this lab you extend `POST /v1/holds/{id}/confirm` (the endpoint, i.e. URL, that finalizes a held seat reservation) to call the fake provider before creating the booking. Labs 21.2 and 21.3 reuse this provider.
- **Steps:**
  1. Ask the agent to integrate the fake provider into checkout with *no further guidance*. Inspect what it produced: timeouts? retries? idempotency?
  2. Set the provider delay to 30 s. Fire 50 concurrent checkout requests (e.g., with `xargs -P`, a terminal command that runs many copies of a command in parallel, or a small script). What happens to *other* endpoints, like `GET /events`? Record latencies.
  3. Write a precise spec for the fix: connect and read timeouts; at most 2 retries on connection errors, timeouts, and 503 only; full-jitter exponential backoff; an idempotency key on every payment call; a clear 503 to the client when payment is unavailable.
  4. Have the agent implement it. Write tests with the fake provider set to (a) always slow, (b) fail once then succeed, (c) return 400. Assert the number of calls the provider received in each case.
  5. Rerun step 2. Compare.
  6. ★ Add a simple circuit breaker and show that, once it's open, requests fail fast without touching the provider.
- **What to look for:** The first AI version usually has no timeout. When asked for retries, models often retry on all exceptions (including 400s), forget jitter, or retry without an idempotency key.
- **Deliverable:** Before/after latency measurements, your spec, the tests, and a paragraph on what the provider-call counts showed.

### Lab 19.3: SLOs, alerts, and a mock incident

- **Goal:** Define SLOs for P2, write alerts, run a timed incident drill, and write a postmortem.
- **Setup:** Any chat model; your instrumented P2 from Lab 19.1. Work in pairs.
- **Steps:**
  1. Define two SLOs for P2 (availability and latency for the booking endpoint). Compute the monthly error budget (the number of requests allowed to fail) in requests, assuming 1 million booking requests a month.
  2. Write alert rules: one fast-burn page and one slow-burn ticket. Ask the model to critique them, then check its suggestions against §6.
  3. **Drill:** your partner secretly breaks your running service in one of several ways (introduce a slow query (a database command that takes too long), inject errors into 10% of requests, fill the disk of the database container (an isolated runtime environment; Module T6), deploy a config with a wrong DB password). You have 20 minutes, using only your dashboards, logs, and traces, to detect, mitigate, and diagnose. Your partner keeps a timeline.
  4. Write a blameless postmortem using the template in §7. Ask the model to review it for blame language and for action items that are vague ("be more careful").
- **What to look for:** How long detection takes, which signal actually led you to the cause, and which signal you wished you had.
- **Deliverable:** SLO doc, alert rules, the drill timeline, and the postmortem.

## Review checklist

- [ ] Every outbound network call (HTTP, DB, cache, queue) has an explicit timeout, and the timeouts fit within the caller's own latency budget.
- [ ] Retries: only on transient errors, capped, exponential backoff with jitter, at a single layer, and only for idempotent operations or with idempotency keys.
- [ ] No swallowed exceptions; errors keep their cause; 4xx and 5xx are distinguished correctly.
- [ ] Queues, pools, and concurrency limits are bounded, and there's a defined behavior when they're full.
- [ ] Logs are structured, include a request ID, use appropriate levels, and contain no secrets or unnecessary personal data.
- [ ] Metrics cover RED for each endpoint; latency uses histograms; labels have low cardinality.
- [ ] Trace context is propagated to downstream calls and background work.
- [ ] Liveness and readiness are separate; readiness checks only critical dependencies.
- [ ] New alerts are symptom-based, actionable, and linked to a runbook.
- [ ] For a new dependency: what happens to *our* users when it's slow or down?

## Exercises

1. **Nines.** Your SLO is 99.95% over 30 days. How many minutes of full outage does that allow? If you serve 2,000 requests/s at a steady rate, how many failed requests does it allow?
2. **Dependency math.** A request path requires an auth service (99.95%), the API (99.9%), and the database (99.99%), all independent. What's the best possible availability? Which component would you improve first, and why?
3. **Percentiles.** Given this list of 20 latencies (ms) — 12, 15, 11, 14, 13, 900, 16, 12, 14, 13, 15, 11, 1200, 14, 12, 13, 15, 14, 12, 13 — compute the mean, the p50, and the p95 (nearest-rank). Which number would you put on a dashboard, and why?
4. **Find the bugs.** Identify at least four reliability problems:
   ```python
   def checkout(order):
       while True:
           try:
               r = requests.post(PAY_URL, json={"amount": order.total})
               return r.json()
           except Exception as e:
               print("retrying", e)
   ```
5. **Retry amplification.** A request passes through a gateway, service A, and service B to a database. Each layer retries up to 3 times (4 attempts total). If the database is down, how many database calls does one user request generate? Propose a fix.
6. **Choose the signal.** For each question, say whether you'd reach first for logs, metrics, or traces: (a) Is error rate higher than yesterday? (b) Why did request `abc123` fail? (c) Which downstream call makes checkout slow? (d) Has p99 latency changed since the deploy?
7. **Good alert or bad alert?** Classify and fix: (a) "CPU > 80% for 5 min"; (b) "Booking success ratio < 99% over 5 min and over 1 h"; (c) "Any ERROR log line"; (d) "Disk 95% full on the database host."
8. ★ **Burn rate.** With a 99.9% 30-day SLO, what error rate corresponds to a burn rate of 14.4? How much budget is spent if it lasts 1 hour? 6 hours?
9. ★ **Postmortem critique.** Rewrite this action-item list to be blameless and systemic: "1. Alex should test more carefully. 2. Don't deploy on Fridays. 3. Be careful with the config file."

## Key takeaways

- Reliability has to be measured: SLIs and SLOs define it; error budgets turn it into decisions.
- Slow is worse than down. Timeouts on every network call are non-negotiable.
- Retries can cure transient errors or cause outages. Use backoff, jitter, caps, a single layer, and idempotency.
- Bound everything: queues, pools, concurrency. Prefer rejecting work quickly to accepting work you can't finish.
- Structured logs with request IDs, RED metrics with histograms, and traces make problems diagnosable.
- Page on user-visible symptoms; every page needs an action and a runbook.
- In incidents, mitigate first. Afterwards, write a blameless postmortem that fixes systems, not people.

## Further reading

- Beyer, Jones, Petoff, Murphy (eds.), *Site Reliability Engineering* (Google, 2016), free at <https://sre.google/books/>, especially chapters on SLOs, monitoring distributed systems, and handling overload. Also *The Site Reliability Workbook*, the chapter "Alerting on SLOs."
- Marc Brooker, "Timeouts, retries, and backoff with jitter," Amazon Builders' Library: <https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/>
- Michael Nygard, *Release It!*, 2nd ed. (Pragmatic Bookshelf, 2018): stability patterns and antipatterns.
- OpenTelemetry documentation: <https://opentelemetry.io/docs/>
- Charity Majors, Liz Fong-Jones, George Miranda, *Observability Engineering* (O'Reilly, 2022).
- Dean & Barroso, "The Tail at Scale," *Communications of the ACM*, 2013.
