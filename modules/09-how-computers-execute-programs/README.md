# Module 09: How Computers Execute Programs

> **Slides:** [lecture deck](../../slides/09-how-computers-execute-programs/index.html), with animated visualizations and demos
> **Replaces / compresses:** Computer Organization / Architecture and parts of Programming Languages. We keep data representation, the memory hierarchy, and the execution model (compiled vs. interpreted, stack vs. heap, garbage collection). We drop assembly programming and digital logic design.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 01 Reading programs, 06 Cost models & complexity

## Why this matters

In 1996, the Ariane 5 rocket self-destructed 37 seconds after launch because a 64-bit floating-point number (a way of storing numbers with a decimal point) was converted into a 16-bit integer (a whole number stored in 16 binary digits) that couldn't hold it. Closer to home: shopping carts that total $0.30000000000000004, user IDs that silently change when JavaScript (the language of web browsers) parses (reads and interprets) them, usernames that look identical but don't compare equal, and services that slow down 100× once their working data stops fitting in memory (RAM, the computer's fast short-term storage).

None of these bugs is visible in the source code. They live in the gap between what the code *says* ("add these prices") and what the machine *does* (binary floating-point arithmetic with 53 bits of precision). AI assistants write code at the "says" level. They usually don't flag representation issues unless you ask, and their tests usually use friendly values that never trigger them.

This module gives you a working model of the machine: how numbers and text are represented, how memory is organized and how fast each level is, and what actually happens when you run a program.

## Learning objectives

After this module, students can:

- **Convert** between binary, decimal, and hexadecimal, and explain bits, bytes, and fixed-width integers.
- **Predict** integer overflow behavior and explain why it differs across Python, JavaScript, Java/C, and databases.
- **Explain** IEEE 754 floating point well enough to predict rounding errors, and choose correct representations for money and identifiers.
- **Explain** Unicode, UTF-8, and normalization, and predict where text handling breaks.
- **Use** the latency hierarchy (cache, RAM, SSD, network) to estimate performance.
- **Describe** compilation, interpretation, bytecode, and JIT compilation, and the stack vs. heap.
- **Explain** garbage collection and reference counting, and diagnose memory leaks in garbage-collected languages.
- **Handle** time correctly: epoch timestamps, time zones, and wall-clock vs. monotonic clocks.

## Core concepts

### 1. Bits, bytes, and number bases

Everything in a computer is stored as **bits** (0 or 1, short for "binary digit"; think of a light switch that is off or on). Eight bits make a **byte**, which can hold 2⁸ = 256 distinct values.

- **Binary:** base 2. `1011₂` = 1·8 + 0·4 + 1·2 + 1·1 = 11.
- **Hexadecimal:** base 16, digits 0–9 and a–f. Each hex digit is exactly 4 bits, so a byte is two hex digits: `0xff` = 255. You'll see hex in memory addresses (the numbered location of a spot in memory), colors (`#ff8800`), hashes (fixed-size fingerprints of data), and UUIDs (long random-looking unique IDs).

With k bits you can represent 2ᵏ values. 32 bits ≈ 4.3 billion. 64 bits ≈ 1.8 × 10¹⁹. Use powers of two for estimation: 2¹⁰ ≈ 10³ (a "kilo"), 2²⁰ ≈ 10⁶, 2³⁰ ≈ 10⁹.

### 2. Integers and overflow

Most languages store integers in **fixed widths**: 8, 16, 32, or 64 bits. "Signed" integers can be negative and use **two's complement** (a scheme where the top bit marks negatives): a k-bit signed integer ranges from −2ᵏ⁻¹ to 2ᵏ⁻¹ − 1. For 32 bits that's −2,147,483,648 to 2,147,483,647.

When a result doesn't fit, it **overflows**. In C, Java, Go, and Rust (in release builds), the value typically **wraps around**: 2,147,483,647 + 1 becomes −2,147,483,648.

Language differences matter in multi-language systems:

| Language / system | Integer behavior |
|---|---|
| Python | Arbitrary precision. Never overflows, just gets slower. |
| JavaScript | Numbers are 64-bit floats. Integers are exact only up to 2⁵³ − 1 = 9,007,199,254,740,991 (`Number.MAX_SAFE_INTEGER`). Beyond that, precision is silently lost. `BigInt` exists but must be used explicitly. |
| Java, C#, Go | Fixed width (`int` = 32-bit, `long` = 64-bit). Wraps on overflow. |
| C/C++ | Signed overflow is *undefined behavior* (the language promises nothing about what happens): the compiler (the tool that translates source code into machine instructions; section 6) may assume it never happens. |
| SQL databases (SQL is the query language for databases; Module 15) | `INTEGER` is often 32-bit; inserting a too-large value errors or truncates, depending on the database and settings. |

Real-world consequences:

- **64-bit IDs in JSON** (a text format for sending structured data between programs). Twitter's tweet IDs exceeded 2⁵³, so JavaScript clients corrupted them. Twitter's API added an `id_str` field. **Send large IDs as strings.**
- **32-bit counters.** A view counter, auto-increment primary key (a database column that gives each row a unique, ever-increasing ID), or "milliseconds since start" stored in 32 bits will eventually overflow. 2³¹ milliseconds is about 24.9 days, which is the root of many "crashes after 3–4 weeks of uptime" bugs.
- **The Year 2038 problem.** Unix time (seconds since 1970, defined in section 9) stored as a signed 32-bit integer overflows on January 19, 2038.

### 3. Floating-point numbers

Real numbers are approximated with **IEEE 754** floating point: a sign, an exponent, and a fraction (mantissa), like scientific notation in base 2 (for example 1.5 × 10³, but with powers of two). A 64-bit `double` (Python `float`, JavaScript `number`) has 53 bits of precision, about 15–17 significant decimal digits.

**Many decimal fractions can't be represented exactly in binary.** Just as 1/3 = 0.333… repeats forever in decimal, 1/10 repeats forever in binary. So:

In the examples below, lines starting with `>>>` are what you type into Python's interactive prompt, and the line after is what it prints back.

```python
>>> 0.1 + 0.2
0.30000000000000004
>>> 0.1 + 0.2 == 0.3
False
>>> total = 0.0
>>> for _ in range(10): total += 0.1
>>> total
0.9999999999999999
```

Rules for practitioners:

1. **Never compare floats with `==`.** Use a tolerance ("close enough"): `math.isclose(a, b, rel_tol=1e-9)`.
2. **Never store money in floats.** Use integer minor units (cents) or a decimal type (`decimal.Decimal` in Python, `NUMERIC`/`DECIMAL` in SQL), which store base-10 digits exactly. Decide the rounding rule explicitly (for example, banker's rounding, which rounds exact halves to the nearest even digit, so 2.5 becomes 2).
3. **Beware large + small.** `1e16 + 1 == 1e16` is `True`. The 1 is below the precision limit. Summing many small values onto a large total loses accuracy. `math.fsum` (a function that sums more carefully) helps.
4. **Special values:** `inf`, `-inf` (infinity), and `NaN` ("not a number", e.g., `0 * inf`). `NaN != NaN` is `True`, which breaks sorting, deduplication (removing duplicates), and equality checks. JSON can't represent them at all.
5. **Floats are fine** for measurements, statistics, graphics, and ML, anywhere small relative error is acceptable.

### 4. Text: Unicode and UTF-8

Text is numbers too. A **character encoding** is a rule for turning text into numbers and bytes. **Unicode** assigns a number (a *code point*) to every character: `A` = U+0041, `é` = U+00E9, `😀` = U+1F600. **UTF-8** encodes code points as 1 to 4 bytes. ASCII (the original 128-character English-only code) characters take 1 byte, so plain English text is identical in ASCII and UTF-8.

Where text breaks:

| Problem | Example |
|---|---|
| Bytes vs. characters | `"é".encode("utf-8")` is 2 bytes. A database column of 10 *bytes* can't hold 10 accented characters. |
| What counts as a "character"? | `len("👍🏽") == 2` in Python (two code points: thumbs-up + skin tone). In JavaScript, `"😀".length === 2` (UTF-16 is another encoding; JavaScript counts its 16-bit "code units"). Users see one character. |
| Normalization | "é" can be one code point (U+00E9) or two ("e" + combining accent U+0301). They look identical but `==` is `False`. Use `unicodedata.normalize("NFC", s)` before comparing or storing identifiers. |
| Case | `"ß".upper() == "SS"`. The Turkish dotted/dotless "i" breaks naive case-insensitive comparisons. Use `str.casefold()` for case-insensitive matching. |
| Mojibake (garbled text) | UTF-8 bytes decoded as Latin-1 (an older single-byte encoding): "cafÃ©" instead of "café". Always specify `encoding="utf-8"` when opening files. |
| Lookalikes (homoglyphs) | Cyrillic "а" vs. Latin "a" in usernames or domains: a security issue (Module 18). |

Truncating a string by bytes can cut a multi-byte character in half and produce invalid UTF-8.

### 5. The memory hierarchy

The **CPU** (central processing unit, the chip that runs instructions) executes billions of simple instructions per second, but fetching data can be far slower than computing on it. Computers use a hierarchy of storage: small and fast near the CPU, large and slow farther away. A **register** is a tiny storage slot inside the CPU itself. A **cache** (L1, L2, L3) is a small, very fast memory on or near the CPU that keeps copies of recently used data. **RAM** (main memory) is the larger, slower working memory. An **SSD** (solid-state drive; NVMe is a fast type) stores files permanently, and a spinning disk does so with a moving read head. A nanosecond (ns) is a billionth of a second, a microsecond (µs) a millionth, a millisecond (ms) a thousandth.

Approximate latencies (orders of magnitude matter, exact numbers vary by hardware):

| Operation | Latency | If 1 ns were 1 second… |
|---|---|---|
| CPU register / L1 cache reference | ~1 ns | 1 second |
| L2 cache | ~4 ns | 4 seconds |
| L3 cache | ~10–40 ns | ~half a minute |
| Main memory (RAM) | ~100 ns | ~2 minutes |
| Read 1 MB sequentially from RAM | ~10–50 µs | ~a few hours |
| NVMe SSD random read | ~20–100 µs | ~1 day |
| Round trip in the same data center | ~0.5 ms | ~6 days |
| Read 1 MB sequentially from SSD | ~0.2–1 ms | ~a week |
| Spinning disk seek | ~5–10 ms | ~3 months |
| Round trip US East ↔ Europe | ~80 ms | ~2.5 years |

Consequences:

- **Locality matters.** Caches load memory in chunks (cache lines, usually 64 bytes). Scanning a contiguous array (items stored side by side) is fast because neighboring elements arrive together. Chasing pointers (references that say where something else lives in memory) across memory (linked lists, trees of small objects) causes cache misses. That's why arrays often beat "better" structures in practice (Module 07).
- **Fitting in memory is a cliff.** If your working set (the data the program is actively using) fits in RAM, things are fast. When it spills to disk (swapping; Module 10), throughput can collapse by 100× or more.
- **The network is the slowest common operation.** One cross-region call (a request sent to a data center on another continent) costs as much time as roughly a million RAM accesses. Batch network calls (combine many into one); don't make them in loops.

### 6. From source code to running program

The CPU only executes **machine code**: binary instructions specific to its architecture (the CPU's instruction set and design: x86-64 in most PCs and servers, ARM64 in recent Macs and phones). Getting from source to machine code:

**Source code** is the human-readable text you write. A **compiler** is a program that translates source code into another form; an **interpreter** is a program that reads and carries out source code directly.

- **Ahead-of-time compilation (C, C++, Rust, Go):** a compiler translates source into a native executable (a file of machine code you can run directly) before it runs. Fast at runtime, and errors such as type errors (using a value of the wrong kind, like adding a number to text) are caught at compile time (while translating, before the program ever runs). You must build separately for each platform (an ARM Mac binary won't run on an x86 Linux server without rebuilding).
- **Interpretation (CPython):** Python first compiles source to **bytecode** (`.pyc` files), then a **virtual machine** (a program that simulates a simple computer) executes the **bytecode** (compact, platform-independent instructions) one instruction at a time. Flexible and portable, but often 10–100× slower than native code for tight loops. That's why heavy numeric work in Python goes through libraries (reusable code written by others) like NumPy, which are written in C.
- **JIT compilation (Java's JVM, JavaScript's V8, PyPy):** start by interpreting, profile (measure) which code is "hot" (runs very often), then compile it to optimized machine code at runtime. Fast after warm-up (the initial period spent interpreting and compiling). This is why benchmarks (timing tests) must include warm-up runs (Module 06).

You can peek at Python bytecode with `import dis; dis.dis(func)` (`dis` is Python's disassembler, which prints a function's bytecode). That's not something you'll do often, but it makes "the interpreter" concrete.

**Static vs. dynamic typing:** a **type** is the kind of value (number, text, list). Statically typed languages (Java, Go, Rust, TypeScript) check types before running. Dynamically typed languages (Python, JavaScript) check at runtime. Python **type hints** (optional annotations such as `x: int`) plus a type checker (a tool that reads your code without running it and reports mismatches) like `mypy` or `pyright` give you some static checking. For AI-generated code, type checkers are cheap, automatic reviewers, and you should turn them on.

### 7. Stack and heap

A running program's memory is divided into regions. The two you care about (a **pointer** or **reference** is a value that says where another piece of data lives in memory):

- **The call stack:** each function call pushes a **frame** holding its local variables and return address, and returning pops it. It's fast and automatically managed, but limited in size (typically 1–8 MB per **thread**, an independent line of execution inside a program; Module 11). Infinite or very deep recursion causes a **stack overflow** (running out of stack space; Python raises `RecursionError` before that happens). "Recursion" means a function calling itself.
- **The heap:** memory for objects whose lifetime isn't tied to a single call: lists, dicts, objects. It's larger and managed by the language **runtime** (the support code that runs alongside your program, such as Python's interpreter), or manually, in C.

In Python, variables are **names bound to references to heap objects**. That's why aliasing (two names pointing at the same object) works the way it does (Module 07).

### 8. Memory management and garbage collection

Someone has to free (give back for reuse) heap memory that's no longer used.

- **Manual (C):** `malloc` (ask for memory) and `free` (give it back). Forgetting to free causes leaks (memory that is never returned, so usage only grows). Freeing too early causes *use-after-free* bugs (touching memory after it was given back), a major source of security vulnerabilities. That's why memory-safe languages (Rust, Go, Java, Python) are increasingly mandated for new code.
- **Reference counting (CPython, Swift):** each object counts its references and is freed when the count hits zero. Reference cycles (A points to B and B points to A, so neither count reaches zero) need a separate cycle collector.
- **Tracing garbage collection (GC; Java, Go, JavaScript, C#):** periodically find everything reachable from roots (global variables and the stack) and free the rest. The cost is GC pauses (the program briefly stops), which show up as latency (delay) spikes (Module 19).
- **Ownership (Rust):** a set of rules where each value has exactly one owner; the compiler proves at compile time when memory can be freed. No GC, no manual frees.

**Garbage collection doesn't prevent leaks.** If your program keeps a reference, the object stays alive. Common leaks in GC languages:

- Caches without size limits or expiry (Module 07)
- Lists of event listeners or callbacks (functions registered to be called later when something happens) that are never removed
- Global registries keyed by request or user
- Holding large objects in closures (functions that remember the variables around them) or long-lived variables

Symptom: memory grows steadily under load until the process (a running program; Module 10) is killed by the OS (OOM, out-of-memory, Module 10).

### 9. Time is data, too

Time-handling bugs are a classic source of production incidents.

- **Unix time:** seconds (or milliseconds) since 1970-01-01 00:00:00 UTC (Coordinated Universal Time, the zero-offset world reference clock). A single number, timezone-free, and the right way to store an instant.
- **Store in UTC, display in local time.** Convert at the edges. Naive datetimes (no time zone) are ambiguous. In Python, use aware datetimes: `datetime.now(timezone.utc)`.
- **Time zones are political.** Offsets and daylight-saving rules change. Use the IANA tz database (the shared public list of every zone's rules; `zoneinfo` in Python), never hard-coded offsets. Some local times happen twice (DST, daylight saving time, fall-back) or never (spring-forward).
- **Wall clock vs. monotonic clock.** The wall clock (`time.time()`) can jump backwards or forwards when NTP (network time protocol, which syncs a computer's clock over the network) corrects it or an admin changes it. To measure durations and timeouts, use a **monotonic** clock (`time.monotonic()`), which only goes forward.
- **Clocks on different machines disagree** (often by milliseconds, sometimes by much more). Don't order events across machines by timestamp alone (Module 24).

## What we skip (and why)

- **Assembly language programming** (human-readable text for machine instructions). You can recognize that it exists and what a compiler produces. Writing it isn't an entry-level practical skill.
- **Digital logic, gates, and CPU design (pipelines, branch prediction details).** Interesting but rarely actionable outside performance engineering. We keep the latency hierarchy, which *is* actionable.
- **Floating-point bit-level formats in detail.** Knowing that there are 53 bits of precision, and the consequences, is enough.
- **Writing a compiler or interpreter.** A fine elective. Here we only need the execution model.
- **Manual memory management in C.** We explain why it's hazardous; we don't practice it.

## How AI gets this wrong

| Failure | Example | Detect / prevent |
|---|---|---|
| **Floats for money** | `price: float`, `total = sum(prices)` | Grep for `float` near money; require `Decimal` or integer cents in the spec |
| **Float equality** | `if balance == 0.0` | Look for `==` on computed floats |
| **Large IDs through JavaScript** | `JSON.parse` of 64-bit IDs; `Number(id)` | Spec: IDs are strings in JSON; test with IDs > 2⁵³ |
| **32-bit columns or counters** | `INT` primary keys, 32-bit millisecond timers | Ask "what's the max value in 5 years?" |
| **Ignoring encodings** | `open(path)` without `encoding=`, byte-length truncation | Test with non-ASCII input, emoji, combining characters |
| **Naive datetimes** | `datetime.now()` stored to DB; hard-coded `-5` hour offsets | Require UTC, aware datetimes, and `zoneinfo` |
| **Wall clock for durations** | `start = time.time()` for timeouts | Require `time.monotonic()` |
| **Unbounded memory** | Caches and listener lists that only grow | Ask "what evicts this?"; run a soak test and watch memory |
| **Assuming Python speed = C speed** | Pure-Python loops over 10⁸ elements | Vectorize (NumPy) or move work to the database |
| **Friendly test values only** | Tests with 1.0, 2.0, "hello" | Demand adversarial values in test specs |

## Labs (open-source LLM)

The starter script [`lab/experiments.py`](lab/experiments.py) contains runnable experiments for each lab. Run it with `python lab/experiments.py`, and read the code before running it.

### Lab 9.1: Floating point and money

- **Goal:** See floating-point error, then see whether the AI avoids it.
- **Setup:** Any model via chat; Python.
- **Steps:**
  1. Run the float section of `experiments.py` (from a terminal, Module 04). Before each line runs, predict its output on paper.
  2. Prompt the model: `"Write a Python function that computes a shopping cart total from a list of item prices and quantities, applies a 7.25% sales tax, and returns the total."` Don't mention money handling.
  3. Test it with 3 items at $0.10 each, and with 1,000,000 items at $19.99. Compare to the exact answer (compute it with `Decimal`).
  4. Re-prompt with a precise spec: amounts in integer cents, tax rounded half-up to the nearest cent per order, and return integer cents. Test again.
- **What to look for:** Float-based totals, rounding applied at the wrong step, and `round()` using banker's rounding unexpectedly (`round(2.675, 2) == 2.67`).
- **Deliverable:** Predictions vs. actual outputs, both implementations, and a one-paragraph spec you'd reuse for any money-handling code.

### Lab 9.2: Integers across language boundaries

- **Goal:** Observe overflow and precision loss when data crosses systems.
- **Setup:** Python, Node.js (a program that runs JavaScript outside a browser).
- **Steps:**
  1. Run the integer section of `experiments.py`, which simulates 32-bit wraparound with `ctypes` (a Python module for using C-style fixed-size numbers).
  2. In Node (`node -e '...'` runs the quoted JavaScript snippet; `JSON.parse` turns JSON text into values): `node -e 'console.log(JSON.parse("{\"id\": 9007199254740993}").id)'`. What prints? Why?
  3. Ask the model to write a small Python service response (what a server sends back; Module 12) and a JavaScript client (the program that calls it) that reads user IDs. Check whether it handles IDs above 2⁵³. Then ask it, "What happens if user IDs exceed 2^53?" Does its fix actually work? Test it.
- **Deliverable:** Outputs, explanation, and a corrected interface spec.

### Lab 9.3: Text and time traps

- **Goal:** Break naive string and time handling.
- **Steps:**
  1. Run the text and time sections of `experiments.py`.
  2. Ask the model: `"Write a function that checks whether a username is already taken, case-insensitively."` Test it with `"José"` written two ways (precomposed, one character, vs. combining accent, base letter plus separate accent), with `"STRASSE"` vs. `"straße"`, and with leading/trailing spaces.
  3. Ask the model: `"Write a function that returns how many hours are between two local times in New York."` Test it across a DST transition (e.g., 2025-03-09 01:00 to 03:00 America/New_York, which is 1 hour, not 2).
  4. Write the spec (normalization, case folding, time zone handling) that would have prevented each failure.
- **Deliverable:** Failing cases found, and your corrected specs.

### Lab 9.4 (optional): Feel the memory hierarchy

- **Goal:** Measure the effect of locality.
- **Steps:** Run the memory section of `experiments.py`, which sums the same numbers in sequential and in shuffled order. Explain the timing difference. (In Python, the interpreter's overhead hides much of the effect. Try the NumPy variant if you have NumPy installed.)

## Review checklist

- [ ] Money: integer minor units or a decimal type, with an explicit rounding rule?
- [ ] Floats: no `==` on computed values; NaN/inf handled or rejected?
- [ ] Integers: maximum values considered for every counter, ID, and column? Large IDs serialized as strings for JavaScript clients?
- [ ] Text: encoding specified on all I/O; Unicode normalization for identifiers; `casefold()` for case-insensitive matching; byte vs. character limits?
- [ ] Time: stored in UTC with aware datetimes; IANA zones; monotonic clock for durations and timeouts?
- [ ] Memory: are long-lived collections bounded? Any listeners or caches that never release?
- [ ] Performance: tight pure-Python loops over large data? Network calls inside loops?
- [ ] Do the tests include adversarial values (big numbers, non-ASCII, DST boundaries)?

## Exercises

1. Convert 45 to binary and to hex. Convert `0x2F` to decimal. How many distinct values can 12 bits represent?
2. A 32-bit signed counter increments 1,000 times per second. How long until it overflows? What about an unsigned 64-bit counter?
3. **Predict the output** (Python):
   ```python
   print(0.1 * 3 == 0.3)
   print(int(0.1 * 3 * 10))
   print(1e16 + 1 - 1e16)
   print(float("nan") == float("nan"))
   print(round(0.5), round(1.5), round(2.5))
   ```
4. Why does `JSON.parse('{"id": 12345678901234567890}')` in JavaScript give the wrong `id`? Propose two fixes.
5. Explain why `len("👩‍👩‍👧")` is not 1 in Python. What would you use to count user-perceived characters?
6. Using the latency table, estimate how long it takes to process a request that makes 20 sequential same-datacenter database calls (0.5 ms each) plus 1 ms of CPU work. How could you make it faster?
7. A Python service's memory grows by 50 MB per hour and it's restarted by the OS every 2 days. List three likely causes and how you'd investigate.
8. ★ An event is scheduled "every day at 2:30 AM America/New_York". What happens on the spring-forward and fall-back days? Propose a specified behavior.
9. ★ Explain why a JIT-compiled language's benchmark results can mislead you if you don't warm up, and how you'd design the benchmark.
10. ★ Your database has an `INT` (32-bit) auto-increment primary key, and the table gets 3 million inserts per day. How many days until it overflows? What's the migration plan?

## Key takeaways

- Numbers in computers have **limits**: fixed-width integers overflow, floats round, and JavaScript loses integer precision above 2⁵³.
- **Never use floats for money**, and never compare computed floats with `==`.
- Text is Unicode. Specify encodings, normalize identifiers, and don't confuse bytes with characters.
- The memory hierarchy spans about eight orders of magnitude. Locality matters, and network calls dominate.
- Python is compiled to bytecode and interpreted. Use libraries or databases for heavy lifting.
- Garbage collection doesn't prevent leaks. Unbounded references do leak.
- Store time in UTC, use real time zones, and measure durations with monotonic clocks.

## Further reading

- David Goldberg, ["What Every Computer Scientist Should Know About Floating-Point Arithmetic"](https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html) (skim sections 1–2).
- Python docs: [Floating Point Arithmetic: Issues and Limitations](https://docs.python.org/3/tutorial/floatingpoint.html) and [Unicode HOWTO](https://docs.python.org/3/howto/unicode.html).
- Joel Spolsky, ["The Absolute Minimum Every Software Developer Absolutely, Positively Must Know About Unicode and Character Sets"](https://www.joelonsoftware.com/2003/10/08/the-absolute-minimum-every-software-developer-absolutely-positively-must-know-about-unicode-and-character-sets-no-excuses/).
- Randal Bryant & David O'Hallaron, *Computer Systems: A Programmer's Perspective* (3rd ed.), Chapters 2 and 6.
- Noah Sussman, ["Falsehoods programmers believe about time"](https://infiniteundo.com/post/25326999628/falsehoods-programmers-believe-about-time).
- Colin Scott, ["Latency Numbers Every Programmer Should Know" (interactive)](https://colin-scott.github.io/personal_website/research/interactive_latency.html).
