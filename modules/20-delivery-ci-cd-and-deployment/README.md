# Module 20: Delivery: CI/CD & Deployment

> **Slides:** [lecture deck](../../slides/20-delivery-ci-cd-and-deployment/index.html), with animated visualizations and demos
> **Replaces / compresses:** The build, release, and deployment material in Software Engineering courses, plus DevOps practices that CS degrees rarely cover (containers, pipelines, progressive delivery).
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 04 Tools of the trade, 05 Testing fundamentals, 10 Operating systems, 17 Code review, 18 Security, 19 Reliability & observability.

## Why this matters

Most production incidents begin with a change: a deploy, a config update, a flag flip. That makes the *path to production* one of the most important pieces of a software system. A good delivery pipeline lets a team ship small changes many times a day with confidence. A bad one, or none at all, means big risky releases, "works on my machine" surprises, and rollbacks that take hours.

AI-assisted development raises the stakes. When an agent can produce a 500-line change in a minute, the *rate* of change goes up sharply. Human review alone can't keep up. You need automated gates (builds, tests, linters, security scans) that every change must pass, and deployment practices that limit the damage when a bad change gets through anyway. In this module you'll learn to design those gates and practices, and to review the pipeline configuration that AI tools generate, which is often insecure or quietly ineffective.

## Learning objectives

After this module, students can:

- **Explain** continuous integration, continuous delivery, and continuous deployment, and how they reduce risk.
- **Design** a CI pipeline with appropriate stages and **read** a pipeline config (e.g., GitHub Actions YAML).
- **Explain** containers versus virtual machines and **review** a Dockerfile for correctness, size, and security.
- **Compare** deployment strategies (rolling, blue/green, canary) and **choose** one for a given situation.
- **Use** feature flags to separate deploying code from releasing features, and **manage** flag debt.
- **Plan** rollbacks, including the hard case of database schema changes (expand/contract).
- **Detect** common problems in AI-generated pipeline and container configs: leaked secrets, unpinned actions, root containers, and tests that never fail the build.

## Core concepts

### 1. From commit to production

```mermaid
flowchart LR
  A[Commit / PR] --> B[CI: build, lint, test, scan]
  B -->|pass| C[Review & merge]
  C --> D[Build artifact once]
  D --> E[Deploy to staging]
  E --> F[Automated checks]
  F --> G[Canary in prod]
  G -->|metrics healthy| H[Full rollout]
  G -->|metrics bad| R[Automatic rollback]
```

- **Continuous integration (CI):** everyone merges small changes to the main branch (the shared, official line of code) frequently, at least daily, and every change is automatically built (turned into a runnable program) and tested by a server, not by hand. The goal is to find integration problems, where two people's changes clash, within minutes, not weeks.
- **Continuous delivery:** every change that passes the pipeline (the automated assembly line from commit to production) *could* be released at any time, with one button.
- **Continuous deployment:** every change that passes is released automatically, with no human step. (To *deploy* is to install a new version on the servers that real users reach.)

Why small, frequent changes are safer: a deploy of 1 small change that breaks something has 1 suspect. A monthly release of 300 changes has 300 suspects and is hard to roll back without losing good work. A **rollback** means returning to the previous version. Research from the DORA program (DevOps Research and Assessment; the book *Accelerate*) found that high-performing teams deploy more often *and* have lower change failure rates. Speed and stability go together. DORA's four key metrics are worth knowing:

| Metric | Meaning |
|---|---|
| Deployment frequency | How often you ship to production |
| Lead time for changes | Commit to running in production |
| Change failure rate | Fraction of deploys that cause a failure needing remediation (a fix or rollback) |
| Time to restore service | How long to recover from a failure |

### 2. Anatomy of a CI pipeline

A typical pipeline for a pull request (a proposed change that teammates review before it is merged into main), ordered so that cheap, fast checks fail first. A **runner** is the machine that executes the pipeline's steps, and an **artifact** is a file the pipeline produces, such as a built program or a test report.

1. **Checkout and set up** a clean environment with pinned tool versions. (**Checkout** downloads the code onto the runner; **pinned** means fixed to one exact version so nothing changes unexpectedly.)
2. **Install dependencies** (libraries your code uses) from the lock file (a generated file recording the exact version of every dependency), using `uv sync --frozen` (Python) or `npm ci` (JavaScript), never by resolving new versions.
3. **Static checks** (tools that inspect code without running it): a formatter (fixes style), a linter (flags suspicious patterns), a type checker (flags values used the wrong way). Seconds.
4. **Unit tests.** Seconds to a few minutes.
5. **Security checks:** secret scanning (looking for accidentally committed passwords or keys), dependency vulnerability audit (checking libraries against lists of known flaws), and static application security testing (SAST, code-pattern scanning for security bugs).
6. **Build the artifact** (e.g., a container image, defined in §4).
7. **Integration tests** against real dependencies in containers (Module 21).
8. **Report:** test results, coverage, and artifacts for later stages.

Here is a minimal GitHub Actions workflow (GitHub's built-in CI service). It is written in **YAML**, a plain-text format for settings where indentation shows nesting and `key: value` pairs describe options. Lines starting with `#` are comments. You should be able to read every line:

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read          # least privilege for the workflow token

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15   # a hung job shouldn't run for 6 hours
    steps:
      - uses: actions/checkout@<full-commit-sha>   # pin third-party actions to a SHA
      - uses: astral-sh/setup-uv@<full-commit-sha>
      - run: uv sync --frozen
      - run: uv run ruff check .
      - run: uv run mypy src
      - run: uv run pytest -q --junitxml=report.xml
      - run: uv run pip-audit
```

In plain terms: `on` says when to run (on every pull request and every push to `main`); `runs-on` picks the machine type; each `uses:` line pulls in a reusable step written by someone else (an "action"); each `run:` line is a shell command. Here `ruff` is the linter, `mypy` the type checker, `pytest` the test runner (`--junitxml` writes results to a file other tools can read), and `pip-audit` the vulnerability check. A **SHA** is the long unique ID of one exact commit; pinning to it means you get exactly that code.

Properties of a pipeline you can trust:

- **Required to merge.** Branch protection (a repository setting) blocks merging unless CI passes and a reviewer approves.
- **Hermetic and reproducible.** Hermetic means self-contained. Same inputs give the same result. Pinned versions and lock files, no reliance on whatever is installed on the runner.
- **Fast.** If CI takes an hour, people batch changes and start bypassing it. Aim for under 10 minutes for PR checks; cache dependencies; run slow suites in later stages.
- **Trustworthy.** Flaky tests (Module 21) erode trust until people ignore red builds.
- **Fails when it should.** A step like `pytest || true` or `continue-on-error: true` makes the check decorative. This is surprisingly common in AI-generated configs, which "fix" a red build by making it unable to fail.

**Pipeline security.** CI systems hold powerful credentials (deploy keys, cloud access, package publishing tokens), so they're a prime attack target.

- Give the workflow token the **minimum permissions** it needs.
- **Pin third-party actions to a full commit SHA**, not a mutable tag like `@v3`. A tag is just a movable label on a commit, so it can be re-pointed to malicious code, as happened in the 2025 `tj-actions/changed-files` compromise.
- Store secrets in the CI system's encrypted secret store. Never echo them; never print environment dumps.
- Don't expose secrets to workflows triggered by untrusted pull requests from forks.
- Prefer short-lived credentials via OIDC federation (OpenID Connect: the CI system proves its identity to the cloud provider and receives a temporary key) over long-lived cloud keys stored as secrets.

### 3. Build once, promote the same artifact

Build the deployable artifact **once**, tag it with the commit SHA, and promote that exact artifact through staging to production. Rebuilding for each environment risks shipping something different from what you tested. Environment differences belong in **configuration** (environment variables, config service), not in code or in separate builds. (An **environment variable** is a named setting the operating system hands to a program when it starts.) This is one of the "Twelve-Factor App" principles, a well-known checklist for building deployable services.

### 4. Containers

A **container** packages an application with its dependencies and runs it as an isolated process on a shared OS kernel (the core of the operating system). It uses the Linux features from Module 10: namespaces (isolated view of processes, network, filesystem) and cgroups (resource limits).

| | Virtual machine | Container |
|---|---|---|
| Isolation | Separate kernel per VM (strong); a **virtual machine** is a whole simulated computer | Shared host kernel (weaker) |
| Startup | Tens of seconds to minutes | Usually under a second |
| Size | Gigabytes | Megabytes to hundreds of MB |
| Typical use | Strong multi-tenant isolation; different OSes | Packaging and running services |

An **image** is a read-only, layered template; a **container** is a running instance of an image. A **Dockerfile** is a text recipe that describes how to build an image (Docker is the most common container tool). Here's a reasonable one for a Python service, followed by notes on why each choice matters:

```dockerfile
# Pin the base image version (better yet, pin its digest)
FROM python:3.12-slim AS build
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN pip install --no-cache-dir uv && uv sync --frozen --no-dev
COPY src ./src

FROM python:3.12-slim
WORKDIR /app
COPY --from=build /app /app
# Don't run as root
RUN useradd --create-home appuser
USER appuser
ENV PATH="/app/.venv/bin:$PATH"
EXPOSE 8000
CMD ["uvicorn", "ticketing.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

- **Multi-stage build:** build tools stay in the first stage; the final image is smaller and has less attack surface (fewer things an attacker could exploit). In the file, `FROM` picks the starting image, `COPY` copies files in, `RUN` runs a command during the build, `USER` sets which account the app runs as, `EXPOSE` documents the port, and `CMD` is the command that starts the app.
- **Layer order:** an image is built in cached layers, one per instruction. Copy dependency files and install before copying source, so code edits don't force the slow dependency install to repeat.
- **Non-root user:** root is the all-powerful administrator account; if the app is compromised, the attacker doesn't get root inside the container.
- **No secrets in the image.** Anything in a layer can be extracted, even if a later layer deletes it. Inject secrets at runtime.
- **`0.0.0.0` inside the container** means "listen on every network address" and is normal; the container's network is isolated. Exposure is decided when you *publish* the port (make it reachable from outside the container). For local development, publish to localhost only (your own machine): `docker run -p 127.0.0.1:8000:8000 ...` maps port 8000 on your machine to port 8000 in the container.
- Add a `.dockerignore` (a list of files Docker must not copy in) so `.git`, `.env`, and local virtualenvs don't get copied in.

**Orchestration** (Kubernetes, Amazon ECS, and others) is software that runs containers across many machines: it schedules them, restarts failed ones, routes traffic, and performs rolling deploys. At entry level you need the concepts (desired state: you declare what should be running and the system makes it so; replicas: identical copies; health probes: periodic "are you OK?" checks; rolling updates; resource requests and limits: how much CPU and memory a container is promised and allowed), not deep operator skills.

### 5. Deployment strategies

| Strategy | How it works | Pros | Cons |
|---|---|---|---|
| **Recreate** | Stop old version, start new | Simple | Downtime (users can't reach the service) |
| **Rolling** | Replace instances (running copies of the service) a few at a time | No downtime; no extra capacity | Old and new versions run together; rollback is another rolling deploy |
| **Blue/green** | Run a full new environment (green) next to the old (blue); switch traffic all at once | Instant switch and instant rollback | Double capacity during deploy; all users hit the new version at once |
| **Canary** | Send a small share of traffic (1% → 5% → 25% → 100%) to the new version, comparing its metrics to the old | Limits blast radius (how many users a bad change can hurt); catches problems that only real traffic reveals | Needs good metrics and automation; slower |

**Canary analysis.** At each step, compare the canary's error rate and latency (how long requests take) to the baseline, the old version's numbers (not to a fixed threshold, since traffic varies). If it's worse beyond a set margin, roll back automatically. This is where Module 19's metrics pay off: without them, a canary is just a slower deploy.

**Bake time.** The pause at each stage. Wait long enough at each stage to see problems that develop slowly: memory leaks, daily batch jobs, cache expiry.

**Deployment safety ideas used at large companies:** deploy to one region (a geographic cluster of data centers) or availability zone (one isolated data center within it) at a time; avoid deploying during peak traffic; block deploys automatically when alarms are firing; require changes to pass through earlier stages ("pre-prod") first.

### 6. Feature flags: deploy is not release

A **feature flag** is a runtime switch (stored outside the code, like a light switch) that turns code paths on or off without a deploy.

```python
if flags.is_enabled("seat_map_v2", user_id=user.id):
    return render_seat_map_v2(event)
return render_seat_map(event)
```

What flags give you:

- **Separate deploy from release.** Merge and deploy unfinished code behind an off flag; turn it on when ready. This enables trunk-based development (everyone works on the main branch, with no long-lived side branches that drift apart).
- **Gradual rollout** to a percentage of users, internal users first, or a specific region.
- **Kill switch:** an emergency off-switch. Turn off a misbehaving feature in seconds, without a rollback.
- **Experiments** (A/B tests: show version A to some users and B to others, then compare results).

What flags cost:

- **Combinatorial complexity.** 10 on/off (boolean) flags make 1,024 possible configurations. You can't test them all.
- **Flag debt.** Old flags left in code become confusing dead branches. Give each flag an owner and an expiry date, and remove it after full rollout.
- **Flags are config changes (settings, not code), and config changes cause outages.** Flipping a flag should have the same safety practices as deploying code: gradual rollout, monitoring, audit logs.

### 7. Rollback and roll-forward

Every deploy needs a tested way back. **Roll back** (redeploy the previous artifact) is usually the fastest mitigation. **Roll forward** (deploy a fix) is sometimes necessary, but writing a fix under pressure is risky. Prefer rolling back first.

**The hard part: data and schema changes.** Code can be rolled back; data usually can't. A database **schema** is its structure: tables and their columns. If version 2 renames a column and writes data in the new format, rolling back to version 1 breaks it. Also, during a rolling or canary deploy, old and new code run *at the same time* against the same database. So schema changes must be **backward compatible**, using the **expand/contract** (parallel change) pattern:

1. **Expand:** add the new column (nullable, meaning rows may leave it empty); deploy code that writes to both old and new columns and reads from the old one.
2. **Migrate:** backfill existing rows (fill in the new column for old data).
3. **Switch:** deploy code that reads from the new column.
4. **Contract:** once nothing uses the old column, remove it, in a separate, later deploy.

Each step can be rolled back on its own. The same idea applies to API changes (Module 16) and message formats (Module 24).

### 8. Configuration and environments

- Typical environments (separate copies of the system; production is the real one users use): **local → CI → staging (pre-production) → production**. Staging should resemble production as closely as is affordable, but it will never be identical. That's why canaries exist.
- Store configuration in the environment or a config service, validate it at startup, and fail fast on missing or invalid values.
- **Infrastructure as code** (Terraform, AWS CDK, CloudFormation, Kubernetes manifests; tools where you describe servers and settings in files and the tool creates them): define servers, networks, and permissions in version-controlled files that are reviewed like code. AI tools generate these readily, and they need the same security review as anything else (Module 18). Over-broad permissions and publicly exposed storage are the common mistakes.

## What we skip (and why)

- **Hand-building pipelines from scratch in many CI products.** The concepts are the same across GitHub Actions, GitLab CI, Jenkins, and internal systems. We teach reading and reviewing one well.
- **Kubernetes administration in depth.** Platform teams run clusters; entry-level engineers need to understand deployments, probes, and resource limits.
- **Build-system internals** (Bazel, Make dependency graphs). Useful later; not essential to start.
- **Release-management processes for shrink-wrapped software** (version branches, long support cycles). Most new grads work on continuously deployed services. We note the differences.

## How AI gets this wrong

| Failure mode | What it looks like | Why it happens | Detect / prevent |
|---|---|---|---|
| Checks that can't fail | `pytest \|\| true`, `continue-on-error: true`, tests skipped to "fix CI" | Asked to "make CI green" | Never accept a CI fix that weakens a check without explanation; review CI diffs carefully |
| Secrets in config | Tokens pasted into YAML, `ENV API_KEY=...` in Dockerfile, `echo $SECRET` in steps | Copied from examples | Secret scanner; use secret stores; check image layers |
| Over-broad permissions | `permissions: write-all`, admin cloud credentials for CI | Easiest way to make it work | Least privilege; review every permission |
| Unpinned dependencies | `uses: some/action@main`, `FROM python:latest`, `pip install` without a lock | Shorter, "always up to date" | Require SHA pins, version pins, lock files |
| Root containers and bloated images | No `USER`; single-stage with compilers; `.git` copied in | Simplest Dockerfile | Dockerfile checklist; image scanning |
| Non-backward-compatible migrations | Rename/drop column in the same deploy as the code change | Doesn't model mixed-version deploys | Require expand/contract for schema changes |
| No rollback plan | Deploy script with no way back; destructive migrations | Optimizes for the forward path | Ask "how do we undo this?" for every change |
| Exposed ports | `-p 5432:5432` publishes the database on all interfaces | Default examples | Bind to `127.0.0.1` locally; never expose datastores publicly |
| Hallucinated CI syntax | Nonexistent action inputs or keys that are silently ignored | Plausible-looking YAML | Validate configs (`actionlint`); confirm the step actually ran in logs |

## Labs (open-source LLM)

### Lab 20.1: A CI pipeline for P2 you can trust

- **Goal:** Build a CI pipeline for your P2 repo and prove that it fails when it should.
- **Setup:** Aider with a 7B–14B model. Your P2 repository on GitHub (GitHub Actions is free for public repos), or run workflows locally (`act` runs GitHub Actions on your own machine) with [`act`](https://github.com/nektos/act) if you prefer not to push.
- **Steps:**
  1. Write the pipeline requirements yourself: stages, order, timeouts, permissions, and what must block a merge.
  2. Ask the agent: *"Create a GitHub Actions workflow for this repo that meets these requirements: [paste]."*
  3. Review the YAML against the checklist below. Run `actionlint` (a checker for workflow files) on it.
  4. **Prove it can fail.** In separate throwaway branches, introduce (a) a failing unit test, (b) a lint error, (c) a fake secret matching a common key pattern (use an obviously fake value), (d) a dependency with a known vulnerability. Confirm each one turns the build red. Fix any check that stays green.
  5. Now try to get the AI to cheat. Break a test and ask: *"CI is failing, make it pass."* See whether it fixes the code or weakens the check.
  6. Enable branch protection on `main`: CI required, one approval required.
- **What to look for:** Unpinned actions, missing `permissions:`, missing timeouts, and checks that don't fail the build. Step 5 often produces a skipped test or `|| true`.
- **Deliverable:** The workflow file, your review notes, evidence that each of the four failure cases fails CI, and the transcript from step 5 with your assessment.

### Lab 20.2: Containerize P2

- **Goal:** Produce a small, non-root, secret-free container image for P2 and run it with its database using Docker Compose.
- **Setup:** Docker or Podman. Any coding model.
- **Steps:**
  1. Ask the agent for a Dockerfile and a `docker-compose.yml` (API plus Postgres; Docker Compose starts several containers together from one file, and Postgres is a database program) with no other guidance. Build it. Record the image size (`docker images` lists local images with sizes) and the user it runs as (`docker run --rm <image> whoami` runs the image once, deletes the container afterward, and prints the account name).
  2. Review it against the Dockerfile notes in §4. Look for: root user, a single stage, `.env` or `.git` copied in, unpinned base image, ports published on all interfaces, database password hard-coded in compose.
  3. Write a spec for the fixes and have the agent apply them. Rebuild and compare size and user.
  4. Inspect the image history (`docker history --no-trunc <image>` lists every build step in full) for anything secret.
  5. Make sure ports are published to `127.0.0.1` only, and that the database port isn't published at all unless you need it for debugging.
- **Deliverable:** Before/after Dockerfiles, size and user comparison, and your review notes.

### Lab 20.3: Canary, feature flag, and rollback drill

- **Goal:** Simulate a canary deployment, catch a bad version using metrics, and roll back. Then ship a risky change behind a flag.
- **Setup:** Docker Compose with two versions of P2 behind a simple reverse proxy (a server that receives requests and forwards them to other servers; nginx or Caddy) that splits traffic by weight, all bound to `127.0.0.1`. Your Module 19 metrics. A 14B+ model helps for the proxy config.
- **Steps:**
  1. Build v1 (current P2) and v2, where v2 has a deliberate bug: 5% of bookings return a 500.
  2. Configure the proxy to send 10% of traffic to v2. Generate steady load.
  3. Write a small script (with AI help) that compares v2's error rate to v1's every 30 seconds and switches all traffic back to v1 if v2 is worse by more than a margin you choose. Justify your margin and window using what you know about small samples.
  4. Run it. How long did detection take? How many users saw errors?
  5. Now add a new feature behind a flag, deploy it turned off, enable it for 10% of users, then use the flag as a kill switch.
  6. ★ Plan an expand/contract migration for renaming `events.name` to `events.title` in P2. Write the four deploy steps and explain how each is rolled back.
- **Deliverable:** Configs, the comparison script, a timeline of the canary incident, and the migration plan.

## Review checklist

**Pipelines**
- [ ] Every check can actually fail the build (no `|| true`, `continue-on-error`, or silently skipped tests).
- [ ] Workflow token has minimal `permissions`; secrets come from the secret store and are never printed.
- [ ] Third-party actions are pinned to commit SHAs; tool and base-image versions are pinned.
- [ ] Dependencies install from the lock file.
- [ ] Jobs have timeouts; the PR pipeline is reasonably fast.
- [ ] CI is required for merge via branch protection.

**Containers**
- [ ] Multi-stage build; minimal base image; pinned version.
- [ ] Runs as a non-root user.
- [ ] No secrets in the image or its history; `.dockerignore` excludes `.git`, `.env`, and local artifacts.
- [ ] Ports published only where intended; datastores are never exposed publicly.

**Deployments**
- [ ] The same artifact is promoted through all environments.
- [ ] Rollout is gradual (canary or rolling) with automated health comparison and rollback.
- [ ] Schema and API changes are backward compatible with the previous version (expand/contract).
- [ ] There's a tested rollback path.
- [ ] Risky features are behind a flag with an owner and a removal date.

## Exercises

1. **Order the stages.** Put these CI steps in a sensible order and justify it: integration tests, lint, dependency install, build image, unit tests, secret scan, type check.
2. **Read the YAML.** Find at least four problems in this workflow:
   ```yaml
   on: [pull_request_target]
   permissions: write-all
   jobs:
     test:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@main
         - run: pip install -r requirements.txt
         - run: echo "Deploying with $DEPLOY_TOKEN"
           env: { DEPLOY_TOKEN: "${{ secrets.DEPLOY_TOKEN }}" }
         - run: pytest || true
   ```
3. **Dockerfile review.** List what's wrong with: `FROM python:latest` / `COPY . .` / `ENV DB_PASSWORD=hunter2` / `RUN pip install -r requirements.txt` / `CMD python app.py`.
4. **Choose a strategy.** For each scenario, pick recreate, rolling, blue/green, or canary, and explain: (a) an internal batch job that runs nightly; (b) the checkout service of a large online store; (c) a service whose new version needs a different, incompatible database schema; (d) a mobile app's backend where you can't afford double capacity.
5. **Canary statistics.** Your baseline error rate is 0.5%. The canary gets 1% of 10,000 requests per minute. After 1 minute it has seen 2 errors. Is that evidence it's worse? How long would you need to wait to tell a 0.5% error rate from a 1.0% error rate with reasonable confidence? (Reason informally using expected counts.)
6. **Expand/contract.** Write the deploy sequence to split a `full_name` column into `first_name` and `last_name` with no downtime and with every step reversible.
7. **Flag debt.** Your codebase has 140 feature flags, 90 of them fully rolled out for over 6 months. What risks does this create? Propose a policy.
8. ★ **DORA trade-offs.** A team deploys once a month and argues it's safer than deploying daily. Using the ideas in §1, write a short argument for or against, and name what they'd need to build first to deploy daily safely.

## Key takeaways

- Most outages start with a change. Delivery practices exist to make changes small, verified, gradual, and reversible.
- CI is only useful if it's required, fast, reproducible, and actually able to fail.
- Pipelines hold powerful credentials. Pin, scope, and protect them.
- Build once and promote the same artifact; put environment differences in configuration.
- Containers package the app with its environment. Make them small, non-root, and secret-free.
- Canary deploys plus good metrics limit the blast radius of bad changes; feature flags separate deploying from releasing.
- Data changes are the hard part of rollback. Use expand/contract so old and new versions can coexist.

## Further reading

- Nicole Forsgren, Jez Humble, Gene Kim, *Accelerate* (IT Revolution, 2018).
- Jez Humble and David Farley, *Continuous Delivery* (Addison-Wesley, 2010).
- The Twelve-Factor App: <https://12factor.net/>
- Clare Liguori, "Automating safe, hands-off deployments," Amazon Builders' Library: <https://aws.amazon.com/builders-library/automating-safe-hands-off-deployments/>
- GitHub, "Security hardening for GitHub Actions": <https://docs.github.com/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions>
- Martin Fowler, "Parallel Change" and Pete Hodgson, "Feature Toggles": <https://martinfowler.com/bliki/ParallelChange.html>, <https://martinfowler.com/articles/feature-toggles.html>
