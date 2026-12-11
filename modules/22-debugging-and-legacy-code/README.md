# Module 22: Debugging & Legacy Code

> **Slides:** [lecture deck](../../slides/22-debugging-and-legacy-code/index.html), with animated visualizations and demos
> **Replaces / compresses:** Debugging, which most curricula never teach directly and leave students to pick up through frustration, and the maintenance and evolution parts of Software Engineering courses.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 01 Reading programs, 04 Tools of the trade, 05 Testing fundamentals, 13 Code quality & modularity, 19 Reliability & observability, 21 Test strategy at scale.

## Why this matters

New engineers rarely start on a blank page. On your first day at a company you join a codebase that's years old, has millions of lines, was written by people who've since left, and has documentation that is partly wrong. Your first tasks will be "fix this bug" and "add this small feature without breaking anything." Being effective in an unfamiliar codebase, and finding the cause of a bug methodically instead of guessing, are the skills that most separate productive new hires from struggling ones.

AI changes debugging in two ways. First, it's a powerful assistant: it can explain unfamiliar code, suggest hypotheses, read stack traces, and write instrumentation. Second, it introduces a trap. An AI asked "fix this bug" will usually produce a plausible change that makes the symptom disappear, whether or not it addresses the cause. It may add a `try/except` around the crash, special-case the failing input, or change the test. Without a disciplined method, you end up with code that *looks* fixed and fails differently next week.

This module teaches debugging as a scientific process, where you form a hypothesis, test it, and narrow down, plus a set of techniques for safely changing code you don't fully understand.

## Learning objectives

After this module, students can:

- **Apply** a systematic debugging process: reproduce, minimize, hypothesize, test, fix, verify, and prevent.
- **Read** stack traces, logs, and error messages to locate faults quickly.
- **Use** debuggers, targeted logging, and `git bisect` (a git command that finds the change that broke something) to narrow the search space.
- **Distinguish** a root-cause fix from a symptom patch, and **reject** AI fixes that only hide symptoms.
- **Navigate** an unfamiliar codebase efficiently with search tools and AI assistance, while verifying AI explanations.
- **Write** characterization tests (tests that record what code currently does) to pin down existing behavior before changing legacy code.
- **Plan** incremental changes to legacy systems using seams, small refactorings, and the strangler fig pattern. (Legacy code is old code that is hard to change safely; refactoring is restructuring code without changing what it does. Each term is explained in §6.)

## Core concepts

### 1. Debugging is the scientific method

A bug is a gap between what you *expect* the program to do and what it *actually* does. Debugging means finding where that gap first opens. The process:

1. **Reproduce.** Get the failure to happen on demand. Record the exact input, environment, version, and steps. A bug you can't reproduce, you can't confirm you fixed.
2. **Minimize.** Shrink the reproduction: smaller input, fewer steps, fewer components. Each removal that keeps the bug tells you that piece wasn't needed. (Property-based testing tools, from Module 05, do this automatically; it's called *shrinking*.)
3. **Observe and hypothesize.** Read the error. Form a specific, falsifiable hypothesis: "the total is wrong because `discount` is applied twice when the user has two coupons."
4. **Test the hypothesis** with an experiment that could prove it wrong: a log line, a breakpoint, a changed input, a unit test. Change one thing at a time.
5. **Repeat**, narrowing the search, until you can point to the line(s) where expected and actual behavior diverge, *and explain why*.
6. **Fix the cause**, not the symptom.
7. **Verify:** the reproduction now passes; nothing else broke.
8. **Prevent:** add a regression test, and ask whether the same mistake exists elsewhere or whether a guardrail (type, assertion, lint rule) would have caught it.

Keep a debugging log of hypotheses, experiments, and results. It stops you from going in circles, it's what you'd hand to a teammate, and it's what you give to an AI assistant as context.

**Binary search everywhere.** The most powerful debugging idea is halving the search space. If a 10,000-line data pipeline produces a wrong result, check the intermediate data at the midpoint. If it's already wrong, the bug is in the first half; otherwise the second. About 14 checks (log₂ 10,000 ≈ 13.3) locate the stage. The same idea applies to commits (`git bisect`), inputs (delta debugging), and configuration (flip half the flags).

### 2. Reading the evidence

**Stack traces.** A stack trace (traceback) is the list of function calls that were active when an error occurred, printed with the error. An **exception** is Python's way of signaling an error. Read Python tracebacks from the *bottom up*: the last line is the exception type and message; the lines above show the chain of calls, with the most recent call last. Find the deepest frame in *your* code (not a library). That's usually where to start, though the actual mistake may be higher up, where a bad value was created.

```
Traceback (most recent call last):
  File "app/api.py", line 42, in create_booking
    total = pricing.total(order)
  File "app/pricing.py", line 17, in total
    return sum(item.price * item.qty for item in order.items) - order.discount
TypeError: unsupported operand type(s) for -: 'decimal.Decimal' and 'NoneType'
```

The crash is in `pricing.py` line 17, but the real question is *why is `order.discount` None?* That's where the bug was introduced, maybe in the code that builds `order` from the request.

**Error messages.** Read the whole message slowly. Many hours are lost to messages that said exactly what was wrong ("connection refused on port 5433" when the database is on 5432).

**Logs, metrics, and traces** (Module 19) are the main evidence for production bugs, where you usually can't attach a debugger. A *request ID* is a unique label stamped on every log line produced while handling one request, so you can pull every line for one failing request; use traces (the recorded path of one request across services) to find the slow or failing hop; use metrics to find *when* it started and correlate with deploys.

**Common bug classes worth recognizing:**

| Class | Typical clue |
|---|---|
| Off-by-one | Fails at boundaries: first/last element, empty input, exactly N |
| Null/None ("no value") and missing data | `NoneType has no attribute`; fails for new users or optional fields |
| State and mutation | Works the first time, fails the second; default mutable arguments (a list used as a default parameter is created once and shared by every call) |
| Concurrency (several things running at once) | Intermittent; worse under load; disappears when you add logging |
| Floating point (computers store decimals approximately) and units | Totals off by tiny amounts; times off by a factor of 1000 or an hour |
| Time zones and dates | Fails near midnight, at daylight saving changes, on the 29th–31st |
| Encoding (how text becomes bytes) | Fails on names with accents or emoji |
| Environment and config | Works locally, fails in CI or prod; "nothing changed in the code" |
| Caching (keeping a copy of a result for reuse) and staleness | Old values appear; fixed by restart |
| Dependency change | Started after an upgrade, even if your code didn't change |

### 3. Tools

**Debuggers.** A debugger pauses a running program so you can inspect variables, step line by line, and walk up the call stack. A **breakpoint** is a marked line where the program stops. In Python, put `breakpoint()` in the code, or use your editor's debugger. Learn: set breakpoint, step over, step into, step out, continue, inspect variables, conditional breakpoints ("stop only when `seat_id == 42`"), and post-mortem debugging (`python -m pdb -c continue script.py` stops right at the crash).

**Targeted logging and print debugging** are still legitimate, especially for concurrency bugs (where pausing changes timing) and for production. Log the *values* relevant to your hypothesis, not "here 1," "here 2." Remove or downgrade them after.

**Search tools.** In a large codebase, fast search is the primary navigation tool: `rg` (ripgrep) or `git grep`, which search every file for a piece of text; your editor's "go to definition" and "find references" for symbols; `git log -S "some_string"` to find the commit that added or removed a string; `git blame` to see who changed a line, when, and in which commit (then read that commit's message and PR, the pull request that proposed the change, for context).

**`git bisect`** finds the commit that introduced a regression (something that used to work and now doesn't) using binary search over history. A *commit* is one saved snapshot of the project; `good` and `bad` label snapshots that work or don't:

```bash
git bisect start
git bisect bad                 # current commit is broken
git bisect good v1.4.0         # this older version worked
# git checks out a commit halfway between; you test it, then:
git bisect good                # or: git bisect bad
# ...repeat ~log2(N) times until git names the first bad commit
git bisect reset

# Even better: automate it with a script that exits 0 for good, 1 for bad
git bisect run python -m pytest tests/test_pricing.py -q   # runs pytest (a test runner) at each step; -q means quiet output
```

With 1,000 commits between good and bad, bisect needs about 10 tests. This works because good commit history is made of small, buildable commits. That's another reason for the practices in Module 20. (*Buildable* means the code compiles or runs at that commit.)

### 4. Debugging with AI, done right

AI assistants are useful for: explaining unfamiliar code and error messages; brainstorming hypotheses; writing reproduction scripts, instrumentation, and bisect test scripts; and summarizing a large log.

They become a trap when you hand over the *judgment*. Ground rules:

1. **Give evidence, not just the symptom.** Include the exact error, stack trace, the minimized reproduction, what you've already ruled out, and relevant code. "It's broken, fix it" yields guesses.
2. **Ask for hypotheses and experiments, not just fixes.** *"List three hypotheses for why this fails, ranked by likelihood, and an experiment that would distinguish them."*
3. **Make the AI explain the root cause** before accepting a fix, and check that the explanation matches the evidence. If it can't explain *why* the fix works, it's probably a symptom patch.
4. **Write the failing regression test first**, then let the AI fix the code with the instruction not to modify the test.
5. **Watch for symptom patches** (see the table below). These are the most common bad AI fixes.
6. **Verify AI explanations of code against the code.** Models confidently describe what a function "does" based on its name. Open the function and check.

| Symptom patch | Root-cause question |
|---|---|
| Wraps the crash in `try/except` and returns a default | Why is the input invalid in the first place? |
| Adds `if x is None: return` | Who should have set `x`, and why didn't they? |
| Special-cases the failing input (`if seat_id == 42`) | What property does input 42 have that others don't? |
| Adds a `sleep` or a retry | Is there a race condition or missing synchronization? |
| Changes the test's expected value | Was the old expectation correct per the spec? |
| Bumps a timeout | Why is it slow now? |
| Clears a cache or restarts | Why does the cache hold a bad value? |

Sometimes a defensive check *is* the right fix, for example at a trust boundary. The difference is that you chose it after understanding the cause.

### 5. Understanding an unfamiliar codebase

A practical sequence for your first days in a new repository:

1. **Read the README, build instructions, and recent PRs.** Get it building and the tests passing locally before changing anything.
2. **Find the entry points**, where execution begins: `main`, HTTP route definitions (which URLs the server answers and which function handles each), CLI commands, queue consumers (programs that process messages waiting in a line), scheduled jobs.
3. **Trace one real request end to end.** Pick a simple user action and follow it through the code with "go to definition," noting each layer. A debugger breakpoint on the route handler, then stepping through, is often the fastest way.
4. **Map the structure:** main modules, data models, external dependencies. Sketch a diagram.
5. **Read the tests:** they show intended behavior and how to set things up.
6. **Use history:** `git log` on the files you'll touch; `git blame` on confusing lines. Old PRs often explain *why* something weird is there.
7. **Ask AI to summarize, then verify.** *"Explain how a booking request flows through this repo. Cite file paths and function names."* Then open each cited location. Hallucinated file paths and functions are common, especially with small context windows (the limited amount of text a model can consider at once).

**Chesterton's fence:** if you find code whose purpose you don't understand, don't remove it until you know why it was put there. That odd `sleep(0.1)` might be working around a vendor rate limit (a cap on how often an outside service lets you call it). Find out first (history, tests, ask the owners), then decide.

### 6. Changing legacy code safely

Michael Feathers defines **legacy code** as *code without tests*. Without tests, you can't tell whether your change broke something, so every change is risky. The way out is to get tests around the code first, and then change it.

**Characterization tests** capture what the code *currently does*, right or wrong, so you notice if your change alters it.

1. Pick the unit you'll change.
2. Call it with a range of inputs (including odd ones) and **record the actual outputs**.
3. Write tests asserting those outputs, even if some look wrong. Mark suspicious ones with a comment rather than "fixing" the expectation.
4. Now refactor or change the code. Any failing characterization test means you changed behavior. Decide whether that was intended.

AI is very good at generating characterization tests quickly, because it can run the code and record outputs. Make sure the test records *actual* behavior (by running it) rather than what the AI *believes* the code does.

For outputs that are large or complex (reports, HTML web pages, JSON structured data), **snapshot** or **golden-file** (approval) testing stores the full output and diffs against it.

**Seams.** A seam is a place where you can change behavior without editing the code at that point, typically by passing in a dependency (something the code needs, such as a database connection) instead of creating it inside. Legacy code often hard-codes dependencies:

```python
def send_reminders():
    db = psycopg.connect(PROD_DSN)        # hard-wired: can't test without prod
    for user in db.execute("SELECT ...").fetchall():
        smtplib.SMTP("mail.internal").sendmail(...)
```

(`PROD_DSN` is the address and login for the production database, the real one users depend on; `smtplib` sends email.) A minimal, safe first step is to introduce a seam (pass in `db` and `mailer`, with defaults that preserve existing behavior) so you can test the logic with a fake mailer (a stand-in that records messages instead of sending them) and a test database. Then you can change the logic.

**Small, reversible steps.** Each change is one refactoring or one behavior change, never both in the same commit. Run the tests after every step. Keep commits small so that `git bisect` and rollback (undoing a change) stay useful. Agents tend to produce large, sprawling diffs; instruct them to make one step at a time and stop.

**Strangler fig pattern.** For replacing a large legacy system, don't rewrite it all at once ("big-bang rewrites" have a long history of failing). Instead, put a routing layer (a front door that decides which system handles each request) in front, build new functionality alongside the old system, move traffic over one piece at a time, and remove the old parts as they become unused.

**Working with AI on legacy code:**

- Give the agent the characterization tests and tell it they must stay green.
- Limit scope explicitly ("only modify `pricing.py`; don't reformat other files").
- Ask for a plan of small steps first, review it, then execute step by step.
- Review diffs for unrelated "improvements," which are risky in code with no tests.

## What we skip (and why)

- **Low-level debugging** (assembly-level stepping through machine instructions, core-dump analysis, meaning a saved memory image of a crashed program, with the gdb debugger, kernel debugging). Important for systems specialists; rare for most new-grad roles.
- **Reverse engineering** binaries. Out of scope.
- **Formal program slicing and fault-localization algorithms.** The intuitions (binary search, minimization) are what practitioners use.
- **Debugging specific frameworks in depth.** The method transfers; framework details are learned on the job.

## How AI gets this wrong

| Failure mode | What it looks like | Why it happens | Detect / prevent |
|---|---|---|---|
| Symptom patching | `try/except`, `None` checks, special cases, retries, timeouts raised | Optimizes for "error goes away" | Require a root-cause explanation; regression test written first |
| Changing tests to pass | Expected values edited to match buggy output | Treats green as the goal | Forbid test edits in the fix; review test diffs separately |
| Confident misdiagnosis | Plausible explanation not supported by the evidence | Pattern-matches common bugs | Ask for an experiment that would *disprove* the hypothesis; run it |
| Hallucinated code facts | Cites functions, files, or config that don't exist, or describes behavior from names | Limited context; guessing | Open every cited location; give it the actual files |
| Shotgun changes | Edits many files at once "to be safe" | Doesn't know which change matters | One hypothesis, one change at a time |
| Context overflow | Loses track of earlier evidence in long sessions | Finite context window | Keep a debugging log; start fresh sessions with a summary |
| Unrequested refactors in legacy code | Reformats or "modernizes" untested code while fixing a bug | Tries to be helpful | Scope limits in the prompt; reject unrelated diffs |
| Characterization tests from beliefs | Tests assert what the code "should" do, not what it does | Infers from names and docstrings | Generate expectations by running the code |
| Removing "dead" code | Deletes code it thinks is unused (Chesterton's fence) | Can't see dynamic uses, reflection, or external callers | Search for references, including strings and configs; check history |

## Labs (open-source LLM)

### Lab 22.1: Scientific debugging with an AI partner

- **Goal:** Find and fix three planted bugs in an unfamiliar codebase using the scientific method, with the AI as an assistant rather than the decision-maker.
- **Setup:** A classmate's P2 repo (swap with another student), or an instructor-provided seeded repo. Your classmate plants three bugs in a branch (a separate line of commits that doesn't disturb the main one), from different classes in §2 (for example, a time-zone bug, an off-by-one, and a missing `await` (a keyword that waits for an asynchronous operation to finish) or race condition (a bug where the result depends on which of two concurrent steps happens first)), and writes a one-line user-facing symptom for each. Use a 7B–14B model with Aider or Continue (AI coding assistants).
- **Steps:**
  1. Before touching the code, spend 30 minutes orienting using §5: build, run tests, trace one request, and sketch a diagram. Ask the AI to explain the request flow and verify every file and function it cites; record any hallucinations.
  2. For each symptom: reproduce it, then minimize it. Write the minimized reproduction as a failing test.
  3. Keep a debugging log: hypothesis → experiment → result.
  4. Ask the AI for ranked hypotheses and distinguishing experiments. Run the experiments yourself.
  5. Once you've located the cause, ask the AI to fix it with the constraint "do not modify tests." Evaluate the fix: root cause or symptom patch?
  6. Separately, ask a fresh AI session simply "fix this bug: [symptom]" with no evidence. Compare its fix with yours.
- **What to look for:** How often the evidence-free AI produced a symptom patch; whether the AI's hypotheses were useful; where binary search sped things up.
- **Deliverable:** Your orientation diagram, the debugging logs, failing-then-passing tests, the two fixes for each bug with your evaluation, and a list of AI hallucinations you caught.

### Lab 22.2: `git bisect` a regression

- **Goal:** Find the commit that introduced a regression in a repository with a long history, first by hand and then automatically.
- **Setup:** Run [`lab/make_bisect_repo.sh`](lab/make_bisect_repo.sh), which creates a local repo with about 60 commits, one of which introduces a subtle pricing regression. Python 3.11+. Any model.
- **Steps:**
  1. Run `bash lab/make_bisect_repo.sh /tmp/bisect-lab` (runs the script, creating the repo in that new folder) and `cd /tmp/bisect-lab` (moves your terminal into it). Run `python -m pytest -q` and confirm a test fails on the latest commit. The first commit (tagged `v1.0`) is known to be good.
  2. Bisect manually with `git bisect start`, `git bisect bad`, `git bisect good v1.0`, testing at each step. Count the steps. Compare with ⌈log₂(number of commits)⌉ (log₂ is how many times you can halve the number before reaching 1; ⌈ ⌉ means round up).
  3. Reset (`git bisect reset` returns you to where you started), then run `git bisect run python -m pytest -q`. Confirm it finds the same commit.
  4. Read the offending commit. Its message claims it's a harmless refactor. Explain exactly why it changed behavior.
  5. Ask the AI to explain the diff and the bug. Was it right?
  6. Write the fix and a regression test that would have caught it, in a commit with a clear message.
- **Deliverable:** Bisect transcript, step count vs. theory, your explanation of the bug, and the fix commit.

### Lab 22.3: Characterize, then change, legacy code

- **Goal:** Safely add a feature to untested legacy code by writing characterization tests first.
- **Setup:** [`lab/legacy_invoice.py`](lab/legacy_invoice.py), a tangled, untested function of the kind found in old codebases. A 14B+ model if available.
- **Steps:**
  1. Read the function and write down (without AI) what you think it does, including any behavior you suspect is a bug.
  2. Ask the AI to generate characterization tests by **running** the function on a varied set of inputs and recording actual outputs. Check that each expectation came from running the code. Add inputs the AI missed (empty orders, negative quantities, unknown customer types, rounding cases).
  3. Run `mutmut` (or another mutation tool; Module 05 explains it) on the function to see where your characterization tests are weak. Add tests until important mutants are killed.
  4. The feature request: *"Add a 'student' customer type with 15% off, not combinable with the bulk discount."* Ask the agent to first propose a plan of small steps: introduce seams, refactor into smaller functions with tests green after each, then add the feature.
  5. Execute the plan step by step, committing after each. Reject any step that changes characterization test expectations without your approval.
  6. List any existing behavior you believe is a bug. Don't silently fix it; write it up as you would for the code owner.
- **Deliverable:** Your initial reading, the characterization tests, mutation results, the step-by-step commit history, and the bug write-up.

## Review checklist

For a bug-fix PR (yours or an AI's):

- [ ] The PR states the root cause in a sentence or two, and the explanation is consistent with the evidence.
- [ ] There's a regression test that fails before the fix and passes after.
- [ ] Existing tests' expected values weren't changed, or each change is justified.
- [ ] The fix is at the cause, not a downstream guard (`try/except`, `None` check, special case, sleep, retry, bigger timeout) unless that guard is deliberately the right design.
- [ ] The diff is minimal: no unrelated refactors or formatting changes.
- [ ] The same bug pattern was searched for elsewhere in the codebase.
- [ ] Any removed code was confirmed unused (references, configs, dynamic uses, history).

For changes to legacy code:

- [ ] Characterization tests cover the behavior being changed, and their expectations came from running the code.
- [ ] Refactoring and behavior changes are in separate commits.
- [ ] Each commit leaves tests green.
- [ ] Suspected existing bugs are reported, not silently changed.

## Exercises

1. **Read the trace.** Given the stack trace in §2, list three possible places the bug could have been introduced, and the experiment that would check each.
2. **Hypothesis or guess?** Rewrite each as a specific, falsifiable hypothesis with an experiment: (a) "Something's wrong with the database." (b) "It's a caching issue." (c) "The AI's code is buggy."
3. **Bisect math.** There are 2,300 commits between a known-good release and today. How many test runs will `git bisect` need, at most? If each test run takes 4 minutes, how long is that? What makes bisect fail or become slow in practice?
4. **Symptom or cause?** For each AI fix, say whether it's a symptom patch and what you'd ask next: (a) adding `if not items: return 0` to fix a crash on empty carts; (b) changing `range(1, n)` to `range(n)` after finding the first item was skipped; (c) increasing an HTTP timeout from 2 s to 30 s after timeouts started yesterday; (d) adding `time.sleep(0.5)` before reading a file written by another thread.
5. **Classify the bug.** A report says: "Users in Sydney see their bookings listed under the wrong date, but only for evening events." Which bug class? What's the minimal reproduction?
6. **Chesterton's fence.** You find `if region == "eu-west": time.sleep(0.2)` in a request handler with no comment. List the steps you'd take before deciding whether to remove it.
7. **Seams.** Rewrite the `send_reminders` function from §6 so it can be tested without a real database or mail server, while keeping identical behavior for existing callers.
8. ★ **Heisenbug** (a bug that vanishes when you try to observe it). A test fails about 1 in 30 runs, and never when you add logging. What does that suggest? Design an approach to find the cause.
9. ★ **Strangler plan.** Your company's 15-year-old monolith (one big program containing every feature) handles billing, accounts, and reporting. Outline a strangler-fig plan to move reporting to a new service, including how you'd verify that the new service produces the same results as the old one.

## Key takeaways

- Debugging is a method: reproduce, minimize, hypothesize, experiment, fix the cause, verify, prevent.
- Binary search (over code, data, commits, and config) turns hours of guessing into a few steps.
- Read the whole error and stack trace. The crash site is often downstream of the actual mistake.
- AI is a strong debugging assistant when you give it evidence and ask for hypotheses, and a source of symptom patches when you ask it to just "fix it."
- Regression test first, then the fix, and never let the fix rewrite the test.
- Legacy code is code without tests. Characterize current behavior first, then change it in small, reversible steps.
- Don't remove what you don't understand until you know why it's there.

## Further reading

- David J. Agans, *Debugging: The 9 Indispensable Rules for Finding Even the Most Elusive Software and Hardware Problems* (AMACOM, 2002).
- Andreas Zeller, *The Debugging Book* (free, interactive): <https://www.debuggingbook.org/>
- Michael Feathers, *Working Effectively with Legacy Code* (Prentice Hall, 2004).
- Martin Fowler, *Refactoring*, 2nd ed. (Addison-Wesley, 2018), and "StranglerFigApplication": <https://martinfowler.com/bliki/StranglerFigApplication.html>
- Git documentation for `git bisect`: <https://git-scm.com/docs/git-bisect>
- Julia Evans, zines and blog posts on debugging: <https://jvns.ca/>
