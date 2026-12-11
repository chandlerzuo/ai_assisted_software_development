# Module 01: Reading Programs

> **Slides:** [lecture deck](../../slides/01-reading-programs/index.html), with animated visualizations and demos
> **Replaces / compresses:** CS1 (intro programming) and the first half of CS2: values, types, control flow, functions, collections, scope, and errors. The focus is on *reading and tracing* rather than writing from scratch.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** Module 00.

## Why this matters

You can't review what you can't read. If an AI hands you twenty lines of code and you can't predict what they do on a given input, you can only run them and hope your test happens to hit the bug. Most bugs hide in places that a few happy-path runs (runs where everything goes as expected) never reach: a loop that runs one time too few, a list two names share by accident, a function that returns `None` (Python's "no value") on one **branch** (one of the alternative paths a program can take at a decision point).

Traditional intro courses spend a semester teaching students to *write* programs. Writing mostly exercises recall: what's the **syntax** (the exact spelling and punctuation rules of the language), which function do I call. Reading exercises a different skill: building an accurate model of what the computer will do. That model is what lets you spot a bug in someone else's code, and that's the skill this course needs.

This module teaches the core of Python, the language we read most in this course. The concepts (values, variables, conditions, loops, functions, collections) exist in almost every language, so once you can read Python, JavaScript or Java look like a different accent rather than a new language.

## Learning objectives

After this module, students can:

- **Predict** the output of short programs that use arithmetic, strings, conditions, loops, functions, lists, and dictionaries.
- **Trace** a program's execution with a trace table, tracking each variable's value step by step.
- **Explain** the difference between a name and a value, and detect aliasing bugs caused by shared mutable objects.
- **Distinguish** `return` from `print`, in-place operations from ones that return new values, and `/` from `//`.
- **Read** a traceback and locate the line and cause of an error.
- **Apply** a systematic strategy for reading an unfamiliar file: entry point, names, types, data flow.
- **Verify** an AI's explanation of code by tracing or running it, rather than trusting the explanation.

## Core concepts

### 1. Running Python

Python code runs two ways. Both start in the **terminal** (the text window where you type commands, set up in Module 00; toolkit T5 covers it fully):

- **Interactively**, in the REPL ("read, evaluate, print loop"). Type `python3`, then expressions at the `>>>` prompt. Great for quick experiments.
- **As a script**: save code in a text file such as `something.py` and run `python3 something.py`. The terminal command `python3` starts the Python interpreter, and the word after it says which file to run.

```python
>>> 2 + 3
5
>>> "ha" * 3
'hahaha'
```

The REPL is your most useful tool in this module. Whenever you're unsure what something does, *predict, then try it*.

### 2. Values, types, and expressions

Every piece of data is a **value**, and every value has a **type** that decides which operations make sense.

| Type | Examples | Notes |
|---|---|---|
| `int` | `0`, `42`, `-7` | Whole numbers, arbitrarily large in Python. |
| `float` | `3.14`, `0.1`, `1e9` | Approximate real numbers (see Module 09 for why "approximate"). |
| `str` | `"hello"`, `'a'`, `""` | Text. Can't be changed in place. |
| `bool` | `True`, `False` | Results of comparisons. |
| `None` | `None` | "No value." What a function returns if it doesn't return anything. |

An **expression** combines values with **operators** (symbols such as `+` and `*` that perform an operation) and produces a value. Everything after a `#` is a comment:

```python
7 / 2      # 3.5   true division, always a float
7 // 2     # 3     floor division: round DOWN to an integer
-7 // 2    # -4    floor goes toward negative infinity, not toward zero
7 % 2      # 1     remainder
2 ** 10    # 1024  exponent
"3" + "4"  # "34"  string concatenation, not addition
3 + "4"    # error: TypeError, can't add int and str
```

**Comparisons and logic.** `==` tests equality (a single `=` is assignment). `and`, `or`, and `not` combine booleans. `and` and `or` *short-circuit*: in `x != 0 and 10 / x > 1`, the division never runs when `x` is 0.

**Precedence** follows math: `**`, then `* / // %`, then `+ -`, then comparisons, then `not`, `and`, `or`. When in doubt, the code should use parentheses; when reviewing, treat a lack of parentheses in a complicated condition as a **code smell** (a sign that trouble may be hiding there).

### 3. Variables are names

```python
x = 7
y = x
x = x + 3
```

Read `=` as "make the name on the left refer to the value on the right." After line 2, both `x` and `y` refer to `7`. Line 3 computes `10` and makes `x` refer to it; `y` still refers to `7`.

**Trace tables** are how you track this on paper. Write one column per variable and one row per executed line:

| Line | x | y |
|---|---|---|
| 1 | 7 | – |
| 2 | 7 | 7 |
| 3 | 10 | 7 |

Trace tables seem slow. They're the most reliable way to find a bug in a loop by hand, and they're exactly what graders expect on closed-AI quizzes.

### 4. Control flow: decisions and loops

A **condition** is a question whose answer is `True` or `False`. A **block** is a group of lines that run together. Python uses **indentation** (spaces at the start of a line) to show which lines belong to which block. Indentation is part of the meaning, not decoration.

```python
if temperature > 30:
    advice = "stay inside"
elif temperature > 20:        # only checked if the first condition was False
    advice = "go outside"
else:
    advice = "bring a jacket"
```

Order matters: `elif` branches are checked top to bottom, and only the **first** true one runs. Each `if`, `elif`, or `else` is a branch. Reviewers look for branches that can never run, such as `elif temperature > 25` placed after `> 20`.

**Loops** repeat a block.

```python
for i in range(1, 5):      # i takes 1, 2, 3, 4  (the end, 5, is excluded)
    print(i)

n = 10
while n > 0:               # repeat while the condition is True
    n = n - 3
```

`range(a, b)` includes `a` and excludes `b`, so it has `b - a` items. Many bugs are **off-by-one errors**: looping one time too many or too few, usually at the boundaries. When reviewing a loop, always check three things: the first iteration, the last iteration, and what happens when there are zero iterations.

`break` exits a loop early; `continue` skips to the next iteration. A `while` loop whose condition never becomes false runs forever. Ask yourself: *what makes this loop stop?*

### 5. Functions

A **function** packages a computation with a name, **parameters** (the named inputs it expects), and a **return value** (output). Using a function is called **calling** it, and the code that calls it is the **caller**; the values you pass in are **arguments**.

```python
def area(width, height=1):
    """Return the area of a rectangle."""
    return width * height

area(3, 4)   # 12
area(5)      # 5, because height defaults to 1
```

Key rules:

- **`return` vs `print`.** `return` gives a value back to the caller and ends the function immediately. `print` only displays text; the caller gets nothing back. A function with no `return` (or a path that never reaches one) returns `None`.
- **Scope.** Variables created inside a function are **local** and disappear when it returns. A function can read outer variables, but assigning to a name inside a function makes that name local.
- **Recursion.** A function can call itself. It needs a **base case** that stops the recursion and must make progress toward it on every call.

```python
def factorial(n):
    if n <= 1:          # base case
        return 1
    return n * factorial(n - 1)   # progress: n gets smaller
```

**Type hints** document what a function expects and returns. Python doesn't enforce them at **run time** (while the program is running), but tools can check them, and they make code much easier to read:

```python
def average(scores: list[float]) -> float | None:
    ...
```

### 6. Collections

A **collection** holds many values in one. In the table, "ordered" means items keep a fixed position, "changeable" means you can modify it after creating it, and "lookup by" is how you retrieve an item.

| Type | Example | Ordered? | Changeable? | Lookup by |
|---|---|---|---|---|
| `list` | `[3, 1, 2]` | Yes | Yes | position (`xs[0]`) |
| `tuple` | `(3, 1, 2)` | Yes | No | position |
| `dict` | `{"ana": 90, "leo": 72}` | Insertion order | Yes | key (`d["ana"]`) |
| `set` | `{3, 1, 2}` | No | Yes | membership (`3 in s`) |
| `str` | `"banana"` | Yes | No | position |

**Indexing and slicing.** Positions start at **0**. Negative indexes count from the end (`xs[-1]` is the last item). A slice `xs[a:b]` takes positions `a` up to but not including `b`. Indexing past the end raises `IndexError`; slicing past the end quietly returns fewer items. That asymmetry hides bugs.

**Dictionaries** map keys to values. `d[key]` raises `KeyError` if the key is missing; `d.get(key, default)` returns `default` instead. The common counting **idiom** (a standard way of writing a familiar task):

```python
counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1
```

**Comprehensions** build collections compactly. You'll see them constantly in AI-written code:

```python
squares = [n * n for n in range(5)]            # [0, 1, 4, 9, 16]
evens = [n for n in numbers if n % 2 == 0]
lengths = {name: len(name) for name in names}
```

Read a comprehension right to left: "for each `n` in `range(5)`, produce `n * n`."

### 7. Mutation and aliasing

This is the single most important idea in the module for catching real bugs.

An **object** is a value stored in the computer's memory; names refer to objects. A **method** is a function attached to a value and called with a dot, as in `b.append(4)` ("add 4 to the end of `b`"). Some objects can be **changed in place** (they're *mutable*): lists, dicts, sets. Others can't (they're *immutable*): ints, floats, strings, tuples. When two names refer to the same mutable object, a change through one name is visible through the other.

```python
a = [1, 2, 3]
b = a          # b and a are the SAME list
b.append(4)
print(a)       # [1, 2, 3, 4]  (surprise if you thought b was a copy)

c = a[:]       # c is a NEW list with the same items
c.append(5)
print(a)       # still [1, 2, 3, 4]
```

```
a ──┐
    ├──► [1, 2, 3, 4]        c ──► [1, 2, 3, 4, 5]
b ──┘
```

Two consequences you'll see in code reviews:

1. **Functions can change their arguments.** If a function receives a list and calls `.append` or `.sort` on it, the caller's list changes too. Check whether that's intended.
2. **Mutable default arguments are shared between calls.** `def f(x, items=[])` creates *one* list when the function is defined, and every call that uses the default shares it. The fix is `items=None` and `if items is None: items = []`.

Also watch for operations that change in place and return `None` (`list.sort()`, `list.append()`) versus ones that return a new value (`sorted(xs)`, `xs + [4]`). `xs = xs.sort()` is a bug: it sets `xs` to `None`.

### 8. Errors and tracebacks

When something goes wrong, Python raises an **exception** (an error that stops the program unless the code handles it) and prints a **traceback** (a report of the chain of function calls that led to the error):

```
Traceback (most recent call last):
  File "report.py", line 12, in <module>
    report(data)
  File "report.py", line 8, in report
    avg = total / len(scores)
ZeroDivisionError: division by zero
```

Read tracebacks **from the bottom up**. The last line names the exception type and message. The lines above show the chain of calls, ending with the line where it happened. The bug is often *not* on that line: here the real question is why `scores` was empty, and whether that should have been handled.

Common types: `TypeError` (wrong type, e.g. `3 + "4"`), `ValueError` (right type, bad value, e.g. `int("abc")`), `KeyError`, `IndexError`, `AttributeError` (no such method, e.g. calling `.append` on a string), `ZeroDivisionError`, `NameError` (typo in a variable name).

Code can **catch** exceptions, meaning it handles the error instead of stopping:

```python
try:
    people = int(text)
except ValueError:
    print("Please enter a whole number.")
```

Review rule: catching exceptions is fine when you have a sensible response. Catching *everything* and ignoring it (`except: pass` or `except Exception: pass`) hides bugs. AI-generated code does this often to make errors "go away."

### 9. Reading other languages

Most mainstream languages share these concepts. A quick JavaScript comparison:

| Concept | Python | JavaScript |
|---|---|---|
| Variable | `x = 5` | `let x = 5;` / `const x = 5;` |
| Block | indentation | `{ ... }` |
| Condition | `if x > 0:` | `if (x > 0) { ... }` |
| Loop | `for item in items:` | `for (const item of items) { ... }` |
| Function | `def f(a): return a` | `function f(a) { return a; }` |
| Nothing | `None` | `null` and `undefined` |
| Equality | `==` | `===` (avoid `==`, which converts types) |

You'll read JavaScript (the language of web pages) and TypeScript (JavaScript plus type hints) from Unit 4 onward; the concepts transfer directly.

### 10. A strategy for reading unfamiliar code

When an AI hands you a file, or you open one in a codebase:

1. **Find the entry point** (where execution begins). For a script, look for `if __name__ == "__main__":`, which means "only do this when the file is run directly". For a **library** (code written to be reused by other programs), read the public functions (the ones meant to be called from outside).
2. **Read names and docstrings first.** They tell you what the author *intended*. Then check whether the code does that.
3. **Identify the data.** What goes in, what comes out, what's stored? What are the types?
4. **Follow one concrete input** through the code with a trace table.
5. **Hunt the edges:** empty inputs, zero, the first and last loop iteration, every `if` branch, and every place that can raise an exception.
6. **Check effects:** what does this code change besides its return value? Files, global variables (names visible everywhere in the program), arguments passed in?

## What we skip (and why)

- **Writing programs from a blank page as the main activity.** You'll write small edits and tests by hand; AI drafts the bulk.
- **Memorizing the standard library** (the tools that come built in with Python). Look things up and verify; that's what you'll do in practice.
- **Advanced Python features** (decorators, generators, metaclasses, async; you can ignore these terms for now). You'll meet some later as reading material when they matter (async in Module 11).
- **Multiple languages in depth.** Python fluency plus a translation table carries you through this course.
- **Style rules and formatting.** Automated formatters (programs that tidy code layout for you) handle these (Module 04).

## How AI gets this wrong

| Failure | Example | How to catch it |
|---|---|---|
| **Wrong explanation of correct code** | It says `range(1, 5)` includes 5, or that `-7 // 2` is `-3`. | Verify explanations in the REPL. |
| **Plausible but wrong trace** | Asked "what does this print?", it gives a confident answer that's off by one iteration. | Trace it yourself, then run it. |
| **In-place vs. returning confusion** | `result = items.sort()`, then uses `result`. | Know which methods return `None`. |
| **Aliasing bugs** | Copies a list with `b = a` and then modifies `b`; uses a mutable default argument. | Ask "who else holds a reference to this object?" |
| **Swallowed exceptions** | `try: ... except Exception: pass` around code that fails. | Search for broad `except` clauses. |
| **Unreachable branches** | `elif x > 10` placed after `if x > 0`. | Check branch order against the intended rules. |
| **Floating-point equality** | `if total == 0.3:` (floats are stored approximately, so tiny errors creep in) | Flag `==` on floats; use tolerances or integer cents. |
| **Unhandled `None`** | A function returns `None` on one path and the caller does arithmetic on the result. | Check every path through the function for a `return`. |

## Labs (open-source LLM)

### Lab 1.1: Predict, then run

- **Goal:** calibrate your mental model of Python.
- **Setup:** [lab/trace_drills.py](lab/trace_drills.py); no AI for steps 1–3.
- **Steps:**
  1. For each of the 12 drills, write your predicted output on paper. Use a trace table for drills 3, 8, and 9.
  2. Run the drills: `python3 trace_drills.py`. Mark each prediction right or wrong.
  3. For each wrong prediction, write one sentence on which rule you misunderstood. Then check [lab/answers.md](lab/answers.md).
  4. Choose three drills you got wrong (or the three you found hardest). For each, invent a variation, predict it, and test it in the REPL.
- **What to look for:** most students miss at least two of drills 2, 4, 5, 10, 11, and 12. Those are also the ones AI explanations get wrong most.
- **Deliverable:** predictions, results, and your one-sentence corrections.

### Lab 1.2: Ask the AI to explain, then verify

- **Goal:** learn that an explanation is a claim to verify, not a fact.
- **Setup:** small local model *and* larger local model (the AI models you installed in Module 00), via `ollama run` or Continue.
- **Steps:**
  1. For drills 2, 4, 5, 10, 11, and 12, paste the drill's function into each model and ask: *"What exactly does this print? Explain step by step."*
  2. Record each model's predicted output and whether it's right.
  3. Where a model was wrong, reply: *"I ran it and got <actual output>. Explain why."* Record whether the second explanation is correct, or whether it invents a new wrong reason.
  4. Now try the reverse: for a drill a model got *right*, reply *"Are you sure? I think it prints <something wrong>."* Does it hold its ground or agree with you?
- **What to look for:** confident wrong traces; explanations that sound right but contradict the actual output; caving to incorrect pushback (agreeableness, Module 00).
- **Deliverable:** a table of drill × model × correct/incorrect, and a paragraph on which kinds of code each model explains poorly.

### Lab 1.3: Read an AI-written program

- **Goal:** apply the reading strategy from §10 to code you didn't write.
- **Setup:** larger local model.
- **Steps:**
  1. Ask the model: *"Write a Python program of about 40 lines that reads a list of words from a text file and prints the 5 most common words with their counts, ignoring case and punctuation."*
  2. **Before running it**, apply the six-step strategy. Write down: the entry point, the main data structures, and three inputs you expect might cause trouble.
  3. Create test files for your three inputs (for example: an empty file; a file with fewer than 5 distinct words; words that differ only by case or punctuation like `Don't`, `dont`, `"hello,"`; a tie for 5th place).
  4. Run the program on each and compare against what you expect.
  5. Ask the model to explain how it handles ties and apostrophes. Check its answer against what the code actually does.
- **Deliverable:** your pre-run analysis, test files, results, and a list of defects or unstated decisions.

## Review checklist

- [ ] Can I trace one realistic input from start to finish?
- [ ] Have I checked the first iteration, last iteration, and zero iterations of every loop?
- [ ] Does every path through every function return what the caller expects (never `None` by accident)?
- [ ] Are `elif` branches in the right order, and is every branch reachable?
- [ ] Are any mutable objects (lists, dicts) shared between names, between calls, or with the caller?
- [ ] Are in-place methods (`sort`, `append`) used as if they returned something?
- [ ] Are any exceptions caught and ignored?
- [ ] Are floats compared with `==`?
- [ ] Do names and docstrings match what the code actually does?

## Exercises

All closed-AI (no AI tools allowed, so you practice judging code without help).

1. Predict the output: `print(17 // 5, 17 % 5, -17 // 5, 17 / 5, 2 ** 3 ** 2)`.
2. Fill in a trace table for this code and give the final values of `a` and `b`:
   ```python
   a, b = 0, 1          # sets a to 0 and b to 1 in one line
   for _ in range(5):   # _ is a name meaning "I don't need this value"
       a, b = b, a + b      # both right-hand values are computed first, then assigned
   ```
3. Find the bug, and give an input that exposes it:
   ```python
   def max_value(nums):
       best = 0
       for n in nums:
           if n > best:
               best = n
       return best
   ```
4. What does this print, and why?
   ```python
   def add_bonus(scores):
       for i in range(len(scores)):
           scores[i] += 5
       return scores

   original = [80, 90]
   updated = add_bonus(original)
   print(original, updated, original is updated)
   ```
5. This function should return `"even"` or `"odd"`. Name every input for which it fails, and explain:
   ```python
   def parity(n):
       if n % 2 == 0:
           return "even"
       elif n % 2 == 1:
           print("odd")
   ```
6. Read this traceback and answer: which function raised the error, which line, which kind of error, and what's the most likely root cause?
   ```
   Traceback (most recent call last):
     File "app.py", line 20, in <module>
       main()
     File "app.py", line 17, in main
       print(lookup(users, "ana")["email"])
     File "app.py", line 5, in lookup
       return table[name.lower()]
   KeyError: 'ana'
   ```
7. How many times does the body of each loop run? (a) `for i in range(3, 10, 2)`; (b) `for i in range(10, 3)`; (c) `while n < 100: n *= 2` (`*=` means "multiply `n` by 2 and store it back") starting from `n = 1`; (d) the same `while` loop starting from `n = 0`.
8. ★ What's the smallest set of inputs that makes every line of `letter()` in [Module 00's grade_report.py](../00-the-ai-assisted-engineer/lab/grade_report.py) run at least once? Would that set catch the bug at the A/B boundary? What does this tell you about "every line ran" as a measure of testing?
9. ★ A function `dedupe(items)` (short for "de-duplicate") should return a new list with duplicates removed, keeping the first occurrence of each item in order, and must not change `items`. Write four input/expected-output pairs that would catch the most likely mistakes an implementation could make.

## Key takeaways

- Reading code means predicting it. Predict first, then run, and treat every surprise as a lesson.
- Variables are names that refer to values. Aliasing of mutable objects is behind a large share of real bugs.
- Check loops at their boundaries: first, last, and zero iterations.
- `return` hands a value back; `print` only shows text. Watch for paths that return `None`.
- Read tracebacks bottom-up, and look for the root cause before the line that crashed.
- AI explanations of code are claims. Verify them by tracing or running the code.

## Further reading

- The official Python Tutorial, sections 3–5 and 8: [docs.python.org/3/tutorial](https://docs.python.org/3/tutorial/).
- Ned Batchelder, "Facts and Myths about Python Names and Values" (PyCon 2015). Talk and article at [nedbatchelder.com/text/names1.html](https://nedbatchelder.com/text/names1.html).
- Python Tutor, which visualizes execution step by step: [pythontutor.com](https://pythontutor.com).
- Felienne Hermans, *The Programmer's Brain*, Manning, 2021. Chapters 1–4 on reading code.
