# Prompt Patterns for Coding Agents

A prompt (the text you give an AI) to a coding agent (an AI tool that reads, edits, and runs code) is a **specification plus a work order**. These patterns make both precise. They work with small local models (AI models you run on your own computer) and large frontier models (the most capable cloud-hosted models) alike, though small models need them more. Terms are defined in the [glossary](glossary.md). Background: [Module 02](../modules/02-specifications/) and [Module 03](../modules/03-how-llms-write-code/).

## The anatomy of a good delegation

Every non-trivial request should cover these six things, in roughly this order:

1. **Goal:** what and *why*, in one or two sentences.
2. **Context:** the relevant files, interfaces (the operations a component offers), conventions (the team's agreed habits), and constraints. Point to files; don't paste the whole repo.
3. **Specification:** inputs, outputs, behavior, error handling, edge cases.
4. **Constraints:** what *not* to do. Files not to touch, libraries not to use, interfaces not to change.
5. **Verification:** how success will be checked: tests to pass, commands to run, acceptance criteria.
6. **Output shape:** what to return, such as a diff (the lines changed), a plan, questions, or a summary of changes and risks.

```text
Goal: Add incremental re-indexing to minisearch so re-runs only process changed files.

Context: Index building is in src/minisearch/index.py (build_index). Persistence
(saving to disk) is in store.py. Follow the existing style: type hints (labels
saying what kind of value each variable holds), no new dependencies.

Spec:
- A file is "changed" if its size or mtime (last-modified time) differs from the stored values.
- New files are added; deleted files are removed from all postings (the per-word lists of documents).
- N (document count), avgdl (average document length), and document frequencies
  (how many documents contain each word) must be recomputed so results are
  identical to a full rebuild.
- `--full` forces a full rebuild.

Constraints: Do not change the tokenizer (the code that splits text into words) or the on-disk format version without
asking. Do not modify tests in tests/test_bm25.py.

Verification: All existing tests pass. Add a test that applies a random sequence of
add/modify/delete operations and asserts (checks) that search results equal a full rebuild.

Output: First, a short plan listing the functions you'll change. Wait for my OK
before editing.
```

## Patterns

### 1. Plan before code

Ask for a plan, review it, then approve the implementation. Plans are cheap to fix; code isn't.

> "Before writing code, list the files you'll change, the functions you'll add or modify, and any assumptions you're making. Don't edit anything yet."

**Why it works:** misunderstandings surface in a paragraph instead of in 300 lines of changed code.

### 2. Ask for the ambiguities

Have the model attack your spec before it implements it.

> "Here is my spec. List every ambiguity or unstated assumption, and for each, give a concrete input where two reasonable implementations would behave differently."

### 3. Invariants up front

State the invariants (properties that must always hold), not just the steps.

> "Invariant: a seat is never in two active holds. Every code path that creates a hold must preserve this under concurrent requests (arriving at the same time) from multiple processes (separate running copies of the program). Explain which database mechanism enforces it."

### 4. Interface first, implementation second

Write or approve the signatures (each function's name and inputs), types (what kind of value each holds), and docstrings (the explanatory comments inside functions) yourself, then delegate the bodies (the code inside).

> "Implement the functions in `ranking.py` exactly matching these signatures and docstrings. Do not change the signatures."

### 5. Tests as the spec (you write the oracles)

Give the model your failing tests (tests that currently fail because the feature isn't built) and ask it to make them pass **without modifying them**.

> "tests/test_tokenizer.py contains failing tests I wrote. Make them pass by changing only src/minisearch/tokenize.py. If you believe a test is wrong, stop and tell me; don't edit it."

### 6. Small slices

One concern per request. "Add the hold endpoint" is a slice; "build the ticketing service" isn't. After each slice: review the diff, run tests, commit (save a snapshot to git, the history-tracking tool).

### 7. Constrain the blast radius

> "Only modify files under src/api/. Don't add dependencies (outside code the project relies on). Don't touch migrations/ (scripted database changes)."

Name the forbidden actions explicitly: deleting tests, changing public interfaces, adding packages, running destructive commands.

### 8. Make it show its evidence

> "After the change, run `pytest -q` (the command that runs Python's tests quietly) and paste the full output. List any test you skipped or modified and why."

Don't accept "all tests pass" as a claim; ask for the output, and preferably run it yourself.

### 9. Adversarial review pass

Use a fresh session (a new conversation that has not seen the earlier discussion) as a reviewer.

> "Review this diff for correctness, concurrency, and security bugs. Assume it has at least one serious bug. For each finding, give the input or interleaving (the particular order in which simultaneous steps run) that triggers it."

A fresh session avoids the model defending code it just wrote.

### 10. Explain-back

> "Explain, step by step, what happens when two requests call `create_hold` for the same seat at the same moment."

If the explanation is vague or contradicts the code, you've found something to investigate. Use this on code you didn't write and don't yet understand.

### 11. Persistent conventions file

Keep a `CONVENTIONS.md` (or the agent's equivalent context file) in the repo (the project folder tracked by git) with project rules: language version, style, test commands, forbidden patterns (e.g., "never use pickle", a risky Python storage format; "money is integer cents"; "bind to 127.0.0.1", meaning accept connections from this computer only). Point the agent at it in every session.

### 12. Reproduce before fixing

> "Here is a bug report. First write a failing test that reproduces it. Show me the failing output. Then fix it."

This turns "I think I fixed it" into evidence.

## Anti-patterns

| Anti-pattern | Example | Why it fails | Instead |
|---|---|---|---|
| **The wish** | "Make a ticketing app." | Every decision is left to the model's defaults. | Spec (precise description of required behavior) + slices (patterns 1, 6). |
| **The vague fix** | "It's broken, fix it." | The model guesses at the problem, often "fixing" something else. | Give the error, the input, expected vs. actual (pattern 12). |
| **Let it grade itself** | "Write the code and tests." | Tests encode the code's bugs as expected behavior. | You write or approve the oracles (pattern 5). |
| **Context dump** | Pasting 20 files "just in case." | Relevant details get diluted (the model can only attend well to so much text); small models lose track. | Point to the few relevant files and interfaces. |
| **Context starvation** | "Add a field to the user model" with no schema (the structure of the stored data) shown. | The model invents a schema. | Show the actual model and migration conventions. |
| **Endless chat** | One 200-message session for a whole project. | Early instructions fall out of context or get overridden. | Fresh sessions per slice; durable rules in a conventions file. |
| **Accepting "done"** | "Done! All tests pass." | Models claim success that didn't happen. | Run it yourself (pattern 8). |
| **Fighting in circles** | Asking for the same fix five times. | The model is stuck in the same wrong framing. | Step back: add a failing test, reframe the problem, or fix it by hand. |
| **Secrets in prompts** | Pasting a `.env` (a file of passwords and settings) to "help debug." | Secrets leave your control. | Redact; use placeholders. |
| **Unbounded autonomy** | Agent runs `rm` (delete), installs packages, and pushes (uploads its changes), unattended. | Destructive or unsafe actions with no review. | Approval mode (the agent asks first), branches, sandboxes (isolated environments; see [setup](../setup/)). |

## When to stop delegating

Write it yourself, or at least by hand with AI explanation, when:

- The change is a one-line fix you already understand.
- You've delegated the same task three times without success.
- The task is the oracle (the source of truth): expected test values, a security decision, an SLO (reliability target).
- You can't explain what the AI produced. Learn it first.
