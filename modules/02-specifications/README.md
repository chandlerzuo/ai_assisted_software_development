# Module 02: Specifications

> **Slides:** [lecture deck](../../slides/02-specifications/index.html), with animated visualizations and demos
> **Replaces / compresses:** requirements engineering from Intro to Software Engineering; preconditions, postconditions, and invariants from CS2 and discrete math; "problem decomposition" from CS1.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** Modules 00–01.

## Why this matters

An AI coding assistant implements what you *said*, filling the gaps with whatever is most common in its training data (the huge collection of text and code it learned from). A **specification** ("spec") is a written, precise description of what a piece of software must do. If you say "parse durations," you'll get a **parser** (code that reads text and works out its meaning) that accepts *some* set of strings (pieces of text). Does it accept `1.5h`? `1H`? `90m`? `1h 30m`? It decided, you didn't, and you probably won't find out until a user does.

Professional engineers have always known that most expensive defects start as requirements defects: the code does exactly what someone wrote down, and what they wrote down was wrong or incomplete. Studies going back decades find that fixing a misunderstanding after release costs many times more than fixing it before coding starts. With AI, the cost of producing code has collapsed, so specification is now where most of an engineer's leverage lies. A precise spec gets you correct code on the first or second try. A vague spec gets you plausible code that you then have to debug (find and fix the faults in) into the shape you meant.

Specifications also scale beyond AI. The same skills let you write a **ticket** (a tracked work item describing a task) a teammate can pick up, define an **API** (the agreed set of requests one piece of software offers to another, like a restaurant menu) another team depends on, and settle arguments about what the system "should" do.

## Learning objectives

After this module, students can:

- **Distinguish** functional requirements, non-functional requirements, and constraints.
- **Write** acceptance criteria (the conditions that must hold for the work to count as accepted) in Given/When/Then form that a tester could check without asking questions.
- **Detect** ambiguity in a requirement by systematically asking "what if" questions about inputs, boundaries, errors, and context.
- **State** a function's contract as preconditions, postconditions, and invariants.
- **Write** a task specification with purpose, interface, rules, examples, errors, non-goals, and definition of done.
- **Decompose** a feature into small, independently verifiable tasks suitable for delegation.
- **Measure** how specification quality affects the correctness of AI-generated code.

## Core concepts

### 1. Kinds of requirements

| Kind | Question it answers | Example |
|---|---|---|
| **Functional** | What should the system do? | "A user can split a bill among *n* people." |
| **Non-functional** (quality attributes) | How well must it do it? | "Responds within 200 ms (milliseconds, thousandths of a second) for 99% of requests (individual asks made to the system)." "Works offline." "Accessible with a screen reader (software that reads the screen aloud for blind users)." |
| **Constraint** | What are we not allowed to change or use? | "Must run on Python 3.11." "No new third-party dependencies" (code written by other people that your program relies on). "Data must stay in the EU." |

Beginners write only functional requirements. AI then makes up the non-functional ones (usually "whatever is simplest") and ignores constraints it was never told about.

### 2. User stories and acceptance criteria

A **user story** captures who wants what, and why:

> *As a* diner, *I want* to split a bill evenly, *so that* nobody has to do mental math.

The story is a conversation starter. The **acceptance criteria** are the contract. A common format is **Given / When / Then**:

```
Given a bill of $100.00, a tip of 0%, and 3 diners
When  I split the bill evenly
Then  the shares are $33.34, $33.33, and $33.33
And   the shares add up to exactly $100.00
```

Good acceptance criteria are:

- **Testable.** A person or a program can decide pass or fail without interpretation. "Fast" isn't testable; "under 200 ms" is.
- **Specific about edges.** Include the hard cases, not just the typical one.
- **Independent of implementation.** They describe behavior, not code structure.

### 3. Hunting for ambiguity

Every requirement is ambiguous until you've asked questions about it. Use this list systematically. Most bugs live in at least one of these categories.

| Category | Questions |
|---|---|
| **Empty and missing** | What if the input is empty, missing, or `None` (Python's "no value")? Zero items? |
| **Boundaries** | What happens exactly at each limit (0, 1, the maximum, the maximum + 1)? Is the limit inclusive? |
| **Size** | What if the input is huge (a million rows, a 2 GB file)? |
| **Format** | Uppercase or lowercase? Spaces? Leading zeros? Unicode (the standard that covers characters from every writing system)? Different date formats? |
| **Invalid input** | What counts as invalid, and what exactly happens then: an error, a default, a retry? |
| **Duplicates and order** | Are duplicates allowed? Does order matter? Is the output order defined? |
| **Ties** | When two items rank equally, which comes first? |
| **Units and precision** | Seconds or milliseconds? Dollars or cents? How is rounding done, and where? |
| **Time** | Which time zone? What about daylight-saving transitions (clocks jumping an hour) or leap years? |
| **Concurrency** | What if two users do this at the same moment (concurrency: several things happening at overlapping times)? (Module 11.) |
| **Failure** | What if the disk is full, the network drops, or a dependency (another system you rely on) is slow? (Module 19.) |
| **Security and privacy** | Who is allowed to do this? What data must never be logged (written to the program's record of what it did)? (Module 18.) |

You won't answer all of these for every task. The skill is noticing which ones matter, answering those, and explicitly marking the rest as non-goals.

### 4. Contracts: preconditions, postconditions, invariants

For a single function (a named block of code you can call), a precise way to state requirements is a **contract**. The *caller* is whatever code uses the function:

- **Precondition:** what must be true when the function is called. It's the caller's responsibility.
- **Postcondition:** what the function guarantees when it returns, provided the precondition held.
- **Invariant:** what stays true throughout, for example for a data structure between operations.

Example, splitting an amount of money among *n* people:

```python
def split_evenly(total_cents: int, n: int) -> list[int]:
    """
    Precondition:  total_cents >= 0 and n >= 1
    Postcondition: len(result) == n
                   sum(result) == total_cents
                   max(result) - min(result) <= 1
                   result is sorted from largest to smallest
    """
```

Notice how much the math does here. The three postconditions *define* correct behavior completely. Any implementation that satisfies them is correct, and you can turn each line into a test (Module 05). In the example, `>=` means "is at least", `len(result)` is the number of items in the list, and `sum`, `max`, `min` give the total, largest, and smallest. Notice also the choice of **integer cents** (whole numbers) instead of floating-point dollars (decimals stored approximately): that choice removes a whole category of rounding bugs (Module 09).

You also need to decide what happens when a precondition is violated. The two common choices are "raise an error" (stop with a clear error message; safer) and "behavior is undefined" (the caller must never do it). For anything that handles external input, choose the error.

### 5. Examples are specifications too

Concrete input/output examples are often clearer than prose, and LLMs (large language models, the AI systems behind coding assistants; Module 03) follow them very well. A table like this removes a lot of ambiguity:

| Input | Output | Why |
|---|---|---|
| `"1h30m"` | `5400` | typical |
| `"90m"` | `5400` | no upper bound per unit |
| `"30m1h"` | error | order is fixed |
| `"0s"` | `0` | zero is valid |

But examples alone are dangerous: an implementation can satisfy every example and still be wrong everywhere else. Combine **rules** (which cover everything) with **examples** (which make the rules concrete) and **tests** (which make the examples executable).

### 6. Anatomy of a task specification

Use this structure when delegating any non-trivial task, to an AI or to a person. See [lab/SPEC.md](lab/SPEC.md) for a complete example.

1. **Purpose.** One or two sentences on why this exists. Context helps the implementer make sensible choices you didn't anticipate.
2. **Interface.** How other code or people use it: function signatures (a function's name, inputs, and output type), command-line syntax (what you type in the terminal), API endpoints (the addresses a service answers requests at), file names. Exact names and types.
3. **Rules.** Numbered, precise, testable statements of behavior.
4. **Examples.** A table covering typical and edge cases.
5. **Errors.** What counts as invalid and exactly what happens.
6. **Constraints.** Language version, allowed dependencies, performance limits (how fast it must be, how much memory it may use), style.
7. **Non-goals.** What is deliberately out of scope. This prevents both gold-plating (adding unrequested polish) and the AI "helpfully" adding features.
8. **Definition of done.** How you'll check it, for example "all tests (automatic checks) in `test_x.py` pass; no new dependencies; code reviewed (read and approved by a teammate)."

### 7. Turning a spec into a prompt

A good delegation prompt is a spec with a little extra framing:

```
Context: I'm building a command-line timer in Python 3.11. Standard library only (no extra packages).

Task: Implement parse_duration in duration.py according to the spec below.

<paste spec>

Before writing code:
1. List any ambiguities you see in the spec and the assumption you would make for each.
2. Wait for my answer.

When writing code:
- Only create duration.py. Don't modify other files.
- Include a docstring that restates the rules.
```

(A **prompt** is the text you send to the AI. A **docstring** is the explanatory text placed inside a function.)

Useful techniques:

- **Ask for clarifying questions first.** Models will often find ambiguities you missed, if invited to.
- **Ask for assumptions to be listed.** Then you can accept or reject each one explicitly.
- **Limit scope explicitly.** Name the files it may touch.
- **Give the definition of done.** "The tests in X must pass" works far better than "make it work."
- **Don't over-specify implementation.** Specify behavior; let the implementer choose the method unless you have a reason (for example, a performance requirement).

### 8. Decomposition

Large tasks fail more often, with humans and especially with AI: the model loses track of requirements, makes inconsistent choices across files, and produces diffs (listings of exactly which lines changed) too big to review well. Break work into tasks that are:

- **Small:** reviewable in under 15 minutes; usually under ~200 changed lines.
- **Independently verifiable:** each task has its own test or check.
- **Ordered by dependency:** build the data model before the functions that use it, and the core logic before the user interface.
- **Vertical when possible:** a thin slice that works end to end (input → logic → output for one case) beats finishing every layer separately, because it exposes integration problems (parts that don't fit together) early.

Example: "a command-line timer" decomposes into (1) `parse_duration` with tests; (2) countdown logic with a fake clock for testing (a stand-in that lets a test control time instead of waiting); (3) the command-line interface (what the user types and sees in the terminal); (4) sound/notification at the end; (5) README (the project's front-page instructions file) with usage. Each is a separate delegation with its own spec.

### 9. Specs change, so record decisions

You'll discover new questions while implementing. When you do, update the spec, don't just patch the code. A short **decision log** ("2026-03-04: decided `90m` is valid because users type it; see issue #12") saves future readers, including your future self, from re-arguing the choice. ("Issue #12" is a numbered entry in the project's issue tracker, where tasks and bugs are recorded.)

## What we skip (and why)

- **Formal specification languages** (Z, TLA+, Alloy: mathematical notations for specs). Powerful but rarely used in typical product teams. We use their key idea, contracts, in plain language and code.
- **Heavyweight requirements documents** (IEEE 830-style SRS). Modern teams use short design docs and tickets; Module 25 covers design docs.
- **UML use-case diagrams** (a standard drawing style for who uses a system and how). Given/When/Then and examples carry the same information and are directly testable.
- **Requirements elicitation techniques for large organizations** (stakeholder workshops, interviews). Touched on in Module 27.

## How AI gets this wrong

| Failure | What it looks like | Prevention |
|---|---|---|
| **Silent gap-filling** | The spec doesn't mention uppercase; the AI accepts `1H` because that's "friendlier." | Ask the model to list assumptions before coding; add a non-goals section. |
| **Over-helpfulness** | Adds days, milliseconds, and natural-language parsing nobody asked for. | Non-goals; "implement only what is specified." |
| **Dropping requirements in long specs** | Satisfies rules 1–5 and forgets rule 7. | Number rules; ask the model to map each rule to the code or test that satisfies it. |
| **Following examples instead of rules** | Handles every example in the table but nothing outside it. | Include rules *and* examples; test with inputs not in the spec. |
| **Over-permissive input handling** | Uses `str.isdigit()` or `\d` (a pattern in a regular expression, a compact notation for matching text), which accept non-ASCII digits (digits from other scripts) like `١`; strips whitespace "to be safe." | State exactly which characters are allowed; test with unusual characters. |
| **Agreeing that a vague spec is clear** | You ask "Is this spec clear?"; it says yes. | Ask instead: "List 10 questions a careful tester would ask about this spec." |
| **Spec drift during iteration** | After several rounds of fixes, earlier requirements quietly regress. | Keep the acceptance tests and rerun them after every change. |

## Labs (open-source LLM)

### Lab 2.1: Vague prompt vs. precise spec

- **Goal:** measure, not just feel, the effect of specification quality.
- **Setup:** [lab/SPEC.md](lab/SPEC.md) and [lab/test_duration.py](lab/test_duration.py). Small and large local models. Use `ollama run` or a fresh Aider session each time so earlier attempts don't leak into the context (the earlier conversation the model can see). **Don't show the tests to the model.**
- **Steps:**
  1. Create a fresh folder and copy in `test_duration.py` only.
  2. **Vague condition.** Prompt: *"Write a Python function parse_duration(text) in duration.py that converts strings like '1h30m' into seconds."* Save the result as `duration.py` and run `python3 -m pytest -q test_duration.py` (`pytest` is a Python tool that runs a file of tests; `-q` means quiet, short output). Record the number of tests passed out of 30.
  3. Repeat the vague condition 3 times with each model (new session each time). Record all results.
  4. **Precise condition.** Paste the full contents of `SPEC.md` as the prompt. Repeat 3 times per model. Record results.
  5. **Precise + clarifying questions.** Use the prompt template from §7, which asks for ambiguities first. Answer the model's questions, then let it implement. Repeat once per model.
  6. Make a table: condition × model × run → tests passed. Compute the mean per condition.
  7. For the best-scoring run, read the failing tests (if any). Is the spec at fault, or the model?
- **What to look for:** vague prompts typically fail on spaces, uppercase, decimals, ordering, and repeated units, because the model chose permissive behavior. Even precise specs sometimes miss rule 7 (error message contents) or the non-ASCII digit case.
- **Deliverable:** results table, mean pass rates, and a paragraph explaining the biggest sources of failure.

### Lab 2.2: Let the AI interview you

- **Goal:** use the model as an ambiguity detector.
- **Setup:** larger local model.
- **Steps:**
  1. Pick one of these one-line requests: *"a function that checks whether a password is strong,"* *"a script that renames photos by the date they were taken,"* or *"a function that splits a bill among friends with tip."*
  2. Write your own list of ambiguities using the table in §3. Spend 10 minutes. Don't use AI yet.
  3. Prompt: *"I need <request>. Before writing any code, list every question a careful engineer and tester would ask about the requirements. Group them by category."*
  4. Compare lists. Mark questions only you found, only the AI found, and both found.
  5. Answer the important questions and write a full spec using the structure in §6.
  6. Hand the spec to a classmate. Without talking to you, they write 5 acceptance examples. If any of their expected outputs differs from yours, your spec was ambiguous there. Fix it.
- **Deliverable:** both question lists, the comparison, your final spec, and the classmate's examples with any disagreements resolved.

### Lab 2.3: Decompose and delegate

- **Goal:** practice breaking work into verifiable tasks.
- **Setup:** larger local model; Aider in a fresh git repo (a project folder tracked by git; see Module 00).
- **Steps:**
  1. Feature: *"A command-line tool `timer` that takes a duration like `1h30m`, counts down showing the remaining time each second, and beeps when done. `timer --help` shows usage (a short summary of how to use the tool)."*
  2. Write a decomposition into 3–5 tasks. For each: a one-line goal, its inputs and outputs, and how you'll verify it.
  3. Delegate the tasks to Aider *one at a time*, in order, each with its own mini-spec. Use your `parse_duration` from Lab 2.1 as task 1.
  4. After each task, review the diff (`git diff HEAD~1`, which shows what the latest commit changed) and run your verification before moving on.
  5. In a separate branch (an independent line of work in git, so experiments don't disturb your main work), try the opposite: give Aider the whole feature in one prompt. Compare the size of the diff, the number of problems you found, and how long the review took.
- **Deliverable:** decomposition, per-task verification notes, and the comparison with the one-shot approach.

## Review checklist

Use this on any spec, ticket, or prompt before delegating:

- [ ] Is the purpose stated, so the implementer can make sensible unstated choices?
- [ ] Are names, types, and signatures exact?
- [ ] Is every rule numbered and testable?
- [ ] Do examples cover typical cases, boundaries, and invalid input?
- [ ] Is invalid input defined, along with what happens?
- [ ] Are constraints stated (versions, dependencies, performance)?
- [ ] Are non-goals listed?
- [ ] Is there a definition of done that someone else could check?
- [ ] Did I ask "what if" for empty, boundary, format, duplicate, tie, unit, and time cases?
- [ ] Is the task small enough to review in under 15 minutes?

## Exercises

All closed-AI (no AI tools allowed).

1. Classify each as functional, non-functional, or constraint: (a) "Exports reports as CSV" (comma-separated values, a plain-text table format). (b) "Must not use any GPL-licensed library" (GPL is a software license with strict sharing rules). (c) "Search results appear within one second." (d) "Users can reset their password by email." (e) "Runs on a Raspberry Pi."
2. Rewrite as testable acceptance criteria: "The app should handle large files quickly and give helpful errors."
3. List eight ambiguity questions for: "Write a function that returns the top 3 scores from a list."
4. Write the contract (preconditions and postconditions) for `top_k(scores: list[int], k: int) -> list[int]`. Decide what to do about ties and about `k > len(scores)`.
5. Here's an implementation of `split_evenly` from §4. Does it meet every postcondition? If not, give a failing input.
   ```python
   def split_evenly(total_cents, n):
       share = total_cents // n
       result = [share] * n
       result[0] += total_cents - share * n
       return result
   ```
6. The spec in [lab/SPEC.md](lab/SPEC.md) leaves at least one question open. Find one, and propose wording that resolves it.
7. Decompose "add user accounts with login to a note-taking web app" into 5–8 delegable tasks, ordered by dependency, each with a verification method.
8. ★ An implementer of `parse_duration` uses `text.strip()` before parsing "to be robust." Which rules does this break? Argue whether robustness here is a feature or a bug, considering where the input comes from.
9. ★ Write a spec for a function `normalize_phone(text, country)` that turns user-typed phone numbers into a standard format. Stop when you have 12 rules. Which three rules do you expect an AI to get wrong without being told, and why?

## Key takeaways

- AI implements what you said and guesses the rest. Specification is now the engineer's main lever on correctness.
- Cover functional requirements, quality attributes, and constraints; leaving any one out invites guessing.
- Hunt ambiguity systematically: empty, boundaries, format, invalid, duplicates, ties, units, time, concurrency, failure, security.
- Contracts (preconditions, postconditions, invariants) turn vague intent into checkable statements.
- Rules + examples + tests together make a strong spec. Any one alone is weak.
- Decompose into small, verifiable tasks, and list non-goals to stop scope creep.

## Further reading

- Gojko Adzic, *Specification by Example*, Manning, 2011.
- Bertrand Meyer, "Applying 'Design by Contract'," *IEEE Computer*, 1992. The original article on contracts.
- Karl Wiegers and Joy Beatty, *Software Requirements*, 3rd ed., Microsoft Press, 2013. Chapters on writing good requirements.
- Martin Fowler, "Given When Then," [martinfowler.com/bliki/GivenWhenThen.html](https://martinfowler.com/bliki/GivenWhenThen.html).
