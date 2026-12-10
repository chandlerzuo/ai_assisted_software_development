# Postmortem Template

A postmortem is a written account of an incident, written so the organization learns from it. It is **blameless**: it asks how the system and the process allowed the failure, not who to blame. People make mistakes; systems should make mistakes hard to make and easy to recover from. See [Modules 19](../modules/19-reliability-and-observability/) and [27](../modules/27-professional-practice/).

**Blameless writing:**
- ✅ "The deploy script didn't validate the config before rollout."
- ❌ "Alex pushed a bad config."
- ✅ "The alert threshold was set above the level where users were affected."
- ❌ "On-call missed the problem."

---

# Postmortem: [short title]

- **Incident date and duration:**
- **Authors:**
- **Status:** Draft / Reviewed / Action items complete
- **Severity:** e.g., SEV2: partial loss of a core function

## 1. Summary

Three to five sentences: what happened, impact, how it was resolved, and the main lesson.

## 2. Impact

- **User impact:** what users experienced, how many, for how long.
- **SLO impact:** which SLOs were affected and how much error budget was consumed.
- **Data impact:** any data lost, corrupted, or exposed.

## 3. Timeline

All times in UTC. Include detection, key decisions, and things that turned out to be dead ends.

| Time (UTC) | Event |
|---|---|
| 14:02 | Config change deployed to all workers |
| 14:09 | Alert: job completion SLO burn rate > 10× |
| 14:11 | On-call acknowledges; begins investigating queue depth |
| … | … |
| 14:41 | Rollback complete; error rate returns to baseline |

**Time to detect:** · **Time to mitigate:** · **Time to resolve:**

## 4. Root cause and contributing factors

- **Trigger:** the immediate event.
- **Root cause(s):** why the trigger caused an outage. Use "five whys" or a causal diagram, and stop at causes you can act on.
- **Contributing factors:** things that made it worse or slower to fix (missing alerts, confusing dashboards, no runbook, AI-generated code that wasn't reviewed for this case).

## 5. Detection

How was it detected? Did alerts fire as designed? How could it have been detected sooner?

## 6. Response and recovery

What was done to mitigate, and how well did it work? Was rollback available and fast?

## 7. What went well

## 8. What went poorly

## 9. Where we got lucky

Things that limited the damage by chance rather than by design. These are hidden risks.

## 10. Action items

Each item must be specific, have an owner, and have a due date. Prefer items that prevent a *class* of incident over ones that patch this instance.

| # | Action | Type (prevent / detect / mitigate / process) | Owner | Due | Status |
|---|---|---|---|---|---|
| 1 | Validate worker config schema in CI before deploy | Prevent | | | |
| 2 | Add queue-age alert at 2 min | Detect | | | |

## 11. Supporting evidence

Links or excerpts: dashboards, log queries, traces, relevant commits and PRs.
