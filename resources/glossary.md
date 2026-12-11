# Glossary

Terms used across the course, with the module where each is introduced or covered in depth. Module numbers refer to [the course map](../README.md#course-map); `T1`–`T7` are toolkit modules, `P1`–`P3` are projects, and `setup` is the [setup guide](../setup/). You don't need to know any computer science to read this: every entry is written in everyday words, and where an entry uses another technical term, that term has its own entry here. Words in *italics* inside an entry are defined elsewhere in the glossary.

## A–C

- **Absolute path / relative path** (04): the full location of a file starting from the top of the file system (`/Users/ana/notes.txt`), versus a location described starting from wherever you currently are (`notes.txt`).
- **Acceptance criteria** (02): concrete, testable conditions a feature must meet to count as done.
- **ACID** (15): four guarantees of a database *transaction*: Atomicity (all steps happen or none do), Consistency (the data's rules are never broken), Isolation (simultaneous transactions don't disturb each other), Durability (once saved, data survives a crash).
- **Agent (coding agent)** (00, 03): an AI system that can take actions such as reading files, editing code, and running commands, repeating until it reaches a goal.
- **Algorithm** (08): a finite, step-by-step procedure for solving a problem.
- **Amortized cost** (06): the average cost per operation over a long sequence of operations, even when an occasional operation is expensive (for example, a list that sometimes has to copy itself into a bigger space).
- **API (Application Programming Interface)** (16): a defined menu of requests that one piece of software offers so that other software can ask it to do work, without knowing how it works inside.
- **Argument / parameter** (01): a value you hand to a *function* when you use it (the argument), and the named slot inside the function that receives it (the parameter).
- **Assertion** (05): a statement in a test (or in code) that must be true; if it is false, the test fails.
- **Asynchronous (async) processing** (11, 24): work done later or alongside other work, instead of making the caller wait for it to finish.
- **Atomic operation** (11): an operation that other tasks see as either not started or fully finished, never half done.
- **Authentication** (18): verifying *who* someone is (for example, with a password).
- **Authorization** (18): deciding *what* an authenticated person is allowed to do.
- **Availability** (19): the fraction of time a system is working for its users.
- **Backpressure** (24): a way for a slow part of a system to tell the parts feeding it to slow down, instead of being overwhelmed.
- **Backoff (exponential)** (19, 24): waiting progressively longer between retries (for example, 100 ms, 200 ms, 400 ms).
- **Benchmark** (06): a repeatable measurement of how fast (or how memory-hungry) a piece of code is.
- **Big-O notation** (06): a description of how the cost of a program grows as its input gets bigger, ignoring small constant factors. O(n) means the cost grows in proportion to n.
- **Binary (number system)** (09): writing numbers using only 0 and 1, the way computer hardware stores everything.
- **Binary (file)** (09): a program file already translated into the numbers the computer's processor runs directly, as opposed to human-readable *source code*.
- **Binary search** (08): finding an item in sorted data by repeatedly halving the range you search. Cost: O(log n).
- **Bit / byte** (09): a bit is a single 0 or 1; a byte is 8 bits, enough to store one small number or one basic character.
- **BM25** (P1): a widely used formula for scoring how well a document matches a keyword query.
- **Boundary value analysis** (05): testing at and just beside the edges of valid input ranges, where bugs cluster.
- **Branch (git)** (04, T1): an independent line of work in a *repository*, so you can try changes without disturbing the main version.
- **Breakpoint** (04, T4): a marker that pauses a running program at a chosen line so you can inspect it.
- **Bug** (00): a mistake in a program that makes it behave differently from what was intended.
- **Build / build system** (04): the process (and the tool that runs it) of turning source files into something runnable, often by *compiling*, installing *dependencies*, and running checks.
- **Bytecode** (09): a compact, simplified set of instructions that some languages (such as Python) translate your code into, which a *virtual machine* then runs.
- **Cache** (23): a fast store holding copies of data to avoid recomputing or re-fetching it.
- **Cardinality (metrics)** (19): the number of distinct values a label can take; labels like user ID create millions of separate time series and can overwhelm a metrics system.

- **Cache-aside** (23): a pattern where the application checks the cache first, and on a miss reads from the *database* and saves the result in the cache.
- **Cache stampede** (23): many requests missing the cache at the same moment and all hitting the slower backend at once.
- **CAP theorem** (23): when the network splits a distributed system into parts that can't talk to each other, the system must choose between staying consistent and staying available.
- **Canary deployment** (20): releasing a change to a small fraction of users first, and watching for problems before rolling it out to everyone.
- **Chaos engineering / failure injection** (21, 24): deliberately breaking parts of a system (killing a process, slowing the network) to check it copes.
- **Class** (14): a blueprint that describes what data an *object* holds and what it can do.
- **CI/CD** (20): Continuous Integration (automatically building and testing every change) and Continuous Delivery or Deployment (automatically releasing changes that pass).
- **CLI (command-line interface)** (04): a program you use by typing a command and options in a *terminal*, rather than clicking.
- **Client / server** (12): a server is a program that waits for requests and answers them; a client is the program that sends the requests (a web browser is a client).
- **Cohesion** (13): how closely related the responsibilities inside one *module* are. High cohesion is good.
- **Command line / terminal** (04): see *Terminal*.
- **Commit (git)** (04, T1): a saved snapshot of your project's files, with a message describing the change, recorded in the project's history.
- **Compile / compiler** (09): translating *source code* into a lower-level form the computer can run; the tool that does this is the compiler.
- **Composition** (14): building objects by combining other objects, as an alternative to *inheritance*.
- **Concurrency** (11): several tasks making progress during overlapping periods of time.
- **Consistency (in distributed systems)** (23): guarantees about whether and when everyone reading the data sees the latest write; ranges from strong to eventual.
- **Container** (20, T6): a packaged, isolated running program bundled with everything it needs (files, *libraries*, settings), so it behaves the same on any machine. Docker is the best-known tool.
- **Context window** (03): the maximum amount of text (measured in *tokens*) a language model can consider at one time.
- **Contract test** (21): a test that checks one service really provides the interface another service relies on.
- **Coupling** (13): how much one *module* depends on the inner workings of another. Low coupling is good.
- **Coverage (code coverage)** (05): the fraction of code that runs while the tests run. Necessary but not sufficient for good tests.
- **CORS** (12): a browser rule that decides whether a web page loaded from one website may send requests to a different website.
- **CPU-bound vs. I/O-bound** (09, 11): whether a task is limited by computation (the CPU, the computer's processor) or by waiting on input/output such as disk or network.

## D–H

- **Data race** (11): two *threads* using the same piece of memory at the same time, at least one writing, with no coordination.
- **Data structure** (07): a particular way of organizing data in memory (a list, a table of key-value pairs, a tree) that makes some operations fast.
- **Database** (15): software that stores data durably and lets programs add, find, and change it efficiently and safely.
- **Dead-letter queue (DLQ)** (24): a holding place for messages that repeatedly failed processing, so they don't block the rest of the *queue*.
- **Deadlock** (11): two or more tasks each waiting for something another holds, so none can ever proceed.
- **Debugger** (04, T4): a tool that runs a program step by step so you can pause it and look at its values.
- **Dependency (package)** (04): external code your project relies on.
- **Dependency injection** (14): handing a component the other components it needs from outside, which makes it easier to test and change.
- **Deployment** (20): putting a new version of software where its users can use it (for example, on a server).
- **Design doc** (25): a written proposal describing a system's requirements, design, alternatives, and trade-offs.
- **DNS** (12): the Domain Name System, which looks up the numeric address for a name like `example.com`.
- **Docker / Docker Compose** (T6, 20): Docker runs *containers*; Compose starts several containers (for example, a service and its *database*) together from one configuration file.
- **Dashboard** (19, T7): a web page of live charts showing how a system is doing.

- **Dynamic programming** (08): solving a problem by combining answers to smaller overlapping sub-problems, saving each answer so it's computed only once.
- **Embedding** (26): a list of numbers that represents the meaning of a piece of text, so that texts with similar meanings get similar numbers.

- **Encapsulation** (14): hiding an object's inner data behind a defined *interface*.
- **Encoding (text)** (09): the rule that maps characters to bytes when text is stored or sent. *UTF-8* is the standard one.
- **Environment variable** (04, 10): a named setting (such as a password or a server address) supplied to a program from outside its code.
- **Equivalence partitioning** (05): grouping inputs that should behave the same way and testing one representative from each group.
- **Error budget** (19): the amount of unreliability a reliability target allows (for example, 0.1% of requests may fail over 30 days).
- **Eval (evaluation)** (26): a systematic test of an AI component's quality on a defined set of examples.
- **Eventual consistency** (23): a guarantee that if no new writes arrive, all copies of the data will eventually agree.
- **Exception** (01): an error signal a program raises when something goes wrong; code can "catch" it and respond, or it stops the program.
- **Exit code** (10): a number a program returns when it finishes; by convention 0 means success and anything else means some kind of failure.
- **Expand–contract migration** (15, 20): changing a database *schema* in backward-compatible steps (add the new thing, move over, remove the old) so code and schema can be released independently.
- **Expression** (01): a piece of code that produces a value, such as `2 + 3` or `len(name)`.
- **Failure injection** (21, 24): see *Chaos engineering*.
- **Fan-out** (23, 24): one event triggering work for many recipients, such as copying a new post into every follower's feed.

- **Feature flag** (20): a switch that turns functionality on or off while the program is running, without releasing new code.
- **File descriptor** (10): a small number the operating system gives a program as a handle for an open file, network connection, or similar resource.
- **Flaky test** (21): a test that sometimes passes and sometimes fails with no change to the code.
- **Floating point** (09): the way computers store approximate decimal numbers; because they are approximate, `0.1 + 0.2` does not equal exactly `0.3`.
- **Framework** (13, 16): a *library* that also sets the overall structure of your program and calls your code at the right moments (for example, a web framework such as FastAPI).
- **Function** (01): a named, reusable block of code that takes inputs (*arguments*) and may return a result.
- **Garbage collection** (09): the language automatically freeing memory that the program no longer uses.
- **Git** (04, T1): the standard *version control* tool; it stores the history of a project as a series of *commits*.
- **GitHub** (T2): a website that hosts git *repositories* and adds sharing and review features such as *pull requests*.
- **Golden signals** (19): the four key measurements for a service: latency, traffic, errors, and saturation (how full its resources are).
- **Graph** (07): a set of items (nodes) connected by links (edges); models networks, dependencies, and relationships.
- **Hallucination** (03): a language model producing confident but false content, such as a function that does not exist.

- **Hash function / hash map** (07): a hash function turns a key (such as a word) into a number; a hash map uses it to store and find values in about constant time on average.
- **Heap (data structure)** (07): a tree-based structure that always gives quick access to the smallest (or largest) item; used for priority queues and top-k.
- **Heap (memory)** (09): the region of memory for data whose size or lifetime isn't known in advance.
- **HMAC** (18): a code computed from a message and a shared secret key, used to prove a message wasn't forged or altered.
- **Hot key** (23): one item (for example, one viral link) receiving far more traffic than the rest, overloading whatever machine holds it.
- **HTTP** (12): the request-and-response language that web browsers and servers use; requests carry a method (GET, POST, …) and responses carry a status code (200 OK, 404 not found, …).

## I–O

- **Idempotency** (16, 24): an operation is idempotent if doing it twice has the same effect as doing it once.
- **Idempotency key** (16): a unique label a client attaches to a request so the server can recognize a retry and not do the work twice.
- **IDOR (Insecure Direct Object Reference)** (18): reading another user's data just by changing an ID in the request, because the server doesn't check who owns it.
- **Incident** (19): an unplanned disruption or degradation of a service.
- **Index (database)** (15): an extra structure that makes looking up rows by a column fast, at the cost of space and slower writes.
- **Inheritance** (14): defining a *class* as a specialized version of another class that reuses its behavior.
- **Injection** (18): untrusted input being treated as code or commands (SQL injection, command injection).
- **Integration test** (21): a test that checks several components working together, often with real *dependencies*.
- **Interface** (14, 16): the set of operations a component offers, separate from how they are carried out.
- **Interpreter vs. compiler** (09): an interpreter runs code directly, step by step; a compiler translates it into another form (often machine code) before it runs.
- **Invariant** (08, 15): a property that must always be true, such as "the list is sorted" or "a seat is booked at most once."
- **Inverted index** (P1, 07): a lookup table from each word to the list of documents containing it, like the index at the back of a book.
- **IP address** (12): the number that identifies a machine on a network.
- **ISO 8601** (09): the standard way of writing dates and times as text, such as `2026-03-01T18:30:00Z`.
- **Isolation level** (15): how much simultaneous *transactions* can see of each other's unfinished changes.
- **Jitter** (19, 24): random variation added to retry delays so many clients don't all retry at the same instant.
- **JSON** (12): a common text format for structured data, such as `{"name": "Ana", "age": 30}`.
- **Kernel** (10): the core part of the operating system; it manages memory, files, and devices, and is the only code allowed to talk to the hardware directly.
- **Language model / LLM (large language model)** (03): an AI system trained on huge amounts of text to predict what text comes next, which lets it write prose and code.
- **Language server** (T4): a helper program that lets a code editor offer features such as jump-to-definition and error underlining for a given language.
- **Liveness / readiness check** (19, 23): two kinds of health check: liveness asks "is this program running at all?", readiness asks "is it ready to serve requests right now?"

- **Latency** (12, 19): the time one operation takes; usually reported as percentiles (p50, p95, p99).
- **Library** (04): a bundle of existing code you call from your program to avoid writing common functionality yourself.
- **Linked list** (07): a sequence of items where each item points to the next; fast to insert at a known spot, slow to search.
- **Linter** (04, 13): a tool that flags style problems and likely mistakes without running the code.
- **Load balancer** (23): a component that spreads incoming requests across several servers.
- **Load test** (21): measuring system behavior under a specified amount of traffic.
- **Localhost / 127.0.0.1** (12): the address that means "this very computer"; a server bound only to it can't be reached from other machines.
- **Lock (mutex)** (11): a mechanism that lets only one task at a time use a resource.
- **Lockfile** (04): a file recording the exact versions of every *dependency* installed, so everyone gets the same ones.
- **Log** (19): a time-ordered text record of what a program did and what went wrong.
- **Machine code** (09): the raw numeric instructions a processor executes.
- **Message queue** (24): a buffer where one part of a system puts messages and another takes them, so the two don't have to work at the same pace.
- **Metric** (19): a number measured over time, such as requests per second or error count.
- **Migration (schema)** (15): a versioned, scripted change to a database's structure.
- **Mock / test double** (05): a stand-in used in a test in place of a real *dependency*.
- **Module (code)** (13): a file or group of related code with a clear purpose and a limited *interface* to the rest of the program.
- **Mutation testing** (05): deliberately inserting small bugs (mutants) to see whether the tests notice.
- **N+1 query problem** (15): making one database request for a list, then one more per item in it, instead of a single combined request.
- **Normalization (database)** (15): organizing tables so each fact is stored once, reducing duplicated data.
- **Normalization (Unicode)** (09, P1): converting visually equivalent text (such as a letter with an accent written two different ways) into one standard form before comparing.
- **Object** (14): a bundle of data together with the operations that work on that data.
- **Observability** (19): being able to understand what is going on inside a system from its outputs: logs, metrics, and traces.
- **Off-by-one error** (01, 08): a bug where a loop or range runs one step too many or too few.
- **OpenTelemetry / Prometheus / Grafana / Jaeger** (19, T7): common open-source tools for observability: OpenTelemetry produces *traces* and *metrics*, Prometheus stores metrics, Grafana draws *dashboards*, and Jaeger displays traces.

- **OpenAPI** (16): a standard file format for describing exactly what requests an *API* accepts and what it returns.
- **Open-weight model** (setup, 03): a language model whose trained numbers ("weights") are published so anyone can run it on their own computer.
- **Operating system (OS)** (10): the software (Windows, macOS, Linux) that runs your programs and manages memory, files, and devices on their behalf.
- **Oracle (test oracle)** (05): an independent source of the correct expected answer for a test.
- **ORM (object-relational mapper)** (15): a *library* that lets code read and write *database* rows as ordinary objects, generating the *SQL* itself.
- **OWASP Top 10** (18): a widely used list of the most serious web application security risks.

## P–S

- **p99 (99th percentile)** (19): the value that 99% of measurements fall below; a common way to describe the slowest typical requests.
- **Package** (04): a bundle of code someone published for others to install and use (from a registry such as PyPI or npm).
- **Pagination** (16): returning a long list in pages; cursor-based pagination uses a bookmark that stays correct even when the data changes.
- **Partitioning / sharding** (23): splitting data across several machines according to a key.
- **Pickle** (18): a Python format for saving objects that can run arbitrary code when loaded, so it must never be used on untrusted files.
- **Pinning (dependencies)** (04): fixing the exact version of each *dependency* so builds don't change unexpectedly.
- **PostgreSQL** (15): a widely used *relational database* program.
- **Poison message** (24): a message that fails every time it is processed and so keeps being retried unless moved aside (see *Dead-letter queue*).

- **Postmortem** (19, 27): a blameless written analysis of an *incident* and its lessons.
- **Pre-commit hook** (04, T3): a script that git runs automatically before each *commit* and that can block the commit (for example, to catch secrets).
- **Process** (10): a running program, with its own private memory.
- **Production** (20): the live system that real users depend on, as opposed to a developer's laptop or a test setup.
- **Prompt** (03): the text you give a language model to tell it what to do.
- **Prompt injection** (18, 26): untrusted text that tricks an AI into ignoring its instructions or taking unintended actions.
- **Property-based testing** (05): generating many random inputs and checking that general rules ("sorting twice gives the same result as sorting once") hold for all of them.
- **Protocol** (12): an agreed set of rules two programs follow to communicate (HTTP, TCP, and so on).
- **Pull request (PR)** (17, T2): a proposed change submitted for others to review before it is merged into the main version.
- **Python** (01): the programming language this course mainly reads.
- **Quantization** (setup, 03): storing a model's numbers at lower precision (for example, 4-bit) so it uses less memory, at some cost in quality.
- **Queue (data structure)** (07): items waiting in first-in, first-out order. Not to be confused with a *message queue*.
- **Race condition** (11): a bug where the result depends on the timing of tasks running at the same time.
- **Rate limiting** (16, 18): restricting how many requests a client may make in a period of time.
- **Recursion** (08): a *function* that calls itself on a smaller version of the problem.
- **Redis** (23): a very fast in-memory data store often used as a *cache* or *message queue*.
- **Refactoring** (13): changing how code is organized without changing what it does.
- **Regression** (21): a bug that reappears, or something that used to work and now breaks, after a change.
- **Regular expression (regex)** (04): a compact pattern language for matching text, such as "three digits then a dash."
- **Relational database** (15): a *database* that stores data in tables of rows and columns linked by shared values, queried with *SQL*.
- **Remote (git)** (T2): a copy of a *repository* hosted elsewhere (for example, on GitHub) that you push changes to or pull from.
- **Replication** (23): keeping copies of data on several machines for availability and to spread out reads.
- **Repository (repo)** (04, T1): a project folder tracked by *git*, including its full history.
- **REST** (16): a style for designing web *APIs* around named resources and the standard *HTTP* methods.

- **Retrieval-augmented generation (RAG)** (26): looking up relevant documents and giving them to an LLM along with the question, so its answer is based on them.
- **Rollback** (20): returning to the previous version after a bad release.
- **Runbook** (19): step-by-step instructions for responding to a particular alert or task.
- **Runtime** (09): the period when a program is running (as opposed to when it is written or compiled), or the supporting software that runs it.

- **Scalability** (23): a system's ability to handle more load by adding resources.
- **Schema** (15): the structure of data: tables, columns, types, and rules.
- **Secret** (18): a credential such as a password, API key, or *token* that must not be disclosed.
- **Semantic versioning** (04, 16): version numbers in the form `MAJOR.MINOR.PATCH`, where raising the major number signals changes that can break users.
- **Server** (12): see *Client / server*.
- **Shell** (04): the program inside a *terminal* that reads your typed commands and runs them (bash and zsh are shells).
- **SLI / SLO / SLA** (19): Service Level Indicator (a measured quantity, such as the share of fast responses), Objective (the target for it), and Agreement (a contractual promise, usually with penalties).
- **SLO burn rate** (19): how fast a service is using up its *error budget*; a high burn rate triggers an alert.
- **SOLID** (14): five object-oriented design principles: Single responsibility, Open/closed, Liskov substitution, Interface segregation, Dependency inversion.
- **Source code** (00): the human-readable text of a program, written in a programming language.

- **Specification (spec)** (02): a precise description of what software must do.
- **SQL** (15): the standard language for asking a *relational database* for data.
- **SQLite** (15): a small *database* that lives in a single file; handy for tests but behaves differently from larger databases in some ways.
- **Stack (data structure)** (07): items added and removed from the same end, last-in, first-out.
- **Stack (memory)** (09): the region of memory that tracks the *functions* currently running and their local values.
- **Stack trace** (22): the list of function calls that were active when an error occurred.
- **Standard output / standard error (stdout/stderr)** (10): the two channels a program uses to print: normal results go to stdout, warnings and errors go to stderr.
- **Stateless service** (23): a service that remembers nothing about a client between requests, which makes it easy to run many copies.
- **Status code (HTTP)** (12): the three-digit number in a response that says how the request went (200 success, 404 not found, 500 server error).
- **Stopword** (P1): a very common word (such as "the" or "and") that is ignored in search because it says little about a document.
- **STRIDE** (18): a *threat model* checklist: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege.
- **Sycophancy (AI)** (00, 03): an AI tending to agree with you or tell you what you want to hear, even when you are wrong.
- **Symbolic link (symlink)** (10): a file that is just a pointer to another file or folder.
- **Syntax** (01): the grammar rules of a programming language; code that breaks them can't run.
- **Syscall (system call)** (10): a request from a program to the operating system's *kernel* to do something on its behalf, such as read a file.

## T–Z

- **TCP / UDP** (12): two ways of sending data over a network. TCP gives a reliable, ordered stream; UDP sends independent packets with no delivery guarantee.
- **Technical debt** (13, 27): the future cost of shortcuts taken now.
- **Temperature** (03): a setting that controls how random a language model's output is.
- **Terminal** (04): a window where you type text commands to the computer instead of clicking; the *shell* inside it runs them.
- **Test double** (05): see *Mock*.
- **TF-IDF** (P1): a scoring idea for search: a word counts more if it appears often in a document and rarely in other documents.
- **Thread** (10, 11): an independent path of execution inside a *process*, sharing its memory.
- **Threat model** (18): a structured analysis of what could go wrong security-wise and how to prevent it.
- **Throughput** (19): the number of operations completed per unit of time.
- **Time complexity / space complexity** (06): how running time or memory grows as the input grows.
- **Timeout** (19): the maximum time to wait for something before giving up.
- **TLS** (12): Transport Layer Security, which encrypts network connections and verifies who you are talking to (the "S" in HTTPS).
- **Token (LLM)** (03): a small chunk of text, often a word or part of a word, that a language model reads and writes.
- **Token (auth)** (18): a string of characters a client presents to prove who it is, such as a bearer token or JWT (a signed token).
- **Tokenization (search)** (P1): splitting text into individual searchable words (terms).
- **Top-k** (07, 08): picking only the k best items (for example, the 10 highest-scoring results) without sorting everything.
- **Trace (distributed tracing)** (19): a record of one request's journey through several services, with timing for each step.
- **Transaction** (15): a group of database operations that either all succeed or all fail.
- **Tree / binary search tree** (07): a branching structure; a balanced binary search tree keeps items ordered and finds one in O(log n).
- **Two-phase commit** (24): a protocol for making several systems all commit a change, or all abandon it.
- **Type (data type)** (01): the kind of a value (integer, text, list, …), which determines what can be done with it.
- **Unicode** (09): the standard that gives every character in every writing system (and emoji) its own number.
- **Unit test** (05): a test of one small piece of code in isolation.
- **UTC** (09): Coordinated Universal Time, the single world time standard used to avoid time-zone confusion.
- **UTF-8** (09): the most common *encoding* for *Unicode* text.
- **Variable** (01): a named place that holds a value your program can read and change.
- **Version control** (04, T1): software that records changes to files over time, so you can see history and go back.
- **Virtual environment** (04): a private set of installed *packages* for one project, so projects don't interfere with each other.
- **Virtual machine (VM)** (09): software that behaves like a computer and runs programs, such as the Python VM that runs *bytecode*.
- **Virtual memory** (10): the operating system's trick of giving each *process* its own private-looking memory, mapped onto the real memory.
- **Webhook** (P3): a callback in which one system notifies another by sending it an *HTTP* request when something happens.
