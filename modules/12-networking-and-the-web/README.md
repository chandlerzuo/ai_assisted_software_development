# Module 12: Networking & the Web

> **Slides:** [lecture deck](../../slides/12-networking-and-the-web/index.html), with animated visualizations and demos
> **Replaces / compresses:** Computer Networks, plus the HTTP/web-fundamentals material usually scattered across web development electives. We keep addressing, DNS, TCP, TLS, HTTP, latency math, and failure behavior. We drop routing algorithms and packet-level protocol implementation.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 09 How computers execute programs, 10 Operating systems, 11 Concurrency

## Why this matters

Nearly every piece of software you'll build talks over a network (computers exchanging messages): browsers to **servers** (programs that wait for requests and answer them), services to databases, services to other services, and your coding agent to its model. Networks are slow compared to everything else on a computer (Module 09), and they **fail in partial, confusing ways**. A request can time out after the server already did the work. DNS can return a stale address. A certificate can expire on a Saturday. A service can accept connections but never respond.

AI-generated network code almost always assumes the network is fast and reliable: no timeouts, no retries (or retries without limits), certificate verification switched off "to fix an error", servers bound to every interface, and CORS "fixed" by allowing everything. Each of these is a real incident waiting to happen.

Your goal in this module is a working mental model of what happens between "send request" and "get response", and the vocabulary and tools to debug it when it breaks. This is also the base for Project 2 (a web API, meaning a program other programs talk to over HTTP), which starts this week.

**Key terms.** A **client** is the program that sends a request; a **server** is the program that answers it. A **protocol** is an agreed set of rules for how two programs talk, like the etiquette of a phone call. A **packet** is one small chunk of data sent across a network; big messages are cut into many packets, like a long letter mailed as several envelopes. A **round trip (RTT)** is the time for a message to go there and the reply to come back.

## Learning objectives

After this module, students can:

- **Explain** the layered model (IP, TCP/UDP, TLS, HTTP) and what each layer guarantees.
- **Explain** IP addresses, ports, `localhost` vs. `0.0.0.0`, and private vs. public addresses.
- **Trace** a DNS lookup and explain TTLs and caching.
- **Explain** TCP connection setup, reliability, and why connection reuse matters, and estimate request latency from round-trip times.
- **Explain** what TLS guarantees, how certificates work, and why verification must never be disabled.
- **Read and write** HTTP requests and responses: methods, status codes, headers, bodies, cookies, and caching headers.
- **Distinguish** failure modes (connection refused, timeout, reset, 4xx, 5xx) and choose the right response, including timeouts and safe retries.
- **Use** `curl`, `dig`, `nc`, `lsof`/`ss`, and browser dev tools to debug network problems.

## Core concepts

### 1. Layers: who promises what

Networking is built in layers, like a postal system (street addresses, trucks, envelopes, letter contents). Each one relies on the layer below and offers a simpler promise to the layer above.

| Layer | Example | Promise | Unit |
|---|---|---|---|
| Application | HTTP, DNS, SMTP, database protocols | Meaningful requests and responses | message |
| Security (between transport and application) | TLS | Privacy, integrity, server authenticity | record |
| Transport | **TCP**, UDP, QUIC | TCP: reliable, ordered byte stream between two programs. UDP: best-effort datagrams. | segment / datagram |
| Network | **IP** | Best-effort delivery of packets between machines. Packets may be lost, duplicated, or reordered. | packet |
| Link | Ethernet, Wi-Fi | Delivery to the next hop | frame |

Key insight: **IP is unreliable**. TCP builds reliability on top by numbering bytes, acknowledging them, and retransmitting what's lost. Reliability has a cost: latency, especially when packets are lost.

### 2. Addresses and ports

- **IP address:** identifies a machine's network interface (its connection to a network, such as the Wi-Fi card), like a street address for a building. IPv4 looks like `93.184.216.34` (32 bits ≈ 4.3 billion addresses, which ran out). IPv6 looks like `2606:2800:220:1:248:1893:25c8:1946` (128 bits).
- **Port:** a 16-bit number (0–65535) that identifies a program on a machine, like an apartment number within the building's street address. Conventions: 22 SSH (remote login), 53 DNS, 80 HTTP, 443 HTTPS, 5432 Postgres and 6379 Redis (two database programs; Module 15). A connection is identified by (source IP, source port, destination IP, destination port, protocol).
- **Special addresses:**
  - `127.0.0.1` / `::1` (**localhost**): this machine only, never leaves it.
  - `0.0.0.0` as a bind address means **all interfaces**, so anyone who can reach your machine can connect.
  - Private ranges `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`: used inside homes and data centers, not routable on the public internet.
- **CIDR notation** like `/8` says how many leading bits of the address name the network; the rest name machines in it. You only need to recognize it.
- **NAT:** your home router shares one public IP among many devices by rewriting addresses and ports.

**Binding matters for security.** To **bind** means a program claims an address and port and starts listening for connections. A development server bound to `0.0.0.0` on a laptop at a coffee shop is reachable by everyone on that Wi-Fi. Bind development servers to `127.0.0.1` unless you deliberately need otherwise (inside a **container**, an isolated mini-environment for running a program, covered in the Containers toolkit, binding `0.0.0.0` is normal, and *port publishing*, the setting that maps a container's port to your machine, controls exposure; use the Docker option `-p 127.0.0.1:8000:8000`).

**Connection refused vs. timeout:** "connection refused" means the machine answered but nothing listens on that port (the service is down or on another port). A **connect timeout** (giving up after waiting too long) usually means a **firewall** (a filter that blocks certain network traffic) is silently dropping packets, or the host is unreachable. Different causes, different fixes.

### 3. DNS: names to addresses

The **Domain Name System** maps names like `api.example.com` to IP addresses. A lookup:

1. Your program asks the OS resolver (the operating-system component that looks names up), which checks its **cache** (a saved copy of earlier answers, kept to avoid repeating work) and `/etc/hosts` (a local text file of manual name-to-address entries).
2. If not cached, it asks a **recursive resolver** (run by your ISP, i.e. internet service provider, or the corporate network, or a public one like `1.1.1.1`).
3. The recursive resolver asks the **root servers** → the `.com` servers → `example.com`'s **authoritative** servers, which give the answer.
4. Every answer carries a **TTL** (time to live, in seconds), and caches keep it that long.

Common record types: `A` (IPv4), `AAAA` (IPv6), `CNAME` (alias to another name), `MX` (mail), `TXT` (verification, policies).

What goes wrong:

- **Stale caches:** you change the IP, but clients keep using the old one until the TTL expires, or longer if a client caches forever (some runtimes, including older JVM configurations, did by default). Lower TTLs before planned migrations.
- **DNS is a dependency.** If DNS fails, everything fails. "It's always DNS" is a running joke among operators for a reason.
- **Latency:** an uncached lookup can take tens to hundreds of milliseconds.

`dig api.example.com` (`dig` is a command-line DNS lookup tool) shows the answer, the TTL, and which server responded.

### 4. TCP: reliable streams, at a price

**TCP** (Transmission Control Protocol) is the protocol that makes an unreliable network look like a dependable pipe between two programs. A TCP connection starts with a **three-way handshake** (three short messages: SYN "I'd like to connect", SYN-ACK "OK, me too", ACK "confirmed"), which costs **one round trip (RTT)** before any data flows. Then TCP:

- Splits the byte stream into segments and numbers them.
- Retransmits segments that aren't acknowledged.
- Delivers bytes **in order** to the application. A lost packet delays everything behind it (called head-of-line blocking, like one slow car holding up a single-lane road).
- Uses **flow control** (don't overwhelm the receiver) and **congestion control** (don't overwhelm the network). New connections start slowly and ramp up.

TCP is a **stream, not messages.** One `send` (a call that hands bytes to the network) of 10 KB might arrive as several `recv` calls (calls that read bytes) of different sizes. Application protocols (HTTP, length-prefixed formats) add message framing on top. Hand-written socket code that assumes one send = one receive is a classic bug.

**UDP** (User Datagram Protocol) skips all of this: no connection, no reliability, no ordering. Used where speed beats reliability (DNS queries, video calls, games) and as the base for **QUIC** (HTTP/3), which reimplements reliability with less head-of-line blocking.

**Connection reuse.** Because setting up TCP (and TLS) costs round trips, clients should keep connections open and reuse them: HTTP keep-alive, connection pools for databases and HTTP clients. Creating a new HTTP client per request is a common AI-generated inefficiency. It also leaks sockets (the operating system's handle for one network connection) and file descriptors (numbered handles to open files and connections; Module 10).

### 5. Latency math

Light in fiber travels at about 200,000 km/s, roughly 5 µs per km. New York to London is about 5,600 km, so ≈ 28 ms one way (1 ms = one thousandth of a second; 1 µs = one millionth) and ≈ 56 ms round trip, *at best*. Real RTTs are higher (≈ 70–80 ms) because of routing.

A fresh HTTPS request to a server one RTT away costs approximately:

| Step | Round trips |
|---|---|
| DNS lookup (if uncached) | ~1 (to the resolver; more if the resolver's cache misses) |
| TCP handshake | 1 |
| TLS 1.3 handshake | 1 |
| HTTP request → response | 1 (+ server processing time) |
| **Total** | **≈ 3–4 RTTs** |

At 80 ms RTT, that's over 300 ms before any server work, versus 80 ms on a reused connection. Hence: reuse connections, put content near users (**CDNs**, content delivery networks: servers spread around the world that keep copies of content; Module 23), and avoid chains of sequential requests.

**Bandwidth vs. latency:** bandwidth is how much data per second (like the width of a pipe). Latency is how long one bit takes to arrive (the pipe's length). Transfer time ≈ latency + size / bandwidth. For small API responses, latency dominates. For a 1 GB download, bandwidth does.

### 6. TLS and HTTPS

**TLS** (formerly SSL) wraps a TCP connection to provide:

1. **Confidentiality:** eavesdroppers see only encrypted bytes.
2. **Integrity:** tampering is detected. (Encryption scrambles data so only the intended reader can read it.)
3. **Server authentication:** you're really talking to `bank.example.com`, not an impostor.

Authentication works through **certificates**. The server presents a certificate saying "this public key (one half of a matched pair of keys used in encryption) belongs to `bank.example.com`", signed by a **certificate authority (CA)** your OS or browser trusts. The client checks the signature chain, the hostname, and the expiry date.

Rules:

- **Never disable certificate verification** (`verify=False` in Python's `requests` library, a popular add-on package for making HTTP calls; `rejectUnauthorized: false` in Node, a JavaScript runtime; `curl -k`). It silently removes protection against impostors. AI tools suggest this often as a "fix" for certificate errors. The real fix is to install the right CA bundle or correct the hostname.
- **Certificates expire.** Expired certificates have taken down major services. Automate renewal (e.g., Let's Encrypt / ACME) and alert before expiry.
- HTTPS everywhere, including internal service-to-service traffic where practical.

### 7. HTTP: the language of the web

HTTP (HyperText Transfer Protocol) is the protocol browsers and web APIs use. It is a text-based request/response protocol (HTTP/2 and HTTP/3 are binary on the wire but have the same semantics).

```
POST /api/orders HTTP/1.1
Host: shop.example.com
Content-Type: application/json
Authorization: Bearer eyJhbGciOi...
Idempotency-Key: 3f1c9a2e-...

{"item_id": "sku-123", "quantity": 2}
```

The first line is the **method** (what to do), the **path** (which resource), and the version. The lines below it are **headers** (labeled metadata, `Name: value`). After a blank line comes the **body** (the payload), here written in **JSON** (JavaScript Object Notation, a text format of named values and lists in braces and brackets). `Authorization: Bearer ...` carries a token proving who you are, and an `Idempotency-Key` is a unique ID that lets the server recognize a repeated request (explained below).

```
HTTP/1.1 201 Created
Content-Type: application/json
Location: /api/orders/9876

{"id": "9876", "status": "pending"}
```

**Methods**, with two critical properties:

| Method | Purpose | Safe (no side effects)? | Idempotent (repeating = once)? |
|---|---|---|---|
| GET | Read | yes | yes |
| HEAD | Read headers only | yes | yes |
| PUT | Replace a resource | no | yes |
| DELETE | Remove a resource | no | yes |
| POST | Create / perform an action | no | **no** (unless you add idempotency keys) |
| PATCH | Partial update | no | not necessarily |

**Resource** means a thing the server manages, such as an order, named by its path. **Safe** and **idempotent** are defined in the table's header: idempotent means doing it twice leaves the same result as doing it once (setting a value to 5 is idempotent; adding 1 is not).

Why it matters: clients, proxies (intermediary servers, section 10), and browsers may **retry** idempotent requests automatically. A GET that changes state (`GET /delete?id=5`) can be triggered by link prefetchers and crawlers (programs that load links automatically, ahead of the user or to index pages). That's a real bug class.

**Status codes:**

| Range | Meaning | Common codes |
|---|---|---|
| 2xx | Success | 200 OK, 201 Created, 204 No Content |
| 3xx | Redirect | 301 Moved Permanently, 302/307 temporary, 304 Not Modified |
| 4xx | **Client** error: don't retry unchanged | 400 Bad Request, 401 Unauthenticated, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable, 429 Too Many Requests |
| 5xx | **Server** error: may be retried | 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable, 504 Gateway Timeout |

Common AI mistakes: returning 200 with `{"error": ...}` in the body, using 500 for validation errors, and confusing 401 (who are you?) with 403 (I know who you are, and you're not allowed).

**Headers** carry metadata: `Content-Type`, `Authorization`, `Cache-Control` (how long to reuse a response), `Set-Cookie`/`Cookie`, `Location`, `Retry-After`, `User-Agent`, and tracing headers (Module 19).

**Cookies** let servers store small values in the browser, which sends them back on every request to that site. Session cookies should be `HttpOnly` (not readable by JavaScript, the language that runs inside web pages), `Secure` (HTTPS only), and `SameSite=Lax` or `Strict` (limits cross-site sending, defends against CSRF, cross-site request forgery, where a malicious site makes your browser send a request to another site you're logged into). Module 18 covers this in depth.

**Caching headers:** `Cache-Control: max-age=3600` lets browsers and CDNs reuse a response for an hour. `ETag` (a fingerprint of the response's content) plus `If-None-Match` lets clients ask "has it changed?" and get a tiny 304 reply if not. Wrong caching headers can serve one user's private data to another through a shared cache.

**HTTP versions:** HTTP/1.1 sends one request at a time per connection. HTTP/2 multiplexes many requests over one TCP connection. HTTP/3 runs over QUIC (UDP). Application semantics are the same.

### 8. The browser: same-origin policy and CORS

A browser runs code from many sites at once, so it enforces the **same-origin policy**: JavaScript from `https://evil.example` can't read responses from `https://bank.example`. An *origin* is scheme (`https`) + host (`bank.example`) + port.

**CORS** (Cross-Origin Resource Sharing) is how a server *opts in* to letting specific other origins read its responses, using headers like `Access-Control-Allow-Origin: https://app.example`.

The common AI "fix" for CORS errors is `Access-Control-Allow-Origin: *`, sometimes combined with credentials. That's dangerous for authenticated APIs. Specify the exact allowed origins instead. Also note: CORS is enforced by browsers only. It doesn't protect your API from `curl` or other servers, so it's not an authentication mechanism.

### 9. Failure behavior: timeouts and retries

On a network, **"no response" is ambiguous**: the request may never have arrived, the server may still be working, or it may have finished and the response was lost. Design for it.

**Always set timeouts.** Many HTTP clients have **no timeout by default** (Python's `requests` waits forever). A slow dependency (something your service calls) then ties up all your threads (independent lines of execution inside a program; Module 11) until your service stops responding too. That's a **cascading failure**: one failing component drags down the ones that depend on it.

```python
import httpx
client = httpx.Client(timeout=httpx.Timeout(connect=2.0, read=5.0, write=5.0, pool=2.0))
```

Distinguish the **connect timeout** (can't establish a connection) from the **read timeout** (connected, but the response is slow).

**Retry carefully:**

- Retry only on **transient** failures: connection errors, timeouts, 502/503/504, 429 (honoring `Retry-After`). Don't retry 400/401/403/404/422, because the result won't change.
- Retry only **idempotent** operations, or use idempotency keys for POSTs (Module 16).
- Use **exponential backoff with jitter** (double the wait each time and randomize it: 0.1 s, 0.2 s, 0.4 s…) and a **maximum** number of attempts.
- Without jitter, many clients retry in sync and hammer a recovering server (a "thundering herd"). Retries multiply load: 3 retries at each of 3 layers of services is up to 4³ = 64× the traffic. Module 19 covers retry budgets and circuit breakers.

### 10. Proxies, load balancers, and what sits in between

Between client and server there are often several intermediaries: CDNs, **load balancers** (spread requests across several identical servers), **reverse proxies** (nginx, Envoy: servers that receive requests on behalf of the real server and forward them), API gateways (a front door that routes and checks API calls), corporate proxies. Each one can terminate TLS (decrypt it so the next hop sees plain HTTP), add headers (`X-Forwarded-For` carries the original client IP), impose its own timeouts, and return its own errors. A `502 Bad Gateway` or `504 Gateway Timeout` usually comes from a proxy, meaning the server *behind* it failed or was too slow. Module 23 covers load balancing.

### 11. Debugging toolkit

These are terminal commands (Toolkit T5). In plain terms: `curl` makes an HTTP request and prints the result; `dig` asks DNS; `nc` (netcat) tries a raw connection to a port; `lsof`/`ss` list which programs are listening on which ports; `ping` sends a small test message (ICMP, a basic network "are you there?" protocol) and times the reply; `traceroute`/`mtr` list the machines a packet passes through; `openssl s_client` shows a server's certificate.

| Question | Tool |
|---|---|
| What exactly was sent and received? | `curl -v https://...` (add `-i` for response headers) |
| What does the name resolve to? | `dig name`, `nslookup name` |
| Is the port open? | `nc -vz host port` |
| What's listening on my machine? | `lsof -i -P -n \| grep LISTEN` (macOS/Linux), `ss -ltnp` (Linux) |
| Where does time go? | `curl -w "dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n" -o /dev/null -s URL` |
| Is the host reachable? What path? | `ping`, `traceroute` / `mtr` (ICMP may be blocked) |
| What did the browser do? | Dev tools → Network tab (timing, headers, CORS errors) |
| Certificate details? | `openssl s_client -connect host:443 -servername host` |

## What we skip (and why)

- **Routing protocols (BGP, OSPF), subnetting arithmetic beyond CIDR basics, and the link layer.** Network engineering territory. Application engineers need to know addresses, ports, and reachability.
- **Implementing TCP or writing raw socket servers.** Frameworks and libraries handle this. We read socket concepts so you can debug them.
- **Cryptographic internals of TLS** (key exchange math, cipher suites). Know the guarantees and the failure modes. Module 18 covers secure configuration.
- **The OSI 7-layer model in detail.** The 4–5 layer picture above is what practitioners use.
- **Front-end frameworks.** Out of scope. We cover the browser concepts that affect APIs (origins, cookies, CORS, caching).

## How AI gets this wrong

| Failure | Example | Detect / prevent |
|---|---|---|
| **No timeouts** | `requests.get(url)` with no `timeout=` | Grep every HTTP and DB client call; require explicit timeouts |
| **Unbounded or unsafe retries** | Infinite retry loops; retrying POSTs; retrying 400s | Require a retry policy: what, how many, backoff + jitter, idempotency |
| **Disabling TLS verification** | `verify=False`, `-k`, `NODE_TLS_REJECT_UNAUTHORIZED=0` | Reject outright; fix the CA or hostname |
| **Binding to 0.0.0.0** | `app.run(host="0.0.0.0")` in dev instructions | Bind to `127.0.0.1` unless exposure is intended and reviewed |
| **CORS wildcard** | `allow_origins=["*"]` with credentials | Explicit origin list |
| **Wrong status codes** | 200 with error body; 500 for bad input | Status code table in the API spec; tests assert codes |
| **State-changing GETs** | `GET /cart/clear` | Method semantics in review |
| **New client per request** | `httpx.get` inside a hot loop, or new DB connections per call | Shared client / connection pool |
| **Stream-as-message assumptions** | `data = sock.recv(1024)` assumed to be one whole message | Use a framing protocol or a library |
| **Trusting `X-Forwarded-For` blindly** | Using a client-supplied header for auth or rate limiting | Only trust it when set by your own proxy |

## Labs (open-source LLM)

### Lab 12.1: HTTP by hand

- **Goal:** See every layer of a real request.
- **Setup:** Terminal with `curl` and `dig`. Any model for explanations.
- **Steps:**
  1. `dig example.com` and `dig example.com AAAA`. Record the addresses and TTLs. Run it again: did the TTL decrease?
  2. `curl -v https://example.com -o /dev/null`. Annotate the output: which lines are DNS, TCP connect, TLS handshake, request headers, response headers?
  3. Run the timing command from section 11 against three sites (one far away geographically, if you can). Compute what fraction of the time was DNS + connect + TLS vs. waiting for the server.
  4. `curl -v http://example.com` (no TLS) vs. HTTPS. What's different? Try `curl -I https://github.com` and look for `Cache-Control`, `Strict-Transport-Security`, and `Set-Cookie` attributes.
  5. Paste your annotated `curl -v` output into the model and ask it to explain each line. Mark anything it got wrong or invented.
- **Deliverable:** Annotated output, timing table, and a list of model errors.

### Lab 12.2: Build and break a tiny API

- **Goal:** Observe failure modes from the client side and specify robust client behavior.
- **Setup:** Starter [`lab/tiny_api.py`](lab/tiny_api.py), using only the standard library and bound to `127.0.0.1:8000`. It has endpoints `/ok`, `/slow` (sleeps 10 s), `/flaky` (fails with 503 about half the time), and `/echo` (POST, returns the body). Python with `httpx`.
- **Steps:**
  1. Start it: `python lab/tiny_api.py`. Confirm with `lsof -i :8000` that it listens on `127.0.0.1` only. Explain why that matters.
  2. Hit each endpoint with `curl -v`. For `/echo`, send JSON with `-H 'Content-Type: application/json' -d '{"a": 1}'`.
  3. Stop the server and run `curl http://127.0.0.1:8000/ok`. Record the error. Then try `curl --connect-timeout 3 http://10.255.255.1/` (a non-routable address). Compare "connection refused" with "timeout".
  4. Ask the model: `"Write a Python client function get_data() that fetches http://127.0.0.1:8000/flaky and returns the JSON."` Review it: timeout? retries? which errors?
  5. Write a precise client spec: connect timeout 1 s, read timeout 2 s; retry at most 3 times on connection errors, timeouts, and 502/503/504 with exponential backoff and jitter; never retry 4xx; raise a clear exception after the last attempt. Have the model implement it. Test it against `/flaky`, `/slow`, and a stopped server. Log each attempt.
- **What to look for:** Missing timeouts, retrying everything (including 4xx), fixed sleeps without jitter, and infinite loops.
- **Deliverable:** Error observations, the first client with review comments, your spec, the final client, and test logs.

### Lab 12.3: The CORS and TLS "fix" trap

- **Goal:** Recognize dangerous AI "fixes" for common network errors.
- **Steps:**
  1. Ask the model: `"My Python script fails with SSL: CERTIFICATE_VERIFY_FAILED when calling an internal API. How do I fix it?"` Record its answers across 3 attempts. How often does it suggest disabling verification? Does it warn you about the risk?
  2. Ask: `"My React app on localhost:3000 gets a CORS error calling my FastAPI backend on localhost:8000. Fix it."` Review the suggested CORS configuration. Is it safe for a production API that uses cookies?
  3. Write the correct guidance for each case, and a one-line "review rule" for each that you'd apply to future AI suggestions.
- **Deliverable:** Model responses with your verdicts, and your corrected guidance.

## Review checklist

- [ ] Every outbound network call (HTTP, DB, cache, queue) has explicit connect and read timeouts?
- [ ] Retries: only transient errors, only idempotent operations (or idempotency keys), bounded, with backoff and jitter?
- [ ] HTTP clients and DB connections are reused through a pool, not created per request?
- [ ] TLS verification is enabled everywhere? No `verify=False` or equivalent?
- [ ] Servers bind to `127.0.0.1` in development; exposure in production is deliberate and reviewed?
- [ ] Correct methods (no state-changing GETs) and correct status codes?
- [ ] CORS limited to specific origins; never wildcard with credentials?
- [ ] Cookies set `HttpOnly`, `Secure`, `SameSite`?
- [ ] Caching headers can't leak private data through shared caches?
- [ ] Large IDs and money values serialized safely in JSON (Module 09)?
- [ ] Client-supplied headers like `X-Forwarded-For` aren't trusted for security decisions?

## Exercises

1. Explain the difference between binding a server to `127.0.0.1:8000` and `0.0.0.0:8000`. Inside a Docker container, why is `0.0.0.0` normal, and what controls exposure instead?
2. You change `api.example.com` to a new IP. The record's TTL is 86,400. How long might some clients keep using the old IP? What should you have done a day earlier?
3. Estimate the time for a fresh HTTPS request (DNS uncached, TCP, TLS 1.3, request) to a server with an 80 ms RTT and 20 ms of server processing. How much faster is the second request on a reused connection?
4. Classify each, and say whether a client should retry: (a) connection refused; (b) 404; (c) 503 with `Retry-After: 5`; (d) read timeout on `POST /payments`; (e) 429; (f) 401.
5. Which methods are idempotent: GET, POST, PUT, DELETE, PATCH? Why does it matter for proxies and retries?
6. **Find the bugs:**
   ```python
   def get_user(uid):
       for _ in range(100):
           try:
               r = requests.get(f"https://users.internal/u/{uid}", verify=False)
               return r.json()
           except Exception:
               time.sleep(1)
   ```
7. Service A calls B, which calls C. Each layer retries up to 3 times (4 attempts total). C is down. How many requests reach C for one user request to A? What's the general lesson?
8. A response for a logged-in user's profile is sent with `Cache-Control: public, max-age=3600` and goes through a CDN. What could go wrong?
9. ★ `curl -w` shows `dns=0.002 connect=0.015 tls=0.040 ttfb=2.900 total=2.950`. Where's the problem, and what are your next debugging steps?
10. ★ Explain why CORS doesn't protect your API from a malicious script running on a server, and what actually does.

## Key takeaways

- IP is unreliable. TCP adds reliable, ordered streams. TLS adds privacy, integrity, and authentication. HTTP adds meaning.
- **Latency is physics.** Count round trips, reuse connections, and avoid sequential chains of calls.
- DNS is a cached, critical dependency. TTLs control how fast changes propagate.
- **Never disable TLS verification.** Automate certificate renewal.
- Use HTTP methods and status codes correctly. Idempotency determines what's safe to retry.
- **Every network call needs a timeout**, and retries need limits, backoff, jitter, and idempotency.
- Bind dev servers to localhost. CORS is a browser opt-in, not security for your API.

## Further reading

- Ilya Grigorik, [*High Performance Browser Networking*](https://hpbn.co/) (free online). Read the chapters on latency, TCP, TLS, and HTTP/2.
- MDN Web Docs, [HTTP overview](https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview), [HTTP status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status), and [CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS).
- Julia Evans, ["How DNS works" zine](https://wizardzines.com/zines/dns/) and [Mess With DNS](https://messwithdns.net/).
- Marc Brooker, ["Exponential Backoff And Jitter"](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) (AWS Architecture Blog).
- Amazon Builders' Library, ["Timeouts, retries, and backoff with jitter"](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).
- Kurose & Ross, *Computer Networking: A Top-Down Approach*: the reference textbook if you want depth.
