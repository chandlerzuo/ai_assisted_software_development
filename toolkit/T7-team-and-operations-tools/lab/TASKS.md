# T7 Lab: Work a (mock) incident

You're the secondary on-call (the backup person who gets paged if the primary doesn't respond) for **checkout-api**, the service (a program that runs continuously and answers requests from other programs) behind the "Pay" button of a ticketing site. At 14:08 UTC a page (an automatic phone alert to the on-call person) fired. UTC is the single world-wide time zone engineers use so timestamps agree. You have the same artifacts a real responder would: the alert, the dashboard, the logs, two traces, the runbook, and the incident channel. Everything is synthetic.

Commands below run in a terminal (see T5). `cd` changes into a folder; `python3 file.py` runs a Python script; `open` shows a file in its default app.

```bash
cd lab
python3 make_incident.py            # writes incident/ (deterministic; about 3 MB)
open incident/dashboard.html        # or xdg-open / start; it's a self-contained file
```

| File | What it is | Real-world equivalent |
|---|---|---|
| `incident/alert.json` | The alert (a rule on a metric that fired), with its pager events (notified, escalated, acknowledged) | PagerDuty / Opsgenie / Grafana OnCall |
| `incident/dashboard.html` | p99 and p50 latency, error rate, request rate, deploy markers | Grafana dashboard |
| `incident/metrics.csv` | The per-minute numbers behind the dashboard | Prometheus query results |
| `incident/app.log.jsonl` (one JSON record per line) | About 11,000 structured logs from three pods | Loki / Elasticsearch / CloudWatch Logs |
| `incident/traces/*.json` | One slow and one normal confirm request, as spans | Jaeger / Tempo / Zipkin |
| `incident/runbook.md` | What the alert says to do | The team wiki |
| `incident/chat.md` | The incident channel, exported | Slack / Teams / Zulip |

## Part 1: Triage (30 min)

Work from the artifacts, not from the story in `make_incident.py`'s docstring (don't read it yet).

1. **Read the alert.** What condition fired? When? Who was paged, and who acknowledged? Why was it someone else?
2. **Read the dashboard.** In one sentence each: what changed, when, and what's the deploy marker telling you? Is p50 up too, or only p99? What does that difference mean?
3. **Narrow the logs** (filter step by step until few lines remain) with the runbook's queries, or your own. Write down each query and its result. Which endpoint? Which version? Which status code and message? Is `unhandled ValueError` part of this incident? (Compare with the hour before.)
4. **Read the two traces.** Draw (or describe) the waterfall for each. Where does the time go in the slow one? Why is the fast one fast?
5. **Find the second problem.** Something in the logs should never be there. What is it, since when, and how many lines?

Record your answers in `my_facts.txt`, one `key: value` per line (a plain text file you create), then check them. The `facts` argument tells the script to compare your answers with the data:

```bash
python3 check_incident.py facts incident/ my_facts.txt
```

Keys: `impact_start`, `alert_fired`, `acknowledged`, `minutes_to_ack`, `escalated`, `trigger_version`, `worst_endpoint`, `recovered`, `failed_requests`, `failed_confirms`, `peak_error_minute`, `leaked_header_lines`. `python3 check_incident.py facts incident/` (no answers file) lists what each one means. Times are `HH:MM` UTC. `recovered` is the first minute **after the rollback began** (a rollback re-deploys the previous version) with p95 (the latency 95% of requests beat) under 500 ms. That's a property of the data, and it isn't when somebody *said* it was mitigated.

## Part 2: Write it up (40 min)

### 2a. The bug ticket (`ticket.md`)

A ticket is a written work item in the team's tracker. Use this structure. A good ticket can be picked up by someone who wasn't in the channel.

```markdown
**Title:** <what's broken, where, since when>, in under 80 characters
**Severity / priority:** <S1–S4 / P0–P3, and one line on why>   (severity = how bad; priority = how soon; see the module README)
**Summary:** 2–3 sentences: symptom, scope, current state (mitigated? still happening?)
**Impact:** who was affected, how many requests/users, for how long (with numbers)
**Timeline (UTC):** bullet list, from the first bad deploy to resolution
**Evidence:** the exact queries you ran and their results; trace IDs; dashboard panel
**Root cause (suspected or confirmed):** what, and how you know
**Next steps:** numbered, each with an owner role and a definition of done
**Links:** PR #1482 (pull request: the proposed code change), the alert, the dashboard, follow-up tickets
```

Also file the **second problem** as its own ticket (`ticket-security.md`). Keep it short and factual, and don't put the leaked values in it.

### 2b. Status updates (`status_updates.md`)

Write the three public status-page updates (public notices customers read) jordan (comms) should have posted:

1. **Investigating** (at about 14:22): what customers see, that you're on it, and when the next update comes.
2. **Monitoring** (at about 14:37): that a fix was applied, and what customers should do (if anything).
3. **Resolved** (at about 14:55): what happened in plain language, the start and end times, and an apology if appropriate.

Rules: no internal names (pods, PR numbers, people), no blame, no guesses stated as facts, no secrets, and a time for the next update in every non-final post.

### 2c. Scan before you share

```bash
python3 check_incident.py scan ticket.md ticket-security.md status_updates.md
```

The scan looks for secret-shaped text (bearer tokens, API keys, emails). It must print `0 finding(s): clean`. Then run it on `incident/chat.md` and explain each finding.

## Part 3: AI round (30 min)

Use your local model (7B+ means 7 billion parameters or more; larger models follow instructions better). **First redact**: never paste a real incident channel (a **bearer token** is a secret string sent in an `Authorization` header to prove identity; anyone holding it can act as that user), real logs, or anything with tokens, emails, or customer data into an AI tool your organization hasn't approved. For this lab, make a redacted copy of `chat.md`, replacing the token and the email with `[REDACTED]`, and run `scan` on it to prove it's clean.

1. **Summarize.** Give the model the redacted chat and ask: *"Summarize this incident in five bullets: cause, impact, timeline, mitigation, follow-ups."* Save the output as `ai/summary.md`.
2. **Fact-check it** line by line against your `my_facts.txt`. Mark each claim *supported*, *unsupported* (not in the evidence), or *wrong*. Common failures to look for:
   - blaming the database drill (riley says so in the channel; the evidence says otherwise);
   - using the time someone *said* "mitigated" (14:36) as the recovery time (the data says 14:33);
   - inventing a number for "failed checkouts" (the chat never gives one; you computed it);
   - dropping the security follow-up, or merging it into the latency issue.
3. **Draft a ticket.** Ask the model to turn the chat into a bug ticket using the template above. Compare it with yours. What did it get right? What would mislead an engineer reading it next week?
4. **Prompting for honesty.** Rerun step 1 with: *"Only state facts that appear in the text. Mark anything uncertain as (unconfirmed). Do not estimate numbers."* Did it help?

## Deliverables

- `my_facts.txt` and the checker output (12/12)
- `queries.md`: every log or metric query you ran, with its result
- `ticket.md`, `ticket-security.md`, `status_updates.md`, and scan output showing they're clean
- `ai/`: the redacted chat, the model's summary and ticket, your claim-by-claim fact check, and the comparison with your own versions
- Three sentences: what would you change in the **alert**, the **runbook**, or the **on-call setup**, based on this incident? (Hint: 6 minutes to acknowledge.)
