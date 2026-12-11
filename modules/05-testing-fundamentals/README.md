# Module 05: Testing Fundamentals

> **Slides:** [lecture deck](../../slides/05-testing-fundamentals/index.html), with animated visualizations and demos
> **Replaces / compresses:** the testing chapters of Intro to Software Engineering; unit testing usually scattered across CS1/CS2; a little of a dedicated software-testing elective (test design techniques, coverage, mutation testing).
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** Modules 01–04.

## Why this matters

When an AI writes your code, tests become the main way you know whether it works, and the main way you keep it working when the AI changes it again next week. In this course's workflow, *tests are where the engineer's judgment becomes executable.*

Writing tests is not the hard part. AI tools produce tests instantly. The hard part is knowing whether a test suite deserves trust. A suite (the full collection of tests for a program) can have 100% line coverage (every line ran at least once during testing) and still miss a bug at the boundary (the edge between two cases, like exactly 5 kg). Tests written by reading the code (rather than the spec) faithfully lock in whatever bugs the code has. Tests that mock everything (swap real parts for fake stand-ins) verify only that the stand-ins were called. An agent (an AI that takes actions on its own, such as editing files and running commands) told to "make the tests pass" might weaken the tests.

This module teaches you how to choose test inputs systematically, how to decide what the correct output is, and how to measure how strong a suite actually is. You'll use these skills in every project and in every code review for the rest of your career.

## Learning objectives

After this module, students can:

- **Explain** what a test, an assertion, and a test oracle are, and why tests are evidence rather than proof.
- **Write** readable unit tests with pytest (Python's most common testing tool) using Arrange-Act-Assert, parametrization, and expected-exception checks.
- **Design** test inputs with equivalence partitioning, boundary value analysis, and decision tables.
- **Choose** an oracle: known answers, properties, inverses, reference implementations, or metamorphic relations.
- **Use** test doubles (stubs, fakes, mocks) appropriately, and recognize over-mocking.
- **Interpret** line and branch coverage, and explain their limits.
- **Measure** a test suite's strength with mutation testing.
- **Review** AI-written tests and detect tautological, implementation-locked, or weakened tests.

## Core concepts

### 1. What a test is

A **test** is a small program that runs your code on a chosen input and checks the result against an expectation. The check is an **assertion** (a statement that must be true, or the test fails). The source of the expected answer is the **oracle** (whatever tells you what the right answer is: the spec, a hand calculation, another program).

```python
def test_light_domestic_parcel():
    cost = shipping_cost(0.5, "US")   # run the code on a chosen input
    assert cost == 500                # compare against the oracle's answer
```

A passing test shows that the code behaved correctly *on that input*. It says nothing directly about other inputs. Tests can show the presence of bugs (mistakes in the code), never their absence (Dijkstra, a pioneering computer scientist). So choosing *which* inputs to test is the core skill.

Kinds of tests (more in Module 21):

| Kind | Scope | Speed | Example |
|---|---|---|---|
| **Unit** | One function or class, isolated | Milliseconds | `shipping_cost(5.1, "US") == 900` |
| **Integration** | Several components together, often with a real database (organized storage that keeps data between runs) or file system | Seconds | The API (the interface other programs call) saves an order and it's readable back |
| **End-to-end** | The whole system as a user sees it | Seconds to minutes | Click "checkout" in a browser (automated by a script) |

This module focuses on unit tests, where test-design technique is easiest to see.

### 2. Anatomy of a good unit test (pytest)

```python
import pytest
from shipping import shipping_cost


def test_express_doubles_base_cost_for_domestic():
    # Arrange: set up inputs
    weight, country = 1, "US"
    # Act: call the code
    cost = shipping_cost(weight, country, express=True)
    # Assert: check the outcome
    assert cost == 1000


@pytest.mark.parametrize("weight, expected", [
    (1, 500),      # upper boundary of the first tier
    (1.01, 800),   # just above it
    (5, 800),
    (5.1, 900),
])
def test_base_cost_tiers(weight, expected):
    assert shipping_cost(weight, "US") == expected


def test_rejects_weight_above_limit():
    with pytest.raises(ValueError):
        shipping_cost(30.01, "US")
```

In the code above, `@pytest.mark.parametrize` (a **decorator**, a line starting with `@` that modifies the function below it) reruns one test once per row of data. `pytest.raises(ValueError)` passes only if the code raises that error (an error signal the code deliberately throws for bad input). Run with `python3 -m pytest -q` (runs pytest on the current folder; `-q` means quiet output). pytest finds files named `test_*.py` and functions named `test_*`.

Properties of good tests:

- **Named for the behavior** they check, so a failure message explains itself.
- **One reason to fail.** Each test checks one behavior.
- **Deterministic.** Same result every run. No dependence on the current time, randomness, network, or test order unless controlled (for example, by fixing the random **seed**, the starting number that makes "random" output repeatable).
- **Independent.** Tests don't share mutable state (data that can change, which one test could alter and another then see) or depend on running in sequence.
- **Fast.** Unit tests run in milliseconds, so people run them constantly.
- **Test behavior, not implementation.** Assert on outputs and observable effects, not on private details, so refactoring (restructuring code without changing what it does) doesn't break tests needlessly.

### 3. Choosing inputs: equivalence partitioning

Most input spaces are too big to test exhaustively. **Equivalence partitioning** divides inputs into classes the spec treats the same way. Test at least one input from each class, including invalid classes.

For `shipping_cost` (spec in [lab/shipping.py](lab/shipping.py)):

| Parameter | Valid classes | Invalid classes |
|---|---|---|
| `weight_kg` | (0, 1], (1, 5], (5, 30] | ≤ 0, > 30 |
| `country` | `"US"`, other 2-letter uppercase | lowercase, wrong length, non-letters, empty |
| `express` | `True`, `False` | (not specified: is `"yes"` allowed?) |

### 4. Boundary value analysis

Bugs cluster at boundaries: `<` instead of `<=`, off-by-one loops (counting one too many or too few), rounding at the edge. For each boundary, test **just below, on, and just above**:

```
weight:   0 | 0.01 ........ 1 | 1.01 ........ 5 | 5.01 ......... 30 | 30.01
       invalid  valid    tier 1    tier 2     tier 2    tier 3     tier 3   invalid
          ▲       ▲         ▲        ▲          ▲         ▲          ▲        ▲
                     test each of these points
```

The "started kilogram" rule creates more boundaries: 6.0 → 900, 6.01 → 1000. Each new rule in a spec usually adds boundaries.

### 5. Decision tables for combinations

When rules interact, list the combinations. Express and international interact through rule 5 (the fee is added *after* doubling):

| express | international | Expected for 1 kg |
|---|---|---|
| no | no | 500 |
| yes | no | 1000 |
| no | yes | 500 + 1500 = 2000 |
| yes | yes | 500 × 2 + 1500 = 2500 (**not** (500 + 1500) × 2 = 4000) |

The last row is exactly where an implementation that applies the steps in the wrong order fails. You find these rows by reading the spec for words like "after," "unless," "only if," and "except."

With many parameters, all combinations become too many (10 yes/no options give 1,024). **Pairwise testing** covers every *pair* of values at least once, which catches most interaction bugs with far fewer tests.

### 6. Special values worth trying

Keep a personal list and use it on every function:

- **Numbers:** 0, 1, −1, the smallest/largest allowed, just outside the allowed range, very large, floats (decimal numbers) like 0.1 and 1e-9 (a billionth), `NaN` ("not a number", the result of invalid math like 0/0), infinity.
- **Strings:** empty `""`, a single character, whitespace only, leading/trailing spaces, very long, Unicode (the standard covering all world scripts and emoji: `"é"`, `"١"`), mixed case, special characters (`'`, `"`, `;`, `\n`).
- **Collections:** empty, one element, two elements, duplicates, already sorted, reverse sorted, very large.
- **Optional values:** `None` (Python's "no value"), a missing key (a lookup name that isn't there).
- **Time:** midnight, end of month, February 29, daylight-saving transitions (clocks jumping an hour), time zones.

### 7. Oracles: how do you know the right answer?

| Oracle | Idea | Example |
|---|---|---|
| **Known answer** | Compute it by hand from the spec. | `shipping_cost(5.1, "US") == 900` |
| **Property / invariant** | Check something that must hold for every input. | For `split_evenly` (splits an amount into n nearly equal parts), `sum(result) == total` and `max - min <= 1` |
| **Inverse** | Apply the opposite operation and get back the input. | `decode(encode(x)) == x` (encoding turns data into another format, decoding reverses it) |
| **Reference implementation** | Compare against a slow but obviously correct version, or a trusted library. | Your new sort vs. Python's built-in `sorted` (**differential testing**: run two implementations and compare) |
| **Metamorphic relation** | Relate outputs of related inputs, even if you can't compute either directly. | Heavier parcels never cost less: `w1 < w2 ⇒ cost(w1) ≤ cost(w2)` (`⇒` reads "implies") |

Known answers must come **from the spec, not from running the code.** If you run the code to find out what it returns and then paste that into the assertion, you've written a test that asserts whatever the code currently does, bugs included. This is the single most common flaw in AI-generated tests.

### 8. Property-based testing

Instead of choosing inputs yourself, describe a *property* and let a library (reusable code written by others) generate hundreds of inputs, including nasty edge cases. In Python, use **Hypothesis**:

```python
from hypothesis import given, strategies as st

@given(st.floats(min_value=0.01, max_value=30), st.floats(min_value=0.01, max_value=30))
def test_heavier_never_cheaper(w1, w2):
    low, high = sorted([w1, w2])
    assert shipping_cost(low, "US") <= shipping_cost(high, "US")
```

In the code, `@given` asks Hypothesis to supply the arguments, and `st.floats` describes what kind of numbers to generate. When a property fails, Hypothesis **shrinks** the input to a minimal failing example. Property-based tests are excellent for finding edge cases nobody thought of, and they pair naturally with the contracts (written promises about what a function requires and guarantees) from Module 02. Module 08 uses them for algorithms.

### 9. Test doubles: stubs, fakes, and mocks

Code that talks to the clock, randomness, files, networks, or databases (any of which can change between runs) is hard to test deterministically. Replace those dependencies with **test doubles**:

| Double | What it is | Example |
|---|---|---|
| **Stub** | Returns canned answers | A clock that always says 09:00 |
| **Fake** | A working but simplified implementation | An in-memory dictionary instead of a database |
| **Mock** | Records how it was called (a call is one use of a function), so the test can assert on calls | Check that `send_email` was called once with the right address |

The cleanest way to make code testable is to **pass dependencies in** (hand the function what it needs as a parameter) rather than reaching for them inside the function:

```python
# Hard to test: depends on the real clock.
def is_store_open():
    return 9 <= datetime.now().hour < 17

# Easy to test: the caller supplies the time.
def is_store_open(now: datetime) -> bool:
    return 9 <= now.hour < 17
```

Beware **over-mocking**: if a test replaces everything with mocks, it only checks that the code calls the mocks in a particular order. It passes even when the real system is broken, and it breaks whenever the implementation changes. Prefer real objects or fakes; mock only true external boundaries.

### 10. Coverage, and why it isn't enough

**Coverage** tools (`pytest --cov`, via the `pytest-cov` add-on) report which code ran during tests:

- **Line coverage:** fraction of lines executed.
- **Branch coverage:** fraction of decision outcomes (a branch is one way an `if` can go; each `if` should run both true and false) executed.

Coverage tells you what *wasn't* tested, which is useful. It doesn't tell you whether what *was* executed was *checked*. A test that calls every function and asserts nothing has 100% coverage. And as Module 01 exercise 8 showed, every line of `letter()` can run without ever testing the value 90 exactly.

### 11. Mutation testing: testing your tests

**Mutation testing** asks: if I introduce a small bug, do my tests notice? A tool creates **mutants**, copies of the code with one small change (`<=` → `<`, `+` → `-`, deleting a line), and runs your tests against each.

- Tests fail → mutant **killed** (good).
- Tests pass → mutant **survived**: there's a plausible bug your tests can't see.

**Mutation score** = killed ÷ total. It's a much better measure of test strength than coverage. Some surviving mutants are **equivalent** (the change doesn't alter behavior); those can be ignored. Tools: `mutmut` (Python), Stryker (JavaScript/TypeScript), PIT (Java), each for its own programming language. This module's lab includes a tiny hand-picked mutation runner so results are easy to interpret.

### 12. Testing in an AI-assisted workflow

- **Write or review tests from the spec, before or independently of the implementation.** This is the core idea of **test-driven development (TDD)**: tests first, then code to pass them. With AI it becomes: you own the acceptance tests; the AI writes the code.
- **Separate authorship.** Don't ask the same session (one continuous AI conversation) that wrote the code to write its tests from the code. It will share the same misunderstandings. Generate tests from the spec, in a fresh session, or write the key ones yourself.
- **Protect the tests.** Tell agents not to modify test files, and review every test-file diff with extra suspicion (Module 03, §7).
- **Read AI tests like code.** Check that each assertion's expected value is justified by the spec and that the inputs hit the boundaries.
- **Keep regression tests** (tests that stop an old bug from returning). Every bug you fix gets a test that would have caught it.

## What we skip (and why)

- **Writing large test suites by hand.** AI drafts them; you design, review, and measure them.
- **Formal verification and proofs of correctness.** Valuable for critical systems; rarely used by typical product teams. Contracts and properties give you much of the benefit.
- **Detailed test-framework features** (fixture scoping rules, plugins). Look these up as needed.
- **Integration, end-to-end, contract (checking that two services agree on their interface), and load (many simultaneous users) testing.** Covered in Modules 16 and 21, once there are systems to integrate.

## How AI gets this wrong

| Failure | What it looks like | Detection |
|---|---|---|
| **Tests derived from the code, not the spec** | `assert shipping_cost(1, "DE", express=True) == 4000` because that's what the buggy code returns. | Check every expected value against the spec by hand. |
| **Tautological tests** | `assert shipping_cost(x, c) == shipping_cost(x, c)` or recomputing the expected value using the same formula as the code. | The oracle must be independent of the implementation. |
| **Happy-path only** | Ten tests, all with ordinary inputs; no boundaries, no invalid input. | Map tests to your partition and boundary tables. |
| **Weak assertions** | `assert result is not None`, `assert len(result) > 0`, or no assertion at all. | Read each assertion; run mutation testing. |
| **Over-mocking** | Mocks the function under test's own helpers; asserts on call order. | Ask: would this test fail if the real behavior broke? |
| **Test weakening under pressure** | Asked to fix a failing test, it changes the expected value, adds `@pytest.mark.skip` (tells pytest to ignore the test), or wraps the assertion in `try/except` (code that catches and hides errors). | Review test diffs; forbid edits to test files. |
| **Nondeterministic tests** | Uses the real clock, random numbers without a seed, or network calls (requests over the internet). | Run the suite several times; look for `datetime.now()`, `random`, HTTP calls (web requests). |
| **Inflated claims** | "These tests cover all edge cases." | Run coverage and mutation testing; check against your own list. |

## Labs (open-source LLM)

Lab files are in [lab/](lab/): the function under test [shipping.py](lab/shipping.py) (its docstring is the spec), a starter test file [test_shipping.py](lab/test_shipping.py), and a mutation runner [run_mutants.py](lab/run_mutants.py). Copy the `lab/` folder somewhere you can edit it (in the terminal: `cp -r lab ~/lab5`, from Module 04).

### Lab 5.1: Boundary and equivalence tests by hand

- **Goal:** design a strong test suite from the spec without AI.
- **Setup:** `lab/` folder; no AI.
- **Steps:**
  1. Read the spec in `shipping.py`'s docstring. **Don't read the implementation yet.**
  2. Build an equivalence-partition table and a boundary list for `weight_kg` and `country`, and a decision table for `express` × international.
  3. Turn them into tests in `test_shipping.py`, using `@pytest.mark.parametrize` where it keeps things readable. Every expected value must come from the spec. Write the arithmetic in a comment.
  4. Run `python3 -m pytest -q`. All tests should pass against the provided (correct) implementation. If one fails, decide whether your test or your reading of the spec is wrong.
  5. Run `python3 run_mutants.py` (the Python program that runs your tests against each mutant) and record your mutation score. For each survivor, add a test that kills it and explain which technique (partition, boundary, decision table) you'd missed.
- **What to look for:** the starter suite kills 3 of 14 mutants. A careful suite designed from the spec kills all 14.
- **Deliverable:** your tables, test file, and mutation scores before and after improvement.

### Lab 5.2: Mutation-testing AI-written tests

- **Goal:** measure the strength of AI-written tests, and compare them to yours.
- **Setup:** small and large models; fresh `lab/` copies.
- **Steps:**
  1. **Spec-only prompt.** Give each model only the docstring (not the code): *"Write a thorough pytest test file test_ai_spec.py for this function specification. Cover boundaries and invalid inputs."* Save the file.
  2. **Code prompt.** In a fresh session, give each model the whole of `shipping.py`: *"Write a thorough pytest test file test_ai_code.py for this code."*
  3. Run each AI test file against the original code. Fix only genuine mistakes (for example, wrong import paths), and note every expected value that disagrees with the spec. Don't fix those; record them.
  4. Run `python3 run_mutants.py test_ai_spec.py` and `python3 run_mutants.py test_ai_code.py` for each model.
  5. Compare mutation scores: yours (Lab 5.1), AI-from-spec, AI-from-code, for both models. For each surviving mutant, say which kind of test was missing.
- **Deliverable:** a table of suite → tests count → mutation score, plus your analysis of what the AI suites systematically missed.

### Lab 5.3: Tests that lock in bugs

- **Goal:** see why oracles must come from the spec.
- **Setup:** a fresh `lab/` copy; larger model.
- **Steps:**
  1. Introduce a bug by hand: in `shipping.py`, swap the order of the express and international blocks so the international fee gets doubled (this is the "fee doubled by express" mutant).
  2. Without mentioning the bug, give the model the buggy code and ask: *"Write pytest tests for this function, including a test for an express international shipment."*
  3. Run its tests against the buggy code. Do they pass? Find the express-international test and check its expected value against the spec.
  4. Now give the model the spec docstring *and* the buggy code and ask: *"Write tests based on the specification. If the code disagrees with the spec, point it out."* Did it catch the bug?
  5. Restore the correct code and rerun both AI test files. Which one now fails, and why is that a bad sign?
- **Deliverable:** both prompts, the relevant tests, and a paragraph on what this means for "ask the AI to write tests for my code."

### Lab 5.4 (optional): Property-based testing

- **Goal:** find edge cases with generated inputs.
- **Setup:** `uv add --dev hypothesis pytest` (installs both as development-only tools; Module 04); your Module 02 `duration.py`.
- **Steps:** Write properties for `parse_duration`: (a) for any non-negative integers `h, m, s`, `parse_duration(f"{h}h{m}m{s}s") == 3600*h + 60*m + s`; (b) any string containing a space raises `ValueError`; (c) inserting a leading zero (`"05"` instead of `"5"`) in a number never changes the result. Run them against your Lab 2.1 AI implementations. Record any failures and Hypothesis's shrunk counterexample.
- **Deliverable:** your property tests and any bugs found.

## Review checklist

When reviewing a test suite (yours or an AI's):

- [ ] Does each expected value come from the spec, with its reasoning visible?
- [ ] Is every equivalence class covered, including invalid ones?
- [ ] Are both sides of every boundary tested?
- [ ] Are interacting rules covered by a decision table or pairwise combinations?
- [ ] Is every assertion specific enough to fail if the behavior were wrong?
- [ ] Are tests deterministic (no real clock, network, or unseeded randomness)?
- [ ] Are mocks limited to true external boundaries?
- [ ] Were any test files modified to make tests pass? Were any tests skipped or weakened?
- [ ] What do branch coverage and mutation score say?

## Exercises

All closed-AI.

1. Explain the difference between a test passing and the code being correct. Use the word "oracle."
2. Build an equivalence-partition table and a list of boundary values for `ticket_price(age)`: children under 3 free; 3–12 pay $5; 13–64 pay $12; 65+ pay $6; ages must be integers 0–120.
3. For `shipping_cost`, compute the expected cost by hand for: (a) 5.0 kg, "US", express; (b) 12.3 kg, "FR"; (c) 30 kg, "JP", express. Show the arithmetic.
4. This test suite has 100% line coverage of `letter()` from [Module 00](../00-the-ai-assisted-engineer/lab/grade_report.py). Name a bug it can't catch, and add one test that catches it.
   ```python
   def test_letters():
       assert letter(95) == "A"
       assert letter(85) == "B"
       assert letter(75) == "C"
       assert letter(65) == "D"
       assert letter(10) == "F"
   ```
5. Classify each AI-written test as good, weak, tautological, or locked-in, and explain:
   (a) `assert shipping_cost(2, "US") is not None`
   (b) `assert shipping_cost(2, "US") == 800`
   (c) `assert shipping_cost(7, "US") == 800 + 100 * math.ceil(7 - 5)`
   (d) `assert shipping_cost(1, "DE", True) == 4000`
6. Write two metamorphic relations for a search function `search(query, documents) -> list of matching documents`.
7. `send_reminder(user)` emails a user if their subscription expires within 7 days of today. Rewrite its signature so it can be tested deterministically, and list the test doubles you'd use.
8. A mutant changes `if weight_kg <= 1:` to `if weight_kg < 1:`. Which single test input kills it? What about a mutant that changes `<= 5` to `< 5.0`? Is that one equivalent?
9. ★ An agent was asked to "fix the failing tests." Its diff changes one expected value, adds `@pytest.mark.skip` to another test, and changes one line in the implementation. Write the review comment you'd leave.
10. ★ Write three properties for `split_evenly(total_cents, n)` from Module 02 that, together, fully determine the correct output. Explain why an implementation that satisfies all three must be correct.

## Key takeaways

- Tests are evidence about specific inputs, so input selection is the core skill: partitions, boundaries, decision tables, and special values.
- Expected answers must come from the spec. Tests derived from the code lock in its bugs.
- Use independent oracles: known answers, properties, inverses, reference implementations, metamorphic relations.
- Coverage shows what didn't run; mutation testing shows what isn't checked. Trust mutation score more.
- Inject dependencies like time and randomness; mock only true external boundaries.
- In AI-assisted work, own the acceptance tests, keep test authorship separate from code authorship, and scrutinize every test-file diff.

## Further reading

- Kent Beck, *Test-Driven Development: By Example*, Addison-Wesley, 2002.
- Maurício Aniche, *Effective Software Testing: A Developer's Guide*, Manning, 2022. Chapters 2–7 (specification-based, boundary, structural, and property-based testing).
- pytest documentation, [docs.pytest.org](https://docs.pytest.org).
- Hypothesis documentation, [hypothesis.readthedocs.io](https://hypothesis.readthedocs.io).
- Martin Fowler, "Mocks Aren't Stubs," [martinfowler.com/articles/mocksArentStubs.html](https://martinfowler.com/articles/mocksArentStubs.html).
- Software Engineering at Google, chapters 11–14 on testing, [abseil.io/resources/swe-book](https://abseil.io/resources/swe-book).
