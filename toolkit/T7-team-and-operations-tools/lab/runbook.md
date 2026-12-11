# Runbooks: checkout-api

Owner: checkout team · Last reviewed: 2026-10-02 · Synthetic, for the T7 lab.

A **runbook** is a step-by-step guide for responding to a specific alert. Terms: *p99* = the latency 99% of requests beat; *p50* = the median; *p95* = the latency 95% of requests beat; *pod* = one running copy of the service; *incident channel* = a dedicated chat room for one outage.

## Checkout latency high

**Alert:** `CheckoutLatencyHigh`: checkout-api p99 latency > 1500 ms for 5 consecutive minutes. Severity: page (it phones the on-call person).

**What it means for customers:** checkout is slow or failing. People see a spinner after "Pay", and some get "Something went wrong". Every minute costs sales.

### 1. Acknowledge and announce (first 5 minutes)

1. Acknowledge the page, so it stops escalating.
2. Open an incident channel named `#inc-<short-description>`. Post the alert and the dashboard link.
3. Say who is **incident commander (IC)**. Until someone takes over, it's you.
4. If customers are affected, ask someone to take **comms** and post a first status update within 15 minutes, even if it's only "Investigating".

### 2. Check the dashboard

Open the checkout-api dashboard. Answer these, and post the answers in the channel:

- When did p99 cross the threshold? Is p50 also up (everyone is slow), or only p99 (a few requests are very slow)?
- Is the error rate up? Which status codes? (HTTP status codes: 504 = timeouts waiting on something; 500 = our code crashed.)
- Is there a **deploy marker** near the start? A config change? A traffic spike?

### 3. Narrow it down with logs and traces

`jq` filters JSON; `select(...)` keeps matching lines; `sort | uniq -c | sort -rn` counts identical lines, biggest first (see T5). `.ts` is the timestamp.

```bash
# which endpoints are failing, since the alert window started?
jq -r 'select(.status >= 500 and .ts >= "<START>") | .path' app.log.jsonl | sort | uniq -c | sort -rn
# which version and pod are they on?
jq -r 'select(.status >= 500 and .ts >= "<START>") | "\(.version) \(.pod)"' app.log.jsonl | sort | uniq -c
```

Open a trace for one slow request. Look for the widest span, and for many repeated spans (a loop doing I/O).

### 4. Mitigate first, then find the root cause

| If you see | Do this |
|---|---|
| Started within 30 min of a deploy, and errors are on the new version | **Roll back** (re-deploy the previous version). Don't debug forward during an incident. |
| DB (database) connections at the pool maximum (the app keeps a fixed set of open database connections and all are in use), DB CPU normal | The app is holding connections too long (slow queries, or too many per request). Roll back, or reduce traffic. |
| DB CPU high or lock waits high | Page the DB on-call. |
| A dependency (payments-api) is slow | Check its status page and alert its on-call. Consider failing fast. |

To roll back checkout-api (`--to previous` picks the last version; `status` shows what each pod is running):

```bash
deployctl rollback checkout-api --to previous     # one pod at a time, ~1 min per pod
deployctl status checkout-api                      # wait until all pods show the old version
```

After mitigation, watch the dashboard for 10–15 minutes before declaring the incident resolved.

### 5. Close out

- Final status update: what happened, when it started and ended, and what customers should do (usually nothing).
- File follow-up tickets: root-cause fix, test or alert gaps, and anything else you found on the way.
- Pick a postmortem (blameless written review of the incident) owner and a date.

### Known red herrings

- **DB maintenance notices.** Replica drills (practice failovers of the backup database copy) don't affect the primary (the live copy). Check the primary's CPU and lock waits before blaming the database.
- **`unhandled ValueError: invalid seat id`.** About one 500 every few minutes is normal background noise from bad client input. Compare against the hour before the incident.
