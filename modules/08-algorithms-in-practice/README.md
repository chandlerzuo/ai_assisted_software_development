# Module 08: Algorithms in Practice

> **Slides:** [lecture deck](../../slides/08-algorithms-in-practice/index.html), with animated visualizations and demos
> **Replaces / compresses:** Algorithms (CS3) and the induction/invariant parts of Discrete Math. We keep pattern recognition, correctness reasoning, and the classic algorithms engineers meet in practice and interviews. We drop proof-heavy derivations and contest puzzles.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 05 Testing fundamentals, 06 Cost models & complexity, 07 Core data structures

## Why this matters

AI tools have read every textbook algorithm thousands of times, so they're very good at reciting binary search or Dijkstra. They're much less reliable at three things engineers do every day:

1. **Recognizing which known problem a messy real requirement actually is.** "Find the fastest delivery route avoiding toll roads" is a shortest-path problem. "Figure out a build order" is topological sort. Once you name the problem, the AI can solve it well. Until you do, it may invent something slow or wrong.
2. **Getting the edges right.** Off-by-one errors, empty inputs, duplicates, cycles, ties. Textbook code with a small "adaptation" is where the bugs live.
3. **Knowing that it's correct.** A fluent explanation isn't a proof. You need ways to convince yourself: invariants, small exhaustive checks, and property-based tests.

This module is about naming problems, reasoning about correctness, and testing algorithms so you can trust them.

## Learning objectives

After this module, students can:

- **Recognize** common algorithmic patterns in real requirements: search, sort, two pointers, sliding window, BFS/DFS, topological sort, shortest paths, greedy, dynamic programming.
- **State** a loop invariant and use it to argue correctness and termination.
- **Explain** the cost and correctness conditions of binary search, the standard sorts, BFS, DFS, Dijkstra, and memoized recursion.
- **Detect** off-by-one, boundary, and termination bugs in AI-generated algorithmic code.
- **Design** property-based tests and differential tests (fast vs. brute-force) for algorithms.
- **Judge** when a greedy approach is wrong and when a problem needs dynamic programming.

## Core concepts

### 1. Correctness: invariants and termination

An algorithm is correct if, for every valid input, it **terminates** and returns the **right answer**. For loops, the standard tool is a **loop invariant**: a statement that is true before the loop starts, stays true after each iteration, and, combined with the exit condition, implies the result.

This is mathematical induction applied to code:

- **Initialization (base case):** the invariant holds before the first iteration.
- **Maintenance (inductive step):** if it holds before an iteration, it holds after.
- **Termination:** when the loop exits, invariant + exit condition ⇒ the goal.

Plus a **variant**: a quantity that strictly decreases each iteration and can't decrease forever (e.g., `hi − lo`, the number of candidates still left to check). That proves the loop ends.

A few words used below: a **loop** repeats a block of code; an **iteration** is one pass through it; **mathematical induction** is the proof style "show it for the first case, then show that each case implies the next."

You won't write formal proofs in this course. You *will* write one-line invariants in code review, because they're the fastest way to find bugs.

### 2. Binary search: the canonical off-by-one trap

Find the first index where `a[i] >= target` in a sorted list (a "lower bound"). (`a[i]` means "the item at position `i` of list `a`"; positions start at 0. Binary search works by repeatedly checking the middle of the remaining range and discarding the half that can't contain the answer.)

```python
def lower_bound(a, target):
    lo, hi = 0, len(a)          # search space is the half-open range [lo, hi)
    while lo < hi:              # variant: hi - lo shrinks every iteration
        mid = (lo + hi) // 2
        if a[mid] < target:
            lo = mid + 1        # everything at or before mid is < target
        else:
            hi = mid            # a[mid] >= target, so the answer is <= mid
    return lo                   # lo == hi: the answer
```

**Invariant:** every index < `lo` has `a[i] < target`, and every index ≥ `hi` has `a[i] >= target`. When `lo == hi`, that boundary *is* the answer.

Common bugs, all of which AI produces regularly:

- `hi = len(a) - 1` with `while lo < hi` (a closed interval mixed with half-open logic) → misses the last element.
- `lo = mid` instead of `mid + 1` → infinite loop when `hi = lo + 1`.
- Returning `-1` vs. an insertion point inconsistently.
- Not handling an empty list, or a target beyond all elements.

In Python, use `bisect.bisect_left`/`bisect_right` (from the **standard library**, the set of modules that ship with Python itself). Know the invariant so you can review hand-rolled versions, which appear constantly (e.g., searching timestamps in logs, or "binary search on the answer" for capacity planning).

**Binary search on the answer.** If a yes/no question is monotonic (if capacity C works, any C' > C works too), you can binary search for the smallest working value. Example: "minimum number of servers to process the queue in under an hour."

### 3. Sorting: what you actually need to know

You'll rarely implement a sort. You'll constantly *use* sorting and need to know:

| Fact | Why it matters |
|---|---|
| Comparison sorts can't beat O(n log n) in the worst case | Don't trust claims otherwise |
| Python's `sort` (Timsort) is O(n log n), **stable**, and fast on partially sorted data | Stability lets you sort by multiple keys in passes |
| Quicksort's worst case is O(n²); good libraries guard against it | Hand-rolled quicksorts on sorted input can go quadratic |
| Counting/radix sort are O(n + k) for small integer key ranges | Occasionally worth it (e.g., sort by age 0–150) |
| Sorting needs a consistent total order | Comparators that aren't transitive produce garbage or crash |

(A **comparison sort** orders items only by asking "is a before b?". A **comparator** is the function that answers that question, and a **total order** means every pair of items can be ranked consistently.)

**Stability:** equal elements keep their original relative order. To sort employees by department, then by name within each department: sort by name, then (stably) by department. Or use a composite key: `sorted(emps, key=lambda e: (e.dept, e.name))` (`lambda e: ...` is a tiny unnamed function that takes `e` and returns the sort key).

**Pitfalls:** sorting mixed types (`None` with numbers raises `TypeError` in Python 3), locale-sensitive string sorting ("Zebra" sorts before "apple" in plain byte order), and sorting floats containing `NaN` ("not a number", a special floating-point value that is not equal to anything, even itself; Module 09), which breaks ordering. "Plain byte order" means strings are compared by the numeric codes of their characters, and capital letters have smaller codes than lowercase.

### 4. Patterns on arrays and strings

- **Hash-map counting:** (a hash map, or dict, is a lookup table that finds a value by key in about one step; Module 07) "Does any pair sum to k?" → for each x, check whether `k − x` has been seen. O(n) instead of O(n²).
- **Two pointers:** on sorted data, move pointers inward or forward. Examples: merge two sorted lists, dedupe sorted data, pair sums.
- **Sliding window:** maintain a window [i, j) with a running aggregate. Examples: "longest substring without repeating characters", "requests in the last 60 seconds", "moving average".
- **Prefix sums:** precompute `P[i] = a[0] + … + a[i−1]`; then any range sum is `P[j] − P[i]` in O(1). Used for analytics over time ranges.

### 5. Recursion and recursion trees

A recursive function solves a problem by solving smaller instances of it. It needs a **base case** and progress toward that base case.

Cost = number of calls × work per call. Draw the **recursion tree**:

- `fib(n) = fib(n−1) + fib(n−2)`: the tree branches twice per level and goes n levels deep, so roughly φⁿ ≈ 1.6ⁿ calls. Exponential.
- Merge sort: two halves per level, log₂ n levels, O(n) work per level → O(n log n).

Risks: every call that hasn't finished yet occupies a **frame** (a bookkeeping record of that call's variables, kept on the call stack; Module 09). Python's recursion limit (about 1,000 frames) makes recursion over deep structures, like a 10,000-node linked chain or a deeply nested JSON document (JSON is a common text format for structured data), crash with `RecursionError`. Iterative versions with an explicit stack (a list you push to and pop from yourself) avoid this.

### 6. Graph algorithms

Graphs (Module 07: nodes, called **vertices**, joined by **edges**) show up everywhere. In the cost column, **V** is the number of vertices and **E** the number of edges. A **DAG** is a directed acyclic graph: edges have a direction and no path leads back to its starting point (no cycles). Learn these five:

| Algorithm | Answers | Cost | Notes |
|---|---|---|---|
| **BFS** (queue) | Shortest path by number of edges; level-by-level exploration | O(V + E) | "Degrees of separation", fewest hops |
| **DFS** (stack / recursion) | Reachability, connected components, cycle detection | O(V + E) | Watch recursion depth |
| **Topological sort** | An order respecting dependencies in a DAG | O(V + E) | Build systems, schedulers, migrations. Must detect cycles. |
| **Dijkstra** (heap) | Shortest weighted path, **non-negative** weights | O((V + E) log V) | Wrong with negative weights |
| **Union-Find** | Are these two items connected? (dynamic) | ~O(1) amortized per op | Grouping, Kruskal's MST |

"Amortized" means averaged over many operations (an occasional slow one is paid for by many fast ones). A **heap** (priority queue; Module 07) quickly hands back the smallest remaining item. **MST** is a minimum spanning tree: the cheapest set of edges that connects every vertex, and Kruskal's is the algorithm that builds it.

BFS skeleton (read it; don't memorize it):

```python
from collections import deque

def shortest_hops(graph, start, goal):
    dist = {start: 0}
    q = deque([start])
    while q:
        u = q.popleft()
        if u == goal:
            return dist[u]
        for v in graph.get(u, []):
            if v not in dist:          # mark when enqueued, not when dequeued
                dist[v] = dist[u] + 1
                q.append(v)
    return None                        # unreachable
```

Key review points: is there a **visited** set (otherwise cycles loop forever)? Is it a `deque`, not `list.pop(0)`? Is the unreachable case handled?

**Topological sort (Kahn's algorithm):** repeatedly output a node with no remaining incoming edges (its **in-degree** is 0, so nothing it depends on is left). If nodes remain but none has in-degree 0, there's a cycle, and the code **must report it** rather than silently returning a partial order.

### 7. Greedy algorithms

A greedy algorithm makes the locally best choice at each step and never reconsiders. Sometimes this is optimal: scheduling the most non-overlapping meetings by choosing the earliest finish time, Dijkstra, Huffman coding (a compression scheme). Often it isn't.

**Counterexample habit:** coin change with coins {1, 3, 4} for amount 6. Greedy takes 4 + 1 + 1 (3 coins). Optimal is 3 + 3 (2 coins). When an AI proposes a greedy solution, **try to break it with a small counterexample**, or test it against brute force (section 9).

### 8. Dynamic programming

DP applies when a problem has **overlapping subproblems** (the same smaller question gets asked repeatedly) and **optimal substructure** (the best answer is built from best answers to subproblems).

Recipe:

1. Define the subproblem in words: "`best(i)` = minimum coins to make amount i".
2. Write the recurrence: `best(i) = 1 + min(best(i − c) for c in coins if c <= i)`, with `best(0) = 0`.
3. Memoize (top-down, `functools.cache`) or fill a table (bottom-up).
4. Cost = number of subproblems × work per subproblem = amount × number of coins.

```python
from functools import cache

def min_coins(coins, amount):
    @cache
    def best(i):
        if i == 0:
            return 0
        options = [best(i - c) for c in coins if c <= i]
        options = [o for o in options if o is not None]
        return 1 + min(options) if options else None   # None: impossible
    return best(amount)
```

Real uses: diff tools (longest common subsequence), spell-check suggestions (edit distance), text justification, and resource allocation. Your job is mainly to **recognize** DP-shaped problems and **check the recurrence and base cases**. Those are where AI bugs cluster.

### 9. Testing algorithms so you can trust them

Example-based tests (Module 05) check the cases you thought of. Algorithms need more.

**Property-based testing** generates hundreds of random inputs and checks *properties* that must always hold. Python's [Hypothesis](https://hypothesis.readthedocs.io/) library (a third-party package you install, not part of Python itself; `@given(...)` is a **decorator**, a line placed above a function that wraps it with extra behavior, here "run this test on many generated inputs"):

```python
from hypothesis import given, strategies as st
import bisect

@given(st.lists(st.integers()), st.integers())
def test_lower_bound(a, target):
    a.sort()
    i = lower_bound(a, target)
    assert 0 <= i <= len(a)
    assert all(x < target for x in a[:i])
    assert all(x >= target for x in a[i:])
    assert i == bisect.bisect_left(a, target)   # differential check against stdlib
```

Useful kinds of property:

| Property kind | Example |
|---|---|
| **Invariant of output** | Sort output is ordered and is a permutation of the input |
| **Round trip** | `decode(encode(x)) == x` |
| **Differential (oracle)** | Fast algorithm == slow brute-force algorithm on small inputs |
| **Idempotence** | `dedupe(dedupe(x)) == dedupe(x)` |
| **Metamorphic** | Adding an edge never makes a shortest path longer |

**Differential testing against brute force** is the single most powerful technique for AI-written algorithms: ask the AI for an obviously-correct O(n³) or exponential version (the "brute-force" one that tries everything), too, check it by reading, and compare the two on thousands of small random inputs. Hypothesis also **shrinks** failures to a minimal counterexample, which makes debugging much easier.

**Exhaustive small-input testing:** for many problems, *all* inputs up to size 6 or so can be enumerated. That catches nearly every boundary bug.

## What we skip (and why)

- **Formal correctness proofs and recurrence solving (Master Theorem).** We use invariants informally and measure complexity empirically.
- **Network flow, NP-completeness reductions, approximation algorithms, string-matching internals (KMP, suffix arrays).** Important but specialized. You should know that some problems (scheduling with constraints, the traveling salesperson problem) are **NP-hard** (informally: no known algorithm solves every case exactly in reasonable time as inputs grow), so reach for heuristics, solvers, or approximations instead of asking an AI for a "fast exact" one.
- **Competitive-programming tricks.** They optimize for puzzles, not maintainable software.
- **Implementing every sort.** Know the properties; read one implementation (merge sort) for understanding.

## How AI gets this wrong

| Failure | Example | Detect / prevent |
|---|---|---|
| **Off-by-one boundaries** | Binary search missing the last element; window of size k+1 | Write the invariant; test empty, single, and two-element inputs |
| **Missing visited set / cycle handling** | BFS that loops on cyclic graphs; topo sort silently dropping cyclic nodes | Test on a cycle; require an explicit error |
| **Greedy where DP is needed** | Coin change, knapsack, scheduling with weights | Brute-force differential test on small inputs |
| **Dijkstra with negative weights** | Wrong answers silently | Validate input assumptions; assert weights ≥ 0 |
| **Exponential recursion** | Unmemoized recursive DP | Count calls; time at n = 30, 35, 40 |
| **Recursion depth crashes** | DFS on 10⁵-node chains | Test deep inputs; prefer iterative |
| **Misnamed problem** | Inventing an ad-hoc O(n²) heuristic for a known O(n log n) problem | Name the problem in your prompt: "This is a topological sort." |
| **Plausible-but-wrong explanations** | Confident correctness arguments for buggy code | Ignore the explanation; check invariants and tests |
| **Unstable/inconsistent comparators** | Custom comparison that isn't transitive | Property test: sorted output is ordered under the key |

## Labs (open-source LLM)

### Lab 8.1: Invariants and the binary search gauntlet

- **Goal:** Use invariants and property-based tests to find off-by-one bugs.
- **Setup:** Small model (1.5B–7B, meaning 1.5 to 7 billion parameters; Module 03) via chat; Python with `pytest` (a test runner) and `hypothesis`, installed with `uv add pytest hypothesis` (`uv` is a Python package manager; the command adds those libraries to your project; Module 04 covers the command line).
- **Steps:**
  1. Ask the model five times, in fresh sessions: `"Write a Python function first_at_least(a, target) that returns the index of the first element >= target in sorted list a, or len(a) if none. Do not use the bisect module."`
  2. For each response, **before testing**, write the invariant the code seems to maintain and predict whether it's correct.
  3. Run all five against the Hypothesis test from section 9.
  4. For each failure, record the shrunk counterexample Hypothesis produced, and explain which line is wrong.
- **What to look for:** Mixed half-open/closed intervals, infinite loops (add a timeout with `pytest-timeout`, a plugin that fails any test running too long), and wrong results for an empty list or a target beyond the end.
- **Deliverable:** For each of the five versions: predicted correct?, actually correct?, counterexample, and root cause.

### Lab 8.2: Differential testing against brute force

- **Goal:** Trust a fast algorithm by comparing it with an obviously-correct slow one.
- **Setup:** Aider (a command-line AI coding assistant that edits files in your project) with your largest model, in a new git repo (a folder whose history is tracked by git; Module 04).
- **Steps:**
  1. Problem: *"Given meeting intervals [start, end), return the minimum number of rooms needed."*
  2. Ask for a brute-force solution: `"Write min_rooms_brute(intervals) that checks, at every start time, how many intervals overlap it. Prioritize obvious correctness over speed."` Review it carefully. It's your **oracle**: a trusted reference whose answers you compare against.
  3. Ask for an efficient solution: `"Write min_rooms(intervals) in O(n log n)."`
  4. Write a Hypothesis test comparing the two on random lists of up to 8 intervals. Include intervals that touch (`[1,3)` and `[3,5)`; the square bracket includes the start, the round bracket excludes the end), which should **not** overlap.
  5. If they disagree, decide which one is wrong (it can be the brute force). Fix it with the AI, giving it the counterexample.
- **What to look for:** Touching-interval handling (`<` vs. `<=`) is the classic bug. Also check zero-length intervals.
- **Deliverable:** Both implementations, the property test, counterexamples found, and fixes.

### Lab 8.3: Name that problem

- **Goal:** Practice mapping fuzzy requirements to known algorithms, and see how naming the problem changes AI output.
- **Steps:**
  1. For each requirement, first write down the algorithm you think applies:
     - (a) "Install packages so that each package's dependencies are installed before it."
     - (b) "Find the fewest number of flight connections between two airports."
     - (c) "Find the cheapest route given ticket prices."
     - (d) "Suggest corrections for a misspelled word from a dictionary."
     - (e) "Determine whether two users are in the same friend network, as friendships are added over time."
     - (f) "Maximize the number of non-overlapping talks one person can attend."
  2. Ask the model to implement (a) and (c) **without** naming the algorithm. Then ask again, naming it ("Use Kahn's algorithm for topological sort and raise an error on cycles").
  3. Compare correctness on adversarial tests (cycles, disconnected nodes, ties, unreachable targets).
- **Deliverable:** Your mapping, and a comparison of named vs. unnamed outputs.

## Review checklist

- [ ] Can you name the underlying problem and the standard algorithm for it?
- [ ] What's the loop invariant? Does the code maintain it on every branch?
- [ ] Does each loop provably terminate (a shrinking variant)?
- [ ] Are boundaries consistent (half-open vs. closed intervals; `<` vs. `<=`)?
- [ ] Empty input, single element, all equal, duplicates, negative numbers, max sizes?
- [ ] Graphs: visited set, cycles, disconnected components, unreachable targets, self-loops?
- [ ] Are input assumptions (sorted, non-negative weights, acyclic) validated or documented?
- [ ] Is recursion depth bounded? Is repeated work memoized?
- [ ] If greedy: has someone tried to find a counterexample?
- [ ] Is there a property-based or differential test?

## Exercises

1. State a loop invariant for this function and use it to argue correctness:
   ```python
   def running_max(a):
       best = a[0]
       for i in range(1, len(a)):
           if a[i] > best:
               best = a[i]
       return best
   ```
   What input breaks it, and how would you specify the behavior?
2. **Find the bug:**
   ```python
   def search(a, t):
       lo, hi = 0, len(a) - 1
       while lo < hi:
           mid = (lo + hi) // 2
           if a[mid] < t:
               lo = mid + 1
           else:
               hi = mid
       return lo if a[lo] == t else -1
   ```
   Give an input that crashes it and one that returns a wrong answer, if one exists.
3. Show that greedy fails for coin change with coins {1, 5, 6, 9} and amount 11. What does DP return?
4. You need to sort 10 million records by `(country, signup_date)`. Explain two correct ways to do it in Python and why stability matters for one of them.
5. Explain why BFS finds shortest paths by edge count but not by weight. Give a three-node counterexample.
6. Kahn's algorithm processes 7 of 10 nodes and then finds no node with in-degree 0. What does that mean, and what should the code do?
7. Write five properties a correct `dedupe_preserving_order(items)` must satisfy.
8. ★ For edit distance between strings of lengths m and n, define the subproblem, the recurrence, the base cases, and the time and space cost.
9. ★ "Binary search on the answer": a job queue has tasks with known durations, to be processed in order by k workers, each taking a contiguous run. Describe how to find the minimum possible finish time.
10. ★ Design a differential test for a function claimed to compute the k most frequent words in a document in O(n log k). What is your oracle? How do you handle ties?

## Key takeaways

- The hard part is **naming the problem**. Once named, the AI can usually implement the standard solution, and you can say "use algorithm X" in your prompt.
- **Invariants** are the fastest way to review loops. Most algorithm bugs are boundary bugs.
- Know the "big five" graph algorithms and their preconditions (acyclic graph, non-negative weights).
- Greedy is fast and often wrong. DP is for overlapping subproblems.
- Test algorithms with **properties** and **brute-force oracles**, not just examples.
- Fluent explanations aren't evidence. Tests and invariants are.

## Further reading

- Steven Skiena, *The Algorithm Design Manual* (3rd ed.): the war stories and catalog are excellent for problem recognition.
- Jon Bentley, *Programming Pearls*, Column 4 ("Writing Correct Programs"): the binary search story.
- Joshua Bloch, ["Extra, Extra – Read All About It: Nearly All Binary Searches and Mergesorts are Broken"](https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/) (Google Research blog, 2006).
- [Hypothesis documentation](https://hypothesis.readthedocs.io/), especially "What you can generate and how".
- Jeff Erickson, [*Algorithms*](https://jeffe.cs.illinois.edu/teaching/algorithms/) (free online), chapters on graph search and dynamic programming.
