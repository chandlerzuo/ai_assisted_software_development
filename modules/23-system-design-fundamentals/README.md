# Module 23: System Design Fundamentals

> **Slides:** [lecture deck](../../slides/23-system-design-fundamentals/index.html), with animated visualizations and demos
> **Replaces / compresses:** the first half of a distributed systems course, plus the "scalability" lectures that are usually missing from undergraduate software engineering. Most of this knowledge is normally picked up on the job or from interview-prep books.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 10 Operating systems, 11 Concurrency, 12 Networking & the web, 15 Data modeling & databases, 19 Reliability & observability

## Why this matters

Your P2 ticketing service ran on one process with one database on your laptop. Now imagine a popular concert goes on sale: 200,000 people hit "refresh" at 10:00:00. The single process saturates its CPU, the database connection pool (a limited set of reusable connections to the database) runs out, response times climb from 50 ms to 30 s, clients time out and retry, which *doubles* the load, and the whole thing falls over. Nothing in the code was "wrong." The *system* was not designed for the load it got.

System design is the discipline of choosing the components (servers, load balancers, caches, databases, queues) and the ways they connect, so that the system meets its requirements for load (how much traffic), latency (how long a request takes), availability (the fraction of time it works), and cost. A *load balancer* spreads requests across servers, a *cache* keeps copies of answers for quick reuse, and a *queue* holds work waiting to be processed; each is explained below. It's also where AI assistance is weakest. An AI can generate a perfectly good request handler, but it can't know your traffic, your failure budget, or which inconsistency your users will tolerate. Those are judgment calls, and they belong to you.

You'll also be asked to do this in every software engineering interview loop from new grad upward. New-grad interviews expect you to reason clearly about a small system, not to have designed a global one. That's the depth this module targets.

## Learning objectives

After this module, students can:

- **Explain** the difference between vertical and horizontal scaling (a bigger machine vs. more machines) and why statelessness (servers that remember nothing between requests) enables the latter.
- **Choose** a load-balancing strategy (round robin, least connections, consistent hashing) and explain how health checks interact with it.
- **Design** a caching layer: pick a pattern (cache-aside, read-through, write-through, write-behind), an eviction policy, a TTL, and an invalidation strategy, and predict the failure modes of each.
- **Explain** how CDNs (content delivery networks: servers worldwide that keep copies of your content near users) reduce latency and origin load, and what content is safe to put on one.
- **Compare** leader-follower, multi-leader, and leaderless replication, and predict what a user sees during replication lag.
- **Design** a partitioning (sharding) scheme, including the choice of key, and explain why consistent hashing reduces data movement.
- **State** CAP and PACELC precisely and apply them to a concrete design decision, without the common misreadings.
- **Classify** consistency guarantees (strong/linearizable, read-your-writes, monotonic reads, eventual; each is defined in §8) and match them to product requirements.

## Core concepts

### 1. What "scale" means

"Scalable" is meaningless without numbers. Always pin down:

| Dimension | Question | Example |
|---|---|---|
| Load | Requests per second (RPS), read/write ratio (how many reads vs. changes), peak vs. average | 2,000 RPS average, 50,000 RPS peak at on-sale, 95% reads |
| Data | Total size, growth rate, object size | 10M events × 2 KB = 20 GB, growing 1 GB/month |
| Latency | Target percentile, not average (p99 means 99% of requests are faster than this) | p99 < 300 ms for "view event"; p99 < 1 s for "book seat" |
| Availability | Allowed downtime ("99.9%" is the share of time the system must work) | 99.9% ≈ 43 min/month; 99.99% ≈ 4.3 min/month |
| Consistency | What staleness is acceptable | Seat map can lag 5 s; a booked seat can *never* be double-sold |

Percentiles matter because users experience the tail. If a page makes 10 backend calls in parallel and each has a 1% chance of being slow, the chance that at least one is slow is 1 − 0.99¹⁰ ≈ 9.6%. Your p99 backend latency becomes roughly your p90 page latency.

### 2. Vertical vs. horizontal scaling

- **Vertical scaling** (scale up): a bigger machine. It's simple and needs no code changes, but it has a ceiling, and the box remains a single point of failure (one component whose breakdown takes everything down). Don't dismiss it: one modern server with 64 cores (processing units) and 512 GB RAM (working memory) handles a surprising amount of traffic, and "just buy a bigger database" is often the right answer for years.
- **Horizontal scaling** (scale out): more machines behind a load balancer. There's no hard ceiling and you get fault tolerance, but the application must be **stateless**: any server can handle any request.

**Statelessness** means request-handling servers keep no data that must survive between requests. Session data (who is logged in), uploaded files, and in-memory counters move to shared stores (a database, a cache, object storage, which holds files as named blobs, like Amazon S3). The AI-generated Flask (Python) or Express (JavaScript) web app that keeps `sessions = {}` in a module-level variable works perfectly on one server and silently breaks on two.

```
             ┌──────────┐
 clients ──► │   Load   │──► app-1 ─┐
             │ balancer │──► app-2 ─┼──► database (primary) ──► replicas
             └──────────┘──► app-3 ─┘         ▲
                                  └──► cache ─┘
```

### 3. Load balancing

A load balancer (LB) distributes requests across servers and stops sending to unhealthy ones.

- **L4 vs. L7** (layer 4 vs. layer 7 of the network stack from Module 12). An L4 balancer routes TCP connections (reliable data streams) by IP address and port; it's fast and protocol-agnostic. An L7 balancer understands HTTP, so it can route by path or header, terminate TLS (decrypt HTTPS so the servers behind it don't have to), and retry.
- **Algorithms:**
  - *Round robin*: simple, assumes requests cost about the same.
  - *Least connections / least outstanding requests*: better when request costs vary.
  - *Hash-based (consistent hashing on a key)*: sends the same user or key to the same server (the hash is a function that turns a key into a number). Useful for cache locality, but uneven if keys are skewed.
- **Health checks.** A health check is a small request the LB sends regularly to ask "are you working?". The LB polls `/health` and removes failing instances. The classic trap is a health check that checks dependencies (the database), so when the database blips, *every* server fails its check, the LB removes all of them, and a partial outage becomes a total one. Keep **liveness** ("the process is up") separate from **readiness** ("I can serve traffic right now").
- The LB itself must not be a single point of failure. Managed cloud LBs handle this for you; self-hosted ones run as redundant pairs.

### 4. Caching

A cache stores the results of expensive operations closer to where they're needed. Caches exist at every layer: browser, CDN, reverse proxy (a server in front of your servers), application memory, distributed cache (a cache shared by many servers; Redis and Memcached are common ones), and the database's own buffer pool (memory it uses to keep recently read data).

**Why it works:** access patterns are skewed. In many systems a small fraction of keys gets most of the traffic (roughly Zipf-distributed: the n-th most popular item gets traffic proportional to 1/n, so a few items dominate). With hit ratio *h*, cache latency *c*, and backend latency *b*, average latency is `h·c + (1−h)·b`. (The *hit ratio* is the share of lookups the cache answers; a *miss* means the data wasn't there and the slower backend must be asked.) With c = 1 ms, b = 50 ms, and h = 0.95, you get 0.95 + 2.5 = 3.45 ms. Going from 95% to 99% hits roughly halves the backend load again (5% → 1% of requests reach it, a 5× reduction).

**Patterns**

| Pattern | How it works | Good for | Risk |
|---|---|---|---|
| Cache-aside (lazy loading) | App checks the cache; on a miss, reads the DB and populates the cache | Most read-heavy workloads; the default choice | Stale (out-of-date) data until TTL (time to live, the expiry time)/invalidation; first request is slow |
| Read-through | The cache library loads from the DB on a miss | Same as above, with cleaner code | Same |
| Write-through | Writes go to the cache and the DB synchronously (the caller waits for both) | Data read right after it's written | Slower writes; caches data that's never read |
| Write-behind (write-back) | Write to the cache; flush to the DB asynchronously (later, in the background) | Very high write rates (counters) | **Data loss** if the cache dies before flushing |

**Eviction** (what to throw out when the cache is full): LRU (least recently used) is the common default. LFU (least frequently used) suits stable hot sets. TTL bounds staleness regardless of eviction.

**Invalidation** is the hard part. Options, roughly from simplest to most precise:

1. **TTL only.** Accept up to *T* seconds of staleness. Simple and robust. Choose *T* from the product requirement ("seat counts may be 10 s stale").
2. **Delete on write.** After updating the DB, delete the cache key so the next read reloads it. Delete rather than update: concurrent updates can write values into the cache out of order.
3. **Event-driven invalidation.** Services publish change events (messages announcing that something changed; Module 24) and caches subscribe.
4. **Versioned keys.** Embed a version in the key (`event:42:v7`), so stale entries are never read and simply age out.

The race to know: in cache-aside with delete-on-write, reader A misses and reads the *old* value from the DB, writer B updates the DB and deletes the key, then A writes the old value into the cache. The stale value now lives until its TTL expires. That's why **you always set a TTL**, even when you also invalidate explicitly.

**Cache failure modes**

- **Thundering herd / cache stampede:** a hot key expires and 10,000 requests miss at once and hammer the DB. Fixes: request coalescing (one loader per key), jittered TTLs (a little random variation so keys don't all expire together), serving stale data while one request refreshes.
- **Cold start:** after a deploy or cache flush (emptying the cache) the hit ratio is 0%. Can your DB survive 100% of traffic? If not, warm the cache or ramp traffic up gradually.
- **Cache as a hidden dependency:** if the system *cannot* run without the cache, it's no longer a cache. It's an unreplicated database (a single copy with no backup).
- **Caching per-user or authorization-dependent data under a shared key** leaks one user's data to another (a *shared key* means all users look up the same cache entry). This is a real and recurring security incident.

### 5. CDNs

A **content delivery network** is a globally distributed cache in front of your origin (your own server, which holds the original content). Edge servers, the CDN's machines, sit near users: a request from Tokyo is served from Tokyo instead of crossing the Pacific (a round trip across the Pacific takes 100+ ms at the speed of light in fiber, before any processing).

- Put **static assets** (JS, CSS, images, video) and **public, cacheable responses** on the CDN.
- Control caching with HTTP headers (extra labeled lines sent along with a response): `Cache-Control: public, max-age=31536000, immutable` for content-hashed asset filenames, and `Cache-Control: private, no-store` for anything user-specific.
- **Deploy pattern:** filenames that include a content hash (`app.3f9a1c.js`; a *content hash* is a short fingerprint computed from the file's bytes) can be cached forever, because a new version gets a new name. That means you never need to purge.
- CDNs also absorb traffic spikes and some DDoS (distributed denial of service: floods of fake traffic meant to knock a site over) traffic, and terminate TLS (handle HTTPS encryption) close to users.

### 6. Replication

Replication keeps copies of the same data on multiple machines, for **availability** (survive a machine failure), **read scaling** (spread reads over copies), and **latency** (copies near users).

**Leader-follower (primary-replica).** All writes go to the leader, which streams changes to followers. Reads can go to followers. This is the default for relational databases (those that store data in tables, as in Module 15).

- *Synchronous* replication: the leader waits for a follower to confirm before acknowledging the write. Durable, but slower, and writes stall if the follower is down.
- *Asynchronous* replication: the leader acknowledges immediately (tells the client "done"). Fast, but if the leader dies, its most recent writes can be lost, and followers lag (they trail behind the leader).
- **Replication lag anomalies** (which users *will* notice):
  - *Read-your-writes violation:* a user books a seat, the page reloads from a lagging replica, and the booking "disappeared." Fix: route a user's reads to the leader for a few seconds after they write, or read your own writes from the leader.
  - *Monotonic reads violation:* successive reads hit different replicas and time appears to go backwards. Fix: pin each user to one replica.
- **Failover:** automatically switching to a backup; promote a follower when the leader dies. Dangers: losing unreplicated writes, and **split brain** (two nodes both believe they're leader; a *node* is one machine in the system). See leader election in Module 24.

**Multi-leader.** Several nodes accept writes (for example, one per region). Writes are fast locally, but conflicting concurrent writes must be resolved (last-write-wins, which keeps whichever write has the later timestamp, discards data). Use it only when you truly need it.

**Leaderless (Dynamo-style, after Amazon's Dynamo database).** A client writes to *N* replicas and waits for *W* acknowledgments, and reads from *R* replicas. If **R + W > N**, every read set overlaps every write set, so a read sees at least one copy of the latest acknowledged write. With N = 3, W = 2, R = 2, you tolerate one node down for both reads and writes.

### 7. Partitioning (sharding)

When data or write load exceeds one machine, split the data across machines. Each record belongs to exactly one partition (and each partition is usually replicated).

- **Range partitioning:** keys `a–f` on shard 1, `g–m` on shard 2, and so on. Range scans (reading all keys between two values) are efficient, but sequential keys (timestamps) send all new writes to one "hot" shard.
- **Hash partitioning:** `shard = hash(key) mod N` (`mod` is the remainder after division; N is the number of shards). Distribution is even, but range queries are lost. And when *N* changes, almost every key moves: going from 4 to 5 shards moves about 80% of keys.
- **Consistent hashing:** place both shards and keys on a hash ring, and each key goes to the next shard clockwise. (A *hash ring* is the range of hash values bent into a circle.) Adding a shard moves only about **1/N** of the keys. **Virtual nodes** (each physical shard owns many points on the ring) smooth out the distribution.

```
          0
     S3 ●   ● k1 → S1
   k4 ●       ● S1
      ●  ring ●
   S2 ●       ● k2 → S2
        ● k3 → S3
```

**Choosing the partition key** is the most consequential decision:

- Queries that touch one key should hit one shard. For tickets, partitioning by `event_id` keeps each event's seats together, so booking a seat is a single-shard transaction (a group of database changes that all succeed or all fail together).
- Watch for **hot keys.** A single huge on-sale event lands on one shard no matter how many shards you have. Mitigations: give the hot entity dedicated capacity, split it by section, or put a queue in front of it (Module 24).
- **Cross-shard operations** (joins, which combine rows from two tables, and transactions spanning shards) become expensive or impossible. Design so they're rare.

### 8. CAP, PACELC, and consistency models

**CAP**, stated precisely: when a **network partition** happens (a network failure that cuts some nodes off from others; unrelated to data partitioning in §7), a system must choose between **consistency** (here meaning *linearizability*: every read sees the latest write) and **availability** (every request to a non-failed node gets a non-error response). You can't "choose CA" in a distributed system, because partitions aren't optional. So CAP is really a question about what you do *during* a partition.

Common misreadings to avoid:

- "Pick two of three." Partitions are not optional.
- "NoSQL is AP, SQL is CP." It depends on configuration and on the operation.
- "Consistent" in CAP is not the "C" in ACID (the set of guarantees databases give transactions, Module 15).

**PACELC** extends CAP: if there's a **P**artition, choose **A** or **C**; **E**lse (normal operation), choose between **L**atency and **C**onsistency. This is the more useful framing day to day, because synchronous coordination costs latency even when nothing is broken.

**Consistency models**, strongest to weakest (simplified):

| Model | Guarantee | Example need |
|---|---|---|
| Linearizable (strong) | Behaves like a single copy; reads see the latest completed write | Seat assignment, account balances, uniqueness constraints, locks |
| Sequential / causal | Everyone sees causally related operations (one caused or depends on another) in the same order | Comment replies appear after the comment they reply to |
| Read-your-writes | You always see your own writes | Profile edits, "my bookings" page |
| Monotonic reads | You never see time go backwards | Feeds, dashboards |
| Eventual | Replicas converge (end up identical) if writes stop | Like counts, view counts, search indexes, recommendations |

**Design heuristic:** use strong consistency for the small set of invariants (rules that must always hold) that must never break (never sell a seat twice) and weaker consistency everywhere else, for speed and availability. Most real systems are a mix.

### 9. Putting it together: the standard web architecture

```mermaid
flowchart LR
  U[Users] --> CDN
  CDN --> LB[Load balancer]
  LB --> A1[App server]
  LB --> A2[App server]
  A1 --> C[(Distributed cache)]
  A2 --> C
  A1 --> DB[(Primary DB)]
  A2 --> DB
  DB --> R1[(Read replica)]
  A1 -.reads.-> R1
  A1 --> Q[[Queue]] --> W[Workers]
  A1 --> OS[(Object storage)]
```

Learn to draw this from memory and explain why each box is there. (A *read replica* is a follower copy of the database used for reads; *workers* are background programs that process queued jobs.) Module 24 covers the queue and workers; Module 25 covers turning this into a written design.

## What we skip (and why)

- **Consensus algorithm internals** (Paxos/Raft, the standard algorithms that let machines agree on one value, and their proofs). You need to know *what* consensus provides and when you're relying on it (Module 24), not how to implement it. Use etcd, ZooKeeper (services that provide agreement for you), or a managed database instead.
- **Formal consistency definitions and proofs.** The practical table above covers the decisions entry-level engineers actually make.
- **Specific vendor products in depth.** The concepts transfer across Redis and Memcached, or Postgres and MySQL. Product details are a documentation lookup.
- **Exotic architectures** (CRDTs, data types that merge concurrent edits automatically; geo-distributed SQL internals). These are worth knowing exist; they're out of scope for the decisions in this course.

## How AI gets this wrong

| Failure mode | What it looks like | Why it happens | How to catch it |
|---|---|---|---|
| Buzzword architectures | Asked for a design for 100 users, it proposes Kubernetes (container orchestration), Kafka (a message-streaming system), microservices (many small separately deployed services), and three databases | Training data is full of big-tech blog posts | Ask "what load justifies each component?" Demand numbers, then remove anything unjustified. |
| Hidden state in "stateless" apps | In-memory session dicts, local file uploads, per-process rate-limit counters | Single-process examples dominate tutorials | Review question: "What breaks if we run 3 copies behind a load balancer?" |
| Caches without invalidation or TTL | `cache.set(key, value)` with no expiry; updates never touch the cache | Snippet-level generation ignores write paths | Check every write path for cache effects; require a TTL on every set. |
| Shared-key caching of private data | Caching `/api/me` under the URL path alone | Doesn't model authorization as part of the key | Check what the cache key includes for authenticated responses. |
| CAP misstatements | "We chose CA" or "MongoDB is AP" | Repeats common blog misreadings | Ask what happens *during a partition* for this specific operation. |
| Read-after-write bugs from replicas | A read routed to a replica right after a write | Replica routing added for "scale" without considering the user flow | Trace user journeys end to end against replication lag. |
| Bad shard keys | Partitioning by timestamp, or by a low-cardinality field (one with few distinct values) | Picks the most obvious field | Ask "what's the hottest key?" and "which queries become cross-shard?" |
| Unrealistic numbers | Claims Redis does "millions of ops/sec" for any workload, or a DB "handles any scale" | Repeats marketing numbers | Ask it to state assumptions; check them against benchmarks (Module 25). |

## Labs (open-source LLM)

### Lab 23.1: Caching, measured

- **Goal:** see cache hit ratios, stampedes, and staleness happen, and measure them.
- **Setup:** a 7B–14B coding model with Aider; Docker for Redis (an in-memory database often used as a cache); your P2 service or the provided `lab/slow_service.py` (a tiny HTTP service with a deliberately slow 50 ms "database" lookup).
- **Steps:**
  1. Load test the uncached service with a Zipf-distributed key pattern (a few very hot keys, as in §4; use `lab/zipf_load.py` or ask the agent to write one with `locust` or `k6`). Record p50 (median latency), p99, and throughput (requests handled per second).
  2. Prompt: *"Add cache-aside caching with Redis to the GET endpoint."* Review the diff before running it. Does it set a TTL? What's the cache key? What happens on a write?
  3. Re-run the load test. Compute the hit ratio from Redis stats (the Redis command `INFO stats` prints counters, including `keyspace_hits` and `keyspace_misses`). Compare measured latency with the formula `h·c + (1−h)·b`.
  4. Add a write endpoint. Show that a stale value can be served after an update. Then implement delete-on-write and show the window shrinks but doesn't vanish (reproduce the race by adding a sleep, an artificial pause that widens the timing gap).
  5. Make one key very hot with a 1 s TTL and plot DB load around each expiry (the stampede). Ask the AI to fix it. Evaluate whether its fix (locking, jitter, or stale-while-revalidate: serve the old value while one request refreshes it) actually works under your load test.
- **What to look for:** missing TTLs, cache keys that ignore query parameters or user identity, and "fixes" that only work in a single process (a Python `threading.Lock`, which lets one thread at a time into a code section, doesn't coordinate across servers).
- **Deliverable:** lab report with before/after latency tables, the hit-ratio calculation, and the stale-read reproduction.

### Lab 23.2: Scale out, and what breaks

- **Goal:** run multiple instances behind a load balancer and find the hidden state.
- **Setup:** Docker Compose (starts several containers from one file) with nginx (a web server that can act as a load balancer) as the LB and 3 replicas of your P2/P3 service.
- **Steps:**
  1. Ask the agent to write a `docker-compose.yml` with nginx round-robin across 3 app containers. Check that ports are bound to `127.0.0.1` only.
  2. Exercise login, booking, and any rate limiting. Find everything that behaves differently with 3 instances: sessions, rate limits, in-memory caches, local files, scheduled jobs that now run 3 times.
  3. For each finding, write a one-line fix plan (move to the DB, cache, or object storage, or elect one runner, meaning choose a single instance to do the job) before you let the AI fix it.
  4. Kill one container mid-load (`docker kill` stops it abruptly, simulating a crash). Measure the error rate. Add health checks and retries (re-sending failed requests) to nginx and measure again.
- **Deliverable:** a "statelessness audit" table (component, hidden state, symptom, fix) plus error-rate measurements.

### Lab 23.3: Design critique (paper lab)

- **Goal:** practice judgment on AI-generated designs.
- **Steps:**
  1. Prompt a local model: *"Design a system for a campus event ticketing site, 20,000 students, on-sales of up to 5,000 seats."* Save the output.
  2. Annotate it: mark every component as **justified** (by a number), **unjustified**, or **missing** (what's absent: invalidation, failover, the hot-event problem?).
  3. Prompt again with explicit numbers and constraints from the Module 25 template. Compare the two designs.
- **Deliverable:** the annotated design and a 1-page critique.

## Review checklist

When reviewing a design or AI-generated infrastructure change:

- [ ] Are load, data size, latency percentile, and availability targets stated with numbers?
- [ ] Is each component justified by a requirement? Could something simpler work?
- [ ] Are app servers stateless? Where do sessions, files, and counters live?
- [ ] Do health checks separate liveness from readiness, and avoid failing all instances at once?
- [ ] Does every cache entry have a TTL? Is there an invalidation path for every write? Does the cache key include everything the response depends on (user, locale, query parameters)?
- [ ] What happens on a cold cache? On a hot-key expiry?
- [ ] Can user-specific responses end up in a shared cache or CDN?
- [ ] Which reads go to replicas? Do any user flows read their own writes from a replica?
- [ ] What's the partition key? What's the hottest key? Which operations cross partitions?
- [ ] For each critical invariant: what consistency does it need, and is that consistency actually provided?
- [ ] What's the single point of failure, and what happens when it fails?

## Exercises

1. A service has p99 latency of 200 ms per backend call. A page makes 5 backend calls *in parallel* and waits for all of them. Roughly what fraction of page loads include at least one call slower than 200 ms?
2. Cache latency is 2 ms and DB latency is 40 ms. What hit ratio do you need for an average latency under 6 ms? How much DB load does going from 90% to 98% hits remove?
3. **Find the bug:** the snippet below caches user profiles. List every problem you see.
   ```python
   def get_profile(request):
       key = "profile"
       cached = redis.get(key)
       if cached:
           return json.loads(cached)
       profile = db.query("SELECT * FROM users WHERE id = %s", request.user_id)
       redis.set(key, json.dumps(profile))
       return profile
   ```
4. With `hash(key) mod N` over 10 shards, about what fraction of keys move when you add an 11th shard? With consistent hashing?
5. For each feature, choose the weakest acceptable consistency model and justify it: (a) seat assignment, (b) "my tickets" page, (c) number of people viewing an event, (d) event search results, (e) a user's password change.
6. A leaderless store has N = 5. Give two (R, W) settings that guarantee read/write overlap, and explain the trade-off between them.
7. Your team proposes partitioning bookings by `created_at` month. Critique this choice and propose a better key.
8. ★ An engineer says "We use a single Postgres primary with async replicas, so we're a CP system." Evaluate this claim carefully. What happens to writes and reads during a network partition between the primary and the replicas? During primary failover?
9. ★ Design the caching strategy for an event page that shows static event details, a live seat-availability count, and a personalized "you have 2 tickets" banner. Specify what's cached where (CDN, app cache, none), keys, TTLs, and invalidation.

## Key takeaways

- Every design claim needs numbers. "Scalable" means "meets these targets at this load."
- Stateless app servers plus shared stateful stores are the foundation of horizontal scaling.
- Caching gives the biggest performance wins and causes the most staleness and leakage bugs. Always set a TTL, and invalidate by deleting.
- Replication buys availability and read scale at the cost of lag anomalies. Design user flows around read-your-writes.
- The partition key decides your scalability, your hot spots, and which operations become hard.
- CAP is about what happens *during* partitions. PACELC reminds you that consistency costs latency all the time.
- Spend strong consistency on invariants that must never break, and use weaker models elsewhere.

## Further reading

- Martin Kleppmann, *Designing Data-Intensive Applications* (O'Reilly), chapters 5–6 (replication, partitioning) and 9 (consistency). The single best book for this unit.
- Alex Xu, *System Design Interview: An Insider's Guide*, Vol. 1. Interview-oriented worked designs.
- Werner Vogels, "Eventually Consistent," *Communications of the ACM*, 2009.
- Daniel Abadi, "Consistency Tradeoffs in Modern Distributed Database System Design" (the PACELC paper), *IEEE Computer*, 2012.
- DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store," SOSP 2007.
- MDN Web Docs: [HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching).
