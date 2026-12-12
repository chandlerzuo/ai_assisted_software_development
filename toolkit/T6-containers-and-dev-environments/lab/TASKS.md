# T6 Lab: Containerize the tix stack

**Terms you will meet:** a *container* is an isolated running process created from an *image* (a read-only snapshot of an app plus its files); a *Dockerfile* is the text recipe for building an image; *Docker Compose* starts several containers together from `compose.yaml`; *Postgres* is a database and *Redis* a fast in-memory cache; an *environment variable* is a named setting passed to a program when it starts; *stdlib* means Python's built-in library, with nothing extra installed. See the [README](../README.md) key terms if any are unclear.

You get a small working web app (`app/app.py`, Python standard library only) and a broken container setup around it. Your job is to make the image small, safe, and reproducible, and to make the three-service stack start reliably.

```
lab/
├── app/app.py            # the service: /healthz, /readyz, /visits, /config
├── app/requirements.txt  # empty for now (stdlib only); P2 will add pinned deps
├── Dockerfile.bloated    # what an AI assistant produced. Don't use it; fix it.
├── compose.yaml          # app + Postgres + Redis, with 3 marked GAPs
├── .env.example          # copy to .env and change the values
├── check_dockerfile.py   # static checks for your Dockerfile (no Docker needed)
└── check_compose.py      # static checks for compose.yaml (no Docker needed)
```

**Ground rules**

- Every published port binds to `127.0.0.1`. Nothing in this lab should be reachable from another machine.
- Secrets live in `.env` (git-ignored) and nowhere else: not in the Dockerfile, not in `compose.yaml`, not in the image.
- The checkers are necessary, not sufficient. Passing them doesn't prove the stack works; `docker compose up` and `curl` do.

## Part 0: Run the app without Docker (10 min)

Before you containerize something, know what "working" looks like.

```bash
cd lab                     # cd = change directory
# VAR=value before a command sets an environment variable for that run only
SECRET_KEY=dev APP_HOST=127.0.0.1 python3 app/app.py
# in another terminal
# curl sends a web request and prints the reply; -s = silent (no progress bar), -i = also show the status line and headers
curl -s http://127.0.0.1:8080/healthz     # {"status": "alive"}            200
curl -s -i http://127.0.0.1:8080/readyz   # {"db": false, "cache": false}  503 (no DB or Redis yet)
```

1. Run it without `SECRET_KEY`. What happens, and why is failing at startup better than failing at the first request?
2. (`/healthz` and `/readyz` are *HTTP endpoints*: URL paths that the app answers; 200 and 503 are HTTP status codes meaning OK and "service unavailable".) In one sentence each: what is the difference between `/healthz` (liveness) and `/readyz` (readiness)? Which one should a load balancer (a server that spreads incoming requests across copies of an app) use to decide whether to send traffic?

## Part 1: Fix the bloated Dockerfile (40 min)

```bash
python3 check_dockerfile.py Dockerfile.bloated     # 8 fail, 6 warn
```

1. **Read before you fix.** For every line of `Dockerfile.bloated`, write in `NOTES.md` what it does and what's wrong with it. There are at least eight problems. The checker finds most of them, but not all. For example, it can't tell that this app needs no compiler at all (its requirements file is empty), and it doesn't know that `EXPOSE` publishes nothing by itself.
2. Write a new `Dockerfile` that:
   - uses a **pinned, slim** base image (`python:3.12-slim`; bonus: pin by digest);
   - copies `app/requirements.txt` and installs dependencies **before** copying the source, so code edits don't re-run the install;
   - installs nothing it doesn't need at run time (no `vim`, `git`, `build-essential`);
   - contains **no secrets**: `SECRET_KEY` comes from `.env` at run time;
   - creates and switches to a **non-root user**;
   - uses **exec-form** `CMD ["python", "app/app.py"]`;
   - optionally has a `HEALTHCHECK` that calls `/healthz`.
3. Write a `.dockerignore` that excludes at least `.env`, `.git`, `__pycache__/`, and `Dockerfile.bloated`.
4. `python3 check_dockerfile.py Dockerfile` should print `0 fail`. Explain any remaining WARN lines in `NOTES.md`, or fix them.

**If you have Docker**, measure it:

```bash
docker build -f Dockerfile.bloated -t tix:bloated .
docker build -t tix:slim .
docker images tix                                   # record both sizes
docker history tix:bloated | head                   # which layers are big?
docker run --rm tix:slim id                         # uid should NOT be 0
docker run --rm tix:bloated env | grep SECRET       # the bloated image leaks SECRET_KEY
docker run --rm tix:bloated ls -a /app              # ...and .env, if you created one
```

Then change one line in `app/app.py`, rebuild both images, and record which steps say `CACHED`. Explain the difference.

## Part 2: Close the compose GAPs (30 min)

```bash
# cp = copy a file
cp .env.example .env          # then edit both values
python3 check_compose.py compose.yaml    # 4 fail
```

1. **GAP 1: startup order.** `depends_on` with a plain list waits only for the containers to *start*. Postgres takes a few seconds after starting before it accepts connections. Change it to `condition: service_healthy` for both `db` and `cache`.
2. **GAP 2: data persistence.** Add a **named volume** for Postgres (`pgdata:/var/lib/postgresql/data`) and declare it under a top-level `volumes:` key.
3. **GAP 3: Redis healthcheck.** Add one using `redis-cli ping`.
4. `python3 check_compose.py compose.yaml` should print `0 fail`.

**If you have Docker:**

```bash
docker compose up -d --build
docker compose ps                         # all three should be "healthy" or "running"
curl -s http://127.0.0.1:8080/readyz      # {"db": true, "cache": true}
curl -s http://127.0.0.1:8080/visits      # run it three times
docker compose logs app --tail 20
docker compose down                       # containers gone...
docker compose up -d
docker volume ls                          # ...but the pgdata volume is still there
docker compose down -v                    # -v deletes volumes too. Know what you're deleting.
```

Prove the port is local-only (`lsof` and `ss` list programs listening on network ports; `grep` filters lines; `|` pipes one command's output into the next): `lsof -iTCP:8080 -sTCP:LISTEN` (macOS/Linux) or `ss -ltnp | grep 8080` (Linux) should show `127.0.0.1:8080`, not `*:8080` or `0.0.0.0:8080`.

Question for `NOTES.md`: inside the container, the app listens on `0.0.0.0:8080`. Why is that necessary, and why is it still safe here? (Hint: the container's own network interface vs. the host's port publishing.)

## Part 3: Dev container (20 min, optional)

Add `.devcontainer/devcontainer.json` (a *dev container* is a container used as your development environment; the JSON file describes it) so a teammate can open the repo in VS Code (or any dev-container tool) and get a ready Python environment:

- `"image": "mcr.microsoft.com/devcontainers/python:3.12"` (a pinned tag, not `latest`);
- `"forwardPorts": [8080]` (makes the container's port reachable from your machine);
- `"postCreateCommand"` that installs `app/requirements.txt`;
- **no secrets** in the file. Document in the README that each developer creates their own `.env`.

Write two sentences: what problem does a dev container solve that the `Dockerfile` doesn't?

## Part 4: AI round (30 min)

Use your local model (7B+).

1. Prompt: *"Write a Dockerfile and docker-compose.yml for a Python web app on port 8080 with Postgres and Redis."* Save the output unedited as `ai/Dockerfile` and `ai/compose.yaml`.
2. Before running any checker, review it by hand against the [review checklist](../README.md#review-checklist) and list every issue you find.
3. Run both checkers on it. Which issues did the checkers catch that you missed? Which did you catch that they missed?
4. Ask the model to fix the issues **without telling it what they are** ("review this for security and image size"). Did it find them? Did the fix introduce anything new?

Typical findings: `python:latest` or `python:3`; no `USER`; `ports: "8080:8080"` (all interfaces) and `"5432:5432"` (your database exposed to the network); `POSTGRES_PASSWORD: password` in plain text; `depends_on` without health conditions; `pip install` without `--no-cache-dir`; no `.dockerignore`.

## Deliverables

- `Dockerfile`, `.dockerignore`, fixed `compose.yaml` (and optional `.devcontainer/devcontainer.json`)
- Output of both checkers on your files, showing `0 fail`
- `NOTES.md`: the line-by-line critique of `Dockerfile.bloated`, answers to the questions above, and (if you used Docker) image sizes before and after and the cache-hit experiment
- `ai/` folder with the model's output, your review, and the checker comparison

**Never commit `.env`.** (A *commit* is a saved snapshot in Git history, so anything committed is kept forever.) Run `git status` before every commit and confirm it isn't listed.
