# T5: Command-Line Power Tools

> **Slides:** [lecture deck](../../slides/T5-command-line-power-tools/index.html), with animated pipelines and real captured output
> **Replaces / compresses:** the "missing semester" material most CS degrees leave to chance: searching, text processing, JSON, HTTP from the terminal, remote machines, task runners, and safe shell scripting.
> **Time:** 90-minute workshop (Semester 1, week 8) + 2–3 hours of practice
> **Prerequisites:** [04 Tools of the trade](../../modules/04-tools-of-the-trade/) (shell basics, pipes, quoting, reading AI-proposed commands)

## Why this matters

At 2 a.m. during an incident, nobody opens a spreadsheet. Someone types `rg '"status":503' app.log | jq -r .service | sort | uniq -c` and has the answer in two seconds. A working engineer answers dozens of small questions a day from the terminal: *Where is this function used? Which requests failed? What does this API actually return? Is that server up?* Every one of those questions is a few keystrokes for someone fluent and twenty minutes for someone who isn't.

AI makes this skill more important, not less. Agents propose shell commands constantly, and you have to approve them. A pipeline you can't read is one you can't check, and a command you can't check is one you shouldn't run. Module 04 taught you to rank commands by risk. This module teaches you to **read and write the pipelines yourself**, so you can tell when an AI's one-liner is subtly wrong. A common case: `grep 503` also matches user `u0503` and a latency of `1503`.

## Learning objectives

After this module, students can:

- **Find** documentation fast with `--help`, `man`, and `tldr`, and verify an AI's explanation of a flag against it.
- **Search** code and logs with `rg` and `find`: file types, globs, context lines, file-name-only output, and how ignore files change results.
- **Compose** text pipelines (`sort`, `uniq -c`, `cut`, `wc`, `head`, `tail -f`, `awk`, `sed`, `xargs`) and **predict** each stage's output.
- **Query** JSON with `jq`: field access, `select`, object construction, `map`, `-r`, `-s`.
- **Call** HTTP APIs with `curl`: methods, headers, bodies, `-i`/`-v`, `-w` timing, `--max-time`, `-f`.
- **Work** on remote machines with `ssh`, keys, `~/.ssh/config`, `scp`/`rsync`, and `tmux`.
- **Write** a small, safe shell script (`set -euo pipefail`, quoted variables, `${1:?}`), and capture repeated commands in a `Makefile`.
- **Review** AI-generated shell commands for silent-failure and data-loss bugs before running them.

## Core concepts

### 1. Getting help without leaving the terminal

| Command | Best for |
|---|---|
| `cmd --help` or `cmd -h` | Quick flag reference. Almost every tool has it. |
| `man cmd` | The full manual. Search inside with `/word`, `n` for next, `q` to quit. |
| `tldr cmd` | Community examples of the five most common uses (install `tldr` or `tealdeer`) |
| `type cmd`, `which cmd` | Is it a builtin, an alias, or a program, and where does it live? |

When an AI explains a flag, check it in `--help`. Models confidently invent flags that don't exist, or mix up GNU and BSD/macOS variants (`sed -i ''` on macOS vs `sed -i` on Linux).

### 2. Searching: `rg` (ripgrep) and `find`

`rg` searches file contents recursively, fast, and by default **respects `.gitignore`** and skips hidden and binary files.

```bash
rg TODO                       # every line containing TODO, with file:line
rg -n -C2 'def confirm'       # line numbers, 2 lines of context
rg -t py -l 'hold_seats'      # only Python files, print file names only
rg -g '!tests/*' 'db\.'       # glob exclude; regex escape for a literal dot
rg -F '"status":503' app.log  # fixed string (no regex)
rg -uu TODO                   # also search ignored and hidden files
rg -c ERROR app.log           # count matching lines
```

**Ignore files change your answer.** In the lab project, `rg TODO` finds 3 files but `rg -uu TODO` finds 5, because `node_modules/` is git-ignored and a sample hook in `.git/` contains "TODO". That's usually what you want, until you're searching for something that only exists in an ignored directory.

**Gotcha: `rg` with no path in a script may read standard input.** When stdin isn't a terminal (as in CI or an agent's shell), `rg pattern` can wait for input forever. Always pass a path: `rg pattern .`.

`find` searches by file *metadata* (name, type, size, age):

```bash
find . -name '*.py' -not -path './node_modules/*'
find . -type f -size +10M          # big files
find logs -name '*.log' -mtime +7  # modified more than 7 days ago
find . -name '*.pyc' -delete       # DANGER: preview without -delete first
```

### 3. Text pipelines

Each tool does one thing; the pipe `|` connects them. **Read a pipeline left to right and say what each stage outputs.**

```bash
rg '"status":5\d\d' app.log.jsonl \      # 294 lines: every 5xx response
  | rg -o '"path":"[^"]*"' \             # just the path field of each line
  | sort \                               # identical paths become adjacent
  | uniq -c \                            # count each run of identical lines
  | sort -rn \                           # biggest count first, numerically
  | head -3
#   90 "path":"/v1/events/{id}/seats"
#   83 "path":"/v1/events"
#   52 "path":"/v1/holds"
```

| Tool | Does | Classic mistake |
|---|---|---|
| `sort` | Sorts lines; `-n` numeric, `-r` reverse, `-k2,2` by field 2, `-u` unique | Without `-n`, `992` sorts after `7231` |
| `uniq -c` | Counts **adjacent** duplicate lines | Without `sort` first, it counts runs, not totals (244 "unique" lines instead of 7) |
| `cut -d, -f2` | Extracts a field by delimiter | Breaks on quoted CSV containing commas |
| `wc -l` | Counts lines | A last line without a newline isn't counted |
| `head -n`, `tail -n`, `tail -f` | Start, end, or follow a growing file | `tail -f` never exits; stop it with Ctrl-C |
| `awk '{print $3}'` | Field processing and small calculations | Fields are split on whitespace unless you set `-F` |
| `sed 's/a/b/g'` | Stream substitution | `-i` edits in place with no undo, and its syntax differs on macOS |
| `xargs` | Turns lines of input into arguments | File names with spaces break it; use `-0` with `find -print0` or `rg -0` |

**awk in two lines.** `awk` runs a little program for every line, with fields in `$1`, `$2`, …, and the line count in `NR`. Average latency per service:

```bash
jq -r '"\(.service) \(.latency_ms)"' app.log.jsonl \
  | awk '{s[$1]+=$2; n[$1]++} END {for (k in s) printf "%s avg=%.0fms n=%d\n", k, s[k]/n[k], n[k]}'
# api-1 avg=75ms n=3986
# api-2 avg=348ms n=4081      <- something is wrong with api-2
# api-3 avg=76ms n=3933
```

**Percentiles from the command line.** Sort numerically, then pick the value at position `NR × p`:

```bash
jq -r 'select(.path=="/v1/holds/{id}/confirm") | .latency_ms' app.log.jsonl | sort -n \
  | awk '{a[NR]=$1} END {print "n="NR, "p50="a[int(NR*0.5)], "p95="a[int(NR*0.95)], "p99="a[int(NR*0.99)]}'
# n=1162 p50=144 p95=864 p99=3348
```

### 4. `jq`: a query language for JSON

Most logs, APIs, and config files are JSON. `jq` takes a **filter** and applies it to each JSON value in the input.

| Filter | Meaning | On the log |
|---|---|---|
| `.` | The whole value, pretty-printed | Readable records |
| `.status` | One field | `200`, `429`, … |
| `-r .path` | Raw strings (no quotes), for piping into other tools | `/v1/holds` |
| `select(.status >= 400)` | Keep values where the condition is true | Only failures |
| `{path, status, ms: .latency_ms}` | Build a new object | Slim records |
| `-c` | One line per result | Good for further piping |
| `-s 'map(.latency_ms) \| add / length'` | Slurp all lines into one array, then compute | `74.75` |
| `group_by(.service) \| map({service: .[0].service, n: length})` | Grouping and counting | Per-service totals |
| `.[] \| select(.seats_left > 0) \| .name` | Iterate an array | Events with seats |

**Missing fields are `null`, not errors.** `select(.a > 0)` silently drops records without `.a`, which can make an AI's filter look correct on a sample while undercounting on real data.

### 5. `curl`: HTTP from the terminal

```bash
curl -s http://127.0.0.1:8055/v1/events                    # GET, body only
curl -i http://127.0.0.1:8055/v1/events                    # include response headers
curl -v http://127.0.0.1:8055/v1/events -o /dev/null       # full conversation: > sent, < received
curl -X POST http://127.0.0.1:8055/v1/holds \
     -H 'Content-Type: application/json' \
     -H "Authorization: Bearer $TOKEN" \
     -d '{"event_id":1,"seats":["A1","A2"]}'
curl -s -o /dev/null -w 'connect=%{time_connect}s ttfb=%{time_starttransfer}s total=%{time_total}s code=%{http_code}\n' URL
curl --max-time 2 URL        # give up after 2 s (exit code 28)
curl -f URL                  # exit non-zero on HTTP 4xx/5xx (exit code 22); without -f a 404 "succeeds"
```

Two things to internalize:

- **Without `-f`, `curl` exits 0 on a 404 or 500.** A script that checks `$?` after `curl` thinks the call worked.
- **Without `--max-time`, `curl` can wait for minutes.** The same is true of HTTP clients in code (Module 19).

Never paste real tokens into commands that end up in shell history or AI chats. Read them from an environment variable (`$TOKEN`) set from a file that isn't committed.

### 6. Remote machines: `ssh`, keys, `rsync`, `tmux`

**Keys.** `ssh-keygen -t ed25519 -C "you@laptop"` creates a **private key** (`~/.ssh/id_ed25519`, permissions `-rw-------`) and a **public key** (`.pub`). You put the public key on servers. The private key never leaves your machine: never paste it into a chat, an AI tool, a ticket, or a repository. When you log in, the server challenges you to prove you hold the private key without the key ever being sent.

**`~/.ssh/config`** saves typing and mistakes:

```
Host lab
    HostName 10.0.0.12
    User student
    IdentityFile ~/.ssh/id_ed25519
```

Then `ssh lab`, `scp report.txt lab:~/`, and `rsync -avn src/ lab:app/src/`. With `rsync`, `-n` means dry run: always preview first. A trailing slash on the source changes what gets copied.

**`tmux`** keeps terminal sessions alive on the server when your connection drops. `tmux new -s work` starts a session; `Ctrl-b d` detaches; `tmux ls` lists sessions; `tmux attach -t work` reconnects later, with your long-running command still running. Inside a session, `Ctrl-b c` creates a window and `Ctrl-b %` splits a pane.

### 7. Task runners: `make` (or `just`)

When you type the same three commands every day, put them in a `Makefile`. It documents how the project is built, tested, and run, for teammates, for CI, and for AI agents ("run `make check` before you commit").

```make
test:
	pytest -q

lint:
	ruff check src/

check: lint test        # `make check` runs lint, then test

.PHONY: test lint check
```

Recipe lines must start with a **tab**. `make -n check` prints what would run without running it.

### 8. Safe shell scripts

Bash's defaults are dangerous: errors are ignored, unset variables expand to empty strings, and failures inside pipelines vanish.

```bash
#!/bin/bash
set -euo pipefail                         # -e exit on error, -u unset vars are errors, pipefail
BUILD_DIR="${1:?usage: clean.sh BUILD_DIR}"   # required argument with a clear message
rm -rf -- "$BUILD_DIR/out"                # quoted; -- stops option parsing
```

Without these protections, running `clean.sh` with no argument expands `$BUILD_DIR/out` to `/out`, the root of the filesystem. Without `pipefail`, `false | true` reports success. Unquoted `ls $f` with `f="my notes.txt"` looks for two files. Run [ShellCheck](https://www.shellcheck.net/) (`shellcheck script.sh`) on every script, especially AI-written ones; it catches all of these.

**When to stop writing shell:** once a script needs data structures, real error handling, or more than about 50 lines, switch to Python.

## What we skip (and why)

- **Advanced awk/sed programming and regex golf.** One-liners are enough; anything bigger belongs in Python.
- **Shell customization (prompts, dotfile frameworks).** Nice to have but personal; it doesn't change correctness.
- **Every flag of every tool.** You learn to find flags quickly (`--help`, `man`, `tldr`), not to memorize them.
- **vim/emacs as editors.** You should know how to quit vim (`Esc`, `:q!`) because you'll land in it via `git commit`; editor choice is covered in T4.

## How AI gets this wrong

| Failure | Example | Detect / prevent |
|---|---|---|
| **Substring matches** | `grep 503` also matches user `u0503` and latency `1503` (295 lines vs. the real 247) | Match the field: `'"status":503'`, or use `jq` |
| **`uniq` without `sort`** | Counts runs, not totals | Every `uniq -c` needs a `sort` before it |
| **Lexical vs numeric sort** | `sort` puts `992` after `7231` | `sort -n` for numbers |
| **Unquoted variables** | `rm -rf $DIR/` with empty `DIR` | Quote everything; `set -u`; ShellCheck |
| **Silent failures** | `curl URL > out.json` "succeeds" on a 500 | `curl -f`, `set -euo pipefail` |
| **GNU vs BSD flags** | `sed -i 's/a/b/' f` fails on macOS; `date -d` doesn't exist on macOS | Check `--help` on *your* machine |
| **Invented flags** | `rg --json-path` (doesn't exist) | Run `--help`; never trust a flag you haven't seen documented |
| **`curl \| sh` installs** | "Install with `curl https://… \| sudo bash`" | Download, read, then run, or use a package manager |
| **Destructive "cleanup"** | `find . -name '*.log' -delete` from the wrong directory | Run it without `-delete` first; check `pwd` |
| **Hanging commands** | `rg pattern` with no path waiting on stdin in an agent shell; `tail -f` in a script | Always pass a path; avoid follow modes in automation |

## Labs (open-source LLM)

### Lab T5.1: Log detective

- **Goal:** Answer 12 questions about a 12,000-line synthetic application log using only command-line tools, then audit an AI's pipelines.
- **Setup:** [`lab/make_logs.py`](lab/make_logs.py) generates `app.log.jsonl`; [`lab/questions.md`](lab/questions.md) has the questions; [`lab/check_answers.py`](lab/check_answers.py) checks them. Any 7B+ local model for the AI round.
- **Steps:** follow `questions.md`. Part 1: answer with pipelines only. Part 2: ask the model for one-liners for three hard questions, predict each stage before running, then run them and also try them on a log with a different seed. Part 3: write a five-sentence incident summary backed by commands.
- **What to look for:** the AI-failure table above. The log contains a real incident and a rate-limited bot, so the summary has a right answer.
- **Deliverable:** `commands.md`, `my_answers.txt`, checker output, AI-round notes, and the summary.

### Lab T5.2: Talk to an API with curl

- **Goal:** Explore an unfamiliar HTTP API from the terminal.
- **Setup:** your P2 service, or `modules/12-networking-and-the-web/lab/tiny_api.py`, running on `127.0.0.1`.
- **Steps:**
  1. Use `curl -v` on three endpoints. Annotate one full request/response: which lines were sent, which received, and what each header means.
  2. Send a POST with a JSON body, once without the auth header and once with it. Record the status codes.
  3. Measure `time_connect`, `time_starttransfer`, and `time_total` for each endpoint with `-w`. Which is slow, and where is the time spent?
  4. Ask your model to write a shell script that "checks the API is healthy and exits non-zero if not". Review it: does it use `-f`? `--max-time`? `set -euo pipefail`? Fix what's missing and prove it by stopping the server and running the script.
- **Deliverable:** annotated transcript, timing table, and the reviewed script with before/after.

### Lab T5.3: Make it repeatable

- **Goal:** Capture your project's daily commands in a `Makefile` and a safe script.
- **Steps:** add `make test`, `make lint`, `make run`, and `make check` targets to your P1 repo. Write `scripts/reset_index.sh`, which deletes and rebuilds the search index, with strict mode, a required-argument check, and a dry-run flag. Ask the AI for the same script and diff the two. Run ShellCheck on both if you can install it.
- **Deliverable:** the `Makefile`, both scripts, and a list of the differences that mattered.

## Review checklist

- [ ] Does every pattern match the **field** you mean, not a substring that happens to appear elsewhere?
- [ ] Is every `uniq` preceded by `sort`? Is numeric data sorted with `-n`?
- [ ] Are all variables quoted? Does the script start with `set -euo pipefail`?
- [ ] Do `curl` calls in scripts use `-f` and `--max-time`?
- [ ] Do destructive commands (`rm`, `find -delete`, `sed -i`, `rsync --delete`) have a preview or dry run first?
- [ ] Does every search command pass an explicit path (no accidental stdin reads)?
- [ ] Are the flags valid on the platform that will run this (macOS vs Linux vs the CI image)?
- [ ] No secrets typed on the command line; tokens come from environment variables.
- [ ] No `curl | sh`, `sudo`, or global installs without reading what they do.

## Exercises

1. Predict the output of `printf 'b\na\nb\n' | uniq -c`, then of `printf 'b\na\nb\n' | sort | uniq -c`.
2. `rg -c 503 app.log.jsonl` prints 295, but there are 247 responses with status 503. Give two different reasons a line could match, and write a command that counts only the status.
3. Write a `jq` filter that prints the `request_id` of every `POST` slower than 1000 ms.
4. A teammate's script runs `curl -s "$URL" > data.json && python3 process.py data.json`. The server returns 500 and `process.py` crashes on HTML. Fix the script with one flag.
5. Explain what `rsync -av src lab:app/` and `rsync -av src/ lab:app/` each do differently.
6. Find the bug: `for f in $(ls *.txt); do wc -l $f; done` on a folder with `my notes.txt`. Rewrite it correctly.
7. ★ Compute the p99 latency per service in one pipeline (hint: `jq -r` two fields, `sort -k1,1 -k2,2n`, `awk`).
8. ★ An agent proposes `find / -name '*.tmp' -mtime +1 -exec rm {} \;` to "clean temp files". List every risk you see and write a safer version.
9. Write a `Makefile` with `test`, `lint`, and `check` targets where `check` depends on the other two. What does `make -n check` print?
10. Your SSH connection drops during a 40-minute data migration. What should you have done first, and what three commands would you use to get back to it?

## Key takeaways

- Learn a handful of tools deeply: `rg`, `jq`, `sort | uniq -c`, `awk`, `curl`, `ssh`, `tmux`, `make`. They answer most daily questions in seconds.
- **Read every pipeline stage by stage.** Predict each stage's output; that's how you catch an AI's subtle mistakes.
- Match **fields**, not substrings; sort before `uniq`; sort numbers with `-n`.
- `curl` needs `-f` and `--max-time` in scripts. Bash scripts need `set -euo pipefail` and quoted variables.
- Private keys and tokens never leave your machine, and never go into an AI chat.
- Preview every destructive command. Any command you can't explain stage by stage is one you shouldn't run.

## Further reading

- [The Missing Semester of Your CS Education](https://missing.csail.mit.edu/) (MIT): shell, data wrangling, command-line environment
- [ripgrep user guide](https://github.com/BurntSushi/ripgrep/blob/HEAD/GUIDE.md)
- [jq manual](https://jqlang.github.io/jq/manual/)
- [Everything curl](https://everything.curl.dev/) (Daniel Stenberg)
- [ShellCheck](https://www.shellcheck.net/) and its wiki of common bash mistakes
- [The Art of Command Line](https://github.com/jlevy/the-art-of-command-line)
