# Answers to the tracing drills

Check these only after you've predicted *and* run each drill. For any drill you got wrong, write one sentence about which rule you misunderstood.

| Drill | Output | Concept |
|---|---|---|
| 1 | `10 7` | Assignment copies the *reference* to the value. Rebinding `x` to a new number doesn't affect `y`. Integers can't be changed in place. |
| 2 | `3.5 3 1 -4` | `/` always gives a float. `//` is *floor* division: it rounds toward negative infinity, so `-7 // 2` is `-4`, not `-3`. `%` is the remainder. |
| 3 | `10 4` | `range(1, 5)` is 1, 2, 3, 4 (the end is excluded). The loop variable still exists after the loop and keeps its last value. |
| 4 | `[1, 2, 3, 4] [1, 2, 3, 4] [1, 2, 3, 4, 5]` | `b = a` makes two names for the **same** list (aliasing). `a[:]` makes a **copy**. |
| 5 | `['x']` then `['x', 'y']` | A default argument value is created once, when the function is defined, so every call shares the same list. This is a classic bug. |
| 6 | `a a ana 6` | Indexing starts at 0; `-1` is the last item; slice `[1:4]` takes indexes 1, 2, 3. |
| 7 | `{'h': 1, 'e': 1, 'l': 2, 'o': 1}` | `dict.get(key, default)` returns the default when the key is missing. Dicts keep insertion order. |
| 8 | `120 1` | Recursion: `f(5) = 5·4·3·2·1`. The base case `n <= 1` also covers `f(0)`. |
| 9 | `6` | 10 → 5 → 16 → 8 → 4 → 2 → 1. Count the loop iterations, not the values. |
| 10 | `False True` | `0.1 + 0.2` is `0.30000000000000004` because computers store decimals approximately, in binary floating point (Module 09). Never compare floats with `==`. |
| 11 | `positive`, then `checked`, then `None` | `return` ends the function immediately. The `x > 10` branch can never run because any `x > 10` already matched `x > 0`. A function that reaches its end without `return` returns `None`. |
| 12 | `None [1, 2, 3] [3, 2, 1]` | `list.sort()` sorts in place and returns `None`. `sorted()` returns a new list. Mixing these up is a very common AI bug. |
