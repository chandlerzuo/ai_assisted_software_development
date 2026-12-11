# Course Projects

There are three projects. Each is done after the modules it builds on; terms you haven't met are explained in the project page or in the [glossary](../resources/glossary.md).

There are three projects. Each one is larger and closer to production than the last. In all three, **AI systems write most of the code, and you own the specification, the tests, the review, and the result.**

| Project | Size | When | Core modules | Weight |
|---|---|---|---|---|
| [P1 Local search engine CLI](p1-local-search-cli/) | Individual | Semester 1, weeks 7–9 | 02, 04, 05, 06, 07, 08 | 10% |
| [P2 Event ticketing service](p2-ticketing-service/) | Individual or pairs | Semester 1 wk 13 – Semester 2 wk 4 | 10, 11, 12, 13–16, 18 | 15% |
| [P3 Capstone: a production-grade system](p3-capstone/) | Teams of 3–4 | Semester 2, weeks 9–14 | 17–27 | 15% |

## Rules that apply to every project

1. **Spec first.** Before you ask an AI to write any implementation code, commit (save to your project's git history) a specification (`SPEC.md`, or a design doc for P2 and P3) with acceptance criteria (concrete, testable conditions for "done"). The AI may help you draft and critique it. You are responsible for every requirement in it.
2. **You own the tests.** You write the acceptance criteria and the test plan (the list of what will be checked), and you decide which test cases must exist. The AI may write test code, but you review every assertion (each statement in a test that says what must be true). A test you can't explain counts as no test.
3. **Review every diff.** No AI-generated change gets merged without your review. (A diff is the list of lines a change adds and removes.) Work on branches (separate lines of work in git) and merge through pull requests (proposed changes that someone reviews before they are combined into the main version), on GitHub or locally with a review note in the merge commit. Use the [code review checklist](../resources/code-review-checklist.md).
4. **Keep an AI log.** Record key prompts, notable outputs, what you verified, and what was wrong, in `AI_LOG.md` using the format in the [lab report template](../resources/lab-report-template.md). Summaries are fine; full transcripts aren't required.
5. **Local and private by default.** Use local open-weight models (AI models you run on your own computer; see [setup](../setup/)). Servers bind to `127.0.0.1` (the address meaning "this computer only", so other machines can't connect). Keep secrets (passwords and access keys) out of git. Don't put real personal data in your projects.
6. **Reproducible.** A grader with a clean laptop must be able to follow your `README.md` and run everything (build, tests, and demo) using documented commands only. A `README.md` is the text file at the top of a project that explains how to use it.

## Grading philosophy

Rubrics weight **verification and judgment** about as heavily as features. A project that does less but is proven correct, with honest documentation of its limits, will score higher than a feature-rich project whose correctness nobody checked.
