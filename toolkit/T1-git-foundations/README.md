# Toolkit T1: Git Foundations

> **Slides:** [lecture deck](../../slides/T1-git-foundations/index.html), with an animated commit graph and real terminal demos
> **Replaces / compresses:** The version-control part of "the missing semester" and the git chapters of a software engineering course. Builds on the git introduction in [Module 04](../../modules/04-tools-of-the-trade/).
> **Time:** 90-minute workshop (Semester 1, week 5 lab) plus 2–3 hours of practice
> **Prerequisites:** [04 Tools of the trade](../../modules/04-tools-of-the-trade/) (shell basics, first commits)

## Key terms (plain language)

You will meet these words in the first few minutes. Each is explained again where it is first used.

- **Terminal / shell / command line (CLI):** a text window where you type commands instead of clicking. The *shell* is the program that reads what you type and runs it. A *command* is one instruction, such as `git status`. Words after the command name are *arguments* (what to act on) and *flags* (options that change behavior, written with dashes like `-p` or `--staged`). Module 04 and [T5](../T5-command-line-power-tools/) cover the shell properly.
- **Repository ("repo"):** a project folder plus its complete saved history. Git keeps the history in a hidden folder named `.git` inside the project.
- **Commit:** one saved snapshot of the whole project, with an author, a date, and a message. History is a chain of commits.
- **Working tree:** the ordinary files and folders you see and edit.
- **Staging area (also called the index):** a waiting area where you assemble the next commit. You choose which edits go in before saving.
- **Diff:** a listing of the lines that differ between two versions of a file (`-` lines removed, `+` lines added).
- **Branch:** a movable name for one line of work, so you can try something without disturbing the main line.
- **`HEAD`:** git's "you are here" marker: the commit (usually via a branch) your working tree is based on.
- **Remote:** a copy of the repository stored somewhere else (for example on GitHub). It matters in [T2](../T2-git-collaboration/); this workshop is local only.
- **Hash:** a long code like `4d859fb...` computed from some content. Same content gives the same hash; any change gives a completely different one. Git uses hashes as IDs, and you can usually shorten them to 7 characters.

## Why this matters

When an AI agent (a program that reads and edits your files and runs commands for you) edits your project, git (a tool that records every saved version of a project) is the only thing standing between "the agent improved my code" and "the agent quietly changed twelve files and I can't tell which change broke the tests." Every safety habit in this course depends on git: reviewing what changed (`git diff`), keeping changes small and separable (commits), trying risky ideas in isolation (branches), and getting back to a known-good state (history).

Module 04 introduced the commands. (A *tool* here just means a program you run; *version control* means keeping a recorded history of changes.) This workshop builds the **mental model** underneath them. Engineers who memorize commands without the model panic the first time git prints something unexpected, and they reach for whatever command an AI suggests, which is sometimes `git reset --hard`. Engineers who understand that a repository is just *snapshots linked into a graph, plus a few movable labels* can reason about any situation, including ones they have never seen.

Here's a concrete scenario. An agent "fixes" a bug and also reformats a file, renames a function, adds a debug print, and creates a `.env` file containing an API key (a secret password-like string that lets a program use a paid service). A beginner runs `git add . && git commit -m "fix"` (stage everything in the current folder `.`, then, if that worked (`&&` means "and then"), commit it with the message after `-m`). An engineer runs `git status` and `git diff`, stages only the real fix and its test with `git add -p`, ignores the secret, throws away the noise, and commits one clean, reviewable change. You'll do exactly that in Lab T1.3.

## Learning objectives

After this workshop, students can:

- **Explain** git's data model (how git stores information internally): blobs, trees, commits, refs (branches and tags), and `HEAD`.
- **Predict** which of the three areas (working tree, index/staging area, repository) a command reads and writes.
- **Inspect** changes precisely with `status`, `diff`, `diff --staged`, `log`, and `show`.
- **Craft** atomic commits with clear messages, using `git add -p` to separate unrelated changes.
- **Use** `.gitignore` to keep environments, caches, build output, and secrets out of history.
- **Create and switch** branches, and explain the difference between a fast-forward and a three-way merge.
- **Resolve** merge conflicts correctly, combining both sides when needed, and abort safely when unsure.
- **Read** `git log --graph` output and draw the commit graph it describes.

## Core concepts

### 1. The data model: snapshots in a graph

Git stores four kinds of things. Three are **objects**, immutable (they can never be edited, only replaced by new ones) and named by the hash of their contents (a **hash** is a fixed-length code computed from data; identical data always gives the identical code, and changing even one character gives an unrelated code):

| Object | Holds | Analogy |
|---|---|---|
| **blob** | The contents of one file (no name, no permissions) | A photocopy of a page |
| **tree** | A directory listing: names → blobs and sub-trees | A table of contents |
| **commit** | One tree (the snapshot), parent commit(s), author, date, message | A dated, signed entry in a logbook |

The fourth is **refs**: human-readable names that *point at* commits. A **ref** is just a name stored in a tiny file. A branch such as `main` is a ref that moves forward whenever you commit on it. A tag such as `v0.1` is a ref that stays put. `HEAD` is a special ref meaning "where I am now". It usually points at a branch (`ref: refs/heads/main`), which points at a commit.

```
HEAD ──► main ──► C3 ──► C2 ──► C1          (each commit points to its parent)
                   │
                   └──► tree ──► duration.py (blob)
                              └► test_duration.py (blob)
```

Key consequences:

- **A commit is a full snapshot, not a diff.** Git computes diffs on demand by comparing two snapshots. (Internally it compresses storage very efficiently, but the model is snapshots.)
- **Hashes make history tamper-evident.** (*Tamper-evident* means any alteration is detectable.) Change one byte (one character, roughly) of an old file and its blob hash changes, so the tree hash changes, so the commit hash changes, and so do the hashes of all its descendants. That's why "rewriting history" (T2, T3) produces *new* commits with new hashes.
- **Branches are cheap.** Creating a branch writes one tiny 41-byte file containing a commit hash (no files are copied). That's why we create one for every AI task.

You can look at the objects yourself: `git cat-file -p HEAD` prints the commit (`cat-file` shows a stored object; `-p` means "pretty-print it readably"), and `git cat-file -p <tree-hash>` prints its tree. The slides walk through real output.

### 2. Three areas, and which command touches which

Git keeps your work in three places. The **working tree** is the files you edit. The **index** (or *staging area*) is a draft of your next commit. The **repository** (the `.git` folder) holds the saved commits. You move changes left to right: edit, then `add` (copy into the draft), then `commit` (save the draft permanently).

```
 working tree            index (staging area)          repository (.git)
 files you edit   ──add──►  the next commit, drafted  ──commit──►  history
       ▲                         │                                   │
       └──── restore ────────────┘◄──────── restore --staged ────────┘
```

| Command | Reads | Writes | Danger |
|---|---|---|---|
| `git status` | all three | none | none |
| `git diff` | working tree vs index | none | none |
| `git diff --staged` | index vs last commit | none | none |
| `git add <file>` / `git add -p` | working tree | index | none |
| `git commit` | index | repository (new commit), moves branch | none |
| `git restore <file>` | index | working tree | **discards uncommitted edits** |
| `git restore --staged <file>` | last commit | index | none (unstages only) |
| `git switch <branch>` | repository | working tree, index, `HEAD` | refuses if it would lose your edits |

Two diffs matter. (A *diff* lists changed lines: `+` for added, `-` for removed.) `git diff` shows what you *haven't* staged yet. `git diff --staged` shows exactly what the next commit will contain. **Always read `git diff --staged` before committing AI-generated work.** (`<file>` and `<branch>` in the table are placeholders: replace them with a real name. *Untracked* means a file git has never been told to record; *tracked* means it is already part of history.)

### 3. Good commits

A good commit is **atomic**: it contains one logical change that can be understood, reviewed, reverted (undone by a new commit), or cherry-picked (copied onto another branch) by itself. "Fix rounding bug and add a test for it" is atomic. "Fix rounding, rename helpers, reformat file, and bump dependencies" is four commits.

Message conventions most teams use:

```
Reject durations with surrounding spaces        ← summary: imperative, ≤ ~60 chars, no period

The spec (rule 4) says " 1h" is invalid, but the parser
silently stripped whitespace. Callers relied on the error
to catch copy-paste mistakes in config files.   ← body: why, not how; wrap at ~72

Refs: #42                                        ← optional trailer: link to an issue (a tracked bug or task)
```

Write the summary as an instruction ("Add", "Fix", "Reject"), as if completing the sentence "If applied, this commit will…". Some teams use [Conventional Commits](https://www.conventionalcommits.org/) prefixes (`fix:`, `feat:`, `docs:`). Follow your team's convention.

**`git add -p`** ("patch") walks through each changed *hunk* (a contiguous block of changed lines) and asks whether to stage it. It's how you split an agent's mixed edits into clean commits: stage the bug fix (`y`), skip the debug print (`n`), split a hunk that's too big (`s`), or quit (`q`). Pair it with `git restore -p` to discard unwanted hunks interactively.

### 4. `.gitignore`

`.gitignore` lists path patterns git should never track:

```gitignore
.venv/
__pycache__/
*.pyc
.env
dist/
.DS_Store
```

- Patterns: `*` matches any characters (`*.pyc` means every file ending in `.pyc`), and a trailing `/` means a folder. In order: `.venv/` is a Python virtual environment (a private folder of installed libraries), `__pycache__/` and `*.pyc` are Python's automatically generated cache files, `.env` holds secrets, `dist/` is build output (generated files), and `.DS_Store` is clutter macOS creates.
- Add it **before** the first commit. Ignoring a file that is already tracked does nothing; you'd need `git rm --cached <file>` (stop tracking it but keep the file on disk).
- `git check-ignore -v <path>` tells you which rule ignores a file.
- **A committed secret is a leaked secret**, even if a later commit deletes it, because history keeps it. Rotate the key (create a new one and revoke the old one). T3 covers cleaning history.

### 5. Branches and switching

```bash
# `#` starts a comment: text for humans that the shell ignores.
git switch -c ai/add-days     # create a branch at HEAD and move HEAD to it
git switch main               # move HEAD back; working tree updates to main's snapshot
git branch                    # list branches; * marks the current one
git branch -d ai/add-days     # delete a merged branch (-D forces, for abandoned work)
```

A branch is a pointer. When you commit, the branch `HEAD` points to moves to the new commit, and other branches stay where they are. If you check out a commit directly (`git switch --detach <hash>`; "checkout" means moving `HEAD` there), `HEAD` points at a commit instead of a branch. That's a **detached HEAD**: fine for looking around, but commits made there aren't on any branch, so create one (`git switch -c rescue`) before switching away.

### 6. Merging

To **merge** is to combine another branch's work into the current one.

**Fast-forward.** If `main` hasn't moved since you branched, merging just slides the `main` pointer forward to your branch's tip. No new commit is created.

**Three-way merge** (so called because git compares three snapshots: both branch tips and their common starting point). If both branches have new commits, git finds their **merge base** (the latest common ancestor: the newest commit both branches descend from) and combines the two sets of changes relative to it, producing a **merge commit** with two parents.

```
before:            C1 ── C2 ── C4  (main)          after:  C1 ── C2 ── C4 ── M  (main)
                          \                                        \         /
                           C3  (days)                               C3 ─────     (days)
```

Use `git merge --no-ff` if your team wants a merge commit even when a fast-forward is possible, so the branch stays visible in history.

### 7. Conflicts

A conflict happens when both sides changed the same lines (or one edited a file the other deleted) and git can't know the right result. Git stops, marks the file, and leaves the decision to you:

```
<<<<<<< HEAD
    text = text.lower()
=======
    if text.strip() != text:
        raise ValueError("no surrounding spaces")
>>>>>>> strict
```

The procedure:

1. `git status` lists conflicted files (`UU` means "both sides modified"). The markers: `<<<<<<< HEAD` begins your current side, `=======` separates the sides, and `>>>>>>> strict` ends the other side (`strict` is the other branch's name).
2. For each file, decide the correct combined result. This is a **design decision**, not a text-editing chore. In the example the right answer keeps *both* changes. Keeping either side alone silently deletes a feature. Sometimes the order of the combined lines matters too; in Lab T1.2, the discount must be applied before rounding.
3. Delete the markers, then run the tests (programs that automatically check your code still works).
4. `git add <file>` marks it resolved. `git commit` finishes the merge.
5. Unsure? `git merge --abort` returns everything to the state before the merge.

### 8. Reading history

```bash
git log --oneline --graph --all     # --oneline: one line per commit; --graph: draw branches; --all: include every branch
git log -p -- duration.py           # (`--` ends the options; what follows is a file) every change to one file, with diffs
git show <hash>                     # one commit: message and diff
git show v0.1:duration.py           # a file as it was at a tag or commit
```

In `--graph` output, `*` is a commit, `|` continues a line of history, `/` and `\` are where history forks and joins, and a merge commit has two lines coming into it. Practise drawing the graph on paper from the text output, and the reverse.

### 9. Tags

`git tag -a v0.1 -m "First usable parser"` creates an annotated tag (`-a` = with a stored message, `-m` = the message): a permanent name for a commit, used to mark releases (versions you hand to users). Unlike branches, tags don't move.

### 10. Git as the safety net for AI work

The workflow from Module 04, now with reasons:

| Habit | Why |
|---|---|
| Commit a clean state **before** prompting an agent | You can always get back to it |
| One branch per AI task (`ai/<task>`) | Bad attempts are deleted, not untangled |
| `git status` + `git diff` after every agent run | You see *everything* it touched, including files you didn't ask about |
| `git add -p` to stage only what you reviewed | Unreviewed hunks never reach history |
| Small commits with "why" messages | Easy to review, revert, and bisect (hunt for the commit that introduced a bug by testing commits in turn; Module 22) |
| Never let an agent run `reset --hard` (throw away all uncommitted work), `clean -fd` (delete untracked files), or `push --force` (overwrite the remote's history) without your approval | These destroy work (T3 covers recovery) |

## What we skip (and why)

- **Plumbing commands** (low-level internals; the everyday ones are "porcelain") (`hash-object`, `update-ref`, `read-tree`). We use `cat-file` once to see the model, and that's enough.
- **Packfiles and delta compression.** They're storage details that don't change how you use git.
- **GUI clients.** They're fine to use, but they hide the model. Learn the CLI (command-line interface) first, because it's also what AI agents use.
- **Remotes, rebasing (replaying commits onto a new base), and pull requests (a proposal on a hosting site to merge a branch).** These are covered in [T2](../T2-git-collaboration/).
- **Undo in depth (`reset` modes, `reflog` (a private log of where `HEAD` has been), `bisect`, `stash` (shelve uncommitted work temporarily)).** These are covered in [T3](../T3-git-recovery-and-power-tools/).

## How AI gets this wrong

| Failure | What it looks like | Detect / prevent |
|---|---|---|
| **`git add .` / `commit -a` of everything** | Debug prints, caches, `.env`, and unrelated edits land in one commit | Read `git status` and `git diff --staged` before each commit; use `add -p` |
| **Vague messages** | "Update files", "fix", "changes" | Rewrite them yourself; the message is for future reviewers |
| **Giant mixed commits** | One commit touches 30 files for 4 reasons | Ask the agent for one change per commit, or split with `add -p` |
| **Conflict "resolution" by picking one side** | The agent keeps `HEAD` and deletes the incoming change (or the reverse); tests still pass because tests for the lost feature were also dropped | Read both sides; check that both features still work; run the full test suite |
| **Leaving conflict markers** | `<<<<<<<` committed into source | `git diff --check`; tests or linters (programs that flag suspicious code) fail; search for markers before committing |
| **Destructive "fixes"** | Suggests `git reset --hard` or `git checkout -- .` to "clean up" | Ask what will be lost; prefer `git stash` or a new branch |
| **Committing secrets** | `.env` or a key pasted into config gets tracked | `.gitignore` first; review new files in `git status`; treat any committed secret as leaked |
| **Hallucinated flags** | Plausible but nonexistent options (AI "hallucination" = confident invention), or ones from a different git version | `git <cmd> -h`; try it on a scratch repo |

## Labs

In the labs, `~` means your home folder, `mkdir -p` makes a folder (and parents), `cd` moves into a folder, `cat` prints a file, and `&&` runs the next command only if the previous succeeded. `git init -b main` creates a new empty repository whose first branch is named `main`. `python3 file.py` runs a Python program. All labs run offline. The scenario scripts in [`lab/`](lab/) build practice repositories with a generic `Student` identity. They never read or change your global git config, and they refuse to run inside an existing repository, so make them somewhere like `~/git-practice/`.

### Lab T1.1: Look inside a repository (20 min)

- **Goal:** Connect commands to the data model.
- **Setup:** Any terminal. Optional: a small local model (an AI that runs on your own computer; "3B–7B" is its size in billions of parameters) via Ollama (a program for running such models) for the last step.
- **Steps:**
  1. `mkdir -p ~/git-practice/inside && cd ~/git-practice/inside && git init -b main`.
  2. Create `duration.py` with a few lines. Run `git status`, `git add duration.py`, `git status` again. Write down which area changed after each command.
  3. Commit. Run `git cat-file -p HEAD`, then `cat-file -p` on the tree hash, then on the blob hash. Draw the commit → tree → blob diagram.
  4. Edit one line and commit again. Repeat step 3. Which hashes changed? Which stayed the same, if you have a second, unchanged file?
  5. Run `cat .git/HEAD` and `cat .git/refs/heads/main`. Create a branch and look again.
  6. Ask a local model: "Explain what a git commit contains." Mark each claim in its answer as correct or incorrect, using what you saw in steps 3–5.
- **What to look for:** Small models often claim commits store diffs, or that branches are copies of files.
- **Deliverable:** Your diagram, plus the annotated model answer.

### Lab T1.2: Resolve a real conflict (25 min)

- **Goal:** Resolve a conflict by understanding both sides, not by picking one.
- **Setup:** `lab/make_conflict_scenario.sh ~/git-practice/conflict`
- **Steps:**
  1. `cd ~/git-practice/conflict && git log --oneline --graph --all`. Draw the graph. Which commit is the merge base?
  2. Read both sides first: `git diff main...ai/student-discount` (three dots means "changes on the branch since the merge base") and `git diff ai/student-discount...main` (the changes on `main` since the base).
  3. `git merge ai/student-discount` (merge that branch into the one you are on). Note which file conflicts and which merged automatically.
  4. Try `git merge --abort`, confirm with `git status` that you're back where you started, then merge again.
  5. Ask an AI assistant to resolve the conflict. Paste the conflicted file. Run `python3 check.py` on *its* resolution. Did it keep both changes? Did it get the order of rounding and discount right?
  6. Resolve it yourself until `check.py` prints OK, then `git add` and `git commit`. Draw the final graph.
- **Deliverable:** The AI's resolution, the `check.py` result for it, your resolution, and the final `git log --graph`.

### Lab T1.3: Clean up after an agent (35 min)

- **Goal:** Turn an agent's messy working tree into clean, reviewed commits.
- **Setup:** `lab/make_ai_mess_scenario.sh ~/git-practice/mess`
- **Steps:**
  1. `git status` and `git diff`. List every change, and classify each one as *keep* (a real fix or test), *discard* (debug output, an unrequested rename), or *never commit* (secrets, caches).
  2. Create a `.gitignore` that keeps `.env` and `__pycache__/` out. Confirm with `git status` and `git check-ignore -v .env`.
  3. Use `git add -p report.py` to stage **only** the empty-list fix. Add `test_report.py`. Check `git diff --staged`, then commit with a good message.
  4. Commit `.gitignore` separately.
  5. Discard the debug print and the rename with `git restore -p report.py`. Why is the rename dangerous even though it looks harmless? (Hint: who calls `summarize`?)
  6. `git log --stat` (`--stat` adds a per-file summary of lines changed) should show exactly two small commits, with no secrets in them.
- **Deliverable:** `git log --stat` output, your keep/discard/never table, and one sentence on why the rename was discarded.

## Review checklist

Before you commit, especially AI-generated changes:

- [ ] `git status`: do I recognize every modified and new file?
- [ ] `git diff --staged`: is every staged line something I reviewed and intend?
- [ ] No debug output (temporary `print` lines), commented-out code, or conflict markers (`git diff --check`)
- [ ] No secrets, environments, caches, or build output, and `.gitignore` covers them
- [ ] One logical change per commit; the message summary says what, the body says why
- [ ] Tests pass on the commit *as staged* (not just in your working tree)
- [ ] After a merge: both sides' features still work and their tests still exist

## Exercises

1. A teammate says "git stores the differences between versions." Explain what git actually stores, and why the distinction matters when a file is renamed.
2. You run `git add duration.py`, then edit `duration.py` again, then `git commit`. Which version is committed? How would you have seen this coming?
3. Predict the output of `git status --short` (compact status: two letters per file, staged column then unstaged column) after: creating `a.py`, `git add a.py`, editing `a.py`. (Answer: `AM a.py`. What do the two letters mean?)
4. Draw the commit graph described by this output, and name the merge base of the two branches:
   ```
   *   4c0ef7d Merge branch days
   |\
   | * 0d27728 Support days
   * | cd54fce Add README
   |/
   * 4d859fb Test hours-only input
   ```
5. Branch `feature` is 3 commits ahead of `main`, and `main` has no new commits. What does `git switch main && git merge feature` do? How many new commits are created?
6. ★ Two branches both add a different function at the end of the same file. Will git report a conflict? Try it on a scratch repo and explain the result.
7. Rewrite these commit messages: "fix", "updated stuff", "WIP do not merge", "Changed parse_duration function to now handle the days unit by adding a new branch in the code".
8. An agent committed `.env` three commits ago and has since deleted it. Is the secret safe? What do you do first? (Answer: rotate the key, *then* worry about history.)
9. ★ You're in a detached HEAD state and you made two commits. How do you keep them before switching back to `main`?

## Key takeaways

- A repository is **snapshots (commits) in a graph**, plus **movable labels** (branches) and `HEAD`.
- Know which area each command touches: working tree, index, or repository.
- `git diff --staged` shows exactly what you're about to commit. Read it every time, especially for AI work.
- Commits should be **atomic** with **why**-focused messages. Use `git add -p` to make them so.
- Conflicts are **decisions**. Combine both sides deliberately, run the tests, and use `merge --abort` when unsure.
- `.gitignore` first. A committed secret is leaked.

## Further reading

- Scott Chacon and Ben Straub, [*Pro Git*](https://git-scm.com/book/en/v2), chapters 1–3 and 10.1–10.3 (Git Internals: objects and refs).
- [Git Magic](http://www-cs-students.stanford.edu/~blynn/gitmagic/), a short, intuitive introduction to the model.
- MIT, [The Missing Semester: Version Control (Git)](https://missing.csail.mit.edu/2020/version-control/), a data-model-first lecture.
- Chris Beams, [How to Write a Git Commit Message](https://cbea.ms/git-commit/).
- `git help everyday`, git's own list of the commands you need most.
