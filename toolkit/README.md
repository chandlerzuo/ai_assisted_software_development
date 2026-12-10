# Toolkit Track

Concepts make you a good engineer. Tools make you a productive one. These modules cover the tools professional engineers use every day, so you aren't left to pick them up through trial and error on your first job.

Each toolkit module is a **90-minute workshop** taught in that week's lab session, plus **2–3 hours of practice**. Each follows the same structure as the main modules ([TEMPLATE](../modules/TEMPLATE.md)) at a smaller scale, and has its own slide deck in [`slides/`](../slides/).

| Module | Week | You'll be able to |
|---|---|---|
| [T4 Editor, language server & debugger](T4-editor-and-debugger/) | Sem 1, week 2 | Jump to definitions, find usages, rename safely, set breakpoints, step through code, inspect state, and use the AI assistant in your editor without losing track of what changed |
| [T1 Git foundations](T1-git-foundations/) | Sem 1, week 5 | Explain the commit graph; commit, branch, merge, and resolve conflicts with confidence; write good commit messages |
| [T2 Git collaboration](T2-git-collaboration/) | Sem 1, week 6 | Work with remotes, open and review pull requests, choose between rebase and merge, keep a branch up to date, and isolate AI-agent work on branches |
| [T5 Command-line power tools](T5-command-line-power-tools/) | Sem 1, week 8 | Search code and logs fast, slice JSON, call APIs, work on remote machines, and automate repetitive steps |
| [T3 Git recovery & power tools](T3-git-recovery-and-power-tools/) | Sem 1, week 11 | Undo anything safely; recover "lost" work with the reflog; clean up history; find bugs with bisect and blame; run parallel agents in worktrees; keep secrets out of history |
| [T6 Containers & dev environments](T6-containers-and-dev-environments/) | Sem 1, week 13 | Build and run containers, compose a multi-service app locally, and make "works on my machine" reproducible |
| [T7 Team & operations tools](T7-team-and-operations-tools/) | Sem 2, week 8 | Work effectively in issue trackers, design docs, CI dashboards, log/metric/trace UIs, and incident channels |

**Why Git gets three modules:** every change you or an AI makes goes through it. Git is how you review AI output (`git diff`), undo it (`git reset`, `git revert`), isolate it (branches and worktrees), and collaborate on it (pull requests). An engineer who is uncomfortable with Git can't safely let an agent touch a repository.

All Git exercises work **offline**. A local bare repository stands in for GitHub, so no account is required. Instructions for using GitHub instead are included as an option.
