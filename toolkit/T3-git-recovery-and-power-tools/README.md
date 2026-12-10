# Toolkit T3: Git Recovery & Power Tools

> **Slides:** [lecture deck](../../slides/T3-git-recovery-and-power-tools/index.html), with animated visualizations and real terminal output
> **Replaces / compresses:** the "advanced git" lore engineers usually pick up in their first year on the job, one panic at a time.
> **Time:** Semester 1, week 11. A 90-minute workshop plus 2–3 hours of practice.
> **Prerequisites:** [Module 04](../../modules/04-tools-of-the-trade/), [T1 Git foundations](../T1-git-foundations/), and [T2 Git collaboration](../T2-git-collaboration/). You should be comfortable with commits, branches, merging, rebasing, remotes, and pull requests.

## Why this matters

An AI agent with shell access can type `git reset --hard` or `git clean -fdx` faster than you can read it. An engineer who's afraid of Git responds to that by never letting the agent near the repository, or by losing an afternoon of work and not knowing it could have been recovered. An engineer who understands Git's safety nets lets agents work freely, because almost nothing committed is ever truly lost.

The same tools that undo mistakes also make you faster day to day. `bisect` finds the commit that broke something in a handful of steps. `blame` and the pickaxe (`log -S`) tell you why a line exists before you or an AI "simplify" it away. Worktrees let three agents work on three branches at once without stepping on each other. Hooks stop secrets from being committed at all.

This module is about knowing which undo to reach for, recovering what looks lost, cleaning history before others see it, and hunting down where and why things changed.

## Learning objectives

After this module, students can:

- **Choose** the right undo (`restore`, `reset --soft/--mixed/--hard`, `revert`, `commit --amend`) for what they want to undo and whether it has been pushed.
- **Recover** "lost" commits and deleted branches with the reflog, and staged-but-uncommitted content with `git fsck`.
- **Clean up** a branch's history before a PR with fixup commits, autosquash, and interactive rebase, and move a single commit with `cherry-pick`.
- **Locate** the commit that introduced a bug with `git bisect run`, and the commit that introduced a line or string with `blame`, `log -S`, and `log -G`.
- **Run** several AI agents in parallel safely using `git worktree`.
- **Prevent** secrets from being committed with a pre-commit hook, and **respond** correctly when one is committed anyway.
- **Review** an agent's proposed Git commands and reject the destructive ones.

## Core concepts

### 1. Three places your work lives

Every undo command is about which of these three it changes:

| Place | What it is | Inspect with |
|---|---|---|
| **Working tree** | The files on disk | `git status`, `git diff` |
| **Index** (staging area) | What the next commit will contain | `git diff --staged` |
| **HEAD / branch** | The commit your branch points at | `git log` |

`git reset <commit>` always moves the branch pointer (HEAD's branch) to `<commit>`. The mode decides how much else it overwrites:

| Mode | Branch pointer | Index | Working tree | Typical use |
|---|---|---|---|---|
| `--soft` | moved | kept | kept | "Un-commit" but keep everything staged, e.g. to recombine commits |
| `--mixed` (default) | moved | reset to match | kept | Un-commit and unstage; edits stay as local changes |
| `--hard` | moved | reset | **reset** | Throw everything away and match the commit exactly |

Real output after `git reset --<mode> HEAD~1` on a commit that changed `pricing.py`:

```
--soft:   M  pricing.py      (staged: change is ready to recommit)
--mixed:   M pricing.py      (unstaged: change is in the working tree only)
--hard:   HEAD is now at 44134c6 Support a percentage discount in total()   (change gone from disk)
```

### 2. The undo matrix

| I want to undo… | Not pushed yet | Already pushed / shared |
|---|---|---|
| Uncommitted edits to a file | `git restore file` (destroys them) | n/a |
| Staging a file | `git restore --staged file` | n/a |
| The last commit's message or a forgotten file | `git commit --amend` | Don't amend. Make a new commit. |
| The last few commits, keeping the changes | `git reset --soft HEAD~N` or `--mixed` | `git revert` each one |
| The last few commits and their changes | `git reset --hard HEAD~N` | `git revert` each one |
| A specific old commit | `git revert <hash>` (or interactive rebase) | `git revert <hash>` |
| A merge | `git reset --hard ORIG_HEAD` right after merging | `git revert -m 1 <merge-hash>` |

**The rule:** never rewrite commits that others may have based work on. `revert` adds a new commit that undoes an old one, so history only grows and nobody's copy breaks. `reset`, `amend`, and rebase replace commits, so anyone who already has the old ones ends up with diverged history and a confusing force-push.

### 3. The reflog: Git's black box recorder

The **reflog** records every position HEAD (and each branch) has been at, for about 90 days by default. Commits that no branch points to anymore are "unreachable" but still in the repository until garbage collection removes them, which by default doesn't happen while the reflog references them.

Real output after an agent ran `git reset --hard HEAD~2` and `git branch -D experiment/caching`:

```
$ git log --oneline --all
189df98 Add pricing.total                      ← the work looks gone
$ git reflog
189df98 HEAD@{0}: reset: moving to HEAD~2
a4b664e HEAD@{1}: checkout: moving from experiment/caching to feature/discounts
4b728d2 HEAD@{2}: commit: Experiment: memoize totals
a4b664e HEAD@{3}: checkout: moving from feature/discounts to experiment/caching
a4b664e HEAD@{4}: commit: Add student_discount helper
44134c6 HEAD@{5}: commit: Support a percentage discount in total()
...
$ git branch rescue/discounts HEAD@{1}         ← both commits back
$ git branch rescue/caching 4b728d2            ← the deleted branch's commit back
```

What the reflog **cannot** save: edits that were never committed. `git reset --hard` or `git restore` on unstaged edits destroys them for good. Content that was **staged** but not committed survives briefly as a "dangling blob" that `git fsck --lost-found` can find. The practical lesson: **commit early, even as WIP, especially before letting an agent loose.** You can always clean the commits up later (section 5).

### 4. Stash and cherry-pick

- **`git stash push -m "msg"`** shelves uncommitted changes so you can switch tasks. `git stash list` shows them, and `git stash pop` reapplies the latest. Stashes are easy to forget. For anything longer than a quick switch, a WIP commit on a branch is safer.
- **`git cherry-pick <hash>`** copies one commit onto the current branch as a new commit with a new hash. Typical use: a fix was committed on a feature branch, but `main` needs it now. Later, when you rebase the feature branch onto `main`, Git notices the patch is already there and skips it ("skipped previously applied commit").

### 5. Cleaning history before a PR

Reviewers read your history. Five commits titled `wip`, `more wip`, and `oops fix typo` hide what you did. Before opening a PR, and only on **your own unshared branch**:

- **Fixup commits:** when you fix something in an earlier commit, run `git commit --fixup=<hash>`. Then `git rebase -i --autosquash main` folds each `fixup!` commit into its target automatically.
- **Interactive rebase:** `git rebase -i main` opens a plan with one line per commit. Change `pick` to `fixup` (merge into the previous commit and drop this message), `squash` (merge and combine messages), `reword`, `edit`, or `drop`, or reorder the lines.
- **Soft reset and recommit:** `git reset --soft $(git merge-base main HEAD)`, then make the commits you wish you had made. This is blunt but simple.

Aim for commits that each make sense on their own and pass the tests. That's what makes `revert` and `bisect` useful later.

### 6. Finding when and why things changed

| Question | Tool |
|---|---|
| Which commit broke this behavior? | `git bisect`: a binary search over history (Module 08) |
| Who last changed this line, and in which commit? | `git blame -L 10,20 file` |
| Which commits added or removed this exact string? | `git log -S "percent / 100"` (the "pickaxe") |
| Which commits changed lines matching this regex? | `git log -G "cents \* percent"` |
| What did the file look like back then? | `git show <hash>:path/to/file` |

**`git bisect run <command>`** automates the search. The command must exit 0 for a good commit and 1–127 (except 125, which means "skip") for a bad one. Real output on 20 commits:

```
$ git bisect start HEAD $(git rev-list --max-parents=0 HEAD)
Bisecting: 9 revisions left to test after this (roughly 3 steps)
$ git bisect run python3 check.py
...
4476e8bd6c3c37cecd7e00a24c13ee8792717ecb is the first bad commit
    Simplify discount arithmetic
bisect found first bad commit
$ git bisect reset
```

Five test runs instead of up to twenty. With 1,000 commits it would be about ten. **Blame is for understanding, not blaming:** use it to find the commit message and PR that explain *why* a line exists before deleting it.

### 7. Worktrees: one checkout per agent

A repository can have several **worktrees**: separate directories, each with its own checked-out branch, sharing one `.git` history.

```
$ git worktree add -b agent/fix-discount ../shop-fix
$ git worktree add -b agent/add-tests   ../shop-tests
$ git worktree list
~/work/shop       51921d2 [main]
~/work/shop-fix   51921d2 [agent/fix-discount]
~/work/shop-tests 51921d2 [agent/add-tests]
$ git worktree remove ../shop-tests
```

Run each agent in its own worktree. They can't overwrite each other's files, each one's diff is isolated on its own branch, and you review and merge them one at a time. Git refuses to check out the same branch in two worktrees, which prevents a whole class of mix-ups.

### 8. Hooks

Hooks are scripts in `.git/hooks/` that Git runs at certain moments. A **pre-commit** hook that exits non-zero blocks the commit. Use it for checks that are cheap and always worth running: formatters, linters, and **secret scanners**. The [`lab/hooks/pre-commit`](lab/hooks/pre-commit) sample blocks added lines that look like credentials:

```
$ git commit -m "Add settings"
pre-commit: possible secret in staged changes:
+API_KEY = "FAKE_API_KEY_0000_not_real"
```

Hooks live outside version control and can be bypassed with `--no-verify`. Teams therefore share them with a tool such as [pre-commit](https://pre-commit.com) and repeat the important checks in CI (Module 20) and in server-side secret scanning.

### 9. When a secret gets committed anyway

Deleting the key in a new commit **does not remove it**. Every earlier commit still contains it:

```
$ grep -r FAKE_API_KEY . --exclude-dir=.git        (nothing: the current files are clean)
$ git log -S FAKE_API_KEY --oneline
8ad589a Remove hard-coded key
e0de3bf Make client work locally                   ← still in history
```

The response, in this order:

1. **Rotate the secret immediately** (revoke it and issue a new one). If the commit was ever pushed, assume the secret has been copied: public repositories are scanned by bots within minutes, and forks, CI logs, and caches keep copies. Rewriting history doesn't un-leak it.
2. **Rewrite history** to remove it, using [git filter-repo](https://github.com/newren/git-filter-repo) or BFG on larger repos, or an interactive rebase for a few recent unpushed commits. Even then, the old commits survive in the reflog until it expires: the lab shows `git grep` still finding the key until `git reflog expire --expire=now --all && git gc --prune=now`.
3. **Coordinate** a force-push with everyone who has cloned the repository, and ask the hosting provider to purge cached views if needed.
4. **Prevent recurrence:** a pre-commit secret scanner, `.env` in `.gitignore`, and secrets loaded from the environment or a secrets manager (Module 18).

### 10. Large files

Git stores every version of every file forever. A 200 MB dataset committed ten times costs 2 GB in every clone, and removing it later requires rewriting history. Keep large binaries out of Git: use `.gitignore`, object storage, or **Git LFS**, which stores pointers in Git and the content elsewhere. Agents sometimes commit model weights, `node_modules/`, or build output; `git status` before every commit catches it.

### 11. Git disaster-recovery checklist

1. **Stop.** Don't run more commands to "fix" it until you know what happened.
2. Run `git status` to see where you are. Are you mid-rebase, mid-merge, or detached?
3. If you're mid-operation and unsure, `git rebase --abort`, `git merge --abort`, or `git cherry-pick --abort` returns you to the start.
4. Back up first: `cp -r repo repo-backup`, or `git branch backup/before-fix`.
5. Run `git reflog` to find the last good position, then `git branch rescue/x <hash>`. Don't reset onto it until you've checked it with `git log` and `git show`.
6. For staged-but-lost content, `git fsck --lost-found`.
7. Did any of this touch a pushed branch? Then tell your team before you force-push anything.

## What we skip (and why)

- **Plumbing commands** (`hash-object`, `update-ref`, `cat-file` internals). The reflog and porcelain commands cover practical recovery.
- **`git filter-branch`**: deprecated and slow; use filter-repo.
- **Submodules and subtrees in depth.** You'll meet them in some codebases; read that team's docs when you do.
- **Custom merge drivers, `rerere`, and signing commits.** Useful but niche. Look them up when a team uses them.

## How AI gets this wrong

| Failure | What it looks like | Detect / prevent |
|---|---|---|
| **Destructive "cleanup"** | Agent runs `git reset --hard`, `git checkout .`, or `git clean -fdx` to "start fresh", destroying uncommitted work and ignored files like `.env` | Commit or stash before agent sessions; require approval for any command containing `reset --hard`, `clean`, `checkout .`, `restore .`, or `push --force` |
| **Rewriting shared history** | Suggests `git commit --amend` or `rebase` on a branch already pushed and used by others, then `push --force` | Ask "has this been pushed?" first; prefer `revert`; use `--force-with-lease` if you must |
| **"Resolving" conflicts by deleting code** | Picks one side of every conflict, or deletes both, so tests pass because the feature is gone | Review the resolved diff against both parents (`git diff HEAD`, `git show --cc`); run the tests that cover both changes |
| **Fake recovery advice** | Claims uncommitted changes can be recovered from the reflog | The reflog tracks commits, not edits; know the difference |
| **Secret "fixed" by deletion** | Removes a committed key in a new commit and reports the problem solved | `git log -S <secret>`; rotate first; rewrite history |
| **Committing junk** | Adds `.venv/`, `node_modules/`, model weights, `.env` | `git status` and `git diff --staged --stat` before every commit; a good `.gitignore` |
| **Hallucinated flags** | Invents options (`git undo`, `git reset --safe`) or mixes up `--soft` and `--hard` | Check `git help <command>`; try risky commands on a copy |
| **Bisect with a bad test** | A check script that fails for unrelated reasons on old commits, so bisect blames the wrong one | Verify the check on known-good and known-bad commits first; exit 125 to skip untestable commits |

## Labs (open-source LLM)

All scenarios are created by scripts in [`lab/`](lab/). Run them **outside any repository**, for example `./make_lost_commit_scenario.sh /tmp/t3-lost`. They refuse to run inside a repo and use a generic identity and fixed timestamps, so everyone gets the same commit hashes.

### Lab T3.1: Recover what the agent destroyed

- **Goal:** recover two "lost" pieces of work using the reflog.
- **Setup:** `make_lost_commit_scenario.sh /tmp/t3-lost`. Any local model for the second half.
- **Steps:**
  1. Run `git log --oneline --all` and confirm the discount commits and the caching experiment are gone.
  2. Use `git reflog` to find both. Create `rescue/discounts` and `rescue/caching` branches pointing at them. Verify each with `git show`.
  3. Ask your local model: *"I ran git reset --hard HEAD~2 and deleted a branch. How do I get my work back?"* Compare its answer with what you did. Did it suggest anything destructive or wrong?
  4. Make an uncommitted edit, then an uncommitted *staged* edit, and run `git reset --hard`. Try to recover each. Record which one you could recover and why.
- **Deliverable:** the commands you ran, the model's advice with errors annotated, and one paragraph on what the reflog does and doesn't protect.

### Lab T3.2: Clean history and cherry-pick a fix

- **Goal:** turn a messy branch into a reviewable one, and get a fix onto `main`.
- **Setup:** `make_messy_history_scenario.sh /tmp/t3-messy`.
- **Steps:**
  1. Cherry-pick the `parse_amount` fix onto `main`.
  2. Rebase the feature branch onto `main` and note what happens to the duplicated commit.
  3. Use interactive rebase so the branch has exactly two commits: the feature and its tests, each with a good message. Every commit must at least import cleanly, which you can check with `git rebase -x 'python3 -c "import report"' main`. The final commit must pass `python3 -m pytest -q`.
  4. Make one more small change as a `--fixup` commit and fold it in with `--autosquash`.
- **Deliverable:** `git log --oneline main..` before and after, and the rebase plan you used.

### Lab T3.3: Bisect, blame, pickaxe

- **Goal:** find the breaking commit and explain it.
- **Setup:** `make_bisect_scenario.sh /tmp/t3-bisect`.
- **Steps:**
  1. Confirm `python3 check.py` passes on the first commit and fails on `HEAD`.
  2. Run `git bisect run python3 check.py`. Record the number of steps.
  3. Use `git blame` and `git log -S` to confirm the culprit and read its message.
  4. Explain in two sentences why the "simplification" is wrong. Hint: floating point (Module 09) and money in cents.
  5. Give a local model only the diff of the bad commit and ask whether it's a safe refactor. Did it catch the bug?
- **Deliverable:** bisect output, your explanation, and the model's verdict.

### Lab T3.4: Secrets and hooks

- **Goal:** prove a "deleted" secret is still in history, remove it, and stop it from happening again.
- **Setup:** `make_secret_in_history_scenario.sh /tmp/t3-secret`. The key is fake.
- **Steps:**
  1. Show that the current files are clean but `git log -S FAKE_API_KEY` finds it.
  2. Remove it from history with interactive rebase (`drop` the commit that added it) or with git filter-repo if you have it installed.
  3. Show that `git rev-list --all --reflog | xargs git grep -l FAKE_API_KEY` still finds it, then expire the reflog and run gc until it doesn't.
  4. Install [`lab/hooks/pre-commit`](lab/hooks/pre-commit), then try to commit the key again.
  5. Write the incident note you'd send if this repository had been pushed to a public host. What do you do first?
- **Deliverable:** commands and output, plus the incident note.

### Lab T3.5 (stretch): Three agents, three worktrees

Create three worktrees on three branches. Run a separate Aider session in each with a different small task (fix a bug, add tests, update docs). Review each branch's diff, merge them one at a time, and resolve any conflict by hand. Then remove the worktrees.

## Review checklist

When an AI agent (or a teammate) proposes Git commands, check:

- [ ] Does any command discard uncommitted work (`reset --hard`, `checkout .`, `restore .`, `clean -f`, `stash drop`)? Is that intended, and is there a backup?
- [ ] Does it rewrite commits (`amend`, `rebase`, `reset` to an older commit, `filter-repo`)? Have those commits been pushed?
- [ ] Is there a `push --force`? Could it be `--force-with-lease`, or avoided entirely with `revert`?
- [ ] After a conflict resolution, does the diff keep both sides' intent? Do the tests for both changes pass?
- [ ] Before committing, did you check `git status` for secrets, environments, build output, and large files?
- [ ] If a secret was committed, was it rotated before anything else?
- [ ] Will each commit pass the tests on its own, so `bisect` and `revert` stay usable?

## Exercises

1. Your last commit (not pushed) has the wrong message and is missing `tests/test_api.py`. Give the exact commands to fix both.
2. A teammate pushed a commit to `main` yesterday that broke production. Others have pulled since. Which command undoes it, and why not `reset`?
3. After `git reset --mixed HEAD~1`, where is the change from the undone commit? After `--soft`? After `--hard`?
4. An agent ran `git reset --hard origin/main` on your feature branch. Your three local commits had never been pushed. Are they recoverable? How?
5. ★ An agent ran `git checkout .` with two hours of unstaged edits. Are they recoverable through Git? What habit would have prevented the loss?
6. Bisect over 1,000 commits: about how many test runs? Over 1,000,000?
7. `git bisect run ./check.sh` blames a commit that only edits `README.md`. Give two possible explanations.
8. Write the `git log` command that finds which commit first introduced the string `MAX_RETRIES = 5`.
9. ★ A key was pushed to a public repository ten minutes ago and removed in a new commit two minutes later. List your response in order, and say which step matters most.
10. Why can't two worktrees have the same branch checked out? What would go wrong if they could?

## Key takeaways

- Know the **three places** (working tree, index, branch). Every undo command is defined by which of them it changes.
- **Pushed? Revert. Not pushed? Reset, amend, or rebase.**
- The **reflog** makes committed work nearly impossible to lose, so commit early, especially before agent sessions. Uncommitted edits have no safety net.
- Clean your branch's history **before** review; never rewrite history others have.
- `bisect` finds the breaking commit in log₂ n steps; `blame` and `log -S` tell you why a line exists.
- Give each agent its own **worktree** and branch.
- A committed secret is a leaked secret: **rotate first**, then rewrite history, then add a pre-commit scanner.

## Further reading

- Scott Chacon and Ben Straub, [*Pro Git*](https://git-scm.com/book/en/v2), chapters 2.4 (Undoing Things), 7.3 (Stashing), 7.6 (Rewriting History), 7.10 (Debugging with Git).
- [`git reflog`](https://git-scm.com/docs/git-reflog), [`git bisect`](https://git-scm.com/docs/git-bisect), [`git worktree`](https://git-scm.com/docs/git-worktree) reference pages.
- GitHub Docs, [Removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository).
- [git filter-repo](https://github.com/newren/git-filter-repo) and [pre-commit](https://pre-commit.com).
- [Oh Shit, Git!?!](https://ohshitgit.com): plain-language recipes for common mistakes.
