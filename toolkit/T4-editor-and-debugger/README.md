# Toolkit T4: Editor, Language Server & Debugger

> **Slides:** [lecture deck](../../slides/T4-editor-and-debugger/index.html), with animated visualizations and real debugger sessions
> **Replaces / compresses:** the IDE tutorial most courses skip, and the "add print statements until it works" habit.
> **Time:** Semester 1, week 2. A 90-minute workshop plus 2–3 hours of practice.
> **Prerequisites:** [Module 00](../../modules/00-the-ai-assisted-engineer/) setup. Taught alongside [Module 01: Reading programs](../../modules/01-reading-programs/).

## Key terms (plain language)

- **Source code:** the text files a programmer writes. **Program:** a set of instructions the computer follows. **Run** a program: tell the computer to carry out those instructions. A **variable** is a named box holding a value; a **function** is a named, reusable group of instructions. **State** means the current values of all variables at one moment.
- **Editor / IDE:** an editor is a program for writing code; an IDE (integrated development environment) adds tools such as a debugger and a terminal. **VS Code** is one popular, free editor. An **extension** is an add-on that gives it new abilities.
- **Terminal:** a text window where you type commands instead of clicking (taught fully in [T5](../T5-command-line-power-tools/)). **Debugger:** a tool that runs your program in slow motion under your control. **Bug:** a mistake that makes a program do the wrong thing.
- **Python:** the programming language used in the labs. A `.py` file is Python source code.
- **Git / diff:** git is a tool that records every version of your files (taught in [T1](../T1-git-foundations/)). A **diff** is a side-by-side list of exactly which lines changed between two versions.

## Why this matters

In this course you'll read far more code than you write, and most of it will be written by an AI. Reading well is a tool skill. A good editor answers "where is this defined?", "who calls this?", and "what type is this?" in one keystroke, instead of you scrolling and guessing. A debugger turns Module 01's hand-drawn trace tables into a live view: pause the program at any line and look at every variable.

Some bugs are invisible in the source code and obvious in the program's state. The lab's `invoice.py` looks correct line by line, yet produces wrong totals. One look at a variable in the debugger shows why. AI assistants often can't find bugs like this either, because they read the code as you would. You can run it.

The editor is also where AI help shows up: inline completions, chat, and agent mode. Knowing exactly what the AI changed, through the editor's diff view, is the same review discipline you'll use everywhere else in the course.

## Learning objectives

After this module, students can:

- **Navigate** an unfamiliar codebase with go to definition, find references, symbol search, and project-wide search.
- **Explain** what a language server does, and use its diagnostics, hover types, and rename-symbol refactoring.
- **Choose** between rename-symbol and textual find/replace, and **predict** what find/replace will break.
- **Debug** a program with breakpoints, conditional breakpoints, step over/into/out, watch expressions, the call stack, and the debug console.
- **Use** `pdb` and `breakpoint()` in the terminal, including post-mortem debugging after a crash.
- **Review** AI suggestions in the editor (inline, chat, and agent mode) by reading the source-control diff before accepting.
- **Configure** format-on-save and lint diagnostics.

## Core concepts

We use **VS Code** as the example because it's free, popular, and runs everywhere. Every concept here exists in JetBrains IDEs, Neovim, Zed, and others; only the shortcuts differ.

### 1. The editor's job: making code navigable

| Need | VS Code action | Shortcut (macOS / Windows & Linux) |
|---|---|---|
| Open any file by name | Quick Open | `Cmd+P` / `Ctrl+P` |
| Run any command | Command Palette | `Cmd+Shift+P` / `Ctrl+Shift+P` |
| Jump to a function or class in this file | Go to Symbol | `Cmd+Shift+O` / `Ctrl+Shift+O` |
| Jump to where something is defined | Go to Definition | `F12`, or `Cmd`/`Ctrl`+click |
| See every place it's used | Find All References | `Shift+F12` |
| Go back after jumping | Navigate Back | `Ctrl+-` / `Alt+←` |
| Search the whole project | Search | `Cmd+Shift+F` / `Ctrl+Shift+F` |
| Rename everywhere, correctly | Rename Symbol | `F2` |
| See errors and warnings | Problems panel | `Cmd+Shift+M` / `Ctrl+Shift+M` |
| Open the terminal | Toggle Terminal | `` Ctrl+` `` |

Learn the first six this week. They change how fast you can read code more than anything else in this module.

### 2. The language server

Editors don't understand Python, TypeScript, or Go by themselves. A separate program, the **language server**, **parses** your code (reads it and works out its structure, the way you diagram a sentence) and answers questions about it over the **Language Server Protocol (LSP)**. A **protocol** is an agreed format for messages between two programs, so any editor can talk to any language server. Pylance or Pyright serve Python, `tsserver` serves TypeScript, and `gopls` serves Go. (TypeScript and Go are other programming languages; the names don't matter yet.)

```
Editor                                   Language server
  │── textDocument/definition (file, line, col) ──►│  parses, resolves the name
  │◄────────────── location: cart.py:1 ────────────│
  │── textDocument/references ────────────────────►│
  │◄────────────── [cart.py:1, cart.py:6] ─────────│
  │── textDocument/rename (newName) ──────────────►│
  │◄────────────── WorkspaceEdit (exact edits) ────│
  │◄──── textDocument/publishDiagnostics ──────────│  (pushed as you type)
```

The language server works from the code's **structure**: names, **scopes** (the parts of a program where a name is visible), **imports** (lines that pull in code from another file), and **types** (the kind of value, such as a number or text). It knows that `total` the function and `subtotal` the variable are different things, even though one name contains the other. It also powers **hover** (type and docs), **autocomplete**, and **diagnostics** (red squiggles for undefined names, wrong **argument** counts (an argument is a value you hand to a function), and type errors). For Python, turn on type checking in basic or standard mode. It catches many AI hallucinations, such as calls to functions or methods that don't exist, before you run anything.

### 3. Rename symbol vs. find/replace

Text search knows nothing about code structure. `grep` is a terminal command that prints every line of a file containing some text, and `-n` adds line numbers. Real output from `grep -n "total" cart.py`:

```
1:def total(items):
2:    subtotal = sum(i["price_cents"] for i in items)
3:    return subtotal
6:    t = total(items)
7:    return {"total_cents": t, "label": f"total: {t}"}
```

Only lines 1 and 6 refer to the function. A find/replace of `total` → `order_total` also renamed the local variable to `suborder_total`, changed the **API field** (API means the agreed names and formats that other programs use to talk to this one) `total_cents` to `order_total_cents`, and changed the user-visible label. The program still runs, so no test that only checks "doesn't crash" catches it, but every client reading `total_cents` breaks:

```
before: {'total_cents': 350, 'label': 'total: 350'}
after:  {'order_total_cents': 350, 'label': 'order_total: 350'}
```

**Rename Symbol (`F2`) changes only the two real references.** Use project-wide search to *find* things; use the language server to *change* them. When an AI agent does a rename, check the diff for string literals, dictionary keys, comments, and other files' imports.

### 4. The debugger

A debugger runs your program under control so you can pause it and inspect everything. In the table, a **line** is one row of source code, an **iteration** is one pass of a loop (code repeated many times), and an **expression** is anything that produces a value, like `len(items) + 1`. A **function call** is running a function; a **frame** is one call's own set of variables.

| Concept | What it does | When to use it |
|---|---|---|
| **Breakpoint** | Pause before this line runs | "What are the values here?" |
| **Conditional breakpoint** | Pause only when an expression is true, e.g. `rec["price_cents"] < 0` | Bugs that happen in one iteration out of thousands |
| **Logpoint** | Print a message without pausing or editing code | Tracing without adding `print` calls you'll forget to remove |
| **Step over** (`F10`) | Run this line, including any calls, then pause on the next line | The called function is trusted |
| **Step into** (`F11`) | Enter the function called on this line | The bug may be inside the call |
| **Step out** (`Shift+F11`) | Finish the current function and pause in its caller | You've seen enough of this function |
| **Continue** (`F5`) | Run until the next breakpoint | |
| **Variables / Watch** | Show locals, globals, and expressions you choose | Watch `len(items)` or `total` change |
| **Call stack** | The chain of calls that led here (a stack is a pile where the newest item sits on top: each call stacks a new frame on the caller's); click a frame to inspect its variables | "Who called this with that value?" |
| **Debug console** | Evaluate any expression in the paused frame | Test a hypothesis: `items is build_invoice.__defaults__[0]` |
| **Break on exceptions** | Pause where an exception (the error a program raises when it crashes) is raised, with state intact | Crashes |

In VS Code, a **launch configuration** (`.vscode/launch.json`) saves how to start a program under the debugger: the script, its arguments, **environment variables** (named settings the operating system hands to a program), and the **working directory** (the folder the program treats as "here"). `.json` files like this one use **JSON**, a plain-text format of `{"name": value}` pairs. For simple scripts, "Python Debugger: Debug Python File" is enough.

### 5. A bug you can only see in the state

From the lab's `invoice.py`:

```python
def build_invoice(customer, lines, items=[]):
    for line in lines:
        items.append(parse_line(line))
    subtotal = sum(item["qty"] * item["price_cents"] for item in items)
    ...
```

It prints `Ana: total $13.61` (correct), then wrong totals for Bo and Cy. Paused on the `tax = ...` line during Bo's call (real `pdb` output):

```
(Pdb) p customer
'Bo'
(Pdb) p lines
['stapler, 1, 1599']
(Pdb) p len(items)
3
(Pdb) p items is build_invoice.__defaults__[0]
True
```

Bo ordered one item, but `items` holds three, including Ana's. The default list `[]` is created **once**, when the function is defined, and shared by every call that doesn't pass `items`. The fix is `items=None` plus `if items is None: items = []`. Linters flag this pattern (ruff rule B006), which is one more reason to keep diagnostics visible.

### 6. pdb and `breakpoint()` in the terminal

You won't always have a GUI: a remote server, a container, or a CI job. Python's built-in debugger, `pdb`, works everywhere. (A **remote server** is another computer you control over the network; a **container** is a sealed, reproducible mini-environment, see [T6](../T6-containers-and-dev-environments/); **CI** is an automatic job that tests your code on a machine, see [T2](../T2-git-collaboration/).)

- Add `breakpoint()` on a line, or run `python3 -m pdb script.py` (`python3` starts the Python **interpreter**, the program that reads and executes Python code line by line; `-m pdb` tells it to run the `pdb` module, and `script.py` is your file). The `(Pdb)` prompt means it is waiting for a command.
- Commands: `n` (next / step over), `s` (step into), `r` (return / step out), `c` (continue), `b 20` or `b file.py:20, condition` (breakpoint), `p expr` / `pp expr` (print / pretty-print), `l` (list source), `w` (where: the call stack), `u` / `d` (move up and down the stack), `q` (quit). A **traceback** is the list of calls Python prints when a crash happens.
- **Post-mortem:** `python3 -m pdb -c continue script.py` (`-c continue` is a flag, an option that changes a command's behavior, here auto-typing `continue` at the start) runs the script and drops you into the debugger **at the line that crashed**, with every variable intact:

```
ZeroDivisionError: division by zero
Uncaught exception. Entering post mortem debugging
> /home/student/lab/crash.py(2)average()
-> return sum(xs) / len(xs)
(Pdb) p xs
[]
(Pdb) up
> /home/student/lab/crash.py(6)report()
(Pdb) p name
'batch'
```

The traceback tells you *where*. Post-mortem shows you *why*: the `batch` group was empty.

### 7. Formatters and linters on save

Configure the editor to **format on save** (ruff format or black for Python, Prettier for JS/TS; a **formatter** rewrites code to a consistent layout, a **linter** warns about likely mistakes without running the code) and to show **lint diagnostics** (ruff) as you type. Then style never comes up in review, and diagnostics catch unused imports, undefined names, mutable defaults, and shadowed variables in AI output the moment it lands. **Commit** (save a permanent, shared snapshot in git; see [T1](../T1-git-foundations/)) the team's settings (`pyproject.toml`, `.editorconfig`, `.vscode/settings.json`) so everyone, and every agent, follows the same rules.

### 8. AI assistants in the editor

| Mode | What it does | How to review it |
|---|---|---|
| **Inline completion** (ghost text: faded suggested code) | Suggests the next line or block as you type; `Tab` accepts | Read the whole suggestion before `Tab`. Accept word by word (`Cmd+→` / `Ctrl+→`) when only part is right. Watch for invented names, off-by-one ranges, and plausible but wrong constants. |
| **Chat** | Answers questions and proposes code in a side panel | Treat it as a draft. Apply it yourself, then let the language server and tests check it. |
| **Agent mode** | Edits multiple files and runs commands | Before accepting, open the **Source Control** view (VS Code's panel listing changed files) and read every file's diff, exactly as with Aider (a terminal AI coding assistant) and `git diff` (the git command that prints changes; Module 04). Check for files you didn't expect to change. |

Continue (an open-source editor extension) works with **local** models (AI models running on your own computer) served by Ollama, as set up in [setup/](../../setup/). Whatever the tool, the rule is the same: **the diff is the truth**, not the assistant's summary of what it did.

### 9. Remote and container editing (preview)

VS Code can edit files on another machine over **SSH** (a secure way to log in to another computer over the network), or inside a container ("Dev Containers"), with the language server and debugger running there. That's how you'll work on P2 and P3 in a reproducible environment. Details are in [T6](../T6-containers-and-dev-environments/).

## What we skip (and why)

- **Editor wars and deep customization** (Vim keybindings, themes, a hundred extensions). Use whatever you like once the concepts are solid.
- **Profilers** (tools that measure where a program spends its time). They're introduced with performance in Module 06 and production debugging in Module 22.
- **Debugging compiled or native code** (gdb, lldb; "compiled" code is translated ahead of time into machine instructions by a **compiler**, unlike Python, which the interpreter reads directly). The same concepts apply with different commands; you'll need it only for systems work.
- **Remote attach to running servers** (a **server** is a program that waits for and answers requests from other programs). Covered briefly in Module 22.

## How AI gets this wrong

| Failure | Example | Detect / prevent |
|---|---|---|
| **Text-based renames** | An agent "renames" with regex and changes string literals, API field names, and unrelated identifiers | Use Rename Symbol; review the diff for changed strings and keys |
| **Accepting ghost text unread** | `range(len(xs) + 1)`, a wrong constant, a call to a method that doesn't exist | Read before `Tab`; keep diagnostics on; run the tests |
| **Guessing instead of observing** | Asked to "find the bug", the AI proposes plausible fixes for code that isn't wrong and misses the shared default list | Reproduce the bug, pause at the failure, and inspect state; give the AI the observed values |
| **Agent edits outside scope** | Agent mode also reformats or "tidies" unrelated files | Read the source-control diff file list before accepting |
| **Leftover debugging** | `breakpoint()` or `print` calls committed, which hang or spam logs in production | Linters (ruff `T100`, `T201`); search the diff before committing |
| **Invented settings** | Suggests editor settings or launch.json keys that don't exist | Hover in the settings file shows schema errors; check the docs |

## Labs (open-source LLM)

Lab files are in [`lab/`](lab/). Setup: VS Code with the Python and Pylance extensions (install via the Extensions icon in the sidebar), plus Continue connected to a local model from [setup/](../../setup/).

### Lab T4.1: Navigate without scrolling

- **Goal:** answer questions about an unfamiliar codebase using only navigation features.
- **Setup:** any course lab directory with several files, e.g. `modules/05-testing-fundamentals/lab/`.
- **Steps:**
  1. Using only Quick Open, Go to Symbol, Go to Definition, Find All References, and Navigate Back: find where a function is defined, list every caller, and identify the type of one argument from hover.
  2. Rename a function with `F2`. Run `git diff` (prints what changed since your last saved snapshot) and confirm only real references changed. Undo.
  3. Do the same rename with project-wide find/replace (the Search panel's Replace box). Record every wrong change in the diff. Undo.
  4. Ask your local model in chat to "rename X to Y". Compare its edit with `F2`'s.
- **Deliverable:** your answers, the two diffs, and a list of what find/replace got wrong.

### Lab T4.2: The invoice bug

- **Goal:** find a bug that can't be seen in the source by inspecting program state.
- **Setup:** [`lab/invoice.py`](lab/invoice.py).
- **Steps:**
  1. Run it. Ana's total is right; compute by hand what Bo's and Cy's should be.
  2. Before debugging, paste the file into your local model and ask it to find the bug. Save its answer, but don't fix anything yet.
  3. Set a breakpoint on the `tax = ...` line. Debug. On each hit, watch `customer`, `lines`, and `len(items)`.
  4. Use the call stack to see who called `build_invoice`, and the debug console to test `items is build_invoice.__defaults__[0]`.
  5. Explain the bug in two sentences, fix it, and add a **test** (a small program that checks your code gives the expected answer) that would have caught it: call `build_invoice` twice and check the second result.
  6. Compare with the model's answer from step 2. Was it right? Did it guess?
- **Deliverable:** the observed values that revealed the bug, the fix, the test, and your comparison.

### Lab T4.3: One bad record in 10,000

- **Goal:** use a conditional breakpoint and post-mortem debugging.
- **Setup:** [`lab/sales_totals.py`](lab/sales_totals.py) and [`lab/crash.py`](lab/crash.py).
- **Steps:**
  1. `sales_totals.py` prints a total with no error, but the total is too low. Set a **conditional** breakpoint (`rec` is one record, a small bundle of named values) on the `total += …` line with condition `rec["price_cents"] < 0`. Which record is it, and what was the running total at that point?
  2. Replace the breakpoint with a **logpoint** that prints `{rec['id']}` only for that condition. Remove it afterwards.
  3. Run `python3 -m pdb -c continue crash.py` (from the `lab/` folder; `cd lab` moves the terminal there). Use `p`, `up`, and `w` to find which input caused the crash.
- **Deliverable:** the bad record, how you found it, and the post-mortem commands you used.

### Lab T4.4: pdb transcript

Complete [`lab/pdb_transcript_exercise.md`](lab/pdb_transcript_exercise.md): a real `pdb` session with the commands removed. Fill in each command from the output it produced, then run the session yourself to check.

### Lab T4.5: Review inline suggestions

With Continue's inline completion on a local model, write the docstring and signature for three small functions from Module 02's specs and let the model complete the bodies. For each suggestion, before accepting, write down one thing that could be wrong. Accept, run the tests, and record how often your doubt was justified.

## Review checklist

- [ ] Did a rename go through the language server, or through text replacement? Check the diff for changed strings, keys, and comments.
- [ ] Are there diagnostics (squiggles) on any line the AI touched? Undefined names and wrong argument counts often mean hallucinated APIs.
- [ ] Did agent mode change files outside the task? Read the source-control file list.
- [ ] Were any `breakpoint()`, `print`, or debug-only settings left in the diff?
- [ ] When fixing a bug, did you observe the bad state (values, call stack) before changing code?
- [ ] Is the editor configuration the team relies on (formatter, linter) committed?

## Exercises

1. What does a language server know that `grep` doesn't? Give two concrete examples.
2. You're paused on `t = total(items)`. (`total(items)` calls the function `total` with `items` as its argument.) Which action takes you into `total`? Which runs it and stops on the next line? If you're inside `total`, which returns you to `receipt`?
3. A loop runs 50,000 times and goes wrong only when `user_id == 4172`. Describe two debugger features that find it without stepping 50,000 times.
4. Predict what `sed 's/count/item_count/g'` (a terminal command that replaces every `count` with `item_count`) does to a file containing `count`, `account`, `discount_rate`, and `"count": n`.
5. ★ `python3 -m pdb -c continue app.py` stops in a library function deep inside `requests` (a widely used Python library, meaning code written by others that you import). How do you get to your own code that called it?
6. Why is `def f(x, seen=set())` dangerous? (`set()` makes an empty collection of unique values.) What would you watch in the debugger to prove it?
7. An inline suggestion completes `for i in range(1, len(items)):`. What question do you ask before accepting it?
8. ★ The AI's chat answer says "I renamed `user` to `account` in all 4 files." How do you verify that claim in under a minute?

## Key takeaways

- Learn six navigation shortcuts now: Quick Open, Go to Symbol, Go to Definition, Find References, Back, and Search.
- The **language server** understands structure; text search doesn't. **Rename with `F2`**, not find/replace.
- When reading isn't enough, **pause the program and look**: breakpoints, conditional breakpoints, the call stack, and the debug console.
- `breakpoint()`, `python3 -m pdb`, and **post-mortem** work anywhere there's a terminal.
- Diagnostics and format-on-save catch a large share of AI mistakes for free.
- With any AI mode in the editor, **the diff is the truth**.

## Further reading

- VS Code docs: [Code navigation](https://code.visualstudio.com/docs/editor/editingevolved), [Debugging](https://code.visualstudio.com/docs/editor/debugging), [Python debugging](https://code.visualstudio.com/docs/python/debugging).
- [Language Server Protocol overview](https://microsoft.github.io/language-server-protocol/overviews/lsp/overview/).
- Python docs: [`pdb` — The Python Debugger](https://docs.python.org/3/library/pdb.html).
- [Continue documentation](https://docs.continue.dev) for local-model editor assistance.
- [The Missing Semester of Your CS Education](https://missing.csail.mit.edu/) (MIT), especially "Editors" and "Debugging and Profiling".
