# Module 17: Code Review

> **Slides:** [lecture deck](../../slides/17-code-review/index.html), with animated visualizations and demos
> **Replaces / compresses:** the code-inspection and peer-review parts of a software engineering course. Most CS curricula barely teach review at all, even though it's one of the main things engineers do every day.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 05 Testing fundamentals, 11 Concurrency, 13–16.

## Why this matters

In an AI-assisted workflow, **code review is where engineering judgment is actually applied.** The AI writes the diff, and you decide whether it ships. Everything else in this course (complexity, concurrency, databases, API contracts, security) shows up as one question: *would you catch it in review?*

AI-generated diffs make review harder in specific ways. They are larger, because generating code is cheap. They look polished: consistent formatting, confident comments, tests that pass. And their bugs are often in what's *missing*, like a skipped error path, an absent lock, or a test that asserts nothing. Reviewers who skim polished code approve bugs. Research on human code review has long found that defect detection falls sharply once a reviewer goes beyond a few hundred lines in one sitting, and AI makes it easy to produce diffs far larger than that.

This module teaches a systematic review process, a prioritized checklist, the specific smells of AI-written code, and how to write review comments that get problems fixed, whether the author is a teammate or an agent.

## Learning objectives

After this module, students can:

- **Explain** the purposes of code review (defects, design, knowledge sharing, standards) and what review is bad at catching.
- **Apply** a structured review process: understand intent, check the design, then verify details, prioritized by risk.
- **Detect** correctness, concurrency, security, performance, and test-quality defects in diffs, including AI-specific smells.
- **Evaluate** whether a diff's tests actually verify the claimed behavior.
- **Write** review comments that are specific, actionable, and labeled by severity.
- **Scope** changes into reviewable units, and direct an AI to split large diffs.
- **Use** AI as a review assistant without relying on it as the reviewer of record.

## Core concepts

### 1. What review is for

Code review serves several purposes, in rough order of value:

1. **Catching defects** before they reach users, especially logic, edge-case, and integration bugs that tests missed.
2. **Keeping the design coherent**, so the codebase doesn't decay one plausible change at a time (Module 13).
3. **Spreading knowledge**, so more than one person understands each part of the system.
4. **Upholding standards:** security, observability, and test coverage.

Review is **bad** at finding problems that require running code, such as performance under load, rare race conditions, and integration failures across services. That's what tests, load tests, and staged rollouts are for. Review is **good** at noticing what's missing and at asking "what happens if…?"

### 2. The size problem

Defect-finding effectiveness drops as diff size grows: a reviewer can carefully examine a few hundred lines in an hour, and attention fades well before that in large diffs. Practical rules:

- **Aim for diffs under ~400 changed lines**, each doing one thing.
- **Separate mechanical changes** (renames, formatting, moves) from logic changes, in different commits or PRs.
- **Stack changes:** schema migration → data access layer → endpoint → UI, each reviewed on its own.

When an AI agent produces a 2,000-line diff, the right response is usually *not* to review all 2,000 lines. Send it back: *"Split this into a series of commits: (1) schema migration only, (2) repository functions with tests, (3) endpoint with tests. Each must pass tests on its own."*

### 3. A review process

Review in passes, from the top down. Stopping at a design problem in pass 2 saves you from nitpicking code that's going to be rewritten anyway.

**Pass 1: Intent (2–5 minutes).**
- Read the PR description and the linked issue or spec. What is this change supposed to do, and why?
- If you can't tell, stop and ask. A PR without a clear purpose can't be reviewed.
- Look at the shape of the diff: which files changed? Anything surprising, such as a lockfile, a CI config, a migration, or a test that was deleted?

**Pass 2: Design.**
- Is this the right approach? Does it fit existing patterns, or reinvent something that already exists?
- Are module boundaries respected? Does it introduce new coupling?
- Does it change any contract (API, schema, event format, config)? If so, is it backward compatible?

**Pass 3: Correctness, by risk.**
Read the highest-risk code most carefully: anything that touches money, auth, concurrency, data deletion, migrations, or external input. For each function, ask:
- What are the inputs, including empty, huge, malformed, concurrent, and duplicate ones?
- What happens on each error path? Is every exception either handled or intentionally propagated?
- What state does it change, and is that change atomic?
- What did the author *not* write that should be there?

**Pass 4: Tests.**
- Do tests exist for the new behavior and for the edge cases you thought of in pass 3?
- Would these tests fail if the code were wrong? (Mentally mutate the code: flip a `<` to `<=`, delete a line. Would a test catch it?)
- Were any existing tests modified or deleted? Why?

**Pass 5: Operability and polish.**
- Logging, metrics, and error messages useful for debugging production issues (Module 19)?
- Naming, readability, and comments. Lowest priority, and mostly the formatter's and linter's job.

**Run the code** when it matters: check out the branch, run the tests, and try the edge case you're unsure about. Reading is not verifying.

### 4. A prioritized checklist

Use this as your default. Modules 13–16 and 18–19 have topic-specific checklists for deeper dives.

| Priority | Area | Questions |
|---|---|---|
| **P0** | Security | Untrusted input validated? Queries parameterized? Authorization checked on *this* resource for *this* user? Secrets kept out of code and logs? |
| **P0** | Data integrity | Atomic state changes? Constraints? Is the migration safe and reversible? Any risk of data loss? |
| **P0** | Concurrency | Shared state, check-then-act, locking order? What happens with two simultaneous requests? |
| **P1** | Correctness | Edge cases, off-by-ones, null/empty, error paths, time zones, rounding, units? |
| **P1** | Contracts | API, schema, or event changes backward compatible? |
| **P1** | Tests | Do they test behavior, cover edge cases, and fail when the code is wrong? |
| **P2** | Reliability | Timeouts on network calls? Retries safe (idempotent) and bounded? Failures logged with context? |
| **P2** | Performance | N+1 queries, unbounded loops or lists, missing indexes, work inside hot loops? |
| **P2** | Design | Duplication of existing code? New coupling? Abstractions justified? |
| **P3** | Readability | Names, structure, why-comments? |

### 5. Smells of AI-written code

AI diffs have a characteristic fingerprint. Learn to recognize these:

- **Plausible but nonexistent APIs:** a method or library flag that doesn't exist, or exists in a different version. *Check: does it run? Is the dependency version pinned and the call documented?*
- **Swallowed exceptions:** `except Exception: pass`, or catching an error and returning a default that hides failure.
- **Over-broad changes:** edits to unrelated files, "improvements" nobody asked for, reformatting of untouched code.
- **Tests that mirror the implementation:** tests that recompute the expected value using the same logic as the code, or mock so heavily that nothing real is tested.
- **Tests weakened to pass:** assertions loosened, expected values changed, tests marked skip, or `@pytest.mark.xfail` added. **Always look at test diffs closely.**
- **Happy-path-only logic:** no handling for empty inputs, timeouts, partial failures, or concurrent calls.
- **Hard-coded values that should be configuration:** URLs, credentials, limits, "temporary" test data.
- **Confident but wrong comments:** a docstring that claims "thread-safe" or "O(1)" without justification, or that describes what the code was *supposed* to do.
- **Dependency sprawl:** a new package added for a one-line task. *Check its license, maintenance status, and that the name is real; typosquatting is common (Module 18).*
- **Duplicated helpers:** a reimplementation of something already in the codebase.
- **Hallucinated success:** the PR description says "added tests for X" or "handled the error case," but the diff doesn't contain them. **Verify every claim in the description against the diff.**

### 6. Reviewing tests

Tests deserve as much scrutiny as code, because a bad test gives false confidence.

```python
# Looks like a test, but tests nothing meaningful
def test_book_seats():
    service = BookingService(repo=MagicMock(), payments=MagicMock())
    result = service.book(user_id=1, event_id=7, qty=2)
    assert result is not None
```

Problems: every collaborator is mocked, so the real logic isn't exercised; the assertion would pass for almost any return value; there's no edge case and no check of side effects (were seats reserved? was the payment charged the right amount?).

Ask of every test:

- **Would it fail if the behavior broke?** Mentally apply a mutation to the code.
- **Does it check outcomes** (returned values, persisted state, emitted events), not just "no exception"?
- **Is the expected value independent** of the implementation (a literal, or computed by a simpler method)?
- **Is it deterministic** (no real clock, random values, network, or ordering assumptions)?
- **Does its name say what behavior is being verified?**

Mutation-testing tools (`mutmut` for Python, Stryker for JS/TS) automate the "would it fail?" question (Module 05).

### 7. Writing review comments

A good comment is **specific, explains why, proposes a direction, and states severity.** Conventional labels help, especially with agents:

- **`blocking:`** must be fixed before merge (bug, security issue, data risk).
- **`suggestion:`** would improve the change, but the author decides.
- **`question:`** you need to understand something before you can judge.
- **`nit:`** minor polish; never blocks.

| Weak comment | Strong comment |
|---|---|
| "This looks wrong." | "**blocking:** Two concurrent requests can both pass the `remaining >= qty` check on line 42 before either updates, which oversells. Can we make this a single conditional `UPDATE ... WHERE seats_sold + qty <= capacity` and check the row count?" |
| "Add tests." | "**blocking:** There's no test for an expired hold being confirmed. Please add one with the fake clock set to exactly `hold_until`; I think the `<` on line 88 should be `<=`." |
| "Why?" | "**question:** Why catch `Exception` here instead of `PaymentDeclined`? Catching everything would also hide timeouts, which we want to retry." |
| "Rename this." | "**nit:** `data` → `pending_bookings` would make the loop easier to follow." |

Review the code, not the person. With AI authors, the same comments double as precise prompts: paste them into the agent as instructions.

### 8. AI as a review assistant

AI can be a useful *second* reviewer:

- Ask it to explain an unfamiliar diff, or to list behavior changes in a refactor.
- Ask focused questions: *"List every way this function could fail with concurrent callers."* *"Which inputs would make this raise?"*
- Use it to generate adversarial test cases, which you then run.

Its limits: it produces false positives (confident claims about bugs that aren't there) and misses context outside the diff, and it reviews AI-written code with the same blind spots that produced it. **Verify every AI review claim** by reading the code or running a test, and never treat "the AI reviewed it" as approval. The human reviewer of record owns the decision.

### 9. Review as an author

You'll also submit code (written by you or your agent) for review by others. Make reviewers' jobs easy:

- **Review your own diff first**, completely, before asking anyone else. With AI-written code this isn't optional: you're the first reviewer.
- Write a PR description covering **what** changed, **why**, **how it was tested**, and **what reviewers should look at most closely**.
- Keep it small and focused. Separate refactors from behavior changes.
- Respond to every comment: fix it, or explain why not. Don't silently ignore comments.

A PR description template:

```markdown
## What
Adds idempotency keys to POST /v1/events/{id}/bookings.

## Why
Clients retry on timeout, which created duplicate bookings (issue #41).

## How
- New idempotency_keys table (migration 0007, additive only).
- Key insert and booking creation share one transaction.

## Testing
- Unit: same key twice, same key + different body, different users same key.
- Concurrency: 20 parallel requests with one key → 1 booking.

## Review focus
Transaction boundaries in `create_booking` (bookings.py:60–110).
```

## What we skip (and why)

- **Formal inspection methods** (Fagan inspections, roles like moderator and scribe). Heavyweight; modern teams use lightweight, tool-based review.
- **Review-tool specifics.** GitHub, GitLab, Gerrit, and internal tools differ in UI, not in what makes a review good.
- **Style debates.** Formatters and linters settle them; humans shouldn't spend review time on them.

## How AI gets this wrong

When AI is the **author**:

| Failure mode | Detection |
|---|---|
| PR description claims work the diff doesn't contain | Check each claim against the diff |
| Tests edited or skipped so the suite passes | Read every test-file change first; flag new `skip`/`xfail` |
| Unrequested changes in unrelated files | Check the file list in pass 1 |
| Missing error handling, concurrency control, or validation | Pass 3: ask "what's missing?" |
| Nonexistent APIs or wrong library versions | Run it; check docs and pinned versions |

When AI is the **reviewer**:

| Failure mode | Detection |
|---|---|
| Confident false positives ("this will cause a null pointer…") | Verify by reading or by writing a failing test |
| Misses issues needing context outside the diff | Provide the relevant files; don't assume coverage |
| Focuses on style nits and misses the real bug | Ask targeted questions by risk area |
| Approves its own reasoning | Don't have the same session review the code it wrote |

## Labs (open-source LLM)

The lab materials are in [`lab/`](lab/). Each `prNN-*.md` file is a pull request: a description and a diff. Each contains seeded defects. **Don't open [`lab/ANSWER_KEY.md`](lab/ANSWER_KEY.md) until you've submitted your review.**

### Lab 17.1: Human review, calibrated

- **Goal:** Measure your own review effectiveness.
- **Setup:** No AI for steps 1–2.
- **Steps:**
  1. Review [`pr01-booking-endpoint.md`](lab/pr01-booking-endpoint.md) and [`pr02-refund-job.md`](lab/pr02-refund-job.md) using the five-pass process. Time yourself. Write each finding as a labeled review comment (`blocking`, `suggestion`, `question`, `nit`), with line references.
  2. Compare against the answer key. Compute your **recall** (seeded defects found ÷ total seeded) and **precision** (real issues ÷ issues you raised).
  3. For each missed defect, write one sentence on which checklist question would have caught it.
- **Deliverable:** Your review comments, time spent, recall and precision, and the miss analysis.

### Lab 17.2: AI as second reviewer

- **Goal:** Find out what an open model catches and what it invents.
- **Setup:** A small model and the largest model you can run.
- **Steps:**
  1. Give each model [`pr03-search-cache.md`](lab/pr03-search-cache.md) with a generic prompt: *"Review this pull request."* Record every finding.
  2. Repeat with targeted prompts, one per risk area: *"Focusing only on concurrency, list every problem with concurrent callers."* Then security, then tests.
  3. Before checking the key, verify each AI finding yourself: real, false positive, or unclear? For at least two, write a test that demonstrates the bug, or shows it isn't one.
  4. Score each model and prompt style against the answer key (recall and precision). Then do your own review and combine the findings.
- **What to look for:** Generic prompts usually yield style comments plus a few real issues. Targeted prompts improve recall, but false positives remain. The small model's false positives are often stated just as confidently as its real findings.
- **Deliverable:** A table of model × prompt style × recall × precision, plus your verification notes.

### Lab 17.3: Review your P2 code, and make it reviewable

- **Goal:** Apply review practice to your own project.
- **Steps:**
  1. Pick your largest P2 change so far. If it's over 400 lines, have the agent split it into a stack of focused commits, each passing tests.
  2. Write a PR description using the template in Section 9.
  3. Swap PRs with a classmate and review each other's using the five-pass process. Then each of you runs one targeted AI review pass and verifies its findings.
  4. Address all blocking comments.
- **Deliverable:** The PR description, the review thread, and a list of the fixes made.

## Review checklist

- [ ] I understand what this change is supposed to do and why.
- [ ] The diff is focused, reviewable in size, and contains no unrelated changes.
- [ ] The approach fits the existing design and doesn't duplicate existing code.
- [ ] Contracts (API, schema, events, config) are unchanged or changed compatibly.
- [ ] Security: input validated, queries parameterized, authorization checked, no secrets.
- [ ] Data and concurrency: state changes are atomic; concurrent callers are safe.
- [ ] Error paths are handled deliberately, with no swallowed exceptions.
- [ ] Tests cover new behavior and edge cases, and would fail if the code were wrong.
- [ ] No tests were weakened, skipped, or deleted without justification.
- [ ] Every claim in the PR description is reflected in the diff.
- [ ] Network calls have timeouts; retries are bounded and safe.
- [ ] I ran the code or tests for anything I wasn't sure about.

## Exercises

1. **Purpose.** Name two kinds of defects that code review reliably catches and two it reliably misses, and say what catches the latter.
2. **Pass order.** Explain why design review comes before line-by-line correctness review. Give an example where reversing the order wastes effort.
3. **Rewrite the comment.** Turn five vague review comments into specific, labeled, actionable ones.
4. **Does this test test anything?** For six short tests, say whether each would fail if the code under test had a specified bug, and fix the ones that wouldn't.
5. **Spot the weakening.** Given a diff to a test file, identify every change that makes the test suite less strict.
6. **Claims vs. diff.** Given a PR description and its diff, list each claim the diff doesn't support.
7. **Split it.** Given a 1,500-line PR summary (migration, model changes, three endpoints, a renamed module, formatting changes), propose a sequence of smaller PRs and the order to merge them in.
8. ★ **Timed review.** Review a 150-line diff in 20 minutes, without AI. Find at least four of the six seeded defects.
9. ★ **Verify the AI reviewer.** Given an AI review with eight findings on a provided diff, classify each as a true or false positive, with justification.

## Key takeaways

- In AI-assisted development, review is where engineering judgment is applied. You own what you approve.
- Keep diffs small and focused. Send oversized AI diffs back to be split.
- Review in passes: intent, design, correctness by risk, tests, then polish.
- Look hardest at what's missing: error paths, concurrency control, validation, edge-case tests.
- Scrutinize test changes, and check that every claim in the description is in the diff.
- Write specific, labeled, actionable comments. They work as prompts for agents, too.
- Use AI as a second reviewer with targeted questions, and verify everything it claims.

## Further reading

- Google Engineering Practices, ["How to do a code review"](https://google.github.io/eng-practices/review/reviewer/) and ["The CL author's guide"](https://google.github.io/eng-practices/review/developer/).
- Alberto Bacchelli and Christian Bird, "Expectations, Outcomes, and Challenges of Modern Code Review," ICSE 2013.
- SmartBear / Cisco, "Best Kept Secrets of Peer Code Review" (Jason Cohen, 2006). The source of the widely cited review-size and review-rate findings.
- [Conventional Comments](https://conventionalcomments.org/). A labeling scheme for review comments.
- *Software Engineering at Google* (Winters, Manshreck, Wright, 2020), Chapter 9, "Code Review."
