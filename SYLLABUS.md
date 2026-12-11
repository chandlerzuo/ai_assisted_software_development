# Syllabus

**Format:** Two semesters, 14 weeks each. Each module takes about one week: two 75-minute lectures/discussions plus one 2-hour lab, and roughly 6–8 hours of independent work.

**Primary languages for reading:** Python (main), TypeScript/JavaScript (used for web software), SQL (for asking databases questions), and shell (typed commands in a terminal window). Students learn to *read* these; AI systems do most of the writing.

**New vocabulary:** you need no prior computer science. Each technical term is explained where it first appears, or taught in the module named beside it. The [glossary](resources/glossary.md) defines every term in plain language.

## About the author

I am an AI researcher with 10+ years of industry experience across Meta and Amazon. My work spans recommendation systems, large language models, natural language processing, and algorithm design for hardware accelerators. I hold a Ph.D. in Statistics and an M.S. in Computer Sciences, both from the University of Wisconsin-Madison. [LinkedIn](https://www.linkedin.com/in/chandler-zuo/).

## Learning outcomes

By the end of the course, students can:

1. **Specify:** write requirements, acceptance criteria (testable conditions for "done"), and interface contracts (exact rules for how two pieces of software talk) precise enough for an AI system (or a teammate) to implement correctly.
2. **Delegate:** break work into well-scoped tasks, give AI systems the right context (the information the model can see), and run agentic coding tools (AI tools that act on their own in a loop) safely.
3. **Read and review:** trace program execution, review diffs (the lines a change adds and removes) for correctness, security, performance, and maintainability, and give actionable feedback.
4. **Verify:** design test suites (unit tests of small pieces, integration tests of pieces together, property-based tests of general rules, load tests of heavy traffic), judge test quality, and use measurement to settle performance questions.
5. **Reason about cost:** analyze time and space complexity (how running time and memory grow with input size) and choose appropriate data structures (ways of organizing data) and algorithms (step-by-step methods).
6. **Understand the machine:** explain processes (running programs), memory, concurrency (simultaneous tasks), file systems, and networks well enough to diagnose real problems.
7. **Design:** apply modular and object-oriented design (splitting code into parts, and bundling data with its operations), model data, design APIs (the menus of requests a program offers to other programs), and produce system designs with explicit trade-offs.
8. **Operate:** use git (version control), CI/CD (automatic testing and releasing), containers (packaged, isolated programs), logging, metrics, and alerts; debug production issues (problems in the live system); and write blameless postmortems (written reviews of an outage that look at the system, not at blaming people).
9. **Act responsibly:** recognize security, privacy, licensing, and ethical risks in AI-generated software.

## Schedule

### Semester 1

| Week | Module | Lab focus | Due |
|---|---|---|---|
| 1 | 00 The AI-assisted engineer | Install a local model (an AI that runs on your own computer) and agent; first AI-built program; find its bug | |
| 2 | 01 Reading programs | Predict-then-run tracing drills (work out by hand what the code will do, then run it); ask the AI to explain, then verify | |
| 3 | 02 Specifications | Same vague prompt vs. precise spec; measure the difference | |
| 4 | 03 How LLMs write code | Provoke hallucinations (confident invented facts), nondeterminism (different answers each run), context loss (the model forgetting earlier instructions) | |
| 5 | 04 Tools of the trade | Shell, git, virtual environments (a private set of installed libraries per project), dependency pinning (fixing exact library versions) | |
| 6 | 05 Testing fundamentals | Boundary/equivalence tests (checking edges of valid input, and one example per group of similar inputs); mutation testing (planting small bugs to see whether the tests catch them) of AI-written tests | Quiz 1 |
| 7 | 06 Cost models & complexity | Benchmark (measure the speed of) three AI implementations; plot growth curves | P1 out |
| 8 | 07 Core data structures | Choose data structures for scenarios; catch wrong choices in AI code | |
| 9 | 08 Algorithms in practice | Invariants (facts that must always hold) and correctness arguments; property-based tests | **P1 due** |
| 10 | 09 How computers execute programs | Floating point (approximate decimal numbers), integer overflow (numbers exceeding their storage size), memory layout experiments | Midterm |
| 11 | 10 Operating systems | Processes, signals (messages the operating system sends to programs), file permissions, resource limits | |
| 12 | 11 Concurrency | Reproduce and fix race conditions (bugs that depend on timing) the AI introduced | |
| 13 | 12 Networking & the web | Inspect HTTP (the web's request/response language) with curl (a command-line tool for sending web requests); build and break a tiny API | P2 out |
| 14 | Review and P2 design reviews | Peer and staff review of P2 design drafts | P2 design doc (first draft) |

### Semester 2

| Week | Module | Lab focus | Due |
|---|---|---|---|
| 1 | 13 Code quality & modularity | Refactor (reorganize without changing behavior) an AI-generated "big ball of mud" (tangled, structureless code) with tests as a safety net | |
| 2 | 14 Object-oriented & functional design | Design interfaces (the visible operations of a component) first, then delegate implementation | |
| 3 | 15 Data modeling & databases | Schema design (the structure of tables), indexes (lookup shortcuts), `EXPLAIN` (a command showing how a database runs a query), transaction isolation anomalies (surprises when simultaneous changes interfere) | |
| 4 | 16 API design & contracts | Versioning, idempotency keys (labels that make a repeated request safe), error contracts; contract tests (checks that a service keeps its promised interface) | **P2 due** (with revised design doc) |
| 5 | 17 Code review | Review pull requests (proposed changes) with deliberately planted defects; calibrate against an answer key | Quiz 2 |
| 6 | 18 Security | Threat-model (list what could go wrong in) P2; exploit and fix injection, authentication, and prompt-injection bugs | |
| 7 | 19 Reliability & observability | Add logs/metrics/traces (records of events, measurements, and a request's path); define SLOs (reliability targets); timeouts and retries | |
| 8 | 20 Delivery: CI/CD & deployment | CI pipeline (automatic build-and-test steps), containers, canary (release to a few users first) and rollback (return to the previous version) | |
| 9 | 21 Test strategy at scale | Integration, contract, load tests; quarantining flaky tests (tests that sometimes fail for no reason) | P3 out; team proposal. Pre-read Modules 23–25. |
| 10 | 22 Debugging & legacy code | Debug an unfamiliar codebase with AI help; git bisect (a git command that finds which change introduced a bug) | P3 design doc (first draft) |
| 11 | 23 System design fundamentals | Caching (keeping fast copies), load balancing (spreading requests across servers), replication (copies of data on several machines) exercises | |
| 12 | 24 Distributed systems patterns | Queues (lines of waiting work), idempotent consumers (workers that are safe to run twice on the same job), failure injection (deliberately breaking things) | P3 feature-complete; revised design doc |
| 13 | 25 Design documents & estimation · 26 AI components inside software | Back-of-envelope estimation (rough arithmetic about scale); build an eval (a repeatable quality test) for an LLM feature | P3 incident drill (staff-run); postmortem draft |
| 14 | 27 Professional practice | Capstone demos and postmortems | **P3 due**, Final |

### Toolkit track

Toolkit modules teach the tools engineers use every day. Each is a 90-minute workshop taught in the lab session of the week shown, plus 2–3 hours of practice exercises. Each builds on the main module taught that week.

| Toolkit module | Week | Focus |
|---|---|---|
| [T4 Editor, language server & debugger](toolkit/T4-editor-and-debugger/) | Sem 1, week 2 | Navigating code, refactoring tools, breakpoints and stepping (pausing a running program to inspect it), AI assistants inside the editor |
| [T1 Git foundations](toolkit/T1-git-foundations/) | Sem 1, week 5 | Commits (saved snapshots of a project), everyday commands, branching (parallel lines of work), merging, resolving conflicts |
| [T2 Git collaboration](toolkit/T2-git-collaboration/) | Sem 1, week 6 | Remotes (copies hosted online), pull requests, rebase vs. merge, protected branches, the `gh` command-line tool, one branch per AI agent |
| [T5 Command-line power tools](toolkit/T5-command-line-power-tools/) | Sem 1, week 8 | Text-mode tools for searching, reshaping data, calling web services, and automating tasks: `rg`, `find`, `jq`, `curl`, `ssh`, `tmux`, `make`, small shell scripts |
| [T3 Git recovery & power tools](toolkit/T3-git-recovery-and-power-tools/) | Sem 1, week 11 | Undoing mistakes and advanced git: reset / revert / reflog, rewriting history, bisect, blame, stash, worktrees, hooks, secrets in history |
| [T6 Containers & dev environments](toolkit/T6-containers-and-dev-environments/) | Sem 1, week 13 | Containers: Docker, Compose, dev containers, reproducible setups |
| [T7 Team & operations tools](toolkit/T7-team-and-operations-tools/) | Sem 2, week 8 | Issue trackers, docs, CI dashboards, log/metric/trace viewers, incident channels |

From week 6 on, every lab and project is submitted as a git repository (a project folder with its full change history) with a meaningful history. From P1 on, work lands through pull requests that someone reviewed. Git hygiene (small commits, clear commit messages, sensible use of branches) is part of every project rubric.

## Assessment

| Component | Weight | Notes |
|---|---|---|
| Weekly labs | 20% | Graded on the *lab report*: what you asked, what the AI produced, what you verified, what was wrong. Includes toolkit exercises. |
| Module exercises | 10% | Reading, review, and design exercises, mostly done without AI. |
| Quizzes (2) | 10% | Closed-AI. Tracing, complexity, spotting defects in short snippets. |
| Midterm | 10% | Closed-AI. Semester 1 concepts. |
| P1 | 10% | Individual. |
| P2 | 15% | Individual or pairs. |
| P3 | 15% | Teams of 3–4. |
| Final | 10% | Two parts: a closed-AI concept exam, and an open-AI practical in which students must specify, delegate, review, and fix a feature under time pressure. |

### Closed-AI vs. open-AI assessments

Students need to be able to judge AI output, which means they need knowledge that doesn't come from the AI. **Closed-AI** assessments (quizzes, midterm, part of the final) check that knowledge directly. **Open-AI** assessments (labs, projects, the practical final) check the full workflow. Both matter. ("Open-AI" here means AI tools are allowed; it does not refer to any company.)

## Policies

**AI use.** AI use is expected on labs and projects and is part of what's graded. You must:

- Keep an **AI log** for each lab and project: key prompts, notable outputs, and your verification steps. Logs may be summarized; they don't need to be complete transcripts.
- Take responsibility for every line you submit. "The AI wrote it" never excuses a bug, a security hole, or a license violation.
- Never paste secrets (passwords, access keys, and similar credentials), or other people's private data into any AI tool.

**Collaboration.** Discussion is encouraged. Submitted analysis, reviews, and lab reports must be your own.

**Hardware equity.** Students without capable hardware can use lab machines or the hosted open-weight options listed in [setup/](setup/). No lab requires a paid service.

## Sequencing notes

Projects start before every module they draw on has been taught, so students practice designing with incomplete knowledge and then revising, as engineers do at work.

- **P1** runs alongside Modules 06–08, and its milestones are staged to match.
- **P2's design doc** is a first draft written before databases (15) and API design (16). It is revised and resubmitted with the final P2.
- **P3's design doc** is a first draft in week 10. Students pre-read Modules 23–25 in week 9, and revise the doc after 23–24 are taught.
- **Instructor prep:** P1 needs staff-provided corpora with known expected rankings and a benchmark script. The P3 incident drill needs prepared faults. See the project READMEs.

## Weekly rhythm (suggested)

1. **Lecture 1:** concepts and mental models.
2. **Lecture 2:** case studies, AI failure modes, and live review of AI output.
3. **Lab:** guided hands-on work with local models; produce a lab report.
4. **Independent work:** exercises, readings, project milestones.
