# Toolkit T2: Git Collaboration

> **Slides:** [lecture deck](../../slides/T2-git-collaboration/index.html), with animated push, fetch, and rebase and real two-developer demos
> **Replaces / compresses:** Team workflow and code-review mechanics from a software engineering course, plus what engineers usually learn in their first month on a team.
> **Time:** 90-minute workshop (Semester 1, week 6 lab) plus 2–3 hours of practice
> **Prerequisites:** [T1 Git foundations](../T1-git-foundations/)

## Why this matters

Software is a team sport, and git is how the team passes the ball. On your first day at a company you'll clone a repository hundreds of engineers push to, open a pull request, get review comments, update your branch because `main` moved, and resolve a conflict with someone you've never met. None of that is hard once you can picture what's happening: **several copies of the same commit graph, kept in sync by moving commits and labels between them.**

AI makes collaboration hygiene more important, not less. Agents produce changes faster than people can review them, so the pull request becomes the main checkpoint where a human decides what enters the shared history. An agent with push access can also do real damage in seconds. `git push --force` to a shared branch can erase a teammate's work from the server, and a secret pushed to a public remote is compromised within minutes, because bots scan for keys continuously.

P1 starts next week, and from P1 on every project change lands through a reviewed pull request. This workshop is the operating manual.

**Key terms from T1, in one line each** (a refresher; T2 builds on them):

- **Repository:** a project folder plus its full recorded history, stored in a hidden `.git` folder.
- **Commit:** one saved snapshot of the project, with a message, an author, and a unique ID called a **hash** (a long string like `3dd30fd`, computed from the commit's contents).
- **Branch:** a movable label pointing at one commit. `main` is the conventional name of the primary branch.
- **HEAD:** the label saying which commit or branch you are currently on.
- **Working tree:** the actual files you see and edit. **Staging area:** the waiting room where `git add` puts changes before `git commit` records them.
- **Diff:** the line-by-line difference between two versions.
- **Merge:** combine two lines of work. A **conflict** is when both changed the same lines and git needs a human to choose.

New in T2: **remote** (another copy of the repository, usually on a server), **pull request**, **CI**, **fork**, and **protected branch**, each defined where it first appears below.

## Learning objectives

After this workshop, students can:

- **Explain** remotes, remote-tracking branches (`origin/main`), and upstream tracking, and predict what `fetch`, `pull`, and `push` change.
- **Recover** from a rejected push by fetching and then merging or rebasing.
- **Run** the feature-branch / pull-request workflow end to end, offline with a bare repository or online with GitHub.
- **Choose** between merge and rebase, and apply the golden rule: never rewrite history others have.
- **Clean up** a branch with interactive rebase before review.
- **Use** `--force-with-lease` instead of `--force`, and explain the difference.
- **Describe** protected branches, required checks, and trunk-based development.
- **Isolate** AI-agent work so each agent task becomes one reviewable pull request.

## Core concepts

### 1. Remotes are other copies of the graph

A **remote** is a named address (a URL, or just a folder path) for another copy of the repository, stored on GitHub (a website that hosts git repositories), a company server, or just another folder. A **ref** is git's general word for a label such as a branch name that points at a commit. `git clone` (download a full copy of a repository) creates a remote called `origin` and records where it came from.

```
           your laptop                                   origin (e.g. GitHub)
 main ─────────────► C3                                  main ──► C4
 origin/main ──────► C2   ◄── last time you fetched, origin's main was here
```

- **`origin/main`** is a *remote-tracking branch*: your local memory of where `main` was on `origin` the last time you talked to it. It only moves when you `fetch`, `pull`, or `push`.
- **Upstream tracking** links your local `main` to `origin/main`, so `git status` can say `ahead 1, behind 1` and a plain `git push` knows where to go. Set it with `git push -u origin <branch>` the first time.
- *Ahead* means you have commits the remote lacks; *behind* means the remote has commits you lack.
- `git branch -vv` shows each branch's upstream and ahead/behind counts.

### 2. Fetch, pull, push

| Command | What it does | Changes your files? |
|---|---|---|
| `git fetch` | Downloads new commits and updates `origin/*` refs | No. Always safe. |
| `git pull` | `fetch` and then integrate `origin/<branch>` into your branch (merge by default, or rebase with `--rebase`) | Yes |
| `git push` | Uploads your commits and asks the remote to move its branch to your commit | No, only the remote |

A push only succeeds if it's a **fast-forward** for the remote: the remote's current commit must be an *ancestor* of yours (reachable by walking backward through your history), so the remote's branch label just slides forward and no commit is lost. If a teammate pushed first, your push is **rejected**:

```
 ! [rejected]        main -> main (fetch first)
```

Nothing is broken. Fetch, integrate their work (merge or rebase), run the tests, and push again.

Prefer `git fetch` and then a deliberate `git merge` or `git rebase` over a blind `git pull`, at least while learning. You see what arrived before it touches your files. Many teams set `git config pull.rebase true` to keep history linear.

### 3. A local bare repository as "GitHub"

A **bare** repository has history but no working tree (no editable files, only the recorded history), which is exactly what a server holds. You can simulate a team on one laptop. (`git init` creates a new repository; `-b main` names its first branch `main`.)

```bash
git init --bare -b main origin.git     # the "server"
git clone origin.git alice             # developer 1
git clone origin.git bob               # developer 2
```

Every lab in this workshop uses this setup, so you need no account and no network. When you're ready for real GitHub, see §9.

### 4. The feature-branch / pull-request workflow

```
1. git switch main && git pull                      start from the latest main
2. git switch -c feat/minutes-only                  one branch per change
3. …edit, test, commit (small commits)…
4. git push -u origin feat/minutes-only             publish the branch
5. open a pull request (PR): feat/minutes-only → main
6. CI runs; reviewers comment; you push fixes to the same branch
   (CI, continuous integration: a server that automatically runs the tests on every push)
7. approved + green → merge (merge commit, squash, or rebase-merge)
8. delete the branch; everyone pulls main
```

A **pull request** (GitLab calls it a *merge request*) is not a git feature. It's a hosting-platform page that shows the diff between two branches, runs automated checks, and collects review. Module 17 covers *how* to review; this workshop covers the mechanics.

A **hosting platform** (GitHub, GitLab, Gitea, Bitbucket) is a website that stores remotes and adds team features such as pull requests on top of git. A **reviewer** is a teammate who reads your diff and approves it or asks for changes.

**Merge strategies on the platform:**

| Strategy | Result on main | Good for |
|---|---|---|
| Merge commit | Branch commits plus a merge commit | Preserving exactly what happened |
| Squash and merge | One new commit containing the whole PR | Messy branch history; one PR equals one change |
| Rebase and merge | Branch commits replayed onto main, linear | Clean, already-atomic commits |

### 5. Rebase vs. merge

Both integrate changes. They differ in the history they leave behind.

- **Merge** adds a merge commit with two parents. History shows the fork and the join, and no existing commit changes.
- **Rebase** *replays* your commits on top of the new base, one at a time, creating **new commits with new hashes**. History becomes a straight line, as if you had started from the latest `main`.

```
before:   A ── B ── D  (origin/main)          after rebase:  A ── B ── D ── C'  (main)
               \                                                   
                C  (main, yours)                (C is replaced by C': same change, new hash, new parent)
```

**The golden rule: never rebase commits that other people already have.** If you rebase commits you've pushed to a shared branch, everyone who pulled the old ones now has a diverged copy. Rebasing your own unpushed work, or a feature branch only you use, is fine and common.

A commit's hash is computed from its contents *and its parent*, so a new parent means a new hash. That is why replayed commits get new IDs.

**Conflicts during a rebase** are resolved one commit at a time: fix the file, `git add` it, then `git rebase --continue`. Use `git rebase --abort` to give up. Note that during a rebase, "ours" is the branch you're rebasing *onto* and "theirs" is your own commit being replayed. That's the opposite of a merge, and it confuses everyone once.

### 6. Interactive rebase: clean up before review

Reviewers don't want to read `wip`, `fix typo`, and `actually fix it`. Before opening a PR, rewrite your **own, unshared** commits:

```bash
git rebase -i main
```

Git opens a todo list in your text editor (`-i` means interactive; `main` means "the commits since `main`"). Each line is a commit and a verb, and git runs the list top to bottom:

```
pick 3dd30fd Parse hours
pick a99594d wip
pick 7111c08 fix typo
```

Change the verbs: `squash` (`s`) folds a commit into the previous one and combines the messages; `fixup` (`f`) does the same but discards the message; `reword` (`r`) edits a message; `drop` (`d`) deletes a commit; and reordering the lines reorders the commits. Save and close, and git replays the list. The result is one or a few atomic commits, ready for review.

### 7. Keeping a branch up to date, and force-pushing safely

If `main` moves while your PR is open, update your branch with `git fetch && git rebase origin/main`, or merge `origin/main` into it if your team prefers. A rebased branch has new hashes, so the remote's copy of your branch is no longer an ancestor of yours. The push isn't a fast-forward anymore and must be *forced* (told to overwrite).

- **`git push --force`** says "make the remote branch equal mine, whatever is there now." If a teammate pushed a commit to your branch since you last fetched, it's **silently overwritten**. Their commit vanishes from the server.
- **`git push --force-with-lease`** says "overwrite only if the remote is still where I last saw it." If someone pushed in the meantime, the push is rejected with `(stale info)`. Then you fetch, look at what they added, incorporate it (e.g. `git cherry-pick <their commit>`), and push with the lease again.

Make `--force-with-lease` the only kind of force-push you use. Never force-push `main`.

### 8. Branching models, protection, and signing

- **Trunk-based development:** short-lived branches (hours to a couple of days) merged into `main` frequently, with incomplete features hidden behind flags (switches in the code that turn a feature on or off; Module 20). Most high-performing teams work this way.
- **Long-lived branches** (e.g. a `develop` branch, or a feature branch that runs for months) lead to painful merges and integration surprises. Avoid them unless you have a strong reason, such as maintaining an old release.
- **Protected branches:** hosting settings that forbid direct pushes and force-pushes to `main`, and require pull requests, approving reviews, and passing **required status checks** (the automatic CI tests described above) before merging. These are the guardrails that make it safe to give an agent push access to feature branches.
- **Commit signing** (`git commit -S` with GPG, SSH, or Sigstore keys) cryptographically proves who made a commit (a secret key makes a signature only you can produce; GPG, SSH, and Sigstore are kinds of keys and signing tools). Author names are just text anyone can set, so some organizations require signed commits on protected branches.

### 9. Using real GitHub (optional)

When you're ready for a real remote:

`gh` is GitHub's official command-line program (CLI, a tool you run by typing commands); a *private* repository is visible only to people you invite.

```bash
gh auth login                       # once; log in to GitHub
gh repo create my-practice --private --source=. --push
gh pr create --fill                 # open a PR from the current branch
gh pr view --web                    # look at it in the browser
gh pr checks                        # CI status
gh pr merge --squash --delete-branch
```

Keep practice repositories **private**, and never push anything containing secrets.

### 10. Collaborating with AI agents through git

| Practice | Why |
|---|---|
| **One branch per agent task**, named `ai/<task>` | Each task becomes one PR, reviewed and merged or deleted on its own |
| **Agents push only to their own branches; `main` is protected** | A runaway agent can't damage shared history |
| **Small PRs** (ideally under ~400 changed lines) | Review quality drops sharply on huge diffs (Module 17) |
| **Several agents in parallel → `git worktree`** (an extra working folder tied to the same repository) | `git worktree add ../agent-days -b ai/days main` gives each agent its own folder and branch from one repository (T3 goes deeper) |
| **Never give an agent credentials that can push to `main` or force-push** | Least privilege: guardrails beat good intentions |
| **Review the PR diff, not the agent's summary** | The summary describes what it meant to do; the diff is what it did |

## What we skip (and why)

- **Forking workflows for open source.** (A *fork* is your own server-side copy of someone else's repository, used when you can't push to theirs.) These are similar mechanics with an extra remote (`upstream`); you'll pick them up quickly once you contribute to open source.
- **Submodules and subtrees.** They're specialized, and most teams avoid them.
- **Git LFS (large files).** Useful for media and data, but rarely needed at entry level.
- **Git flow and release-branch models in detail.** Trunk-based development is the default to learn first.
- **Undo, reflog, bisect, worktrees in depth, and history scrubbing.** These are covered in [T3](../T3-git-recovery-and-power-tools/).

## How AI gets this wrong

| Failure | What it looks like | Detect / prevent |
|---|---|---|
| **`git push --force` as the fix for a rejected push** | The teammate's commits vanish from the server | Forbid force-push to shared branches; use `--force-with-lease`; protect `main` |
| **Pushing secrets** | `.env` or a token committed and pushed, now on the server | Pre-push review of `git log -p origin/main..HEAD`; secret scanning (T3, Module 18); rotate immediately |
| **Giant unreviewable PRs** | One PR with 3,000 lines across 40 files | Scope agent tasks small; split by concern; reviewers should ask for a split |
| **Conflicts "resolved" by deleting the other side** | During a rebase the agent keeps its own version and drops the upstream change, and the build passes | Read the upstream commit (`git show <hash>`); check that both behaviours survive; run all the tests |
| **Rebasing shared branches** | The agent "tidies" `main` or a teammate's branch with `rebase -i` and force-pushes | Golden rule; branch protection |
| **Blind `git pull` into a dirty tree** | Unexpected merge commits, or conflicts mixed with uncommitted edits | Commit or stash first (`git stash` shelves uncommitted edits temporarily); `fetch`, inspect, then integrate |
| **Committing directly to `main`** | Agent work skips review entirely | Protected branches; one branch per task |
| **Confident but wrong platform commands** | Invented `gh` flags or outdated UI steps | `gh <cmd> --help`; try them in a private practice repo |

## Labs

All labs run offline with the scripts in [`lab/`](lab/). `make_two_devs_scenario.sh` creates `origin.git` (the "server"), `alice/` (you), and `bob/` (your teammate). `teammate.sh` makes Bob push more work so you can practise alone. Run them from a terminal (the text window where you type commands; T5 covers it fully) outside any existing repository, e.g. under `~/git-practice/`. `~` means your home folder, `cd` changes folder, and `&&` runs the next command only if the previous one succeeded. In the steps below, `$LAB` means this `lab/` folder: `export LAB=/path/to/course/toolkit/T2-git-collaboration/lab`.

### Lab T2.1: Rejected push, fetch, integrate (25 min)

- **Goal:** Understand ahead/behind, and recover from a rejected push both ways.
- **Setup:** `$LAB/make_two_devs_scenario.sh ~/git-practice/team`
- **Steps:**
  1. `cd ~/git-practice/team/alice && git status -sb && git branch -vv`. (`-s` is short output, `-b` adds branch info.) What does `[ahead 1]` mean?
  2. `git push`. Read the rejection message and explain it in one sentence.
  3. `git fetch`, then `git status -sb` and `git log --oneline --graph --all` (one line per commit, drawn as a graph, across all branches). Draw the graph, including `origin/main`.
  4. Integrate with `git pull --rebase`. Compare your commit's hash before and after. Why did it change?
  5. Push. Then in `bob/`, run `git pull` and confirm Bob sees your commit.
  6. Run `$LAB/teammate.sh ~/git-practice/team clean`, make another commit in `alice/`, and this time integrate with a merge (`git pull --no-rebase`). Compare the two shapes of history.
- **Deliverable:** Both graphs, and a short note on when you'd choose each approach.

### Lab T2.2: Clean branch, review, safe force-push (35 min)

- **Goal:** Prepare a branch for review and update it safely.
- **Steps:**
  1. In `alice/`: `git switch feature/minutes-only && git log --oneline main..HEAD`. You'll see three commits, two of them junk.
  2. `git rebase -i main`: keep the first commit as `pick` and mark `wip` and `fix` as `fixup`. Confirm `git log` shows a single commit and that the tests pass.
  3. `git push -u origin feature/minutes-only`. Write the PR description you'd submit: what, why, how tested.
  4. Run `$LAB/teammate.sh ~/git-practice/team branch`. Bob pushes a commit to your branch.
  5. Amend your commit message (`git commit --amend` rewrites your latest commit), then try `git push --force-with-lease`. It should be rejected. Explain why.
  6. `git fetch`, then `git log --oneline HEAD..origin/feature/minutes-only --author=Bob` to find Bob's commit. `git cherry-pick` it (copy one commit onto your branch as a new commit), run the tests, and push with `--force-with-lease`. Confirm Bob's test is on the server.
  7. Thought experiment, or try it in a fresh scenario: what would plain `--force` have done in step 5?
- **Deliverable:** Your PR description, the rejected-push output, and the final `git log origin/feature/minutes-only`.

### Lab T2.3: Conflict with someone else's push, plus an agent on its own branch (30 min)

- **Goal:** Resolve a rebase conflict correctly, then run an AI task through the PR workflow.
- **Steps:**
  1. In `alice/` on `main`: `$LAB/teammate.sh ~/git-practice/team conflict`. Then edit the same docstring line in `duration.py` your own way, commit, and push. It's rejected.
  2. `git pull --rebase`. Resolve the conflict so that the final docstring keeps the information from **both** versions. `git add`, then `git rebase --continue`, then push.
  3. Ask an AI assistant to resolve the same conflict (recreate it with a new scenario directory). Did it keep both pieces of information, or silently pick one side?
  4. Create a worktree for an agent: `git worktree add ../agent-days -b ai/days main`. Run your coding agent (an AI program that edits files and runs commands for you, e.g. Aider with a local model) *inside `../agent-days`* with the task "add support for a `d` (days) unit with tests."
  5. Review its commits with `git log -p main..ai/days`, push the branch, and write review comments as if on a PR. Merge it only if you'd approve it.
- **Deliverable:** Your resolution and the AI's, your review comments, and `git log --oneline --graph --all`.

## Review checklist

Before you push or open a PR:

- [ ] `git fetch` first. Is my branch based on the current `origin/main`?
- [ ] `git log --oneline origin/main..HEAD`: is every commit atomic, with a good message? No `wip`?
- [ ] `git diff origin/main...HEAD` (your branch's changes since it split from main): is this the change I intend to propose, with no stray files and no secrets?
- [ ] Tests pass after integrating the latest `main`
- [ ] PR is small and single-purpose; the description says what, why, and how it was tested
- [ ] Force-pushing? Only my own branch, and only with `--force-with-lease`
- [ ] After a conflict: both sides' intent survived, and I checked against the upstream commit

## Exercises

1. Your `git status -sb` says `## main...origin/main [ahead 2, behind 3]`. Draw the graph. What happens if you `git push` now?
2. What's the difference between `main`, `origin/main`, and `main` *on the origin server*? Which ones does `git fetch` change?
3. You rebased your feature branch onto the latest `main`. Why does `git push` now fail, and what's the safe way to push?
4. A teammate rebased `main` and force-pushed. You have local commits on top of the old `main`. Describe what you see on your next `git fetch`, and how you'd recover. (Hint: `git rebase --onto`, or ask for help. And this is why the golden rule exists.)
5. Write the `git rebase -i` todo list that turns `A: Add parser`, `B: wip`, `C: Add tests`, `D: fix test typo` into two commits, "Add parser" and "Add tests".
6. ★ Explain precisely why `--force-with-lease` protects you, and describe a scenario where it *doesn't*. (Hint: a background `git fetch`, for example from an editor, updates `origin/*` without you looking.)
7. Your team uses squash-and-merge (see §4). Does it matter if your PR branch has messy commits? What still matters?
8. ★ Design branch protection settings for P2's repository. Who can push where, which checks are required, and what can an AI agent do?

## Key takeaways

- Remotes are **other copies of the same graph**. `origin/main` is your *memory* of the server, updated by `fetch`.
- A rejected push means "integrate first," not "force it."
- **Merge** preserves history; **rebase** rewrites it into a line with **new hashes**. Never rebase what others have.
- Clean up your branch with `rebase -i` before review; reviewers read commits.
- `--force-with-lease`, never `--force`, and never on `main`.
- One task, one branch, one small PR, with protected `main` and required checks. That's how you let AI agents help without giving them the keys.

## Further reading

- Scott Chacon and Ben Straub, [*Pro Git*](https://git-scm.com/book/en/v2), chapters 3.5–3.6 (remote branches, rebasing) and 5 (distributed workflows).
- [Trunk Based Development](https://trunkbaseddevelopment.com/), on short-lived branches and why they work.
- GitHub Docs: [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) and [About pull requests](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests).
- `git help push`, especially the `--force-with-lease` section.
- Google Engineering Practices, [Small CLs](https://google.github.io/eng-practices/review/developer/small-cls.html).
