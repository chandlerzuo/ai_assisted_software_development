# Module 25: Design Documents & Estimation

> **Slides:** [lecture deck](../../slides/25-design-documents-and-estimation/index.html), with animated visualizations and demos
> **Replaces / compresses:** the "requirements and design" portion of a software engineering course, technical writing for engineers, and the system-design interview prep students usually do on their own.
> **Time:** half a week, shared with Module 26 in week 13 (1 lecture, half a lab, 4 hours independent work)
> **Prerequisites:** 02 Specifications, 16 API design & contracts, 23 System design fundamentals, 24 Distributed systems patterns

## Why this matters

When AI can produce code in minutes, the most valuable artifact an engineer produces before coding is the **design document**. It's where you decide *what* to build and *how*, catch the expensive mistakes while they're still cheap, and get agreement from the people who'll review, operate, or depend on the system. It's also the best prompt you'll ever write: a good design doc, split into tasks, is almost exactly the context an AI coding agent needs.

Estimation is the companion skill. "Will one Postgres instance handle this?" "How much storage do we need for a year?" "Can we afford to call an LLM on every request?" Questions like these (Postgres is a widely used database; an LLM is a large language model, the kind of AI behind chat assistants) get answered in five minutes with arithmetic, or in five weeks by building the wrong thing. AI systems are confidently wrong about numbers, so you need to be able to check them in your head.

At the new-grad level you're expected to write design docs for features and small services, review teammates' docs, and do a design interview at the depth of the worked example below.

## Learning objectives

After this module, students can:

- **Write** a design document with clear goals, non-goals, requirements, a proposed design, alternatives, risks, and a rollout plan.
- **Distinguish** functional from non-functional requirements and state the non-functional ones with numbers.
- **Estimate** request rates, storage, bandwidth, and server counts from product assumptions, to within an order of magnitude.
- **Recall** the latency and throughput numbers needed to sanity-check designs.
- **Present** trade-offs between alternatives and justify a decision.
- **Conduct** a system design interview-style walkthrough at new-grad depth.
- **Convert** a design doc into a sequence of well-scoped tasks for an AI coding agent.
- **Review** an AI-generated design doc for unjustified components and incorrect numbers.

## Core concepts

**Key terms used in this module:**

- **RPS:** requests per second, how many times per second users or programs ask your service to do something.
- **Latency / p99:** latency is how long one request takes. "p99" (99th percentile) means 99% of requests are faster than this number, so it captures the slow tail, not the average.
- **Availability:** the fraction of time the service works (99.9% = about 8.8 hours down per year).
- **Durability:** stored data isn't lost. **Consistency:** everyone sees the same, up-to-date data.
- **Throughput:** how much work per second the system completes (requests, megabytes).
- **SLO (service level objective):** a numeric reliability target, such as "99.9% of requests succeed."
- **Cache / CDN / TTL:** a cache keeps a copy of popular data somewhere faster. A CDN (content delivery network) is a worldwide set of servers that cache content near users. TTL (time to live) is how long a cached copy may be reused before it's refreshed.
- **Load balancer (LB):** a server that spreads incoming requests across several copies of the application.
- **Stateless:** a server that keeps nothing between requests, so any copy can handle any request.
- **Order of magnitude:** the nearest power of 10. Being within a factor of 10 is good enough here.

### 1. Why write it down?

- **Thinking:** writing exposes gaps that conversations hide.
- **Alignment:** reviewers catch problems you can't see. One review comment on a doc saves weeks of rework.
- **Memory:** six months from now, someone (often you) will ask *why* it was built this way.
- **AI context:** the doc is the specification you'll hand to agents, one section at a time.

Not everything needs a doc. A rough rule: write one if the work takes more than about a week, touches multiple teams or services, changes a data model (how data is organized) or public API (the interface other programs use to call your service), or is hard to reverse. Smaller changes get a paragraph in the pull request description (the text that accompanies a proposed code change; Toolkit T2).

### 2. Design doc structure

Use this template (the fill-in version is [`resources/design-doc-template.md`](../../resources/design-doc-template.md)):

1. **Title, author, reviewers, status, date.**
2. **Context / background:** what exists today and what problem we have. Link data.
3. **Goals:** what success looks like, measurably.
4. **Non-goals:** what you explicitly won't do. This prevents scope creep and is the section most often missing.
5. **Requirements**
   - *Functional:* what the system does (user stories, which are one-sentence descriptions of what a user wants, and API operations).
   - *Non-functional:* load, latency percentiles, availability, durability, consistency, security, privacy, cost. **Use numbers.**
6. **Estimates:** traffic, storage, bandwidth, and capacity, with the arithmetic shown.
7. **Proposed design**
   - High-level architecture diagram.
   - Data model (tables or schemas, keys, indexes: a key uniquely identifies a row, an index is a lookup structure that makes searches fast).
   - API (endpoints, meaning the addresses clients call; request and response shapes; errors; idempotency, meaning safe to repeat).
   - Key flows (sequence diagrams, which show messages between components in time order, for the main paths and the important failure paths).
   - How the non-functional requirements are met (scaling, caching, consistency choices).
8. **Alternatives considered:** at least two, with why they were rejected. If there are no alternatives, you haven't thought hard enough.
9. **Risks, failure modes, and mitigations:** what happens when each dependency fails? What are the security and abuse concerns (link to the threat model from Module 18)?
10. **Testing and verification plan:** unit, integration, load, failure injection, and how you'll know it works in production.
11. **Operations:** metrics, alerts, dashboards, SLOs, runbooks (step-by-step instructions for handling a known problem), on-call impact (who gets paged, i.e. alerted, when it breaks).
12. **Rollout plan:** feature flags (switches that turn a feature on or off without redeploying), migrations (changing the database structure), backfill (filling in old data for a new feature), canary (releasing to a small share of users first), rollback (undoing a release).
13. **Open questions.**

**Writing style:** lead with the decision, keep it short (2–6 pages for most features), use diagrams and tables, and make claims checkable. "Fast" is not checkable; "p99 < 200 ms at 2,000 RPS" is.

### 3. Numbers every engineer should know

Memorize these within an order of magnitude. They're approximate, and they change slowly as hardware improves.

| Operation | Approx. time |
|---|---|
| L1 cache reference (the CPU's smallest, fastest memory; ns = nanosecond, one billionth of a second) | ~1 ns |
| Main memory reference | ~100 ns |
| Read 1 MB sequentially from memory (µs = microsecond, one millionth of a second) | ~10 µs (tens of GB/s) |
| SSD (solid-state drive) random read | ~10–100 µs |
| Read 1 MB sequentially from SSD | ~0.2–1 ms (1–5 GB/s) |
| Round trip (request out, reply back) within a data center (a building full of servers) | ~0.5 ms |
| Redis/Memcached (fast in-memory key-value caches) GET over the network | ~0.5–1 ms |
| Simple indexed DB query (a lookup using an index) | ~1–5 ms |
| Round trip US East ↔ US West | ~60–70 ms |
| Round trip US ↔ Europe | ~80–100 ms |
| Round trip US ↔ Asia | ~150–200 ms |
| Local LLM: generate 100 tokens (a token is a word piece, roughly 3/4 of a word) on a laptop (7B model) | ~2–10 s |

**Rough capacity heuristics** (single node, simple workloads, order of magnitude only; always benchmark):

| Component | Ballpark |
|---|---|
| Stateless app server (simple JSON API, one returning data in the JSON text format) | 1,000–10,000 RPS per instance, depending on language and work per request |
| Postgres/MySQL, simple indexed reads on a good machine | 10,000+ queries/s; writes lower, at thousands per second |
| Redis | ~100,000 simple ops/s per instance |
| Kafka partition (one lane of a message-log system; Module 24) | tens of MB/s |

**Useful conversions**

- 1 day ≈ 86,400 s ≈ **10⁵ s** (round up for easy math).
- 1 million requests/day ≈ **12 RPS** average.
- 1 billion requests/month ≈ **400 RPS** average.
- Peak ≈ **2–10× average** for most consumer products, and **100×+** for flash events like ticket on-sales.
- Availability: 99.9% ≈ 8.8 h/year ≈ 43 min/month; 99.99% ≈ 53 min/year.

### 4. Back-of-the-envelope estimation method

1. **Write down your assumptions** explicitly (users, actions per user, object sizes).
2. **Round aggressively** to powers of 10 or simple numbers. You're aiming for the right order of magnitude.
3. **Compute averages, then peaks.**
4. **Derive each resource:** RPS → servers; data per item × count × retention → storage; RPS × response size → bandwidth.
5. **Sanity-check** against the heuristics above. Does this need one machine or 1,000?
6. **Find the bottleneck.** Usually one resource dominates.

**Worked estimate: a campus-scale ticketing system**

Assumptions: 50,000 users. Each user views 20 event pages per month and books 2 tickets per month. An event page response is 50 KB (with images served from a CDN). There are 500 events per month, each with up to 5,000 seats. The biggest on-sale has 20,000 users arriving within 1 minute, each refreshing about every 5 s.

- Average page views: 50,000 × 20 = 10⁶/month ≈ 10⁶ / (30 × 10⁵ s) ≈ **0.3 RPS**. Trivial.
- Bookings: 10⁵/month ≈ **0.04 RPS** average.
- **Peak on-sale:** 20,000 users / 5 s = **4,000 RPS** of reads, with bookings at maybe 5,000 seats in about 2 minutes ≈ **40 bookings/s**, all contending for one event's seats.
- Storage: seats are 500 × 5,000 = 2.5 × 10⁶ rows/month × ~200 bytes ≈ **500 MB/month** ≈ 6 GB/year. That fits on one database easily.
- Bandwidth at peak: 4,000 × 50 KB = **200 MB/s** from the origin, which is too much for one small server. So cache the event page (it's identical for everyone apart from a small personalized part), or serve it from the CDN with a short TTL.

**Conclusion:** the average load is tiny, so this is a *spike* problem, not a scale problem (load arrives in short bursts rather than growing steadily). One database is plenty. The design work is all about the on-sale: cache reads, protect the booking path with a waiting room or queue, and make seat holds correct under contention. A design proposing sharding is over-engineered. A design without any spike handling will fall over on the first big event.

### 5. Worked design example: URL shortener (interview depth)

This classic problem is small enough to finish in 45 minutes and covers most fundamentals. Practice it out loud.

**Step 1: clarify requirements (5 min).** Ask before designing.
- Functional: create a short link for a long URL; redirect a short link to its long URL; optional custom alias; optional expiry. Not in scope: analytics dashboards and user accounts (non-goals, stated out loud).
- Non-functional: 100M new links/month; a 100:1 read:write ratio; redirect p99 < 50 ms; very high availability for redirects (a broken link is a visible failure); links retained for 5 years; short codes shouldn't be guessable in sequence (to avoid enumeration, where an attacker tries code after code to discover other people's links).

**Step 2: estimate (5 min).**
- Writes: 10⁸ / (30 × 10⁵) ≈ **~40 writes/s** average, maybe 400 at peak.
- Reads: 100× → **~4,000 RPS** average, maybe 40,000 at peak.
- Storage: 10⁸ × 12 months × 5 years = 6 × 10⁹ links × ~500 bytes ≈ **3 TB**.
- Code length: base62 (digits plus upper- and lowercase letters, 62 symbols) with 7 characters gives 62⁷ ≈ 3.5 × 10¹², which comfortably exceeds 6 × 10⁹.

**Step 3: API (3 min).**
```
POST /links   {long_url, custom_alias?, expires_at?}  → 201 {code, short_url}
              Idempotency-Key header supported
GET  /{code}  → 301/302 Location: long_url   |  404  |  410 if expired
```
Discuss 301 vs. 302 (HTTP status codes for "moved permanently" and "moved temporarily"; 404 means not found and 410 means gone for good; `201` means created): a 301 lets browsers cache the redirect, which reduces load but means you lose the ability to change the destination or count clicks.

**Step 4: data model (3 min).** `links(code PK, long_url, created_at, expires_at, owner_id)` (PK = primary key, the unique ID column). Access is almost always by primary key, so a key-value store (a database that maps keys to values) or a relational DB (tables and SQL) both work.

**Step 5: high-level design (10 min).**
```
client → CDN/edge (cache popular redirects) → LB → stateless app servers
                                                 ├─► cache (code → url)
                                                 └─► DB (primary + replicas)
         ID generation service (or DB sequence ranges per app server)
```

**Step 6: deep dives (15 min).** The interviewer picks one or two.
- *Code generation:* (a) Hash the long URL (compute a fixed-size fingerprint of it) and take 7 characters. Collisions need handling, and identical URLs map to the same code, which may or may not be wanted. (b) A counter encoded in base62 has no collisions but produces sequential, guessable codes. Fix that by shuffling with a bijective permutation or adding a random component. (c) Random 7-character codes with a uniqueness check on insert. By the birthday bound (the math of how soon random picks start to repeat), collisions are rare with 3.5 × 10¹² space and 6 × 10⁹ items: the probability that any given insert collides is about 0.2%, so a single retry handles it. Pick one and explain the trade-off.
- *Read scaling:* 40,000 RPS peak of reads, heavily skewed, so cache-aside (check the cache first, and on a miss read the database and fill the cache) with long TTLs gives very high hit ratios, plus CDN caching for hot links. The DB sees only misses.
- *Storage scaling:* 3 TB over 5 years. That fits on a large single node with replicas, or partition (split the data across machines) by hash of `code` if growth exceeds that.
- *Availability:* redirects are reads, so serve from replicas (read-only copies of the database) and cache. A primary failure blocks only link creation.
- *Abuse:* malicious URLs (scan them on creation), rate limiting (capping how many requests a client may make) creation per client, and enumeration (non-sequential codes).

**Step 7: wrap up (2 min).** Summarize, name the bottleneck and what you'd monitor (redirect latency, cache hit ratio, 404 rate), and say what you'd do with more time.

**What interviewers look for at entry level:** asking clarifying questions, reasonable estimates, a working end-to-end design, awareness of trade-offs, and noticing failure modes. Nobody expects a perfect answer. They want structured thinking.

### 6. From design doc to AI tasks

A design doc becomes an agent work plan:

1. Break the proposed design into **vertical slices** (thin pieces that cut through every layer, from API to database, so each works end to end) that can each be tested (for example: "create link endpoint with DB persistence and tests"; "redirect endpoint with cache-aside"; "rate limit on create").
2. For each slice, give the agent the relevant doc sections (API, data model, non-functional constraints), the acceptance criteria, and the tests that must pass.
3. Order the slices so each one builds on verified work.
4. Keep the doc updated when the implementation teaches you something. The doc is a living artifact until launch.

## What we skip (and why)

- **Heavyweight formal methods** (UML suites, IEEE requirement templates). They're rarely used in industry. A concise doc with diagrams is the norm.
- **Formal cost modeling and capacity planning tools.** Back-of-envelope estimates followed by load tests (Module 21) cover entry-level needs.
- **Architecture frameworks** (TOGAF and similar). These are enterprise-architecture concerns, not engineering ones.
- **Memorizing dozens of interview designs.** Learn the method and a few canonical examples. The patterns transfer.

## How AI gets this wrong

| Failure mode | Example | Detection |
|---|---|---|
| Over-engineering | Microservices (many small cooperating services), Kafka (message log), and Kubernetes (a system that runs and manages containers) for 0.3 RPS | Demand the estimate first; strike every component that isn't justified by a number. |
| Arithmetic errors | Miscounts seconds per day or zeros, or confuses bits and bytes (1 byte = 8 bits; network speeds are quoted in bits) | Redo every estimate yourself with rounded numbers. |
| Made-up benchmarks | "Postgres handles 1M writes/s on one node" | Ask for the source; compare against the heuristics table; benchmark it. |
| Missing non-goals and failure modes | The doc only describes the happy path | Check the sections against the template; ask "what happens when X fails?" for every dependency. |
| Fake alternatives | Strawman alternatives that were never serious options | Ask "under what conditions would the alternative be better?" |
| Generic boilerplate | Sections that could appear in any doc ("ensure security best practices") | Every sentence should be specific to *this* system. Delete the rest. |
| Requirements drift | The design quietly assumes requirements nobody stated | Trace each design element back to a requirement. |

## Labs (open-source LLM)

### Lab 25.1: Estimation duel

- **Goal:** sharpen estimation, and learn to distrust AI numbers.
- **Setup:** any local model in chat mode.
- **Steps:**
  1. For three scenarios (a photo-sharing app for a university; a chat app for a 10,000-employee company; your P3 system at 100× its target load), first produce your *own* estimates on paper: RPS (average and peak), storage per year, bandwidth, and number of app servers.
  2. Ask the local model for the same estimates. Ask it to show its work.
  3. Compare. For each disagreement, find who's wrong and why (a bad assumption or bad arithmetic). Record every arithmetic error the model made.
  4. Run the same prompt three times (models answer randomly, so results vary) and record how much the model's numbers vary.
- **Deliverable:** a table comparing your estimates with the model's, a list of model errors, and a reflection on what this means for trusting AI capacity planning.

### Lab 25.2: P3 design doc, reviewed

- **Goal:** write and review your capstone design doc.
- **Steps:**
  1. Draft your P3 design doc using the [design doc template](../../resources/design-doc-template.md). Write the goals, non-goals, requirements, and estimates **yourself**. You may use AI to help draft diagrams and prose for the design sections.
  2. Ask a local model to review it as a skeptical senior engineer: *"List the five biggest risks in this design and any requirement that isn't met."* Also try the prompt in [`lab/review-prompt.md`](lab/review-prompt.md).
  3. Swap docs with another team and review theirs with the review checklist below. Leave at least 8 specific comments.
  4. Revise the doc. Keep a changelog of what changed due to AI review and what changed due to human review.
- **Deliverable:** the final design doc (this is P3's design doc milestone), received review comments, and the changelog. Note which kind of reviewer found which kind of issue.

### Lab 25.3: Mock design interview

- **Goal:** practice the 45-minute format.
- **Steps:** in pairs, one person interviews using a prompt card (rate limiter service, news feed for 10,000 users, notification service, parking garage system). Switch roles. Optionally, ask a local model to play interviewer by asking follow-up questions. Notice that it's bad at pushing back, which is another reason to practice with people.
- **Deliverable:** your whiteboard photo or diagram plus self-assessment against the "what interviewers look for" list.

## Review checklist

When reviewing a design doc (yours, a teammate's, or an AI's):

- [ ] Is the problem clear to someone outside the team?
- [ ] Are there explicit non-goals?
- [ ] Are non-functional requirements stated with numbers (load, latency percentile, availability, durability)?
- [ ] Are the estimates shown with assumptions, and is the arithmetic right?
- [ ] Is every component justified by a requirement or estimate?
- [ ] Are the data model and API concrete enough to implement?
- [ ] Are failure paths covered (sequence diagrams for the important ones)?
- [ ] Are at least two real alternatives considered, with honest trade-offs?
- [ ] Are security, privacy, and abuse addressed specifically?
- [ ] Is there a testing plan, including load tests (simulated heavy traffic) and failure injection (deliberately breaking parts)?
- [ ] Are monitoring, alerting, SLOs, and rollback covered?
- [ ] Can this be broken into tasks an engineer or agent can execute and verify?

## Exercises

1. Convert: (a) 50M requests/day to average RPS; (b) 2,000 RPS sustained to requests per month; (c) 99.95% availability to minutes of downtime per month.
2. A messaging app has 1M daily active users, each sending 40 messages/day of about 200 bytes. Estimate the average and peak (5×) write RPS, and storage per year with 3× replication.
3. An image-hosting service serves 500 RPS of 300 KB images. What's the egress bandwidth in Gbit/s? Should the images be on a CDN? (Egress is data leaving your servers.)
4. Write the goals and non-goals for "add waitlists to the P2 ticketing service."
5. **Critique:** an AI-generated doc says, "To ensure scalability, we'll use a microservices architecture with Kafka for all inter-service communication and shard the database by user ID." (Sharding means splitting a database across machines by some key.) The system has 2,000 users. Write three review comments.
6. Using the URL shortener design, what changes if the requirements add "show the owner a click count, updated within 1 minute"? Sketch the change.
7. Estimate how much it costs, per month, to call an LLM on every event page view in the campus ticketing example if each call uses 1,500 input tokens and 200 output tokens, at a hosted price of $0.50 per million input tokens and $1.50 per million output tokens. Would you do it at peak?
8. ★ Write a complete design doc (3–5 pages) for a "personal reading-list sync service" that syncs saved articles across a user's devices, offline-capable, for 100,000 users. Include estimates, a data model, an API, conflict handling, and a rollout plan.

## Key takeaways

- A design doc is the cheapest place to find expensive mistakes, and the best context you can give an AI agent.
- Non-goals and non-functional requirements with numbers are what separate a useful doc from a wish list.
- Back-of-envelope math, done honestly, tells you whether you need one machine or a hundred. Show your assumptions.
- Know the latency numbers and capacity heuristics within an order of magnitude, so you can catch nonsense.
- Real alternatives and failure modes are signs of real thinking. Boilerplate is a sign of AI drafting without review.
- System design interviews reward a structured process (clarify, estimate, API, data, design, deep dive, wrap up) more than any single right answer.

## Further reading

- Google's design doc practices: Malte Ubl, ["Design Docs at Google"](https://www.industrialempathy.com/posts/design-docs-at-google/).
- Jeff Dean, "Numbers Everyone Should Know," and updated interactive versions such as Colin Scott's ["Latency Numbers Every Programmer Should Know"](https://colin-scott.github.io/personal_website/research/interactive_latency.html).
- Alex Xu, *System Design Interview: An Insider's Guide*, Vol. 1, chapters 2–3 (estimation, framework) and 8 (URL shortener).
- Will Larson, *Staff Engineer*, the chapter on writing engineering strategy.
- Gergely Orosz, ["Software Architecture is Overrated, Clear and Simple Design is Underrated"](https://blog.pragmaticengineer.com/software-architecture-is-overrated/).
