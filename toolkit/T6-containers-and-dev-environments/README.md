# T6: Containers & Dev Environments

> **Slides:** [lecture deck](../../slides/T6-containers-and-dev-environments/index.html), with animated image layers, cache hits, port publishing, and compose startup
> **Replaces / compresses:** the "works on my machine" knowledge new engineers usually learn painfully in their first month: images, containers, Dockerfiles, compose, volumes, and dev containers.
> **Time:** 90-minute workshop (Semester 1, week 13) + 2–3 hours of practice
> **Prerequisites:** [10 Operating systems](../../modules/10-operating-systems/) (processes, files, permissions), [12 Networking](../../modules/12-networking-and-the-web/) (ports, localhost), [T5 Command-line power tools](../T5-command-line-power-tools/)

## Key terms (plain language)

- **Operating system (OS) and kernel:** the OS is the base software on a computer (Linux, macOS, Windows). Its **kernel** is the core part that controls hardware and decides which programs get CPU, memory, files, and network access.
- **Process:** one running program. **Root** is the all-powerful administrator account on Linux; a process running as root can change anything on its system.
- **Dependency / runtime / library:** a *library* is code written by someone else that your program uses; a *dependency* is any library or tool your program needs; the *runtime* is the program that executes your code (for Python, the `python` interpreter).
- **Environment variable:** a named setting (like `SECRET_KEY=abc`) handed to a program when it starts, outside its source code.
- **Port:** a numbered door on a machine (0-65535) that one program listens on for network connections. `localhost` / `127.0.0.1` means "this same machine". **Docker** is the tool that builds and runs containers; its background service, the **Docker daemon** (a *daemon* is a program that runs continuously in the background), does the actual work when you type a `docker` command.
- **Database, cache:** a *database* (Postgres) stores data permanently; a *cache* (Redis) keeps frequently used data in fast memory. Both are separate server programs your app connects to over the network.
- **YAML:** a plain-text format for settings, written as indented `key: value` lines and `- item` lists. `compose.yaml` uses it.
- **CI (continuous integration):** an automated service that builds and tests your code on a clean machine every time you push changes.
- **Shell / terminal command:** you type commands in the terminal (taught in [T5](../T5-command-line-power-tools/)); a *flag* such as `-d` or `--rm` is an option that changes what a command does.

## Why this matters

Your app works on your laptop. On a teammate's machine it crashes because they have Python 3.10, not 3.12. In CI it fails because Postgres isn't installed. In production it fails because an environment variable is missing. Every one of these is the same problem: **the environment is part of the program, and nobody wrote it down.**

A container image *is* that environment written down (a **repository**, or "repo", is the folder of project files tracked by Git; the Dockerfile lives there next to your code): the operating system libraries, the language runtime, the dependencies, and your code, built from a text file (`Dockerfile`) that lives in the repository and gets reviewed like code. Run the same image on any machine and you get the same behavior. `docker compose up` turns "install Postgres 16 and Redis 7 and configure them" into one command.

AI assistants write Dockerfiles constantly, and their output usually *works*. That's the trap. The typical AI Dockerfile runs as root, uses `python:latest`, is ten times larger than it needs to be, rebuilds every dependency on every code change, bakes a password into a layer anyone with the image can read, and publishes your database to the whole network. None of that shows up as an error. You have to know what to look for.

## Learning objectives

After this module, students can:

- **Explain** what a container is (an isolated process sharing the host kernel), how it differs from a VM, and how an image differs from a container.
- **Read and write** a Dockerfile line by line, predicting which layers are rebuilt and which come from cache when a file changes.
- **Build** small, safe images: pinned slim base, dependency layer before source, no build tools at run time, non-root user, exec-form `CMD`, `.dockerignore`.
- **Run and inspect** containers with `run`, `ps`, `logs`, `exec`, `stop`, and `rm`.
- **Publish ports safely** (`127.0.0.1:8080:8080`) and explain why `8080:8080` exposes a service to every machine on the network.
- **Persist data** with named volumes and share code with bind mounts, and know which survives `docker compose down -v`.
- **Pass configuration and secrets** at run time through environment variables and `.env` files, never in the image.
- **Compose** a multi-service stack (app + Postgres + Redis) with healthchecks and `depends_on: condition: service_healthy`.
- **Review** AI-generated Dockerfiles and compose files for size, security, and reproducibility problems.

## Core concepts

### 1. Why containers: reproducibility and isolation

| Without containers | With containers |
|---|---|
| "Install Python 3.12, then Postgres 16, then…" in a README nobody updates | `docker compose up` |
| Two projects need different Postgres versions on one laptop | Each runs its own container |
| CI's environment drifts from yours | CI runs the same image |
| "It worked on my machine" | The image *is* the machine |

### 2. Containers vs. virtual machines

A **virtual machine** (VM) emulates a whole computer in software and runs a full guest operating system with its own kernel. It's heavy (gigabytes, boots in tens of seconds) but strongly isolated.

A **container** is an ordinary process on the host that the kernel *isolates*: *namespaces* (a kernel feature) give it its own private view of process IDs, the filesystem, and the network, and *cgroups* (control groups, another kernel feature) limit its CPU and memory. It shares the host kernel, so it starts in milliseconds and adds little overhead. On macOS and Windows, Docker Desktop (the Docker app for those systems) runs a small Linux VM, because containers need a Linux kernel, and your containers run inside it.

**Consequence:** a container is isolation, not a security boundary as strong as a VM. A process running as root inside a container is much closer to root on the host than a root user in a VM. That's one reason to run as a non-root user.

### 3. Images vs. containers

- An **image** is a read-only template (think of a frozen snapshot of a computer's files): a stack of filesystem **layers** plus metadata (default command, environment, exposed ports). It's identified by a name and tag (`python:3.12-slim`) and, precisely, by a content digest (`sha256:…`, a fingerprint computed from the image's contents, so any change gives a different digest). A *tag* is a human-friendly label after the colon, like `3.12-slim`. Images are stored on a **registry** (a server that hosts images, such as Docker Hub) and downloaded with a *pull*.
- A **container** is a running (or stopped) instance of an image, with a thin writable layer on top. Delete the container and that writable layer is gone.

The relationship is like a class and its objects: one image, many containers.

### 4. A Dockerfile, line by line

A **Dockerfile** is a text file of build instructions, one per line, each starting with an uppercase keyword (`FROM`, `RUN`, ...). Docker executes them in order to produce an image. Here is a short reference for the keywords below: `FROM` picks the starting image; `RUN` executes a command while building; `WORKDIR` sets the current directory (like `cd`); `COPY` copies files from your project into the image; `USER` sets which account the app runs as; `EXPOSE` records which port the app uses; `CMD` is the command that runs when a container starts. `PID 1` is the first process in the container, and `SIGTERM` is the polite "please shut down" message the OS sends a process (`SIGKILL` is the forced kill, which can't be refused).

```dockerfile
# 1. base image: pinned version, slim variant
FROM python:3.12-slim
# 2. a non-root user (rarely changes, so it goes early)
RUN useradd --create-home --uid 10001 appuser
# 3. cd /app (created if missing)
WORKDIR /app
# 4. ONLY the dependency list first...
COPY app/requirements.txt app/requirements.txt
# 5. ...so this slow layer stays cached when the code changes
RUN pip install --no-cache-dir -r app/requirements.txt
# 6. now the source, which changes often
COPY app/ app/
# 7. the app runs as this user, not root
USER appuser
# 8. documentation only: EXPOSE publishes nothing
EXPOSE 8080
# 9. exec form: the app is PID 1 and receives SIGTERM
CMD ["python", "app/app.py"]
```

Dockerfile comments must be on their own line. `RUN pip install x  # comment` passes `# comment` to the shell (harmless there), but on `COPY` or `EXPOSE` the text after `#` is treated as more arguments.

**Layers and caching.** (A *layer* is one saved set of file changes; an image is a stack of them. The *cache* is Docker's memory of previous results.) Each `RUN`, `COPY`, and `ADD` produces a filesystem layer; the other instructions only set metadata. When you rebuild, Docker reuses a step from cache **if the instruction and its inputs (for `COPY`, the copied files' contents) are unchanged, and every step before it was also a cache hit**. The first miss invalidates everything after it. So order instructions from *least* to *most* frequently changing:

| You edit | Bloated order (`COPY . .` then `pip install`) | Good order (requirements, install, then source) |
|---|---|---|
| `app/app.py` | `COPY . .` misses, so the install reruns (minutes) | Only step 6 onward reruns (seconds) |
| `requirements.txt` | Install reruns | Install reruns (correctly) |

**Small images.** `python:3.12` is about 1 GB; `python:3.12-slim` is about 150 MB. Smaller images pull faster, start faster, and contain fewer packages with vulnerabilities. Additional techniques: `--no-cache-dir` for `pip` (Python's package installer; this stops it keeping download files nobody needs); `apt-get` is the package installer on Debian/Ubuntu Linux, so the `apt-get update && ... && rm -rf /var/lib/apt/lists/*` pattern downloads the package list, installs, then deletes the list, all in `apt-get update && apt-get install -y --no-install-recommends … && rm -rf /var/lib/apt/lists/*` **one** `RUN`; and **multi-stage builds**, which compile in a big image and copy only the result into a small one.

**Deleting in a later layer doesn't shrink the image.** Layers are stacked, so `RUN rm big.tar` in a later layer hides the file but the earlier layer still contains it. The same applies to secrets: an `ENV SECRET_KEY=…` or a `COPY .env` stays in the image history forever, readable by anyone who can pull the image (`docker history`, `docker save`).

**Pinned base images.** `python:latest` means "whatever was newest when this machine last pulled". Two builds a month apart can get different Python versions. Pin a tag (`python:3.12-slim`) at minimum; pin a digest (`python:3.12-slim@sha256:…`) for full reproducibility, and update it deliberately.

**`.dockerignore`** keeps files out of the build context: `.env`, `.git`, `node_modules/`, `__pycache__/`, large data. Without it, `COPY . .` copies your secrets and your Git history into the image.

### 5. Running containers

```bash
docker build -t tix:dev .                     # build an image from ./Dockerfile, tag it tix:dev
docker images                                 # list images and their sizes
docker run --rm -d --name tix -p 127.0.0.1:8080:8080 --env-file .env tix:dev
docker ps                                     # running containers (-a: include stopped)
docker logs -f tix                            # stdout/stderr of the container (-f: follow)
docker exec -it tix sh                        # a shell inside the running container
docker stop tix                               # SIGTERM, then SIGKILL after 10 s
docker rm tix                                 # delete a stopped container (--rm did this for us)
```

`docker stop` sends SIGTERM to PID 1. With shell-form `CMD python app.py`, PID 1 is `/bin/sh`, which doesn't forward the signal, so every stop waits the full 10 seconds and then kills the app without a clean shutdown. Use exec form: `CMD ["python", "app.py"]`.

### 6. Ports: 127.0.0.1 vs. 0.0.0.0

Inside its own network namespace, the app must listen on `0.0.0.0`, meaning all of the *container's* interfaces. If it listens on `127.0.0.1`, only processes inside the container can reach it, and `-p` forwarding from the host won't work.

**Publishing** (`-p` or compose `ports:`) is what exposes it on the *host*:

| Publish spec | Who can connect |
|---|---|
| `"127.0.0.1:8080:8080"` | Only programs on your machine |
| `"8080:8080"` | **Anyone who can reach your machine**: the café Wi-Fi, the office network, the internet if you're on a cloud VM |
| (no `ports:`) | Only other containers on the same compose network |

Databases and caches almost never need to be published at all. The app reaches them by service name (`db:5432`) on the compose network. Docker also inserts its own firewall rules, so on Linux a published `0.0.0.0` port can bypass a host firewall like `ufw`.

### 7. Volumes and bind mounts

| | Named volume (`pgdata:/var/lib/postgresql/data`) | Bind mount (`./app:/app/app`) |
|---|---|---|
| Lives in | Docker's storage, managed by Docker | A directory on your host |
| Use for | Database files and other data that must outlive containers | Live-editing source code during development |
| Survives `docker compose down` | Yes | Yes (it's your directory) |
| Survives `docker compose down -v` | **No: `-v` deletes named volumes** | Yes |

A container's own writable layer is deleted with the container. If your database has no volume, `docker compose down` deletes your data.

### 8. Environment variables and secrets

Configuration that changes between environments (hostnames, ports, feature flags, credentials) comes from **environment variables** at run time, following the [twelve-factor](https://12factor.net/config) convention. With compose:

```yaml
services:
  app:
    env_file: .env                  # SECRET_KEY=..., git-ignored
    environment:
      DB_HOST: db                   # non-secret config can be inline
  db:
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set it in .env}   # fail loudly if missing
```

Commit `.env.example` with placeholder values; git-ignore `.env`. Environment variables are still visible to anyone who can run `docker inspect`. Production systems use a secrets manager or Docker/Kubernetes secrets (mounted files), but the rule is the same: **the image never contains the secret.**

### 9. docker compose: a multi-service stack

```yaml
services:
  app:
    build: .
    ports: ["127.0.0.1:8080:8080"]
    depends_on:
      db:    { condition: service_healthy }
      cache: { condition: service_healthy }
  db:
    image: postgres:16-alpine
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U tix"], interval: 2s, retries: 15 }
    volumes: [pgdata:/var/lib/postgresql/data]
  cache:
    image: redis:7-alpine
    healthcheck: { test: ["CMD", "redis-cli", "ping"], interval: 2s, retries: 15 }
volumes:
  pgdata:
```

Compose creates a private network where each service is reachable **by its name** (`db`, `cache`). A plain `depends_on: [db]` waits only until the db *container has started*, and Postgres needs a few more seconds before it accepts connections. `condition: service_healthy` waits for the healthcheck to pass. Even so, your app should retry connections, because dependencies also restart in production.

Daily commands: `docker compose up -d --build`, `ps`, `logs -f app`, `exec db psql -U tix`, `down`, and `config` (prints the fully resolved file, useful for checking variable substitution).

### 10. Dev containers

A **dev container** (`.devcontainer/devcontainer.json`) describes the *development* environment: the image, editor extensions, forwarded ports, and a setup command. VS Code, GitHub Codespaces, and JetBrains IDEs can open the repo inside it, so a new teammate goes from `git clone` to a working debugger in minutes. It's also a good sandbox for AI agents: the agent's commands run in a container, not directly on your laptop.

### 11. Debugging containers

| Symptom | First commands |
|---|---|
| Container exits immediately | `docker ps -a` (exit code), `docker logs <name>` |
| "Connection refused" from the host | Is the port published? Does the app listen on `0.0.0.0` *inside*? `docker port <name>` |
| App can't reach the database | Use the service name, not `localhost`; is the db healthy? `docker compose ps` |
| "Works with `docker run`, not in compose" | `docker compose config` to see the real env and ports |
| Need to look around | `docker exec -it <name> sh` (slim images may lack `bash`, `curl`, `ps`) |
| Build is slow every time | Read the build output for the first non-`CACHED` step; reorder |
| Permission denied writing files | You're running as non-root (good); `chown` the directory in the Dockerfile |

Inside a container, `localhost` is the container itself, not your laptop and not the database container.

## What we skip (and why)

- **Kubernetes.** It's an orchestrator for many containers across many machines. You need to understand images, containers, ports, volumes, and healthchecks first, and those concepts carry over directly. [Module 20](../../modules/20-delivery-ci-cd-and-deployment/) covers deployment.
- **Container internals beyond the idea** (writing namespaces and cgroups by hand, overlay filesystems). Module 10 covers the operating-system concepts.
- **Image registries and publishing.** Pushing images is a deployment concern; the rules (pin, scan, no secrets) are the same.
- **Podman, containerd, and other runtimes.** The commands and file formats are nearly identical; what you learn here transfers.

## How AI gets this wrong

| Failure | Example | Detect / prevent |
|---|---|---|
| **Huge images** | `FROM python:latest` (about 1 GB), plus `build-essential`, `vim`, `git` | Slim base; no dev tools at run time; `docker images` |
| **Running as root** | No `USER` line | `USER appuser`; `docker run --rm img id` should not print `uid=0` |
| **Secrets baked into layers** | `ENV SECRET_KEY=dev-secret-123`, `COPY . .` with `.env` present | `.dockerignore`; run-time env; `docker history` |
| **Ports on 0.0.0.0** | `ports: ["5432:5432"]`, a database exposed to the network | `127.0.0.1:` prefix; don't publish databases at all |
| **`latest` tags** | `image: redis` or `postgres:latest` | Pin versions; digest for full reproducibility |
| **Cache-busting order** | `COPY . .` before `pip install` | Dependency manifest first, source last |
| **Stale apt layers** | `RUN apt-get update` on its own line | `update && install && rm -rf /var/lib/apt/lists/*` in one `RUN` |
| **Shell-form CMD** | `CMD python app.py`: `docker stop` takes 10 s and kills uncleanly | `CMD ["python", "app.py"]` |
| **"Ready" confused with "started"** | `depends_on: [db]` and a crash on first boot | Healthchecks + `service_healthy`, plus retries in the app |
| **No volume for the database** | Data vanishes on `docker compose down` | Named volume; know what `down -v` deletes |
| **`localhost` inside a container** | `DB_HOST=localhost` in compose | Use the service name |

## Labs (open-source LLM)

### Lab T6.1: Containerize the tix stack

- **Goal:** Turn a bloated, unsafe Dockerfile and a fragile compose file into a small, safe, reliable stack.
- **Setup:** [`lab/`](lab/): `app/app.py` (standard-library web service), `Dockerfile.bloated`, `compose.yaml` (three marked GAPs), `.env.example`, and two static checkers, [`check_dockerfile.py`](lab/check_dockerfile.py) and [`check_compose.py`](lab/check_compose.py). The checkers need no Docker, so every part can be graded on any machine. With Docker installed, students also measure image sizes and cache behavior.
- **Steps:** follow [`lab/TASKS.md`](lab/TASKS.md): run the app bare; critique `Dockerfile.bloated` line by line; write a `Dockerfile` and `.dockerignore` that pass the checker; close the three compose GAPs (health-gated startup, a Postgres volume, a Redis healthcheck); optionally add a dev container.
- **What to look for:** the AI-failure table above. `Dockerfile.bloated` contains nearly all of it.
- **Deliverable:** your `Dockerfile`, `.dockerignore`, fixed `compose.yaml`, checker output showing `0 fail`, and `NOTES.md` with the critique, answers, and measurements.

### Lab T6.2: Review the AI's stack

- **Goal:** Catch the failure modes in a fresh AI-generated Dockerfile and compose file before a checker does.
- **Steps:** ask your local model for "a Dockerfile and docker-compose.yml for a Python web app with Postgres and Redis". Review it by hand with the checklist below, then run both checkers. Compare what each found. Ask the model to "review for security and image size" without hints and record whether it finds its own problems.
- **Deliverable:** the raw AI output, your review, the checker comparison, and the model's self-review.

### Lab T6.3: Containerize your project

- **Goal:** Make your P1 or P2 project start with one command on a fresh machine.
- **Steps:** add a `Dockerfile`, `.dockerignore`, `compose.yaml` (with its database, if any), `.env.example`, and a README section "Run locally". Have a classmate clone the repo and run it from scratch, following only your README. Fix every place they get stuck.
- **Deliverable:** the files, and the classmate's notes on where they got stuck.

## Review checklist

- [ ] Base image pinned to a version (not `latest`, not untagged), slim or alpine where possible?
- [ ] Dependency manifest copied and installed **before** the source code?
- [ ] No compilers, editors, or Git in the runtime image (or a multi-stage build)?
- [ ] `apt-get update && install && rm -rf /var/lib/apt/lists/*` in a single `RUN`; `pip install --no-cache-dir`?
- [ ] A `USER` line, so the app does not run as root?
- [ ] No secrets in `ENV`, `ARG`, copied files, or the compose file; `.env` git-ignored and in `.dockerignore`?
- [ ] Exec-form `CMD ["…"]`?
- [ ] Every published port prefixed with `127.0.0.1:`; databases and caches not published unless needed?
- [ ] Healthchecks on dependencies, and `depends_on` with `condition: service_healthy`?
- [ ] A named volume for every piece of data that must survive `docker compose down`?
- [ ] Services refer to each other by service name, not `localhost`?

## Exercises

1. In your own words: what's the difference between an image and a container? Between a container and a VM?
2. A Dockerfile has `COPY . .` on line 3 and `RUN pip install -r requirements.txt` on line 4. You change a comment in `app.py`. Which steps rerun? Reorder it so only one cheap step reruns.
3. `RUN wget big.tar.gz && tar xzf big.tar.gz` then, in a later line, `RUN rm big.tar.gz`. Does the image get smaller? Why not, and how do you fix it?
4. Why must the app listen on `0.0.0.0` **inside** the container, and why is `127.0.0.1:8080:8080` still safe?
5. An AI generated `ports: ["5432:5432"]` for Postgres with `POSTGRES_PASSWORD: postgres`. You're on a café network. What can a stranger do? Give two fixes.
6. Your app crashes on the first `docker compose up` with "connection refused" to the database but works on the second try. Explain and fix.
7. You run `docker compose down -v` and your local data is gone. What did `-v` do, and what would `down` alone have kept?
8. `docker stop` takes exactly 10 seconds every time. What's likely wrong in the Dockerfile?
9. ★ Write a two-stage Dockerfile: the first stage installs `build-essential` and builds wheels for your requirements; the second stage is `python:3.12-slim` and installs only the wheels. Explain what's in the final image and what isn't.
10. ★ `ENV SECRET_KEY=dev-secret-123` was in a Dockerfile, and the image was pushed to a shared registry. The line has since been deleted. List everything you need to do.

## Key takeaways

- An image is the environment written down. A container is a process running from it, isolated but sharing the host's kernel.
- Order Dockerfile instructions from least to most frequently changing. The first cache miss rebuilds everything after it.
- Small, pinned, non-root, exec-form, `.dockerignore`: the five habits that fix most AI Dockerfiles.
- Secrets come in at run time. Anything in a layer is in the image forever.
- Publish on `127.0.0.1`. `8080:8080` means the whole network.
- Named volumes outlive containers; `down -v` deletes them.
- "Started" is not "ready". Use healthchecks and `service_healthy`, and still retry in the app.

## Further reading

- [Docker docs: Building best practices](https://docs.docker.com/build/building/best-practices/)
- [Docker docs: Compose file reference](https://docs.docker.com/reference/compose-file/), including `depends_on` and `healthcheck`
- [Docker docs: Port publishing and mapping](https://docs.docker.com/engine/network/port-publishing/)
- [The Twelve-Factor App: Config](https://12factor.net/config)
- [Development Containers specification](https://containers.dev/)
- [OWASP Docker Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html)
