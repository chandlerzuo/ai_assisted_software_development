# Module 10: Operating Systems

> **Slides:** [lecture deck](../../slides/10-operating-systems/index.html), with animated visualizations and demos
> **Replaces / compresses:** Operating Systems (the usual junior-year course). We keep the concepts an engineer needs to run and debug software: processes, signals, scheduling, virtual memory, files, permissions, and resource limits. We drop implementing kernel subsystems.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 04 Tools of the trade, 09 How computers execute programs

## Why this matters

Your service (a program that runs continuously to answer requests) crashes every night at 3 a.m. with no stack trace (the list of function calls that normally prints when a program fails). The logs show nothing, but `dmesg` (a command that prints the kernel's own message log) shows the kernel's out-of-memory killer terminated it. The **kernel** is the core of the operating system, the part that controls the hardware. Another service starts failing with `OSError: [Errno 24] Too many open files` after a few hours under load. A deploy (installing a new version of the software) hangs for 30 seconds and then drops in-flight requests (those still being handled), because the process ignores `SIGTERM` (a polite "please stop" message from the OS) and gets `SIGKILL`ed (forcibly ended, with no chance to clean up). A config file is half-written after a power loss. A container (a packaged program with its own isolated environment; section 8) works locally but fails in production (the live system real users use) with `Permission denied`.

Every one of these is an **operating system** (OS: the software, such as Linux, macOS, or Windows, that manages the computer and runs your programs) problem, and every one is common in AI-generated code. Models write the happy path: open the file, do the work, exit. They rarely close resources reliably, handle shutdown signals, write files atomically (all-or-nothing, defined in section 6), or respect resource limits. Unless you understand what the OS is doing underneath, you can't specify these behaviors, review for them, or debug them.

You don't need to write an operating system. You need a correct mental model of the contract between your program and the OS.

## Learning objectives

After this module, students can:

- **Explain** the role of the kernel, the user/kernel boundary, and system calls.
- **Describe** the process life cycle: creation, environment, standard streams, exit codes, parent/child, and zombies.
- **Explain** signals and implement-or-review graceful shutdown on `SIGTERM`.
- **Distinguish** CPU-bound from I/O-bound work and interpret load average and CPU utilization.
- **Explain** virtual memory, resident vs. virtual size, swapping, and the OOM killer.
- **Explain** file descriptors, buffering, `fsync`, and atomic writes via rename.
- **Read and set** Unix permissions, and apply least privilege.
- **Use** `ps`, `top`, `lsof`, `strace`/`dtruss`, `df`, `free`, and `ulimit` (command-line diagnostic tools, each introduced where it first appears below and summarized in section 9) to diagnose real problems.
- **Describe** how containers use namespaces and cgroups.

## Core concepts

### 1. What an operating system does

The OS **kernel** is the program that owns the hardware (the physical CPU, memory, disk, and network card). It:

1. **Multiplexes** (shares out, taking turns) the CPU, memory, disk, and network among many programs.
2. **Isolates** programs from one another, so one buggy program can't overwrite another's memory.
3. **Abstracts** hardware into simple interfaces: files, sockets (endpoints for network communication), processes (running programs; section 2).

Your programs run in **user space**, a restricted mode where they can't touch hardware or other programs' memory directly. To do anything that touches hardware (read a file, send a packet, allocate memory, start a process), they ask the kernel through a **system call** (syscall): `open`, `read`, `write`, `close`, `fork` (clone this process), `execve` (run a different program), `mmap` (map a file or memory region into the program's address space), `socket`, `connect`, and so on. Python's `open()` eventually calls the `open` syscall. Syscalls are much more expensive than ordinary function calls (switching into kernel mode costs hundreds of nanoseconds or more), which is one reason buffering (collecting many small writes into one big one) exists.

You can watch a program's syscalls with `strace` (Linux) or `dtruss` (macOS, requires disabling some protections). It's the ultimate "what is this program actually doing?" tool. The command below is typed in a **terminal** (a text window for typing commands to the computer; Module 04). It runs `python app.py` under strace; `-f` also follows child processes, and `-e trace=file,network` limits the output to file and network calls:

```bash
strace -f -e trace=file,network python app.py   # show file and network syscalls
```

### 2. Processes

A **process** is a running program: its code, its memory (address space, the range of memory addresses it can use), open files, environment, and at least one **thread** of execution (an independent line of steps being carried out; Module 11). A program is the file of instructions on disk; a process is one running copy of it. Each process has a **PID** (process ID, a number the OS uses to identify it).

Things every process has:

| Property | What it is | Why you care |
|---|---|---|
| **Arguments** | `sys.argv` | How a program is told what to do (the extra words typed after its name on the command line) |
| **Environment variables** | `os.environ` | Named settings (like `HOME=/Users/ann`) that a process inherits from its parent. Config and secrets are commonly passed this way (Module 18 on why secrets in env need care) |
| **Working directory** | `os.getcwd()` | The folder the process is "in". Relative paths (ones not starting from the filesystem root `/`, like `data/x.txt`) resolve against it; a frequent "works on my machine" cause |
| **stdin, stdout, stderr** | file descriptors 0, 1, 2 (section 6) | The three standard streams: input, normal output, and error output. Logs to stderr; data to stdout; pipes connect them |
| **Exit code** | 0 = success, nonzero = failure | Scripts, CI (automated build-and-test systems; Module 20), and orchestrators (systems that start, stop, and restart programs for you, such as Kubernetes) depend on it. A program that prints an error but exits 0 lies to automation. |
| **Parent process** | the PID that started it | Parents must "reap" children (`wait`), or they linger as **zombies** (finished processes whose exit status nobody has collected yet) |
| **User and group** | identity for permission checks | Least privilege (section 7) |

**Creating processes.** On Unix (the family of systems including Linux and macOS), a process calls `fork()` to clone itself, and then the child (the new copy) calls `exec()` to replace itself with a new program. Python wraps this in `subprocess.run([...])`, which starts another program and waits for it. In the example, `capture_output=True` saves what the program prints, `text=True` returns it as text, and `check=True` raises an error if the program fails.

```python
import subprocess
result = subprocess.run(["git", "status", "--short"], capture_output=True, text=True, check=True)
```

Review points for subprocess calls:

- Pass a **list of arguments**, not a shell string. `shell=True` (hand the whole string to a shell, which re-interprets special characters) with user input is a command-injection vulnerability (an attacker's text gets run as commands; Module 18).
- Use `check=True` or inspect `returncode`. Silently ignored failures are a classic AI-generated bug.
- Set a `timeout=`. Child processes can hang forever.

**Pipes** connect one process's stdout to another's stdin: `cat access.log | grep 500 | wc -l`. Read it left to right: `cat` prints a file, `grep 500` keeps only lines containing "500", `wc -l` counts lines, and `|` feeds each output into the next. Each command is a separate process, and they run concurrently.

### 3. Signals and graceful shutdown

A **signal** is a short message the OS (or another process) sends to a process at any moment ("asynchronous": it doesn't wait for the program to ask). A process may **catch** a signal, meaning run its own handler function instead of the default action. The important ones:

| Signal | Default action | Typical sender | Can be caught? |
|---|---|---|---|
| `SIGINT` (2) | terminate | Ctrl-C in a terminal | yes (Python raises `KeyboardInterrupt`) |
| `SIGTERM` (15) | terminate | `kill PID`, Docker/Kubernetes/systemd stopping a service | yes |
| `SIGKILL` (9) | terminate immediately | `kill -9`, the OOM killer, orchestrators after a grace period | **no** |
| `SIGHUP` (1) | terminate | terminal closed; often repurposed as "reload config" | yes |
| `SIGSEGV` (11) | terminate + core dump (a saved snapshot of the process's memory) | the kernel, on invalid memory access ("segmentation fault") | rarely useful to catch |
| `SIGCHLD` | ignore | a child process exited | yes |

**Graceful shutdown** (stopping cleanly rather than abruptly) is a contract with your orchestrator. On deploy, Kubernetes (a widely used orchestrator that runs containers across many machines) sends `SIGTERM`, waits a grace period (30 s by default), then sends `SIGKILL`. A well-behaved service, on `SIGTERM`:

1. Stops accepting new work (closes its listening socket, the network endpoint where it waits for new connections, or stops pulling from the queue, a waiting line of jobs).
2. Finishes or safely hands back in-flight work.
3. Flushes (writes out) logs and buffers, closes database connections.
4. Exits with code 0 before the grace period expires.

If it ignores `SIGTERM`, every deploy drops in-flight requests or leaves half-processed jobs. See [`lab/worker.py`](lab/worker.py) for a minimal example.

Exit codes from signals: a process killed by signal N usually reports exit status 128 + N in shells (a **shell** is the program that reads the commands you type). So **137 = killed by SIGKILL** (often the OOM killer), and 143 = SIGTERM. Seeing "exit code 137" in a container log should immediately make you suspect memory.

### 4. Scheduling, CPU, and load

A machine has a few CPU **cores** (independent processing units inside the CPU chip) but runs hundreds of processes and threads. The **scheduler** gives each runnable thread a short time slice, then switches (a **context switch**: saving one thread's state and loading another's, which costs microseconds). Threads waiting on I/O (disk, network, a lock) are **blocked** and don't use CPU.

- **CPU-bound** work (compression, image processing, tight loops) is limited by the number of cores. More threads than cores doesn't help.
- **I/O-bound** work (web requests, database queries) spends most of its time waiting. Many concurrent tasks per core are fine, which is the case for async I/O and thread pools (reusable groups of worker threads); Module 11.

Reading `top`/`htop` (terminal programs that show a live table of running processes and their resource use):

- **%CPU** per process: 100% means one full core. A process can show 400% on four cores.
- **Load average** (1, 5, 15 minutes): the average number of threads running or waiting to run (on Linux, also including those in uninterruptible disk wait). On a 4-core machine, load ≈ 4 means fully busy, and load 12 means work is queuing.
- **%wa (I/O wait):** CPU idle while waiting on disk. High values mean the disk is the bottleneck.
- **%st (steal):** in a VM (virtual machine, a simulated computer running inside a real one), time the hypervisor (the software that runs VMs) gave to other tenants (other customers sharing the same hardware).

### 5. Virtual memory

Each process sees its own private **virtual address space**, as if it had all the memory to itself. The kernel and the CPU's memory management unit (hardware that translates addresses) map virtual **pages** (fixed-size blocks of memory, usually 4 KB) to physical RAM frames (the real slots). A **page fault** happens when a program touches a page that isn't currently in RAM and the kernel must load it. Benefits: isolation between processes, shared libraries (reusable code files) loaded once and mapped into many processes, and memory-mapped files (a file's contents made to look like ordinary memory).

Key distinctions when reading `ps`/`top`:

- **VSZ / VIRT (virtual size):** address space reserved. Often huge and mostly meaningless (the abbreviations are from the `ps` and `top` columns).
- **RSS / RES (resident set size):** physical RAM actually in use. This is the number to watch.
- **Swap:** when RAM runs out, the kernel can move rarely used pages to disk. Accessing swapped pages is ~1,000× slower than RAM, so a swapping server becomes unusably slow (**thrashing**: spending its time moving pages back and forth instead of doing work).
- **The OOM killer (Linux):** when memory is exhausted, the kernel picks a process and kills it with `SIGKILL`. No exception, no stack trace, no log line from your program. Check `dmesg` or `journalctl -k` (both print the kernel's log) for "Out of memory: Killed process". In containers, exceeding the **cgroup memory limit** (a cap the kernel enforces on a group of processes; section 8) triggers this even if the host has free RAM.

Memory leaks (Module 09) end here: RSS grows until the OOM killer fires.

### 6. Files and file descriptors

On Unix, "everything is a file": regular files, directories, pipes, sockets, and devices are all accessed through **file descriptors** (fds), small integers that each name one open file in the process's open-file table (a per-process list the kernel keeps). Pipes and devices (hardware such as a keyboard or disk, presented as files) work the same way.

**File descriptors are a limited resource.** Each process has a limit (`ulimit -n`: a shell command that shows or sets per-process limits; the number is often 1,024 by default, so check yours). Every open file, socket, and pipe uses one. Code that opens files or connections without closing them **leaks fds**, eventually failing with `EMFILE: Too many open files` (an error code; Python shows it as `OSError: [Errno 24]`). In Python, always use `with` (a context manager: it automatically closes the file when the indented block ends):

```python
with open(path, encoding="utf-8") as f:   # closed even if an exception occurs
    data = f.read()
```

`lsof -p PID` ("list open files" for the process with that PID) lists a process's open fds. A count that grows steadily under load means a leak.

**Buffering and durability.** `write()` usually copies data into a buffer in your process. `flush()` hands it to the kernel, which keeps it in the **page cache** (a RAM copy of recently used disk data) in RAM. Only `os.fsync(fd)` asks the kernel to put it on the physical disk. If the machine loses power before then, "written" data can vanish. Databases call `fsync` carefully. Your code usually shouldn't reinvent durable storage (use a database), but you should know the guarantee.

**Atomic writes.** Writing a config or state file in place risks leaving a half-written file if the process crashes mid-write. The standard pattern:

```python
import os, tempfile

def atomic_write(path, data: str):
    dir_ = os.path.dirname(os.path.abspath(path))
    with tempfile.NamedTemporaryFile("w", dir=dir_, delete=False, encoding="utf-8") as tmp:
        tmp.write(data)
        tmp.flush()
        os.fsync(tmp.fileno())
    os.replace(tmp.name, path)   # atomic rename on POSIX (the Unix standard) within one file system
```

"Atomic" means all-or-nothing: no one can observe a half-finished result. Readers see either the old file or the new one, never a mix.

**Other file system facts that bite:**

- **Disk full** (`ENOSPC`): logs that are never rotated (archived and trimmed on a schedule) eventually fill the disk and take the service down. `df -h` shows free space on each disk (`-h` = human-readable sizes); `du -sh *` shows how much space each item in the current folder uses (`*` means "everything here").
- A deleted file stays on disk while any process holds it open, so `df` still shows the space used (`lsof | grep deleted`).
- Paths: case sensitivity differs (macOS is case-insensitive by default, Linux is case-sensitive), separators differ on Windows, and relative paths depend on the working directory. Use `pathlib` (Python's module for building paths portably).
- Untrusted paths enable **path traversal** (using `..`, "go up one folder", to escape the intended folder and read other files, like `../../etc/passwd`; Module 18).

### 7. Users, permissions, and least privilege

Every process runs as a **user** (with a UID, a numeric user ID) and belongs to **groups** (named sets of users). Every file has an owner, a group, and permission bits:

```
-rwxr-x---  1 alice  devs  4096  app.sh
 │└┬┘└┬┘└┬┘
 │ │  │  └── others: no access
 │ │  └───── group (devs): read, execute
 │ └──────── owner (alice): read, write, execute
 └────────── file type (- file, d directory, l symlink)
```

In octal, r = 4, w = 2, and x = 1, so `rwxr-x---` = 750. `chmod 600 secrets.env` (**ch**ange **mod**e: set a file's permissions) makes a file readable and writable only by its owner. For directories, `x` means "may enter / traverse".

**root** (UID 0, the all-powerful administrator account) bypasses permission checks. Principles:

- **Never run services as root.** If a root process is compromised, the attacker owns the machine. Containers should run as a non-root user too.
- **Least privilege:** grant only the permissions needed. Private keys and secret files should be `600`, owned by the service user.
- `chmod 777` "to make it work" is a red flag in any review, human or AI.
- Ports below 1024 traditionally require root. A **port** is a numbered network entrance on a machine. Run on a high port and put a proxy or load balancer (a program that receives traffic and forwards it to your app or spreads it across several copies) in front.

### 8. Resource limits, cgroups, and containers

The OS lets you cap what a process can consume:

- `ulimit` (per-process limits): open files (`-n`), processes (`-u`), core dump size, stack size (the memory reserved for function calls; Module 09).
- **cgroups** (Linux control groups): limit CPU, memory, and I/O for a group of processes.
- **namespaces** (Linux): give a group of processes its own view of PIDs, network interfaces, mount points, and hostnames.

A **container** (Docker, Podman, Kubernetes pods; Toolkit T6 covers them in depth) is just ordinary processes running with namespaces for isolation and cgroups for limits, sharing the host's kernel. It isn't a virtual machine (no separate simulated computer or second kernel). Consequences:

- Inside a container, the main process is often PID 1, which has special signal behavior: by default, signals it doesn't explicitly handle are ignored. If your app doesn't install a `SIGTERM` handler (a function you register to run when the signal arrives), use an init (a tiny process that runs as PID 1 and forwards signals and cleans up zombies) like `tini` (`docker run --init`).
- A container's memory limit is enforced by the cgroup. Exceeding it means SIGKILL (exit 137).
- Language runtimes may detect the host's core and memory counts instead of the container's limits. Modern JVMs (the Java runtime) and Go read cgroup limits; older or naive code might start 64 worker threads on a 2-CPU container.

Modules 20 and P2/P3 use containers heavily.

### 9. A debugging toolkit

| Question | Linux | macOS |
|---|---|---|
| What's running? | `ps aux` (list all processes), `pgrep -fl name` (find PIDs by name) | same |
| What's using CPU/memory? | `top`, `htop` | `top`, Activity Monitor |
| How much memory is free? | `free -h` (memory summary) | `vm_stat`, Activity Monitor |
| Why did my process die? | `dmesg`, `journalctl -k`, exit code | Console.app crash reports |
| What files/sockets are open? | `lsof -p PID`, `ls /proc/PID/fd` | `lsof -p PID` |
| What syscalls is it making? | `strace -f -p PID` | `dtruss` (restricted) |
| Is the disk full? | `df -h`, `du -sh *` | same |
| What are my limits? | `ulimit -a`, `cat /proc/PID/limits` | `ulimit -a` |
| Who owns this file? | `ls -l` (long listing, with permissions), `stat` (file details) | same |

A good first move with an unknown failure: check the **exit code**, then the **kernel log**, then **resource usage** (memory, fds, disk), then **syscalls**.

## What we skip (and why)

- **Implementing schedulers, allocators, page tables, or file systems.** Classic OS projects (writing a shell, a scheduler) build character but aren't needed to run and debug services.
- **Detailed scheduling algorithms** (MLFQ and CFS, names of real scheduler designs). Knowing CPU-bound vs. I/O-bound and reading load is what matters operationally.
- **Device drivers and interrupts.** Hardware engineering territory.
- **Windows internals.** We use Unix-like systems (Linux servers, macOS, WSL), which dominate server-side software.
- **Kernel synchronization primitives.** Application-level concurrency is in Module 11.

## How AI gets this wrong

| Failure | Example | Detect / prevent |
|---|---|---|
| **Resource leaks** | `f = open(...)` without `with`; HTTP clients or DB connections created per request and never closed | Require context managers; check `lsof` under load |
| **No graceful shutdown** | Worker loops that ignore `SIGTERM`; `except BaseException: pass` swallowing `KeyboardInterrupt` | Test: send `SIGTERM` mid-work, check behavior and exit code |
| **Ignoring exit codes** | `subprocess.run(cmd)` with no `check`; scripts that exit 0 on failure | Require `check=True` and nonzero exit on error |
| **`shell=True` with interpolated input** | `subprocess.run(f"convert {filename}", shell=True)` | Argument lists only |
| **Non-atomic writes** | Overwriting state files in place | Require write-temp-then-rename |
| **Unbounded log/disk growth** | Logging to a file with no rotation | Log to stdout and let the platform handle it, or configure rotation |
| **Running as root / chmod 777** | Dockerfiles without `USER`; "fix" permission errors with 777 | Reject in review; require a non-root user |
| **Relative path assumptions** | `open("config.yaml")` works only from one directory | Resolve paths relative to the module file or config |
| **Ignoring container limits** | Thread pools sized to `os.cpu_count()` on a 2-CPU container | Read the limit from config; test in a container with limits |
| **Wrong diagnosis** | Suggesting code fixes for an OOM-kill they can't see | Check `dmesg` and the exit code before accepting a diagnosis |

## Labs (open-source LLM)

Linux (or WSL, Windows Subsystem for Linux, which runs Linux inside Windows) is recommended. Most steps also work on macOS; differences are noted.

### Lab 10.1: Processes, exit codes, and signals

- **Goal:** Make graceful shutdown concrete and test it.
- **Setup:** Starter [`lab/worker.py`](lab/worker.py). Any model.
- **Steps:**
  1. Read `worker.py` and predict what happens on Ctrl-C and on `kill PID` (SIGTERM), and with `kill -9 PID`. Then run it in one terminal and test each from another terminal (`pgrep -f worker.py` to find the PID; `kill PID` sends SIGTERM and `kill -9 PID` sends SIGKILL). Record the exit code each time (`echo $?` prints the last command's exit code).
  2. Ask the model: `"Write a Python worker that processes jobs from a list forever, one per second."` Don't mention signals. Run it and send `SIGTERM` mid-job. What happens to the job in progress?
  3. Re-prompt with a precise spec: on SIGTERM, finish the current job, process no new jobs, log "shutting down", and exit 0 within 10 seconds. Test it the same way.
  4. Run the improved worker in Docker (a tool for running containers; `docker run --rm -v "$PWD":/app python:3.12-slim python /app/worker.py` starts a container from a Python image, mounts the current folder as `/app`, and removes the container afterward) and stop it with `docker stop`. Does it shut down gracefully? Try again with `--init` and without your handler, and explain the PID 1 behavior.
- **Deliverable:** Table of signal → observed behavior → exit code, plus the before/after worker code.

### Lab 10.2: Leaks and limits

- **Goal:** Hit a resource limit on purpose and diagnose it with OS tools.
- **Setup:** Starter [`lab/fd_leak.py`](lab/fd_leak.py).
- **Steps:**
  1. In a terminal, set `ulimit -n 256`, then run `python fd_leak.py`. While it runs (it pauses every 50 files), inspect it with `lsof -p PID | wc -l` (count the lines of open files).
  2. Record the exact error when it fails. Paste only the error message into the model and ask what's wrong. Then paste the code too. Compare the diagnoses.
  3. Fix the leak with `with` and confirm the fd count stays flat.
  4. (Linux, optional) Run a memory hog in a container with a limit, `docker run --rm -m 100m python:3.12-slim python -c "x = bytearray(500 * 1024 * 1024)"` (`-m 100m` caps memory at 100 MB; the Python snippet tries to allocate 500 MB), and check the exit code. Explain 137.
- **Deliverable:** Diagnosis notes, `lsof` counts before/after, and the exit codes observed.

### Lab 10.3: Files, permissions, and atomicity

- **Goal:** Review AI-generated file handling for durability and security.
- **Steps:**
  1. Ask the model: `"Write a Python function save_settings(path, settings_dict) that saves settings as JSON, and a function that loads them."`
  2. Review it against the checklist below: encoding, atomicity, permissions, error handling for missing or corrupt files.
  3. Simulate a crash: add `os._exit(1)` halfway through the write (after writing half the JSON). Does the settings file survive? Now apply the atomic-write pattern and repeat.
  4. The settings include an API token. Which permissions should the file have? Use `os.open` with mode `0o600` (octal permission bits, owner read/write only) or `os.chmod` and verify with `ls -l`.
- **Deliverable:** Review comments on the AI's code, crash test results, and the final version.

## Review checklist

- [ ] Every file, socket, and connection opened is closed on all paths (`with`, `finally`)?
- [ ] Long-running processes handle `SIGTERM`: stop intake, finish or hand back work, exit 0 within the grace period?
- [ ] Exit codes are correct: nonzero on failure?
- [ ] Subprocesses use argument lists, check return codes, and have timeouts?
- [ ] State files are written atomically (temp + `os.replace`)? Durability needs considered?
- [ ] Logs go to stdout/stderr, or have rotation? Disk usage bounded?
- [ ] Paths are absolute or resolved deliberately; untrusted paths validated?
- [ ] Runs as a non-root user; secret files are `600`; no `777`?
- [ ] Concurrency settings (threads, workers) come from config, not `cpu_count()` on the host?
- [ ] Memory bounded under the container limit?

## Exercises

1. What's the difference between a program and a process? Can one program have several processes running at once?
2. A shell script runs `python migrate.py && python app.py`. `migrate.py` prints "ERROR: migration failed" but exits with code 0. What happens? How should it behave?
3. A container repeatedly restarts with exit code 137 and no error in the application logs. What are the two most likely causes, and what would you check first?
4. Decode these permissions and say whether each is reasonable: (a) `-rw-r--r--` on `index.html`; (b) `-rwxrwxrwx` on `deploy.sh`; (c) `-rw-r--r--` on `id_rsa`; (d) `drwx------` on a user's home directory.
5. A 4-core server shows load average 3.8, 4.1, 9.7 (1, 5, 15 minutes). What happened recently? Is the server overloaded now?
6. Explain why a service might show 8 GB VIRT but only 300 MB RES. Which number predicts an OOM kill?
7. **Find the bugs:**
   ```python
   def export_report(rows, filename):
       f = open("/tmp/" + filename, "w")
       for r in rows:
           f.write(",".join(r) + "\n")
       subprocess.run(f"gzip /tmp/{filename}", shell=True)
   ```
   List at least four problems (resources, security, correctness, durability).
8. Write the test plan (steps and expected observations) for verifying a worker's graceful shutdown in Kubernetes with a 30-second grace period.
9. ★ Explain why `df` reports a full disk even after you deleted a 20 GB log file, and how to fix it without rebooting.
10. ★ A Python app in a container with a 2-CPU limit spawns `os.cpu_count()` worker processes, and the host has 64 cores. Predict the effect on memory and latency, and propose a fix.

## Key takeaways

- Programs ask the kernel for everything through **system calls**, and `strace` shows you exactly what a program does.
- Processes have arguments, environment, working directory, standard streams, and an **exit code**. Automation depends on exit codes being honest.
- Handle **SIGTERM** gracefully. Exit code **137** means SIGKILL, usually memory.
- Watch **RSS**, not virtual size. The OOM killer leaves no trace in your logs, only in the kernel's.
- File descriptors are finite. Close everything. Write important files **atomically**.
- Run with **least privilege**. Never run as root, never `chmod 777`.
- Containers are processes plus namespaces plus cgroups, so their limits apply to you.

## Further reading

- Remzi & Andrea Arpaci-Dusseau, [*Operating Systems: Three Easy Pieces*](https://pages.cs.wisc.edu/~remzi/OSTEP/) (free online). Read the chapters on processes, address spaces, and files.
- Julia Evans, [wizard zines](https://wizardzines.com/), especially "Linux debugging tools" and the free [strace zine](https://jvns.ca/strace-zine-v3.pdf).
- Brendan Gregg, [Linux Performance](https://www.brendangregg.com/linuxperf.html): the observability tools diagram.
- Michael Kerrisk, *The Linux Programming Interface*: the reference for syscalls and signals.
- Kubernetes docs, [Pod termination](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/#pod-termination).
