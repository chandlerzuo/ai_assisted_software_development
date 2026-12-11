# Module 24: Distributed Systems Patterns

> **Slides:** [lecture deck](../../slides/24-distributed-systems-patterns/index.html), with animated visualizations and demos
> **Replaces / compresses:** the second half of a distributed systems course (messaging, failure handling, coordination), plus the integration-patterns material usually learned only on the job.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 11 Concurrency, 15 Data modeling & databases, 16 API design & contracts, 19 Reliability & observability, 23 System design fundamentals

## Why this matters

As soon as work crosses a network, three things you could take for granted on one machine are gone. A call might **fail**. It might **succeed without you finding out** (the response was lost). And it might **happen twice** (you retried). A booking service that charges a credit card, sends a confirmation email, and updates a seat map is really three systems that can each fail independently and in any order.

Suppose a P3 (the course's third project) worker charges the card and then crashes before marking the job done. The queue redelivers the job, the worker charges the card again, and the customer is billed twice. Every line of the worker might pass code review on its own. The bug is in the *pattern*: the system assumed exactly-once delivery, which no queue actually provides.

This module teaches the small set of patterns that make distributed systems correct despite failures: asynchronous messaging, idempotency, the outbox, sagas, backpressure, rate limiting, and leader election. These are exactly the places where AI-generated code looks finished and isn't. The happy path works in a demo, and the failure paths only show up in production.

## Learning objectives

After this module, students can:

- **Explain** why exactly-once *delivery* is impossible in general, and how at-least-once delivery plus idempotent processing achieves exactly-once *effects*.
- **Choose** between synchronous calls, point-to-point queues, and pub/sub topics for a given interaction.
- **Design** an idempotent consumer using idempotency keys or deduplication tables, and review AI code for idempotency bugs.
- **Apply** the transactional outbox pattern to avoid the dual-write problem.
- **Design** a saga with compensating actions for a multi-step business workflow.
- **Design** backpressure and rate limiting (token bucket) so overload degrades gracefully.
- **Explain** why distributed locks and leader election need leases and fencing tokens.
- **Inject** failures (crashes, duplicates, delays) to test that these patterns actually hold.

## Core concepts

**Key terms used throughout** (plain-language versions; each is developed below):

- **Message / queue / consumer / producer:** a message is a small package of data describing a job or event. A queue is a waiting line that holds messages. A producer puts messages in; a consumer takes them out and does the work. A **worker** is a consumer program that runs continuously.
- **Ack (acknowledge):** the consumer's "I'm done with this message, you can delete it" signal to the queue.
- **Broker:** the server program that runs the queues and topics (Kafka, RabbitMQ, SQS).
- **Transaction (ACID):** a group of database changes that either all happen or none do. "ACID" is the set of guarantees databases give for this (Module 15).
- **RPS:** requests per second. **Latency:** how long one request takes.
- **Idempotent:** safe to do twice (defined in section 4).

### 1. The eight fallacies, briefly

Engineers new to distributed systems tend to assume: the network is reliable, latency is zero, bandwidth is infinite, the network is secure, topology doesn't change, there's one administrator, transport cost is zero, and the network is homogeneous. All eight are false, and each one has caused real outages. The most important consequence: **a timeout (giving up after waiting too long for a reply) tells you nothing about whether the operation happened.**

```
client ──request──► server   (server processes it, commits)
client ◄──response── ✗       (response lost)
client: "timeout. Did it work?"   ← you cannot know
```

So any operation you retry must be safe to repeat. That's **idempotency**, and it shows up in every section below.

### 2. Synchronous vs. asynchronous communication

| | Synchronous (HTTP/RPC: a request that waits for the reply; RPC means calling a function that runs on another machine) | Asynchronous (queue/topic) |
|---|---|---|
| Caller waits? | Yes | No. Enqueue and move on. |
| Coupling | The caller fails if the callee is down | The producer keeps working; the queue buffers |
| Latency | Lower for one call | Higher end to end, but smooths spikes |
| Good for | Reads, user-facing requests that need an answer now | Emails, payments processing, image resizing, fan-out, anything slow or retryable |

**Rule of thumb:** keep the user-facing request path short and synchronous, and push everything that doesn't need to finish before the response into a queue.

### 3. Queues and pub/sub

- **Point-to-point queue** (for example SQS, RabbitMQ queues, Redis lists or streams; Redis is a fast in-memory data store that can also act as a queue): each message is processed by **one** consumer from a pool. Use it to distribute work.
- **Publish/subscribe topic** (for example Kafka topics, SNS, Redis pub/sub): each message goes to **every** subscriber group (a set of consumers that share the work of one subscription). Use it to broadcast events ("BookingConfirmed") to many independent services: email, analytics, cache invalidation.
- **Log-based brokers** (Kafka, Redis Streams) keep messages in an ordered, replayable log that's partitioned by key (the log is split into independent lanes, and messages with the same key land in the same lane). Ordering is guaranteed only **within a partition**, so all events for one booking should use the same key.

**Delivery semantics**

| Semantics | How | Risk |
|---|---|---|
| At-most-once | Ack before processing | Messages lost on crash |
| At-least-once | Process, *then* ack | **Duplicates** on crash or redelivery. This is the realistic default. |
| Exactly-once effects | At-least-once + idempotent processing (or transactional processing within one system) | Requires deliberate design |

**Visibility timeout / ack deadline:** when a consumer takes a message, it's hidden from other consumers for *T* seconds. If the consumer doesn't ack within *T* (because it crashed, or because it's just slow), the message is redelivered, possibly *while the first consumer is still working on it*. So duplicates can be **concurrent**, not just sequential.

**Poison messages and dead-letter queues (DLQs):** a message that always fails (malformed, or one that triggers a bug) gets retried forever and blocks progress. Cap the retries, then move it to a DLQ, alert on DLQ depth, and give operators a way to inspect and replay messages.

**Retries:** use exponential backoff (wait longer after each failure: 1 s, 2 s, 4 s, ...) with **jitter** (a random amount added so clients don't all retry at the same instant) (`sleep(random(0, base * 2**attempt))`). Without jitter, failed clients retry in synchronized waves. Retry only errors that might be transient (timeouts, 503s, throttling), never 400-class validation errors. (HTTP status codes: 503 means "server temporarily unavailable," 429 means "you're sending too many requests," and 4xx codes like 400 mean "your request itself is wrong," so retrying can't help.)

### 4. Idempotency

An operation is **idempotent** if doing it twice has the same effect as doing it once. `SET seat_status = 'booked'` is idempotent (running it ten times leaves the seat booked). `balance = balance - 50` is not.

**Idempotent consumers.** Give each message a unique ID and record processed IDs **in the same transaction as the effect**:

```python
def handle(msg):
    with db.transaction():
        inserted = db.execute(
            "INSERT INTO processed_messages (id) VALUES (%s) ON CONFLICT DO NOTHING",   # insert; silently skip if this id already exists
            msg.id,
        ).rowcount
        if inserted == 0:
            return                     # already processed; just ack
        db.execute("UPDATE seats SET status='booked', booking_id=%s WHERE id=%s",
                   msg.booking_id, msg.seat_id)
    queue.ack(msg)
```

Why the same transaction? If you record the ID and apply the effect in separate steps, a crash between them leaves you with either a duplicate or a lost message.

**Idempotency keys for APIs.** For a non-idempotent API like "charge card" or "create booking," the client generates a key (a UUID, a random unique identifier) and sends it as a header (extra labeled information attached to an HTTP request). The server stores `(key → result)`. If the same key arrives again, it returns the stored result instead of repeating the action. Payment APIs work this way. The key must be scoped per client and stored durably, and requests that are concurrent with the same key must be handled (a unique constraint (a database rule rejecting duplicate values) plus a "processing" state).

**External side effects** like sending an email or calling a third party can't join your database transaction. Either the third party accepts an idempotency key, or you accept a small chance of a duplicate (for email, usually fine), or you record "about to send" first and reconcile.

### 5. The dual-write problem and the transactional outbox

Here's a common bug, which AI tools generate all the time:

```python
def book(seat_id, user_id):
    db.execute("UPDATE seats SET status='booked' ...")   # 1. write DB
    db.commit()
    queue.publish("BookingConfirmed", {...})             # 2. publish event
```

"Dual write" means writing to two separate systems (here a database and a queue) as one logical step. A crash between steps 1 and 2 means the seat is booked but no confirmation is ever sent. Swapping the order gives the opposite bug: an event goes out for a booking that never committed. You **cannot** atomically write to two different systems.

**Outbox pattern:** write the event into an `outbox` table **in the same DB transaction** as the business change. A separate relay process reads unsent outbox rows, publishes them, and marks them sent.

```
┌──────────── one DB transaction ───────────┐
│ UPDATE seats ...                          │
│ INSERT INTO outbox (id, type, payload)    │
└───────────────────────────────────────────┘
        relay: SELECT unsent FROM outbox → publish → mark sent
```

The relay can crash after publishing but before marking the row sent, so it may publish twice. That's at-least-once delivery again, which means **consumers must be idempotent** (use the outbox row ID as the message ID). Change data capture (CDC) tools such as Debezium implement the relay by tailing the database log (the file where the database records every change it makes).

### 6. Sagas: transactions across services

A business operation like "book a ticket" might span services: reserve a seat → charge payment → issue the ticket. There's no practical distributed ACID transaction available (two-phase commit, a protocol where all services vote "ready" and then all commit together, exists, but it's slow and fragile and rarely used across services). A **saga** breaks the operation into local transactions, each with a **compensating action** that semantically undoes it:

| Step | Action | Compensation |
|---|---|---|
| 1 | Reserve seat (status = held, expires in 10 min) | Release seat |
| 2 | Charge card | Refund |
| 3 | Issue ticket | Void ticket |

If step 2 fails, run the compensation for step 1. If step 3 fails, run the compensations for 2 and then 1.

- **Orchestration:** a central coordinator (a state machine, meaning a record of which step the workflow is on, saved in the DB) drives the steps. It's easier to understand, test, and monitor. This is the recommended default.
- **Choreography:** each service reacts to the previous service's events. It's less centralized but harder to follow once there are more than a few steps.

Key properties: every step and every compensation must be **idempotent** (they'll be retried). Compensations are *semantic*, not true rollbacks: a refund is not the same as never charging, and the customer may see both. And intermediate states are visible to others, so design states like `held` explicitly.

### 7. Backpressure and load shedding

When producers outrun consumers, *something* has to give. Unbounded queues just turn an overload into a memory exhaustion (running out of RAM) or a multi-hour backlog. Options:

- **Bounded queues:** when full, block the producer or reject the request (HTTP 429/503). Fast rejection beats slow failure.
- **Load shedding:** under overload, drop low-priority work first (analytics before checkout).
- **Concurrency limits:** cap in-flight requests per instance, such as the DB connection pool size (a fixed set of reusable database connections). Little's Law gives the relationship: **L = λ · W** (requests in flight = arrival rate × time in system). At 500 RPS and 0.2 s per request, you need about 100 concurrent slots. If latency rises to 2 s, you need 1,000. That's why slow dependencies exhaust thread pools (the fixed number of tasks a program can run at once).
- **Timeouts everywhere,** with each downstream timeout shorter than the upstream one, so callers don't wait on work nobody wants anymore.
- **Circuit breakers:** after repeated failures to a dependency, fail fast for a cool-down period instead of piling on.

**Virtual waiting rooms** for ticket on-sales are a backpressure pattern. Admit users at a rate the booking path can handle, and give everyone else a position in line.

### 8. Rate limiting

Rate limiting protects your service from abusive or buggy clients and enforces fairness.

**Token bucket** (the most common algorithm): a bucket holds up to *B* tokens and refills at *r* tokens/second, and each request consumes one. This allows bursts up to *B* while enforcing a long-run average of *r*.

```python
def allow(bucket, now):
    elapsed = now - bucket.last
    bucket.tokens = min(bucket.capacity, bucket.tokens + elapsed * bucket.rate)
    bucket.last = now
    if bucket.tokens >= 1:
        bucket.tokens -= 1
        return True
    return False
```

Other algorithms: **fixed window** (simple, but allows 2× bursts at window edges), **sliding window log/counter** (more accurate), and **leaky bucket** (smooths output to a constant rate).

**Distributed rate limiting:** with several app instances, per-process counters let a client get N× the limit. Use a shared store (Redis with an atomic Lua script, a small program Redis runs as one indivisible step, or `INCR` + `EXPIRE`, commands that add 1 to a counter and make it vanish after a time), or accept approximate per-instance limits of `limit / N`. Decide what happens if the rate-limit store is down: **fail open** (allow requests, which risks overload) or **fail closed** (deny them, which risks an outage). For most APIs, fail open is right. For login-attempt limits, fail closed.

Return `429 Too Many Requests` with a `Retry-After` header (which tells the client how many seconds to wait).

### 9. Coordination: locks, leases, leader election

Sometimes exactly one node must do something: run the nightly job, own a partition, or act as the database primary.

- **Leader election** relies on a consensus system (etcd, ZooKeeper, Consul, or a database with strong consistency; consensus means several machines reliably agreeing on one answer even if some fail) to agree on one leader. **Don't build your own.**
- **Leases:** leadership or a lock is granted for a limited time (say 10 s) and must be renewed. If the holder dies, the lease expires and someone else takes over.
- **The pause problem:** a leader can be paused (a GC pause, where the language's garbage collector freezes the program to reclaim memory; a VM migration, where a virtual machine is moved between hosts; a laptop lid closed) longer than its lease, wake up, and keep acting while a new leader is already active. That's split brain (two nodes both believing they are in charge).
- **Fencing tokens:** each time the lock is granted, it comes with a number that increases (33, then 34, ...). The protected resource rejects writes carrying a token lower than the highest one it has seen. That turns "two leaders" from data corruption into a rejected write.

```
Leader A (token 33) ── GC pause ──────────────► write(token=33) ✗ rejected
Leader B (token 34) ──────► write(token=34) ✓
```

A Redis `SET key value NX PX 10000` command (set the key only if it doesn't exist, expiring after 10,000 ms) used as a lock is fine for **efficiency** (avoiding duplicate work that's harmless if it happens). It is not sufficient for **correctness** (when duplicate work corrupts data) unless the resource also checks fencing tokens. Often the simplest correct design avoids locks entirely: use a database unique constraint or a conditional update (`UPDATE seats SET status='held' WHERE id=? AND status='available'`) and check the affected row count.

### 10. Testing these patterns: failure injection

None of this can be verified by reading the happy path. Test it by **causing the failures**:

- Kill workers mid-processing (`docker kill <container>` stops a container, a packaged isolated program, abruptly; `kill -9 <PID>` force-stops the process with that process ID number, with no chance to clean up).
- Deliver every message twice (a test harness that duplicates messages).
- Add latency and drop connections (Toxiproxy, a proxy that simulates a bad network; `tc netem`, a Linux command that adds artificial delay or packet loss).
- Stop the broker or database for 30 s, then bring it back.
- Assert **invariants** (statements that must always be true) afterwards: no seat booked twice, every confirmed booking has exactly one charge, every outbox row eventually sent, DLQ empty or explained.

This is **chaos engineering** (deliberately breaking things to see whether the system survives) at small scale. P3 requires it.

## What we skip (and why)

- **Consensus protocol internals** (Paxos, Raft). Use existing implementations. Knowing *that* leader election needs consensus and fencing is what matters at this level.
- **Two-phase commit in depth.** It's rarely used across services in modern systems. Know that it exists and why sagas usually win.
- **Vector clocks, CRDTs, and formal ordering theory.** Important for database builders, not for typical application engineers.
- **Broker-specific tuning** (Kafka partition rebalancing, exactly-once transactions configuration). That's documentation work, done when you need it.
- **Service mesh and microservice decomposition at scale.** Most systems you'll work on early have a handful of services. Premature microservices are a cost, not a benefit.

## How AI gets this wrong

| Failure mode | What it looks like | Detection |
|---|---|---|
| Assumes exactly-once delivery | Consumer has no dedup; increments counters or charges cards directly | Ask "what happens if this message is delivered twice? Concurrently?" Run a duplicate-delivery test. |
| Ack before processing | `msg.ack()` at the top of the handler "to avoid redelivery" | Look at where the ack happens relative to side effects. |
| Dual writes | DB commit followed by `publish()`, or the reverse | Search for publishes or HTTP calls next to commits; require an outbox. |
| Dedup outside the transaction | Checks `if id in processed` and then processes in a separate step | Check that the dedup record and the effect commit atomically. |
| Retries without backoff or jitter, or retrying non-retryable errors | `while True: try ... except: continue` (retry forever, instantly, on any error) | Grep for retry loops; check the error classification and cap. |
| Unbounded queues and no DLQ | `queue.Queue()` with no maxsize; infinite redelivery | Ask what happens at 10× load and with a malformed message. |
| Naive distributed locks | Redis lock with no expiry, or no fencing for a correctness-critical section | Ask what happens if the holder pauses for 30 s. |
| In-process rate limiting presented as global | A dict of counters in app memory | Run 3 instances and test the limit. |
| Sagas without compensation idempotency | A refund issued twice on retry | Run compensations twice in tests. |

Small local models make these mistakes almost every time, which makes them useful sparring partners for this module.

## Labs (open-source LLM)

### Lab 24.1: Break the worker

- **Goal:** watch at-least-once delivery create duplicates, then fix it with idempotency.
- **Setup:** a 7B+ model with Aider; Docker Compose (a tool that starts several containers from one config file) with Postgres (a database) and Redis (Redis Streams as the queue), or RabbitMQ. Use your P3 worker if it exists.
- **Steps:**
  1. Prompt: *"Write a worker that consumes `charge` jobs from a Redis Stream consumer group and inserts a row into a `charges` table, then acks."* Review the code: where's the ack? Is there any dedup?
  2. Write an invariant check script: `SELECT job_id, COUNT(*) FROM charges GROUP BY job_id HAVING COUNT(*) > 1` must return no rows (it lists any job_id that appears more than once, i.e. a duplicate charge).
  3. Enqueue 1,000 jobs. While they're being processed, run `docker kill` on the worker a few times and restart it. Then run the invariant check. Count the duplicates.
  4. Write the fix spec yourself (dedup table, same transaction), then have the AI implement it. Repeat step 3 until the invariant holds over several runs.
  5. Bonus: make processing slower than the visibility/claim timeout and show that duplicates can be *concurrent*. Does your fix still hold? (It should, if it uses a unique constraint.)
- **Deliverable:** lab report with duplicate counts before and after, the final handler code annotated with *why* each line matters, and the invariant script.

### Lab 24.2: Outbox

- **Goal:** fix a dual-write bug.
- **Steps:**
  1. Ask the AI for a booking endpoint that updates the DB and publishes a `BookingConfirmed` event. It'll probably produce a dual write.
  2. Inject a crash between the commit and the publish (`os._exit(1)`, which kills the Python process instantly, behind an env flag, an environment variable that switches the crash on). Show the lost event.
  3. Specify and implement an outbox table and relay. Inject crashes in the relay between publish and mark-sent. Show that duplicates occur and that your idempotent consumer absorbs them.
- **Deliverable:** a sequence diagram of the final design and the test results.

### Lab 24.3: Rate limiter and backpressure

- **Goal:** compare rate-limiting algorithms and see overload behavior.
- **Steps:**
  1. Have the AI implement a token bucket and a fixed-window limiter. Write property-style tests yourself: over any 1-second window, allowed requests ≤ capacity + rate. Find the fixed-window edge burst.
  2. Move the token bucket to Redis with an atomic script. Run 3 app instances and verify the limit is global.
  3. Load test (flood with simulated traffic) your P3 service past capacity with and without a bounded queue and concurrency limit. Plot latency and error rate. Which configuration fails gracefully?
- **Deliverable:** plots, plus a paragraph arguing for fail-open or fail-closed for *your* P3 limiter.

## Review checklist

- [ ] For every message consumer: what happens on duplicate delivery? On concurrent duplicate delivery?
- [ ] Is the ack after the side effect? Is dedup recorded atomically with the effect?
- [ ] Is there any write to two systems (DB + queue, DB + HTTP call) without an outbox or idempotency key?
- [ ] Do retries use capped exponential backoff with jitter, and only for retryable errors?
- [ ] Are queues bounded? Is there a DLQ with alerting and a replay path?
- [ ] Does every network call have a timeout? Are downstream timeouts shorter than upstream ones?
- [ ] For each multi-step workflow: what are the intermediate states, and what are the compensations? Are the compensations idempotent?
- [ ] Is any "lock" used for correctness? If so, does it have a lease and fencing, or can a conditional update or unique constraint replace it?
- [ ] Is rate limiting global or per instance? What happens if the limiter's store is down?
- [ ] Are message ordering assumptions valid (same partition key for related events)?
- [ ] Is there a failure-injection test that proves each of the above?

## Exercises

1. Explain in three sentences why a client that gets a timeout from a payment API can't know whether the charge happened, and what the API should offer to make retries safe.
2. Classify each as idempotent or not, and make the non-idempotent ones idempotent: (a) `DELETE /bookings/42`, (b) `POST /bookings`, (c) `UPDATE accounts SET balance = balance + 10`, (d) "send welcome email," (e) `PUT /users/7/email`.
3. **Find the bugs:**
   ```python
   def worker():
       while True:
           msg = queue.receive()
           queue.ack(msg)
           if msg.id in processed_ids:   # processed_ids is a Python set
               continue
           charge_card(msg.user, msg.amount)
           processed_ids.add(msg.id)
   ```
4. Design a saga for "transfer a ticket from user A to user B for a price": the steps, the compensations, and the intermediate states visible to users.
5. A service receives 800 RPS, and average latency is 50 ms. How many requests are in flight on average? A dependency slows down and latency becomes 1.5 s. Now how many? If each instance has a pool of 100 workers across 4 instances, what happens?
6. A token bucket has capacity 10 and refills at 2 tokens/s. Starting full, a client sends 15 requests at t = 0, then one request every 0.25 s. Which requests are allowed during the first 3 seconds?
7. ★ A teammate proposes a Redis lock (with a 30 s expiry) around "assign the next available seat." Describe a concrete timeline that double-assigns a seat, then propose a design with no lock that's still correct.
8. ★ Your relay publishes outbox events in batches. Events for the same booking must be processed in order (created → paid → cancelled). What do you need from the broker and the relay to guarantee this? What happens if one event in the batch fails to publish?

## Key takeaways

- Over a network, a timeout means "unknown." Anything you retry must be idempotent.
- Assume at-least-once delivery. Exactly-once effects come from idempotent consumers that dedup in the same transaction as the effect.
- Never write to two systems and hope. Use the transactional outbox.
- Sagas replace distributed transactions with local steps plus idempotent compensations.
- Bounded queues, timeouts, concurrency limits, and load shedding make overload a graceful degradation instead of a collapse.
- Locks for correctness need leases and fencing tokens. Prefer conditional updates and unique constraints when you can.
- None of this is verified until you inject the failure and check the invariant.

## Further reading

- Martin Kleppmann, *Designing Data-Intensive Applications*, chapters 8 (the trouble with distributed systems), 11 (stream processing), and 12.
- Chris Richardson, *Microservices Patterns* (Manning). Sagas, outbox, and idempotent consumers.
- Martin Kleppmann, ["How to do distributed locking"](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html), 2016.
- Marc Brooker, ["Exponential Backoff and Jitter"](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/), AWS Architecture Blog.
- Amazon Builders' Library: ["Making retries safe with idempotent APIs"](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) and ["Using load shedding to avoid overload"](https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/).
- Peter Deutsch et al., "The Eight Fallacies of Distributed Computing."
