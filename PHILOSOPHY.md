# Course Philosophy

## The core shift

For fifty years, learning to program meant learning to *produce* code: syntax, idioms, and typing out data structures by hand. AI systems now produce plausible code faster than any human. What they do not reliably produce is:

1. **The right problem statement.** AI implements what you asked for, not what you needed.
2. **Correctness.** AI output is fluent and confident whether it is right or wrong.
3. **Fitness for production.** Security, performance, reliability, operability, and maintainability are properties of the whole system, and they are often invisible in a single snippet.
4. **Accountability.** Someone has to own the decision to ship.

This course trains engineers for those four jobs. The human role becomes **specify → delegate → verify → integrate → operate.**

## Design principles

1. **Read more than you write.** Students read far more code than they write. Code literacy (tracing execution, predicting output, spotting defects) is taught directly and assessed constantly.
2. **Verification is the core skill.** Every concept is taught alongside how to check it: a test, a measurement, a proof sketch, or a review question. "How would you know if this is wrong?" is the course's recurring question.
3. **Learn concepts deeply, implementation details lightly.** Students must understand *why* a hash map is O(1) on average and when it degrades. They do not need to memorize how to code a red-black tree rotation.
4. **Study AI failure modes as material.** Each module catalogs how AI systems typically fail in that domain (race conditions, SQL injection, off-by-one errors, hallucinated APIs, untested edge cases) and has students provoke and catch those failures.
5. **Local, open models on purpose.** Smaller open-weight models fail more often and more visibly. That's useful: students build skepticism and review skills that transfer to stronger frontier models, whose failures are rarer and subtler.
6. **Real artifacts, real life cycle.** Projects go through requirements, design, implementation, testing, review, deployment, monitoring, and incident response, not just "make it work."
7. **Math as a tool.** Students' high-school math is put to work in complexity analysis, probability (hashing, load, failure rates), estimation, and invariants.

## What hands-on coding is still required?

"No hands-on coding" does not mean "no code." Graduates must still be able to:

- **Read** Python fluently and TypeScript/JavaScript, SQL, and shell competently.
- **Make small edits by hand**: fix an off-by-one, change a constant, add a log line, write a test case.
- **Run, debug, and inspect** programs: debuggers, logs, profilers, stack traces.
- **Write precise specifications, tests, and review comments.**

They are not expected to produce large amounts of code from a blank page without assistance.

## Mapping to a traditional CS curriculum

| Traditional course | What we keep | What we compress or skip | Where |
|---|---|---|---|
| CS1/CS2 Intro Programming | Execution model, types, control flow, functions, state, reading and tracing code | Syntax drills, writing programs from scratch, memorizing standard library APIs | 01, 04, 13 |
| Data Structures | Operations and costs, choosing structures, invariants, failure modes (hash collisions, unbalanced trees) | Hand-implementing every structure; pointer gymnastics | 06, 07 |
| Algorithms | Asymptotic analysis, recognizing problem patterns (search, sort, graph, DP, greedy), correctness arguments | Proof-heavy derivations, contest-style puzzle solving, implementing from memory | 06, 08 |
| Discrete Math | Logic, sets, induction for invariants, counting, probability | Formal proof writing beyond what verification needs | 02, 05, 08 |
| Computer Organization / Architecture | Memory hierarchy, number representation, compilation vs. interpretation, cost of operations | Assembly programming, digital logic design, CPU pipeline details | 09 |
| Operating Systems | Processes, threads, scheduling, virtual memory, files, permissions, syscalls | Writing a kernel; implementing a scheduler or allocator | 10, 11 |
| Networks | TCP/IP, DNS, HTTP, TLS, latency and bandwidth, failure behavior | Packet-level protocol implementation, routing algorithms in depth | 12 |
| Databases | Relational modeling, SQL, indexes, transactions and isolation, NoSQL trade-offs | Implementing a storage engine or query optimizer | 15 |
| Software Engineering | Requirements, design, testing, code review, version control, CI/CD, teamwork | Heavyweight process methodologies (UML-heavy design, waterfall artifacts) | 02, 05, 13–17, 20, 21, 27 |
| Object-Oriented Design | Encapsulation, interfaces, composition, a small set of patterns that show up in real code | Exhaustive pattern catalogs, deep inheritance hierarchies | 14 |
| Security | Threat modeling, OWASP Top 10, secrets, auth, supply chain, prompt injection | Cryptographic algorithm internals | 18 |
| Distributed Systems | Replication, partitioning, consistency models, queues, idempotency, failure modes | Consensus protocol proofs | 23, 24 |
| *(new)* | How LLMs generate code; prompting as specification; agentic workflows; evaluating AI components | (none) | 03, 26 |
| *(new)* | Reliability, observability, incident response | (none; usually missing from CS degrees) | 19, 22 |
| *(often missing: "the missing semester")* | Git in depth, editors and debuggers, command-line tools, containers, team tooling | GUI-only workflows; memorizing flags | Toolkit T1–T7 |

## What this course does not replace

- Theory of computation, compilers, graphics, ML theory, and other specializations remain valuable electives.
- Deep systems work (kernels, databases, compilers) still requires the ability to write intricate code by hand. Students heading there should take traditional courses as well.

## A note on AI tools changing

Specific models and tools will change every few months. The course teaches durable concepts (context, specification, verification, failure modes) and treats tools as interchangeable. Instructors should refresh the model recommendations in [setup/](setup/) each term.
