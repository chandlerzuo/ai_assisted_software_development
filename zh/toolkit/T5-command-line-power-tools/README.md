# 工具箱 T5:命令行高效工具

> **幻灯片:** [讲座幻灯片](../../slides/T5-command-line-power-tools/index.html),含动画管道和真实捕获的输出
> **替代 / 压缩的内容:** 大多数计算机专业课程留给运气的"缺失的一学期"内容:搜索、文本处理、JSON、终端里的 HTTP、远程机器、任务运行器,以及安全的 shell 脚本。
> **时间:** 90 分钟工作坊(第一学期第 8 周)+ 2–3 小时练习
> **先修要求:** [04 行业工具](../../modules/04-tools-of-the-trade/)(shell 基础、管道、引号、阅读 AI 提出的命令)

## 关键术语(通俗说明)

- **终端 / shell:** 终端是文本窗口;**shell**(通常是 `bash` 或 `zsh`)是其中读取你输入的命令并运行它们的程序。
- **命令与标志(flag):** 命令是按名字运行的程序(`sort`);**标志(flag)**(或称选项)如 `-n` 会改变它的行为;**实参(argument)** 是它处理的对象(一个文件名)。
- **程序 / 进程:** 程序是一个指令文件;**进程(process)** 是它的一份正在运行的副本。每个进程都有一个**退出码(exit code)**,即它结束时报告的一个数字:`0` 表示成功,其他任何值表示失败(`$?` 保存最近一个)。
- **stdin / stdout:** 每个进程从*标准输入(standard input)* 读取输入,把结果写到*标准输出(standard output)*(默认是你的键盘和屏幕)。**管道(pipe)** `|` 把一个命令的输出送入下一个命令的输入;`>` 把输出送入文件;`/dev/null` 是一个特殊文件,会丢弃写入它的所有内容。
- **正则表达式(regex):** 一种用于文本的紧凑模式语言,例如 `5\d\d` 表示"5 后面跟两个数字"。
- **JSON:** 一种用于结构化数据的纯文本格式:`{"status":503,"path":"/v1/holds"}` 是一个带有命名字段的*对象*。JSON Lines(`.jsonl`)每行放一个对象。
- **HTTP / API / 服务器:** **服务器(server)** 是等待请求的程序;**HTTP** 是网络上这些请求和回复的标准格式;**API** 是服务器列出的、你可以请求它做的事情的"菜单"。HTTP **状态码(status code)** 说明结果如何(200 OK、404 未找到、503 服务不可用);**方法(method)**(GET 读取、POST 发送数据)说明你想做什么。
- **环境变量:** 每个进程都从 shell 继承的命名设置,例如 `$TOKEN` 或 `$PATH`。**`PATH`** 是你输入命令名时 shell 搜索的文件夹列表。
- **远程机器 / SSH:** 你通过网络控制的另一台计算机;**SSH**(secure shell,安全外壳)是在它上面打开 shell 的加密方式。
- **文件系统路径:** `/` 是文件系统的根(顶层),`.` 是当前文件夹,`~` 是你的主文件夹。**通配符模式(glob)** 是像 `*.py` 这样的通配模式。**隐藏文件**的名字以 `.` 开头。
- **Git 简述:** git 记录项目的快照;**仓库(repository)** 是由 git 跟踪的项目文件夹,`.gitignore` 列出 git 应该跳过的文件。详见 [T1](../T1-git-foundations/)。

## 为什么重要

凌晨 2 点处理事故时,没人会打开电子表格。有人输入 `rg '"status":503' app.log | jq -r .service | sort | uniq -c`,两秒钟就得到答案。(依次是:在日志中搜索 503 错误,取出服务名,排序,并统计每个名字的出现次数。)一名在职工程师每天要在终端里回答几十个小问题:*这个函数在哪里被使用?哪些请求失败了?这个 API 实际返回什么?那台服务器还在运行吗?* 这些问题,对熟练的人只需几次按键,对不熟练的人则要二十分钟。

AI 让这项技能更重要,而不是更不重要。智能体不断提出 shell 命令,而你必须批准它们。(*管道(pipeline)* 是用 `|` 串起来的若干命令。)你读不懂的管道就是你无法检查的管道,而你无法检查的命令就是不该运行的命令。模块 04 教你按风险对命令排序。本模块教你**自己阅读和编写管道**,这样你就能发现 AI 的单行命令有哪里微妙地出错。一个常见的例子:`grep 503` 还会匹配用户 `u0503` 和延迟 `1503`。

## 学习目标

完成本模块后,学生能够:

- 用 `--help`、`man` 和 `tldr` 快速**查找**文档,并据此核对 AI 对某个标志的解释。
- 用 `rg` 和 `find` **搜索**代码和日志:文件类型、通配符模式、上下文行、仅输出文件名,以及忽略文件如何改变结果。
- **组合**文本管道(`sort`、`uniq -c`、`cut`、`wc`、`head`、`tail -f`、`awk`、`sed`、`xargs`)并**预测**每一级的输出。
- 用 `jq` **查询** JSON:字段访问、`select`、对象构造、`map`、`-r`、`-s`。
- 用 `curl` **调用** HTTP API:方法、头、请求体、`-i`/`-v`、`-w` 计时、`--max-time`、`-f`。
- 用 `ssh`、密钥、`~/.ssh/config`、`scp`/`rsync` 和 `tmux` 在远程机器上**工作**。
- **编写**小而安全的 shell 脚本(`set -euo pipefail`、加引号的变量、`${1:?}`),并把重复的命令固化到 `Makefile` 中。
- 在运行之前**评审** AI 生成的 shell 命令,查找静默失败和数据丢失类缺陷。

## 核心概念

### 1. 不离开终端就能获取帮助

| 命令 | 最适合 |
|---|---|
| `cmd --help` 或 `cmd -h` | 快速的标志参考。几乎每个工具都有。 |
| `man cmd` | 完整手册(*man* = 手册页,manual page)。在其中用 `/word` 搜索,`n` 跳到下一个,`q` 退出。 |
| `tldr cmd` | 由社区提供的五种最常见用法的示例(安装 `tldr` 或 `tealdeer`) |
| `type cmd`、`which cmd` | 它是内建命令(builtin,shell 自身的一部分)、别名(alias,你定义的昵称),还是独立的程序?它位于何处(通过 `PATH` 搜索)? |

当 AI 解释某个标志时,请在 `--help` 中核对。模型会很自信地编造不存在的标志,或者混淆 GNU 与 BSD/macOS 的变体(macOS 上是 `sed -i ''`,Linux 上是 `sed -i`)。*GNU* 是 Linux 上的工具集;*BSD* 是 macOS 使用的较老变体;它们在细节上有所不同。

### 2. 搜索:`rg`(ripgrep)和 `find`

`rg` 递归搜索文件内容,速度很快,并且默认**遵守 `.gitignore`**,跳过隐藏文件和二进制(非文本)文件。下面的标志:`-n` 显示行号,`-C2` 显示每个匹配前后各 2 行上下文,`-t py` 限定文件类型,`-l` 只列出文件名,`-g` 按通配符模式过滤(`!` 表示排除),`-F` 把模式当作纯文本而不是正则表达式,`-uu` 关闭忽略规则,`-c` 统计匹配的行数。

```bash
rg TODO                       # every line containing TODO, with file:line
rg -n -C2 'def confirm'       # line numbers, 2 lines of context
rg -t py -l 'hold_seats'      # only Python files, print file names only
rg -g '!tests/*' 'db\.'       # glob exclude; regex escape for a literal dot
rg -F '"status":503' app.log  # fixed string (no regex)
rg -uu TODO                   # also search ignored and hidden files
rg -c ERROR app.log           # count matching lines
```

**忽略文件会改变你的答案。** 在实验项目中,`rg TODO` 找到 3 个文件,而 `rg -uu TODO` 找到 5 个,因为 `node_modules/` 被 git 忽略,而 `.git/` 中的一个示例钩子包含 "TODO"。这通常正是你想要的,除非你要搜索的东西只存在于被忽略的目录中。

**陷阱:脚本中不带路径的 `rg` 可能会读取标准输入**(stdin,上面已定义)。当 stdin 不是终端时(如在 CI 或智能体的 shell 中),`rg pattern` 可能永远等待输入。始终传入路径:`rg pattern .`。

`find` 按文件的*元数据*(名称、类型、大小、年龄)搜索。标志:`-name` 匹配通配符模式,`-not -path` 排除某个文件夹,`-type f` 表示普通文件,`-size +10M` 表示大于 10 兆字节,`-mtime +7` 表示最后修改于 7 天之前,`-delete` 删除匹配项:

```bash
find . -name '*.py' -not -path './node_modules/*'
find . -type f -size +10M          # big files
find logs -name '*.log' -mtime +7  # modified more than 7 days ago
find . -name '*.pyc' -delete       # DANGER: preview without -delete first
```

### 3. 文本管道

每个工具只做一件事;管道 `|` 把它们连接起来。(示例中,行尾的 `\` 只是让命令在下一行继续,`#` 开始一段 shell 会忽略的注释。正则中的 `\d` 表示"一个数字";`[^"]*` 表示"除引号外的任意字符"。)**从左到右阅读管道,并说出每一级输出什么。**

```bash
rg '"status":5\d\d' app.log.jsonl \      # 294 lines: every 5xx response
  | rg -o '"path":"[^"]*"' \             # just the path field of each line
  | sort \                               # identical paths become adjacent
  | uniq -c \                            # count each run of identical lines
  | sort -rn \                           # biggest count first, numerically
  | head -3
#   90 "path":"/v1/events/{id}/seats"
#   83 "path":"/v1/events"
#   52 "path":"/v1/holds"
```

| 工具 | 作用 | 经典错误 |
|---|---|---|
| `sort` | 对行排序;`-n` 数值排序,`-r` 逆序,`-k2,2` 按第 2 个字段,`-u` 去重 | 不加 `-n` 时,`992` 排在 `7231` 之后 |
| `uniq -c` | 统计**相邻**的重复行 | 前面不先 `sort`,它统计的是连续段而不是总数(得到 244 个"唯一"行,而不是 7 个) |
| `cut -d, -f2` | 按分隔符提取一个字段(`-d,` = 按逗号分割,`-f2` = 取第 2 个字段) | 遇到带引号且含逗号的 CSV 就会出错 |
| `wc -l` | 统计行数(*word count*,`-l` = 行) | 没有换行符结尾的最后一行不会被计入 |
| `head -n`、`tail -n`、`tail -f` | 前 *n* 行或后 *n* 行,或持续跟随不断增长的文件 | `tail -f` 永远不会退出;用 Ctrl-C 停止它 |
| `awk '{print $3}'` | 字段处理和小型计算 | 除非设置 `-F`,否则按空白字符分割字段 |
| `sed 's/a/b/g'` | 流式替换 | `-i` 原地编辑且无法撤销,而且它的语法在 macOS 上不同 |
| `xargs` | 把输入的各行变成另一个命令的实参 | 含空格的文件名会让它出错;配合 `find -print0` 或 `rg -0` 使用 `-0`(用空字节而不是换行符分隔名称) |

**两行讲完 awk。**(这里的 `$1`、`$2` 是 awk 自己的字段,不是 shell 变量。花括号 `{ }` 中是对每一行运行的代码,`END` 在最后一行之后运行一次,`s[$1]` 是以服务名为键的字典。)`awk` 对每一行运行一个小程序,字段在 `$1`、`$2`、…… 中,行数在 `NR` 中。每个服务的平均延迟:

```bash
jq -r '"\(.service) \(.latency_ms)"' app.log.jsonl \
  | awk '{s[$1]+=$2; n[$1]++} END {for (k in s) printf "%s avg=%.0fms n=%d\n", k, s[k]/n[k], n[k]}'
# api-1 avg=75ms n=3986
# api-2 avg=348ms n=4081      <- something is wrong with api-2
# api-3 avg=76ms n=3933
```

**在命令行中求百分位数。** 先数值排序,再取位置 `NR × p` 处的值:

```bash
jq -r 'select(.path=="/v1/holds/{id}/confirm") | .latency_ms' app.log.jsonl | sort -n \
  | awk '{a[NR]=$1} END {print "n="NR, "p50="a[int(NR*0.5)], "p95="a[int(NR*0.95)], "p99="a[int(NR*0.99)]}'
# n=1162 p50=144 p95=864 p99=3348
```

### 4. `jq`:JSON 的查询语言

大多数日志、API 和配置文件都是 JSON(见上面的关键术语)。*过滤器(filter)* 是描述你想要数据中哪一部分的小表达式;`.` 表示"当前值",`.name` 表示它的字段 `name`,`|` 把过滤器串联起来,`.[]` 遍历数组(列表)的每一项。`jq` 接收一个**过滤器**,并把它应用到输入中的每个 JSON 值上。

| 过滤器 | 含义 | 在日志上 |
|---|---|---|
| `.` | 整个值,美化打印 | 可读的记录 |
| `.status` | 一个字段 | `200`、`429` …… |
| `-r .path`(`-r` = 原始输出) | 原始字符串(无引号),便于管道传给其他工具 | `/v1/holds` |
| `select(.status >= 400)` | 保留条件为真的值 | 只有失败的请求 |
| `{path, status, ms: .latency_ms}` | 构造一个新对象 | 精简的记录 |
| `-c` | 每个结果一行 | 便于继续管道处理 |
| `-s 'map(.latency_ms) \| add / length'` | 把所有行汇集(slurp)成一个数组,然后计算 | `74.75` |
| `group_by(.service) \| map({service: .[0].service, n: length})` | 分组和计数 | 每个服务的总数 |
| `.[] \| select(.seats_left > 0) \| .name` | 遍历数组 | 还有座位的活动 |

**缺失的字段是 `null`,不是错误。** `select(.a > 0)` 会悄悄丢掉没有 `.a` 的记录,这会让 AI 的过滤器在样本上看起来正确,而在真实数据上却少计。

### 5. `curl`:终端里的 HTTP

`curl` 向一个 URL(网址)发送请求并打印回复。标志:`-s` 静默(无进度条),`-i` 显示响应*头(headers)*(元数据行,如内容类型),`-v` 详细模式(`>` 行表示已发送,`<` 表示已接收),`-o file` 把响应体保存到文件,`-X POST` 选择方法,`-H` 添加一个头,`-d` 发送请求体,`-w` 在之后打印选定的计时信息,`-f` 在 HTTP 错误时失败。`127.0.0.1` 表示"这台计算机本身";`8055` 是*端口(port)*(要与其上的哪个程序通信)。*Bearer 令牌*是证明你身份的秘密字符串。

```bash
curl -s http://127.0.0.1:8055/v1/events                    # GET, body only
curl -i http://127.0.0.1:8055/v1/events                    # include response headers
curl -v http://127.0.0.1:8055/v1/events -o /dev/null       # full conversation: > sent, < received
curl -X POST http://127.0.0.1:8055/v1/holds \
     -H 'Content-Type: application/json' \
     -H "Authorization: Bearer $TOKEN" \
     -d '{"event_id":1,"seats":["A1","A2"]}'
curl -s -o /dev/null -w 'connect=%{time_connect}s ttfb=%{time_starttransfer}s total=%{time_total}s code=%{http_code}\n' URL
curl --max-time 2 URL        # give up after 2 s (exit code 28)
curl -f URL                  # exit non-zero on HTTP 4xx/5xx (exit code 22); without -f a 404 "succeeds"
```

要牢记两点:

- **不加 `-f`,`curl` 在遇到 404 或 500 时退出码仍是 0。** 一个在 `curl` 之后检查 `$?` 的脚本会以为调用成功了。
- **不加 `--max-time`,`curl` 可能等上好几分钟。** 代码中的 HTTP 客户端也是如此(模块 19)。

绝不要把真实的令牌粘贴到最终会进入 shell 历史记录或 AI 聊天的命令中。从一个环境变量(`$TOKEN`)中读取,这个变量由一个不会被提交的文件设置。

### 6. 远程机器:`ssh`、密钥、`rsync`、`tmux`

**密钥。** *密钥对(key pair)* 是代替密码使用的两个相互关联的文件。`ssh-keygen -t ed25519 -C "you@laptop"` 会创建一个**私钥**(`~/.ssh/id_ed25519`;`ed25519` 是加密算法,权限 `-rw-------` 表示只有你能读写它)和一个**公钥**(`.pub`)。你把公钥放到服务器上。私钥永远不离开你的机器:绝不要把它粘贴到聊天、AI 工具、工单或仓库中。登录时,服务器会质询你,让你证明自己持有私钥,而私钥本身从不会被发送。

**`~/.ssh/config`** 可以减少输入和出错:

```
Host lab
    HostName 10.0.0.12
    User student
    IdentityFile ~/.ssh/id_ed25519
```

然后就可以用 `ssh lab`、`scp report.txt lab:~/` 和 `rsync -avn src/ lab:app/src/`。对 `rsync` 来说,`-n` 表示试运行(dry run):始终先预览。源路径末尾有没有斜杠,会改变被复制的内容。

`scp` 通过 SSH 复制文件;`rsync` 只复制发生变化的部分(标志:`-a` 保留文件详细属性,`-v` 详细输出)。下面的 `Host`/`HostName`/`User` 是地址和登录名的标签。

**`tmux`**(*终端复用器(terminal multiplexer)*:保持 shell 会话持续打开的程序)在你的连接断开时,让终端会话在服务器上继续存活。`tmux new -s work` 启动一个会话;`Ctrl-b d` 脱离(detach)会话;`tmux ls` 列出会话;`tmux attach -t work` 稍后重新连接,而你长时间运行的命令仍在运行。在会话内部,`Ctrl-b c` 创建一个窗口,`Ctrl-b %` 拆分一个窗格。

### 7. 任务运行器:`make`(或 `just`)

当你每天都要输入同样的三条命令时,就把它们放进 `Makefile`(一个由命名的*目标(target)* 组成的文本文件,每个目标带有要运行的命令,由 `make` 程序使用)。它为队友、CI 和 AI 智能体记录了项目如何构建、测试和运行("提交前运行 `make check`")。

```make
test:
	pytest -q

lint:
	ruff check src/

check: lint test        # `make check` runs lint, then test

.PHONY: test lint check
```

(`pytest` 运行项目的测试;`ruff` 检查风格问题;`.PHONY` 表示这些名字是任务,而不是文件。)配方行必须以一个 **tab** 开头。`make -n check` 会打印将要运行的内容,但不实际运行。

### 8. 安全的 shell 脚本

*Bash* 是最常见的 shell。*shell 脚本*是一个自上而下运行的命令文件。Bash 的默认行为是危险的:错误会被忽略,未设置的变量会展开为空字符串,管道中的失败会消失不见。

```bash
#!/bin/bash                               # first line: which program runs this file
set -euo pipefail                         # -e exit on error, -u unset vars are errors, pipefail
BUILD_DIR="${1:?usage: clean.sh BUILD_DIR}"   # required argument with a clear message
rm -rf -- "$BUILD_DIR/out"                # quoted; -- stops option parsing
```

(`"${1:?msg}"` 是第一个实参,如果缺失就停止并显示 `msg`;`rm -rf` 递归删除文件夹且不要求确认;用 `"..."` *加引号*能让带空格的值保持为一个整体。)如果没有这些保护,不带实参运行 `clean.sh` 会把 `$BUILD_DIR/out` 展开成 `/out`,即文件系统的根目录。没有 `pipefail` 时,`false | true` 会报告成功。在 `f="my notes.txt"` 的情况下,不加引号的 `ls $f` 会去找两个文件。对每个脚本,尤其是 AI 写的脚本,都要运行 [ShellCheck](https://www.shellcheck.net/)(`shellcheck script.sh`);它能抓住上述所有问题。

**何时停止写 shell:** 一旦脚本需要数据结构、真正的错误处理,或超过大约 50 行,就切换到 Python。

## 我们略过的内容(及原因)

- **高级 awk/sed 编程和正则高尔夫。** 单行命令就够了;更大的东西属于 Python。
- **shell 定制(提示符、dotfile 框架)。** 有当然好,但属于个人偏好;它不影响正确性。
- **每个工具的每个标志。** 你学的是如何快速找到标志(`--help`、`man`、`tldr`),而不是去背它们。
- **vim/emacs 作为编辑器。** 你应该知道如何退出 vim(`Esc`,`:q!`),因为你会通过 `git commit` 落入其中;编辑器的选择在 T4 中讲。

## AI 如何出错

| 失败 | 示例 | 检测 / 预防 |
|---|---|---|
| **子串匹配** | `grep 503` 还会匹配用户 `u0503` 和延迟 `1503`(295 行,而真实值是 247) | 匹配字段:`'"status":503'`,或使用 `jq` |
| **`uniq` 前不 `sort`** | 统计的是连续段,而不是总数 | 每个 `uniq -c` 前面都需要 `sort` |
| **字典序与数值排序** | `sort` 把 `992` 排在 `7231` 之后 | 对数字使用 `sort -n` |
| **未加引号的变量** | `DIR` 为空时的 `rm -rf $DIR/` | 一切都加引号;`set -u`;ShellCheck |
| **静默失败** | `curl URL > out.json` 在 500 时也"成功" | `curl -f`、`set -euo pipefail` |
| **GNU 与 BSD 标志** | `sed -i 's/a/b/' f` 在 macOS 上失败;`date -d` 在 macOS 上不存在 | 在*你自己的*机器上查看 `--help` |
| **编造的标志** | `rg --json-path`(不存在) | 运行 `--help`;绝不要相信你没在文档中见过的标志 |
| **`curl \| sh` 安装**(盲目运行下载来的脚本;`sudo` = 以管理员权限运行) | "用 `curl https://… \| sudo bash` 安装" | 先下载,阅读,再运行,或使用包管理器 |
| **破坏性的"清理"** | 在错误的目录中执行 `find . -name '*.log' -delete` | 先不带 `-delete` 运行;检查 `pwd` |
| **挂起的命令** | 在智能体 shell 中不带路径的 `rg pattern` 在 stdin 上等待;脚本中的 `tail -f` | 始终传入路径;在自动化中避免跟随模式 |

## 实验(开源 LLM)

### 实验 T5.1:日志侦探

- **目标:** 只用命令行工具回答关于一份 12,000 行合成应用日志的 12 个问题,然后审查 AI 写的管道。
- **准备:** [`lab/make_logs.py`](lab/make_logs.py) 生成 `app.log.jsonl`;[`lab/questions.md`](lab/questions.md) 给出问题;[`lab/check_answers.py`](lab/check_answers.py) 检查答案。AI 环节使用任何 7B 以上的本地模型。
- **步骤:** 按 `questions.md` 进行。第 1 部分:只用管道回答。第 2 部分:让模型为三个难题写单行命令,在运行之前预测每一级,然后运行它们,并在另一个种子生成的日志上也试一试。第 3 部分:写一份由命令支撑的五句话事故摘要。
- **要留意什么:** 上面的 AI 失败表。日志中包含一次真实的事故和一个被限流的机器人,因此摘要有正确答案。
- **交付物:** `commands.md`、`my_answers.txt`、检查程序的输出、AI 环节笔记和摘要。

### 实验 T5.2:用 curl 与 API 对话

- **目标:** 在终端中探索一个陌生的 HTTP API。
- **准备:** 你的 P2 服务,或 `modules/12-networking-and-the-web/lab/tiny_api.py`,运行在 `127.0.0.1` 上。
- **步骤:**
  1. 对三个端点使用 `curl -v`。为一个完整的请求/响应加注释:哪些行是发送的,哪些是接收的,每个头是什么意思。
  2. 发送带 JSON 请求体的 POST,一次不带认证头,一次带上。记录状态码。
  3. 用 `-w` 测量每个端点的 `time_connect`、`time_starttransfer` 和 `time_total`。哪个慢,时间花在哪里?
  4. 让你的模型写一个 shell 脚本来"检查 API 是否健康,否则以非零退出码退出"。评审它:它用了 `-f` 吗?`--max-time` 呢?`set -euo pipefail` 呢?补上缺少的部分,并通过停掉服务器再运行脚本来证明。
- **交付物:** 带注释的会话记录、计时表,以及评审后的脚本(含修改前后对比)。

### 实验 T5.3:让它可重复

- **目标:** 把你项目的日常命令固化到 `Makefile` 和一个安全的脚本中。
- **步骤:** 在你的 P1 仓库中添加 `make test`、`make lint`、`make run` 和 `make check` 目标。编写 `scripts/reset_index.sh`,它删除并重建搜索索引,要求使用严格模式、必需实参检查和试运行(dry-run)标志。让 AI 写同样的脚本,并对比两者的 diff。如果能安装 ShellCheck,就对两者都运行它。
- **交付物:** `Makefile`、两个脚本,以及重要差异的清单。

## 评审清单

- [ ] 每个模式匹配的是你所指的**字段**,而不是碰巧出现在别处的子串吗?
- [ ] 每个 `uniq` 前面都有 `sort` 吗?数值数据是用 `-n` 排序的吗?
- [ ] 所有变量都加了引号吗?脚本是以 `set -euo pipefail` 开头的吗?
- [ ] 脚本中的 `curl` 调用使用了 `-f` 和 `--max-time` 吗?
- [ ] 破坏性命令(`rm`、`find -delete`、`sed -i`、`rsync --delete`)是否先有预览或试运行?
- [ ] 每个搜索命令都传入了显式路径(没有意外读取 stdin)吗?
- [ ] 这些标志在将运行它的平台(macOS、Linux 或 CI 镜像)上有效吗?
- [ ] 没有在命令行上键入秘密信息;令牌来自环境变量。
- [ ] 没有在不了解其作用的情况下使用 `curl | sh`、`sudo` 或全局安装。

## 练习

1. 预测 `printf 'b\na\nb\n' | uniq -c` 的输出,再预测 `printf 'b\na\nb\n' | sort | uniq -c` 的输出。
2. `rg -c 503 app.log.jsonl` 打印 295,但状态码为 503 的响应有 247 个。给出一行可能被匹配的两个不同原因,并写一个只统计状态码的命令。
3. 写一个 `jq` 过滤器,打印每个慢于 1000 ms 的 `POST` 的 `request_id`。
4. 一位队友的脚本运行 `curl -s "$URL" > data.json && python3 process.py data.json`。服务器返回 500,`process.py` 在处理 HTML 时崩溃。用一个标志修复脚本。
5. 解释 `rsync -av src lab:app/` 和 `rsync -av src/ lab:app/` 各自有何不同。
6. 找出缺陷:在含有 `my notes.txt` 的文件夹上运行 `for f in $(ls *.txt); do wc -l $f; done`。把它正确地重写。
7. ★ 用一条管道计算每个服务的 p99 延迟(提示:用 `jq -r` 取两个字段,`sort -k1,1 -k2,2n`,`awk`)。
8. ★ 一个智能体为了"清理临时文件"提出了 `find / -name '*.tmp' -mtime +1 -exec rm {} \;`。列出你看到的所有风险,并写出一个更安全的版本。
9. 写一个带有 `test`、`lint` 和 `check` 目标的 `Makefile`,其中 `check` 依赖另外两个。`make -n check` 会打印什么?
10. 在一次 40 分钟的数据迁移期间,你的 SSH 连接断开了。你本应一开始就做什么?你会用哪三条命令回到原来的会话?

## 关键要点

- 深入掌握少数几个工具:`rg`、`jq`、`sort | uniq -c`、`awk`、`curl`、`ssh`、`tmux`、`make`。它们能在几秒钟内回答大多数日常问题。
- **逐级阅读每一条管道。** 预测每一级的输出;这就是你抓住 AI 微妙错误的方法。
- 匹配**字段**,而不是子串;先排序再 `uniq`;对数字用 `-n` 排序。
- 脚本中的 `curl` 需要 `-f` 和 `--max-time`。Bash 脚本需要 `set -euo pipefail` 和加引号的变量。
- 私钥和令牌永远不离开你的机器,也永远不要放进 AI 聊天。
- 预览每一条破坏性命令。任何你无法逐级解释的命令,都是你不该运行的命令。

## 延伸阅读

- [The Missing Semester of Your CS Education](https://missing.csail.mit.edu/)(MIT):shell、数据整理、命令行环境
- [ripgrep 用户指南](https://github.com/BurntSushi/ripgrep/blob/HEAD/GUIDE.md)
- [jq 手册](https://jqlang.github.io/jq/manual/)
- [Everything curl](https://everything.curl.dev/)(Daniel Stenberg)
- [ShellCheck](https://www.shellcheck.net/) 及其常见 bash 错误的 wiki
- [The Art of Command Line](https://github.com/jlevy/the-art-of-command-line)
