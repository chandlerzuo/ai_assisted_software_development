# Module 06: Cost Models & Complexity

> **Slides:** [lecture deck](../../slides/06-cost-models-and-complexity/index.html), with animated visualizations and demos
> **Replaces / compresses:** the asymptotic-analysis portions of Data Structures and Algorithms (CS2, CS3), plus the "performance" lectures that usually arrive far too late in a software engineering course.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 01 Reading programs, 04 Tools of the trade, 05 Testing fundamentals

## Why this matters

An AI assistant will happily give you a function that passes every test you wrote against a 20-item list, then takes eleven minutes on the 2-million-row file (a spreadsheet-like table with 2 million lines) your users actually upload. The code is "correct". It's also unusable. Performance bugs are among the hardest AI failures to spot by reading, because nothing *looks* wrong: a loop (code that repeats a block of steps) inside a loop reads as naturally as a single loop.

Complexity analysis is how engineers predict, before running anything, how a program's cost grows as its input grows. It's the cheapest performance tool you'll ever have. It takes seconds, needs no hardware, and catches the bugs that matter most: the ones where cost grows like n² or 2ⁿ instead of n. Measurement is the second tool, and it settles arguments that analysis can't, like constant factors (fixed per-step overheads), caching effects (a computer keeping recently used data close at hand for speed), and "is this actually the bottleneck?" (the slowest part that limits the whole program)

When you review AI-generated code, you'll ask two questions over and over: **"How does this scale?"** and **"How do I know?"** This module gives you both answers.

## Learning objectives

After this module, students can:

- **Explain** what big-O, big-Θ, and big-Ω describe (notations for how fast cost grows), and why we drop constants and lower-order terms.
- **Determine** the time and space complexity of short programs by reading them, including nested loops, early exits, and calls to library functions.
- **Recognize** the common complexity classes (O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ)) and estimate what input sizes each can handle within a time budget.
- **Identify** hidden costs inside innocent-looking operations (`in` on a list (checking whether a value is present), string concatenation in a loop, `list.pop(0)`, repeated sorting).
- **Distinguish** worst-case, average-case, and amortized cost.
- **Measure** runtime correctly: warm-up, repetition, input scaling, and log-log plots.
- **Decide** when optimization matters and when it doesn't.

## Core concepts

### 1. Counting steps, not seconds

Seconds depend on the machine, the language, and what else is running. Instead we count **basic operations** as a function of the **input size n** (how much data the program is given, such as the number of items in a list): comparisons, arithmetic, reading or writing one element. The **time complexity** of a program is how that count grows as n grows; **space complexity** is the same for memory.

```python
def contains(items, target):
    for x in items:          # runs up to n times
        if x == target:      # 1 comparison per iteration
            return True
    return False
```

Here `for x in items` visits each element in turn, and `return` ends the function immediately. Worst case (target absent): n comparisons. Best case (target first): 1. We usually care about the worst case because it's a guarantee.

```python
def has_duplicate(items):
    n = len(items)
    for i in range(n):
        for j in range(i + 1, n):
            if items[i] == items[j]:
                return True
    return False
```

(`range(n)` counts 0 to n−1; `range(i + 1, n)` counts from i+1 to n−1.) The inner loop runs (n−1) + (n−2) + … + 1 + 0 = n(n−1)/2 times. That's ½n² − ½n. For n = 1,000 that's about 500,000 comparisons. For n = 1,000,000 it's about 5 × 10¹¹, which takes minutes to hours.

### 2. Big-O: the shape of growth

Here f(n) is the cost of a program on input size n. We say f(n) is **O(g(n))** ("big-O of g") if, for large enough n, f(n) ≤ c · g(n) for some constant c. Informally, f grows *no faster than* g.

- ½n² − ½n is O(n²). The ½ and the −½n stop mattering as n grows.
- 3n + 100 is O(n).
- 5 is O(1).

Related notation you'll see:

| Notation | Meaning | Informal |
|---|---|---|
| O(g) | upper bound | "at most this fast-growing" |
| Ω(g) | lower bound | "at least this fast-growing" |
| Θ(g) | tight bound | "exactly this shape" |

Engineers say "O(n)" when they usually mean Θ(n). That's fine in conversation. Just know the difference when someone is being precise.

**Why drop constants?** Because the growth class dominates at scale. An O(n) algorithm costing 100n beats an O(n²) algorithm costing n² as soon as n > 100. Constants still matter in practice (see section 7), but they never rescue a bad growth class at large n.

### 3. The complexity ladder

Suppose a computer does about 10⁸ (100 million) simple operations per second. (That's a reasonable mental model for Python-level operations if you're generous. Compiled languages, which translate the whole program to machine instructions ahead of time, manage about 10⁹ or more.)

| Class | Name | Example | Max n in ~1 second |
|---|---|---|---|
| O(1) | constant | dict (key-to-value table) lookup, array (numbered row of items) index | any |
| O(log n) | logarithmic | binary search (repeatedly halving a sorted list) | any (log₂ 10¹⁸ ≈ 60) |
| O(n) | linear | scan a list | ~10⁸ |
| O(n log n) | linearithmic | good sorting | ~5 × 10⁶ |
| O(n²) | quadratic | all pairs | ~10⁴ |
| O(n³) | cubic | naive matrix (grid of numbers) multiply | ~500 |
| O(2ⁿ) | exponential | all subsets | ~27 |
| O(n!) | factorial | all orderings | ~11 |

Memorize the shape of this table, not the exact numbers. When you see a design, ask "what's n in production?" and look up the row.

**Logarithms refresher.** log₂ n is "how many times can I halve n until I reach 1?" log₂ 1,024 = 10, log₂ 10⁶ ≈ 20, log₂ 10⁹ ≈ 30. Anything that halves the problem each step is O(log n). The base doesn't matter in big-O, because log₂ n = log₁₀ n / log₁₀ 2, which is just a constant factor.

### 4. Reading complexity off code

Rules of thumb:

1. **Sequential blocks add:** O(n) then O(n²) is O(n + n²) = O(n²).
2. **Nested loops multiply:** a loop over n containing a loop over m is O(n·m).
3. **Halving loops are logarithmic:** `while n > 1: n //= 2` (`//=` divides and drops the remainder) is O(log n).
4. **Function calls cost what the function costs.** This is where most mistakes hide.
5. **Recursion** (a function that calls itself): cost = (number of calls) × (work per call). Fibonacci without memoization (saving answers so they aren't recomputed) makes about φⁿ ≈ 1.6ⁿ calls.

Example with a hidden cost:

```python
def unique_in_order(items):
    seen = []
    result = []
    for x in items:              # n iterations
        if x not in seen:        # `in` on a list scans: O(n)
            seen.append(x)
            result.append(x)
    return result
```

It looks like one loop, but `x not in seen` scans the whole list, so this is **O(n²)**. Change `seen` to a `set` (a collection with fast lookup that holds each value once; Module 07) and the membership test becomes O(1) on average, making the function O(n). This is the single most common performance defect in AI-generated Python.

### 5. Hidden costs in common operations (Python)

| Operation | Cost | Notes |
|---|---|---|
| `lst[i]`, `lst.append(x)` | O(1) (append is amortized, see §6) | `lst` is a Python list; `append` adds to the end |
| `lst.pop()` | O(1) | from the end |
| `lst.pop(0)`, `lst.insert(0, x)` | **O(n)** | shifts every element; use `collections.deque` (a list-like queue fast at both ends) |
| `x in lst` | **O(n)** | linear scan |
| `x in s` (set), `d[k]` (dict) | O(1) average | O(n) worst case; see Module 07 |
| `lst.sort()`, `sorted(lst)` | O(n log n) | |
| `lst[a:b]` | O(b − a) | slicing (taking a sub-range) *copies* |
| `s1 + s2` (strings) | O(len(s1) + len(s2)) | strings are immutable (can't be changed in place), so each `+=` in a loop copies; use `"".join(parts)` |
| `len(lst)` | O(1) | |
| `min(lst)`, `max(lst)`, `sum(lst)` | O(n) | calling these inside a loop gives O(n²) |

The same ideas apply in every language. In JavaScript, `array.includes` and `array.indexOf` are linear, and `array.shift()` is linear. In SQL (the language for querying databases), a query without a usable index (a lookup structure, like a book's index) scans the whole table (Module 15).

### 6. Worst, average, and amortized cost

- **Worst case:** the maximum over all inputs of size n. Use it for guarantees and adversarial inputs.
- **Average case:** the expected cost over a distribution of inputs. Hash tables (the structure behind sets and dicts; Module 07) are O(1) *on average* but O(n) in the worst case.
- **Amortized:** the average cost per operation over a *sequence* of operations, guaranteed. `list.append` occasionally copies the whole array to grow it, but because capacity doubles, n appends cost O(n) in total, so each is O(1) amortized.

Doubling math: growing from capacity 1 to n copies 1 + 2 + 4 + … + n/2 < n elements in total. A geometric series sums to less than twice its last term.

### 7. Space complexity

Memory is a cost too. Reading a 10 GB log file with `f.read()` (load the whole file as text) needs 10 GB of RAM (the computer's working memory). Iterating line by line (`for line in f`) needs about one line's worth. Ask:

- Does it hold all of the input in memory at once?
- Does it create copies (slices, `sorted()` vs. `.sort()`, building intermediate lists)?
- How deep does recursion go? Each level uses stack space (memory that tracks active function calls; Module 09), and Python's default limit is about 1,000 frames.

### 8. When constants and reality win

Big-O tells you about growth. It doesn't tell you:

- **Constant factors:** a well-tuned O(n log n) sort in C can beat a naive O(n) Python loop at practical sizes.
- **Memory hierarchy:** scanning an array sequentially is much faster than following pointers scattered across memory (Module 09).
- **I/O (input/output: disk, network, database) dominates:** one network call (~1–100 ms) costs as much as millions of in-memory operations. An O(n²) loop over 50 items doesn't matter if each iteration makes a database call. The *n database calls* are the problem (the "N+1 query" problem, Module 15).
- **Small n:** for n < 50, almost anything is fine. Don't let an AI over-engineer it.

So the workflow is: **analyze to find suspects, measure to confirm, optimize only what matters.**

### 9. Measuring correctly

A single run with `time.time()` (a clock reading, taken before and after) around it is close to useless. Do it properly:

```python
import timeit

# timeit is Python's timing module; lambda: fn(data) is a tiny unnamed function
# that timeit calls. min() of several runs filters out noise.
def bench(fn, make_input, sizes, repeat=5):
    for n in sizes:
        data = make_input(n)
        # min of several runs filters out noise from other processes
        t = min(timeit.repeat(lambda: fn(data), number=1, repeat=repeat))
        print(f"n={n:>8}  t={t:.5f}s")
```

Principles:

1. **Vary n geometrically** (1k, 2k, 4k, 8k, …) and watch the *ratio* between consecutive times. If doubling n doubles the time, it's linear. If it quadruples, quadratic. If it adds a little, logarithmic. If it a bit more than doubles, n log n.
2. **Plot on log-log axes.** A power law t = c · nᵏ becomes a straight line with slope k, because log t = log c + k log n. Slope 1 means linear, slope 2 means quadratic. This is high-school algebra doing real work.
3. **Repeat and take the minimum or median.** Noise is real.
4. **Use realistic inputs.** Sorted, random, and adversarial inputs can behave very differently.
5. **Profile before optimizing.** A profiler measures which parts of a program use the most time; `python -m cProfile -s cumtime script.py` (cProfile is Python's built-in one; `-s cumtime` sorts by total time) shows where time actually goes. The bottleneck is often not where you or the AI guessed.

### 10. When to care

| Situation | Care about complexity? |
|---|---|
| One-off script on 100 rows | No. Readability wins. |
| Code inside a request handler (code that runs each time a user's request arrives at a server) | Yes. It runs millions of times. |
| Anything over user-uploaded or growing data | Yes. n will grow. |
| Nested loops over two collections from a database | Yes. Classic N+1 (one query per item instead of one in total) or n×m blowup. |
| Startup code that runs once | Rarely. |

## What we skip (and why)

- **Formal proofs of big-O bounds with explicit c and n₀.** Engineers need the intuition and the rules, not ε-δ-style proofs (the rigorous style of calculus limits).
- **The Master Theorem and solving recurrences by hand.** We cover recursion trees intuitively (Module 08). In practice you either recognize the pattern or measure.
- **Little-o and little-ω.** Rarely used outside theory.
- **Detailed cost models (RAM model, word-RAM).** "One basic operation" plus awareness of memory effects is enough for practice.

## How AI gets this wrong

| Failure | What it looks like | Why it happens | Detect / prevent |
|---|---|---|---|
| **Accidentally quadratic** | `in` on a list inside a loop; `list.pop(0)` in a loop; `+=` on strings | Training data is full of small examples where it didn't matter | Read every loop body and ask the cost of each call; benchmark at 10× and 100× expected size |
| **Wrong complexity claims** | Comment says "O(n)" over code that is O(n²) | Models produce plausible-sounding annotations without analyzing | Never trust complexity comments; derive them yourself |
| **Recomputing inside loops** | `max(lst)` or `sorted(lst)` called each iteration | Direct translation of the English spec ("for each item, compare with the max") | Hoist invariant computations; look for library calls inside loops |
| **Loading everything into memory** | `f.read()`, `list(cursor.fetchall())` (pull every database result into memory) on unbounded data | Simplest pattern; tests use small files | Ask "what's the largest input?" in the spec; test with a big file |
| **Premature optimization** | Complex caching or bit tricks for n = 30 | Model was asked to "make it fast" | Specify expected n; prefer clarity unless measurements say otherwise |
| **Benchmarks that lie** | Single run, tiny input, measuring setup time, timing a lazy generator (code that does nothing until its results are requested) that never runs | Benchmarking is subtle | Review benchmark code as carefully as product code |
| **Exponential recursion** | Naive recursive solutions to counting/path problems | Recursive definitions translate directly to code | Count calls for small n; add memoization (Module 08) |

## Labs (open-source LLM)

### Lab 6.1: Three implementations, one problem

- **Goal:** Learn to predict complexity by reading, then confirm by measuring.
- **Setup:** A small model (1.5B–7B) for generation; Aider (a terminal AI coding assistant) or `ollama run` (chat with a local model from the terminal). Python with `matplotlib` (a plotting library; `uv add matplotlib` installs it). Starter harness: [`lab/bench.py`](lab/bench.py).
- **Steps:**
  1. Problem: *"Given a list of n integers, return the number of distinct values that appear more than once."*
  2. Ask the model for three different implementations:
     - `"Write a Python function count_repeated(nums) using only lists and nested loops."`
     - `"Write count_repeated(nums) by sorting first."`
     - `"Write count_repeated(nums) using a dictionary or collections.Counter."`
  3. **Before running anything**, write down the complexity you predict for each one, with a one-line justification.
  4. Write five test cases (Module 05): empty list, no repeats, all same, negative numbers, a value repeated three times. Run all three implementations against them (`python3 -m pytest -q`, Module 05). Did any fail?
  5. Plug each correct implementation into `lab/bench.py`. Run sizes 1,000 → 64,000 (doubling). For the nested-loop version, stop when one run exceeds 10 s.
  6. Produce a log-log plot. Estimate each slope.
- **What to look for:** Small models often produce a "list" version that's O(n³) (a nested loop plus `in` on a result list) or a "sort" version that still has a hidden linear scan. The Counter version can be *slower* than sorting at small n because of constant factors.
- **Deliverable:** Table of predicted vs. measured slopes, the plot, and a paragraph explaining any mismatch.

### Lab 6.2: Find the hidden quadratic

- **Goal:** Practice spotting hidden costs in realistic code.
- **Setup:** Any model; Continue (an AI assistant plugin for code editors) or a chat window.
- **Steps:**
  1. Ask the model: `"Write a Python function that reads a CSV of (user_id, event) rows and returns, for each user, their events in order, with duplicate events removed. Optimize for readability."`
  2. Review the output line by line and annotate the cost of each operation using the table in section 5.
  3. Generate a 500,000-row test CSV (comma-separated values, a plain-text table) with a short script (ask the AI to write it, then check it).
  4. Time the function. If it's slow, profile it with `cProfile` and find the hot line (the line where most time is spent).
  5. Prompt the model to fix it, giving it **your** diagnosis ("line 12 uses `in` on a list; use a set alongside the list to preserve order"). Compare against asking only "make it faster".
- **What to look for:** Whether "make it faster" without a diagnosis produces a correct, focused fix or an unnecessary rewrite.
- **Deliverable:** Annotated code, profile output, before/after timings, and both fix attempts.

### Lab 6.3: Interrogate the model's complexity claims

- **Goal:** Calibrate how much to trust AI complexity analysis.
- **Steps:**
  1. Take the 8 snippets in Exercise 1 below. Ask the model for the time complexity of each, with reasoning.
  2. Grade its answers against your own (do yours first).
  3. Try the larger model. Does accuracy improve? Which snippets fool both?
- **Deliverable:** Scorecard and a short reflection: when would you trust the model's answer?

## Review checklist

When reviewing code for cost:

- [ ] What is n (or n and m) in production, today and in two years?
- [ ] For each loop, what does the body cost, including every function call?
- [ ] Any membership tests (`in`, `includes`, `indexOf`) on lists inside loops?
- [ ] Any `pop(0)`, `insert(0, …)`, slicing, or string `+=` inside loops?
- [ ] Any invariant computations (`max`, `len`, `sorted`, regex compile) repeated inside loops?
- [ ] Is unbounded input read entirely into memory?
- [ ] Is there I/O (database, network, disk) inside a loop?
- [ ] Is recursion depth bounded? Could it be exponential?
- [ ] Do the complexity comments in the code match reality?
- [ ] If the code claims to be optimized, is there a measurement showing it was needed?

## Exercises

1. **Predict the complexity** (time, and space where interesting) of each:
   ```python
   # (a)
   for i in range(n):
       for j in range(10):
           work()
   # (b)
   i = 1
   while i < n:
       i *= 2
   # (c)
   for i in range(n):
       j = i
       while j > 0:
           j //= 2
   # (d)
   result = ""
   for word in words:      # n words of length ~k
       result += word
   # (e)
   for x in a:             # len(a) = n
       if x in b:          # b is a list, len(b) = m
           print(x)
   # (f) same as (e) but b is a set
   # (g)
   def f(n):
       if n <= 1: return 1
       return f(n - 1) + f(n - 1)
   # (h)
   items.sort()
   for x in items:
       bisect.bisect_left(items, x)
   ```
2. An algorithm takes 2 s at n = 10,000 and 8 s at n = 20,000. What complexity is it likely to be? Estimate its time at n = 1,000,000.
3. On a log-log plot, a benchmark gives a straight line through (log₁₀ n, log₁₀ t) = (3, −2) and (5, 2). What's the exponent k? What's t at n = 10⁴?
4. Your service must answer each request in 100 ms. Each request processes a list of n user items. For each class O(n), O(n log n), and O(n²), estimate the largest n you can support at 10⁷ operations per second.
5. **Find the bug (performance):** A teammate's AI-generated code uses `queue = []`, `queue.append(x)`, and `queue.pop(0)` to process 1 million jobs. Explain the cost and propose a fix.
6. Explain why `list.append` is O(1) amortized even though some appends copy the entire list. Use a geometric series.
7. ★ A function loops over n users and, for each user, executes one SQL query taking 2 ms. n = 5,000. How long does it take? Propose a design with a fixed number of queries.
8. ★ Write test inputs (sizes and shapes) for a benchmark of a sorting function that would reveal (a) quadratic behavior on already-sorted data and (b) poor performance with many duplicates.
9. ★ When is it the *right* call to keep an O(n²) implementation? Give two realistic scenarios.

## Key takeaways

- Complexity describes how cost **grows** with input size. Growth class beats constants at scale.
- Learn the ladder (1, log n, n, n log n, n², 2ⁿ) and the rough max n each supports.
- Most real performance bugs are **hidden costs inside innocent-looking calls**, especially in AI-written code.
- Analyze to find suspects, then measure to confirm. Log-log plots turn growth rates into slopes.
- I/O inside loops usually dwarfs CPU costs.
- Optimize only what matters, and specify the expected input size in your prompts.

## Further reading

- Jon Bentley, *Programming Pearls* (2nd ed.), especially columns 2, 7, and 8.
- Python Wiki, [TimeComplexity](https://wiki.python.org/moin/TimeComplexity): the costs of built-in operations.
- Thomas Cormen et al., *Introduction to Algorithms*, Chapter 3 (for the formal definitions, if you want them).
- [Accidentally Quadratic](https://accidentallyquadratic.tumblr.com/): a catalog of real quadratic bugs in production software.
- Brendan Gregg, *Systems Performance* (2nd ed.), Chapter 2 (methodologies).
