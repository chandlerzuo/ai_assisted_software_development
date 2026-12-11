# Module 00: The AI-Assisted Engineer

> **Slides:** [lecture deck](../../slides/00-the-ai-assisted-engineer/index.html), with animated visualizations and demos
> **Replaces / compresses:** the "what is programming" week of CS1; the software-life-cycle overview from Intro to Software Engineering.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** none.

## Why this matters

Imagine a student asks an AI assistant to "write a program that splits a restaurant bill between friends." In five seconds they get forty lines of tidy code. It runs. It prints numbers that look right. Then someone splits a $100 bill three ways: the program prints `33.33` for each person, and $0.01 has vanished. Or someone types "three" instead of `3` and the program crashes. Nobody asked the AI about rounding or bad input, so it didn't think about them, and the student didn't know they should check.

That's the situation this whole course is about. Producing code has become cheap. Knowing *what* the code should do, recognizing whether it does it, and taking responsibility for the result is still expensive and still human work. Professional engineers spend most of their time on that work, even before AI: understanding requirements, reading other people's code, reviewing changes, testing, debugging, and keeping running systems healthy. AI tools have mostly sped up the typing part.

This module sets up the mental model for the rest of the course, gets your tools working, and gives you your first experience of an AI producing code that looks right and isn't.

## Learning objectives

After this module, students can:

- **Explain** what a program is in terms of inputs, outputs, instructions, and state.
- **Describe** the stages of the software development life cycle and which ones AI accelerates most and least.
- **Describe** the engineer's loop used throughout this course: *specify → delegate → verify → integrate → operate*.
- **Distinguish** the three main modes of AI assistance (chat, editor assistant, coding agent) and choose an appropriate one for a task.
- **Install and verify** a local open-weight model and an AI coding agent.
- **Detect** at least one defect in a small AI-generated program by testing it on inputs the prompt didn't mention.
- **Keep** an AI log that records prompts, outputs, verification steps, and findings.

## Core concepts

### 1. What is a program?

A **program** is a precise list of instructions a computer follows. Every program, from a calculator to a search engine, has the same parts:

- **Input:** data that comes in (keystrokes, a file, a network request, a sensor reading).
- **Output:** data that goes out (text on screen, a saved file, a response, a motor signal).
- **State:** what the program remembers while it runs (a running total, a list of users, the current page).
- **Instructions:** steps that transform input and state into output.

Here's a complete Python program. You don't need to understand every detail yet; just notice the parts.

```python
# Input: read two numbers typed by the user
total = float(input("Bill total: "))
people = int(input("Number of people: "))

# Instructions: compute each share
share = total / people

# Output: print the result, rounded to cents
print(f"Each person pays {share:.2f}")
```

**Source code** is the human-readable text above. To *run* it, a Python **interpreter** reads the text and carries out the instructions. Different **programming languages** (Python, JavaScript, Java, Go, Rust, SQL) are different notations for writing instructions. Each has different trade-offs, but they share most of the same underlying ideas, and those shared ideas are what this course teaches.

Notice what this program *doesn't* handle. What if `people` is `0`? What if someone types `abc`? What should happen to the leftover cent when $100 is split three ways? Every program contains decisions like these, made on purpose or by accident. A large part of engineering is making those decisions on purpose.

### 2. Software is more than code

Code is the visible part of software. A working software product also needs:

| Part | Example |
|---|---|
| Requirements | "Users can split a bill unevenly; shares must add up exactly to the total." |
| Design | Which pieces exist, how they talk to each other, where data lives. |
| Tests | Automated checks that the code does what the requirements say. |
| Infrastructure | The computers, networks, and databases it runs on. |
| Operations | Monitoring, alerts, backups, and responding when things break. |
| Documentation | How to use it, how to change it, why decisions were made. |

### 3. The software development life cycle (SDLC)

Most professional software moves through these stages, usually in small, repeated loops rather than one long sequence:

```
 requirements → design → implement → test → review → deploy → operate → (learn) ─┐
      ▲                                                                           │
      └───────────────────────────────────────────────────────────────────────────┘
```

| Stage | Key question | How much does AI help today? |
|---|---|---|
| Requirements | What problem are we solving, for whom, and how will we know it's solved? | Some: it can ask clarifying questions and draft specs, but it doesn't know your users. |
| Design | What structure will solve it well, and what are the trade-offs? | Some: it can propose options, but it can't weigh trade-offs it doesn't know about. |
| Implement | Write the code. | **A lot.** This is where AI is strongest. |
| Test | Does it actually work, including in unusual cases? | Moderate: it writes tests quickly, but often weak ones (Module 05). |
| Review | Is this change correct, safe, and maintainable? | Moderate: it can be a useful second reviewer, but it can't be the only one. |
| Deploy | Ship it safely, with a way to undo. | Some: it can write configuration; humans must own the risk. |
| Operate | Keep it healthy; detect and fix problems. | Some: it can help analyze logs; humans own the response. |

The stages where AI helps least are the ones where mistakes cost the most. That's not an accident: those stages need context about the real world, the business, and the consequences, which an AI system doesn't have.

### 4. The engineer's loop

Throughout this course you'll work in a five-step loop:

1. **Specify.** Decide exactly what you want: inputs, outputs, rules, edge cases, constraints, and what "done" means. (Module 02.)
2. **Delegate.** Give the AI the task, the specification, and the context it needs. Choose how much autonomy to give it.
3. **Verify.** Check the result: read the code, run it, test it, measure it. Assume it's wrong until you have evidence it's right.
4. **Integrate.** Fit the change into the larger system: version control, code review, tests, documentation.
5. **Operate.** Watch it run in the real world, notice when it misbehaves, and feed what you learn back into step 1.

Most beginners spend 10% of their effort on *specify* and *verify* and 90% hoping. Professionals invert that.

### 5. A working model of AI coding assistants

You'll study how LLMs work in Module 03. For now, use this model: **an AI coding assistant is an extremely fast, widely read collaborator that has never seen your project, doesn't know your users, can't tell when it's wrong, and won't be held responsible for anything.**

That model predicts its behavior well:

| It is… | So it tends to… | So you must… |
|---|---|---|
| Fast and fluent | Produce lots of plausible code instantly | Slow down at review time; volume isn't progress |
| Widely read | Know common patterns and popular libraries well | Be extra careful with rare, new, or in-house tools |
| Unaware of your context | Fill gaps with guesses | Supply context explicitly; check the guesses |
| Unable to sense its own errors | Sound equally confident when wrong | Verify with tests and evidence, not tone |
| Not accountable | Not care about consequences | Own every line you ship |

### 6. Three modes of assistance

| Mode | What it does | Good for | Watch out for |
|---|---|---|---|
| **Chat** (`ollama run`, Open WebUI) | Answers questions, explains, writes snippets you paste | Learning, explaining code, exploring options | Copy-paste without understanding; code that doesn't fit your project |
| **Editor assistant** (Continue) | Autocompletes as you type; edits selected code | Small, local edits where you're already looking at the code | Accepting completions on autopilot |
| **Coding agent** (Aider, OpenHands, Cline) | Reads files, edits many files, runs commands, makes commits | Multi-step tasks across a codebase | Large diffs you don't review; dangerous commands; changes outside the task's scope |

More autonomy means more output per minute *and* more output you have to review. Pick the least autonomous mode that gets the job done.

### 7. What an entry-level engineer actually does

At large tech companies, a new-grad engineer typically:

- Takes a well-scoped task (a bug fix, a small feature) from start to finish with some guidance.
- Reads and modifies an existing large codebase, written by many people over many years.
- Writes tests and gets their changes through code review.
- Reviews teammates' changes.
- Joins an on-call rotation: responds to alerts, follows runbooks, escalates.
- Writes short design notes, and contributes to larger design discussions.
- Communicates status, risks, and blockers clearly.

None of these requires typing code quickly from memory. All of them require understanding code, systems, and consequences. This course targets that list.

### 8. How to learn in this course

- **Predict before you run.** Before running code or an AI suggestion, write down what you expect. Being surprised is how you find gaps in your understanding.
- **Keep an AI log.** For every lab: the important prompts, what came back, how you checked it, and what was wrong. Graders read the log more closely than the code.
- **Build knowledge the AI doesn't give you.** Quizzes and parts of exams are closed-AI. You can only judge an AI's work if you know things independently of it.
- **Celebrate finding bugs.** In this course, catching a subtle AI mistake earns more credit than producing working code.

## What we skip (and why)

- **History of computing and programming languages.** Interesting, but it doesn't help you judge code. Read it for fun.
- **"Hello, world" in five languages.** Syntax tours teach typing, not understanding. You'll pick up syntax by reading real code.
- **Installing and configuring IDEs in depth.** One editor plus one terminal is enough. Tools change; concepts don't.
- **Detailed process frameworks (Scrum ceremonies, waterfall documents).** Module 27 covers how teams actually coordinate.

## How AI gets this wrong

These general failure patterns show up in every later module. Learn to recognize them now.

| Failure | What it looks like | How to catch it |
|---|---|---|
| **Happy-path only** | Works on the example you gave; crashes or misbehaves on empty, zero, negative, huge, or malformed input. | Always test inputs the prompt didn't mention. |
| **Confident fabrication** | Calls a function or library option that doesn't exist; cites a fake rule. | Run the code; check official documentation. |
| **Silent assumptions** | Picks a rounding rule, a time zone, or a file format without telling you. | Ask "What assumptions did you make?" and read the code for constants and defaults. |
| **Scope creep** | Asked to fix one bug, it also reformats the file, renames things, and "improves" unrelated code. | Review the whole diff, not just the part you asked about. |
| **Claimed success** | "I've tested this and it works." It didn't, or the test it ran checks nothing. | Run the tests yourself; read what they assert. |
| **Agreeableness** | You push back ("Isn't this wrong?") and it agrees, even when its original answer was right. | Settle disagreements with evidence (a test or a doc), not by asking again. |

## Installing the course tools

Do this before (or at the start of) Lab 0.1. Commands are for **macOS** (Homebrew), **Windows** (WSL2 + Ubuntu; run everything inside the Ubuntu terminal), and **Linux** (Ubuntu/Debian shown). After each install, run the verify command and record the version. Reference table: [setup/](../../setup/).

### Step 0: a terminal and a package manager

- **macOS:** open Terminal, then install [Homebrew](https://brew.sh) and the Xcode command-line tools: `xcode-select --install`.
- **Windows:** in an *administrator* PowerShell run `wsl --install -d Ubuntu`, reboot, and create your Linux user. From then on use the "Ubuntu" terminal, not PowerShell. Keep your projects inside the Linux home directory (`~/`), not `/mnt/c/`; it is much faster.
- **Linux:** `sudo apt update && sudo apt install -y build-essential curl`.

### Step 1: git

| OS | Install | Verify |
|---|---|---|
| macOS | `brew install git` | `git --version` |
| Windows (WSL) / Linux | `sudo apt install -y git` | `git --version` |

Then tell git who you are (once per machine):

```bash
git config --global user.name  "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main
```

### Step 2: Python 3.12 and uv

`uv` manages Python versions, virtual environments, and command-line tools, so you don't need to fight the system Python.

```bash
# macOS
brew install uv
# Windows (WSL) / Linux
curl -LsSf https://astral.sh/uv/install.sh | sh     # restart the terminal afterwards

uv python install 3.12
uv --version
uv run --python 3.12 python --version   # prints Python 3.12.x
```

Per-lab environments: `uv venv && source .venv/bin/activate`, then `uv pip install <package>`.

### Step 3: Node.js (LTS)

```bash
# macOS
brew install node
# Windows (WSL) / Linux: install nvm, then Node
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash   # restart the terminal
nvm install --lts

node --version && npm --version
```

### Step 4: Docker (or Podman)

Needed from Module 10 onward; install it now so problems surface early.

- **macOS:** `brew install --cask docker` (Docker Desktop), then open it once. Alternative: `brew install podman && podman machine init && podman machine start`.
- **Windows:** install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and enable *Settings → Resources → WSL integration* for Ubuntu.
- **Linux:** follow [docs.docker.com/engine/install](https://docs.docker.com/engine/install/ubuntu/), then `sudo usermod -aG docker $USER` and log out and in.

Verify: `docker --version` and `docker run --rm hello-world`.

### Step 5: VS Code

Install from [code.visualstudio.com](https://code.visualstudio.com) (macOS: `brew install --cask visual-studio-code`). On Windows, also install the **WSL** extension and open projects with `code .` from the Ubuntu terminal. Check that the built-in terminal opens (`` Ctrl+` ``).

### Step 6: Ollama and two models

```bash
# macOS
brew install ollama            # or the app from ollama.com
# Windows (WSL) / Linux
curl -fsSL https://ollama.com/install.sh | sh

ollama serve &                 # skip if the desktop app or a system service is already running
ollama --version
ollama pull <small-model>      # 1.5B-4B
ollama pull <large-model>      # largest your RAM allows (see the table in setup/)
ollama run <small-model> "Say hello"
curl http://localhost:11434/v1/models
```

Choose model sizes from the hardware table in [setup/](../../setup/#choosing-a-model-for-your-hardware). Disk space: roughly 1-2 GB for a small model, 5-20 GB for a large one.

### Step 7: Aider and Continue

```bash
uv tool install aider-chat
aider --version
```

Then in VS Code: Extensions (`Ctrl+Shift+X`) → search **Continue** → Install. Open its config and add Ollama as a provider (`provider: ollama`, `model: <your-model>`, `apiBase: http://localhost:11434`).

### Troubleshooting

| Symptom | Likely fix |
|---|---|
| `command not found` right after installing | Open a **new** terminal so `PATH` reloads. |
| `ollama: connection refused` | The server isn't running: start the app or run `ollama serve`. |
| Model answers extremely slowly or the machine freezes | Model too large for your RAM; pull a smaller one. |
| `docker: permission denied` (Linux) | Add yourself to the `docker` group and log out and in. |
| Docker can't be reached from WSL | Enable WSL integration in Docker Desktop settings. |
| Aider can't find the model | `export OLLAMA_API_BASE=http://127.0.0.1:11434`, and use the `ollama_chat/` prefix. |

When everything works, complete the [setup verification checklist](#setup-verification-checklist).

## Labs (open-source LLM)

### Lab 0.1: Set up your environment

- **Goal:** a working local model, coding agent, and editor assistant.
- **Setup:** follow [setup/](../../setup/) sections 1–3. Pull a small model (1.5B–4B) and the largest model your machine runs comfortably.
- **Steps:**
  1. Install the base tools from setup section 1. Record each tool's version (`git --version`, `python3 --version`, and so on).
  2. Install Ollama, pull both models, and chat with each using `ollama run <model>`. Ask both: *"What is 17 × 23? Show your steps."* Then ask: *"How many times does the letter r appear in 'strawberry raspberry'?"* Record the answers and whether they're right.
  3. Create a practice repo: `mkdir hello-ai && cd hello-ai && git init`.
  4. Start Aider against your larger model (setup section 3). Ask it: *"Create a file hello.py that prints the current date."* Run `python3 hello.py`. Then run `git log` and `git diff HEAD~1` to see exactly what Aider committed.
  5. Install Continue in VS Code and connect it to Ollama. Open `hello.py` and ask Continue to explain it line by line.
- **What to look for:** small models often get letter counting and multi-digit arithmetic wrong. Language models process text as chunks called tokens rather than individual letters or digits (Module 03 explains why). Notice how confident the wrong answers sound.
- **Deliverable:** completed [setup verification checklist](#setup-verification-checklist) and a short note on any answer that was wrong.

### Lab 0.2: Your first AI-built program, and its first bug

- **Goal:** experience the gap between "it runs" and "it's right."
- **Setup:** larger local model; Aider or chat.
- **Steps:**
  1. In your practice repo, give the AI exactly this prompt and nothing more: *"Write a Python program that splits a restaurant bill between friends, including tip."*
  2. Run it with a normal case (bill $60, 15% tip, 3 people). Write down the expected answer *before* you run it.
  3. Now try each of these inputs and record what happens: 0 people; −2 people; a bill of `abc`; a $100 bill, 0% tip, 3 people (do the shares add up to exactly $100.00?); a 1000% tip; a bill of `1e9`.
  4. For each surprising behavior, decide: is it a **bug** (it violates what any reasonable user expects) or an **unstated requirement** (your prompt never said)? There's no single right answer; justify yours.
  5. Write a better prompt that states how each of these cases should be handled. Give it to a fresh session and rerun your inputs.
- **What to look for:** crashes with error messages a user can't understand; division by zero; rounding that loses or invents cents; negative inputs accepted silently.
- **Deliverable:** lab report with both prompts, a table of inputs → expected → actual, and your bug/unstated-requirement decisions.

### Lab 0.3: Review a program before running it

- **Goal:** practice finding defects by reading.
- **Setup:** [lab/grade_report.py](lab/grade_report.py). No AI for steps 1–2.
- **Steps:**
  1. Read `grade_report.py` and its docstring (the comment at the top that says what it should do). Without running it, list every way you think it might disagree with its own docstring.
  2. Now run it with `python3 grade_report.py`, then try calling the functions with your own inputs (the file explains how). Confirm or reject each suspicion.
  3. Ask your local model: *"Review this code for bugs"* and paste the file. Compare its list with yours. Which bugs did it find that you missed? Which did it miss? Did it claim any bugs that aren't real?
- **What to look for:** there are at least three real defects. Mark any AI-reported "bug" that you can show isn't real; those are false positives.
- **Deliverable:** your list, the AI's list, and the reconciled list with evidence for each item.

## Review checklist

Apply this to every piece of AI-generated code in the course, starting now:

- [ ] Can I say in one sentence what this code is supposed to do?
- [ ] Did I write down an expected result *before* running it?
- [ ] Did I try empty, zero, negative, very large, and malformed inputs?
- [ ] Does it make assumptions (rounding, units, formats, defaults) that nobody stated?
- [ ] Did it change anything I didn't ask it to change?
- [ ] Are there any functions, libraries, or options I haven't confirmed actually exist?
- [ ] Would I be comfortable explaining every line to a reviewer?

## Exercises

1. For each, name the input, output, and state: (a) a microwave oven; (b) a music streaming app's "shuffle" button; (c) a bank ATM.
2. The bill-splitting program in Core Concepts §1 has at least three behaviors a user might not expect. List them, and for each write one sentence of specification that would resolve it.
3. Split $100.00 between 3 people so that the shares add up to exactly $100.00 and differ by at most one cent. State the rule precisely enough that two different people would produce the same result.
4. For each task, choose chat, editor assistant, or coding agent and justify it in one sentence: (a) understand what an unfamiliar function does; (b) rename a variable in one file; (c) add a new command-line option that touches five files and needs tests; (d) learn what "idempotent" means.
5. A classmate says: "The AI said the code passes all tests, so I submitted it." Give two distinct ways that statement could be true while the code is still broken.
6. Pick one SDLC stage where AI helps least. Describe a concrete mistake an AI could make there and what it would cost.
7. ★ You ask an AI to fix a typo in an error message and it returns a 200-line diff. List three things you'd check before accepting it, and what you'd ask the AI to do instead.
8. ★ Write a short paragraph arguing *against* this course's premise: that engineers no longer need to write most code by hand. Then write a reply. (We'll revisit this in Module 27.)

## Key takeaways

- A program transforms input and state into output; every program embeds decisions about edge cases, whether anyone made them on purpose or not.
- Code is one part of software. Requirements, tests, operations, and documentation matter as much.
- AI accelerates implementation most and judgment-heavy stages least, and those judgment-heavy stages are where mistakes are most expensive.
- Work in the loop: specify → delegate → verify → integrate → operate.
- Treat AI as a fast, confident collaborator with no context and no accountability. Verify, then trust.
- Use the least autonomous tool that does the job, and review every diff.

## Further reading

- Frederick P. Brooks Jr., *The Mythical Man-Month*, especially "No Silver Bullet" (essential vs. accidental complexity). Anniversary edition, Addison-Wesley, 1995.
- Andrew Hunt and David Thomas, *The Pragmatic Programmer*, 20th Anniversary Edition, Addison-Wesley, 2019. Chapters 1–2.
- Titus Winters, Tom Manshreck, and Hyrum Wright, *Software Engineering at Google*, O'Reilly, 2020. Chapter 1, "What Is Software Engineering?" Free online at [abseil.io/resources/swe-book](https://abseil.io/resources/swe-book).
- Aider documentation, [aider.chat/docs](https://aider.chat/docs/).
- Ollama documentation, [github.com/ollama/ollama](https://github.com/ollama/ollama).

## Setup verification checklist

Complete this at the end of Lab 0.1. Every box must be checked before Module 01's lab. If something fails, note the error message and bring it to office hours or the course forum.

**Base tools**

- [ ] `git --version` prints a version, and `git config user.name` and `git config user.email` are set.
- [ ] `python3 --version` prints 3.11 or newer.
- [ ] `uv --version` prints a version.
- [ ] `node --version` prints an LTS version (needed from Unit 4; install now anyway).
- [ ] `docker --version` or `podman --version` prints a version (needed from Module 15).
- [ ] Your editor opens a folder and has a built-in terminal.

**Local model**

- [ ] `ollama list` shows at least one small model and one larger model.
- [ ] `ollama run <small-model> "Say hello"` responds in under a minute.
- [ ] `curl http://localhost:11434/v1/models` returns JSON listing your models.
- [ ] You've written down roughly how many words per second each model produces on your machine.

**AI tools**

- [ ] Aider starts in a git repository using your local model (`aider --model ollama_chat/<model>`).
- [ ] Aider made at least one commit, and you've viewed it with `git diff HEAD~1`.
- [ ] You've undone an AI commit with `git reset --hard HEAD~1` in your practice repo (never do this in a repo with work you want to keep).
- [ ] Continue is connected to Ollama and can explain a selected piece of code.

**Safety**

- [ ] Your practice repo has a `.gitignore` that includes `.env`.
- [ ] You know how to stop a running command (`Ctrl+C`) and how to quit Aider (`/exit`).
- [ ] You've read setup section 5, "Safety rules for agents."
