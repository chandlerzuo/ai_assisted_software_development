# Module 07: Core Data Structures

> **Slides:** [lecture deck](../../slides/07-core-data-structures/index.html), with animated visualizations and demos
> **Replaces / compresses:** CS2 / Data Structures. We keep the operations, costs, invariants, and selection judgment. We drop hand-implementing every structure.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 06 Cost models & complexity

## Why this matters

Most software is data moving through data structures (organized ways of storing data in memory so that certain operations are fast). Pick the right one and the code is short, fast, and obviously correct. Pick the wrong one and you get hidden quadratic loops, unbounded memory growth, or subtle ordering bugs, and no amount of clever code fixes it.

AI assistants are reasonably good at implementing a data structure once you've named it. They're much worse at choosing one, because the right choice depends on facts that live in your head and not in the prompt: how big the data gets, which operations happen most, whether order matters, whether duplicates are allowed, whether the data must survive a restart (memory is wiped when a program stops). Choosing is the engineer's job. This module teaches you to choose, and to notice when the AI chose badly.

You won't be asked to code a red-black tree from memory. You will be asked, in design reviews and interviews, "Why a hash map here? What happens when it gets big? What's the worst case?" You need crisp answers.

## Learning objectives

After this module, students can:

- **State** the operations and costs of arrays, linked lists, stacks, queues, deques, hash maps/sets, binary search trees (balanced), heaps, tries, and graphs (each defined below).
- **Explain** how a hash table works, why it's O(1) on average, and how it degrades.
- **Explain** why balanced trees guarantee O(log n) and what ordered operations they support that hash maps don't.
- **Choose** a data structure from a description of the workload, and justify the choice in terms of operation frequencies and costs.
- **Represent** graphs as adjacency lists or matrices and pick between them.
- **Detect** wrong data-structure choices and mutation/aliasing (changing data that two names share) bugs in AI-generated code.
- **Map** each abstract structure to its concrete Python (and JavaScript) implementation.

## Core concepts

### 1. Abstract data types vs. implementations

An **abstract data type (ADT)** is a contract: what operations exist and what they mean. A **data structure** is a concrete way to implement it, with specific costs. (Operation costs are written in big-O, from Module 06; n is the number of items stored.)

| ADT | Operations | Typical implementations |
|---|---|---|
| List / sequence | get(i), set(i), append, insert, remove | dynamic array, linked list |
| Stack | push (add), pop (remove), peek (look without removing) (LIFO: last in, first out) | dynamic array |
| Queue | enqueue (add at back), dequeue (remove from front) (FIFO: first in, first out) | circular buffer, deque, linked list |
| Map (dictionary) | put(k, v), get(k), delete(k) (k is a key, v the value stored under it) | hash table, balanced BST |
| Set | add, contains, remove | hash table, balanced BST |
| Priority queue (always serves the most urgent item) | insert, peek-min, pop-min | binary heap |
| Graph (things and the connections between them) | vertices, edges, neighbors | adjacency list, adjacency matrix |

Specs should be written in terms of the ADT ("we need a map from user ID to session"). The implementation is a decision with trade-offs.

### 2. Arrays (dynamic arrays)

An **array** is a numbered row of items. Elements are stored **contiguously** (side by side) in memory. The address of element i (its location in memory) is `base + i × size`, which is why indexing is O(1).

| Operation | Cost |
|---|---|
| get/set by index | O(1) |
| append at end | O(1) amortized (Module 06) |
| insert/delete at front or middle | O(n) (shift elements) |
| search unsorted | O(n) |
| search sorted (binary search) | O(log n) |

Python `list` and JavaScript `Array` are dynamic arrays. Contiguity makes arrays very **cache-friendly** (Module 09), so they're often faster in practice than their big-O suggests relative to pointer-based structures.

### 3. Linked lists

Each node holds a value and a pointer (a reference to where another item lives in memory) to the next node (and, in a doubly linked list, the previous one).

| Operation | Cost |
|---|---|
| insert/delete at a known node | O(1) |
| get by index | O(n) |
| search | O(n) |

Linked lists are rarely the right choice in application code: arrays beat them in practice because of caching. They matter as **building blocks** (inside LRU caches, deques, and OS kernels (the core of an operating system)) and as an interview staple. Know how to reason about them; don't reach for them by default.

### 4. Stacks, queues, and deques

- **Stack (LIFO):** a pile where you add and remove at the top, like plates. Used for undo history, function calls (the call stack: the record of which functions are currently running), matching brackets, depth-first search (exploring as deep as possible before backing up; Module 08). A Python `list` with `append`/`pop` works.
- **Queue (FIFO):** a line where you join at the back and leave at the front. Used for job processing, breadth-first search (exploring level by level; Module 08), buffering requests. Use `collections.deque` (`append`/`popleft`, both O(1)). **Never** use `list.pop(0)`, which is O(n).
- **Deque** ("deck", double-ended queue): add and remove at both ends in O(1). Sliding windows (looking at the most recent k items), work-stealing schedulers (how idle worker threads grab tasks).
- **Bounded queues** (`deque(maxlen=k)`, or `queue.Queue(maxsize=k)` for threads, i.e. parts of a program running at the same time; Module 11) are a key reliability tool: an unbounded queue in production (running live for real users) is a memory leak (memory that keeps growing and is never freed) waiting for a traffic spike (Module 19).

### 5. Hash tables (maps and sets)

The workhorse of practical programming. Python `dict`/`set`, JavaScript `Map`/`Set`/objects, Java `HashMap`. A **hash table** stores values under keys and finds them without searching, by computing where each key belongs.

**How it works:**

1. Keep an array of **buckets** (slots) of size m. (A key is the lookup name, like a word in a dictionary; the value is what's stored.)
2. To store key k, compute `h = hash(k)` (a deterministic function that turns a key into a big integer), then a slot index `h mod m` (the remainder after dividing by m, which is always between 0 and m−1).
3. Two keys can land in the same slot: a **collision**. Handle it by chaining (a small list per bucket) or by open addressing (probe the next slots). Python uses open addressing.
4. Keep the **load factor** α = n/m (items per slot) bounded, say α ≤ ⅔. When the table fills, allocate a bigger array (usually double) and **rehash** (recompute every slot) everything. Like `list.append`, this is O(1) amortized.

**Why O(1) on average:** if the hash function spreads keys uniformly, the expected number of keys in any slot is α, a constant. So the expected lookup cost is O(1 + α) = O(1).

**Why O(n) in the worst case:** if many keys collide (a bad hash function, or an attacker choosing keys deliberately), one slot holds them all and lookups become linear scans. This is the basis of real **hash-flooding denial-of-service attacks** (deliberately overloading a service so real users can't use it), which is why Python randomizes string hashing per process (`PYTHONHASHSEED`, an environment variable, i.e. a named setting passed to programs; Module 04).

**Probability check (birthday problem):** with m slots and n keys, collisions become likely once n ≈ √m. With m = 365, you expect a collision with about 23 keys. Collisions are normal; hash tables are designed around them.

**Rules hash tables impose:**

- Keys must be **hashable** (able to produce a stable hash) and their hash must **not change** while they're in the table. In Python, mutable (changeable in place) `list` and `dict` can't be keys. Use a `tuple` (a fixed list) or `frozenset` (a fixed set).
- If two keys are equal, their hashes must be equal. Custom classes (programmer-defined types; Module 14) that define `__eq__` (what "equal" means) must also define a consistent `__hash__` (what number represents them).
- **No ordering by key.** Python dicts preserve *insertion* order (since 3.7), but you can't ask for "all keys between 100 and 200" efficiently.

### 6. Trees and balanced binary search trees

A **tree** is a structure of nodes where each node points to child nodes (like a family tree or folder hierarchy); the top node is the root. In a **binary** tree, each node has at most two children. A **binary search tree (BST)** keeps the invariant (a rule that always holds): for each node, everything in the left subtree (the part hanging below its left child) is smaller and everything in the right subtree is larger. Search walks down one path, so it costs O(height) (height = the number of levels).

- If the tree is **balanced**, height ≈ log₂ n, so search, insert, and delete are O(log n).
- If you insert keys in sorted order into a naive BST, it degenerates into a linked list with height n, and operations become O(n).
- **Self-balancing** trees (red-black, AVL, B-trees; named after their inventors or tricks) rebalance on insert and delete to guarantee O(log n). You don't need to know the rotation details. You need to know the guarantee.

**What ordered structures give you that hash maps don't:**

- In-order iteration (visiting keys from smallest to largest)
- Range queries: all keys between a and b, in O(log n + k) for k results
- Floor/ceiling: the largest key ≤ x
- Min/max in O(log n)

**B-trees** are balanced trees with many keys per node, designed so each node fits one disk page (the chunk of data a disk reads at once). Nearly every relational database (stores data in linked tables) index (a lookup structure that speeds up queries) is a B-tree (or B+-tree) (Module 15). When someone says "add an index", they mean "build a B-tree on that column".

Python has no built-in balanced BST. Options: keep a sorted list and use `bisect` (O(log n) search, O(n) insert, which is fine for read-heavy data), or use the `sortedcontainers` library (a package installed with `uv add` or `pip install`; Module 04). Java has `TreeMap`; C++ has `std::map`. (`bisect` is Python's module for binary search in a sorted list.)

### 7. Heaps and priority queues

A **binary heap** is a complete binary tree (every level full except possibly the last) stored in an array where every parent ≤ its children (a min-heap). "Index 0" is the first array position. The minimum is always at index 0.

| Operation | Cost |
|---|---|
| peek-min | O(1) |
| push | O(log n) |
| pop-min | O(log n) |
| build from n items (`heapify`) | O(n) |
| search for an arbitrary item | O(n) |

Uses: schedulers (run the next job by deadline), Dijkstra's shortest path (finding the cheapest route through a graph; Module 08), merging k sorted streams, and **top-k** (keep a heap of size k: O(n log k) instead of sorting everything in O(n log n)).

Python: `heapq` (a min-heap on a list: smallest item first). For a max-heap, push negated priorities or `(−priority, item)` tuples (fixed groups of values).

### 8. Tries (prefix trees)

A tree where each edge is a character and each path from the root spells a prefix (the beginning of a word, like "aut" in "autumn"). Lookup of a word of length L is O(L), independent of how many words are stored. Uses: autocomplete, spell-check, IP routing tables (how network routers pick the next hop for an address; Module 12). In practice, a sorted list with `bisect`, or a database `LIKE 'abc%'` query (SQL for "starts with abc") on an index, often suffices.

### 9. Graphs

A **graph** is a set of **vertices** (nodes, the things) connected by **edges** (the links), possibly directed (one-way) and possibly weighted (each edge has a cost). Road networks, social networks, dependency graphs (packages, build steps), state machines (systems that move between a fixed set of states), and microservice call graphs (which small services call which) are all graphs.

| Representation | Space | Check edge (u, v) | Iterate neighbors of u | Best for |
|---|---|---|---|---|
| Adjacency list (`dict[node, list[node]]`: each node maps to its list of neighbors) | O(V + E) | O(deg u) | O(deg u) | **Sparse graphs (most real ones)** |
| Adjacency matrix (V × V grid) | O(V²) | O(1) | O(V) | Dense graphs, small V |

A social network with 10⁸ users and about 200 friends each has E ≈ 10¹⁰. An adjacency matrix would need 10¹⁶ cells, which is impossible. Use adjacency lists. (V is the number of vertices, E the number of edges, deg u the number of neighbors of u; a **sparse** graph has few edges relative to V², a **dense** one many.) Algorithms on graphs (BFS, DFS, shortest paths, topological sort) are in Module 08.

### 10. Choosing: a decision guide

Start from the **operations and their frequencies**, then pick:

| You need… | Use |
|---|---|
| Lookup by key, no ordering | hash map |
| Membership test / dedupe | hash set |
| Lookup by key **and** range queries or sorted iteration | balanced BST / sorted container / database index |
| Process in arrival order | queue (deque) |
| Most recent first, undo | stack |
| Repeatedly take the smallest/largest/most urgent | heap |
| Top-k of a large stream | heap of size k |
| Prefix search | trie or sorted list + bisect |
| Relationships between entities | graph (adjacency list) |
| Count occurrences | hash map of counts (`collections.Counter`, a dict specialized for counting) |
| Fixed-size recent history | bounded deque / ring buffer (a fixed array that wraps around) |
| Recently used with eviction (LRU cache: keeps recent results, discards the least recently used) | hash map + doubly linked list (`functools.lru_cache`, `OrderedDict`) |

Worked example. *"Track the last 1,000 events per user, and let support staff look up any user's events instantly."* Operations: append an event (frequent), look up by user (frequent), evict the oldest beyond 1,000. Choice: `dict[user_id, deque(maxlen=1000)]`. That's O(1) for every operation, with memory bounded at 1,000 × number of users. Also ask: does it need to survive restarts? If so, it belongs in a database or cache server (a separate program that keeps frequently needed data in fast memory), not in process memory (the memory belonging to one running program).

### 11. Mutability and aliasing

Many data-structure bugs aren't about cost at all. They're about **sharing**. A **reference** is a name pointing at data in memory; two names can point at the same data.

```python
grid = [[0] * 3] * 3       # three references to the SAME inner list
grid[0][0] = 1
print(grid)                # [[1, 0, 0], [1, 0, 0], [1, 0, 0]]

def add_item(item, bucket=[]):   # default evaluated once, shared across calls
    bucket.append(item)
    return bucket
```

- Assignment (`b = a`) copies a *reference*, not the data.
- `copy.copy` is shallow; `copy.deepcopy` copies nested structures.
- Mutating (changing) a collection while iterating (looping) over it is undefined or an error (`RuntimeError: dictionary changed size during iteration`). "Shallow" copies duplicate only the outer container; inner lists are still shared.
- Returning an internal list from a class lets callers mutate your internal state (the data an object keeps inside itself; Module 14).

## What we skip (and why)

- **Implementing red-black/AVL rotations, skip lists, and splay trees by hand.** You need the guarantees and when to use them. Libraries provide well-tested implementations.
- **Pointer manipulation drills** (reversing linked lists in place, and so on). Useful for interviews and C programming, rarely needed in practice. Interview-bound students should practice a handful.
- **Exotic structures** (Fibonacci heaps, van Emde Boas trees, segment trees). Specialist territory. We name probabilistic structures (approximate answers in tiny memory: Bloom filters, HyperLogLog) in Module 23 where they matter for systems.
- **Proofs of amortized bounds (average cost over a sequence of operations) via potential functions.** The doubling argument is enough.

## How AI gets this wrong

| Failure | What it looks like | Detect / prevent |
|---|---|---|
| **List where a set/dict belongs** | `if x not in seen_list` in a loop | Search for `in` on lists; ask "what are the hot operations?" |
| **`list.pop(0)` as a queue** | BFS or job loops using `pop(0)` | Require `deque` for FIFO |
| **Sorting to get the max or top-k** | `sorted(items)[-1]`, or sorting 10⁷ items to get 10 | Use `max`, or `heapq.nlargest(k, …)` |
| **Unbounded in-memory structures** | Global dict cache that grows forever | Ask "what bounds this?"; use LRU or TTL (entries expire after a time-to-live), or an external cache |
| **Mutable default arguments / aliasing** | `def f(x, acc=[])`, `[[0]*n]*m` | Lint rules (automatic code checks; e.g., ruff `B006`); test calls in sequence |
| **Unhashable or mutable keys** | Using lists as dict keys; mutating an object after inserting it in a set | Use tuples or frozen dataclasses (immutable record types) |
| **Custom `__eq__` without `__hash__`** | Objects that are "equal" but land in different set slots | Review data classes; use `@dataclass(frozen=True)` (a decorator that makes a read-only record type) |
| **Assuming dict order means sorted** | Relying on insertion order as if it were key order | Make ordering explicit in spec and tests |
| **Adjacency matrix for sparse graphs** | O(V²) memory blowup | Ask for V and E estimates |
| **Over-engineering** | Hand-rolled trie or BST when `dict` or `bisect` suffices | Prefer standard library; demand justification |

## Labs (open-source LLM)

### Lab 7.1: Choose the structure, then check the AI

- **Goal:** Practice selection judgment and compare it with the model's.
- **Setup:** Any model via chat.
- **Steps:**
  1. For each scenario below, **first write your own choice and justification** (operations, frequencies, cost).
     - (a) A spell checker that tests whether each word of a document is in a 200,000-word dictionary.
     - (b) An emergency room triage system that always serves the most urgent patient.
     - (c) A leaderboard showing the top 10 of 5 million players, updated continuously.
     - (d) A browser's back/forward buttons (the pages you visited).
     - (e) A calendar that answers "which events are between 2 pm and 5 pm on Tuesday?"
     - (f) A rate limiter (blocks users who make too many requests) that counts each user's requests in the last 60 seconds.
     - (g) Course prerequisites, to determine a valid order to take courses.
  2. Ask the model the same question for each, with *no* hints about expected sizes. Then ask again *with* sizes and operation frequencies.
  3. Compare. Where did adding sizes change the model's answer?
- **What to look for:** Models default to "use a dictionary" or "use a list". Without sizes, they often miss heaps for (c) and ordered structures for (e).
- **Deliverable:** Table: your choice, model's choice (no context), model's choice (with context), and final verdict.

### Lab 7.2: Catch the wrong choice

- **Goal:** Detect and fix data-structure misuse in AI-generated code, verified by tests and measurement.
- **Setup:** Small model (3B–7B: billions of parameters, small enough to run locally) with Aider (a terminal AI coding assistant) in a fresh git repo (Module 04).
- **Steps:**
  1. Prompt: `"Write a Python module with a class TaskScheduler supporting add_task(name, priority), next_task() which returns and removes the highest-priority task (ties broken by insertion order), and peek(). Include pytest tests."`
  2. Review the diff (`git diff HEAD~1`, changes since the previous commit). What structure did it use? What are the costs of each method?
  3. Write additional tests yourself for: ties, empty scheduler, 100,000 tasks, and interleaved adds and removes. Do they pass?
  4. Benchmark `next_task()` over 100,000 tasks. If the implementation sorts on every call or scans a list, ask Aider to switch to `heapq` with an insertion counter for tie-breaking. Re-run all tests.
- **What to look for:** Sorting inside `next_task`, `max()` scans, tie-breaking bugs (comparing task names when priorities tie), and `heapq` with unorderable payloads (items Python can't compare) causing `TypeError`.
- **Deliverable:** Original vs. final cost table, your added tests, and timing results.

### Lab 7.3: Aliasing hunt

- **Goal:** Build intuition for references and mutation.
- **Steps:**
  1. Ask the model to `"write 5 short Python snippets that each contain a subtle bug caused by aliasing or mutation, without comments revealing the bug"`.
  2. Swap with a classmate. Predict each snippet's output, then run it.
  3. For each bug, write a test that would have caught it.
- **Deliverable:** Predictions, actual outputs, and tests.

## Review checklist

- [ ] What are the dominant operations, and is this structure efficient for *those*?
- [ ] Is any linear search happening where a hash lookup would do?
- [ ] Is FIFO implemented with `deque` (not `pop(0)`)?
- [ ] Is ordering required? If so, is it explicit (sorted structure, explicit sort) rather than accidental?
- [ ] Is every in-memory collection bounded? What happens at 10× and 100× the data?
- [ ] Are keys immutable and hash-consistent with equality?
- [ ] Any mutable default arguments, shared inner lists, or internal state leaked to callers?
- [ ] Is a hand-written structure justified over the standard library?
- [ ] Should this data live in a database or cache instead of process memory?

## Exercises

1. Give the cost of each operation for a Python `list`, `dict`, `set`, `deque`, and `heapq`-based list: insert, delete, lookup by key/value, get min, iterate in sorted order.
2. A hash table has 1,024 slots and 700 keys. What's the load factor? On average, how many keys share a slot? Roughly how many keys did it take before the first collision was likely?
3. Explain how an attacker could make a web server's hash table slow, and what defenses exist.
4. Insert 1, 2, 3, 4, 5 into a naive (non-balancing) BST. Draw the result. What's the cost of searching for 5? How does a balanced tree fix this?
5. **Predict the output:**
   ```python
   a = [1, 2, 3]
   b = a
   c = a[:]
   b.append(4)
   c.append(5)
   print(a, b, c)
   ```
6. You need the 100 largest values from a stream of 10⁹ numbers that doesn't fit in memory. Describe an approach and its time and space cost.
7. Choose between an adjacency list and a matrix: (a) 50 cities, all pairwise flight prices; (b) a dependency graph of 30,000 packages averaging 8 dependencies each.
8. ★ Design the data structures for an LRU cache with O(1) `get` and `put`. Explain why a hash map alone or a list alone isn't enough.
9. ★ A colleague's AI-generated class stores user sessions in a module-level `dict` (a variable defined at the top of a file) in a web server running 8 worker processes (separate copies of the server program; Module 10). List at least three problems.
10. ★ Write the test cases (inputs and expected outputs) you would require for a priority queue with stable tie-breaking.

## Key takeaways

- Choose data structures from **operations × frequencies × sizes**. That information belongs in your spec.
- Hash maps and sets are O(1) on average and O(n) in the worst case. They give you no key ordering, and keys must be immutable.
- Balanced trees give O(log n) plus ordering and range queries. Database indexes are B-trees.
- Heaps are for "repeatedly take the best" and top-k. Deques are for queues.
- Graphs are everywhere. Default to adjacency lists.
- Many "data-structure bugs" are really **aliasing and mutation** bugs.
- Prefer the standard library, and make the AI justify anything custom.

## Further reading

- Python docs: [Data Structures tutorial](https://docs.python.org/3/tutorial/datastructures.html), [`collections`](https://docs.python.org/3/library/collections.html), [`heapq`](https://docs.python.org/3/library/heapq.html), [`bisect`](https://docs.python.org/3/library/bisect.html).
- Steven Skiena, *The Algorithm Design Manual* (3rd ed.), Chapters 3–4 and the "Hitchhiker's Guide" catalog.
- Robert Sedgewick & Kevin Wayne, *Algorithms* (4th ed.), Chapter 3 (searching, BSTs, hash tables).
- Brandon Rhodes, "The Dictionary Even Mightier" (PyCon talk): how Python dicts work.
- Crosby & Wallach, "Denial of Service via Algorithmic Complexity Attacks" (USENIX Security 2003).
