# 工具箱 T1:Git 基础

> **幻灯片:** [讲义幻灯片](../../slides/T1-git-foundations/index.html),含动画提交图和真实的终端演示
> **替代 / 浓缩:** “the missing semester”中的版本控制部分,以及软件工程课程中的 git 章节。建立在[模块 04](../../modules/04-tools-of-the-trade/)对 git 的介绍之上。
> **时间:** 90 分钟工作坊(第 1 学期第 5 周实验课)外加 2–3 小时练习
> **先修要求:** [04 工程师的工具](../../modules/04-tools-of-the-trade/)(shell 基础、第一次提交)

## 关键术语(通俗说明)

你会在最初几分钟遇到这些词。每个词在第一次使用的地方还会再解释一遍。

- **终端 / shell / 命令行(CLI):** 一个让你输入命令而不是点击的文字窗口。*shell* 是读取你输入并执行的程序。*命令*是一条指令,例如 `git status`。命令名后面的词是*参数*(要操作的对象)和*标志*(改变行为的选项,用短横线书写,如 `-p` 或 `--staged`)。模块 04 和 [T5](../T5-command-line-power-tools/) 会系统地讲 shell。
- **仓库(“repo”):** 一个项目文件夹加上它完整的已保存历史。Git 把历史保存在项目内一个名为 `.git` 的隐藏文件夹中。
- **提交(commit):** 整个项目的一份已保存快照,带有作者、日期和信息。历史就是一条提交链。
- **工作区(working tree):** 你能看到并编辑的普通文件和文件夹。
- **暂存区(staging area,也叫 index):** 一个用来组装下一次提交的等候区。保存之前,你可以选择哪些改动放进去。
- **差异(diff):** 一个文件两个版本之间不同行的列表(`-` 行表示删除,`+` 行表示新增)。
- **分支(branch):** 一条工作线的可移动名字,让你可以尝试新东西而不干扰主线。
- **`HEAD`:** git 的“你在这里”标记:你的工作区所基于的那个提交(通常通过某个分支指向)。
- **远程仓库(remote):** 存放在别处(例如 GitHub)的仓库副本。它在 [T2](../T2-git-collaboration/) 中才重要;本工作坊只在本地进行。
- **哈希(hash):** 由某些内容计算出的一长串代码,如 `4d859fb...`。相同内容得到相同哈希;任何改动都会得到完全不同的哈希。Git 用哈希作为 ID,通常可以缩短为 7 个字符。

## 为什么这很重要

当 AI 智能体(一个读取并编辑你的文件、替你运行命令的程序)编辑你的项目时,git(一个记录项目每个已保存版本的工具)是“智能体改进了我的代码”与“智能体悄悄改了十二个文件,我分不清是哪处改动弄坏了测试”之间唯一的屏障。本课程中的每一个安全习惯都依赖 git:审查改了什么(`git diff`)、让改动小而可分离(提交)、在隔离环境中尝试有风险的想法(分支),以及回到已知良好的状态(历史)。

模块 04 介绍了这些命令。(这里的*工具*只是指你运行的一个程序;*版本控制*指保留一份改动的历史记录。)本工作坊在其下构建**心智模型**。只死记命令而不懂模型的工程师,第一次看到 git 输出意外内容时就会慌,并且会照搬 AI 建议的任何命令,而其中有时就包括 `git reset --hard`。理解仓库只是*链接成图的快照,加上几个可移动的标签*的工程师,则能推理任何情形,包括从未见过的情形。

看一个具体场景。一个智能体“修复”了一个缺陷,同时还重新格式化了一个文件、重命名了一个函数、添加了一条调试打印,并创建了一个包含 API 密钥(一种类似密码的秘密字符串,让程序能够使用付费服务)的 `.env` 文件。初学者运行 `git add . && git commit -m "fix"`(暂存当前文件夹 `.` 中的所有内容,然后,如果成功了(`&&` 表示“然后”),就用 `-m` 后面的信息提交)。而工程师会运行 `git status` 和 `git diff`,用 `git add -p` 只暂存真正的修复及其测试,忽略密钥,丢弃噪音,并提交一次干净、可评审的改动。你将在实验 T1.3 中完成这件事。

## 学习目标

学完本工作坊后,学生能够:

- **解释** git 的数据模型(git 在内部如何存储信息):blob、tree、commit、ref(分支和标签)以及 `HEAD`。
- **预测** 一条命令读取和写入三个区域(工作区、index/暂存区、仓库)中的哪些。
- **检查** 改动:精确使用 `status`、`diff`、`diff --staged`、`log` 和 `show`。
- **打造** 带有清晰信息的原子提交,用 `git add -p` 把不相关的改动分开。
- **使用** `.gitignore` 让环境、缓存、构建产物和密钥不进入历史。
- **创建并切换** 分支,并解释快进合并与三方合并的区别。
- **解决** 合并冲突,必要时综合两边的改动,拿不准时安全地中止。
- **阅读** `git log --graph` 的输出,并画出它所描述的提交图。

## 核心概念

### 1. 数据模型:图中的快照

Git 存储四类东西。其中三类是**对象**,它们是不可变的(永远不能被编辑,只能被新对象替换),并以其内容的哈希命名(**哈希**是由数据计算出的定长代码;相同数据总是得到相同的代码,哪怕只改一个字符也会得到毫不相干的代码):

| 对象 | 保存内容 | 类比 |
|---|---|---|
| **blob** | 一个文件的内容(没有名字,没有权限) | 一页纸的复印件 |
| **tree** | 一个目录列表:名字 → blob 和子 tree | 目录 |
| **commit** | 一个 tree(即快照)、父提交、作者、日期、信息 | 日志簿中一条带日期、有签名的记录 |

第四类是 **ref**:指向提交的、人类可读的名字。**ref** 只是存放在一个很小的文件中的名字。像 `main` 这样的分支是一个 ref,每当你在其上提交时它就向前移动。像 `v0.1` 这样的标签是一个保持不动的 ref。`HEAD` 是一个特殊的 ref,意思是“我现在所在的位置”。它通常指向一个分支(`ref: refs/heads/main`),而分支又指向一个提交。

```
HEAD ──► main ──► C3 ──► C2 ──► C1          (each commit points to its parent)
                   │
                   └──► tree ──► duration.py (blob)
                              └► test_duration.py (blob)
```

关键推论:

- **提交是完整的快照,不是差异。** Git 在需要时通过比较两个快照来计算差异。(内部存储经过高效压缩,但模型就是快照。)
- **哈希让历史可察觉篡改。**(*可察觉篡改*指任何改动都能被检测出来。)改动旧文件的一个字节(大致相当于一个字符),它的 blob 哈希就会变,于是 tree 哈希变,于是 commit 哈希变,它所有后代的哈希也都会变。这就是为什么“改写历史”(T2、T3)会产生带有新哈希的*新*提交。
- **分支很廉价。** 创建分支只是写入一个包含提交哈希的 41 字节的小文件(不复制任何文件)。这就是我们为每个 AI 任务都创建一个分支的原因。

你可以自己查看这些对象:`git cat-file -p HEAD` 会打印提交(`cat-file` 显示一个已存储的对象;`-p` 表示“以可读方式美化输出”),`git cat-file -p <tree-hash>` 会打印它的 tree。幻灯片会演示真实输出。

### 2. 三个区域,以及哪条命令触碰哪个区域

Git 把你的工作保存在三个地方。**工作区**是你编辑的文件。**index**(或称*暂存区*)是下一次提交的草稿。**仓库**(`.git` 文件夹)保存已保存的提交。改动从左向右流动:编辑,然后 `add`(复制到草稿中),然后 `commit`(把草稿永久保存)。

```
 working tree            index (staging area)          repository (.git)
 files you edit   ──add──►  the next commit, drafted  ──commit──►  history
       ▲                         │                                   │
       └──── restore ────────────┘◄──────── restore --staged ────────┘
```

| 命令 | 读取 | 写入 | 危险 |
|---|---|---|---|
| `git status` | 三个区域全部 | 无 | 无 |
| `git diff` | 工作区 与 index 对比 | 无 | 无 |
| `git diff --staged` | index 与上一次提交对比 | 无 | 无 |
| `git add <file>` / `git add -p` | 工作区 | index | 无 |
| `git commit` | index | 仓库(新提交),移动分支 | 无 |
| `git restore <file>` | index | 工作区 | **丢弃未提交的编辑** |
| `git restore --staged <file>` | 上一次提交 | index | 无(只是取消暂存) |
| `git switch <branch>` | 仓库 | 工作区、index、`HEAD` | 若会丢失你的编辑则拒绝执行 |

有两种 diff 很重要。(*diff* 列出变化的行:`+` 表示新增,`-` 表示删除。)`git diff` 显示你*还没有*暂存的内容。`git diff --staged` 精确显示下一次提交将包含什么。**在提交 AI 生成的工作之前,务必阅读 `git diff --staged`。**(表中的 `<file>` 和 `<branch>` 是占位符:请换成真实名称。*未跟踪*(untracked)指 git 从未被告知要记录的文件;*已跟踪*(tracked)指已经属于历史的一部分。)

### 3. 好的提交

好的提交是**原子的**:它包含一个逻辑上的改动,可以单独被理解、评审、回退(revert,用一个新提交来撤销)或 cherry-pick(复制到另一个分支)。“修复舍入缺陷并为它添加一个测试”是原子的。“修复舍入、重命名辅助函数、重新格式化文件并升级依赖”是四次提交。

大多数团队采用的信息约定:

```
Reject durations with surrounding spaces        ← summary: imperative, ≤ ~60 chars, no period

The spec (rule 4) says " 1h" is invalid, but the parser
silently stripped whitespace. Callers relied on the error
to catch copy-paste mistakes in config files.   ← body: why, not how; wrap at ~72

Refs: #42                                        ← optional trailer: link to an issue (a tracked bug or task)
```

把摘要写成一条指令(“Add”、“Fix”、“Reject”),就像在补全这句话:“If applied, this commit will…”。一些团队使用 [Conventional Commits](https://www.conventionalcommits.org/) 前缀(`fix:`、`feat:`、`docs:`)。遵循你所在团队的约定。

**`git add -p`**(“patch”)逐个遍历每个改动的*块*(hunk,一段连续的改动行),并询问是否暂存。这是把智能体混杂的改动拆成干净提交的办法:暂存缺陷修复(`y`),跳过调试打印(`n`),拆分过大的块(`s`),或退出(`q`)。把它与 `git restore -p` 搭配使用,可以交互式地丢弃不想要的块。

### 4. `.gitignore`

`.gitignore` 列出 git 永远不应跟踪的路径模式:

```gitignore
.venv/
__pycache__/
*.pyc
.env
dist/
.DS_Store
```

- 模式:`*` 匹配任意字符(`*.pyc` 表示每一个以 `.pyc` 结尾的文件),末尾的 `/` 表示文件夹。依次是:`.venv/` 是 Python 虚拟环境(一个存放已安装库的私有文件夹),`__pycache__/` 和 `*.pyc` 是 Python 自动生成的缓存文件,`.env` 存放密钥,`dist/` 是构建产物(生成的文件),`.DS_Store` 是 macOS 产生的杂物。
- 要在第一次提交**之前**添加它。忽略一个已被跟踪的文件不会有任何效果;你需要 `git rm --cached <file>`(停止跟踪它,但保留磁盘上的文件)。
- `git check-ignore -v <path>` 告诉你是哪条规则忽略了某个文件。
- **提交过的密钥就是泄露的密钥**,即使后来的提交把它删除了也一样,因为历史会保留它。要轮换密钥(创建新的并吊销旧的)。T3 会讲如何清理历史。

### 5. 分支与切换

```bash
# `#` starts a comment: text for humans that the shell ignores.
git switch -c ai/add-days     # create a branch at HEAD and move HEAD to it
git switch main               # move HEAD back; working tree updates to main's snapshot
git branch                    # list branches; * marks the current one
git branch -d ai/add-days     # delete a merged branch (-D forces, for abandoned work)
```

分支就是一个指针。当你提交时,`HEAD` 所指的分支会移动到新提交,其他分支留在原地。如果你直接检出一个提交(`git switch --detach <hash>`;“检出”(checkout)指把 `HEAD` 移到那里),`HEAD` 就指向一个提交而不是分支。这就是**分离的 HEAD**(detached HEAD):用来四处看看没问题,但在那里做的提交不在任何分支上,所以在切走之前要先创建一个分支(`git switch -c rescue`)。

### 6. 合并

**合并**(merge)是把另一个分支的工作并入当前分支。

**快进(fast-forward)。** 如果自你创建分支以来 `main` 没有移动,合并只是把 `main` 指针向前滑动到你的分支末端。不会创建新提交。

**三方合并**(之所以这么叫,是因为 git 比较三个快照:两个分支末端以及它们共同的起点)。如果两个分支都有新提交,git 会找到它们的**合并基点**(merge base,即最近的共同祖先:两个分支都由其派生的最新提交),并相对于它合并两组改动,产生一个有两个父提交的**合并提交**。

```
before:            C1 ── C2 ── C4  (main)          after:  C1 ── C2 ── C4 ── M  (main)
                          \                                        \         /
                           C3  (days)                               C3 ─────     (days)
```

如果你的团队希望即使可以快进也要产生合并提交,让分支在历史中保持可见,请使用 `git merge --no-ff`。

### 7. 冲突

当两边改动了同样的行(或者一方编辑了另一方删除的文件),git 无法知道正确的结果时,就会发生冲突。Git 会停下来,标记文件,把决定留给你:

```
<<<<<<< HEAD
    text = text.lower()
=======
    if text.strip() != text:
        raise ValueError("no surrounding spaces")
>>>>>>> strict
```

步骤如下:

1. `git status` 列出有冲突的文件(`UU` 表示“两边都修改了”)。标记含义:`<<<<<<< HEAD` 开始你当前这一边,`=======` 分隔两边,`>>>>>>> strict` 结束另一边(`strict` 是另一个分支的名字)。
2. 对每个文件,决定正确的综合结果。这是一个**设计决策**,不是文字编辑的杂活。在这个例子中,正确答案是*两个*改动都保留。只保留任何一边都会悄悄删掉一个功能。有时综合后各行的顺序也很重要;在实验 T1.2 中,折扣必须在舍入之前应用。
3. 删除标记,然后运行测试(自动检查你的代码仍能正常工作的程序)。
4. `git add <file>` 把它标记为已解决。`git commit` 完成合并。
5. 拿不准?`git merge --abort` 会把一切恢复到合并之前的状态。

### 8. 阅读历史

```bash
git log --oneline --graph --all     # --oneline: one line per commit; --graph: draw branches; --all: include every branch
git log -p -- duration.py           # (`--` ends the options; what follows is a file) every change to one file, with diffs
git show <hash>                     # one commit: message and diff
git show v0.1:duration.py           # a file as it was at a tag or commit
```

在 `--graph` 输出中,`*` 是一个提交,`|` 延续一条历史线,`/` 和 `\` 是历史分叉和汇合的地方,合并提交有两条线汇入。练习根据文本输出在纸上画出图,以及反过来根据图写出输出。

### 9. 标签

`git tag -a v0.1 -m "First usable parser"` 创建一个附注标签(`-a` = 附带一条存储的信息,`-m` = 信息内容):它是某个提交的永久名字,用来标记发布版本(交给用户的版本)。与分支不同,标签不会移动。

### 10. Git 作为 AI 工作的安全网

模块 04 中的工作流,现在有了理由:

| 习惯 | 原因 |
|---|---|
| 在提示智能体**之前**提交一个干净的状态 | 你总能回到它 |
| 每个 AI 任务一个分支(`ai/<task>`) | 糟糕的尝试直接删除,而不用去理清 |
| 每次智能体运行后执行 `git status` + `git diff` | 你会看到它碰过的*所有*东西,包括你没让它碰的文件 |
| 用 `git add -p` 只暂存你审查过的内容 | 未经审查的块永远不会进入历史 |
| 带有“为什么”的小提交 | 便于评审、回退和 bisect(通过依次测试提交来找出引入缺陷的那一个提交;模块 22) |
| 未经你批准,绝不让智能体运行 `reset --hard`(丢弃所有未提交的工作)、`clean -fd`(删除未跟踪的文件)或 `push --force`(覆盖远程仓库的历史) | 这些会毁掉工作(T3 讲恢复) |

## 我们跳过什么(以及原因)

- **底层命令(plumbing commands)**(低层内部命令;日常使用的称为“porcelain”)(`hash-object`、`update-ref`、`read-tree`)。我们只用一次 `cat-file` 来看模型,这就够了。
- **Packfile 和增量压缩。** 它们是存储细节,不改变你使用 git 的方式。
- **图形界面客户端。** 使用它们没问题,但它们隐藏了模型。先学 CLI(命令行界面),因为 AI 智能体用的也是它。
- **远程仓库、变基(把提交在新的基点上重放)和拉取请求(在托管网站上提议合并某个分支)。** 这些在 [T2](../T2-git-collaboration/) 中讲。
- **深入的撤销(`reset` 的各种模式、`reflog`(`HEAD` 去过哪里的私有日志)、`bisect`、`stash`(临时搁置未提交的工作))。** 这些在 [T3](../T3-git-recovery-and-power-tools/) 中讲。

## AI 会在哪里出错

| 失误 | 表现 | 检测 / 预防 |
|---|---|---|
| **对所有内容 `git add .` / `commit -a`** | 调试打印、缓存、`.env` 和无关的编辑都落进同一次提交 | 每次提交前阅读 `git status` 和 `git diff --staged`;使用 `add -p` |
| **含糊的信息** | “Update files”、“fix”、“changes” | 自己重写;信息是写给未来评审者看的 |
| **巨大的混合提交** | 一次提交因 4 个原因改动 30 个文件 | 要求智能体每次提交只做一件事,或用 `add -p` 拆分 |
| **通过选一边来“解决”冲突** | 智能体保留 `HEAD` 而删掉传入的改动(或反之);测试仍然通过,因为针对丢失功能的测试也被一并丢掉了 | 阅读两边;检查两个功能是否仍然可用;运行完整的测试套件 |
| **遗留冲突标记** | `<<<<<<<` 被提交进源代码 | `git diff --check`;测试或 linter(标出可疑代码的程序)失败;提交前搜索标记 |
| **破坏性的“修复”** | 建议用 `git reset --hard` 或 `git checkout -- .` 来“清理” | 问清会丢失什么;优先使用 `git stash` 或新分支 |
| **提交密钥** | `.env` 或粘贴进配置的密钥被跟踪 | 先写 `.gitignore`;检查 `git status` 中的新文件;任何被提交的密钥都视为已泄露 |
| **幻觉出的标志** | 看似合理但并不存在的选项(AI 的“幻觉”= 自信地编造),或来自其他 git 版本的选项 | `git <cmd> -h`;在临时仓库上试一试 |

## 实验

在实验中,`~` 表示你的主目录,`mkdir -p` 创建文件夹(及其父目录),`cd` 进入一个文件夹,`cat` 打印文件,`&&` 只在前一条命令成功时才运行下一条。`git init -b main` 创建一个新的空仓库,其第一个分支名为 `main`。`python3 file.py` 运行一个 Python 程序。所有实验都离线运行。[`lab/`](lab/) 中的场景脚本用一个通用的 `Student` 身份构建练习仓库。它们绝不会读取或更改你的全局 git 配置,并且拒绝在已有仓库内运行,所以请在类似 `~/git-practice/` 的地方创建它们。

### 实验 T1.1:查看仓库内部(20 分钟)

- **目标:** 把命令与数据模型联系起来。
- **准备:** 任意终端。可选:最后一步使用通过 Ollama(一个运行此类模型的程序)运行的小型本地模型(在你自己的电脑上运行的 AI;“3B–7B”指其规模,单位为十亿参数)。
- **步骤:**
  1. `mkdir -p ~/git-practice/inside && cd ~/git-practice/inside && git init -b main`。
  2. 创建几行内容的 `duration.py`。运行 `git status`、`git add duration.py`,再次 `git status`。写下每条命令之后哪个区域发生了变化。
  3. 提交。运行 `git cat-file -p HEAD`,然后对 tree 哈希执行 `cat-file -p`,再对 blob 哈希执行。画出 commit → tree → blob 示意图。
  4. 修改一行并再次提交。重复步骤 3。哪些哈希变了?如果你有第二个未改动的文件,哪些保持不变?
  5. 运行 `cat .git/HEAD` 和 `cat .git/refs/heads/main`。创建一个分支,再看一遍。
  6. 问一个本地模型:“Explain what a git commit contains.”利用你在步骤 3–5 中看到的内容,把它回答中的每个论断标为正确或错误。
- **观察要点:** 小模型常常声称提交存储的是差异,或者分支是文件的副本。
- **提交物:** 你的示意图,以及加了批注的模型回答。

### 实验 T1.2:解决一个真实的冲突(25 分钟)

- **目标:** 通过理解两边来解决冲突,而不是随便选一边。
- **准备:** `lab/make_conflict_scenario.sh ~/git-practice/conflict`
- **步骤:**
  1. `cd ~/git-practice/conflict && git log --oneline --graph --all`。画出图。哪个提交是合并基点?
  2. 先阅读两边:`git diff main...ai/student-discount`(三个点表示“分支自合并基点以来的改动”)以及 `git diff ai/student-discount...main`(`main` 自基点以来的改动)。
  3. `git merge ai/student-discount`(把那个分支合并到你当前所在的分支)。记下哪个文件有冲突,哪个自动合并了。
  4. 试一下 `git merge --abort`,用 `git status` 确认你回到了起点,然后再次合并。
  5. 让一个 AI 助手解决冲突。粘贴有冲突的文件。对*它的*解决结果运行 `python3 check.py`。它保留了两个改动吗?它把舍入和折扣的顺序弄对了吗?
  6. 自己解决,直到 `check.py` 打印 OK,然后 `git add` 并 `git commit`。画出最终的图。
- **提交物:** AI 的解决结果、它对应的 `check.py` 结果、你的解决结果,以及最终的 `git log --graph`。

### 实验 T1.3:收拾智能体留下的烂摊子(35 分钟)

- **目标:** 把智能体杂乱的工作区整理成干净、经过审查的提交。
- **准备:** `lab/make_ai_mess_scenario.sh ~/git-practice/mess`
- **步骤:**
  1. `git status` 和 `git diff`。列出每一处改动,并把每一处归类为*保留*(真正的修复或测试)、*丢弃*(调试输出、未被要求的重命名)或*绝不提交*(密钥、缓存)。
  2. 创建一个 `.gitignore`,把 `.env` 和 `__pycache__/` 排除在外。用 `git status` 和 `git check-ignore -v .env` 确认。
  3. 用 `git add -p report.py` **只**暂存对空列表的修复。添加 `test_report.py`。检查 `git diff --staged`,然后用一条好的信息提交。
  4. 单独提交 `.gitignore`。
  5. 用 `git restore -p report.py` 丢弃调试打印和重命名。为什么这个重命名看起来无害却很危险?(提示:谁在调用 `summarize`?)
  6. `git log --stat`(`--stat` 添加每个文件的改动行数摘要)应当恰好显示两个小提交,其中没有密钥。
- **提交物:** `git log --stat` 的输出、你的保留/丢弃/绝不提交表格,以及一句话说明为什么要丢弃这个重命名。

## 评审清单

提交之前,尤其是对 AI 生成的改动:

- [ ] `git status`:我认得每一个被修改和新增的文件吗?
- [ ] `git diff --staged`:每一行已暂存的内容都是我审查过并且有意为之的吗?
- [ ] 没有调试输出(临时的 `print` 行)、被注释掉的代码或冲突标记(`git diff --check`)
- [ ] 没有密钥、环境、缓存或构建产物,并且 `.gitignore` 已覆盖它们
- [ ] 每次提交一个逻辑改动;信息摘要说明做了什么,正文说明为什么
- [ ] 测试在*已暂存的*提交上通过(而不只是在你的工作区里)
- [ ] 合并之后:两边的功能仍然可用,它们的测试仍然存在

## 练习

1. 一位队友说“git 存储的是各版本之间的差异”。解释 git 实际存储的是什么,以及在文件被重命名时这个区别为什么重要。
2. 你运行 `git add duration.py`,然后再次编辑 `duration.py`,然后 `git commit`。提交的是哪个版本?你本来该如何预见这一点?
3. 预测在以下操作之后 `git status --short`(紧凑状态:每个文件两个字母,先是已暂存列,然后是未暂存列)的输出:创建 `a.py`,`git add a.py`,编辑 `a.py`。(答案:`AM a.py`。这两个字母是什么意思?)
4. 画出以下输出所描述的提交图,并指出这两个分支的合并基点:
   ```
   *   4c0ef7d Merge branch days
   |\
   | * 0d27728 Support days
   * | cd54fce Add README
   |/
   * 4d859fb Test hours-only input
   ```
5. 分支 `feature` 比 `main` 领先 3 个提交,而 `main` 没有新提交。`git switch main && git merge feature` 会做什么?会创建多少个新提交?
6. ★ 两个分支都在同一个文件末尾添加了一个不同的函数。git 会报告冲突吗?在临时仓库上试一试并解释结果。
7. 重写这些提交信息:“fix”、“updated stuff”、“WIP do not merge”、“Changed parse_duration function to now handle the days unit by adding a new branch in the code”。
8. 一个智能体在三次提交之前提交了 `.env`,之后又删除了它。密钥安全吗?你首先做什么?(答案:轮换密钥,*然后*再操心历史。)
9. ★ 你处于分离的 HEAD 状态,并做了两次提交。在切回 `main` 之前,你如何保住它们?

## 关键要点

- 仓库是**图中的快照(提交)**,加上**可移动的标签**(分支)和 `HEAD`。
- 要知道每条命令触碰哪个区域:工作区、index 还是仓库。
- `git diff --staged` 精确显示你即将提交的内容。每次都要读它,尤其是对 AI 的工作。
- 提交应当是**原子的**,信息要侧重**为什么**。用 `git add -p` 做到这一点。
- 冲突是**决策**。有意识地综合两边,运行测试,拿不准时使用 `merge --abort`。
- 先写 `.gitignore`。被提交的密钥就是泄露的密钥。

## 延伸阅读

- Scott Chacon 和 Ben Straub,[*Pro Git*](https://git-scm.com/book/en/v2),第 1–3 章和 10.1–10.3(Git 内部原理:对象与引用)。
- [Git Magic](http://www-cs-students.stanford.edu/~blynn/gitmagic/),对该模型的简短而直观的介绍。
- MIT,[The Missing Semester: Version Control (Git)](https://missing.csail.mit.edu/2020/version-control/),一堂以数据模型为先的讲座。
- Chris Beams,[How to Write a Git Commit Message](https://cbea.ms/git-commit/)。
- `git help everyday`,git 自带的最常用命令清单。
