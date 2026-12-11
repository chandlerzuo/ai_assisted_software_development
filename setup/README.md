# Setup: Local Models and AI Coding Tools

Every lab in this course can be completed with **free, open-weight models** running locally. This guide gets you from a fresh laptop to a working AI coding environment. **Open-weight** means the model's learned numbers (its "weights") are published, so anyone can download and run the model on their own computer instead of renting access to it. If a word below is new, check the "Key terms" list at the end of section 1, and Module 00 explains the install steps in detail.

> **Instructors:** open models and tools change fast. Re-check the model recommendations below at the start of each term. The labs are written against *capabilities* ("a 7B coding model", "an agent that can edit files and run commands"), not against specific versions.

## 1. Base tools

| Tool | Purpose | Install |
|---|---|---|
| A terminal | Running commands by typing text instead of clicking | macOS: Terminal. Windows: install [WSL2](https://learn.microsoft.com/windows/wsl/install) with Ubuntu and do everything inside it. Linux: any terminal. |
| git | Version control (a tool that records every change to a project so you can review and undo it) | `git --version` to check; otherwise install from [git-scm.com](https://git-scm.com) or your package manager. |
| Python 3.12 | Main programming language for labs | [python.org](https://www.python.org), or let `uv` install it (`uv python install 3.12`). 3.11 works for most labs. Lab 4.3 needs 3.12 or older. |
| uv | Python environments (separate, private sets of installed packages per project) and packages (downloadable bundles of reusable code) | [docs.astral.sh/uv](https://docs.astral.sh/uv/) |
| Node.js LTS | Runs JavaScript/TypeScript programs outside a browser (Units 4–6); LTS = long-term-support release | [nodejs.org](https://nodejs.org) |
| Docker or Podman | Containers: sealed bundles of a program plus everything it needs (Modules 10, 15, 20, 23, 24, P2, P3) | [docker.com](https://www.docker.com) or [podman.io](https://podman.io) |
| VS Code (or similar) | Editor: a program for writing and reading code | [code.visualstudio.com](https://code.visualstudio.com) |

**Key terms.** A **command** is a line you type in the terminal and run with Enter; **`--version`** is a **flag** (an extra word that adjusts a command) that asks a tool to print its version. A **local** model runs on your own machine. **RAM** is the computer's short-term working memory; a **GPU** is a graphics chip that runs AI models much faster than a normal processor, and **VRAM** is its own memory. **Apple Silicon** Macs use *unified memory*, one pool shared by processor and GPU. **WSL2** is Windows' built-in way to run a real Linux terminal. [code.visualstudio.com](https://code.visualstudio.com) |

## 2. A local model runtime

We use **[Ollama](https://ollama.com)** because it is the simplest option and exposes an OpenAI-compatible API (a standard way for programs to send requests to a model, copied from OpenAI's design) that most tools understand. [llama.cpp](https://github.com/ggml-org/llama.cpp) and [LM Studio](https://lmstudio.ai) are fine alternatives.

```bash
# after installing Ollama
ollama --version
ollama pull <model>          # download a model
ollama run <model>           # chat with it in the terminal
curl http://localhost:11434/v1/models   # the local API other tools use
# curl sends a web request; localhost = this computer; 11434 = Ollama's port (numbered "door")
```

### Choosing a model for your hardware

Use **quantized** builds (the model's numbers stored in fewer bits to save memory, at a small cost in quality; 4-bit, e.g., `Q4_K_M`), which is Ollama's default for most models. Rough guidance:

| Your machine | Model size to use (B = billions of parameters, the model's learned numbers) | Example families (check for current versions) |
|---|---|---|
| 8 GB RAM, no GPU | 1.5B–4B | Small Qwen coder models, small Llama or Gemma models |
| 16 GB RAM, or Apple Silicon with 16 GB | 7B–14B | Qwen coder 7B/14B, DeepSeek coder "lite" variants, gpt-oss-20b (tight fit) |
| 32 GB+ RAM, or a GPU with 16–24 GB VRAM | 20B–32B | Qwen coder 32B-class, Devstral, gpt-oss-20b |
| 64 GB+ unified memory, or multiple GPUs | 70B or mixture-of-experts (a design that uses only part of the model for each word) | Larger open coding/agentic models |

Pull **two** models if you can: a **small** one (fast, makes frequent mistakes, good for failure-mode labs) and the **largest one your machine runs comfortably** (for project work).

### Context length

Agentic tools (AI that can take actions, not just chat) need long context. The **context window** is how much text a model can consider at once, measured in **tokens** (chunks of text, roughly 3 to 4 characters each). Ollama's default context window is small (historically 2,048–4,096 tokens; check the current default with `ollama show <model>`), so raise it for agent work:

```bash
# per session: sets a temporary setting (an environment variable) for this one
# command; `ollama serve` starts Ollama's background server program
OLLAMA_CONTEXT_LENGTH=16384 ollama serve
```

Module 03 explains why this matters.

## 3. AI coding tools

You'll use three kinds of tools during the course:

| Kind | What it does | Recommended open-source option |
|---|---|---|
| **Chat** | Ask questions, get explanations, paste snippets | `ollama run`, or [Open WebUI](https://github.com/open-webui/open-webui) |
| **Editor assistant** | Autocomplete and chat inside your editor | [Continue](https://continue.dev) (VS Code / JetBrains) |
| **Coding agent** | Reads your repo (repository: a project folder tracked by git), edits files, runs commands, commits (saves a snapshot to git history) | [Aider](https://aider.chat) (terminal; simple, git-native). [OpenHands](https://github.com/All-Hands-AI/OpenHands) or [Cline](https://github.com/cline/cline) for more autonomous agents. |

### Aider with Ollama

```bash
uv tool install aider-chat   # installs Aider as a command-line program
export OLLAMA_API_BASE=http://127.0.0.1:11434   # tells Aider where Ollama is
cd my-project            # cd = move into a folder; it must be a git repo
aider --model ollama_chat/<model>   # start Aider with your chosen model
```

Aider commits each change it makes, so you can always run `git diff HEAD~1` (show what the latest commit changed) to review it and `git reset` (move the project back to an earlier commit) to undo it. That habit of reviewing every AI diff is the most important one in this course.

### Continue with Ollama

Install the Continue extension, then point it at Ollama in its config. Use a small model for autocomplete and a larger one for chat and edits.

## 4. If your hardware can't run models

- Use the course lab machines.
- Use a free tier from a hosted provider that serves **open-weight** models through an OpenAI-compatible API. All tools above accept a custom base URL (the web address of the service) and API key (a secret password-like string that identifies your account).
- Pair with a classmate for model-heavy labs.

Never paste secrets, credentials, or other people's personal data into any hosted service.

## 5. Safety rules for agents

Coding agents run real commands on your real machine. From day one:

1. **Work inside a git repo, on a branch** (a separate line of work, so the main one stays untouched). You should always be able to throw away an agent's work.
2. **Prefer approval mode.** Review commands before the agent runs them, especially anything with `rm` (delete files), `sudo` (run with administrator rights), `curl | sh` (download a script and run it immediately), `git push` (upload your commits to a shared server), or package installs.
3. **Keep secrets out of the repo.** Use `.env` files (plain files of secret settings) listed in `.gitignore` (a file naming what git must never record), and never give an agent production credentials (logins for the real, live system).
4. **Sandbox autonomous runs.** When you let an agent run unattended (OpenHands, for example), run it in a container or VM (virtual machine: a simulated computer inside your computer).
5. **Bind local servers to `127.0.0.1`**, not `0.0.0.0`, unless you intend other machines to reach them. (A **server** is a program that waits for requests. `127.0.0.1` means "only this computer may connect"; `0.0.0.0` means "anyone on the network may".)

## 6. Per-module extras

Install these when you reach the module. Use one `uv` virtual environment per lab or project. You'll meet each tool in its module; for now, `pytest`, `hypothesis`, and `pytest-timeout` are testing tools, `fastapi`, `uvicorn`, and `httpx` are for building and calling web services, `pip-audit` scans packages for known security flaws, `k6` and Locust generate test traffic, PostgreSQL and Redis are databases, and RabbitMQ is a message broker (a service that holds messages in queues between programs).

| Module(s) | What to add |
|---|---|
| 05, 08 | `pytest`, `hypothesis`, `pytest-timeout` |
| 10 | Docker working (for `docker run -m` and `--init` experiments) |
| 11, 12, 16, P2 | `fastapi`, `uvicorn`, `httpx` |
| 15, P2 | PostgreSQL via Docker (`docker run postgres` or the project's `docker compose`) |
| 18 | `pip-audit` |
| 21 | [k6](https://k6.io) or [Locust](https://locust.io) |
| 23, 24, P3 | Redis via Docker. RabbitMQ is optional. |
| 26, P3 Option D | An embedding model, e.g. `ollama pull nomic-embed-text` |

**P3 Option D** runs a local model alongside the full Docker Compose stack. Plan on 32 GB RAM, or use a 3B–4B model for the app.

## 7. Verify your setup

Complete [Module 00's setup lab](../modules/00-the-ai-assisted-engineer/). It ends with a checklist that confirms every piece works.
