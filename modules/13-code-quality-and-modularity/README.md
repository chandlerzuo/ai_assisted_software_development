# Module 13: Code Quality & Modularity

> **Slides:** [lecture deck](../../slides/13-code-quality-and-modularity/index.html), with animated visualizations and demos
> **Replaces / compresses:** the "style, decomposition, and refactoring" parts of CS1/CS2 and an introductory software engineering course; the refactoring material from *Refactoring* (Fowler) and *A Philosophy of Software Design* (Ousterhout).
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 01 Reading programs, 04 Tools of the trade, 05 Testing fundamentals, P1.

## Why this matters

An AI coding agent can produce a thousand working lines in a few minutes. Six weeks later, someone asks for a small change, such as "allow refunds for partially attended events," and nobody can make it safely: the agent included. The refund logic is copied into four places, each slightly different. A single 400-line function mixes HTTP parsing (reading incoming web requests, Module 12), pricing, database writes (saving data permanently, Module 15), and email. Every change breaks something unrelated.

Code quality is not about aesthetics. It is about the **cost of the next change**. Code is read and modified far more often than it is written, and when AI does most of the writing, *reading and modifying* is nearly all that is left for humans. Code that is hard for a human to understand is also hard for an AI to modify correctly: the model only sees part of the codebase (the full body of source code in a project) at once (Module 03), so tangled code with hidden dependencies leads to edits that are locally plausible and globally wrong.

**Key terms.** *Refactoring* means reorganizing code without changing what it does. A *function* is a named, reusable block of code. A *module* is a unit of code with a clear boundary, such as a file. A *test* is a small program that checks that code gives the expected result (Module 05). A *code smell* is a surface sign that code may be hard to change.

Your job in this module is to learn to recognize code that will be expensive to change, to describe *why* in precise terms, and to direct an AI to restructure it safely, using tests as a safety net.

## Learning objectives

After this module, students can:

- **Explain** complexity in Ousterhout's terms (change amplification, cognitive load, unknown unknowns) and connect each to concrete code features.
- **Identify** common code smells (long functions, duplication, feature envy, primitive obsession, shotgun surgery, flag arguments, deep nesting) in AI-generated code.
- **Evaluate** a module's boundaries using cohesion, coupling, and the "deep module" criterion.
- **Choose** names, function signatures, and error-handling styles that make intent obvious.
- **Plan** a refactoring as a sequence of small, behavior-preserving steps, each verified by tests.
- **Direct** an AI agent to perform a refactor without changing behavior, and **verify** that it didn't.
- **Distinguish** refactoring (structure changes, behavior preserved) from rewriting, and know when each is justified.

## Core concepts

### 1. What "complexity" means

John Ousterhout defines complexity as *anything about the structure of a system that makes it hard to understand and modify*. It shows up in three ways:

| Symptom | What it looks like | Example |
|---|---|---|
| **Change amplification** | A simple change requires edits in many places | The ticket service fee (`0.05`) is hard-coded in nine files |
| **Cognitive load** | You must hold a lot in your head to make a change safely | To change pricing you must know that `process()` mutates a global cache that `render()` reads later |
| **Unknown unknowns** | It isn't obvious what you need to know or change | Changing a date format breaks an unrelated nightly report that parses the log line |

Unknown unknowns are the worst. With the first two, at least you know the cost up front.

Complexity is **incremental**: no single commit makes a codebase unmaintainable. AI agents speed this up, because each change is small, plausible, and reviewed on its own, while the overall structure decays unnoticed. Someone has to look at the whole.

### 2. Readability at the line and function level

**Names carry most of the meaning.** Compare:

```python
def calc(d, f):
    t = 0
    for x in d:
        if x[2] and not f:
            t += x[1] * 1.08
        else:
            t += x[1]
    return t
```

```python
SALES_TAX_RATE = 0.08

def order_total(line_items: list[LineItem], tax_exempt: bool) -> Decimal:
    total = Decimal("0")
    for item in line_items:
        if item.taxable and not tax_exempt:
            total += item.price * (1 + Decimal(SALES_TAX_RATE))
        else:
            total += item.price
    return total
```

The second version has the same behavior and shape, but a reader can now check it against the requirements. (It also surfaces a bug the first one hid: money as floats. Module 09.)

Guidelines that hold up in practice:

- **Names describe what, not how.** `active_users`, not `filtered_list`. Booleans read as questions: `is_expired`, `has_seats_available`.
- **Units in names when ambiguous.** `timeout_seconds`, `price_cents`.
- **Functions do one thing at one level of abstraction.** A function that both computes a discount and formats an HTTP response is doing two things.
- **Avoid flag arguments.** `send(msg, True, False)` is unreadable. Prefer two functions or named options: `send(msg, urgent=True)`.
- **Reduce nesting with early returns (guard clauses).**

```python
# Deeply nested
def book(user, event, qty):
    if user is not None:
        if event.is_open:
            if qty <= event.remaining:
                return reserve(user, event, qty)
            else:
                raise SoldOut()
        else:
            raise EventClosed()
    else:
        raise NotAuthenticated()

# Guard clauses: the "happy path" reads straight down
def book(user, event, qty):
    if user is None:
        raise NotAuthenticated()
    if not event.is_open:
        raise EventClosed()
    if qty > event.remaining:
        raise SoldOut()
    return reserve(user, event, qty)
```

- **Comments explain *why*, not *what*.** `# retry because the payment provider returns 503 during deploys` is valuable. `# increment i` is noise. AI output is often full of what-comments and missing why-comments. In review, ask for the why.

### 3. Modules, cohesion, and coupling

A **module** is any unit with an interface (what outsiders use) and an implementation (the hidden inside):  a function, a class, a file, a package, a service. Two measures describe how well code is divided into modules:

- **Cohesion:** how strongly the contents of a module belong together. High is good. A `pricing` module containing fee calculation, discounts, and tax rules is cohesive. A `utils.py` containing date parsing, retry logic, and an email template is not.
- **Coupling:** how much one module depends on the internals of another. Low is good. If `notifications.py` reads `booking._internal_state["seats"]` (a leading underscore marks a name as private), the two are tightly coupled: changing booking's internals breaks notifications.

Kinds of coupling, from worst to most acceptable:

1. **Content coupling:** reaching into another module's private data.
2. **Global/shared state:** modules communicate through mutable globals.
3. **Control coupling:** passing flags that tell another module what to do internally.
4. **Data coupling:** passing just the data needed, through a defined interface. This is the goal.

**Temporal coupling** is a hidden variant: "you must call `init()` before `load()` before `run()`." AI-generated code produces it often. Prefer designs where an object (a bundle of data and functions, Module 14) is ready to use as soon as it's constructed.

### 4. Deep modules and information hiding

Ousterhout's most useful idea: **a good module has a simple interface and a lot of functionality behind it.** Think of the module as a rectangle. The width of the top edge is the interface; the area is the functionality.

```
Deep module (good)            Shallow module (bad)
┌───┐                         ┌───────────────────────┐
│   │  simple interface       │                       │ complex interface
│   │                         └───────────────────────┘ little functionality
│   │  lots hidden
│   │
└───┘
```

A file system's `open/read/write/close` is deep: four calls hide caching (keeping recent data in fast memory), disk layout, permissions, and journaling (a log that protects against crashes mid-write). A class with `get_x()`, `set_x()`, `get_y()`, `set_y()` that just wraps a dictionary is shallow. It adds interface without hiding anything.

**Information hiding** means each module hides a *design decision* that might change, such as the storage format, the payment provider, or the pricing formula. When that decision changes, only one module changes. To find module boundaries, ask: *"What is likely to change, and can I put each such decision behind a wall?"*

### 5. Don't Repeat Yourself, and when to repeat yourself

**DRY** means every piece of *knowledge* should have one authoritative representation. Duplicated *knowledge* (the refund rule in four places) is dangerous, because the copies drift apart.

But not every pair of similar-looking lines is duplicated knowledge. Two functions that happen to look alike today but represent different business rules should stay separate. Merging them creates a false abstraction that breaks when one rule changes. A useful heuristic is the **rule of three**: tolerate duplication twice, and abstract on the third occurrence once you understand what really varies.

AI tools fail in both directions. They copy-paste logic instead of reusing an existing function they can't see, and when asked to "clean up," they invent premature abstractions with five parameters to cover every case.

### 6. Code smells: a review vocabulary

Smells are not bugs. They are signs that the structure will make future changes expensive. Learn the names, because naming a problem precisely makes your review comments (and your prompts) actionable.

| Smell | Signal | Typical fix |
|---|---|---|
| Long function | Over ~40 lines, several comment-headed "sections" | Extract function per section |
| Large class / god object | One class every feature touches | Split by responsibility |
| Duplicated logic | Same rule in several places | Extract and reuse |
| Long parameter list | 5+ parameters, often passed together | Introduce a parameter object (one small record that bundles related parameters) |
| Primitive obsession | Money as `float` (a decimal-point number that is slightly inexact, Module 09), IDs as bare `str`, status as magic strings | Small value types / enums (a fixed list of allowed values) |
| Feature envy | A function mostly uses another object's data | Move it to that object |
| Shotgun surgery | One change requires edits in many files | Consolidate the decision |
| Divergent change | One file changes for many unrelated reasons | Split it |
| Dead code | Unused functions, unreachable branches | Delete (git, the version-control tool, remembers; Toolkit T1) |
| Speculative generality | Hooks, options, abstractions with one user | Remove until needed |
| Magic numbers | `if retries > 3`, `* 0.05` | Named constants |

### 7. Refactoring safely

**Refactoring** means changing the structure of code without changing its observable behavior. The discipline:

1. **Get tests in place first.** If the code has none, write *characterization tests* (tests that record what the code does today, right or wrong) that pin down current behavior (including behavior you think is wrong; note those and fix them separately).
2. **Make one small change at a time:** rename, extract function, move, inline, introduce parameter object.
3. **Run the tests after each step.** Commit (save a snapshot of your changes in git) after each green (passing) step.
4. **Never mix refactoring with behavior changes in the same commit.** Reviewers can't tell which diff lines are intentional changes.

Common refactoring moves:

- **Extract function:** pull a coherent block into a named function.
- **Inline:** the reverse, when an abstraction adds nothing.
- **Rename:** the cheapest high-value refactor.
- **Move function:** put behavior next to the data it uses.
- **Replace conditional with polymorphism** (letting different kinds of objects supply their own version of a behavior) **or a lookup table** (Module 14).
- **Introduce parameter object / value object.**
- **Split phase:** separate "parse input" from "compute" from "format output."

**Refactor vs. rewrite.** Rewrites from scratch are tempting with AI ("just regenerate it cleanly"), but they throw away the bug fixes and edge-case handling accumulated in the old code, often invisibly. Rewrite only when the code is small, well specified, and covered by tests that the new version must pass.

### 8. Automated quality tools

Let machines check what machines can check, so human review can focus on design:

- **Formatters** (`ruff format`, `black`, `prettier`): programs that automatically rewrite code into one consistent layout, eliminating style debates entirely.
- **Linters** (`ruff`, `eslint`): programs that scan code without running it and flag likely mistakes, such as unused variables, shadowed names (a new variable reusing an existing name), and risky patterns.
- **Type checkers** (`mypy`, `pyright`, `tsc`): catch whole classes of errors before running. A *type* says what kind of value something is (a number, text, a list); *type hints* are annotations such as `price: int` that declare it. They also act as documentation the AI reads and respects.
- **Complexity metrics:** cyclomatic complexity (number of independent paths through a function, roughly one plus the number of `if`s and loops) is a rough smell detector. Above ~10 deserves a look.

Configure these in the repo and run them in CI (continuous integration: a server that automatically runs checks on every code change; Module 20), so the AI's output is held to the same standard as everyone else's.

## What we skip (and why)

- **Style-guide memorization** (where braces go, line lengths). Formatters handle it.
- **Exhaustive refactoring catalogs.** We cover the ~8 moves that make up most real refactoring work. Fowler's catalog is a reference, not a syllabus.
- **Software metrics theory** (Halstead, maintainability indices). Rarely used in practice and weakly predictive.
- **Hand-performing large mechanical refactors.** Agents and IDE refactoring tools do these well. Your job is to plan and verify them.

## How AI gets this wrong

| Failure mode | What it looks like | Why it happens | How to detect / prevent |
|---|---|---|---|
| **Reinventing existing helpers** | A new `parse_date()` when `utils/dates.py` already has one | The agent didn't have that file in context | Point the agent at relevant modules; search for duplicates in review (`grep`, a command that searches files for matching text, for similar names) |
| **Silent behavior change during "refactor"** | Error handling dropped, an edge case "simplified" away, default changed | Models optimize for clean-looking output, not equivalence | Require tests to pass before and after; diff carefully; ask "list every behavior difference" |
| **Over-abstraction** | Factories, strategy registries, and config objects for a 30-line script | Training data includes enterprise code; "clean" is associated with layers | Ask "how many callers does this abstraction have?" Push back to the simplest design |
| **Comment noise** | Comments restating each line; stale comments after edits | Models narrate | Ask for why-comments only; delete what-comments |
| **God functions** | One 200-line function from a single prompt | One prompt became one function | Specify module/function structure in the prompt |
| **Inconsistent conventions** | Mixed naming styles, error styles, and logging styles across files | Each generation is independent | Repo conventions file (e.g., `CONVENTIONS.md`) passed as context; linters |
| **Mixing refactor and feature** | "While I was here, I also changed…" | Agents try to be helpful | One task per prompt; reject mixed diffs |

## Labs (open-source LLM)

### Lab 13.1: Refactor a big ball of mud

- **Goal:** Restructure an AI-generated monolithic script without changing its behavior.
- **Setup:** The largest model your machine runs comfortably. Aider (a terminal AI coding assistant) in a fresh git repo (a folder whose history git tracks). Starter file: [`lab/ticket_report.py`](lab/ticket_report.py), which reads a CSV file (comma-separated values: a plain-text table, one row per line, columns split by commas; see `lab/sales.csv`).
- **Steps:**
  1. Read `ticket_report.py` without AI help. In your lab report, list every smell you find, using the vocabulary from Section 6, with line numbers.
  2. **Characterization tests first.** Prompt the agent: *"Write pytest characterization tests for `ticket_report.py` that pin down its current behavior exactly, including edge cases: empty input, refunded tickets, events with no sales, and malformed rows. Do not modify `ticket_report.py`."* Review the tests. Do they actually check output values, or just that the code runs? Run them; all must pass. Commit.
  3. Write a refactoring plan of 4–6 small steps (for example: extract parsing; extract the fee calculation into one function; introduce a `Sale` dataclass, a Python class that is mostly a labeled bundle of fields; split phase into parse → compute → format; replace magic numbers with constants).
  4. Give the agent **one step at a time**: *"Perform only this refactoring: <step>. Do not change behavior. Do not change the tests."* After each step, run the tests, read the diff, and commit.
  5. Then try the opposite approach on a fresh branch (a separate line of work in git that doesn't disturb the main one): *"Refactor this file to be clean and well-structured."* Compare the two results.
- **What to look for:** In step 5, the one-shot approach usually changes behavior somewhere (a rounding difference, a dropped error case) or edits the tests to make them pass. Did your characterization tests catch it?
- **Deliverable:** Smell list, plan, the commit history of the step-by-step refactor, and a comparison with the one-shot refactor that lists every behavior difference you found.

### Lab 13.2: Conventions as context

- **Goal:** Measure how much a written conventions file improves consistency of AI output.
- **Setup:** Small model (fast iteration) and your P2 repo (your Project 2 code repository), or the lab starter.
- **Steps:**
  1. Ask the agent to add two new endpoints (URLs a web service answers, Module 12) or functions in separate sessions with no extra context. Note the naming, error-handling, and logging styles it uses.
  2. Write a `CONVENTIONS.md` (~20 lines): naming rules, how errors are raised and returned, logging format, money as integer cents, where shared helpers live.
  3. Repeat step 1 with the conventions file in context (`aider --read CONVENTIONS.md`, which loads the file read-only into the model's prompt).
  4. Add `ruff` (lint + format) and `mypy` to the repo (install with `pip install ruff mypy`; pip is Python's package installer) and run them on both outputs.
- **What to look for:** Which conventions does the model follow reliably, and which does it ignore? Which violations do the tools catch automatically?
- **Deliverable:** Your `CONVENTIONS.md`, a before/after table of convention violations, and the linter/type-checker output.

### Lab 13.3: Find the boundaries in P2

- **Goal:** Apply information hiding to your P2 service design.
- **Steps:**
  1. List five design decisions in P2 that might change (for example: database engine, payment method, pricing rules, notification channel, seat-hold duration).
  2. For each, identify which files currently "know" about it (`grep` helps: it lists every line containing a given word). Count them.
  3. Ask the model: *"Here is my file structure and the list of decisions. Propose module boundaries so each decision is hidden in one module. Explain the interface of each module."* Critique the proposal: which suggestions are deep modules, and which are shallow wrappers?
- **Deliverable:** A table of decision → current files → proposed owning module, plus your critique.

## Review checklist

- [ ] Can I tell what each function does from its name and signature alone?
- [ ] Does each function do one thing at one level of abstraction?
- [ ] Are there magic numbers or strings that should be named constants or enums?
- [ ] Does this change duplicate logic that already exists elsewhere? (Search for it.)
- [ ] Does any module reach into another's internals or rely on shared mutable state?
- [ ] Is there hidden temporal coupling (calls that must happen in a specific order)?
- [ ] Are new abstractions justified by more than one current use?
- [ ] Do comments explain *why*, and are they still accurate?
- [ ] If this is a refactor: is behavior unchanged, are tests unchanged, and is it free of feature changes?
- [ ] Do the formatter, linter, and type checker pass?

## Exercises

1. **Name it.** For each snippet your instructor provides, name the code smell(s) present and propose a one-sentence fix.
2. **Rename.** Rewrite only the names in the `calc(d, f)` function from Section 2 so a reader can verify it against this requirement: "Taxable items are charged 8% sales tax unless the customer is tax-exempt."
3. **Guard clauses.** Rewrite a provided 5-level nested function using early returns. Then list the conditions in the order they are checked, and explain whether reordering them would change behavior.
4. **Cohesion audit.** Given a `utils.py` with 12 functions, group them into cohesive modules and name each module.
5. **Coupling.** For a provided pair of modules, identify the type of coupling (content, global, control, data) and propose a change that reduces it.
6. **Deep or shallow?** Classify five given class interfaces as deep or shallow and justify each in one sentence.
7. **DRY or not?** Two functions compute "late fee" for library books and "late fee" for event ticket transfers using identical formulas. Should they be merged? Argue both sides, then decide.
8. ★ **Refactoring plan.** Given a 150-line function, write a sequence of 5–8 behavior-preserving steps, and say which test(s) protect each step.
9. ★ **Spot the behavior change.** Given a before/after "refactor" diff produced by an AI, list every observable behavior difference (there are at least three).
10. ★ **Rewrite or refactor?** For three described legacy scenarios, decide whether to refactor incrementally or rewrite, and justify it with risk and test coverage.

## Key takeaways

- Code quality is the cost of the next change. With AI writing the code, humans spend most of their time reading and changing it.
- Complexity shows up as change amplification, cognitive load, and unknown unknowns. Name which one you're seeing.
- Aim for high cohesion, low coupling, and deep modules that hide decisions likely to change.
- DRY applies to knowledge, not to lines that happen to look alike.
- Refactor in small, tested, behavior-preserving steps. Never mix refactoring with feature changes.
- Give AI your conventions explicitly, and enforce them with formatters, linters, and type checkers.

## Further reading

- John Ousterhout, *A Philosophy of Software Design*, 2nd ed. (2021). Chapters 2–5 and 10 are essential.
- Martin Fowler, *Refactoring: Improving the Design of Existing Code*, 2nd ed. (2018). Chapters 1–3, and use the catalog as a reference.
- David Parnas, "On the Criteria To Be Used in Decomposing Systems into Modules," *Communications of the ACM* (1972). The original paper on information hiding.
- Michael Feathers, *Working Effectively with Legacy Code* (2004). Characterization tests; also used in Module 22.
- [Ruff documentation](https://docs.astral.sh/ruff/) and [mypy documentation](https://mypy.readthedocs.io/).
