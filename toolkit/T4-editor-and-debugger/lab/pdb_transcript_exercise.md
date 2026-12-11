# Lab T4.4: pdb transcript exercise

Below is a **real** `pdb` session on [`invoice.py`](invoice.py) with every command the user typed replaced by `____`. The output each command produced is shown. Paths have been shortened to `/home/student/lab`.

Key terms: **pdb** is Python's built-in debugger; the `(Pdb)` prompt means it is waiting for a command. A **breakpoint** is a line where the program pauses. `<module>` and `build_invoice()` in the output name the code currently running (a **function** is a named, reusable group of instructions). An **object** is a value stored in memory; `is` asks whether two names point to the very same object (not just equal ones). `__defaults__` is where Python stores a function's default argument values.

Fill in each blank, then run `python3 -m pdb invoice.py` yourself and type your commands to check. More than one answer can be correct for some blanks.

```
> /home/student/lab/invoice.py(1)<module>()
-> """Print invoices for three customers.
(Pdb) ____ (1)
Breakpoint 1 at /home/student/lab/invoice.py:20
(Pdb) ____ (2)
> /home/student/lab/invoice.py(20)build_invoice()
-> tax = round(subtotal * TAX_RATE)
(Pdb) ____ (3)
Ana: total $13.61
> /home/student/lab/invoice.py(20)build_invoice()
-> tax = round(subtotal * TAX_RATE)
(Pdb) ____ (4)
'Bo'
(Pdb) ____ (5)
['stapler, 1, 1599']
(Pdb) ____ (6)
3
(Pdb) ____ (7)
[{'name': 'notebook', 'price_cents': 450, 'qty': 2},
 {'name': 'pen', 'price_cents': 120, 'qty': 3},
 {'name': 'stapler', 'price_cents': 1599, 'qty': 1}]
(Pdb) ____ (8)
([{'name': 'notebook', 'qty': 2, 'price_cents': 450}, {'name': 'pen', 'qty': 3, 'price_cents': 120}, {'name': 'stapler', 'qty': 1, 'price_cents': 1599}],)
(Pdb) ____ (9)
True
(Pdb) ____ (10)
```

Questions:

1. Why did blank (3) print Ana's total before stopping again?
2. Blank (7) and blank (8) show the same three items in a different key order. Why? (Hint: which command pretty-prints, and what does it do to dictionary keys?)
3. What does the output of blank (9) prove, in one sentence?
4. Which single command would have shown you the chain of calls that led to line 20?

<details>
<summary>Answers (try first)</summary>

1. `b 20`
2. `c`
3. `c`. Continuing ran the rest of Ana's call, including the `print` in `main`, until the breakpoint was hit again during Bo's call.
4. `p customer`
5. `p lines`
6. `p len(items)`
7. `pp items`. `pp` uses `pprint`, which sorts dictionary keys and wraps long lines; that's why the key order differs from (8).
8. `p build_invoice.__defaults__`
9. `p items is build_invoice.__defaults__[0]`. It proves `items` in Bo's call is the same list object as the function's default, the one Ana's call filled.
10. `q`

Question 4: `w` (where).
</details>
