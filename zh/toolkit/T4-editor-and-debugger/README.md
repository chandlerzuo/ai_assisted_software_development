# 工具箱 T4:编辑器、语言服务器与调试器

> **幻灯片:** [讲座幻灯片](../../slides/T4-editor-and-debugger/index.html),含动画演示和真实的调试器会话
> **替代 / 压缩的内容:** 大多数课程跳过的 IDE 教程,以及"不断加 print 语句直到能跑"的习惯。
> **时间:** 第一学期第 2 周。90 分钟工作坊,外加 2–3 小时练习。
> **先修要求:** [模块 00](../../modules/00-the-ai-assisted-engineer/) 的环境搭建。与[模块 01:阅读程序](../../modules/01-reading-programs/)配合讲授。

## 关键术语(通俗说明)

- **源代码(source code):** 程序员编写的文本文件。**程序(program):** 计算机遵循的一组指令。**运行(run)** 程序:让计算机执行这些指令。**变量(variable)** 是存放一个值的带名字的盒子;**函数(function)** 是带名字、可重复使用的一组指令。**状态(state)** 指某一时刻所有变量的当前值。
- **编辑器 / IDE:** 编辑器是用来写代码的程序;IDE(集成开发环境,integrated development environment)在此基础上增加调试器和终端等工具。**VS Code** 是一款流行的免费编辑器。**扩展(extension)** 是为它增加新功能的附加组件。
- **终端:** 一个文本窗口,你在其中输入命令而不是用鼠标点击(在 [T5](../T5-command-line-power-tools/) 中系统讲授)。**调试器:** 在你的控制下让程序"慢动作"运行的工具。**缺陷(bug):** 导致程序做错事的错误。
- **Python:** 实验中使用的编程语言。`.py` 文件就是 Python 源代码。
- **Git / diff:** Git 是记录文件每个版本的工具(在 [T1](../T1-git-foundations/) 中讲授)。**diff(差异)** 是并排列出两个版本之间究竟哪些行发生了变化的清单。

## 为什么重要

在本课程中,你读的代码会远多于你写的代码,而且其中大部分由 AI 编写。读得好是一项工具技能。好的编辑器一个按键就能回答"这个在哪里定义?""谁调用了它?""这是什么类型?",而不用你滚动页面去猜。调试器把模块 01 中手绘的追踪表变成实时视图:在任意一行暂停程序,查看每一个变量。

有些缺陷在源代码里看不出来,在程序状态里却一目了然。实验中的 `invoice.py` 逐行看都正确,却算出错误的总额。在调试器里看一眼某个变量就知道原因。AI 助手往往也找不到这类缺陷,因为它们和你一样是在"读"代码。而你可以运行它。

编辑器也是 AI 帮助出现的地方:行内补全、聊天和智能体模式。通过编辑器的 diff 视图确切知道 AI 改了什么,与你在本课程其他地方使用的评审纪律是一回事。

## 学习目标

完成本模块后,学生能够:

- **导航**陌生代码库:使用转到定义、查找引用、符号搜索和全项目搜索。
- **解释**语言服务器做什么,并使用它的诊断、悬停类型和重命名符号重构。
- **选择**重命名符号还是文本查找/替换,并**预测**查找/替换会破坏什么。
- **调试**程序:使用断点、条件断点、单步跳过/进入/跳出、监视表达式、调用栈和调试控制台。
- 在终端中**使用** `pdb` 和 `breakpoint()`,包括崩溃后的事后调试(post-mortem)。
- 在接受前通过阅读源代码管理 diff 来**评审**编辑器中的 AI 建议(行内、聊天和智能体模式)。
- **配置**保存时格式化和 lint 诊断。

## 核心概念

我们以 **VS Code** 为例,因为它免费、流行且可在所有平台运行。这里的每个概念在 JetBrains IDE、Neovim、Zed 等中都有对应功能,只是快捷键不同。

### 1. 编辑器的职责:让代码可导航

| 需求 | VS Code 操作 | 快捷键(macOS / Windows 和 Linux) |
|---|---|---|
| 按文件名打开任意文件 | 快速打开(Quick Open) | `Cmd+P` / `Ctrl+P` |
| 运行任意命令 | 命令面板(Command Palette) | `Cmd+Shift+P` / `Ctrl+Shift+P` |
| 跳到本文件中的函数或类 | 转到符号(Go to Symbol) | `Cmd+Shift+O` / `Ctrl+Shift+O` |
| 跳到某个东西的定义处 | 转到定义(Go to Definition) | `F12`,或 `Cmd`/`Ctrl`+点击 |
| 查看它被使用的所有位置 | 查找所有引用(Find All References) | `Shift+F12` |
| 跳转后返回 | 导航返回(Navigate Back) | `Ctrl+-` / `Alt+←` |
| 搜索整个项目 | 搜索(Search) | `Cmd+Shift+F` / `Ctrl+Shift+F` |
| 正确地全局重命名 | 重命名符号(Rename Symbol) | `F2` |
| 查看错误和警告 | 问题面板(Problems panel) | `Cmd+Shift+M` / `Ctrl+Shift+M` |
| 打开终端 | 切换终端(Toggle Terminal) | `` Ctrl+` `` |

本周先学会前六个。它们对你阅读代码速度的改变,超过本模块中的任何其他内容。

### 2. 语言服务器

编辑器本身并不理解 Python、TypeScript 或 Go。一个独立的程序,即**语言服务器(language server)**,会**解析(parse)** 你的代码(读取并理清它的结构,就像给句子划分成分),并通过**语言服务器协议(Language Server Protocol,LSP)** 回答关于代码的问题。**协议(protocol)** 是两个程序之间约定好的消息格式,因此任何编辑器都能与任何语言服务器对话。Pylance 或 Pyright 为 Python 服务,`tsserver` 为 TypeScript 服务,`gopls` 为 Go 服务。(TypeScript 和 Go 是另外两种编程语言;现在不必关心这些名字。)

```
Editor                                   Language server
  │── textDocument/definition (file, line, col) ──►│  parses, resolves the name
  │◄────────────── location: cart.py:1 ────────────│
  │── textDocument/references ────────────────────►│
  │◄────────────── [cart.py:1, cart.py:6] ─────────│
  │── textDocument/rename (newName) ──────────────►│
  │◄────────────── WorkspaceEdit (exact edits) ────│
  │◄──── textDocument/publishDiagnostics ──────────│  (pushed as you type)
```

语言服务器基于代码的**结构**工作:名称、**作用域(scope)**(程序中某个名称可见的部分)、**导入(import)**(从另一个文件引入代码的行)以及**类型(type)**(值的种类,例如数字或文本)。它知道函数 `total` 和变量 `subtotal` 是不同的东西,尽管一个名称包含另一个。它还提供**悬停(hover)**(类型和文档)、**自动补全(autocomplete)** 和**诊断(diagnostics)**(对未定义的名称、错误的**实参(argument)** 个数(实参是你交给函数的值)以及类型错误显示红色波浪线)。对于 Python,请在基础(basic)或标准(standard)模式下开启类型检查。它能在你运行任何代码之前,抓住许多 AI 幻觉,例如调用不存在的函数或方法。

### 3. 重命名符号 vs. 查找/替换

文本搜索对代码结构一无所知。`grep` 是一个终端命令,打印文件中包含某段文本的每一行,`-n` 会加上行号。以下是 `grep -n "total" cart.py` 的真实输出:

```
1:def total(items):
2:    subtotal = sum(i["price_cents"] for i in items)
3:    return subtotal
6:    t = total(items)
7:    return {"total_cents": t, "label": f"total: {t}"}
```

只有第 1 行和第 6 行指向这个函数。把 `total` 查找/替换为 `order_total`,还会把局部变量改成 `suborder_total`,把 **API 字段**(API 指其他程序与本程序交流时使用的约定名称和格式)`total_cents` 改成 `order_total_cents`,并改掉用户可见的标签。程序仍能运行,所以只检查"不崩溃"的测试发现不了,但所有读取 `total_cents` 的客户端都会出错:

```
before: {'total_cents': 350, 'label': 'total: 350'}
after:  {'order_total_cents': 350, 'label': 'order_total: 350'}
```

**重命名符号(`F2`)只会修改那两处真正的引用。** 用全项目搜索来*查找*事物;用语言服务器来*修改*它们。当 AI 智能体做重命名时,请在 diff 中检查字符串字面量、字典键、注释以及其他文件的导入。

### 4. 调试器

调试器在受控状态下运行你的程序,让你可以暂停它并检查一切。在下表中,**行(line)** 是源代码的一行,**迭代(iteration)** 是循环(重复多次的代码)的一轮,**表达式(expression)** 是任何能产生值的东西,例如 `len(items) + 1`。**函数调用(function call)** 是运行一个函数;**帧(frame)** 是一次调用自己的那组变量。

| 概念 | 作用 | 何时使用 |
|---|---|---|
| **断点(Breakpoint)** | 在这一行运行之前暂停 | "这里的值是多少?" |
| **条件断点(Conditional breakpoint)** | 仅当某个表达式为真时暂停,例如 `rec["price_cents"] < 0` | 数千次迭代中只有一次出现的缺陷 |
| **日志点(Logpoint)** | 不暂停、不改代码,直接打印一条消息 | 追踪时不必添加你会忘记删除的 `print` 调用 |
| **单步跳过(Step over)**(`F10`) | 运行这一行(包括其中的调用),然后在下一行暂停 | 被调用的函数是可信的 |
| **单步进入(Step into)**(`F11`) | 进入这一行所调用的函数 | 缺陷可能在调用内部 |
| **单步跳出(Step out)**(`Shift+F11`) | 执行完当前函数并在其调用者中暂停 | 你已经看够了这个函数 |
| **继续(Continue)**(`F5`) | 运行到下一个断点 | |
| **变量 / 监视(Variables / Watch)** | 显示局部变量、全局变量和你选定的表达式 | 监视 `len(items)` 或 `total` 的变化 |
| **调用栈(Call stack)** | 通向此处的调用链(栈是一摞东西,最新的放在最上面:每次调用都在调用者的帧上再叠一个新帧);点击某个帧可查看其变量 | "是谁用这个值调用了它?" |
| **调试控制台(Debug console)** | 在已暂停的帧中计算任意表达式 | 检验假设:`items is build_invoice.__defaults__[0]` |
| **在异常处中断(Break on exceptions)** | 在异常(程序崩溃时抛出的错误)被抛出的位置暂停,状态完好保留 | 崩溃 |

在 VS Code 中,**启动配置(launch configuration)**(`.vscode/launch.json`)保存了如何在调试器下启动程序:脚本、其参数、**环境变量(environment variables)**(操作系统交给程序的命名设置)以及**工作目录(working directory)**(程序视为"此处"的文件夹)。像这样的 `.json` 文件使用 **JSON**,一种由 `{"name": value}` 键值对组成的纯文本格式。对于简单脚本,"Python Debugger: Debug Python File" 就够了。

### 5. 只有在状态中才能看到的缺陷

来自实验中的 `invoice.py`:

```python
def build_invoice(customer, lines, items=[]):
    for line in lines:
        items.append(parse_line(line))
    subtotal = sum(item["qty"] * item["price_cents"] for item in items)
    ...
```

它先打印 `Ana: total $13.61`(正确),然后为 Bo 和 Cy 打印出错误的总额。在 Bo 的调用期间暂停于 `tax = ...` 那一行(真实的 `pdb` 输出):

```
(Pdb) p customer
'Bo'
(Pdb) p lines
['stapler, 1, 1599']
(Pdb) p len(items)
3
(Pdb) p items is build_invoice.__defaults__[0]
True
```

Bo 只订了一件商品,但 `items` 里有三件,包括 Ana 的。默认列表 `[]` 在函数被定义时只创建**一次**,并被每一次没有传入 `items` 的调用共享。修复方法是 `items=None` 加上 `if items is None: items = []`。Linter 会标记这种写法(ruff 规则 B006),这是保持诊断可见的又一个理由。

### 6. 终端里的 pdb 和 `breakpoint()`

你不会总有图形界面:远程服务器、容器或 CI 任务里就没有。Python 内置的调试器 `pdb` 在任何地方都能用。(**远程服务器(remote server)** 是你通过网络控制的另一台计算机;**容器(container)** 是封闭、可复现的小型环境,见 [T6](../T6-containers-and-dev-environments/);**CI** 是在机器上自动测试你代码的任务,见 [T2](../T2-git-collaboration/)。)

- 在某一行加上 `breakpoint()`,或运行 `python3 -m pdb script.py`(`python3` 启动 Python **解释器(interpreter)**,即逐行读取并执行 Python 代码的程序;`-m pdb` 告诉它运行 `pdb` 模块,`script.py` 是你的文件)。出现 `(Pdb)` 提示符表示它在等待命令。
- 命令:`n`(next / 单步跳过)、`s`(单步进入)、`r`(return / 单步跳出)、`c`(continue / 继续)、`b 20` 或 `b file.py:20, condition`(断点)、`p expr` / `pp expr`(打印 / 美化打印)、`l`(列出源代码)、`w`(where:调用栈)、`u` / `d`(在栈中上移和下移)、`q`(退出)。**回溯(traceback)** 是 Python 在崩溃时打印的调用列表。
- **事后调试(post-mortem):** `python3 -m pdb -c continue script.py`(`-c continue` 是一个标志(flag),即改变命令行为的选项,这里是在开始时自动输入 `continue`)会运行脚本,并在**崩溃的那一行**把你带入调试器,所有变量都完好保留:

```
ZeroDivisionError: division by zero
Uncaught exception. Entering post mortem debugging
> /home/student/lab/crash.py(2)average()
-> return sum(xs) / len(xs)
(Pdb) p xs
[]
(Pdb) up
> /home/student/lab/crash.py(6)report()
(Pdb) p name
'batch'
```

回溯告诉你*在哪里*。事后调试告诉你*为什么*:`batch` 这一组是空的。

### 7. 保存时运行格式化器和 linter

把编辑器配置为**保存时格式化**(Python 用 ruff format 或 black,JS/TS 用 Prettier;**格式化器(formatter)** 把代码重写成统一的版式,**linter** 则在不运行代码的情况下警告可能的错误),并在你输入时显示 **lint 诊断**(ruff)。这样代码风格就不会在评审中被提起,而诊断会在 AI 输出落地的那一刻,抓住未使用的导入、未定义的名称、可变默认值和被遮蔽的变量。把团队的设置(`pyproject.toml`、`.editorconfig`、`.vscode/settings.json`)**提交(commit)**(在 git 中保存永久、共享的快照;见 [T1](../T1-git-foundations/)),这样每个人以及每个智能体都遵循相同的规则。

### 8. 编辑器中的 AI 助手

| 模式 | 作用 | 如何评审 |
|---|---|---|
| **行内补全(Inline completion)**(幽灵文本(ghost text):淡色显示的建议代码) | 在你输入时建议下一行或下一段代码;`Tab` 接受 | 在按 `Tab` 之前读完整条建议。如果只有一部分正确,可逐词接受(`Cmd+→` / `Ctrl+→`)。留意编造的名称、差一错误(off-by-one)的范围,以及看似合理但错误的常量。 |
| **聊天(Chat)** | 在侧边面板中回答问题并提出代码 | 把它当作草稿。自己应用它,再让语言服务器和测试来检查。 |
| **智能体模式(Agent mode)** | 编辑多个文件并运行命令 | 接受之前,打开**源代码管理(Source Control)** 视图(VS Code 中列出已更改文件的面板),像对待 Aider(一个终端里的 AI 编程助手)和 `git diff`(打印更改的 git 命令;模块 04)那样,阅读每个文件的 diff。检查有没有你没预料到会改动的文件。 |

Continue(一个开源的编辑器扩展)可配合由 Ollama 提供服务的**本地**模型(运行在你自己计算机上的 AI 模型)使用,如 [setup/](../../setup/) 中所设置的。无论用哪种工具,规则都一样:**diff 才是事实**,而不是助手对它所做之事的总结。

### 9. 远程与容器内编辑(预览)

VS Code 可以通过 **SSH**(通过网络安全登录另一台计算机的方式)在另一台机器上编辑文件,或在容器("Dev Containers")内编辑,语言服务器和调试器都运行在那里。你将以这种方式在可复现的环境中完成 P2 和 P3。详情见 [T6](../T6-containers-and-dev-environments/)。

## 我们略过的内容(及原因)

- **编辑器之争与深度定制**(Vim 键位、主题、上百个扩展)。等概念扎实之后,用你喜欢的就行。
- **性能分析器(Profiler)**(测量程序时间花在哪里的工具)。它们随性能在模块 06 引入,随生产环境调试在模块 22 引入。
- **调试已编译代码或原生代码**(gdb、lldb;"已编译"的代码由**编译器(compiler)** 提前翻译成机器指令,不同于由解释器直接读取的 Python)。概念相同,只是命令不同;只有做系统方面的工作时才需要。
- **远程附加到运行中的服务器**(**服务器(server)** 是等待并回应其他程序请求的程序)。在模块 22 中简要涉及。

## AI 如何出错

| 失败 | 示例 | 检测 / 预防 |
|---|---|---|
| **基于文本的重命名** | 智能体用正则表达式"重命名",改掉了字符串字面量、API 字段名和无关的标识符 | 使用重命名符号;在 diff 中检查被改动的字符串和键 |
| **不读就接受幽灵文本** | `range(len(xs) + 1)`、错误的常量、调用不存在的方法 | 按 `Tab` 之前先读;保持诊断开启;运行测试 |
| **猜测而非观察** | 被要求"找出缺陷"时,AI 为没有问题的代码提出看似合理的修复,却漏掉了共享的默认列表 | 复现缺陷,在失败处暂停并检查状态;把观察到的值提供给 AI |
| **智能体越界编辑** | 智能体模式还会重新格式化或"整理"无关文件 | 接受之前阅读源代码管理 diff 的文件列表 |
| **遗留的调试代码** | 提交了 `breakpoint()` 或 `print` 调用,在生产环境中会卡住或刷满日志 | Linter(ruff `T100`、`T201`);提交前搜索 diff |
| **编造的设置** | 建议了并不存在的编辑器设置或 launch.json 键 | 在设置文件中悬停会显示模式(schema)错误;查阅文档 |

## 实验(开源 LLM)

实验文件在 [`lab/`](lab/) 中。准备工作:安装了 Python 和 Pylance 扩展的 VS Code(通过侧边栏的扩展图标安装),以及连接到 [setup/](../../setup/) 中本地模型的 Continue。

### 实验 T4.1:不滚动也能导航

- **目标:** 只使用导航功能回答关于陌生代码库的问题。
- **准备:** 任何有多个文件的课程实验目录,例如 `modules/05-testing-fundamentals/lab/`。
- **步骤:**
  1. 只使用快速打开、转到符号、转到定义、查找所有引用和导航返回:找到某个函数的定义位置,列出所有调用者,并通过悬停识别某个实参的类型。
  2. 用 `F2` 重命名一个函数。运行 `git diff`(打印自上次保存的快照以来的变化),确认只有真正的引用被改动。然后撤销。
  3. 用全项目查找/替换(搜索面板的替换框)做同样的重命名。记录 diff 中每一处错误的改动。然后撤销。
  4. 在聊天中让你的本地模型"把 X 重命名为 Y"。将它的编辑与 `F2` 的结果对比。
- **交付物:** 你的答案、两份 diff,以及查找/替换出错之处的清单。

### 实验 T4.2:发票缺陷

- **目标:** 通过检查程序状态,找出在源代码中看不出来的缺陷。
- **准备:** [`lab/invoice.py`](lab/invoice.py)。
- **步骤:**
  1. 运行它。Ana 的总额是对的;手算 Bo 和 Cy 的总额应该是多少。
  2. 调试之前,把文件粘贴给你的本地模型,让它找出缺陷。保存它的回答,但先不要修复任何东西。
  3. 在 `tax = ...` 那一行设置断点。开始调试。每次命中时,监视 `customer`、`lines` 和 `len(items)`。
  4. 用调用栈查看是谁调用了 `build_invoice`,并用调试控制台检验 `items is build_invoice.__defaults__[0]`。
  5. 用两句话解释这个缺陷,修复它,并添加一个本可以发现它的**测试(test)**(一个检查你的代码是否给出预期答案的小程序):调用 `build_invoice` 两次,检查第二次的结果。
  6. 与第 2 步中模型的回答对比。它对了吗?它是不是在猜?
- **交付物:** 揭示缺陷的观察值、修复、测试,以及你的对比。

### 实验 T4.3:一万条记录里的一条坏记录

- **目标:** 使用条件断点和事后调试。
- **准备:** [`lab/sales_totals.py`](lab/sales_totals.py) 和 [`lab/crash.py`](lab/crash.py)。
- **步骤:**
  1. `sales_totals.py` 打印出一个总额且没有报错,但总额偏低。在 `total += …` 那一行设置**条件**断点(`rec` 是一条记录,即一小束命名的值),条件为 `rec["price_cents"] < 0`。是哪一条记录?当时的累计总额是多少?
  2. 把断点替换为只在该条件下打印 `{rec['id']}` 的**日志点**。之后将其删除。
  3. 运行 `python3 -m pdb -c continue crash.py`(在 `lab/` 文件夹中;`cd lab` 会把终端移到那里)。使用 `p`、`up` 和 `w` 找出是哪个输入导致了崩溃。
- **交付物:** 那条坏记录、你是如何找到它的,以及你使用的事后调试命令。

### 实验 T4.4:pdb 会话记录

完成 [`lab/pdb_transcript_exercise.md`](lab/pdb_transcript_exercise.md):一次真实的 `pdb` 会话,其中的命令已被删除。根据每条命令产生的输出填写命令,然后自己运行该会话进行核对。

### 实验 T4.5:评审行内建议

在 Continue 中使用本地模型的行内补全,根据模块 02 的规格说明为三个小函数写好文档字符串和签名,让模型补全函数体。对每条建议,在接受之前,写下一个可能出错的地方。接受后运行测试,记录你的怀疑有多少次是对的。

## 评审清单

- [ ] 重命名是通过语言服务器完成的,还是通过文本替换完成的?在 diff 中检查被改动的字符串、键和注释。
- [ ] AI 改动过的任何一行上有诊断(波浪线)吗?未定义的名称和错误的实参个数往往意味着虚构的 API。
- [ ] 智能体模式改动了任务以外的文件吗?阅读源代码管理的文件列表。
- [ ] diff 中是否遗留了 `breakpoint()`、`print` 或仅用于调试的设置?
- [ ] 修复缺陷时,你是否在修改代码之前观察到了错误状态(值、调用栈)?
- [ ] 团队所依赖的编辑器配置(格式化器、linter)是否已提交?

## 练习

1. 语言服务器知道哪些 `grep` 不知道的事?给出两个具体例子。
2. 你暂停在 `t = total(items)` 上。(`total(items)` 以 `items` 为实参调用函数 `total`。)哪个操作会带你进入 `total`?哪个会运行它并停在下一行?如果你已在 `total` 内部,哪个会让你回到 `receipt`?
3. 一个循环运行 50,000 次,只在 `user_id == 4172` 时出错。描述两个无需单步执行 50,000 次就能找到它的调试器功能。
4. 预测 `sed 's/count/item_count/g'`(一个把每个 `count` 替换为 `item_count` 的终端命令)对包含 `count`、`account`、`discount_rate` 和 `"count": n` 的文件会做什么。
5. ★ `python3 -m pdb -c continue app.py` 停在了 `requests`(一个广泛使用的 Python 库,即由别人写的、你导入使用的代码)内部深处的某个库函数里。你如何回到调用它的你自己的代码?
6. 为什么 `def f(x, seen=set())` 很危险?(`set()` 创建一个由唯一值组成的空集合。)你会在调试器里监视什么来证明这一点?
7. 一条行内建议补全了 `for i in range(1, len(items)):`。接受之前你要问什么问题?
8. ★ AI 的聊天回答说"我已在全部 4 个文件中把 `user` 重命名为 `account`。"你如何在一分钟内验证这个说法?

## 关键要点

- 现在就学会六个导航快捷键:快速打开、转到符号、转到定义、查找引用、返回和搜索。
- **语言服务器**理解结构;文本搜索不理解。**用 `F2` 重命名**,而不是查找/替换。
- 当阅读不够用时,**暂停程序并观察**:断点、条件断点、调用栈和调试控制台。
- `breakpoint()`、`python3 -m pdb` 和**事后调试**在任何有终端的地方都能用。
- 诊断和保存时格式化能免费抓住大量 AI 的错误。
- 无论编辑器中使用哪种 AI 模式,**diff 才是事实**。

## 延伸阅读

- VS Code 文档:[代码导航](https://code.visualstudio.com/docs/editor/editingevolved)、[调试](https://code.visualstudio.com/docs/editor/debugging)、[Python 调试](https://code.visualstudio.com/docs/python/debugging)。
- [语言服务器协议概览](https://microsoft.github.io/language-server-protocol/overviews/lsp/overview/)。
- Python 文档:[`pdb` — Python 调试器](https://docs.python.org/3/library/pdb.html)。
- [Continue 文档](https://docs.continue.dev),介绍用于本地模型的编辑器辅助。
- [The Missing Semester of Your CS Education](https://missing.csail.mit.edu/)(MIT),尤其是 "Editors" 和 "Debugging and Profiling"。
