# Lab Report Template

Use this for every weekly lab. For projects, use the **AI log** section as the format for `AI_LOG.md`, with one entry per significant task.

Lab reports are graded on the quality of your **verification and judgment**, not on whether the AI got things right. A report that documents a wrong output and how you caught it is worth more than one that says "it worked."

---

## Header

- **Module / lab:** e.g., 05 Testing fundamentals, Lab 2
- **Name:**
- **Date:**
- **Model(s) and tools:** e.g., a 7B coder model at 4-bit quantization via Ollama; Aider
- **Hardware:** e.g., 16 GB laptop, no GPU

## 1. Goal

One or two sentences in your own words: what were you trying to learn or produce?

## 2. Prediction (before using the AI)

What did you expect would happen, or what would a correct answer look like? Write this **before** prompting. Your predictions are graded for honesty, not accuracy.

## 3. AI log

One entry per significant interaction. Summaries are fine; full transcripts aren't required.

| # | Prompt (summary or key excerpt) | What the AI produced | How I verified it | Verdict |
|---|---|---|---|---|
| 1 | "Write tests for `parse_date` covering edge cases." | 6 tests, all passing | Ran mutmut: 4 of 11 mutants survived; tests never checked Feb 29 or invalid months | **Partly wrong**: tests too weak |
| 2 | … | … | … | Correct / Partly wrong / Wrong / Unverified |

Verdicts: **Correct** (verified), **Partly wrong**, **Wrong**, or **Unverified** (say why you couldn't verify).

## 4. Defects found

For each problem you found in AI output:

- **What was wrong:**
- **How you found it:** test, reading, measurement, run, reference docs?
- **Severity:** would this have caused a bug, a security issue, a performance problem, or a maintenance problem?
- **Fix:** what you changed, or how you re-prompted.
- **Failure mode:** which entry in the [AI failure modes catalog](ai-failure-modes.md) does it match?

## 5. Results

The required lab outputs: tables, plots, test results, answers to the lab's questions. Include the commands you ran so someone else could reproduce them.

## 6. Reflection

Three to five sentences:

- Where did your prediction differ from what happened, and why?
- What would you check first next time?
- What did you learn about the topic (not just about the AI)?

---

### Checklist before submitting

- [ ] Prediction written before prompting
- [ ] Every AI output has a verification method and verdict
- [ ] No secrets, tokens, or personal data in the report
- [ ] Commands and versions recorded so results are reproducible
