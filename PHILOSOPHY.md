# Course Philosophy

> Many technical terms appear below, especially in the mapping table. You are not expected to know them yet: each is taught in the module listed beside it, and the [glossary](resources/glossary.md) gives a plain-language definition of every one.

## The core shift

For fifty years, learning to program meant learning to *produce* code (the written instructions that tell a computer what to do): syntax (the grammar rules of a programming language), idioms (the usual ways experienced programmers phrase things), and typing out data structures (ways of organizing data in memory) by hand. AI systems now produce plausible code faster than any human. What they do not reliably produce is:

1. **The right problem statement.** AI implements what you asked for, not what you needed.
2. **Correctness.** AI output is fluent and confident whether it is right or wrong.
3. **Fitness for production.** Security, performance (speed and resource use), reliability (working correctly over time), operability (being easy to run and fix), and maintainability (being easy to change later) are properties of the whole system, and they are often invisible in a single snippet.
4. **Accountability.** Someone has to own the decision to ship.

This course trains engineers for those four jobs. The human role becomes **specify → delegate → verify → integrate → operate.**

## Design principles

1. **Read more than you write.** Students read far more code than they write. Code literacy (tracing execution, predicting output, spotting defects) is taught directly and assessed constantly.
2. **Verification is the core skill.** Every concept is taught alongside how to check it: a test, a measurement, a proof sketch, or a review question. "How would you know if this is wrong?" is the course's recurring question.
3. **Learn concepts deeply, implementation details lightly.** Students must understand *why* a hash map (a structure for looking things up by key) takes about the same time however much data it holds (written O(1)) and when it slows down. They do not need to memorize how to code the rebalancing steps of a self-balancing tree.
4. **Study AI failure modes as material.** Each module catalogs how AI systems typically fail in that domain (race conditions: bugs that depend on the timing of simultaneous tasks; SQL injection: tricking a database with crafted input; off-by-one errors: loops that run one step too many or too few; hallucinated APIs: functions the AI invents that don't exist; untested edge cases: unusual inputs nobody checked) and has students provoke and catch those failures.
5. **Local, open models on purpose.** Smaller open-weight models (AI models whose trained settings are published so you can run them yourself) fail more often and more visibly. That's useful: students build skepticism and review skills that transfer to stronger frontier models, whose failures are rarer and subtler.
6. **Real artifacts, real life cycle.** Projects go through requirements (what the software must do), design, implementation, testing, review, deployment (releasing to users), monitoring, and incident response (handling outages), not just "make it work."
7. **Math as a tool.** Students' high-school math is put to work in complexity analysis (how a program's running time grows with input size), probability (hashing, load, failure rates), estimation, and invariants (facts that must always stay true).

## What hands-on coding is still required?

"No hands-on coding" does not mean "no code." Graduates must still be able to:

- **Read** Python fluently and TypeScript/JavaScript (a language for web software), SQL (a language for asking databases questions), and shell (typed commands in a terminal window) competently.
- **Make small edits by hand**: fix an off-by-one, change a constant, add a log line, write a test case.
- **Run, debug, and inspect** programs: debuggers (tools that pause a program step by step), logs (a program's written record of what it did), profilers (tools that show where time is spent), and stack traces (the list of function calls active when an error happened).
- **Write precise specifications, tests, and review comments.**

They are not expected to produce large amounts of code from a blank page without assistance.

## Mapping to a traditional CS curriculum

| Traditional course | What we keep | What we compress or skip | Where |
|---|---|---|---|
| CS1/CS2 Intro Programming | Execution model (how a program runs, step by step), types (kinds of values), control flow (if/loop decisions), functions, state (the values a program remembers), reading and tracing code | Syntax drills, writing programs from scratch, memorizing standard library APIs | 01, 04, 13 |
| Data Structures | Operations and costs, choosing structures, invariants, failure modes (hash collisions: two keys landing in the same slot; unbalanced trees: lopsided branching structures that slow down) | Hand-implementing every structure; pointer gymnastics | 06, 07 |
| Algorithms | Asymptotic analysis (how cost grows as input grows), recognizing problem patterns (search, sort, graph, dynamic programming, greedy), correctness arguments | Proof-heavy derivations, contest-style puzzle solving, implementing from memory | 06, 08 |
| Discrete Math | Logic, sets, induction (proving something holds at every step), counting, probability | Formal proof writing beyond what verification needs | 02, 05, 08 |
| Computer Organization / Architecture | Memory hierarchy (fast small memory vs. slow big memory), number representation, compilation vs. interpretation (translating code ahead of time vs. running it directly), cost of operations | Assembly programming (writing processor instructions directly), digital logic design, CPU pipeline details | 09 |
| Operating Systems | Processes (running programs), threads, scheduling (deciding which task runs when), virtual memory, files, permissions, syscalls (requests from a program to the operating system) | Writing a kernel (the core of an operating system); implementing a scheduler or allocator | 10, 11 |
| Networks | TCP/IP and HTTP (the rules computers use to send data), DNS (name lookup), TLS (encryption), latency and bandwidth, failure behavior | Packet-level protocol implementation, routing algorithms in depth | 12 |
| Databases | Relational modeling (organizing data in linked tables), SQL, indexes (lookup shortcuts), transactions and isolation (groups of changes that succeed together and don't interfere), NoSQL trade-offs (non-table databases) | Implementing a storage engine or query optimizer | 15 |
| Software Engineering | Requirements, design, testing, code review, version control, CI/CD (automated build, test, and release), teamwork | Heavyweight process methodologies (UML-heavy design, waterfall artifacts) | 02, 05, 13–17, 20, 21, 27 |
| Object-Oriented Design | Encapsulation (hiding internals), interfaces, composition (building by combining parts), a small set of patterns (reusable design recipes) that show up in real code | Exhaustive pattern catalogs, deep inheritance hierarchies | 14 |
| Security | Threat modeling (listing what could go wrong), OWASP Top 10 (a standard list of web security risks), secrets, auth (login and permissions), supply chain (risks in code you depend on), prompt injection (text that tricks an AI) | Cryptographic algorithm internals | 18 |
| Distributed Systems | Replication (copies of data), partitioning (splitting data across machines), consistency models, queues, idempotency (safe to repeat), failure modes | Consensus protocol proofs | 23, 24 |
| *(new)* | How LLMs (large language models) generate code; prompting as specification; agentic workflows (AI tools acting in loops); evaluating AI components | (none) | 03, 26 |
| *(new)* | Reliability, observability (seeing inside a running system), incident response | (none; usually missing from CS degrees) | 19, 22 |
| *(often missing: "the missing semester")* | Git (version control) in depth, editors and debuggers, command-line tools, containers (packaged, isolated programs), team tooling | GUI-only workflows; memorizing flags | Toolkit T1–T7 |

## What this course does not replace

- Theory of computation, compilers, graphics, ML theory, and other specializations remain valuable electives.
- Deep systems work (kernels, databases, compilers: the programs that translate code into runnable form) still requires the ability to write intricate code by hand. Students heading there should take traditional courses as well.

## A note on AI tools changing

Specific models and tools will change every few months. The course teaches durable concepts (context, specification, verification, failure modes) and treats tools as interchangeable. Instructors should refresh the model recommendations in [setup/](setup/) each term.
