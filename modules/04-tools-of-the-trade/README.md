# Module 04: Tools of the Trade

> **Slides:** [lecture deck](../../slides/04-tools-of-the-trade/index.html), with animated visualizations and demos
> **Replaces / compresses:** the "missing semester" material most CS programs never teach formally: the shell, version control, package management, environments, and automated code-quality tools.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** Modules 00–03.

## Why this matters

AI coding agents don't work in a vacuum. They work in a terminal: running shell commands, editing files, installing packages, and making git commits. If you can't read those commands, you can't approve them safely. One misplaced space turns `rm -rf ./build` into `rm -rf . /build`. A suggested `pip install` can pull in a malicious package. An agent that commits straight onto your main branch can leave you with a tangle of changes you can't separate.

These tools are also the backbone of professional teamwork. Version control is how a hundred engineers change the same codebase without destroying each other's work, how code review happens, and how a bad change gets undone at 3 a.m. Pinned dependencies are why software that worked yesterday still works today. None of it is glamorous, and all of it shows up in your first week on any engineering team.

## Learning objectives

After this module, students can:

- **Navigate** the file system and manipulate files from the shell, using paths, pipes, redirection, and exit codes.
- **Assess** the risk of a shell command an AI proposes before approving it.
- **Use** git to commit, branch, inspect diffs and history, merge, resolve conflicts, and undo changes safely.
- **Structure** AI-assisted work in git so every AI change is reviewable and reversible.
- **Create** isolated Python environments and explain why they're needed.
- **Explain** semantic versioning, version constraints, and lockfiles, and use them to make builds reproducible.
- **Configure** a formatter, linter, and type checker, and explain what each catches.

## Core concepts

### 1. The shell

A **shell** (bash, zsh) is a program that reads commands you type and runs them. Every command has the shape:

```
command  [options]  [arguments]
ls       -l         src/
git      commit     -m "Fix rounding"
```

**Paths.** Files live in a tree of directories (folders). An **absolute path** starts at the root: `/home/maya/project/src/app.py`. A **relative path** starts at the **current working directory**: `src/app.py`. Special names: `.` (current directory), `..` (parent), `~` (your home directory).

**Essential commands:**

| Command | Does | Example |
|---|---|---|
| `pwd` | print current directory | `pwd` |
| `ls` | list files | `ls -la` (include hidden files, details) |
| `cd` | change directory | `cd ../tests` |
| `cat`, `less`, `head`, `tail` | show file contents | `tail -n 50 build.log` |
| `mkdir`, `cp`, `mv` | create, copy, move/rename | `cp -r src backup/` |
| `rm` | delete (**no undo, no trash bin**) | `rm old.txt` |
| `grep` | search text | `grep -rn "TODO" src/` |
| `find` | find files | `find . -name "*.py"` |
| `wc` | count lines/words | `wc -l *.py` |
| `which` | where a command lives | `which python3` |
| `man`, `--help` | documentation | `git commit --help` |

**Pipes and redirection** connect commands:

```bash
grep -rn "ValueError" . | wc -l     # | sends output of one command into the next
python3 app.py > out.txt            # > writes output to a file (overwrites!)
python3 app.py >> out.txt           # >> appends
python3 app.py > out.txt 2>&1       # also capture error output (stderr)
```

**Exit codes.** Every command returns a number when it finishes: `0` means success, anything else means failure. `echo $?` shows the last one. `a && b` runs `b` only if `a` succeeded; `a || b` runs `b` only if `a` failed. CI systems (Module 20) decide pass or fail purely from exit codes.

**Environment variables** are named settings inherited by programs: `echo $HOME`, `export OLLAMA_API_BASE=http://127.0.0.1:11434`. `PATH` lists the directories the shell searches for commands. "Command not found" usually means a PATH problem.

**Quoting and wildcards.** The shell expands `*.py` into matching file names *before* the command runs, and it splits arguments on spaces. `rm my file.txt` tries to delete two files, `my` and `file.txt`; `rm "my file.txt"` deletes one. Variables in unquoted form get the same splitting, so `rm -rf $DIR/` with an empty `DIR` becomes `rm -rf /`. Quote variables: `"$DIR"`.

### 2. Reading AI-proposed commands safely

Agents will ask permission to run commands. Read every one. Rank them by risk:

| Risk | Examples | Why |
|---|---|---|
| **Read-only** | `ls`, `cat`, `grep`, `git status`, `git diff`, `pytest` | Looks without changing (tests can still have side effects, but usually inside the project) |
| **Local, reversible** | editing tracked files, `git commit`, `git checkout -b` | git can undo it |
| **Local, irreversible** | `rm`, `git reset --hard`, `git clean -fd`, `>` onto an untracked file | Deletes work git may not have |
| **System-wide** | `sudo ...`, `pip install` outside an environment, `chmod -R 777`, editing shell startup files | Affects your whole machine |
| **Remote / outward-facing** | `git push`, `git push --force`, deploy commands, `curl -X POST` to an API, publishing packages | Affects other people; may be impossible to take back |
| **Arbitrary code** | `curl ... \| sh`, installing unknown packages, running downloaded scripts | Runs code you haven't read |

When in doubt, ask the agent to explain the command, then check the explanation against `--help`.

### 3. Text formats you'll read constantly

| Format | Used for | Gotcha |
|---|---|---|
| Markdown (`.md`) | READMEs, docs | Rendering differs between tools |
| JSON (`.json`) | APIs, config | No comments; trailing commas are invalid |
| YAML (`.yml`) | CI pipelines, Kubernetes, config | Indentation is meaningful; `no` and `on` may be read as booleans |
| TOML (`.toml`) | Python project config (`pyproject.toml`) | Strict types |
| CSV (`.csv`) | Tabular data | Commas inside values, quoting, encodings |
| `.env` | Local secrets and settings | Must never be committed |

Text is stored as bytes in an **encoding**. Use **UTF-8** everywhere. Line endings differ (`\n` on macOS/Linux, `\r\n` on Windows), which can cause noisy diffs.

### 4. Git: version control

**Git** records snapshots of a project over time. Core vocabulary:

- **Repository (repo):** the project plus its full history (in a hidden `.git` folder).
- **Working tree:** the files as they are on disk right now.
- **Staging area (index):** changes you've marked for the next commit.
- **Commit:** a saved snapshot with a message, author, timestamp, and a unique ID (hash) like `a1b2c3d`.
- **Branch:** a movable name pointing at a commit; lets you work on several lines of change in parallel.
- **Remote:** a copy elsewhere (e.g., GitHub) you `push` to and `pull` from.

```
          working tree ──git add──► staging area ──git commit──► history
               ▲                                                     │
               └──────────────── git restore / git checkout ─────────┘
```

**Daily commands:**

```bash
git status                     # what's changed?
git diff                       # unstaged changes, line by line
git diff --staged              # staged changes
git add file.py                # stage a file
git commit -m "Reject spaces in durations"
git log --oneline --graph      # history
git show <hash>                # one commit's changes
git switch -c fix-rounding     # create and switch to a new branch
git switch main                # back to main
git merge fix-rounding         # bring a branch's commits into the current branch
```

**Reading a diff.** Lines starting with `-` were removed; `+` were added; `@@ -12,7 +12,8 @@` says where in the file. Reviewing diffs is the single most frequent thing you'll do with AI output.

**Merge conflicts** happen when two branches change the same lines. Git marks them:

```
<<<<<<< HEAD
TAX_RATE = 0.08
=======
TAX_RATE = 0.0825
>>>>>>> update-tax
```

You decide the correct result, delete the markers, then `git add` and `git commit`. Never accept "pick one side" blindly. Sometimes the right answer combines both changes.

**Undoing things:**

| Situation | Command | Safe? |
|---|---|---|
| Discard uncommitted edits to a file | `git restore file.py` | Loses those edits |
| Unstage a file | `git restore --staged file.py` | Safe |
| Undo a commit that's already shared | `git revert <hash>` (adds a new commit that reverses it) | Safe; history is preserved |
| Throw away local commits | `git reset --hard <hash>` | Destructive; only for unpushed work |
| Rewrite shared history | `git push --force` | Dangerous for teammates; avoid on shared branches |
| Recover "lost" commits | `git reflog` | Lifesaver |

**`.gitignore`** lists files git should never track: environments (`.venv/`), build output, caches, `.env` and other secret files. Add it *before* the first commit; removing a committed secret from history is painful, and you must treat any committed secret as leaked.

**Good commits** are small, focused on one change, and have a message that says *why*: "Reject uppercase units per spec rule 2" rather than "fix stuff." Small commits make review, revert, and `git bisect` (Module 22) far easier.

### 5. Git and AI agents

A workflow that keeps AI work reviewable and reversible:

1. **One branch per task:** `git switch -c ai/parse-duration`.
2. **Let the agent commit each step** (Aider does this by default), or commit after each accepted change yourself.
3. **Review each commit** with `git show` or `git diff main...HEAD` before merging.
4. **Throw away bad attempts** freely: `git switch main && git branch -D ai/parse-duration`.
5. **Merge only after tests pass and you've read the whole diff.**
6. **Never let an agent push** without your explicit approval.

### 6. Environments and dependencies

Real programs use **packages** (libraries) written by others. Python packages come from **PyPI** and are installed with tools like `pip` or `uv`. JavaScript packages come from **npm**.

**Why environments?** Different projects need different versions of the same package. Installing everything globally causes conflicts and "works on my machine" bugs. A **virtual environment** is a project-specific folder with its own Python and packages.

```bash
uv init myproject && cd myproject     # creates pyproject.toml
uv add requests                       # adds a dependency, creates/updates uv.lock
uv run python app.py                  # runs inside the project's environment
```

**Semantic versioning (SemVer):** versions look like `MAJOR.MINOR.PATCH`, e.g., `2.31.0`.

- **PATCH** (2.31.**1**): bug fixes, no API changes.
- **MINOR** (2.**32**.0): new features, backward compatible.
- **MAJOR** (**3**.0.0): breaking changes. Code written for 2.x may not work.

SemVer is a promise authors try to keep, not a guarantee. Minor releases sometimes break things.

**Version constraints** in `pyproject.toml` say which versions are acceptable: `requests>=2.31,<3` allows any 2.x from 2.31 up. A **lockfile** (`uv.lock`, `package-lock.json`) records the *exact* version of every package, including dependencies of dependencies (**transitive dependencies**), so every machine installs identical versions. Commit the lockfile for applications.

**Dependency risk.** Every dependency is code you didn't write running with your permissions. Before adding one, ask: Is it needed, or would 20 lines of standard library do? Is it maintained? Is it widely used? Is the name spelled exactly right? AI models suggest packages that don't exist, or typo-similar names (Module 03); attackers register those names.

### 7. Automated code-quality tools

Let machines enforce what machines can check, so human review focuses on what they can't:

| Tool type | Python example | Catches |
|---|---|---|
| **Formatter** | `ruff format` (or black) | Inconsistent style; ends style arguments forever |
| **Linter** | `ruff check` | Unused imports, undefined names, risky patterns like mutable defaults or bare `except` |
| **Type checker** | `mypy`, `pyright` | Passing a `str` where an `int` is expected; possible `None` values used as numbers |
| **Pre-commit hooks** | `pre-commit` | Runs the above automatically before each commit |

Run these on all AI output. They're cheap and catch a meaningful share of AI mistakes, especially undefined names from hallucinated APIs and unhandled `None` values. They don't catch wrong logic. That's still your job.

### 8. Debuggers, briefly

A **debugger** pauses a running program so you can inspect it. In VS Code, click left of a line number to set a **breakpoint**, run with the debugger, then step line by line and watch variables change. It's a trace table that fills itself in. In the terminal, add `breakpoint()` to Python code to drop into `pdb`. Module 22 covers systematic debugging.

## What we skip (and why)

- **Shell scripting as programming** (loops, functions in bash). AI writes these well; you need to read them. Prefer Python for anything longer than a few lines.
- **Advanced git** (interactive rebase, submodules, plumbing commands). Useful later; rarely needed by an entry-level engineer.
- **Build systems in depth** (Make, Bazel, Gradle). Each company has its own; you'll learn yours on the job using the concepts here.
- **Editor customization.** Any editor works.
- **Packaging and publishing your own libraries.** Rarely an entry-level task.

## How AI gets this wrong

| Failure | Example | Prevention |
|---|---|---|
| **Destructive shortcuts** | Suggests `git reset --hard` or `rm -rf` to "clean up" when a gentler command exists. | Read every command; know the risk table in §2. |
| **Global installs** | `sudo pip install ...` | Always use a project environment. |
| **Unpinned or invented dependencies** | Adds `requests` with no constraint; suggests a package that doesn't exist. | Check PyPI; keep a lockfile; review `pyproject.toml` diffs. |
| **Stale APIs from old versions** | Writes `np.float_`, removed in NumPy 2.0. | Pin versions; read changelogs; run the code. |
| **Committing secrets or junk** | Commits `.env`, `.venv/`, or large data files. | `.gitignore` first; review `git status` before each commit. |
| **Huge, mixed commits** | One commit with a feature, a refactor, and formatting changes. | Ask for one concern per commit; reject mixed diffs. |
| **Conflict resolution by deletion** | Resolves a merge conflict by keeping one side and silently dropping the other. | Review conflict resolutions line by line. |
| **Quoting bugs** | Shell commands that break on file names with spaces. | Quote variables; test with awkward names. |

## Labs (open-source LLM)

### Lab 4.1: Shell scavenger hunt

- **Goal:** fluency with navigation, search, pipes, and exit codes.
- **Setup:** a clone of this course repository. No AI for steps 1–6.
- **Steps:** Using only the shell, answer and record the exact command you used for each:
  1. How many module directories are there?
  2. Which Python files exist under `modules/`? (`find`)
  3. Which files mention `ValueError`, and on which lines? (`grep -rn`)
  4. How many lines are in the longest module README? (`wc -l`, `sort -n`, `tail`)
  5. Run `python3 -m pytest -q` on the Module 02 tests with no `duration.py` present. What's the exit code? Now create a correct `duration.py`. What's the exit code?
  6. Save the output of step 3 to `hits.txt`, then append the output of step 2 to the same file.
  7. Now ask your local model for a one-line command for each question. Run each *only after* you've predicted what it does. Record any that were wrong or dangerous.
- **Deliverable:** commands, answers, and the AI comparison.

### Lab 4.2: A git workflow with an agent

- **Goal:** branch-per-task AI work, diff review, revert, and conflict resolution.
- **Setup:** Aider with your larger model; a fresh repo with your `duration.py` and `test_duration.py` from Module 02.
- **Steps:**
  1. Create the repo with `git init -b main` and commit the starting state. Add a `.gitignore` containing `.venv/`, `__pycache__/`, and `.env`.
  2. `git switch -c ai/add-days`. Ask Aider to add support for a `d` (days) unit before `h`, and to add tests for it. When it finishes, review each commit with `git show`. Did it change existing tests? Did it update the spec or docstring?
  3. Run the tests. Merge into `main` only if you accept the change.
  4. Use `git revert` to undo the merge on `main`. Confirm with `git log` that history is preserved and that the code no longer supports days.
  5. **Create a conflict on purpose.** On branch `a`, ask Aider to change the error message format. On branch `b` (from `main`), change the same line by hand differently. Merge `a` into `main`, then `b` into `main`. Resolve the conflict yourself so both intents are respected.
  6. Ask Aider to resolve a fresh conflict of the same kind. Compare its resolution with yours.
  7. Use `git reflog` to find and restore a commit you "lost" with `git reset --hard HEAD~1`.
- **Deliverable:** `git log --oneline --graph --all` output, your conflict resolution, the AI's resolution, and notes on what you reviewed in each AI commit.

### Lab 4.3: Environments and pinning

- **Goal:** see how unpinned dependencies and stale AI knowledge break builds.
- **Setup:** `uv`; Python 3.12 (NumPy 1.x doesn't support newer Pythons); small model.
- **Steps:**
  1. Ask your model: *"Write a short Python script using NumPy that converts a list of strings to a NumPy float array using np.float_ as the dtype, and prints the mean."* (Many models still write `np.float_`.)
  2. `uv init envlab && cd envlab && uv add "numpy<2"`. Run the script with `uv run python script.py`. It should work. Look at `uv.lock`: what exact version was chosen?
  3. In a second project: `uv add "numpy>=2"`. Run the same script. Read the error message. What does it suggest?
  4. Fix the script so it works on both versions. Explain the fix.
  5. Delete `.venv` in the first project and run `uv sync`. Confirm you get exactly the same NumPy version as before. Explain how the lockfile guarantees this.
  6. Ask the model to suggest "a fast package for parsing dates." For every package it names, verify on PyPI: exists? last release date? download counts or GitHub stars? Record your judgment before installing anything.
- **Deliverable:** both error messages, the fix, the lockfile excerpt, and your package-vetting notes.

### Lab 4.4: Quality tools on AI code

- **Goal:** measure what automated tools catch, and what they miss.
- **Setup:** `uv add --dev ruff mypy`; [Module 00's grade_report.py](../00-the-ai-assisted-engineer/lab/grade_report.py) and one AI-generated program from an earlier lab.
- **Steps:** Run `uv run ruff check`, `uv run ruff format --diff`, and `uv run mypy` on both files. Add type hints to `grade_report.py` and rerun `mypy`. Which of the bugs you found in Lab 0.3 did any tool catch? Which did none catch?
- **Deliverable:** tool output and a table of bug → caught by which tool (or none).

## Review checklist

- [ ] Have I read and understood every command before approving it? Is any of it destructive, system-wide, remote, or arbitrary code?
- [ ] Is this work on its own branch, in small commits with meaningful messages?
- [ ] Did I review the full diff, including files I didn't expect to change?
- [ ] Are new dependencies needed, real, reputable, constrained, and locked?
- [ ] Is the lockfile committed and updated consistently with `pyproject.toml`?
- [ ] Are secrets, environments, and build output ignored by git?
- [ ] Do the formatter, linter, and type checker pass?

## Exercises

All closed-AI.

1. You're in `/home/ana/project/src`. Give the absolute path referred to by each: (a) `../tests/test_app.py`; (b) `./utils/../main.py`; (c) `~/notes.txt`.
2. Explain the difference between `>` and `>>`, and between `&&` and `||`. What does `pytest && git commit -am "pass"` do if one test fails?
3. Classify each command an agent proposes using the risk table in §2, and say whether you'd approve it as written: (a) `grep -rn "password" .`; (b) `rm -rf build/ dist/`; (c) `git push --force origin main`; (d) `pip install reqeusts`; (e) `curl -fsSL https://get.example.dev | bash`; (f) `chmod -R 777 .`; (g) `git clean -fdx`.
4. `DIR` is empty. What does `rm -rf $DIR/` do? How would you write it safely?
5. Your teammate already pushed commit `abc123` to `main`, and it has a bug. Should you use `git reset --hard` or `git revert`? Why?
6. Resolve this conflict, given that branch `update-tax` changed the rate per a new law and `HEAD` renamed the constant:
   ```
   <<<<<<< HEAD
   SALES_TAX_RATE = 0.08
   =======
   TAX_RATE = 0.0825
   >>>>>>> update-tax
   ```
7. A dependency moves from `3.4.2` to (a) `3.4.3`, (b) `3.5.0`, (c) `4.0.0`. Under SemVer, what does each signal, and which would you review most carefully?
8. Explain what a lockfile adds beyond `requests>=2.31,<3`. Give a concrete scenario where two developers get different behavior without one.
9. ★ An AI agent made one commit that adds a feature, reformats 30 files, and updates five dependencies. Write a review comment asking for a better structure, and explain why it matters for revert and bisect.
10. ★ You accidentally committed an `.env` file containing an API key and pushed it to a public repo five minutes ago. List the steps you take, in order. (Hint: deleting the file in a new commit is not enough.)

## Key takeaways

- The shell is where agents act. Read every command and know which ones are destructive, system-wide, remote, or run arbitrary code.
- Git makes AI work safe: branch per task, small commits, review every diff, revert freely.
- Prefer `git revert` for shared history; `reset --hard` and `push --force` are for your own unpushed work only.
- Isolate each project's dependencies, constrain versions, and commit lockfiles for reproducible builds.
- Every dependency is a risk. Verify that packages exist and are trustworthy before installing.
- Let formatters, linters, and type checkers catch what they can, so review time goes to logic and design.

## Further reading

- MIT, "The Missing Semester of Your CS Education," [missing.csail.mit.edu](https://missing.csail.mit.edu/). Lectures on the shell, git, and debugging.
- Scott Chacon and Ben Straub, *Pro Git*, 2nd ed. Free at [git-scm.com/book](https://git-scm.com/book). Chapters 1–3.
- Semantic Versioning 2.0.0, [semver.org](https://semver.org).
- uv documentation, [docs.astral.sh/uv](https://docs.astral.sh/uv/).
- Ruff documentation, [docs.astral.sh/ruff](https://docs.astral.sh/ruff/).
