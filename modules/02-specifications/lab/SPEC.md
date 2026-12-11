# Specification: `parse_duration`

## Purpose

Convert a compact human-written duration such as `1h30m` into a whole number of seconds. Used by a command-line timer (a program run from the terminal, `timer 1h30m`).

## Interface

```python
def parse_duration(text: str) -> int:
    """Return the duration described by `text`, in seconds."""
```

Put the function in a file named `duration.py`. (`text: str` means the input is text, and `-> int` means the function returns a whole number.)

## Rules

1. `text` consists of one or more **components**. Each component is a non-negative integer (one or more ASCII digits `0`–`9`) immediately followed by a unit letter.
2. Units are `h` (hours, 3600 s), `m` (minutes, 60 s), and `s` (seconds, 1 s). Only lowercase letters are accepted.
3. Components must appear in the order `h`, then `m`, then `s`. Each unit appears at most once. Any unit may be omitted, but at least one component must be present.
4. There is no upper limit on a component's value: `90m` is valid and means 5400 seconds.
5. Leading zeros are allowed: `05m` is 300 seconds. `0s` is valid and returns 0.
6. No other characters are allowed anywhere, including spaces, signs (`+`, `-`), decimal points, and unit names longer than one letter.
7. If `text` doesn't satisfy rules 1–6, raise `ValueError` (Python's built-in error for "right kind of value, but unacceptable") with a message that includes the original `text`.

## Examples

| Input | Result |
|---|---|
| `"45s"` | `45` |
| `"1h30m"` | `5400` |
| `"2h5s"` | `7205` |
| `"90m"` | `5400` |
| `"30m1h"` | `ValueError` (order) |
| `"1h 30m"` | `ValueError` (space) |
| `"1.5h"` | `ValueError` (decimal) |

## Non-goals

- Days, weeks, or milliseconds.
- Natural language like `"an hour and a half"`.
- Uppercase units.
