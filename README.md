# AI-Assisted Software Development

**Language:** English · [中文](zh/README.md) · [Español](es/README.md)

A two-semester course that takes students with **no programming experience** (but solid high-school math) to the level of an **entry-level software engineer at a big tech company**. Students learn to work the way software is increasingly built: **AI systems write most of the code, and humans supply the specification, judgment, review, and verification.**

> **New to all of this?** You don't need to know any computer science to start. Every technical term is explained where it first appears, or points to the module that teaches it. For quick look-ups, use the [glossary](resources/glossary.md).

**Read it online:** [course website](https://chandlerzuo.github.io/ai_assisted_software_development/) · [all slide decks](https://chandlerzuo.github.io/ai_assisted_software_development/slides/)

Graduates of this course are not expected to type code fluently from memory. They are expected to:

- Turn a vague request into a precise specification an AI system can implement.
- Read and review code critically, and spot when an AI's output is wrong, unsafe, slow, or unmaintainable.
- Design tests that actually catch bugs, and judge whether a test suite deserves trust.
- Choose appropriate data structures, algorithms, and architectures, and explain the trade-offs.
- Understand the machine underneath: processes (running programs), memory, concurrency (several things happening at once), networks, storage.
- Design small-to-medium systems that are reliable, secure, observable (you can tell what they are doing from their logs and measurements), and able to scale (keep working as use grows).
- Operate software across its whole life cycle: version control (recording the history of changes), CI/CD (automatic testing and releasing), deployment (putting software where users can run it), monitoring, and incident response (handling outages).

## About the author

I am an AI researcher with 10+ years of industry experience across Meta and Amazon. My work spans recommendation systems, large language models, natural language processing, and algorithm design for hardware accelerators. I hold a Ph.D. in Statistics and an M.S. in Computer Sciences, both from the University of Wisconsin-Madison. [LinkedIn](https://www.linkedin.com/in/chandler-zuo/).

## Why a new course?

Traditional CS curricula assume the bottleneck is *producing* code by hand. That assumption no longer holds. The bottleneck is now **knowing what to build, recognizing whether what was built is correct, and keeping it working in production.** This course refactors the core of a CS degree (intro programming, data structures and algorithms, computer systems, operating systems, networks, databases, software engineering, security, and system design) around that new bottleneck. (Terms like *data structure*, *algorithm*, and *operating system* are explained in the modules and in the [glossary](resources/glossary.md).) See [PHILOSOPHY.md](PHILOSOPHY.md) for what we keep, what we compress, and what we skip.

## Course map

| Semester | Unit | Modules |
|---|---|---|
| 1 | 0. Orientation | [00 The AI-assisted engineer](modules/00-the-ai-assisted-engineer/) |
| 1 | 1. Foundations | [01 Reading programs](modules/01-reading-programs/) · [02 Specifications](modules/02-specifications/) · [03 How LLMs write code](modules/03-how-llms-write-code/) · [04 Tools of the trade](modules/04-tools-of-the-trade/) · [05 Testing fundamentals](modules/05-testing-fundamentals/) |
| 1 | 2. Data structures & algorithms | [06 Cost models & complexity](modules/06-cost-models-and-complexity/) · [07 Core data structures](modules/07-core-data-structures/) · [08 Algorithms in practice](modules/08-algorithms-in-practice/) |
| 1 | 3. Computer systems | [09 How computers execute programs](modules/09-how-computers-execute-programs/) · [10 Operating systems](modules/10-operating-systems/) · [11 Concurrency](modules/11-concurrency/) · [12 Networking & the web](modules/12-networking-and-the-web/) |
| 2 | 4. Software design | [13 Code quality & modularity](modules/13-code-quality-and-modularity/) · [14 Object-oriented & functional design](modules/14-object-oriented-and-functional-design/) · [15 Data modeling & databases](modules/15-data-modeling-and-databases/) · [16 API design & contracts](modules/16-api-design-and-contracts/) · [17 Code review](modules/17-code-review/) |
| 2 | 5. Production engineering | [18 Security](modules/18-security/) · [19 Reliability & observability](modules/19-reliability-and-observability/) · [20 Delivery: CI/CD & deployment](modules/20-delivery-ci-cd-and-deployment/) · [21 Test strategy at scale](modules/21-test-strategy-at-scale/) · [22 Debugging & legacy code](modules/22-debugging-and-legacy-code/) |
| 2 | 6. System design | [23 System design fundamentals](modules/23-system-design-fundamentals/) · [24 Distributed systems patterns](modules/24-distributed-systems-patterns/) · [25 Design documents & estimation](modules/25-design-documents-and-estimation/) · [26 AI components inside software](modules/26-ai-components-inside-software/) · [27 Professional practice](modules/27-professional-practice/) |

**Toolkit track.** Short, hands-on modules on the tools engineers use every day. They run alongside the main sequence, during labs. Git gets three of them.

| Toolkit module | Week | Focus |
|---|---|---|
| [T4 Editor, language server & debugger](toolkit/T4-editor-and-debugger/) | Sem 1, week 2 | Navigating code, refactoring tools (restructuring code safely), breakpoints and stepping (pausing a program to inspect it), AI assistants inside the editor |
| [T1 Git foundations](toolkit/T1-git-foundations/) | Sem 1, week 5 | Git is the tool that records a project's history. Commits (saved snapshots), everyday commands, branching (parallel lines of work), merging, resolving conflicts |
| [T2 Git collaboration](toolkit/T2-git-collaboration/) | Sem 1, week 6 | Remotes (copies hosted online), pull requests (proposed changes for review), rebase vs. merge, protected branches, the `gh` command-line tool, one branch per AI agent |
| [T5 Command-line power tools](toolkit/T5-command-line-power-tools/) | Sem 1, week 8 | Text-mode tools for searching files, reshaping data, calling web services, and automating tasks: `rg`, `find`, `jq`, `curl`, `ssh`, `tmux`, `make`, small shell scripts |
| [T3 Git recovery & power tools](toolkit/T3-git-recovery-and-power-tools/) | Sem 1, week 11 | Undoing mistakes and advanced git: reset / revert / reflog, rewriting history, bisect, blame, stash, worktrees, hooks, secrets in history |
| [T6 Containers & dev environments](toolkit/T6-containers-and-dev-environments/) | Sem 1, week 13 | Containers (packaged, isolated programs): Docker, Compose, dev containers, reproducible setups |
| [T7 Team & operations tools](toolkit/T7-team-and-operations-tools/) | Sem 2, week 8 | Issue trackers, docs, CI (automated testing) dashboards, log/metric/trace viewers, incident channels |

**Projects**

| Project | When | What you build |
|---|---|---|
| [P1 Local search engine CLI](projects/p1-local-search-cli/) | Semester 1, weeks 7–9 | A command-line tool (a program you run by typing commands) that indexes and ranks a folder of documents. Covers specification, data structures, testing, and git. |
| [P2 Event ticketing service](projects/p2-ticketing-service/) | Semester 1 wk 13 – Semester 2 wk 4 | A web API (a program other programs talk to over the internet) with a database, authentication (checking who a user is), and correct behavior when many people book seats at once. |
| [P3 Capstone: a production-grade system](projects/p3-capstone/) | Semester 2, weeks 9–14 | Team project: design doc, scalable service with asynchronous workers (background programs that do work later), observability, load tests, failure injection (deliberately breaking things to check recovery), and a postmortem (a written review of an outage). |

Full week-by-week schedule and grading: [SYLLABUS.md](SYLLABUS.md).

## Slides

Every module has a lecture deck in [slides/](slides/): open [`slides/index.html`](slides/index.html) in a browser, offline, with no server needed. The decks use animated visualizations for abstract ideas: sorting and searching algorithms, code tracing with live variables, compilation (translating human-readable code into instructions a computer runs) step by step, concurrency interleavings (the different orders in which simultaneous tasks can run), network protocols (the agreed rules computers use to talk), caches (fast copies of data), replication (keeping copies on several machines), and queues (lines of waiting work). They also include terminal demos (typing commands into a text window) with real captured output and speaker notes for lecturing or recording.

## Hands-on with open-source models

Every module has labs you can complete with **open-weight LLMs** (large language models, the AI systems behind chat assistants, whose trained settings are published so anyone can download them) **running on your own machine** (via [Ollama](https://ollama.com) or llama.cpp), driven by open-source coding agents (AI tools that read, edit, and run code for you) such as [Aider](https://aider.chat), [Continue](https://continue.dev), or [OpenHands](https://github.com/All-Hands-AI/OpenHands). No paid API is required. Some labs work *better* with a small local model, because its mistakes are more frequent and more instructive. See [setup/](setup/).

## Repository layout

```
README.md            this file
SYLLABUS.md          schedule, grading, policies
PHILOSOPHY.md        design principles; mapping to traditional CS courses
setup/               installing local models and AI coding tools
modules/NN-*/        one directory per module (lesson, labs, exercises)
modules/TEMPLATE.md  the structure every module follows
toolkit/T*-*/        toolkit modules: git, editor/debugger, command line, containers, team tools
slides/              lecture decks (browser-based slide framework plus an animation library); see slides/AUTHORING.md
site/                static website generator; a GitHub Actions workflow (`.github/workflows/pages.yml`) builds it from `main` and publishes it to GitHub Pages (free web hosting from GitHub)
projects/            the three course projects with specs and rubrics
resources/           checklists, prompt patterns, glossary, rubrics
```

## Prerequisites

- High-school algebra, functions, basic probability, and logarithms/exponents.
- A laptop with 16 GB RAM is recommended; 8 GB works with smaller models. See [setup/](setup/) for options if your hardware is limited.
- No prior programming experience.

## License

© 2026 Chandler Zuo. All rights reserved. The materials are free to read and study, but **may not be copied, redistributed, modified, translated, or reused** (including for teaching, commercial purposes, or training machine-learning models) without written permission. See [LICENSE](LICENSE) for the full terms. Bundled third-party software (reveal.js, KaTeX) keeps its own MIT licenses.
