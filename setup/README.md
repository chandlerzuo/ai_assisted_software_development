# Setup: Local Models and AI Coding Tools

Every lab in this course can be completed with **free, open-weight models** running locally. This guide gets you from a fresh laptop to a working AI coding environment.

> **Instructors:** open models and tools change fast. Re-check the model recommendations below at the start of each term. The labs are written against *capabilities* ("a 7B coding model", "an agent that can edit files and run commands"), not against specific versions.

## 1. Base tools

| Tool | Purpose | Install |
|---|---|---|
| A terminal | Running commands | macOS: Terminal. Windows: install [WSL2](https://learn.microsoft.com/windows/wsl/install) with Ubuntu and do everything inside it. Linux: any terminal. |
| git | Version control | `git --version` to check; otherwise install from [git-scm.com](https://git-scm.com) or your package manager. |
| Python 3.12 | Main language for labs | [python.org](https://www.python.org), or let `uv` install it (`uv python install 3.12`). 3.11 works for most labs. Lab 4.3 needs 3.12 or older. |
| uv | Python environments and packages | [docs.astral.sh/uv](https://docs.astral.sh/uv/) |
| Node.js LTS | TypeScript/JS labs (Units 4–6) | [nodejs.org](https://nodejs.org) |
| Docker or Podman | Containers (Modules 10, 15, 20, 23, 24, P2, P3) | [docker.com](https://www.docker.com) or [podman.io](https://podman.io) |
| VS Code (or similar) | Editor | [code.visualstudio.com](https://code.visualstudio.com) |

## 2. A local model runtime

We use **[Ollama](https://ollama.com)** because it is the simplest option and exposes an OpenAI-compatible API that most tools understand. [llama.cpp](https://github.com/ggml-org/llama.cpp) and [LM Studio](https://lmstudio.ai) are fine alternatives.

```bash
# after installing Ollama
ollama --version
ollama pull <model>          # download a model
ollama run <model>           # chat with it in the terminal
curl http://localhost:11434/v1/models   # the local API other tools use
```

### Choosing a model for your hardware

Use **quantized** builds (4-bit, e.g., `Q4_K_M`), which is Ollama's default for most models. Rough guidance:

| Your machine | Model size to use | Example families (check for current versions) |
|---|---|---|
| 8 GB RAM, no GPU | 1.5B–4B | Small Qwen coder models, small Llama or Gemma models |
| 16 GB RAM, or Apple Silicon with 16 GB | 7B–14B | Qwen coder 7B/14B, DeepSeek coder "lite" variants, gpt-oss-20b (tight fit) |
| 32 GB+ RAM, or a GPU with 16–24 GB VRAM | 20B–32B | Qwen coder 32B-class, Devstral, gpt-oss-20b |
| 64 GB+ unified memory, or multiple GPUs | 70B or mixture-of-experts | Larger open coding/agentic models |

Pull **two** models if you can: a **small** one (fast, makes frequent mistakes, good for failure-mode labs) and the **largest one your machine runs comfortably** (for project work).

### Context length

Agentic tools need long context. Ollama's default context window is small (historically 2,048–4,096 tokens; check the current default with `ollama show <model>`), so raise it for agent work:

```bash
# per session
OLLAMA_CONTEXT_LENGTH=16384 ollama serve
```

Module 03 explains why this matters.

## 3. AI coding tools

You'll use three kinds of tools during the course:

| Kind | What it does | Recommended open-source option |
|---|---|---|
| **Chat** | Ask questions, get explanations, paste snippets | `ollama run`, or [Open WebUI](https://github.com/open-webui/open-webui) |
| **Editor assistant** | Autocomplete and chat inside your editor | [Continue](https://continue.dev) (VS Code / JetBrains) |
| **Coding agent** | Reads your repo, edits files, runs commands, commits | [Aider](https://aider.chat) (terminal; simple, git-native). [OpenHands](https://github.com/All-Hands-AI/OpenHands) or [Cline](https://github.com/cline/cline) for more autonomous agents. |

### Aider with Ollama

```bash
uv tool install aider-chat
export OLLAMA_API_BASE=http://127.0.0.1:11434
cd my-project            # must be a git repo
aider --model ollama_chat/<model>
```

Aider commits each change it makes, so you can always run `git diff HEAD~1` to review it and `git reset` to undo it. That habit of reviewing every AI diff is the most important one in this course.

### Continue with Ollama

Install the Continue extension, then point it at Ollama in its config. Use a small model for autocomplete and a larger one for chat and edits.

## 4. If your hardware can't run models

- Use the course lab machines.
- Use a free tier from a hosted provider that serves **open-weight** models through an OpenAI-compatible API. All tools above accept a custom base URL and API key.
- Pair with a classmate for model-heavy labs.

Never paste secrets, credentials, or other people's personal data into any hosted service.

## 5. Safety rules for agents

Coding agents run real commands on your real machine. From day one:

1. **Work inside a git repo, on a branch.** You should always be able to throw away an agent's work.
2. **Prefer approval mode.** Review commands before the agent runs them, especially anything with `rm`, `sudo`, `curl | sh`, `git push`, or package installs.
3. **Keep secrets out of the repo.** Use `.env` files listed in `.gitignore`, and never give an agent production credentials.
4. **Sandbox autonomous runs.** When you let an agent run unattended (OpenHands, for example), run it in a container or VM.
5. **Bind local servers to `127.0.0.1`**, not `0.0.0.0`, unless you intend other machines to reach them.

## 6. Per-module extras

Install these when you reach the module. Use one `uv` virtual environment per lab or project.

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
