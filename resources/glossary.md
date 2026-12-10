# Glossary

Terms used across the course, with the module where each is introduced or covered in depth. Module numbers refer to [the course map](../README.md#course-map).

## A–C

- **Acceptance criteria** (02): concrete, testable conditions a feature must meet to count as done.
- **ACID** (15): Atomicity, Consistency, Isolation, Durability, the guarantees of database transactions.
- **Agent (coding agent)** (00, 03): an AI system that can take actions such as reading files, editing code, and running commands in a loop toward a goal.
- **Algorithm** (08): a finite, well-defined procedure for solving a problem.
- **Amortized cost** (06): the average cost per operation over a sequence of operations, even when individual operations are occasionally expensive (e.g., growing a dynamic array).
- **API (Application Programming Interface)** (16): a defined way for one piece of software to request work from another.
- **Assertion** (05): a statement in a test (or code) that must be true; if false, the test fails.
- **Asynchronous (async) processing** (11, 24): work done later or concurrently, instead of making the caller wait for it.
- **Authentication** (18): verifying *who* someone is.
- **Authorization** (18): deciding *what* an authenticated party may do.
- **Availability** (19): the fraction of time a system is working for its users.
- **Backpressure** (24): a mechanism for a slow component to signal upstream components to slow down, instead of being overwhelmed.
- **Backoff (exponential)** (19, 24): waiting progressively longer between retries (e.g., 100 ms, 200 ms, 400 ms).
- **Big-O notation** (06): a description of how cost grows with input size, ignoring constant factors. O(n) means cost grows proportionally to n.
- **Binary search** (08): finding an item in sorted data by repeatedly halving the search range. O(log n).
- **BM25** (P1): a widely used formula for ranking documents by relevance to a keyword query.
- **Boundary value analysis** (05): testing at and around the edges of valid input ranges, where bugs cluster.
- **Branch (git)** (04): an independent line of development in a repository.
- **Cache** (23): a fast store holding copies of data to avoid recomputing or re-fetching it.
- **Cache-aside** (23): a pattern where the application checks the cache, and on a miss reads from the database and populates the cache.
- **Cache stampede** (23): many requests simultaneously missing the cache and hitting the backend at once.
- **CAP theorem** (23): when a network partition occurs, a distributed system must choose between consistency and availability.
- **Canary deployment** (20): releasing a change to a small fraction of traffic first, and watching for problems before rolling out widely.
- **CI/CD** (20): Continuous Integration (automatically building and testing every change) and Continuous Delivery or Deployment (automatically releasing changes that pass).
- **Cohesion** (13): how closely related the responsibilities within a module are. High cohesion is good.
- **Composition** (14): building objects by combining other objects, as an alternative to inheritance.
- **Concurrency** (11): multiple tasks making progress during overlapping time periods.
- **Consistency (in distributed systems)** (23): guarantees about whether and when all readers see the latest write; ranges from strong to eventual.
- **Container** (20): a packaged, isolated process with its own filesystem and dependencies (e.g., Docker).
- **Context window** (03): the maximum amount of text (in tokens) a language model can consider at once.
- **Contract test** (21): a test that checks one service meets the interface another service relies on.
- **Coupling** (13): how much one module depends on the internals of another. Low coupling is good.
- **Coverage (code coverage)** (05): the fraction of code executed by tests. Necessary but not sufficient for test quality.
- **CPU-bound vs. I/O-bound** (09, 11): whether a task is limited by computation or by waiting on disk or network.

## D–H

- **Data race** (11): two threads accessing the same memory concurrently, at least one writing, without synchronization.
- **Dead-letter queue (DLQ)** (24): where messages go after repeatedly failing processing, so they don't block the queue.
- **Deadlock** (11): two or more tasks each waiting for a resource another holds, so none can proceed.
- **Dependency (package)** (04): external code your project relies on.
- **Dependency injection** (14): passing a component's dependencies in from outside, making it easier to test and change.
- **Design doc** (25): a written proposal describing a system's requirements, design, alternatives, and trade-offs.
- **DNS** (12): the Domain Name System, which maps names like `example.com` to IP addresses.
- **Dynamic programming** (08): solving a problem by combining solutions to overlapping subproblems, storing results to avoid recomputation.
- **Encapsulation** (14): hiding an object's internal state behind a defined interface.
- **Equivalence partitioning** (05): grouping inputs that should behave the same, and testing one representative from each group.
- **Error budget** (19): the amount of unreliability an SLO allows (e.g., 0.1% of requests may fail over 30 days).
- **Eval (evaluation)** (26): a systematic test of an AI component's quality on a defined dataset.
- **Eventual consistency** (23): a guarantee that, absent new writes, all replicas will eventually agree.
- **Expand–contract migration** (15, 20): changing a schema in backward-compatible steps (add new, migrate, remove old) so code and schema can deploy independently.
- **Feature flag** (20): a runtime switch to turn functionality on or off without redeploying.
- **File descriptor** (10): an operating system handle for an open file, socket, or other I/O resource.
- **Flaky test** (21): a test that sometimes passes and sometimes fails without code changes.
- **Floating point** (09): the approximate representation of real numbers in computers; `0.1 + 0.2 != 0.3`.
- **Garbage collection** (09): automatic reclamation of memory no longer in use.
- **Git** (04): the standard distributed version control system.
- **Golden signals** (19): latency, traffic, errors, and saturation, the four key metrics for a service.
- **Graph** (07): a structure of nodes connected by edges; models networks, dependencies, and relationships.
- **Hallucination** (03): a model producing confident but false content, such as a nonexistent API.
- **Hash function / hash map** (07): a function mapping keys to numbers; a hash map uses it for average O(1) lookup.
- **Heap (data structure)** (07): a tree-based structure giving fast access to the minimum or maximum element; used for priority queues and top-k.
- **Heap (memory)** (09): the region of memory for dynamically allocated data.
- **HTTP** (12): the request–response protocol of the web; methods (GET, POST, …) and status codes (200, 404, …).

## I–O

- **Idempotency** (16, 24): an operation is idempotent if doing it twice has the same effect as doing it once.
- **Idempotency key** (16): a client-supplied unique identifier that lets a server recognize and deduplicate retries.
- **IDOR (Insecure Direct Object Reference)** (18): accessing another user's resource by changing an ID, because the server doesn't check ownership.
- **Incident** (19): an unplanned disruption or degradation of service.
- **Index (database)** (15): a data structure that speeds up lookups on a column, at the cost of storage and slower writes.
- **Inheritance** (14): defining a class as a specialized version of another class.
- **Injection** (18): untrusted input interpreted as code or commands (SQL injection, command injection).
- **Integration test** (21): a test that checks multiple components working together, often with real dependencies.
- **Interface** (14, 16): the set of operations a component exposes, independent of how they're implemented.
- **Interpreter vs. compiler** (09): an interpreter executes code directly; a compiler translates it to another form (often machine code) ahead of time.
- **Invariant** (08, 15): a property that must always hold, such as "the list is sorted" or "a seat is booked at most once."
- **Isolation level** (15): how much concurrent transactions can see of each other's uncommitted or concurrent changes.
- **Jitter** (19, 24): randomness added to retry delays so clients don't retry in synchronized waves.
- **JSON** (12): a common text format for structured data.
- **Latency** (12, 19): the time to complete one operation; usually reported as percentiles (p50, p95, p99).
- **Linked list** (07): a sequence of nodes where each points to the next; O(1) insertion at known positions, O(n) lookup.
- **Linter** (04, 13): a tool that flags style problems and likely bugs without running the code.
- **Load balancer** (23): distributes incoming requests across multiple servers.
- **Load test** (21): measuring system behavior under a specified amount of traffic.
- **Lock (mutex)** (11): a mechanism ensuring only one task at a time accesses a resource.
- **Message queue** (24): a buffer where producers put messages and consumers take them, decoupling the two.
- **Migration (schema)** (15): a versioned, scripted change to a database schema.
- **Mock / test double** (05): a stand-in object used in tests in place of a real dependency.
- **Mutation testing** (05): deliberately introducing small bugs (mutants) to check whether the tests catch them.
- **N+1 query problem** (15): issuing one query to get a list, then one more query per item.
- **Normalization** (15): organizing tables to reduce duplicated data.
- **Observability** (19): the ability to understand a system's internal state from its outputs: logs, metrics, and traces.
- **Open-weight model** (setup, 03): a language model whose weights are published so anyone can run it locally.
- **Oracle (test oracle)** (05): an independent source of the correct expected result.
- **OWASP Top 10** (18): a widely used list of the most critical web application security risks.

## P–S

- **p99 (99th percentile)** (19): the value below which 99% of measurements fall; a common way to describe tail latency.
- **Pagination** (16): returning results in pages; cursor-based pagination is robust to changing data.
- **Partitioning / sharding** (23): splitting data across multiple machines by key.
- **Postmortem** (19, 27): a blameless written analysis of an incident and its lessons.
- **Process** (10): a running program with its own memory space.
- **Prompt injection** (18, 26): untrusted text that manipulates an LLM into ignoring its instructions or taking unintended actions.
- **Property-based testing** (05): generating many random inputs and checking that general properties hold for all of them.
- **Pull request (PR)** (17): a proposed change submitted for review before merging.
- **Quantization** (setup, 03): storing model weights at lower precision (e.g., 4-bit) to reduce memory use, at some cost in quality.
- **Race condition** (11): a bug where the outcome depends on the timing of concurrent operations.
- **Rate limiting** (16, 18): restricting how many requests a client may make in a time window.
- **Recursion** (08): a function that calls itself on smaller instances of a problem.
- **Refactoring** (13): changing code's structure without changing its behavior.
- **Regression** (21): a bug that reappears, or functionality that breaks, after a change.
- **Replication** (23): keeping copies of data on multiple machines for availability and read scaling.
- **REST** (16): an architectural style for HTTP APIs based on resources and standard methods.
- **Retrieval-augmented generation (RAG)** (26): giving an LLM relevant retrieved documents as context to ground its answers.
- **Rollback** (20): reverting to a previous version after a bad deployment.
- **Runbook** (19): step-by-step instructions for responding to a specific alert or operation.
- **Scalability** (23): a system's ability to handle more load by adding resources.
- **Schema** (15): the structure of data: tables, columns, types, and constraints.
- **Secret** (18): a credential such as a password, API key, or token that must not be disclosed.
- **Semantic versioning** (04, 16): `MAJOR.MINOR.PATCH` versioning where a major bump signals breaking changes.
- **Shell** (04): a command-line interface for running programs (e.g., bash, zsh).
- **SLI / SLO / SLA** (19): Service Level Indicator (a measured quantity), Objective (the target for it), and Agreement (a contractual promise, usually with penalties).
- **SOLID** (14): five object-oriented design principles: Single responsibility, Open/closed, Liskov substitution, Interface segregation, Dependency inversion.
- **Specification (spec)** (02): a precise description of what software must do.
- **SQL** (15): the standard language for querying relational databases.
- **Stack (memory)** (09): the region of memory holding function calls and local variables.
- **Stack trace** (22): the list of function calls active when an error occurred.
- **Stateless service** (23): a service that keeps no per-client state between requests, making it easy to scale horizontally.
- **STRIDE** (18): a threat-modeling checklist: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege.
- **Syscall (system call)** (10): a request from a program to the operating system kernel.

## T–Z

- **TCP / UDP** (12): transport protocols. TCP gives reliable, ordered byte streams; UDP sends independent datagrams with no delivery guarantee.
- **Technical debt** (13, 27): the future cost of shortcuts taken now.
- **Temperature** (03): a sampling setting controlling how random a model's output is.
- **Thread** (10, 11): an independent path of execution within a process, sharing its memory.
- **Threat model** (18): a structured analysis of what could go wrong security-wise, and how to prevent it.
- **Throughput** (19): operations completed per unit of time.
- **Time complexity / space complexity** (06): how running time or memory grows with input size.
- **Timeout** (19): a maximum time to wait for an operation before giving up.
- **TLS** (12): Transport Layer Security, which encrypts and authenticates network connections (the "S" in HTTPS).
- **Token (LLM)** (03): a chunk of text, roughly a word fragment, that a language model processes.
- **Token (auth)** (18): a credential string presented to prove identity, such as a bearer token or JWT.
- **Trace (distributed tracing)** (19): a record of one request's path through multiple services, with timing for each step.
- **Transaction** (15): a group of database operations that succeed or fail together.
- **Tree / binary search tree** (07): a hierarchical structure; a balanced binary search tree gives O(log n) ordered lookup.
- **Two-phase commit** (24): a protocol for committing a transaction atomically across multiple systems.
- **Type (data type)** (01): the kind of a value (integer, string, list…) that determines what operations are valid on it.
- **Unit test** (05): a test of a small piece of code in isolation.
- **Version control** (04): tracking changes to files over time, with history and the ability to revert.
- **Virtual environment** (04): an isolated set of installed packages for one project.
- **Virtual memory** (10): the OS abstraction giving each process its own address space, mapped onto physical memory.
- **Webhook** (P3): an HTTP callback in which one system notifies another by sending a request when an event occurs.
