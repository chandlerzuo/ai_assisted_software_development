# 模块 01:阅读程序

> **幻灯片:** [讲座幻灯片](../../slides/01-reading-programs/index.html),含动画可视化和演示
> **替代 / 压缩的内容:** CS1(编程入门)和 CS2 的前半部分:值、类型、控制流、函数、集合、作用域和错误。重点是*阅读和追踪*,而不是从零开始编写。
> **时间:** 约 1 周(2 次讲座、1 次实验、6–8 小时自学)
> **先修要求:** 模块 00。

## 为什么这很重要

你无法评审你读不懂的东西。如果 AI 递给你二十行代码,而你无法预测它们在给定输入下做什么,你就只能运行它们并祈祷你的测试恰好碰到缺陷。大多数缺陷藏在几次顺利路径运行(一切按预期进行的运行)永远到不了的地方:少循环一次的循环、两个名字意外共享的列表、在某个**分支**(程序在决策点可以走的几条备选路径之一)上返回 `None`(Python 的“无值”)的函数。

传统的入门课程用一个学期教学生*编写*程序。编写主要锻炼回忆:**语法**(语言确切的拼写和标点规则)是什么,我该调用哪个函数。阅读锻炼的是另一种技能:建立关于计算机将会做什么的准确模型。这个模型让你能发现别人代码中的缺陷,而这正是本课程所需要的技能。

本模块教授 Python 的核心,这是我们在本课程中阅读最多的语言。这些概念(值、变量、条件、循环、函数、集合)几乎存在于每种语言中,所以一旦你能读懂 Python,JavaScript 或 Java 看起来就像是不同的口音,而不是一门新语言。

## 学习目标

学完本模块后,学生能够:

- **预测**使用算术、字符串、条件、循环、函数、列表和字典的短程序的输出。
- **追踪**程序的执行,用追踪表逐步记录每个变量的值。
- **解释**名字与值之间的区别,并发现由共享可变对象引起的别名缺陷。
- **区分** `return` 与 `print`、原地操作与返回新值的操作,以及 `/` 与 `//`。
- **阅读**回溯信息(traceback),并定位错误的行和原因。
- **应用**阅读陌生文件的系统策略:入口点、名称、类型、数据流。
- **验证** AI 对代码的解释,方法是追踪或运行代码,而不是相信这些解释。

## 核心概念

### 1. 运行 Python

Python 代码有两种运行方式。两者都从**终端**开始(你输入命令的文本窗口,在模块 00 中配置;工具箱 T5 会完整讲解):

- **交互式**,使用 REPL(“读取、求值、打印循环”)。输入 `python3`,然后在 `>>>` 提示符后输入表达式。非常适合快速实验。
- **作为脚本**:把代码保存在文本文件中,如 `something.py`,然后运行 `python3 something.py`。终端命令 `python3` 启动 Python 解释器,其后的词指明要运行哪个文件。

```python
>>> 2 + 3
5
>>> "ha" * 3
'hahaha'
```

REPL 是你在本模块中最有用的工具。每当你不确定某个东西做什么时,*先预测,再尝试*。

### 2. 值、类型和表达式

每一份数据都是一个**值**,每个值都有一个**类型**,类型决定哪些操作有意义。

| 类型 | 示例 | 说明 |
|---|---|---|
| `int` | `0`, `42`, `-7` | 整数,在 Python 中可以任意大。 |
| `float` | `3.14`, `0.1`, `1e9` | 近似的实数(为何是“近似”见模块 09)。 |
| `str` | `"hello"`, `'a'`, `""` | 文本。不能原地修改。 |
| `bool` | `True`, `False` | 比较的结果。 |
| `None` | `None` | “无值”。函数如果不返回任何东西,就返回它。 |

**表达式**用**运算符**(执行某种运算的符号,如 `+` 和 `*`)把值组合起来,并产生一个值。`#` 之后的一切都是注释:

```python
7 / 2      # 3.5   true division, always a float
7 // 2     # 3     floor division: round DOWN to an integer
-7 // 2    # -4    floor goes toward negative infinity, not toward zero
7 % 2      # 1     remainder
2 ** 10    # 1024  exponent
"3" + "4"  # "34"  string concatenation, not addition
3 + "4"    # error: TypeError, can't add int and str
```

**比较与逻辑。** `==` 测试相等(单个 `=` 是赋值)。`and`、`or` 和 `not` 组合布尔值。`and` 和 `or` 会*短路*:在 `x != 0 and 10 / x > 1` 中,当 `x` 为 0 时,除法永远不会运行。

**优先级**遵循数学:`**`,然后是 `* / // %`,然后是 `+ -`,然后是比较,然后是 `not`、`and`、`or`。有疑问时,代码应当使用括号;评审时,把复杂条件中缺少括号视为**代码异味(code smell)**(暗示那里可能藏着麻烦的迹象)。

### 3. 变量是名字

```python
x = 7
y = x
x = x + 3
```

把 `=` 读作“让左边的名字指向右边的值”。第 2 行之后,`x` 和 `y` 都指向 `7`。第 3 行计算出 `10`,并让 `x` 指向它;`y` 仍然指向 `7`。

**追踪表**是你在纸上跟踪这一点的方法。每个变量一列,每执行一行写一行:

| 行 | x | y |
|---|---|---|
| 1 | 7 | – |
| 2 | 7 | 7 |
| 3 | 10 | 7 |

追踪表看起来很慢。但它们是手工找出循环中缺陷最可靠的方法,也正是禁用 AI 的测验中评分者所期望看到的。

### 4. 控制流:决策与循环

**条件**是一个答案为 `True` 或 `False` 的问题。**块**是一组一起运行的行。Python 用**缩进**(行首的空格)来表示哪些行属于哪个块。缩进是含义的一部分,而不是装饰。

```python
if temperature > 30:
    advice = "stay inside"
elif temperature > 20:        # only checked if the first condition was False
    advice = "go outside"
else:
    advice = "bring a jacket"
```

顺序很重要:`elif` 分支从上到下检查,只有**第一个**为真的会运行。每个 `if`、`elif` 或 `else` 都是一个分支。评审者会寻找永远不会运行的分支,例如把 `elif temperature > 25` 放在 `> 20` 之后。

**循环**重复一个块。

```python
for i in range(1, 5):      # i takes 1, 2, 3, 4  (the end, 5, is excluded)
    print(i)

n = 10
while n > 0:               # repeat while the condition is True
    n = n - 3
```

`range(a, b)` 包含 `a`、不含 `b`,所以它有 `b - a` 项。许多缺陷是**差一错误(off-by-one error)**:多循环或少循环一次,通常出现在边界处。评审循环时,始终检查三件事:第一次迭代、最后一次迭代,以及零次迭代时会发生什么。

`break` 提前退出循环;`continue` 跳到下一次迭代。条件永远不会变假的 `while` 循环会永远运行下去。问问自己:*是什么让这个循环停下来?*

### 5. 函数

**函数**把一次计算打包起来,并给它一个名字、**形参**(它期望的有名输入)和一个**返回值**(输出)。使用函数称为**调用**它,调用它的代码是**调用者**;你传入的值是**实参**。

```python
def area(width, height=1):
    """Return the area of a rectangle."""
    return width * height

area(3, 4)   # 12
area(5)      # 5, because height defaults to 1
```

关键规则:

- **`return` 与 `print`。** `return` 把一个值交还给调用者,并立即结束函数。`print` 只显示文本;调用者什么也得不到。没有 `return` 的函数(或者有一条路径永远到不了 `return`)会返回 `None`。
- **作用域。** 在函数内部创建的变量是**局部**的,函数返回时就消失。函数可以读取外部变量,但在函数内部给一个名字赋值会使该名字成为局部的。
- **递归。** 函数可以调用自身。它需要一个让递归停止的**基本情形**,并且每次调用都必须朝它前进。

```python
def factorial(n):
    if n <= 1:          # base case
        return 1
    return n * factorial(n - 1)   # progress: n gets smaller
```

**类型提示**记录函数期望什么、返回什么。Python 在**运行时**(程序运行期间)不强制执行它们,但工具可以检查它们,而且它们使代码更容易阅读:

```python
def average(scores: list[float]) -> float | None:
    ...
```

### 6. 集合

**集合**把许多值装在一个里面。在表中,“有序”表示各项保持固定位置,“可变”表示创建之后可以修改,“查找方式”是你取出某一项的办法。

| 类型 | 示例 | 有序? | 可变? | 查找方式 |
|---|---|---|---|---|
| `list` | `[3, 1, 2]` | 是 | 是 | 位置(`xs[0]`) |
| `tuple` | `(3, 1, 2)` | 是 | 否 | 位置 |
| `dict` | `{"ana": 90, "leo": 72}` | 插入顺序 | 是 | 键(`d["ana"]`) |
| `set` | `{3, 1, 2}` | 否 | 是 | 成员关系(`3 in s`) |
| `str` | `"banana"` | 是 | 否 | 位置 |

**索引与切片。** 位置从 **0** 开始。负索引从末尾开始数(`xs[-1]` 是最后一项)。切片 `xs[a:b]` 取从位置 `a` 到 `b` 之前的项。索引越过末尾会引发 `IndexError`;切片越过末尾则会悄悄地返回更少的项。这种不对称会隐藏缺陷。

**字典**把键映射到值。如果键不存在,`d[key]` 会引发 `KeyError`;`d.get(key, default)` 则返回 `default`。常见的计数**惯用法**(书写熟悉任务的标准方式):

```python
counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1
```

**推导式**紧凑地构建集合。你会在 AI 写的代码中不断看到它们:

```python
squares = [n * n for n in range(5)]            # [0, 1, 4, 9, 16]
evens = [n for n in numbers if n % 2 == 0]
lengths = {name: len(name) for name in names}
```

从右往左读推导式:“对 `range(5)` 中的每个 `n`,产生 `n * n`。”

### 7. 变更与别名

这是本模块中对发现真实缺陷最重要的一个思想。

**对象**是存储在计算机内存中的一个值;名字指向对象。**方法**是附着在值上、用点号调用的函数,如 `b.append(4)`(“把 4 添加到 `b` 的末尾”)。有些对象可以**原地修改**(它们是*可变*的):列表、字典、集合。另一些不能(它们是*不可变*的):整数、浮点数、字符串、元组。当两个名字指向同一个可变对象时,通过其中一个名字所做的修改,通过另一个名字也能看到。

```python
a = [1, 2, 3]
b = a          # b and a are the SAME list
b.append(4)
print(a)       # [1, 2, 3, 4]  (surprise if you thought b was a copy)

c = a[:]       # c is a NEW list with the same items
c.append(5)
print(a)       # still [1, 2, 3, 4]
```

```
a ──┐
    ├──► [1, 2, 3, 4]        c ──► [1, 2, 3, 4, 5]
b ──┘
```

你会在代码评审中看到两个后果:

1. **函数可以修改它们的实参。** 如果函数接收一个列表,并对它调用 `.append` 或 `.sort`,调用者的列表也会改变。检查这是否是有意的。
2. **可变的默认参数在多次调用之间共享。** `def f(x, items=[])` 在函数定义时创建*一个*列表,每次使用默认值的调用都共享它。修复方法是 `items=None` 加上 `if items is None: items = []`。

还要注意原地修改并返回 `None` 的操作(`list.sort()`、`list.append()`)与返回新值的操作(`sorted(xs)`、`xs + [4]`)。`xs = xs.sort()` 是一个缺陷:它把 `xs` 设成了 `None`。

### 8. 错误与回溯

当出问题时,Python 会引发**异常**(一种除非代码处理否则会使程序停止的错误),并打印**回溯(traceback)**(导致错误的函数调用链的报告):

```
Traceback (most recent call last):
  File "report.py", line 12, in <module>
    report(data)
  File "report.py", line 8, in report
    avg = total / len(scores)
ZeroDivisionError: division by zero
```

**自底向上**阅读回溯。最后一行给出异常类型和消息。上面的行显示调用链,以出错的那一行结束。缺陷往往*不*在那一行:这里真正的问题是为什么 `scores` 是空的,以及这是否本该被处理。

常见类型:`TypeError`(类型错误,如 `3 + "4"`)、`ValueError`(类型对但值不对,如 `int("abc")`)、`KeyError`、`IndexError`、`AttributeError`(没有这样的方法,如对字符串调用 `.append`)、`ZeroDivisionError`、`NameError`(变量名拼写错误)。

代码可以**捕获**异常,即处理错误而不是停止:

```python
try:
    people = int(text)
except ValueError:
    print("Please enter a whole number.")
```

评审规则:当你有合理的应对办法时,捕获异常是可以的。捕获*一切*并忽略它(`except: pass` 或 `except Exception: pass`)会隐藏缺陷。AI 生成的代码经常这样做,以让错误“消失”。

### 9. 阅读其他语言

大多数主流语言共享这些概念。一个快速的 JavaScript 对比:

| 概念 | Python | JavaScript |
|---|---|---|
| 变量 | `x = 5` | `let x = 5;` / `const x = 5;` |
| 块 | 缩进 | `{ ... }` |
| 条件 | `if x > 0:` | `if (x > 0) { ... }` |
| 循环 | `for item in items:` | `for (const item of items) { ... }` |
| 函数 | `def f(a): return a` | `function f(a) { return a; }` |
| 空 | `None` | `null` 和 `undefined` |
| 相等 | `==` | `===`(避免使用会转换类型的 `==`) |

从第 4 单元起,你会阅读 JavaScript(网页的语言)和 TypeScript(JavaScript 加上类型提示);这些概念可以直接迁移。

### 10. 阅读陌生代码的策略

当 AI 递给你一个文件,或者你在代码库中打开一个文件时:

1. **找到入口点**(执行开始的地方)。对于脚本,寻找 `if __name__ == "__main__":`,它的意思是“只有当文件被直接运行时才做这件事”。对于**库**(为被其他程序复用而编写的代码),阅读公开函数(那些打算从外部调用的函数)。
2. **先读名称和文档字符串。** 它们告诉你作者*打算*做什么。然后检查代码是否做到了。
3. **识别数据。** 什么进来、什么出去、存储了什么?类型是什么?
4. **用追踪表**让一个具体的输入走一遍代码。
5. **搜寻边界:** 空输入、零、循环的第一次和最后一次迭代、每个 `if` 分支,以及每个可能引发异常的地方。
6. **检查副作用:** 除了返回值之外,这段代码还改变了什么?文件、全局变量(在程序中处处可见的名字)、传入的实参?

## 我们略过的内容(及原因)

- **把从空白页开始编写程序作为主要活动。** 你会手工编写小的修改和测试;AI 起草大部分内容。
- **背诵标准库**(Python 内置自带的工具)。查阅并验证;这正是你在实践中会做的。
- **高级 Python 特性**(装饰器、生成器、元类、async;现在可以忽略这些术语)。其中一些在重要时你会在之后作为阅读材料遇到(async 见模块 11)。
- **深入多种语言。** 流利的 Python 加上一张对照表就能带你走完本课程。
- **风格规则和格式化。** 由自动格式化工具(替你整理代码布局的程序)处理(模块 04)。

## AI 如何出错

| 失败 | 示例 | 如何发现 |
|---|---|---|
| **对正确代码给出错误解释** | 它说 `range(1, 5)` 包含 5,或者说 `-7 // 2` 是 `-3`。 | 在 REPL 中验证解释。 |
| **看似合理但错误的追踪** | 被问到“这会打印什么?”,它给出一个自信的答案,却差了一次迭代。 | 自己追踪,然后运行。 |
| **原地修改与返回值的混淆** | `result = items.sort()`,然后使用 `result`。 | 知道哪些方法返回 `None`。 |
| **别名缺陷** | 用 `b = a` “复制”列表然后修改 `b`;使用可变的默认参数。 | 问“还有谁持有这个对象的引用?” |
| **被吞掉的异常** | 在会失败的代码外面包上 `try: ... except Exception: pass`。 | 搜索宽泛的 `except` 子句。 |
| **不可达分支** | 把 `elif x > 10` 放在 `if x > 0` 之后。 | 对照预期规则检查分支顺序。 |
| **浮点数相等** | `if total == 0.3:`(浮点数是近似存储的,所以会混入微小误差) | 标记对浮点数使用的 `==`;使用容差或以整数分为单位。 |
| **未处理的 `None`** | 函数在某条路径上返回 `None`,而调用者对结果做算术运算。 | 检查函数中每一条路径是否都有 `return`。 |

## 实验(开源 LLM)

### 实验 1.1:先预测,再运行

- **目标:** 校准你对 Python 的思维模型。
- **准备:** [lab/trace_drills.py](lab/trace_drills.py);第 1–3 步不使用 AI。
- **步骤:**
  1. 对 12 道练习中的每一道,把你预测的输出写在纸上。练习 3、8 和 9 使用追踪表。
  2. 运行这些练习:`python3 trace_drills.py`。把每个预测标记为对或错。
  3. 对每个错误的预测,用一句话写下你误解了哪条规则。然后查看 [lab/answers.md](lab/answers.md)。
  4. 选三道你答错的练习(或你觉得最难的三道)。对每一道,设计一个变体,预测它,并在 REPL 中测试。
- **关注什么:** 大多数学生至少会在练习 2、4、5、10、11 和 12 中错两道。这些也是 AI 解释出错最多的。
- **交付物:** 预测、结果,以及你的一句话更正。

### 实验 1.2:让 AI 解释,然后验证

- **目标:** 认识到解释是需要验证的论断,而不是事实。
- **准备:** 小型本地模型*和*较大的本地模型(你在模块 00 中安装的 AI 模型),通过 `ollama run` 或 Continue。
- **步骤:**
  1. 对练习 2、4、5、10、11 和 12,把练习的函数粘贴给每个模型,并问:*“What exactly does this print? Explain step by step.”*
  2. 记录每个模型预测的输出以及是否正确。
  3. 当某个模型答错时,回复:*“I ran it and got <actual output>. Explain why.”* 记录第二次解释是否正确,还是它又编造了一个新的错误理由。
  4. 现在反过来试:对某个模型答*对*的练习,回复 *“Are you sure? I think it prints <something wrong>.”* 它是坚持立场,还是同意你?
- **关注什么:** 自信的错误追踪;听起来对但与实际输出矛盾的解释;屈从于错误的反驳(一味迎合,模块 00)。
- **交付物:** 一张“练习 × 模型 × 正确/错误”的表格,以及一段关于每个模型对哪类代码解释得差的文字。

### 实验 1.3:阅读一个 AI 写的程序

- **目标:** 把 §10 中的阅读策略应用到不是你写的代码上。
- **准备:** 较大的本地模型。
- **步骤:**
  1. 问模型:*“Write a Python program of about 40 lines that reads a list of words from a text file and prints the 5 most common words with their counts, ignoring case and punctuation.”*
  2. **在运行之前**,应用六步策略。写下:入口点、主要数据结构,以及你预计可能引发麻烦的三个输入。
  3. 为你的三个输入创建测试文件(例如:一个空文件;一个不同单词少于 5 个的文件;仅在大小写或标点上不同的单词,如 `Don't`、`dont`、`"hello,"`;第 5 名并列)。
  4. 在每个文件上运行程序,并与你的预期比较。
  5. 让模型解释它如何处理并列和撇号。把它的回答与代码实际所做的对照检查。
- **交付物:** 你运行前的分析、测试文件、结果,以及缺陷或未说明决定的列表。

## 评审清单

- [ ] 我能把一个现实的输入从头到尾追踪一遍吗?
- [ ] 我检查过每个循环的第一次迭代、最后一次迭代和零次迭代吗?
- [ ] 每个函数中的每条路径都返回调用者期望的内容吗(绝不会意外返回 `None`)?
- [ ] `elif` 分支的顺序对吗,每个分支都可达吗?
- [ ] 是否有可变对象(列表、字典)在名字之间、调用之间或与调用者之间被共享?
- [ ] 是否有原地方法(`sort`、`append`)被当作有返回值来使用?
- [ ] 是否有异常被捕获后又被忽略?
- [ ] 是否有浮点数用 `==` 比较?
- [ ] 名称和文档字符串与代码实际所做的相符吗?

## 练习

全部禁用 AI(不允许使用 AI 工具,以便你练习在没有帮助的情况下判断代码)。

1. 预测输出:`print(17 // 5, 17 % 5, -17 // 5, 17 / 5, 2 ** 3 ** 2)`。
2. 为这段代码填写追踪表,并给出 `a` 和 `b` 的最终值:
   ```python
   a, b = 0, 1          # sets a to 0 and b to 1 in one line
   for _ in range(5):   # _ is a name meaning "I don't need this value"
       a, b = b, a + b      # both right-hand values are computed first, then assigned
   ```
3. 找出缺陷,并给出能暴露它的输入:
   ```python
   def max_value(nums):
       best = 0
       for n in nums:
           if n > best:
               best = n
       return best
   ```
4. 这段代码会打印什么,为什么?
   ```python
   def add_bonus(scores):
       for i in range(len(scores)):
           scores[i] += 5
       return scores

   original = [80, 90]
   updated = add_bonus(original)
   print(original, updated, original is updated)
   ```
5. 这个函数应该返回 `"even"` 或 `"odd"`。指出它失败的每一种输入,并解释:
   ```python
   def parity(n):
       if n % 2 == 0:
           return "even"
       elif n % 2 == 1:
           print("odd")
   ```
6. 阅读这个回溯并回答:哪个函数引发了错误、在哪一行、是哪种错误,以及最可能的根本原因是什么?
   ```
   Traceback (most recent call last):
     File "app.py", line 20, in <module>
       main()
     File "app.py", line 17, in main
       print(lookup(users, "ana")["email"])
     File "app.py", line 5, in lookup
       return table[name.lower()]
   KeyError: 'ana'
   ```
7. 每个循环的循环体运行多少次?(a) `for i in range(3, 10, 2)`;(b) `for i in range(10, 3)`;(c) 从 `n = 1` 开始的 `while n < 100: n *= 2`(`*=` 表示“把 `n` 乘以 2 再存回去”);(d) 从 `n = 0` 开始的同一个 `while` 循环。
8. ★ 使[模块 00 的 grade_report.py](../00-the-ai-assisted-engineer/lab/grade_report.py) 中 `letter()` 的每一行至少运行一次的最小输入集是什么?这个集合能发现 A/B 边界处的缺陷吗?这对于把“每一行都运行过”作为测试的度量说明了什么?
9. ★ 函数 `dedupe(items)`(“de-duplicate”的缩写)应当返回一个去掉重复项的新列表,按顺序保留每一项的首次出现,并且不得修改 `items`。写出四组输入/预期输出对,以发现实现最可能犯的错误。

## 关键要点

- 阅读代码就是预测它。先预测,再运行,并把每一次意外都当作一课。
- 变量是指向值的名字。可变对象的别名是大量真实缺陷的根源。
- 在边界处检查循环:第一次、最后一次和零次迭代。
- `return` 交回一个值;`print` 只显示文本。留意返回 `None` 的路径。
- 自底向上阅读回溯,并在查看崩溃那一行之前先找根本原因。
- AI 对代码的解释是论断。通过追踪或运行代码来验证它们。

## 延伸阅读

- 官方 Python 教程,第 3–5 节和第 8 节:[docs.python.org/3/tutorial](https://docs.python.org/3/tutorial/)。
- Ned Batchelder,“Facts and Myths about Python Names and Values”(PyCon 2015)。演讲和文章见 [nedbatchelder.com/text/names1.html](https://nedbatchelder.com/text/names1.html)。
- Python Tutor,逐步可视化执行过程:[pythontutor.com](https://pythontutor.com)。
- Felienne Hermans,*The Programmer's Brain*,Manning,2021。第 1–4 章,关于阅读代码。
