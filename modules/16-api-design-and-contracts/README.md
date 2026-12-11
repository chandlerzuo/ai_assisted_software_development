# Module 16: API Design & Contracts

> **Slides:** [lecture deck](../../slides/16-api-design-and-contracts/index.html), with animated visualizations and demos
> **Replaces / compresses:** the API and interface-design parts of a software engineering course, web-services material from a networking or web-development elective, and design-by-contract ideas from a programming-languages course.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 12 Networking & the web, 14 Object-oriented & functional design, 15 Data modeling & databases.

## Why this matters

An API (application programming interface) is the set of operations one program offers for other programs to call, such as "create a booking" or "list events". It is a promise about how those calls look and behave. Once another team, a mobile app, or a paying customer depends on your API, you can't change it freely. A renamed field (a named piece of data in a request or response) breaks their code; a changed error code breaks their retry logic (the code that automatically tries a failed call again); a "small" change in default sort order breaks their pagination (fetching a long list in pages). Mobile apps can stay in use for years without being updated, so a bad API decision can outlive the engineer who made it.

APIs are also where distributed systems fail in subtle ways. The network drops a response, the client (the program making the call) retries, and the customer is charged twice. A client asks for "all bookings" and the server tries to return two million rows (records from a database table). AI tools generate API endpoints very quickly, usually covering the happy path well and leaving out idempotency (safe repeats, explained in Section 4), pagination, error contracts, and versioning. This module teaches you to design APIs as contracts, to specify them precisely enough for an AI to implement, and to test that implementations honor them.

## Learning objectives

After this module, students can:

- **Design** resource-oriented HTTP APIs with appropriate methods, status codes, and URL structure.
- **Specify** an API contract in OpenAPI, including request/response schemas and error formats.
- **Explain** idempotency, and **design** idempotency keys for non-idempotent operations such as payments and bookings.
- **Design** pagination, filtering, and rate-limit behavior for collection endpoints.
- **Classify** API changes as backward compatible or breaking, and **choose** a versioning and deprecation strategy.
- **Write** contract tests that verify an implementation matches its specification.
- **Compare** REST, RPC-style (gRPC), GraphQL, and event-based interfaces for a given use case.

## Core concepts

### 1. What a contract contains

An API contract specifies, for each operation:

- **Inputs:** parameters, request body schema (a description of the allowed shape of the data: which fields exist and what type each has), required vs. optional fields, valid ranges.
- **Outputs:** response schema for each success case.
- **Errors:** every error the caller may receive, how it's represented, and whether retrying could help.
- **Semantics:** what the operation does, its side effects, ordering and consistency guarantees, and whether it's idempotent.
- **Non-functional promises:** latency expectations, rate limits, size limits.

(The **request body** is the data the client sends; the **response** is what comes back.) This is the same idea as **design by contract** at the function level: *preconditions* (what the caller must guarantee), *postconditions* (what the callee guarantees in return), and *invariants*. A good docstring and a good API spec answer the same questions.

**Hyrum's Law:** *with enough users, every observable behavior of your API will be depended on by somebody*, whether documented or not. Response field order, error message text, timing. That's why you specify deliberately, and why you're careful about what you expose.

### 2. Resource-oriented HTTP design

REST-style APIs model the domain as **resources** (nouns, such as events and bookings, each with its own URL) and use HTTP methods (the verb at the start of a request: `GET` reads, `POST` creates or triggers, `PUT` replaces, `PATCH` changes part of a resource, `DELETE` removes; Module 12) as verbs. In paths like `/v1/events/{event_id}`, the braces mark a placeholder for a real ID. A `Location` header is extra metadata sent with the response, here giving the new resource's URL. Status codes are the three-digit numbers a server returns to say what happened; the main ones are listed below.

| Operation | Method & path | Success status | Idempotent? |
|---|---|---|---|
| List events | `GET /v1/events?starts_after=...&limit=20` | 200 | Yes (safe) |
| Get one event | `GET /v1/events/{event_id}` | 200 | Yes (safe) |
| Create a booking | `POST /v1/events/{event_id}/bookings` | 201 + `Location` header | **No**, unless you add an idempotency key |
| Replace a resource | `PUT /v1/users/{id}/preferences` | 200 or 204 | Yes |
| Partial update | `PATCH /v1/bookings/{id}` | 200 | Not necessarily |
| Cancel a booking | `DELETE /v1/bookings/{id}` or `POST /v1/bookings/{id}/cancel` | 200/204 | Should be |

- **Safe** methods (`GET`, `HEAD`) don't change state. Never make a `GET` that deletes or charges something: crawlers (bots that follow links across websites), prefetchers (browsers that load links early), and retries will trigger it.
- **Idempotent** methods (`GET`, `PUT`, `DELETE`) have the same effect whether called once or several times.
- For actions that don't map neatly onto CRUD (create, read, update, delete: the four basic data operations; cancel, refund, and transfer are not any of these), a sub-resource action like `POST /bookings/{id}/cancel` is clearer than contorting the design.

**Status codes that matter:**

| Code | Meaning | Use it when |
|---|---|---|
| 200 / 201 / 204 | OK / Created / No content | Success |
| 400 | Bad request | Malformed input, failed validation |
| 401 | Unauthenticated | Missing or invalid credentials |
| 403 | Forbidden | Authenticated, but not allowed |
| 404 | Not found | Resource doesn't exist (or, to avoid leaking existence, the caller can't see it) |
| 409 | Conflict | State conflict: sold out, already cancelled, version mismatch |
| 422 | Unprocessable | Well-formed but semantically invalid (some APIs use 400 for this) |
| 429 | Too many requests | Rate limited; include `Retry-After` |
| 500 | Internal error | Server bug; never intentional |
| 503 | Unavailable | Temporarily overloaded or down; retry later |

**4xx means the client should change something before retrying. 5xx means the server failed, and a retry might succeed.** Getting this wrong breaks clients' retry logic. For example, returning 500 for "sold out" makes clients retry forever.

### 3. Error contracts

Errors need a consistent, machine-readable format, meaning a program can read it without guessing at English sentences. A common shape (based on RFC 9457, "Problem Details"; an RFC is a numbered public standards document) uses JSON (a text format of named fields, such as `{"qty": 2}`):

```json
HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{
  "type": "https://api.example.com/errors/sold-out",
  "title": "Not enough seats available",
  "status": 409,
  "detail": "Requested 4 seats; 2 remain.",
  "code": "SOLD_OUT",
  "remaining": 2,
  "request_id": "req_8f3a..."
}
```

- Clients branch on the stable `code`, not on human-readable text.
- Include a `request_id` (a unique label for this one request) so support and logs can be correlated (Module 19).
- **Never leak internals:** no stack traces (the printed list of function calls leading to a crash), SQL, or file paths in error bodies (Module 18).

### 4. Idempotency and retries

Networks fail in an ambiguous way: if a client sends `POST /bookings` and the connection drops, the client **can't tell** whether the server processed the request. Retrying might double-book; not retrying might lose the booking.

(An operation is **idempotent** if doing it several times has the same effect as doing it once.) The standard fix is an **idempotency key**: the client generates a unique key per logical operation and sends it in a header. The server stores the key with the result and returns the saved result for any repeat.

```http
POST /v1/events/7/bookings
Idempotency-Key: 3f6c1e1a-9a4b-4f0e-9d41-2b7e5c0a1d22
Content-Type: application/json

{"qty": 2}
```

Server-side design, as a database table (`PRIMARY KEY` means no two rows may share that combination of values, and the database enforces it; Module 15):

```sql
CREATE TABLE idempotency_keys (
    user_id       BIGINT      NOT NULL,
    key           TEXT        NOT NULL,
    request_hash  TEXT        NOT NULL,   -- detect same key reused with a different body
    status        TEXT        NOT NULL,   -- 'in_progress' | 'completed'
    response_code INTEGER,
    response_body JSONB,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, key)
);
```

1. Try to insert `(user_id, key, request_hash, 'in_progress')`. The primary key makes this atomic.
2. If the insert succeeds, perform the operation, ideally **in the same database transaction** (a group of changes that all succeed or all fail together) as the booking, then store the response and mark it completed.
3. If the key already exists:
   - completed with the same `request_hash` → return the stored response.
   - same key with a *different* body → return `422` (the client has a bug).
   - still in progress → return `409`, telling the client to retry later.
4. Expire keys after a window (for example, 24 hours).

The idempotency key is scoped per user, so one user's key can't collide with or reveal another user's result. When calling downstream services (a payment provider), **pass an idempotency key to them too**, derived from your own, so your retries are also safe.

Clients should retry only operations that are safe to retry, using **exponential backoff with jitter** (waiting longer after each failure, with a random bit added to the wait; Module 19), and only on errors where retrying might help (timeouts, 429, 503).

### 5. Collections: pagination, filtering, sorting

Never return unbounded lists (lists with no size limit). **Pagination** means returning a long list in small pages. Two styles:

| Style | Request | Pros | Cons |
|---|---|---|---|
| **Offset** | `?limit=20&offset=40` | Simple; can jump to page N | Slow for deep offsets (the DB still scans skipped rows); items shift if data changes between requests |
| **Cursor (keyset)** | `?limit=20&cursor=eyJzdGFydHNfYXQiOi4uLn0` | Fast at any depth; stable under inserts | Can't jump to page N |

Cursor pagination uses the last item's sort key: `WHERE (starts_at, id) > (:last_starts_at, :last_id) ORDER BY starts_at, id LIMIT 20`. The tiebreaker (`id`) is essential: without it, rows with equal `starts_at` can be skipped or repeated. Make the cursor **opaque** (base64-encoded, a way of turning data into plain text characters that looks like gibberish) so clients don't depend on its structure.

Also specify: a default and maximum `limit`; a documented default sort order (Hyrum's Law will make it a contract anyway); and allowed filter fields, so clients can't filter on unindexed columns (columns with no database index, a lookup structure that makes searching fast; without one, the database must scan every row).

### 6. Versioning and compatibility

Classify every change:

| Backward compatible (usually safe) | Breaking |
|---|---|
| Adding an optional request field | Removing or renaming a field |
| Adding a response field | Changing a field's type or meaning |
| Adding a new endpoint | Making an optional field required |
| Adding a new enum value *if clients are told to tolerate unknown values* | Changing status codes or error codes |
| Relaxing a validation rule | Tightening a validation rule |
| | Changing default behavior (sort order, page size) |

**Robustness principle for clients:** ignore unknown fields, and handle unknown enum values (fields restricted to a fixed set of allowed values, such as `"held"` or `"cancelled"`) gracefully. Document this expectation so the compatible changes above really are compatible.

Versioning strategies:

- **URL versioning** (`/v1/...`, `/v2/...`): explicit and easy to route. The most common choice for public APIs.
- **Header or media-type versioning** (`Accept: application/vnd.example.v2+json`): cleaner URLs, but less visible.
- **Date-based versions** (`API-Version: 2025-06-01`): clients pin a date, and the server transforms responses for older versions. (In the header examples, a *header* is a labeled line of metadata attached to a request or response.)

Whatever the scheme, the hard part is **deprecation**: announce the change, add `Deprecation` and `Sunset` headers (standard headers that tell clients "this is going away" and "on this date"), measure who still calls the old version, contact them, and only then remove it. Within one version, make only compatible changes.

Internal APIs evolve the same way, through **expand/contract** (as with schema migrations in Module 15): add the new field, migrate callers, then remove the old one.

### 7. Specifying the contract: OpenAPI

**OpenAPI** is the standard machine-readable format for HTTP API contracts, written in YAML (a text format that uses indentation, like JSON without the braces) or JSON. It enables documentation, client generation, request validation, and contract tests from a single source of truth. In the example below, `$ref` means "reuse the definition named here", and `additionalProperties: false` means "reject any field not listed."

```yaml
openapi: 3.1.0
info: {title: Ticketing API, version: 1.0.0}
paths:
  /v1/events/{event_id}/bookings:
    post:
      operationId: createBooking
      parameters:
        - {name: event_id, in: path, required: true, schema: {type: integer}}
        - {name: Idempotency-Key, in: header, required: true, schema: {type: string, maxLength: 64}}
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [qty]
              additionalProperties: false
              properties:
                qty: {type: integer, minimum: 1, maximum: 10}
      responses:
        "201":
          description: Booking created (seats held)
          content:
            application/json:
              schema: {$ref: "#/components/schemas/Booking"}
        "409":
          description: Sold out, or idempotency key in progress
          content:
            application/problem+json:
              schema: {$ref: "#/components/schemas/Problem"}
        "422": {description: Idempotency key reused with a different request}
        "429": {description: Rate limited}
```

**Spec-first workflow with AI:** write or review the OpenAPI spec yourself, then give it to the AI as the implementation target. Frameworks like FastAPI (a Python library for building web APIs) generate a spec *from* code. That's useful too, but then review the generated spec as the contract, because it shows exactly what you're promising.

### 8. Contract testing

A **contract test** checks that the real service behaves as the spec promises.

- **Schema validation tests:** call each endpoint and validate responses against the spec. Property-based tools (which generate many varied inputs automatically instead of a few hand-written ones; Module 05) like [Schemathesis](https://schemathesis.readthedocs.io/) generate many requests from an OpenAPI spec and report responses that violate it, including 500s on unexpected input.
- **Behavioral tests:** idempotency (same key twice → one booking, same response), pagination (walking all pages yields every item exactly once, even with concurrent inserts), and error codes (sold out → 409 with code `SOLD_OUT`).
- **Consumer-driven contract tests** (for example, Pact): each client records the requests and response fields it relies on, and the provider's CI (continuous integration: a server that automatically builds and tests every change; Module 21) verifies it still satisfies them. This catches breaking changes before deploy (Module 21).
- **Compatibility checks:** tools such as `oasdiff` compare two OpenAPI versions and flag breaking changes in CI.

### 9. Beyond REST

| Style | Shape | Good for | Watch out for |
|---|---|---|---|
| **REST/JSON** | Resources over HTTP | Public APIs, broad client compatibility | Over- and under-fetching (getting more or less data than needed); loose typing (no strict declared data types) |
| **gRPC** | Typed RPC (remote procedure call: calling a function that runs on another machine) over HTTP/2 (a faster version of HTTP), Protocol Buffers (a compact binary data format) | Internal service-to-service calls; streaming; strict schemas | Harder for browsers to call directly; binary payloads are harder to inspect |
| **GraphQL** | Client specifies the fields it wants (one endpoint, a query language) | Many client types with different data needs | Expensive queries need limits; caching and authorization are per-field |
| **Events / messages** | Async (the sender doesn't wait for a reply) publish/subscribe (senders post messages to a topic; any interested receivers get them) | Decoupled reactions ("ticket purchased → send email") | Ordering, duplicates, and schema evolution (Module 24) |

Protobuf (Protocol Buffers) schemas have their own compatibility rules: never reuse a field number, and add new fields as optional. These are the same principles as Section 6, enforced by tooling.

## What we skip (and why)

- **REST doctrine debates** (HATEOAS, Richardson maturity levels). Few production APIs follow them strictly, and they rarely affect design quality.
- **SOAP/WSDL and XML-RPC.** Legacy; you'll recognize them if you meet them.
- **Hand-writing request handlers (the functions that answer each endpoint) and serializers (code that converts objects to JSON).** Frameworks and AI generate these. Your job is the contract and its tests.
- **Building a GraphQL server or gRPC toolchain in depth.** We cover when to choose them and their pitfalls.

## How AI gets this wrong

| Failure mode | What it looks like | How to detect / prevent |
|---|---|---|
| **Non-idempotent creates** | `POST /bookings` with no idempotency handling; retries create duplicates | Require idempotency keys in the spec; test "same request twice" |
| **Wrong status codes** | 200 with `{"error": ...}`; 500 for validation failures; 404 for "forbidden" inconsistently | Spec every error; contract tests check codes |
| **Unbounded lists** | `GET /events` returns everything | Require `limit` with a maximum; review every collection endpoint |
| **Offset pagination without a stable sort** | Items duplicated or skipped across pages | Require a tiebreaker; test page-walking with concurrent inserts |
| **Leaking internals** | ORM (a library mapping database rows to code objects) models serialized (converted to JSON) directly (exposing `password_hash` and internal IDs); stack traces in errors | Separate response schemas from DB models; `additionalProperties: false` on inputs |
| **Mass assignment** (a client sets fields it should not control) | `PATCH` accepts any field, including `role` or `price` | Allowlist updatable fields explicitly (Module 18) |
| **Silent breaking changes** | A "cleanup" renames `starts_at` to `start_time` | Run a spec diff in CI; review response schema changes as contract changes |
| **Inconsistent conventions** | `camelCase` in one endpoint, `snake_case` in another; mixed error shapes | API style guide in context; linting the spec (automatic style checking, e.g., Spectral) |
| **Unsafe `GET`s** | `GET /bookings/{id}/cancel` | Review every `GET` for side effects |

## Labs (open-source LLM)

### Lab 16.1: Spec first, then implement

- **Goal:** Write the P2 API contract and have an AI implement it.
- **Setup:** A 14B+ model (a model with 14 billion parameters; bigger models handle long files better) if possible (OpenAPI files are long), Aider, FastAPI (or your P2 framework).
- **Steps:**
  1. Write an OpenAPI 3.1 spec for P2's core operations: list events (cursor-paginated), get an event, create a booking (with `Idempotency-Key`), get a booking, cancel a booking. Define a `Problem` error schema and list every error response.
  2. Ask the model to review your spec: *"List ambiguities, missing error cases, and inconsistencies in this OpenAPI spec."* Accept or reject each suggestion, with a reason.
  3. Have the agent implement the endpoints against the spec, in your P2 repo.
  4. Run Schemathesis against the running service (`schemathesis run http://127.0.0.1:8000/openapi.json` tells the tool to fetch the spec from your locally running server, where `127.0.0.1` means "this computer" and `8000` is the port, or point it at your spec file). Record every violation found and fix them.
- **Deliverable:** The spec, the review decisions, and the Schemathesis results before and after fixes.

### Lab 16.2: Make bookings idempotent

- **Goal:** Implement and prove idempotency under retries.
- **Steps:**
  1. Write tests first: (a) the same key and body twice → one booking, identical responses; (b) the same key with a different body → 422; (c) two *concurrent* (simultaneous) requests with the same key → exactly one booking; (d) different users using the same key value → independent bookings.
  2. Ask the agent to implement idempotency keys using the table design from Section 4.
  3. Review the implementation specifically for: is the key insert atomic? Is the booking created in the same transaction as the key record? What happens if the process crashes between creating the booking and storing the response?
  4. Simulate a dropped response: add a test-only fault that raises an error after commit but before the response is sent, then retry from the client.
- **Deliverable:** Tests, implementation diff, and a written analysis of the crash-window question in step 3.

### Lab 16.3: Breaking or not?

- **Goal:** Build judgment about compatibility.
- **Steps:**
  1. Your instructor provides 12 proposed changes to the P2 API. For each, classify it as compatible or breaking, without AI.
  2. Ask the model to classify the same list. Compare results; for disagreements, find out who is right by checking against client behavior.
  3. Run `oasdiff breaking` (a command that compares two spec files and lists breaking changes) between your spec and a modified version that contains three of the changes. Did the tool agree with you?
  4. For one breaking change you actually want, write a migration plan: new version or expand/contract, deprecation headers, and a timeline.
- **Deliverable:** The classification table (yours, the model's, and the tool's) and the migration plan.

## Review checklist

- [ ] Is every operation's input, output, and error set specified, ideally in OpenAPI?
- [ ] Do methods match semantics? (No side effects on `GET`; `PUT`/`DELETE` idempotent.)
- [ ] Do status codes distinguish client errors from server errors correctly?
- [ ] Is the error format consistent, machine-readable, and free of internal details?
- [ ] Are non-idempotent operations (creates, payments) protected by idempotency keys, and are downstream calls idempotent too?
- [ ] Are all collections paginated with a maximum page size and a stable, documented sort?
- [ ] Are request bodies validated strictly, with updatable fields allowlisted?
- [ ] Are response schemas decoupled from database models?
- [ ] Is this change backward compatible? If not, is there a versioning and deprecation plan?
- [ ] Do contract tests run in CI?

## Exercises

1. **Design the endpoints.** For a library-lending system (books, copies, loans, holds), list endpoints with methods, paths, success codes, and three error cases each.
2. **Status codes.** For ten described situations (expired token, sold out, malformed JSON, database down, unknown event ID, user tries to cancel someone else's booking, and so on), choose the status code and justify it.
3. **Idempotent or not?** Classify eight operations as idempotent or not as described, and say how you'd make each non-idempotent one safe to retry.
4. **Pagination bug.** Given an offset-paginated endpoint sorted by `created_at` only, construct a sequence of inserts and page requests where a client sees one item twice and misses another.
5. **Compatibility.** Classify ten API changes as compatible or breaking, stating any assumptions about client behavior.
6. **Error contract.** Rewrite three inconsistent AI-generated error responses into one consistent problem-details format.
7. **Hyrum's Law.** List five undocumented behaviors of a typical list endpoint that clients might come to depend on.
8. ★ **The crash window.** In an idempotency-key implementation where the booking is committed in one transaction and the stored response in another, describe a crash scenario that leads to a duplicate booking, and fix the design.
9. ★ **Choose the style.** For three systems (a public weather API, an internal pricing service called 50,000 times per second, and a mobile app with many screen-specific data needs), choose REST, gRPC, or GraphQL and justify your choice.

## Key takeaways

- An API is a promise that outlives its author. Specify inputs, outputs, errors, and semantics deliberately.
- Status codes and error formats are part of the contract. Clients' retry logic depends on them.
- Networks are ambiguous, so non-idempotent operations need idempotency keys, all the way downstream.
- Paginate every collection with a stable sort. Prefer cursors at scale.
- Know which changes break clients. Evolve within a version through compatible changes, and deprecate deliberately.
- Write the spec first, have the AI implement it, and let contract tests verify the result.

## Further reading

- JJ Geewax, *API Design Patterns* (2021). Pagination, long-running operations, versioning, idempotency.
- Google, [API Improvement Proposals (AIP)](https://google.aip.dev/). Practical, opinionated API design guidance.
- [OpenAPI Specification](https://spec.openapis.org/oas/latest.html) and [RFC 9457: Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457).
- Stripe Engineering, ["Designing robust and predictable APIs with idempotency"](https://stripe.com/blog/idempotency).
- [Hyrum's Law](https://www.hyrumslaw.com/), and *Software Engineering at Google* (Winters, Manshreck, Wright, 2020), Chapter 1.
