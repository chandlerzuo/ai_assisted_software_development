# Module 14: Object-Oriented & Functional Design

> **Slides:** [lecture deck](../../slides/14-object-oriented-and-functional-design/index.html), with animated visualizations and demos
> **Replaces / compresses:** a traditional object-oriented design course (OOP, UML class diagrams, the "Gang of Four" design patterns), the OOP portion of CS2, and the practical parts of a programming-paradigms course.
> **Time:** ~1 week (2 lectures, 1 lab, 6–8 hours independent work)
> **Prerequisites:** 01 Reading programs, 05 Testing fundamentals, 13 Code quality & modularity.

## Why this matters

When you delegate implementation to an AI, the most valuable thing you can give it is a **design**: the **types** (kinds of values, such as a number or an `Event`), the **interfaces** (the agreed operations one part offers to others), and the rules about who owns what. Get the design right and a modest model fills in the implementation reliably, because each piece is small and well defined. Get it wrong and even a strong model produces a tangle, because there is no structure to fill in.

**Key terms.** A **class** is a blueprint for objects: it declares what data they hold and what operations they support. An **object** (or *instance*) is one thing built from a class. A **method** is a function that belongs to a class. **State** is the data an object currently holds. **Concurrently** means overlapping in time (Module 11). **Side effect**: any visible change outside a function's return value, such as writing a file or sending a message.

This module teaches the design vocabulary that real codebases use: objects that protect their own invariants, interfaces that let you swap implementations, composition over inheritance, and a handful of functional ideas (pure functions, immutability) that make code dramatically easier to test and reason about. You'll practice **designing interfaces first and delegating implementation second**, which is the core workflow of AI-assisted engineering.

## Learning objectives

After this module, students can:

- **Explain** encapsulation, invariants, interfaces, polymorphism, composition, and inheritance, with examples of each.
- **Design** a class that protects its invariants, so invalid states cannot be constructed.
- **Choose** between inheritance and composition, and justify the choice.
- **Apply** the SOLID principles as review questions rather than as rules to recite.
- **Recognize** five patterns common in real code (strategy, adapter, factory, observer, repository/dependency injection) and know when *not* to use them.
- **Separate** pure business logic from side effects ("functional core, imperative shell") to make code testable.
- **Write** an interface-first specification and delegate its implementation to an AI.

## Core concepts

### 1. Objects: data plus the rules that protect it

An **object** bundles data (state) with the operations allowed on it (methods), like a bank account that holds a balance and offers only deposit and withdraw. Its main purpose is not code organization. It is **protecting invariants**: conditions that must always be true (like "a bank balance is never negative").

For a ticketed event, an invariant is `0 <= seats_sold <= capacity`. Compare two designs:

In Design A, the data is a **dictionary** (a Python collection of named values). In Design B, `class` defines the blueprint, `__init__` is the **constructor** (the method that runs when an object is created), `self` means "this object", `raise` signals an error, and `@property` lets `seats_remaining` be read like a plain field.

```python
# Design A: a bag of data. Anyone can break the invariant.
event = {"capacity": 100, "seats_sold": 0}
event["seats_sold"] += 150          # nothing stops this
```

```python
# Design B: the object enforces the invariant.
class Event:
    def __init__(self, event_id: str, capacity: int):
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        self._id = event_id
        self._capacity = capacity
        self._seats_sold = 0

    @property
    def seats_remaining(self) -> int:
        return self._capacity - self._seats_sold

    def sell(self, qty: int) -> None:
        if qty <= 0:
            raise ValueError("qty must be positive")
        if qty > self.seats_remaining:
            raise SoldOut(self._id, requested=qty, remaining=self.seats_remaining)
        self._seats_sold += qty
```

In Design B, there is exactly one place where seats change, and it checks the rule. This is **encapsulation**: the internals (`_seats_sold`) are private by convention (Python's leading underscore), and the public interface (`sell`, `seats_remaining`) only allows valid transitions.

**Make invalid states unrepresentable.** If a ticket can be `held`, `paid`, or `refunded`, use an **enum** (a type with a fixed list of allowed values) rather than a free-form string, so `"payed"` is impossible. If a hold must have an expiry time, make it a required constructor argument (an input that must be supplied when creating the object) rather than something you set later.

> Note: an object in memory protects invariants only within one process (one running program, Module 10). In P2, many requests run concurrently against a shared database (a program that stores data permanently, Module 15), so the database must enforce `seats_sold <= capacity` too (Modules 11 and 15). Defense in depth (several independent layers of protection).

### 2. Value objects vs. entities

- **Entities** have identity that persists over time: a `User`, an `Order`. Two users with the same name are still different users.
- **Value objects** are defined entirely by their values and should be **immutable** (unchangeable once created): `Money(1500, "USD")`, `DateRange(start, end)`, `EmailAddress("a@b.com")`.

Value objects are a cure for *primitive obsession* (Module 13). A `Money` type can refuse to add USD to EUR, store cents as integers, and validate on construction. In Python, a **dataclass** is a class that mostly just holds fields, and `frozen=True` makes it immutable. `__post_init__` runs a check right after creation, and `__add__` defines what `+` means for `Money`:

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Money:
    cents: int
    currency: str

    def __post_init__(self):
        if self.cents < 0:
            raise ValueError("negative money")

    def __add__(self, other: "Money") -> "Money":
        if other.currency != self.currency:
            raise ValueError("currency mismatch")
        return Money(self.cents + other.cents, self.currency)
```

### 3. Interfaces and polymorphism

An **interface** is a contract: a set of operations with defined behavior, independent of implementation. **Polymorphism** ("many forms") means code written against the interface works with any implementation: a plug that fits any socket with the same shape.

In Python, a `Protocol` is a way to write an interface down: it lists method names and signatures without implementing them (`...` means "body omitted"). A **fake** is a simple stand-in implementation used in tests, and an **idempotency key** is a unique ID that lets a server recognize a repeated request and avoid charging twice (Module 12).

```python
from typing import Protocol

class PaymentGateway(Protocol):
    def charge(self, customer_id: str, amount: Money, idempotency_key: str) -> "ChargeResult": ...
    def refund(self, charge_id: str, amount: Money) -> "RefundResult": ...

class StripeGateway:          # real implementation
    def charge(self, customer_id, amount, idempotency_key): ...
    def refund(self, charge_id, amount): ...

class FakeGateway:            # for tests: records calls, never touches the network (the internet, Module 12)
    def __init__(self):
        self.charges = []
    def charge(self, customer_id, amount, idempotency_key):
        self.charges.append((customer_id, amount, idempotency_key))
        return ChargeResult(ok=True, charge_id=f"fake-{len(self.charges)}")
    def refund(self, charge_id, amount):
        return RefundResult(ok=True)
```

The booking code depends only on `PaymentGateway`. In production, it gets `StripeGateway`; in tests, `FakeGateway`. This is the single most important design move for testability.

Replacing conditionals with polymorphism is a related refactoring. A long `if kind == "student": ... elif kind == "senior": ... elif ...` pricing chain can become a set of `PricingRule` objects, or, often simpler, a lookup table (a dictionary from kind to rule). Prefer the simplest form that works.

### 4. Composition over inheritance

**Inheritance** ("a `VIPTicket` *is a* `Ticket`") lets a subclass (a class built on another, its **parent** or base class) reuse and override (replace) the parent's behavior. **Composition** ("a `Ticket` *has a* `PricingRule`") builds behavior by combining objects, like building with Lego bricks instead of carving variants from one block.

Inheritance looks economical but couples the subclass to the parent's internals, so changing the parent can silently break every child (the *fragile base class* problem). Deep hierarchies (`Ticket → PaidTicket → DiscountedPaidTicket → StudentDiscountedPaidTicket`) explode combinatorially (the number of classes multiplies with each new option): what about a student VIP ticket?

```python
# Composition: combine independent pieces instead of multiplying subclasses
@dataclass(frozen=True)
class Ticket:
    seat: Seat
    tier: Tier                  # GENERAL, VIP
    pricing: PricingRule        # StandardPricing, StudentDiscount, ...
```

Rules of thumb:

- Use inheritance for genuine "is-a" relationships with a stable parent, ideally only one level deep, and mostly to implement an interface.
- Use composition for everything else.
- Check the **Liskov substitution** test: anywhere the code expects the parent, can you pass the child without surprising behavior? A `ReadOnlyList` that subclasses `List` and throws an error on `append` fails it.

### 5. SOLID as review questions

SOLID is five principles from object-oriented design (OOP, designing programs around objects). Treat them as questions to ask in review, not commandments.

| Principle | Review question | Smell when violated |
|---|---|---|
| **S**ingle responsibility | Does this class have one reason to change? | `BookingService` also sends emails and formats PDFs |
| **O**pen/closed | Can I add a new variant without editing existing, tested code? | Adding a pricing tier means editing a 10-branch `if` in five places |
| **L**iskov substitution | Can every subclass stand in for its parent without surprises? | Subclass throws "not supported" for an inherited method |
| **I**nterface segregation | Do clients depend only on the methods they use? | A `Storage` interface with 30 methods, and every fake must implement all of them |
| **D**ependency inversion | Does high-level logic depend on abstractions (interfaces) rather than concrete infrastructure (real databases, services)? | `BookingService` constructs `psycopg.connect(...)` (a call that opens a connection to a database) directly inside its methods |

Over-applying SOLID is its own failure, producing one-method interfaces and layers of indirection for code that has exactly one implementation. Apply each principle when it reduces the cost of a change you actually expect.

### 6. Dependency injection

**Dependency injection** means passing an object its collaborators (the other objects it needs) instead of having it create them:

```python
# Hard to test: the service builds its own dependencies (`os.environ` reads settings from the program's environment variables)
class BookingService:
    def __init__(self):
        self.db = PostgresRepository(os.environ["DB_URL"])
        self.payments = StripeGateway(os.environ["STRIPE_KEY"])

# Testable: dependencies are injected
class BookingService:
    def __init__(self, repo: EventRepository, payments: PaymentGateway, clock: Clock):
        self.repo = repo
        self.payments = payments
        self.clock = clock
```

Note the `clock`. Anything nondeterministic (time, randomness, UUIDs (universally unique random IDs), the network) should be injectable so tests can control it. "The test fails on the last day of the month" is almost always an un-injected clock.

You don't need a DI (dependency injection) framework (a library that wires objects together automatically). Constructor parameters plus one place at startup that wires everything together (the *composition root*) is enough for most services.

### 7. Five patterns worth recognizing

You'll see these in nearly every real codebase. Recognize them, know their purpose, and know when they're overkill.

| Pattern | Purpose | Example | Overkill when… |
|---|---|---|---|
| **Strategy** | Swap an algorithm at runtime | Pricing rules, retry policies | There's only one strategy |
| **Adapter** | Wrap a third-party API behind your own interface | `StripeGateway` implements `PaymentGateway` | Never, at external boundaries; it's almost always worth it there |
| **Factory** | Centralize complex construction | Building a configured HTTP client | Construction is one line |
| **Observer / events** | Let parts react to changes without coupling | `TicketPurchased` event triggers email and analytics | Only one listener, synchronous, and unlikely to grow |
| **Repository** | Hide persistence behind a collection-like interface | `EventRepository.get(id)`, `.save(event)` | A tiny script that queries once |

The remaining classic patterns (visitor, flyweight, memento, and so on) are worth looking up when you meet them, not memorizing in advance.

### 8. Functional ideas that pay off everywhere

You don't need a functional language to benefit from these:

- **Pure functions:** (like a math function) output depends only on inputs, with no side effects. `price(ticket, rules) -> Money` is pure. `charge_card(...)` is not. Pure functions are trivial to test (no setup, no mocks), safe to call concurrently, and easy for an AI to generate correctly from a spec.
- **Immutability:** values that never change after creation. They eliminate whole classes of bugs, such as "who modified this list?", and make concurrency safer (Module 11).
- **Higher-order functions:** functions that take or return other functions: `map` (apply a function to every item), `filter` (keep items that pass a test), `sorted(key=...)` (sort by a computed value). Often clearer than loops for transformations.
- **Functional core, imperative shell:** put decisions in pure functions and push side effects (database, network, clock) to a thin outer layer.

In the example, `Reject` and `Accept` are small result types, and `...` stands for omitted code.

```python
# Functional core: pure, exhaustively testable
def decide_booking(event: EventSnapshot, request: BookingRequest, now: datetime) -> Decision:
    if now >= event.sales_close_at:
        return Reject("sales closed")
    if request.qty > event.seats_remaining:
        return Reject("sold out")
    return Accept(total=event.price * request.qty, hold_until=now + HOLD_DURATION)

# Imperative shell: thin, does I/O, covered by a few integration tests (tests that exercise real components together; Module 05)
def handle_booking(request, repo, payments, clock):
    snapshot = repo.load_event(request.event_id)
    decision = decide_booking(snapshot, request, clock.now())
    if isinstance(decision, Reject):
        return http_error(409, decision.reason)
    ...
```

This split is ideal for AI delegation: the core is specified by its inputs, outputs, and test cases; the shell is small enough to review line by line.

### 9. Designing interfaces first

The workflow you'll use in the lab and in P2:

1. **Identify the concepts** (nouns) and operations (verbs) from the requirements.
2. **Write the types and interfaces:** class names, method signatures with types, and a **docstring** (the explanatory text in triple quotes under a function's signature) for each method stating **preconditions** (what must be true before the call), **postconditions** (what is guaranteed after), and errors raised.
3. **Write tests against the interfaces,** or at least list the test cases.
4. **Delegate implementation** of one interface at a time, with the interface, docstrings, and tests in context.
5. **Review** that the implementation honors the contract and doesn't widen the interface.

A short design sketch can use a Mermaid class diagram (Mermaid draws diagrams from plain text; each box is a class, each arrow "uses"). Keep it to the boxes and arrows that matter; full UML is rarely worth it.

```mermaid
classDiagram
    class BookingService {
      +book(user_id, event_id, qty, idem_key) Booking
      +cancel(booking_id) Refund
    }
    class EventRepository {
      <<interface>>
      +get(event_id) Event
      +reserve_seats(event_id, qty) bool
    }
    class PaymentGateway {
      <<interface>>
      +charge(customer, amount, key) ChargeResult
    }
    BookingService --> EventRepository
    BookingService --> PaymentGateway
```

## What we skip (and why)

- **Full UML** (Unified Modeling Language, a standard diagram notation) (sequence, activity, state, and deployment diagram notation in detail). Teams use lightweight sketches. A simple class or sequence diagram covers almost every real need.
- **The full Gang of Four catalog.** Five patterns cover most of what you'll read. Look the rest up on demand.
- **Multiple inheritance (one class with several parents), mixin hierarchies, and metaclasses.** Rare in application code and a frequent source of confusion.
- **Hand-writing boilerplate** (getters/setters, constructors, `__eq__`/`__hash__`). Dataclasses, records, and AI handle it (getters/setters are methods that merely read or write a field).
- **Pure functional programming theory** (monads, category theory). We take the practical ideas (purity, immutability, composition) and leave the theory to electives.

## How AI gets this wrong

| Failure mode | What it looks like | How to detect / prevent |
|---|---|---|
| **Anemic models** | Classes with public fields and no behavior; all rules live in "service" functions, so invariants are checked inconsistently or not at all | Ask "where is the invariant enforced? Can I bypass it?" |
| **Pattern overuse** | `AbstractPricingStrategyFactoryProvider` for two pricing rules | Count implementations and callers; demand the simplest design |
| **Inheritance by default** | Deep hierarchies where composition fits; subclasses that override everything | Apply Liskov; ask "what if a ticket is both VIP and student?" |
| **Hidden dependencies** | `datetime.now()`, `random`, `os.environ`, or a global DB client called inside business logic | Grep for them; require injection of clock, randomness, and I/O |
| **Interface drift** | The implementation adds parameters, changes return types, or raises undocumented exceptions | Diff the implemented signatures against your spec; use a type checker |
| **Mutable shared defaults** | `def add(item, items=[])` (the one list is created once and shared by every call), or returning internal lists that callers then mutate | Know the Python pitfall; return copies or immutable types |
| **Mocks everywhere** (a mock is a test stand-in that records how it was called) | Tests mock every collaborator, so they test the mocks rather than behavior | Prefer fakes and pure functions; mock only at external boundaries (Module 05) |

## Labs (open-source LLM)

### Lab 14.1: Interface first, then delegate

- **Goal:** Experience how much a precise interface improves AI implementation quality.
- **Setup:** A 7B–14B model, Aider (a terminal AI coding assistant).
- **Steps:**
  1. **Baseline.** Prompt: *"Write a Python module for a seat-hold system for an event: users can hold seats for 10 minutes, then pay or let the hold expire."* Save the output on a git branch (a separate line of work; Toolkit T1).
  2. **Design it yourself.** Without AI, write `holds.py` containing only types and signatures with docstrings: a `Hold` value object, a `HoldStatus` enum, a `Clock` protocol, and a `HoldManager` class with `place_hold`, `confirm`, `release_expired`, and `seats_available`. State the invariants in docstrings (for example, "held + sold seats never exceed capacity").
  3. Write at least 8 test cases as pytest functions (they will fail for now), including expiry exactly at 10:00, double-confirm, confirming an expired hold, and capacity edge cases. Use a fake clock (a test object whose time you set by hand). **pytest** is Python's testing tool: functions named `test_...` are run automatically.
  4. Prompt: *"Implement the methods in holds.py so that all tests in test_holds.py pass. Do not change any signatures or tests."*
  5. Run the tests. Review the implementation against your invariants.
- **What to look for:** Compare the baseline and interface-first versions. Did the baseline call `datetime.now()` directly (making it untestable)? Handle the expiry boundary? Use strings for status? Did the second version try to edit your tests or signatures?
- **Deliverable:** Your interface file, tests, both implementations, and a comparison table (testability, invariant enforcement, edge cases handled, lines of code).

### Lab 14.2: Composition vs. inheritance

- **Goal:** See the combinatorial explosion of inheritance and fix it with composition.
- **Steps:**
  1. Prompt a small model: *"Design Python classes for event tickets: general, VIP, student-discounted, and early-bird tickets."* Most models produce an inheritance hierarchy.
  2. Add a requirement: *"Now support a student who buys an early-bird VIP ticket."* Observe what happens to the hierarchy.
  3. Ask: *"Redesign using composition: a Ticket has a Tier and a list of Discount rules. Discounts must be applied in a well-defined order."* Review the redesign.
  4. Write three property-based (checking a rule over many generated inputs) or table-driven (one test run over a table of inputs and expected outputs) tests checking that discount order is deterministic and that the price never goes negative.
- **Deliverable:** Both designs, a short argument for which is better and why, and your tests.

### Lab 14.3: Functional core for P2

- **Goal:** Extract P2's booking decisions into a pure, exhaustively tested core.
- **Steps:**
  1. In your P2 repo (the Project 2 code repository), find the booking handler. Mark every line that does I/O (database, network, clock, random).
  2. Write the signature of a pure `decide_booking(...)` function that takes everything it needs as arguments and returns a decision.
  3. Have the agent extract the logic into it, without changing behavior, and write table-driven tests covering at least 10 cases.
  4. Confirm the handler is now a thin shell. Run your existing P2 integration tests.
- **Deliverable:** The diff, the test table, and a note on which bugs (if any) you found while writing the cases.

## Review checklist

- [ ] What invariants does this type have, and can any code path bypass them?
- [ ] Are invalid states representable? (Free-form strings for statuses, optional fields that are actually required.)
- [ ] Are money, IDs, and time represented by dedicated types rather than bare primitives?
- [ ] Is inheritance used for a genuine, shallow "is-a"? Would composition be simpler?
- [ ] Does any subclass break the parent's contract?
- [ ] Are clock, randomness, configuration, and I/O injected rather than reached for directly?
- [ ] Is each abstraction or pattern justified by a real, current need?
- [ ] Is decision logic separated from side effects so it can be tested without mocks?
- [ ] Does the implementation match the specified interface exactly (signatures, return types, documented errors)?

## Exercises

1. **Invariants.** For a `BankAccount`, a `Hold`, and a `DateRange`, list each type's invariants and say which method(s) must check each one.
2. **Unrepresentable states.** A booking has fields `status: str`, `paid_at: datetime | None`, and `refunded_at: datetime | None`. List three invalid combinations this allows. Redesign the type so they're impossible.
3. **Liskov.** `Square` subclasses `Rectangle` and overrides `set_width` to also set height. Write a short function, valid for any `Rectangle`, that misbehaves when given a `Square`.
4. **SOLID audit.** Given a 120-line `OrderManager` class, identify which SOLID questions it fails and propose a split into smaller classes.
5. **Pattern match.** For six short code excerpts, name the pattern (strategy, adapter, factory, observer, repository, or none) and say whether it's justified.
6. **Pure or not?** Classify ten functions as pure or impure. For each impure one, name the side effect or hidden input.
7. **Injection.** Rewrite a provided class that calls `datetime.now()` and `uuid4()` internally so its behavior is deterministic in tests.
8. ★ **Interface design.** Design (signatures and docstrings only) a `WaitlistService` for sold-out events: join, leave, promote the next person when a seat frees up, and expire promotions not accepted within 15 minutes. Then list 10 test cases.
9. ★ **Review an AI design.** Given an AI-produced class diagram with seven classes for a library-lending system, identify over-engineering and missing invariants, and propose a simpler design.

## Key takeaways

- Objects exist to protect invariants. Make invalid states impossible to construct.
- Depend on interfaces at boundaries, and inject collaborators, including the clock.
- Prefer composition. Use inheritance sparingly, shallowly, and in a way that passes the Liskov test.
- SOLID and design patterns are tools for reducing the cost of expected change. Over-applied, they add cost.
- A pure functional core with a thin imperative shell is the easiest code to test and the easiest to delegate.
- Design the interfaces and tests yourself, then delegate the implementation.

## Further reading

- Eric Freeman and Elisabeth Robson, *Head First Design Patterns*, 2nd ed. (2020). Approachable introduction to the patterns that matter.
- Gary Bernhardt, "Boundaries" (talk, 2012) and "Functional Core, Imperative Shell" (Destroy All Software screencast).
- Scott Wlaschin, *Domain Modeling Made Functional* (2018). "Make illegal states unrepresentable," applied.
- Sandi Metz, *Practical Object-Oriented Design* (POODR), 2nd ed. (2018). Composition, dependencies, and cost of change.
- Python documentation: [`dataclasses`](https://docs.python.org/3/library/dataclasses.html), [`typing.Protocol`](https://docs.python.org/3/library/typing.html#typing.Protocol), [`enum`](https://docs.python.org/3/library/enum.html).
