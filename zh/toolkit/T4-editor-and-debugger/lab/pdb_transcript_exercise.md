# 实验 T4.4:pdb 会话记录练习

下面是在 [`invoice.py`](invoice.py) 上的一次**真实** `pdb` 会话,用户键入的每条命令都被替换成了 `____`。每条命令产生的输出都已给出。路径已缩短为 `/home/student/lab`。

关键术语:**pdb** 是 Python 内置的调试器;出现 `(Pdb)` 提示符表示它在等待命令。**断点(breakpoint)** 是程序暂停的那一行。输出中的 `<module>` 和 `build_invoice()` 给出当前正在运行的代码的名称(**函数(function)** 是带名字、可重复使用的一组指令)。**对象(object)** 是存放在内存中的值;`is` 询问两个名字是否指向完全相同的对象(而不仅仅是相等的对象)。`__defaults__` 是 Python 存放函数默认实参值的地方。

填写每个空白,然后自己运行 `python3 -m pdb invoice.py` 并输入你的命令进行核对。有些空白可能有多个正确答案。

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

问题:

1. 为什么空白 (3) 在再次停下之前先打印了 Ana 的总额?
2. 空白 (7) 和空白 (8) 显示的是同样的三件商品,但键的顺序不同。为什么?(提示:哪条命令会美化打印,它对字典的键做了什么?)
3. 空白 (9) 的输出证明了什么?用一句话回答。
4. 哪一条命令本可以让你看到通向第 20 行的调用链?

<details>
<summary>答案(请先自己尝试)</summary>

1. `b 20`
2. `c`
3. `c`。继续运行会执行完 Ana 的调用的剩余部分,包括 `main` 中的 `print`,直到在 Bo 的调用期间再次命中断点。
4. `p customer`
5. `p lines`
6. `p len(items)`
7. `pp items`。`pp` 使用 `pprint`,它会对字典的键排序并折行显示长行;这就是键的顺序与 (8) 不同的原因。
8. `p build_invoice.__defaults__`
9. `p items is build_invoice.__defaults__[0]`。它证明 Bo 的调用中的 `items` 与函数的默认值是同一个列表对象,也就是 Ana 的调用所填充的那一个。
10. `q`

问题 4:`w`(where)。
</details>
