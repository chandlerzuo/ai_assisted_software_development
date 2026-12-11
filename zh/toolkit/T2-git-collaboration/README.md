# 工具箱 T2:Git 协作

> **幻灯片:** [讲义幻灯片](../../slides/T2-git-collaboration/index.html),含 push、fetch 和 rebase 的动画以及真实的双人开发演示
> **替代 / 浓缩:** 软件工程课程中的团队工作流和代码评审机制,以及工程师通常在加入团队第一个月学到的内容。
> **时间:** 90 分钟工作坊(第 1 学期第 6 周实验课)外加 2–3 小时练习
> **先修要求:** [T1 Git 基础](../T1-git-foundations/)

## 为什么这很重要

软件是一项团队运动,而 git 就是团队传球的方式。在公司的第一天,你会克隆一个有数百名工程师向其推送的仓库,发起拉取请求,收到评审意见,因为 `main` 前进了而更新你的分支,并与一个素未谋面的人解决冲突。一旦你能在脑中描绘出正在发生的事,这一切都不难:**同一个提交图的多个副本,通过在它们之间移动提交和标签来保持同步。**

AI 让协作规范变得更重要,而不是更不重要。智能体产出改动的速度比人评审的速度更快,所以拉取请求成为主要的检查点,由人来决定什么进入共享历史。拥有推送权限的智能体也能在几秒钟内造成真正的破坏。对共享分支执行 `git push --force` 可以从服务器上抹掉队友的工作,而推送到公开远程仓库的密钥在几分钟内就会被泄露,因为机器人会持续扫描密钥。

P1 将在下周开始,从 P1 起,项目的每一次改动都要通过经过评审的拉取请求合入。本工作坊就是操作手册。

**T1 中的关键术语,每个一行**(复习;T2 建立在它们之上):

- **仓库(repository):** 一个项目文件夹加上它完整的已记录历史,存放在隐藏的 `.git` 文件夹中。
- **提交(commit):** 项目的一份已保存快照,带有信息、作者和一个称为**哈希**(hash)的唯一 ID(一个像 `3dd30fd` 这样的长字符串,由提交的内容计算得出)。
- **分支(branch):** 指向某个提交的可移动标签。`main` 是主分支的惯用名称。
- **HEAD:** 表示你当前位于哪个提交或分支的标签。
- **工作区(working tree):** 你看到并编辑的实际文件。**暂存区(staging area):** 在 `git commit` 记录改动之前,`git add` 把改动放入的等候室。
- **差异(diff):** 两个版本之间逐行的差别。
- **合并(merge):** 把两条工作线结合起来。**冲突**(conflict)是指两边改动了同样的行,需要人来选择。

T2 新增的:**远程仓库**(remote,仓库的另一份副本,通常在服务器上)、**拉取请求**(pull request)、**CI**、**复刻**(fork)和**受保护分支**(protected branch),每个都在下文首次出现的地方定义。

## 学习目标

学完本工作坊后,学生能够:

- **解释** 远程仓库、远程跟踪分支(`origin/main`)和上游跟踪(upstream tracking),并预测 `fetch`、`pull` 和 `push` 会改变什么。
- **从被拒绝的 push 中恢复**:先 fetch,然后合并或变基。
- **端到端地运行** 功能分支 / 拉取请求工作流,可以用裸仓库离线完成,或用 GitHub 在线完成。
- **选择** 合并还是变基,并运用黄金法则:绝不改写别人已有的历史。
- **整理** 分支:在评审之前用交互式变基。
- **使用** `--force-with-lease` 而不是 `--force`,并解释二者的区别。
- **描述** 受保护分支、必需检查和主干开发(trunk-based development)。
- **隔离** AI 智能体的工作,使每个智能体任务成为一个可评审的拉取请求。

## 核心概念

### 1. 远程仓库是图的其他副本

**远程仓库**(remote)是另一份仓库副本的一个有名字的地址(一个 URL,或仅仅是一个文件夹路径),存放在 GitHub(一个托管 git 仓库的网站)、公司服务器,或者只是另一个文件夹中。**ref** 是 git 对标签的统称,例如指向某个提交的分支名。`git clone`(下载仓库的完整副本)会创建一个名为 `origin` 的远程仓库,并记录它来自何处。

```
           your laptop                                   origin (e.g. GitHub)
 main ─────────────► C3                                  main ──► C4
 origin/main ──────► C2   ◄── last time you fetched, origin's main was here
```

- **`origin/main`** 是一个*远程跟踪分支*:你本地对上一次与 `origin` 通信时 `main` 所在位置的记忆。它只在你 `fetch`、`pull` 或 `push` 时才会移动。
- **上游跟踪**把你本地的 `main` 与 `origin/main` 关联起来,这样 `git status` 就能显示 `ahead 1, behind 1`,而单独一个 `git push` 也知道该推送到哪里。第一次用 `git push -u origin <branch>` 来设置。
- *领先*(ahead)表示你有远程仓库没有的提交;*落后*(behind)表示远程仓库有你没有的提交。
- `git branch -vv` 显示每个分支的上游以及领先/落后的数量。

### 2. Fetch、pull、push

| 命令 | 作用 | 会改变你的文件吗? |
|---|---|---|
| `git fetch` | 下载新提交并更新 `origin/*` 引用 | 不会。始终安全。 |
| `git pull` | 先 `fetch`,然后把 `origin/<branch>` 整合进你的分支(默认合并,或用 `--rebase` 变基) | 会 |
| `git push` | 上传你的提交,并请求远程仓库把它的分支移到你的提交 | 不会,只改变远程仓库 |

只有当 push 对远程仓库来说是一次**快进**时才会成功:远程仓库当前的提交必须是你的提交的*祖先*(通过沿着你的历史向后走能够到达),这样远程分支的标签只是向前滑动,不会丢失任何提交。如果队友先推送了,你的 push 就会被**拒绝**:

```
 ! [rejected]        main -> main (fetch first)
```

没有任何东西坏掉。先 fetch,整合他们的工作(合并或变基),运行测试,然后再次 push。

至少在学习阶段,比起盲目的 `git pull`,更推荐先 `git fetch`,再有意识地执行 `git merge` 或 `git rebase`。这样你能在它碰你的文件之前看到到达了什么。许多团队设置 `git config pull.rebase true` 以保持历史线性。

### 3. 用本地裸仓库充当“GitHub”

**裸**(bare)仓库有历史但没有工作区(没有可编辑的文件,只有已记录的历史),这正是服务器所保存的。你可以在一台笔记本上模拟一个团队。(`git init` 创建一个新仓库;`-b main` 把它的第一个分支命名为 `main`。)

```bash
git init --bare -b main origin.git     # the "server"
git clone origin.git alice             # developer 1
git clone origin.git bob               # developer 2
```

本工作坊的每个实验都使用这套设置,所以你不需要账号,也不需要网络。当你准备好使用真正的 GitHub 时,见 §9。

### 4. 功能分支 / 拉取请求工作流

```
1. git switch main && git pull                      start from the latest main
2. git switch -c feat/minutes-only                  one branch per change
3. …edit, test, commit (small commits)…
4. git push -u origin feat/minutes-only             publish the branch
5. open a pull request (PR): feat/minutes-only → main
6. CI runs; reviewers comment; you push fixes to the same branch
   (CI, continuous integration: a server that automatically runs the tests on every push)
7. approved + green → merge (merge commit, squash, or rebase-merge)
8. delete the branch; everyone pulls main
```

**拉取请求**(pull request,GitLab 称之为*合并请求*)不是 git 的功能。它是托管平台上的一个页面,显示两个分支之间的差异,运行自动检查,并收集评审意见。模块 17 讲*如何*评审;本工作坊讲机制。

**托管平台**(hosting platform,GitHub、GitLab、Gitea、Bitbucket)是一个存放远程仓库、并在 git 之上添加拉取请求等团队功能的网站。**评审者**(reviewer)是阅读你的 diff 并批准它或要求修改的队友。

**平台上的合并策略:**

| 策略 | 在 main 上的结果 | 适用于 |
|---|---|---|
| 合并提交(Merge commit) | 分支的提交加上一个合并提交 | 完整保留所发生的一切 |
| 压缩合并(Squash and merge) | 一个包含整个 PR 的新提交 | 分支历史杂乱;一个 PR 等于一次改动 |
| 变基合并(Rebase and merge) | 分支的提交被重放到 main 上,呈线性 | 干净的、已经是原子的提交 |

### 5. 变基与合并

两者都能整合改动。区别在于它们留下的历史。

- **合并**添加一个有两个父提交的合并提交。历史显示出分叉和汇合,并且没有任何已有提交被改变。
- **变基**(rebase)把你的提交*重放*到新的基点之上,一个接一个,创建带有新哈希的**新提交**。历史变成一条直线,就好像你一开始就是从最新的 `main` 出发的。

```
before:   A ── B ── D  (origin/main)          after rebase:  A ── B ── D ── C'  (main)
               \                                                   
                C  (main, yours)                (C is replaced by C': same change, new hash, new parent)
```

**黄金法则:绝不要对别人已经拥有的提交做变基。** 如果你对已推送到共享分支的提交做变基,所有拉取过旧提交的人手上就都有了一份分叉的副本。对你自己未推送的工作,或只有你使用的功能分支做变基,是没问题的,也很常见。

提交的哈希由它的内容*和它的父提交*计算得出,所以父提交变了,哈希也就变了。这就是被重放的提交得到新 ID 的原因。

**变基期间的冲突**一次解决一个提交:修复文件,`git add` 它,然后 `git rebase --continue`。用 `git rebase --abort` 放弃。注意,在变基期间,“ours”是你正在变基*到*其上的分支,而“theirs”是被重放的你自己的提交。这与合并正好相反,会让每个人困惑一次。

### 6. 交互式变基:评审前的整理

评审者不想读 `wip`、`fix typo` 和 `actually fix it`。在发起 PR 之前,改写你**自己的、未共享的**提交:

```bash
git rebase -i main
```

Git 会在你的文本编辑器中打开一个待办列表(`-i` 表示交互式;`main` 表示“自 `main` 以来的提交”)。每一行是一个提交和一个动词,git 自上而下运行这个列表:

```
pick 3dd30fd Parse hours
pick a99594d wip
pick 7111c08 fix typo
```

修改动词:`squash`(`s`)把一个提交并入前一个提交并合并信息;`fixup`(`f`)做同样的事但丢弃信息;`reword`(`r`)编辑信息;`drop`(`d`)删除提交;调整行的顺序就会调整提交的顺序。保存并关闭,git 就会重放这个列表。结果是一个或几个原子提交,可供评审。

### 7. 让分支保持最新,以及安全地强制推送

如果在你的 PR 开启期间 `main` 前进了,用 `git fetch && git rebase origin/main` 更新你的分支,或者如果你的团队更倾向于此,就把 `origin/main` 合并进来。变基后的分支有新的哈希,所以远程仓库上你那个分支的副本不再是你的分支的祖先。push 不再是快进,必须被*强制*(告诉它去覆盖)。

- **`git push --force`** 的意思是“让远程分支等于我的,不管现在那里有什么。”如果自你上次 fetch 以来,有队友向你的分支推送了一个提交,它会被**悄悄覆盖**。他们的提交就从服务器上消失了。
- **`git push --force-with-lease`** 的意思是“只有当远程仍在我上次看到的位置时才覆盖。”如果期间有人推送过,push 会以 `(stale info)` 被拒绝。然后你 fetch,看看他们添加了什么,把它并入(例如 `git cherry-pick <their commit>`),再次带着 lease 推送。

把 `--force-with-lease` 作为你唯一使用的强制推送方式。绝不要强制推送 `main`。

### 8. 分支模型、保护和签名

- **主干开发(trunk-based development):** 短命分支(数小时到一两天)频繁地合并进 `main`,未完成的功能藏在开关(flag,代码中用来打开或关闭某个功能的开关;模块 20)之后。大多数高绩效团队都这样工作。
- **长期分支**(例如 `develop` 分支,或持续数月的功能分支)会导致痛苦的合并和集成意外。除非有充分理由(例如维护旧版本),否则要避免。
- **受保护分支:** 托管平台上的设置,禁止对 `main` 直接推送和强制推送,并要求在合并之前有拉取请求、批准性评审,以及通过**必需的状态检查**(required status checks,即上文所述的自动 CI 测试)。正是这些护栏,使得给智能体功能分支的推送权限变得安全。
- **提交签名**(`git commit -S`,使用 GPG、SSH 或 Sigstore 密钥)以密码学方式证明谁做了某个提交(秘密密钥生成只有你能产生的签名;GPG、SSH 和 Sigstore 是密钥和签名工具的种类)。作者名只是任何人都能设置的文本,因此有些组织要求受保护分支上的提交必须签名。

### 9. 使用真正的 GitHub(可选)

当你准备好使用真正的远程仓库时:

`gh` 是 GitHub 官方的命令行程序(CLI,一种通过输入命令来运行的工具);*私有*(private)仓库只对你邀请的人可见。

```bash
gh auth login                       # once; log in to GitHub
gh repo create my-practice --private --source=. --push
gh pr create --fill                 # open a PR from the current branch
gh pr view --web                    # look at it in the browser
gh pr checks                        # CI status
gh pr merge --squash --delete-branch
```

让练习仓库保持**私有**,并且绝不推送任何包含密钥的内容。

### 10. 通过 git 与 AI 智能体协作

| 做法 | 原因 |
|---|---|
| **每个智能体任务一个分支**,命名为 `ai/<task>` | 每个任务成为一个 PR,单独评审并合并或删除 |
| **智能体只推送到自己的分支;`main` 受保护** | 失控的智能体无法破坏共享历史 |
| **小型 PR**(理想情况下改动不超过约 400 行) | 在巨大的 diff 上,评审质量会急剧下降(模块 17) |
| **多个智能体并行 → `git worktree`**(绑定到同一个仓库的额外工作文件夹) | `git worktree add ../agent-days -b ai/days main` 让每个智能体从同一个仓库获得自己的文件夹和分支(T3 会更深入) |
| **绝不给智能体能推送到 `main` 或强制推送的凭据** | 最小权限:护栏胜过良好的意愿 |
| **评审 PR 的 diff,而不是智能体的总结** | 总结描述的是它想做什么;diff 才是它做了什么 |

## 我们跳过什么(以及原因)

- **开源的 fork 工作流。**(*fork* 是你在服务器端拥有的、别人仓库的副本,在你无法推送到对方仓库时使用。)机制类似,只是多了一个远程仓库(`upstream`);一旦你为开源项目做贡献,很快就会学会。
- **子模块(submodule)和子树(subtree)。** 它们比较专门,大多数团队会避开。
- **Git LFS(大文件)。** 对媒体和数据有用,但入门级别很少需要。
- **Git flow 和发布分支模型的细节。** 主干开发是首先应学的默认方式。
- **深入的撤销、reflog、bisect、worktree 和历史清洗。** 这些在 [T3](../T3-git-recovery-and-power-tools/) 中讲。

## AI 会在哪里出错

| 失误 | 表现 | 检测 / 预防 |
|---|---|---|
| **把 `git push --force` 当作被拒绝的 push 的解决办法** | 队友的提交从服务器上消失 | 禁止对共享分支强制推送;使用 `--force-with-lease`;保护 `main` |
| **推送密钥** | `.env` 或令牌被提交并推送,现在在服务器上了 | push 前评审 `git log -p origin/main..HEAD`;密钥扫描(T3,模块 18);立即轮换 |
| **巨大且无法评审的 PR** | 一个 PR 涉及 40 个文件共 3,000 行 | 让智能体任务的范围保持小;按关注点拆分;评审者应要求拆分 |
| **通过删除另一方来“解决”冲突** | 变基期间智能体保留自己的版本并丢掉上游的改动,而构建通过了 | 阅读上游提交(`git show <hash>`);检查两种行为是否都保留;运行所有测试 |
| **对共享分支变基** | 智能体用 `rebase -i` “整理” `main` 或队友的分支,然后强制推送 | 黄金法则;分支保护 |
| **在脏工作区中盲目 `git pull`** | 意外的合并提交,或冲突与未提交的编辑混在一起 | 先提交或 stash(`git stash` 临时搁置未提交的编辑);`fetch`、检查,然后再整合 |
| **直接提交到 `main`** | 智能体的工作完全跳过评审 | 受保护分支;每个任务一个分支 |
| **自信但错误的平台命令** | 编造的 `gh` 标志或过时的界面步骤 | `gh <cmd> --help`;在私有练习仓库中试用 |

## 实验

所有实验都用 [`lab/`](lab/) 中的脚本离线运行。`make_two_devs_scenario.sh` 创建 `origin.git`(“服务器”)、`alice/`(你)和 `bob/`(你的队友)。`teammate.sh` 让 Bob 推送更多工作,这样你就能独自练习。请在任何现有仓库之外的终端(你输入命令的文字窗口;T5 会完整讲解)中运行它们,例如在 `~/git-practice/` 下。`~` 表示你的主目录,`cd` 切换文件夹,`&&` 只在前一条命令成功时才运行下一条。在下面的步骤中,`$LAB` 指这个 `lab/` 文件夹:`export LAB=/path/to/course/toolkit/T2-git-collaboration/lab`。

### 实验 T2.1:被拒绝的 push、fetch、整合(25 分钟)

- **目标:** 理解领先/落后,并用两种方式从被拒绝的 push 中恢复。
- **准备:** `$LAB/make_two_devs_scenario.sh ~/git-practice/team`
- **步骤:**
  1. `cd ~/git-practice/team/alice && git status -sb && git branch -vv`。(`-s` 是简短输出,`-b` 添加分支信息。)`[ahead 1]` 是什么意思?
  2. `git push`。阅读拒绝信息,并用一句话解释它。
  3. `git fetch`,然后 `git status -sb` 和 `git log --oneline --graph --all`(每个提交一行,以图的形式绘制,覆盖所有分支)。画出图,包括 `origin/main`。
  4. 用 `git pull --rebase` 整合。比较你的提交在前后的哈希。为什么它变了?
  5. Push。然后在 `bob/` 中运行 `git pull`,确认 Bob 看到了你的提交。
  6. 运行 `$LAB/teammate.sh ~/git-practice/team clean`,在 `alice/` 中再做一个提交,这次用合并(`git pull --no-rebase`)来整合。比较这两种历史的形状。
- **提交物:** 两张图,以及一小段说明你何时会选择每种方式。

### 实验 T2.2:干净的分支、评审、安全的强制推送(35 分钟)

- **目标:** 为评审准备分支,并安全地更新它。
- **步骤:**
  1. 在 `alice/` 中:`git switch feature/minutes-only && git log --oneline main..HEAD`。你会看到三个提交,其中两个是垃圾。
  2. `git rebase -i main`:第一个提交保持 `pick`,把 `wip` 和 `fix` 标记为 `fixup`。确认 `git log` 显示单个提交,并且测试通过。
  3. `git push -u origin feature/minutes-only`。写出你会提交的 PR 描述:做了什么、为什么、如何测试。
  4. 运行 `$LAB/teammate.sh ~/git-practice/team branch`。Bob 向你的分支推送了一个提交。
  5. 修改你的提交信息(`git commit --amend` 改写你最新的提交),然后尝试 `git push --force-with-lease`。它应该被拒绝。解释原因。
  6. `git fetch`,然后 `git log --oneline HEAD..origin/feature/minutes-only --author=Bob` 找到 Bob 的提交。用 `git cherry-pick`(把一个提交作为新提交复制到你的分支上)取过来,运行测试,并用 `--force-with-lease` 推送。确认 Bob 的测试在服务器上。
  7. 思想实验,或者在新的场景中试一试:在第 5 步中,单纯的 `--force` 会造成什么后果?
- **提交物:** 你的 PR 描述、被拒绝的 push 输出,以及最终的 `git log origin/feature/minutes-only`。

### 实验 T2.3:与他人 push 的冲突,以及在自己分支上的智能体(30 分钟)

- **目标:** 正确解决变基冲突,然后让一个 AI 任务走完 PR 工作流。
- **步骤:**
  1. 在 `alice/` 的 `main` 上:`$LAB/teammate.sh ~/git-practice/team conflict`。然后用你自己的方式编辑 `duration.py` 中同一行文档字符串,提交并推送。它被拒绝。
  2. `git pull --rebase`。解决冲突,使最终的文档字符串保留**两个**版本的信息。`git add`,然后 `git rebase --continue`,然后推送。
  3. 让一个 AI 助手解决同样的冲突(用新的场景目录重新创建它)。它保留了两处信息,还是悄悄选了一边?
  4. 为智能体创建一个 worktree:`git worktree add ../agent-days -b ai/days main`。在 *`../agent-days` 内部*运行你的编程智能体(一个替你编辑文件、运行命令的 AI 程序,例如搭配本地模型的 Aider),任务是“add support for a `d` (days) unit with tests.”
  5. 用 `git log -p main..ai/days` 评审它的提交,推送分支,并像在 PR 上一样写评审意见。只有在你会批准它的情况下才合并。
- **提交物:** 你的解决结果和 AI 的解决结果、你的评审意见,以及 `git log --oneline --graph --all`。

## 评审清单

在你 push 或发起 PR 之前:

- [ ] 先 `git fetch`。我的分支是基于当前的 `origin/main` 吗?
- [ ] `git log --oneline origin/main..HEAD`:每个提交都是原子的,并且信息良好吗?没有 `wip`?
- [ ] `git diff origin/main...HEAD`(你的分支自从与 main 分开以来的改动):这是我打算提出的改动吗?没有多余的文件和密钥?
- [ ] 整合最新的 `main` 之后测试通过
- [ ] PR 小而单一目的;描述说明了做了什么、为什么以及如何测试
- [ ] 要强制推送吗?只能是我自己的分支,而且只能用 `--force-with-lease`
- [ ] 冲突之后:两边的意图都保留了,并且我对照上游提交检查过

## 练习

1. 你的 `git status -sb` 显示 `## main...origin/main [ahead 2, behind 3]`。画出图。如果你现在 `git push` 会发生什么?
2. `main`、`origin/main` 以及 origin 服务器上的 `main` 有什么区别?`git fetch` 会改变其中哪些?
3. 你把功能分支变基到了最新的 `main` 上。为什么 `git push` 现在会失败,安全的推送方式是什么?
4. 一位队友对 `main` 做了变基并强制推送。你在旧 `main` 之上有本地提交。描述你在下一次 `git fetch` 时会看到什么,以及你将如何恢复。(提示:`git rebase --onto`,或者寻求帮助。这也正是黄金法则存在的原因。)
5. 写出 `git rebase -i` 的待办列表,把 `A: Add parser`、`B: wip`、`C: Add tests`、`D: fix test typo` 变成两个提交,“Add parser”和“Add tests”。
6. ★ 精确解释为什么 `--force-with-lease` 能保护你,并描述一个它*不能*保护的场景。(提示:后台的 `git fetch`,例如来自编辑器的,会在你没看的时候更新 `origin/*`。)
7. 你的团队使用压缩合并(见 §4)。你的 PR 分支有杂乱的提交有关系吗?哪些仍然重要?
8. ★ 为 P2 的仓库设计分支保护设置。谁可以推送到哪里,哪些检查是必需的,AI 智能体可以做什么?

## 关键要点

- 远程仓库是**同一个图的其他副本**。`origin/main` 是你对服务器的*记忆*,由 `fetch` 更新。
- push 被拒绝意味着“先整合”,而不是“强制推送”。
- **合并**保留历史;**变基**把历史改写成一条带有**新哈希**的直线。绝不要对别人已有的提交做变基。
- 评审前用 `rebase -i` 整理你的分支;评审者会读提交。
- 用 `--force-with-lease`,绝不用 `--force`,也绝不对 `main` 使用。
- 一个任务,一个分支,一个小 PR,配合受保护的 `main` 和必需的检查。这就是让 AI 智能体帮忙而不把钥匙交给它们的方式。

## 延伸阅读

- Scott Chacon 和 Ben Straub,[*Pro Git*](https://git-scm.com/book/en/v2),第 3.5–3.6 章(远程分支、变基)和第 5 章(分布式工作流)。
- [Trunk Based Development](https://trunkbaseddevelopment.com/),关于短命分支及其为何有效。
- GitHub 文档:[About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) 和 [About pull requests](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests)。
- `git help push`,尤其是 `--force-with-lease` 一节。
- Google Engineering Practices,[Small CLs](https://google.github.io/eng-practices/review/developer/small-cls.html)。
