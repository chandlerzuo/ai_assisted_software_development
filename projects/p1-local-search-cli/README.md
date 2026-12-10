# P1: Local Search Engine CLI

> **Individual project** · Out: Semester 1, week 7 · Due: Semester 1, week 9 · Weight: 10%
> **Builds on:** [02 Specifications](../../modules/02-specifications/), [04 Tools of the trade](../../modules/04-tools-of-the-trade/), [05 Testing fundamentals](../../modules/05-testing-fundamentals/), [06 Cost models & complexity](../../modules/06-cost-models-and-complexity/), [07 Core data structures](../../modules/07-core-data-structures/), [08 Algorithms in practice](../../modules/08-algorithms-in-practice/)

## Overview

You'll build `minisearch`, a command-line tool that indexes a folder of plain-text and Markdown files and answers keyword queries with ranked results. Search engines are a good first project because they are small but real: they need a well-chosen data structure (the inverted index), a scoring algorithm with actual math (TF-IDF or BM25), persistence, and measurable performance targets.

The AI will write most of the code. Your job is to specify precisely what "correct" means, prove the tool meets that standard, and catch the places where the AI quietly does something else.

## Learning goals

- Write a specification with testable acceptance criteria (02).
- Use git, branches, a virtual environment, and pinned dependencies (04).
- Design a test suite from equivalence classes, boundaries, and properties, and check its strength with mutation testing (05).
- Predict and then measure asymptotic cost, and explain any gap between prediction and measurement (06).
- Choose and justify data structures: hash maps, sets, sorted lists, heaps (07).
- Argue the correctness of ranking and top-k selection (08).

## Specification

### Functional requirements

**FR1. Indexing.** `minisearch index <folder>` recursively scans `<folder>` for files ending in `.txt` or `.md` (case-insensitive extension) and builds an index.
- Files are read as UTF-8. Files that aren't valid UTF-8 are skipped and reported in a warning to stderr, which doesn't count as a failure.
- Symbolic links aren't followed. Hidden files and directories (names starting with `.`) are skipped.
- The index is stored at `<folder>/.minisearch/index` unless `--index-path` is given.

**FR2. Tokenization.** Text is converted to terms by these rules, in order:
1. Unicode NFKC normalization, then case folding (`str.casefold()`).
2. Split on any character that isn't a Unicode letter or digit. `don't` → `don`, `t`. `e-mail` → `e`, `mail`. `C3PO` → `c3po`.
3. Drop tokens shorter than 2 characters and tokens on the stopword list in `stopwords.txt` (provided; you may not edit it).
4. No stemming in the base version (see stretch goals).

Queries are tokenized with the same function. **There must be exactly one tokenizer in the codebase.**

**FR3. Searching.** `minisearch search "<query>" [--top K] [--index-path P]` prints up to `K` results (default 10), ranked by score, highest first.
- Default semantics are **OR**: a document matches if it contains at least one query term.
- `--all` switches to **AND**: a document must contain every query term.
- Ties in score are broken by file path in ascending lexicographic order, so output is deterministic.
- A query that tokenizes to zero terms prints nothing and exits with code 0.

**FR4. Ranking.** Use **BM25** with `k1 = 1.2` and `b = 0.75`:

$$
\text{score}(D, Q) = \sum_{t \in Q} \text{IDF}(t) \cdot \frac{f(t, D)\,(k_1 + 1)}{f(t, D) + k_1\left(1 - b + b\,\frac{|D|}{\text{avgdl}}\right)}
\qquad
\text{IDF}(t) = \ln\!\left(1 + \frac{N - n(t) + 0.5}{n(t) + 0.5}\right)
$$

where `f(t, D)` is the count of term `t` in document `D`, `|D|` is the document length in terms (after stopword removal), `avgdl` is the mean document length, `N` is the number of documents, and `n(t)` is the number of documents containing `t`. Repeated query terms count once.

**FR5. Snippets.** Each result shows the path relative to the indexed folder, the score rounded to 4 decimal places, and a snippet: the first line of the file containing any query term, trimmed to at most 120 characters.

**FR6. Incremental re-indexing.** Running `minisearch index <folder>` again re-processes only files whose size or modification time changed, adds new files, and removes deleted files. The resulting index must be **identical in search behavior** to a full rebuild. `--full` forces a full rebuild.

**FR7. Stats.** `minisearch stats` prints the number of documents, number of distinct terms, total terms, average document length, and index size on disk in bytes.

### Output format

`search` prints one result per line, tab-separated:

```
<rank>\t<score>\t<relative_path>\t<snippet>
```

`--json` prints a JSON array instead: `[{"rank": 1, "score": 3.1415, "path": "notes/a.md", "snippet": "..."}]`.

### Exit codes

| Code | Meaning |
|---|---|
| 0 | Success (including zero results) |
| 1 | Usage error (bad arguments) |
| 2 | Index missing or unreadable; the message tells the user to run `index` |
| 3 | Folder doesn't exist or can't be read |

### Non-functional requirements

| ID | Requirement | How it's checked |
|---|---|---|
| NFR1 | Indexes the provided `corpus-large` (~20,000 files, ~200 MB) in under **60 s** on a typical student laptop | Timing script; report your hardware |
| NFR2 | A single-term query on `corpus-large` returns in under **200 ms**, including loading the index | Timing script, median of 20 runs |
| NFR3 | Incremental re-index after changing 10 files takes less than **10%** of full index time | Timing script |
| NFR4 | Index size on disk is at most **50%** of the raw corpus size | `stats` |
| NFR5 | Top-k selection is O(M log K) for M matching documents, not a full sort | Code review plus a benchmark that varies K |
| NFR6 | Standard library only, plus at most two third-party runtime dependencies, each justified in the README and pinned | Review of `pyproject.toml` / lockfile |
| NFR7 | Index persistence must not use `pickle` or anything else that runs code on load | Review |

**About NFR7:** AI systems often reach for `pickle` because it's convenient. Loading a pickle file can execute arbitrary code, so a shared or downloaded index would become an attack vector. JSON, SQLite, or a documented binary format are all acceptable.

### Provided materials

The course staff provides `stopwords.txt`, `corpus-small/` (about 30 hand-written files with known expected rankings), `corpus-large/`, and `bench.py`, a timing harness that calls your CLI.

## Milestones

| Date | Milestone | What you submit |
|---|---|---|
| Sem 1, week 7 (end) | **M1: Spec and test plan** | `SPEC.md` with your interpretation of every FR/NFR, open questions and how you resolved them, and `TEST_PLAN.md`. No implementation code yet. |
| Sem 1, week 8 (end) | **M2: Working core** | `index` and `search` pass your acceptance tests on `corpus-small`; complexity analysis of each operation in `DESIGN.md`. |
| Sem 1, week 9 (end) | **M3: Final** | Incremental indexing, stats, performance results, mutation testing report, final `AI_LOG.md`, and a reflection. |

## Required AI workflow

1. **Spec first.** Draft `SPEC.md` yourself. Then ask the AI to critique it: "List every ambiguity in this spec and the inputs that would expose each one." Resolve each ambiguity in writing.
2. **Hand-calculate the oracle.** Before any ranking code exists, compute BM25 scores **by hand (spreadsheet allowed)** for at least 3 queries on a 4-document toy corpus. These numbers become test oracles. Never use the AI's implementation to generate its own expected values.
3. **Delegate in small slices.** Tokenizer → index build → persistence → BM25 → top-k → CLI → incremental. Use one branch per slice, and review each diff before merging.
4. **Review every diff** against the [code review checklist](../../resources/code-review-checklist.md). In `AI_LOG.md`, record at least **five defects you caught** in AI output and how you caught them.
5. **Measure, don't trust.** Whenever the AI claims something is fast or O(something), verify it with a benchmark.

## Required test plan

Your `TEST_PLAN.md` must cover the following, and your test suite must implement it:

- **Tokenizer:** equivalence classes and boundaries, including empty string, only punctuation, only stopwords, 1-character tokens, Unicode (accented letters, CJK, emoji, full-width digits), mixed case, numbers, very long tokens, and CRLF vs. LF line endings.
- **BM25:** your hand-computed oracle cases, checked with a stated floating-point tolerance. Also: a term present in every document, a term present in one document, a query term absent from the corpus, and a repeated query term.
- **Properties** (property-based tests with `hypothesis` are encouraged):
  - Adding a document that contains none of the query terms doesn't change the *order* of existing results for that query.
  - AND results are a subset of OR results.
  - `search --top K` returns the first K lines of `search --top K+5`.
  - **Incremental re-index ≡ full rebuild**, checked with random sequences of add, modify, and delete.
- **CLI:** every exit code, `--json` output validity, a nonexistent folder, an empty folder, and a non-UTF-8 file.
- **Mutation testing:** run `mutmut` (or equivalent) on the tokenizer and scoring modules. Report the mutation score and explain at least three surviving mutants: either add a test or argue that the mutant is equivalent.

## Deliverables

A git repository (shared with course staff) containing:

```
README.md          how to install, run, test, benchmark; dependency justification
SPEC.md            final spec with resolved ambiguities
TEST_PLAN.md
DESIGN.md          data structures chosen, complexity of each operation, index format
BENCHMARKS.md      NFR1–5 results, hardware, method, analysis
AI_LOG.md
REFLECTION.md      ~1 page: what the AI was good and bad at, what you'd do differently
src/ tests/ pyproject.toml (+ lockfile)
```

## Grading rubric (100 points)

| Category | Points | Excellent (full marks) | Weak (≤ half) |
|---|---|---|---|
| **Specification** | 15 | Every ambiguity identified and resolved; acceptance criteria testable; open questions documented | Restates the assignment; ambiguities left unresolved |
| **Correctness** | 20 | Passes the hidden staff tests on `corpus-small` (exact ranks and scores within tolerance); deterministic | Wrong scores, unstable ordering, or crashes on edge cases |
| **Test suite** | 20 | Covers the full test plan; hand-computed oracles; property tests; mutation score ≥ 80% on core modules, with survivors explained | Tests only the happy path; expected values copied from implementation output |
| **Data structures & complexity** | 10 | Choices justified; complexity analysis matches the benchmarks; NFR5 met and demonstrated | Analysis missing or contradicted by measurements |
| **Performance** | 10 | NFR1–4 met; honest method; gaps explained | No measurements, or measurements without a method |
| **Code quality & security** | 10 | One tokenizer; clear modules; no `pickle`; dependencies pinned and justified; no dead code | Duplicated logic, unexplained dependencies, unsafe persistence |
| **Process, git & AI log** | 10 | Spec committed before implementation; one branch per slice, merged through a reviewed pull request ([T1](../../toolkit/T1-git-foundations/), [T2](../../toolkit/T2-git-collaboration/)); small atomic commits with clear messages; no generated or ignored files committed; at least 5 caught defects well documented | Single giant commit; "wip" messages; build artifacts committed; log missing or perfunctory |
| **Reproducibility & docs** | 5 | A grader can install, test, and benchmark from the README alone | Undocumented steps |

**Deductions:** −10 if the repo contains secrets or uses `pickle` for the index. −5 if tests fail on a clean checkout.

## Common pitfalls and AI failure modes

- **Two tokenizers.** The AI writes one tokenizer for indexing and a slightly different one inline in the search code. Queries then silently miss documents. Search the repo for duplicate logic.
- **Self-confirming tests.** You ask the AI for tests and it computes expected scores by calling the same scoring function. Those tests can't fail. Expected values must come from your hand calculations.
- **Wrong IDF variant.** Many BM25 descriptions online use an IDF that goes negative for very common terms. The AI may mix formulas from different sources. Check against FR4 term by term.
- **Off-by-one in document length.** Counting stopwords in `|D|`, or using characters instead of terms.
- **`sorted(...)[:k]` instead of a heap.** It's correct but violates NFR5. Watch for it at review time, and confirm with a benchmark that varies K.
- **Nondeterministic ordering.** Iterating over sets, or not applying the tie-breaker, produces results that differ between runs or machines.
- **Incremental index drift.** Deleted files stay in the postings, or `avgdl` and `N` aren't recomputed. Only the incremental ≡ full property test catches this reliably.
- **Modification-time traps.** Timestamp resolution on some file systems is 1–2 seconds; a file edited twice within that window may not register as changed. Document how you handle it (comparing size as well, or hashing content).
- **Hallucinated APIs.** Plausible-looking function names or flags that don't exist in the library version you pinned.
- **Platform assumptions.** Hard-coded `/` path separators, or assuming files are already NFC-normalized.

## Stretch goals (up to +10, capped at 100)

- Stemming (e.g., Porter) as a flag, with tests showing which queries it helps and which it hurts.
- Phrase queries (`"exact phrase"`) using positional postings.
- A `--explain` flag that prints the per-term BM25 contribution for each result.
- Fuzzy matching for misspelled terms using edit distance, with a complexity analysis.
- A small relevance-evaluation set (10 queries with hand-labeled relevant documents), reporting precision@5 for TF-IDF vs. BM25.
