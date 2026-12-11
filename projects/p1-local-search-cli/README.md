# P1: Local Search Engine CLI

> **Individual project** · Out: Semester 1, week 7 · Due: Semester 1, week 9 · Weight: 10%
> **Builds on:** [02 Specifications](../../modules/02-specifications/), [04 Tools of the trade](../../modules/04-tools-of-the-trade/), [05 Testing fundamentals](../../modules/05-testing-fundamentals/), [06 Cost models & complexity](../../modules/06-cost-models-and-complexity/), [07 Core data structures](../../modules/07-core-data-structures/), [08 Algorithms in practice](../../modules/08-algorithms-in-practice/)

## Overview

You'll build `minisearch`, a command-line tool (a program you run by typing a command in a terminal window) that indexes a folder of plain-text and Markdown files (Markdown is a simple text format where symbols like `#` mark headings) and answers keyword queries with ranked results. To *index* a folder means to read every file once and build a lookup table so that later searches are fast. Search engines are a good first project because they are small but real: they need a well-chosen data structure (a way of organizing data in memory; here the *inverted index*, a table from each word to the list of documents containing it, like the index at the back of a book), a scoring algorithm (a step-by-step method) with actual math (TF-IDF or BM25, formulas that rate how well a document matches a query), persistence (saving the index to disk so it survives after the program exits), and measurable performance targets.

The AI will write most of the code. Your job is to specify precisely what "correct" means, prove the tool meets that standard, and catch the places where the AI quietly does something else.

## Learning goals

- Write a specification (a precise description of what the software must do) with testable acceptance criteria (02).
- Use git (a tool that records your project's history), branches (separate lines of work), a virtual environment (a private set of installed libraries for one project), and pinned dependencies (outside code at fixed, exact versions) (04).
- Design a test suite (a collection of automatic checks) from equivalence classes (groups of inputs that should behave alike), boundaries (the edges of valid input), and properties (rules that must hold for all inputs), and check its strength with mutation testing (planting small bugs to see whether the tests catch them) (05).
- Predict and then measure asymptotic cost (how running time grows as input grows, written with notation like O(n)), and explain any gap between prediction and measurement (06).
- Choose and justify data structures: hash maps (lookup by key), sets (collections without duplicates), sorted lists, heaps (structures that quickly give the best item) (07).
- Argue the correctness of ranking and top-k selection (picking only the k best results) (08).

## Specification

### Functional requirements

**FR1. Indexing.** `minisearch index <folder>` recursively scans `<folder>` (including every subfolder) for files ending in `.txt` or `.md` (case-insensitive extension) and builds an index.
- Files are read as UTF-8 (the most common way of storing text as bytes). Files that aren't valid UTF-8 are skipped and reported in a warning to stderr (the channel a program uses for warnings and errors, separate from its normal output), which doesn't count as a failure.
- Symbolic links (files that merely point to another file or folder) aren't followed. Hidden files and directories (names starting with `.`) are skipped.
- The index is stored at `<folder>/.minisearch/index` unless `--index-path` is given.

**FR2. Tokenization.** Tokenization means splitting text into individual searchable words, called terms. Text is converted to terms by these rules, in order:
1. Unicode NFKC normalization (Unicode is the standard giving every character a number; normalization rewrites look-alike forms, such as a full-width `Ａ`, into one standard form), then case folding (`str.casefold()`, an aggressive lowercase that also handles non-English letters).
2. Split on any character that isn't a Unicode letter or digit. `don't` → `don`, `t`. `e-mail` → `e`, `mail`. `C3PO` → `c3po`.
3. Drop tokens shorter than 2 characters and tokens on the stopword list in `stopwords.txt` (provided; you may not edit it). Stopwords are very common words such as "the" and "and" that say little about a document.
4. No stemming in the base version (stemming means cutting words down to a root, so "running" and "runs" match; see stretch goals).

Queries are tokenized with the same function. **There must be exactly one tokenizer in the codebase.**

**FR3. Searching.** `minisearch search "<query>" [--top K] [--index-path P]` prints up to `K` results (default 10), ranked by score, highest first.
- Default behavior is **OR**: a document matches if it contains at least one query term.
- `--all` switches to **AND**: a document must contain every query term.
- Ties in score are broken by file path in ascending lexicographic (dictionary) order, so the output is deterministic (identical every run).
- A query that tokenizes to zero terms prints nothing and exits with code 0 (an exit code is the number a program returns when it finishes; 0 means success).

**FR4. Ranking.** Use **BM25** (a standard formula that scores a document higher when it contains the query words often, and rarer words count for more) with `k1 = 1.2` and `b = 0.75`:

$$
\text{score}(D, Q) = \sum_{t \in Q} \text{IDF}(t) \cdot \frac{f(t, D)\,(k_1 + 1)}{f(t, D) + k_1\left(1 - b + b\,\frac{|D|}{\text{avgdl}}\right)}
\qquad
\text{IDF}(t) = \ln\!\left(1 + \frac{N - n(t) + 0.5}{n(t) + 0.5}\right)
$$

where `f(t, D)` is the count of term `t` in document `D`, `|D|` is the document length in terms (after stopword removal), `avgdl` is the mean document length, `N` is the number of documents, and `n(t)` is the number of documents containing `t`. Repeated query terms count once.

**FR5. Snippets.** Each result shows the path relative to the indexed folder, the score rounded to 4 decimal places, and a snippet: the first line of the file containing any query term, trimmed to at most 120 characters.

**FR6. Incremental re-indexing** (updating the index with only what changed, rather than starting over). Running `minisearch index <folder>` again re-processes only files whose size or modification time (the timestamp the file system records for the last edit) changed, adds new files, and removes deleted files. The resulting index must be **identical in search behavior** to a full rebuild. `--full` forces a full rebuild.

**FR7. Stats.** `minisearch stats` prints the number of documents, number of distinct terms, total terms, average document length, and index size on disk in bytes.

### Output format

`search` prints one result per line, tab-separated:

```
<rank>\t<score>\t<relative_path>\t<snippet>
```

`--json` prints a JSON array instead (JSON is a text format for structured data; a list is written between square brackets): `[{"rank": 1, "score": 3.1415, "path": "notes/a.md", "snippet": "..."}]`.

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
| NFR1 | Indexes the provided `corpus-large` (a corpus is a collection of documents; ~20,000 files, ~200 MB) in under **60 s** on a typical student laptop | Timing script; report your hardware |
| NFR2 | A single-term query on `corpus-large` returns in under **200 ms** (milliseconds), including loading the index | Timing script, median (middle value) of 20 runs |
| NFR3 | Incremental re-index after changing 10 files takes less than **10%** of full index time | Timing script |
| NFR4 | Index size on disk is at most **50%** of the raw corpus size | `stats` |
| NFR5 | Top-k selection costs about M × log K steps for M matching documents (written O(M log K)), not the more expensive full sort | Code review plus a benchmark that varies K |
| NFR6 | Standard library only (the code that ships with Python), plus at most two third-party runtime dependencies (outside packages needed to run the program), each justified in the README and pinned | Review of `pyproject.toml` (the project's settings file) and the lockfile (a file recording the exact versions installed) |
| NFR7 | Index persistence must not use `pickle` (a Python format that can run code when loaded) or anything else that runs code on load | Review |

**About NFR7:** AI systems often reach for `pickle` because it's convenient. Loading a pickle file can execute arbitrary code, so a shared or downloaded index would become an attack vector. JSON, SQLite (a small database stored in one file), or a documented binary format (a compact non-text file layout) are all acceptable.

### Provided materials

The course staff provides `stopwords.txt`, `corpus-small/` (about 30 hand-written files with known expected rankings), `corpus-large/`, and `bench.py`, a timing harness (a script that runs your program repeatedly and measures it) that calls your CLI.

## Milestones

| Date | Milestone | What you submit |
|---|---|---|
| Sem 1, week 7 (end) | **M1: Spec and test plan** | `SPEC.md` with your interpretation of every FR/NFR, open questions and how you resolved them, and `TEST_PLAN.md`. No implementation code yet. |
| Sem 1, week 8 (end) | **M2: Working core** | `index` and `search` pass your acceptance tests on `corpus-small`; complexity analysis of each operation in `DESIGN.md`. |
| Sem 1, week 9 (end) | **M3: Final** | Incremental indexing, stats, performance results, mutation testing report, final `AI_LOG.md`, and a reflection. |

## Required AI workflow

1. **Spec first.** Draft `SPEC.md` yourself. Then ask the AI to critique it: "List every ambiguity in this spec and the inputs that would expose each one." Resolve each ambiguity in writing.
2. **Hand-calculate the oracle.** Before any ranking code exists, compute BM25 scores **by hand (spreadsheet allowed)** for at least 3 queries on a 4-document toy corpus. These numbers become test oracles. Never use the AI's implementation to generate its own expected values.
3. **Delegate in small slices.** Tokenizer → index build → persistence → BM25 → top-k → CLI → incremental. Use one branch per slice, and review each diff (the lines a change adds and removes) before merging.
4. **Review every diff** against the [code review checklist](../../resources/code-review-checklist.md). In `AI_LOG.md`, record at least **five defects you caught** in AI output and how you caught them.
5. **Measure, don't trust.** Whenever the AI claims something is fast or O(something), verify it with a benchmark.

## Required test plan

Your `TEST_PLAN.md` must cover the following, and your test suite must implement it:

- **Tokenizer:** equivalence classes and boundaries, including empty string, only punctuation, only stopwords, 1-character tokens, Unicode (accented letters, CJK, emoji, full-width digits), mixed case, numbers, very long tokens, and CRLF vs. LF line endings.
- **BM25:** your hand-computed oracle cases, checked with a stated floating-point tolerance. Also: a term present in every document, a term present in one document, a query term absent from the corpus, and a repeated query term.
- **Properties** (property-based tests, which generate many random inputs and check that a rule holds for all of them, with the `hypothesis` library are encouraged):
  - Adding a document that contains none of the query terms doesn't change the *order* of existing results for that query.
  - AND results are a subset of OR results.
  - `search --top K` returns the first K lines of `search --top K+5`.
  - **Incremental re-index ≡ full rebuild**, checked with random sequences of add, modify, and delete.
- **CLI:** every exit code, `--json` output validity (that it parses as proper JSON), a nonexistent folder, an empty folder, and a non-UTF-8 file.
- **Mutation testing:** run `mutmut` (or equivalent) on the tokenizer and scoring modules. It plants small bugs (mutants) in your code and reports the mutation score, the share of mutants your tests caught. Explain at least three surviving mutants (ones no test noticed): either add a test or argue that the mutant is equivalent (behaves identically to the original).

## Deliverables

A git repository (the project folder and its history; shared with course staff) containing:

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
| **Process, git & AI log** | 10 | Spec committed before implementation; one branch per slice, merged through a reviewed pull request (a proposed change that a person reads and approves before it joins the main version) ([T1](../../toolkit/T1-git-foundations/), [T2](../../toolkit/T2-git-collaboration/)); small atomic commits with clear messages; no generated or ignored files committed; at least 5 caught defects well documented | Single giant commit; "wip" messages; build artifacts committed; log missing or perfunctory |
| **Reproducibility & docs** | 5 | A grader can install, test, and benchmark from the README alone | Undocumented steps |

**Deductions:** −10 if the repo contains secrets or uses `pickle` for the index. −5 if tests fail on a clean checkout.

## Common pitfalls and AI failure modes

- **Two tokenizers.** The AI writes one tokenizer for indexing and a slightly different one inline in the search code. Queries then silently miss documents. Search the repo for duplicate logic.
- **Self-confirming tests.** You ask the AI for tests and it computes expected scores by calling the same scoring function. Those tests can't fail. Expected values must come from your hand calculations.
- **Wrong IDF variant.** IDF (inverse document frequency) is the part of the formula that gives rarer words more weight. Many BM25 descriptions online use an IDF that goes negative for very common terms. The AI may mix formulas from different sources. Check against FR4 term by term.
- **Off-by-one in document length.** Counting stopwords in `|D|`, or using characters instead of terms.
- **`sorted(...)[:k]` instead of a heap** (a structure that keeps the best items handy without sorting everything). It's correct but violates NFR5. Watch for it at review time, and confirm with a benchmark that varies K.
- **Nondeterministic ordering.** Looping over a set (whose order isn't fixed), or not applying the tie-breaker, produces results that differ between runs or machines.
- **Incremental index drift.** Deleted files stay in the postings (the per-word lists of documents), or `avgdl` and `N` aren't recomputed. Only the incremental ≡ full property test catches this reliably.
- **Modification-time traps.** Timestamp resolution on some file systems (the way an operating system stores files) is 1–2 seconds; a file edited twice within that window may not register as changed. Document how you handle it (comparing size as well, or hashing content).
- **Hallucinated APIs.** Plausible-looking function names or command options that don't exist in the library version you pinned (a library is code written by others that you call).
- **Platform assumptions.** Hard-coded `/` path separators, or assuming text is already in Unicode's standard NFC form.

## Stretch goals (up to +10, capped at 100)

- Stemming (e.g., the Porter algorithm) as a flag (an optional command-line switch), with tests showing which queries it helps and which it hurts.
- Phrase queries (`"exact phrase"`) using positional postings (index entries that also record where in the document each word appears).
- A `--explain` flag that prints the per-term BM25 contribution for each result.
- Fuzzy matching for misspelled terms using edit distance (the number of single-letter changes between two words), with a complexity analysis.
- A small relevance-evaluation set (10 queries with hand-labeled relevant documents), reporting precision@5 (the share of the top 5 results that are relevant) for TF-IDF vs. BM25 (two ranking formulas).
