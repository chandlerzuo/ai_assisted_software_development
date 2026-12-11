# Module 11: Concurrency

> **Slides:** [lecture deck](../../slides/11-concurrency/index.html), with animated visualizations and demos
> **Replaces / compresses:** the concurrency units of Operating Systems and Parallel Programming. We keep race conditions, atomicity, locks, deadlock, producer/consumer, async I/O, and races *across processes and machines*. We drop implementing synchronization primitives and lock-free data structures.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 05 Testing fundamentals, 07 Core data structures, 10 Operating systems

## Why this matters

Two customers click "Buy" on the last concert ticket within the same 10 milliseconds (a millisecond is a thousandth of a second). Both see "Success!" One of them is going to have a very bad evening. Two bank transfers between the same accounts in opposite directions freeze forever. A counter of page views is always a little too low, and nobody knows why.

**Concurrency** means a program doing several things during overlapping periods of time. Two words you'll see constantly: a **thread** is an independent line of execution inside a program (several threads can run in one program and share its memory), and a **process** is a running program with its own private memory (Module 10). **Shared state** is data that more than one thread or process can read and change.

These are **concurrency bugs**, and they have three properties that make them the most dangerous class of AI-generated defects:

1. **They pass tests.** A race might occur once in 10,000 runs, and unit tests run each path once.
2. **They're invisible when reading code line by line** (code is plain text; each line is read and run in order, but separate executions of the same code can run between each other's lines). Each line is correct. The bug is in how lines from *different* executions interleave.
3. **AI models write sequential-looking code by default.** Ask for "a function to book a seat" and you get *check if available → mark as booked*, which is a textbook race the moment two requests run at once, as every web server (a program that answers requests from browsers and other programs over the network; Module 12) does.

This module teaches you to see interleavings, to know which tools prevent which bugs, and to *test* for races rather than hope. It's the direct foundation for Project 2, a ticketing service (a program that sells tickets) that must never double-book.

## Learning objectives

After this module, students can:

- **Distinguish** concurrency from parallelism, and threads from processes from async tasks.
- **Identify** race conditions (lost update, check-then-act, read-modify-write) by reasoning about interleavings.
- **Explain** atomicity and use locks to protect critical sections correctly.
- **Explain** the four conditions for deadlock and prevent deadlock with lock ordering and timeouts.
- **Apply** safe patterns: immutable data, message passing with queues, thread-safe structures, and confinement.
- **Explain** Python's GIL (Global Interpreter Lock, defined in section 7) and choose threads, processes, or `asyncio` (Python's built-in toolkit for running many waiting tasks on one thread) for a given workload.
- **Recognize** races *across processes and machines* and fix them with database-level atomicity (all-or-nothing operations; conditional updates, transactions, constraints, each defined in section 8).
- **Design** tests that reliably expose races.

## Core concepts

### 1. Concurrency vs. parallelism

- **Concurrency:** multiple tasks *in progress* over the same period, possibly interleaved on one core (**core**: one independent processing unit of the CPU, the chip that executes instructions). It's about structure: dealing with many things at once.
- **Parallelism:** multiple tasks *executing at the same instant* on multiple cores. It's about speed.

A web server handling 1,000 open connections on one core is concurrent but not parallel. A video encoder using 8 cores is parallel.

Units of concurrency:

| Unit | Memory | Switch cost | Typical use |
|---|---|---|---|
| **Process** | Separate address space (its own private memory; isolated) | Highest | Isolation, true parallelism in Python, multiple web workers |
| **Thread** | Shared address space within a process | Medium | Concurrent I/O; parallel CPU work in most languages |
| **Async task / coroutine** (a function that can pause and let others run) | Shared, cooperatively scheduled on one thread (each task voluntarily pauses) | Lowest | Thousands of concurrent network operations |

**Shared memory is what makes threads both useful and dangerous.**

### 2. Interleavings: the mental model

The **scheduler** (the part of the OS that decides which thread runs when; Module 10) can pause a thread between *any* two machine-level steps and run another. An **interleaving** is one particular order in which the steps of several threads get mixed together. Even `count += 1` ("add 1 to `count`") is not one step. It's three, using a **register** (a tiny scratch slot inside the CPU):

```
read count      → register
add 1           → register
write register  → count
```

Two threads incrementing `count` (initially 0):

```
Thread A: read count (0)
Thread B: read count (0)
Thread A: write 1
Thread B: write 1          ← one increment is lost
```

This is a **lost update**. To reason about concurrent code, ask: **"What if another thread runs right here?"** at every gap between steps that touch shared state.

**How many interleavings are there?** Two threads with k steps each can interleave in C(2k, k) ways. For k = 3 that's 20, and for k = 10 it's 184,756. You can't test them all by running the code a few times. That's why reasoning, and tools that make races likely, matter.

### 3. Race condition patterns

A **race condition** is when the result depends on the exact timing of independent threads (they "race" to get there first). Three patterns cover most real bugs:

**(a) Read-modify-write** (lost update): `counter += 1`, `balance = balance - amount`, `cache[k] = cache.get(k, 0) + 1`.

**(b) Check-then-act:** decide based on a check that's stale by the time you act.

```python
def book_seat(seat):
    if seat.status == "available":    # check
        # ← another request books the same seat here
        seat.status = "booked"        # act
        return True
    return False
```

Also: `if not os.path.exists(p): create(p)`, `if key not in cache: cache[key] = compute()`, and "if the username isn't taken, insert it."

**(c) Publication before initialization:** another thread sees an object before it's fully set up (initialized), such as a half-built config (a settings object).

### 4. Atomicity and locks

An operation is **atomic** if no other thread can observe it half done. We make a sequence of steps atomic by protecting it with a **lock** (also called a **mutex**, short for "mutual exclusion"): only one thread can hold the lock at a time, and the others wait. The protected code is a **critical section**.

```python
import threading

lock = threading.Lock()

def book_seat(seat):
    with lock:                        # critical section starts
        if seat.status == "available":
            seat.status = "booked"
            return True
        return False                  # lock released on exit, even on exception
```

Rules for using locks correctly:

1. **Every access** to the shared state, reads included, must hold the *same* lock. One unprotected path breaks everything.
2. **The check and the act must be inside the same critical section.** Locking them separately doesn't help.
3. **Keep critical sections short.** Never do slow I/O (network calls, sleeps) while holding a lock if you can avoid it, because everyone else waits.
4. **Use `with lock:`** so the lock is released on exceptions.

Locks trade throughput (work done per second) for correctness. A single global lock is correct but can serialize your whole program. Finer-grained locks (one per seat, per account) allow more parallelism but invite deadlock.

### 5. Deadlock, livelock, starvation

**Deadlock:** threads wait for each other forever (like two cars each blocking the other at a narrow bridge).

```python
def transfer(a, b, amount):
    with a.lock:
        with b.lock:          # Thread 1: transfer(x, y); Thread 2: transfer(y, x)
            a.balance -= amount
            b.balance += amount
```

Thread 1 holds x's lock and waits for y's. Thread 2 holds y's lock and waits for x's. Neither ever proceeds.

Deadlock requires **all four** (Coffman, after the researcher who described them) conditions:

1. **Mutual exclusion:** resources are held exclusively.
2. **Hold and wait:** a thread holds one resource while waiting for another.
3. **No preemption:** resources can't be forcibly taken away from the thread holding them.
4. **Circular wait:** a cycle of threads each waiting for the next.

Break any one to prevent it. In practice:

- **Lock ordering** (breaks circular wait): always acquire locks in a global order, e.g., by account ID: `first, second = sorted([a, b], key=lambda acct: acct.id)`.
- **Timeouts** (breaks hold-and-wait): `lock.acquire(timeout=1)` (give up waiting after 1 second), then release what you hold, back off (wait a bit), and retry.
- **Coarser locking:** one lock for the whole operation.

**Livelock:** threads keep reacting to each other and make no progress, like two people repeatedly stepping aside the same way in a hallway. Fix it with randomized backoff. **Starvation:** one thread never gets the resource because others keep winning (a never-ending line-cutter problem).

### 6. Safer patterns: avoid sharing mutable state

The best lock is the one you don't need:

- **Immutability:** data that never changes can be shared freely. Use frozen dataclasses (Python classes whose fields can't be changed after creation) and tuples (fixed lists).
- **Confinement:** each piece of state is owned by exactly one thread or task.
- **Message passing:** threads communicate by sending messages through a thread-safe **queue** (a first-in, first-out waiting line of items; "thread-safe" means safe for several threads to use at once) instead of sharing objects ("don't communicate by sharing memory; share memory by communicating"). Python's `queue.Queue` is thread-safe.

**Producer/consumer** (one side creates work items, the other side processes them) with a bounded queue (one with a maximum size):

```python
import queue, threading

jobs = queue.Queue(maxsize=100)     # bounded: producers block when full (backpressure)

def producer():
    for item in read_items():
        jobs.put(item)              # blocks if the queue is full
    jobs.put(None)                  # sentinel: no more work

def consumer():
    while (item := jobs.get()) is not None:
        handle(item)
```

The bounded queue provides **backpressure**: a fast producer can't exhaust memory (Modules 19 and 24). The `None` item is a **sentinel**, a special marker value meaning "no more work". With multiple consumers, send one sentinel per consumer.

### 7. Python specifics: the GIL, threads, processes, asyncio

CPython (the standard Python implementation) has a **Global Interpreter Lock (GIL)**: only one thread executes Python bytecode (Python's compiled instructions; Module 09) at a time. Consequences:

- **Threads don't speed up CPU-bound pure-Python code.** Use `multiprocessing` / `ProcessPoolExecutor` (a pool of worker processes), or libraries that release the GIL (NumPy, a fast numeric library, and many C extensions, i.e. modules written in the C language).
- **Threads do help I/O-bound work.** The GIL is released while waiting on network or disk (**I/O**, input/output).
- **The GIL does not make your code thread-safe.** Thread switches can still happen between the bytecodes of `count += 1`. Races are rarer in modern CPython, which makes them *harder* to catch, not absent.
- Python 3.13+ offers an experimental **free-threaded** build (a special version) without the GIL. In that build, races in code that "always worked" can start appearing more often.

**`asyncio`** runs many coroutines on one thread. A coroutine runs until it hits `await` (a marker meaning "I'm waiting for something; let others run"), then yields to the **event loop** (the scheduler that decides which task runs next).

```python
async def fetch_all(urls):
    async with httpx.AsyncClient() as client:
        return await asyncio.gather(*(client.get(u) for u in urls))
```

Two key facts:

1. **Races can still happen across `await` points.** Check-then-act with an `await` in between is a race: `if not await cache.has(k): await cache.set(k, ...)`.
2. **Never block the event loop.** Calling a blocking function (one that sits and waits without yielding) (`time.sleep`, `requests.get`, a heavy CPU loop, a synchronous DB driver) inside `async def` freezes *every* task. Use async libraries, or `await asyncio.to_thread(blocking_fn)`.

Choosing:

| Workload | Python choice |
|---|---|
| Many concurrent network calls | `asyncio` (or a thread pool if libraries are synchronous) |
| A few blocking I/O calls in parallel | `ThreadPoolExecutor` |
| CPU-bound pure Python | `ProcessPoolExecutor` / multiple processes |
| Web server | Multiple worker *processes*, each with threads or an event loop |

### 8. Races beyond one process: the ones that matter most in web services

A production web service usually runs **many processes on many machines**. A `threading.Lock` only protects one process (**database**: a separate program that stores data and lets many clients read and change it safely; Module 15). Two requests for the same seat can hit two different servers, and **your in-memory lock does nothing**.

The shared state lives in the database, so atomicity must be enforced *there* (Module 15 goes deeper):

**Atomic conditional update:** make the check and the act a single statement. The snippets below are **SQL**, the language databases understand: `UPDATE` changes rows in a table, `SET` says what to change, `WHERE` picks which rows.

```sql
UPDATE seats
SET status = 'booked', booked_by = :user
WHERE id = :seat_id AND status = 'available';
-- then check the affected row count: 1 = you got it, 0 = someone else did
```

**Uniqueness constraints:** a rule the database enforces. Let it reject duplicates instead of checking first.

```sql
CREATE UNIQUE INDEX one_booking_per_seat ON bookings(event_id, seat_id);
-- INSERT (add a new row) fails with a constraint violation if the seat is already booked
```

**Row locks inside a transaction:** a **transaction** groups several statements so they succeed or fail together, ending with a **commit** (make permanent). `SELECT ... FOR UPDATE` (read a row and lock it) locks the row until commit.

**Optimistic concurrency:** (assume conflicts are rare and detect them afterward) keep a `version` column and update with `WHERE id = :id AND version = :seen_version`. If 0 rows change, someone else won: reload and retry.

**Atomic increments:** `UPDATE counters SET n = n + 1 WHERE id = :id`, never read-then-write in application code.

**Idempotency** (doing it twice has the same effect as doing it once): retries and double-clicks mean the same request can arrive twice. Idempotency keys (Module 16) make "do it twice" equal "do it once".

Rule of thumb: **if correctness depends on state shared across requests, the database (or another single authority) must enforce it atomically.** Application-level checks are for nice error messages, not for correctness.

### 9. Testing for races

Races are probabilistic. If a race window is open 0.1% of the time per request, the chance of hitting it at least once in n concurrent attempts is 1 − (0.999)ⁿ. For n = 100 that's about 10%. For n = 5,000 it's about 99%. So:

- **Stress tests:** run many threads or processes hammering the same resource (**invariant**: a fact that must always be true, such as "total money never changes"). Assert invariants afterwards (exactly one booking per seat, total balance unchanged).
- **Widen the window:** inject `time.sleep(0.001)` between the check and the act (in test builds or via a hook). A race that occurs once in 10,000 runs then happens almost every run. The lab code does exactly this.
- **Use barriers to start threads together** (`threading.Barrier`) so they collide.
- **Test at the right layer:** for web services, fire concurrent HTTP requests (messages sent to a server over the web; Module 12) at a real running server and database, not just function calls.
- **Tools:** ThreadSanitizer (a tool that detects unsynchronized memory access in C/C++/Go/Rust), Go's `-race` flag, and deterministic-simulation testing frameworks (which replay thread timing in a controlled, repeatable way). In Python, mostly stress plus invariant checks.
- **Invariants over outputs:** you often can't predict *which* request wins, but you can assert that *exactly one* did.

## What we skip (and why)

- **Implementing locks, semaphores (counters that limit how many threads enter), and condition variables (a way to wait until something changes) from atomic instructions.** You use the library versions.
- **Lock-free and wait-free data structures (designs that avoid locks), memory models, and memory barriers.** Specialist territory; high-level languages and libraries hide them. Know that "lock-free" code is extremely hard to get right and should be treated with suspicion in review.
- **Classic puzzles** (dining philosophers, sleeping barber) beyond the deadlock conditions they illustrate.
- **GPU programming and SIMD** (graphics-chip and single-instruction-many-data parallelism). Elective material.
- **Distributed consensus.** Introduced conceptually in Module 24.

## How AI gets this wrong

| Failure | Example | Detect / prevent |
|---|---|---|
| **Check-then-act in request handlers** | `if seat.available: seat.book()` via ORM | Look for a read followed by a write of the same record; require a conditional update or a constraint |
| **In-process locks for multi-process state** | `threading.Lock()` protecting database rows in a web app | Ask "how many processes run this?" |
| **Read-modify-write counters** | `obj.count = obj.count + 1; save()` | Require atomic `UPDATE ... SET n = n + 1` |
| **Unprotected reads** | Writes locked, reads not | Check that *every* access holds the lock |
| **Inconsistent lock order** | Nested locks acquired in argument order | Require global ordering |
| **Blocking the event loop** | `requests.get` or `time.sleep` inside `async def` | Grep async functions for blocking calls |
| **Shared mutable globals** | Module-level dicts mutated by handlers | Prefer confinement or thread-safe structures; ask who else touches them |
| **Unbounded queues/threads** | A new thread per request; `Queue()` without `maxsize` | Require pools and bounds |
| **"The GIL makes it safe"** | Comments claiming thread safety due to the GIL | Reject the claim; demand a lock or atomic design |
| **Single-threaded tests only** | No concurrent test for a concurrency-sensitive feature | Require a stress test with invariant checks |

## Labs (open-source LLM)

### Lab 11.1: Reproduce, then fix, a race

- **Goal:** See a race happen, prove it, and fix it.
- **Setup:** Starter [`lab/bank_race.py`](lab/bank_race.py). Any model.
- **Steps:**
  1. Read `bank_race.py`. **Before running it**, predict the final balance and number of successful withdrawals if 50 threads each try to withdraw $10 from a $100 account.
  2. Run it 5 times. Record the results. How often is the invariant (balance ≥ 0, successes ≤ 10) violated?
  3. Set `RACE_WINDOW = 0` and run again. Does the bug "disappear"? Explain why that's dangerous.
  4. Ask the model to fix the race. Review its fix: is the check *and* the act inside one critical section? Is every access protected?
  5. Run the fixed version 20 times with `RACE_WINDOW = 0.001`. The invariant must hold every time.
- **Deliverable:** Prediction, observed results table, the model's fix with your review comments, and the stress-test results.

### Lab 11.2: Deadlock

- **Goal:** Cause and prevent a deadlock.
- **Setup:** Starter [`lab/deadlock.py`](lab/deadlock.py).
- **Steps:**
  1. Run it. The two threads deadlock, and the script reports `DEADLOCK` after a 5-second watchdog timeout (in real services, nothing reports it: requests just hang). Identify which of the four conditions are present.
  2. Ask the model to fix it **without** telling it the cause. Did it find lock ordering, or did it propose something else (like a global lock, or removing locks altogether)? Is its fix correct?
  3. Implement lock ordering by account ID and run it 20 times.
- **Deliverable:** Condition analysis, the model's proposal with your critique, and the final fix.

### Lab 11.3: The double-booking hunt (preparation for P2)

- **Goal:** Find a cross-request race in an AI-generated web endpoint and fix it at the database level.
- **Setup:** Largest model with Aider (a command-line AI coding assistant); Python with `fastapi` (a web framework), `uvicorn` (a server that runs it), and `httpx` (an HTTP client library); SQLite (a small file-based database) or Postgres (a larger database server) in Docker (a tool for running programs in containers; Module 10) if you've set it up.
- **Steps:**
  1. In a new repo, prompt: `"Create a FastAPI app with SQLite storing seats (id, status). Add POST /seats/{id}/book which books the seat if available and returns 200, or 409 if already booked. Seed 10 available seats."`
  2. Review the handler. Mark the check and the act.
  3. Write a script that fires 50 concurrent `POST /seats/1/book` requests with `httpx.AsyncClient` and counts the 200s. Run the server with multiple workers (`uvicorn app:app --workers 4` starts four separate processes, each able to handle requests). Run the script several times. If you never see more than one success, add `time.sleep(0.01)` between the check and the act in the handler and try again. Then remove it after the fix.
  4. Fix it with a single conditional `UPDATE ... WHERE status = 'available'` and check the row count. Re-run the stress test (with the artificial sleep re-added to prove it's fixed).
  5. Explain why a `threading.Lock` in the handler would *not* fix the bug with `--workers 4`.
- **What to look for:** ORM (object-relational mapper, a library that lets you treat database rows as Python objects) code that loads the object, checks a field, and saves it; SQLite "database is locked" errors under concurrency (a separate issue: note it and how you handled it).
- **Deliverable:** Original handler, stress-test results before and after, the fix, and the explanation from step 5.

## Review checklist

- [ ] What state is shared, and between what: threads, tasks, processes, machines?
- [ ] For every read-then-write of shared state, what happens if another execution runs in between?
- [ ] Are check and act in the same critical section, or one atomic database statement?
- [ ] Is every access (including reads) to lock-protected state done under the lock?
- [ ] If multiple locks are held: is there a global acquisition order? Timeouts?
- [ ] No slow I/O while holding a lock?
- [ ] For multi-process services: is correctness enforced by the database (conditional update, unique constraint, transaction), not in-memory locks?
- [ ] Async code: no blocking calls inside `async def`; no check-then-act across `await`?
- [ ] Queues and pools bounded?
- [ ] Is there a concurrent stress test asserting invariants?

## Exercises

1. Two threads each run `x = x + 1` 1,000 times on shared `x = 0`. What are the minimum and maximum possible final values? (★ for the minimum.)
2. Show an interleaving of two calls to the unlocked `book_seat` (section 3) that results in a double booking.
3. **Find the bug:**
   ```python
   lock = threading.Lock()
   def withdraw(acct, amt):
       with lock:
           ok = acct.balance >= amt
       if ok:
           with lock:
               acct.balance -= amt
       return ok
   ```
4. Which Coffman condition does each technique break: (a) acquire locks in ID order; (b) `acquire(timeout=1)` with release-and-retry; (c) acquire all needed locks at once, atomically?
5. You need to download 2,000 web pages and then compute an expensive pure-Python checksum of each. Which concurrency tools would you use for each phase, and why?
6. **Find the bug:**
   ```python
   async def handler(request):
       data = requests.get("https://api.example.com/data").json()
       return data
   ```
   What happens to the server under load? Fix it.
7. A race window is open 0.05% of the time per request. Your stress test sends 2,000 concurrent requests. What's the probability the test catches the race at least once? How many requests for 99%?
8. Rewrite this as a race-free SQL statement, and explain how the caller knows whether it succeeded:
   ```python
   row = db.query("SELECT stock FROM items WHERE id = ?", item_id)
   if row.stock > 0:
       db.execute("UPDATE items SET stock = ? WHERE id = ?", row.stock - 1, item_id)
   ```
9. ★ A signup endpoint checks whether a username exists, then inserts it. Two users submit the same username at once. Propose a fix that works across many servers, and say what HTTP response the loser should get.
10. ★ Design a stress test for "transfer money between two accounts" that would detect lost updates and deadlocks. What invariants do you check? How do you detect a deadlock in a test?

## Key takeaways

- Concurrency bugs come from **interleavings**. At each step touching shared state, ask "what if another execution runs right here?"
- The big three: **read-modify-write**, **check-then-act**, and publication before initialization.
- Locks make sequences atomic only if *every* access uses the *same* lock and check + act are inside it.
- Prevent deadlock with **lock ordering** and timeouts.
- Prefer immutability, confinement, and **bounded queues** to shared mutable state.
- The GIL doesn't make Python code thread-safe. Don't block the event loop.
- In web services, races are **across processes**, so enforce atomicity in the **database**.
- Test races with **stress + invariants + widened windows**. Passing once proves nothing.

## Further reading

- Remzi & Andrea Arpaci-Dusseau, [*Operating Systems: Three Easy Pieces*](https://pages.cs.wisc.edu/~remzi/OSTEP/), "Concurrency" chapters (threads, locks, common concurrency problems).
- Allen Downey, [*The Little Book of Semaphores*](https://greenteapress.com/wp/semaphores/) (free): for intuition, not memorization.
- Python docs: [`threading`](https://docs.python.org/3/library/threading.html), [`queue`](https://docs.python.org/3/library/queue.html), [`asyncio` "Developing with asyncio"](https://docs.python.org/3/library/asyncio-dev.html).
- Martin Kleppmann, *Designing Data-Intensive Applications*, Chapter 7 (Transactions): races across processes and how databases prevent them.
- Brian Goetz et al., *Java Concurrency in Practice*, Chapters 2–3: language-independent ideas about thread safety.
