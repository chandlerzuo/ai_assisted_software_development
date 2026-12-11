# 工具箱 T3:Git 恢复与进阶工具

> **幻灯片:** [讲义幻灯片](../../slides/T3-git-recovery-and-power-tools/index.html),含动画可视化和真实的终端输出
> **替代 / 浓缩:** 工程师通常在入职第一年里一次次慌乱中学到的“高级 git”经验。
> **时间:** 第 1 学期第 11 周。90 分钟工作坊外加 2–3 小时练习。
> **先修要求:** [模块 04](../../modules/04-tools-of-the-trade/)、[T1 Git 基础](../T1-git-foundations/)和 [T2 Git 协作](../T2-git-collaboration/)。你应当熟悉提交、分支、合并、变基、远程仓库和拉取请求。

## 本模块使用的关键术语

你在 T1 和 T2 中已经接触过提交、分支、远程仓库和变基。本模块增加以下概念,每个在首次出现的地方还会再解释一遍:

- **shell 命令:** 你在终端中输入的一行内容(T5 会深入讲终端)。`git reset --hard` 由程序 `git`、子命令 `reset` 和一个改变其行为的**标志**(选项)`--hard` 组成。
- **指针(pointer):** 一个记录某物指向哪个提交的小标签。分支只是指向某个提交的指针。
- **哈希(hash):** 唯一命名一个提交的长代码(如 `44134c6`),由其内容计算得出。Git 接受前 7 个左右的字符。
- **退出码(exit code):** 程序结束时报告的数字。按约定,`0` 表示成功,其他值表示失败。脚本、钩子和 `git bisect run` 都依赖它。
- **强制推送(force-push):** `git push --force` 让共享服务器上的分支与你的一致,即使这会丢掉别人已经下载的提交。

## 为什么这很重要

拥有 shell 访问权限(替你在终端中运行命令的能力)的 AI 智能体,可以比你阅读还快地敲出 `git reset --hard`(丢弃所有未提交的改动)或 `git clean -fdx`(删除 Git 未跟踪的每个文件,包括被忽略的文件)。害怕 Git 的工程师对此的反应,要么是永远不让智能体靠近仓库,要么是丢了一下午的工作,还不知道本来可以恢复。理解 Git 安全网的工程师则放手让智能体工作,因为几乎所有已提交的东西都不会真正丢失。

撤销错误的同样这些工具,也让你日常更快。`bisect` 用寥寥几步就能找到弄坏东西的提交。`blame` 和 pickaxe(`log -S`)告诉你谁最后改了一行,以及哪些提交添加了某段文字,让你在自己或 AI 把某行“简化”掉之前,先弄清它为什么存在。Worktree(同一仓库的额外工作文件夹)让三个智能体在三个分支上同时工作而互不干扰。钩子(Git 自动运行的小脚本)可以从源头阻止密码和 API 密钥等密钥被提交。

本模块讲的是:知道该用哪种撤销、恢复看似丢失的东西、在别人看到之前整理历史,以及追查东西在哪里、为什么发生了变化。

## 学习目标

学完本模块后,学生能够:

- **选择** 合适的撤销方式(`restore`、`reset --soft/--mixed/--hard`、`revert`、`commit --amend`),取决于想撤销什么以及它是否已被推送。
- **恢复** “丢失”的提交和被删除的分支(用 reflog,即 Git 记录 HEAD 去过哪里的日志),以及已暂存但未提交的内容(用 `git fsck`,一个仓库完整性检查器)。
- **整理** PR 之前的分支历史:使用 fixup 提交、autosquash 和交互式变基,并用 `cherry-pick` 移动单个提交。
- **定位** 引入缺陷的提交(用 `git bisect run`),以及引入某行或某个字符串的提交(用 `blame`、`log -S` 和 `log -G`)。
- **安全地并行运行** 多个 AI 智能体,使用 `git worktree`。
- **防止** 密钥被提交(用 pre-commit 钩子),并在密钥仍被提交时**正确应对**。
- **审查** 智能体提议的 Git 命令,并拒绝具有破坏性的命令。

## 核心概念

### 1. 你的工作所在的三个地方

每个撤销命令都取决于它改变这三者中的哪一个。(来自 T1:**工作区**是你编辑的普通文件;**index**,也叫**暂存区**,是你用 `git add` 为下一次提交选中的改动列表;**HEAD** 是 Git 对“你当前所在提交”的称呼,通常指向当前分支的末端。)

| 位置 | 它是什么 | 查看方式 |
|---|---|---|
| **工作区** | 磁盘上的文件 | `git status`、`git diff` |
| **Index**(暂存区) | 下一次提交将包含的内容 | `git diff --staged` |
| **HEAD / 分支** | 你的分支所指向的提交 | `git log` |

`git reset <commit>` 总是把分支指针(HEAD 所在的分支)移动到 `<commit>`。`HEAD~1` 表示“HEAD 之前的一个提交”(它的父提交),`HEAD~2` 表示之前两个,依此类推。模式决定它还会覆盖多少其他内容:

| 模式 | 分支指针 | Index | 工作区 | 典型用途 |
|---|---|---|---|---|
| `--soft` | 移动 | 保留 | 保留 | “取消提交”但保持一切已暂存,例如为了重新组合提交 |
| `--mixed`(默认) | 移动 | 重置为匹配 | 保留 | 取消提交并取消暂存;编辑内容作为本地改动保留 |
| `--hard` | 移动 | 重置 | **重置** | 丢弃一切,与该提交完全一致 |

在下面的输出中,`M` 表示“已修改的文件”:第一列有字母表示已暂存,第二列有字母表示未暂存。对一个修改了 `pricing.py` 的提交执行 `git reset --<mode> HEAD~1` 之后的真实输出:

```
--soft:   M  pricing.py      (staged: change is ready to recommit)
--mixed:   M pricing.py      (unstaged: change is in the working tree only)
--hard:   HEAD is now at 44134c6 Support a percentage discount in total()   (change gone from disk)
```

### 2. 撤销对照表

表中的术语:**已推送**(pushed)指已上传到远程仓库(服务器上仓库的共享副本),所以队友可能已经有了。**`--amend`** 用一个修正过的提交替换最近的提交。**`revert`** 创建一个新提交,做与旧提交相反的事。**`git restore file`** 用文件最近一次已提交(或已暂存)的版本覆盖它。**`ORIG_HEAD`** 是 Git 在合并或 reset 等有风险的操作之前,把 HEAD 当时所在位置记录下来的标签,以便你回得去。**合并提交**有两个父提交,`-m 1` 告诉 `revert` 把第一个父提交(你合并进去的那个分支)当作要回到的主线。

| 我想撤销…… | 尚未推送 | 已推送 / 已共享 |
|---|---|---|
| 对某个文件的未提交编辑 | `git restore file`(会销毁它们) | 不适用 |
| 暂存某个文件 | `git restore --staged file` | 不适用 |
| 上一次提交的信息或遗漏的文件 | `git commit --amend` | 不要 amend。做一个新提交。 |
| 最近几个提交,保留改动 | `git reset --soft HEAD~N` 或 `--mixed` | 逐个 `git revert` |
| 最近几个提交及其改动 | `git reset --hard HEAD~N` | 逐个 `git revert` |
| 某个特定的旧提交 | `git revert <hash>`(或交互式变基) | `git revert <hash>` |
| 一次合并 | 合并后立即 `git reset --hard ORIG_HEAD` | `git revert -m 1 <merge-hash>` |

**规则:** 绝不要改写别人可能已在其基础上工作的提交。`revert` 添加一个撤销旧提交的新提交,所以历史只会增长,没人的副本会坏。`reset`、`amend` 和变基会替换提交,所以任何已经拥有旧提交的人最终都会得到分叉的历史(他们的副本和服务器对之前发生的事不一致),以及令人困惑的强制推送。

### 3. reflog:Git 的黑匣子

**reflog** 记录 HEAD(以及每个分支)去过的每一个位置,默认约保留 90 天。不再被任何分支指向的提交是“不可达的”(你无法顺着任何分支到达它们),但在**垃圾回收**(`git gc`,Git 定期清理,删除无引用的数据)将其移除之前仍然在仓库里,而默认情况下,只要 reflog 还引用着它们,垃圾回收就不会移除。

智能体运行了 `git reset --hard HEAD~2` 和 `git branch -D experiment/caching`(`-D` 强制删除分支,即使其工作尚未合并)之后的真实输出。在 reflog 中,`HEAD@{1}` 表示“HEAD 在一步之前的位置”:

```
$ git log --oneline --all
189df98 Add pricing.total                      ← the work looks gone
$ git reflog
189df98 HEAD@{0}: reset: moving to HEAD~2
a4b664e HEAD@{1}: checkout: moving from experiment/caching to feature/discounts
4b728d2 HEAD@{2}: commit: Experiment: memoize totals
a4b664e HEAD@{3}: checkout: moving from feature/discounts to experiment/caching
a4b664e HEAD@{4}: commit: Add student_discount helper
44134c6 HEAD@{5}: commit: Support a percentage discount in total()
...
$ git branch rescue/discounts HEAD@{1}         ← both commits back
$ git branch rescue/caching 4b728d2            ← the deleted branch's commit back
```

reflog **无法**挽救的是:从未提交的编辑。对未暂存的编辑执行 `git reset --hard` 或 `git restore` 会把它们永久销毁。**已暂存**但未提交的内容会短暂地以“悬空 blob”(dangling blob,Git 存储了但没有任何提交引用的文件内容)的形式存活,可以被 `git fsck --lost-found` 找到。**WIP** 意为“work in progress”(进行中的工作),是未完成工作的提交信息。实用的教训是:**尽早提交,即使是 WIP,尤其是在放手让智能体干活之前。** 你以后总能把这些提交整理干净(第 5 节)。

### 4. stash 和 cherry-pick

- **`git stash push -m "msg"`**(`-m` 附加一个标签)把未提交的改动搁置起来,让你可以切换任务。`git stash list` 显示它们,`git stash pop` 重新应用最近的一个。stash 很容易被遗忘。对于比快速切换更久的情况,在分支上做一个 WIP 提交更安全。
- **`git cherry-pick <hash>`** 把一个提交作为带有新哈希的新提交复制到当前分支上(“补丁”(patch)是一个提交所做的行改动的集合)。典型用法:一个修复提交在了功能分支上,但 `main` 现在就需要它。之后,当你把功能分支变基到 `main` 上时,Git 会发现这个补丁已经存在并跳过它(“skipped previously applied commit”)。

### 5. 在 PR 之前整理历史

评审者会读你的历史。五个名为 `wip`、`more wip` 和 `oops fix typo` 的提交会掩盖你做了什么。在发起 PR 之前,并且只在**你自己未共享的分支**上:

- **变基**(T2)把你的提交重放到另一个起点之上,并让你在过程中编辑它们。**Fixup 提交:** 当你修复较早提交中的某处时,运行 `git commit --fixup=<hash>`。然后 `git rebase -i --autosquash main`(`-i` 表示交互式;`main` 是要重放到的提交)会自动把每个 `fixup!` 提交并入其目标提交。
- **交互式变基:** `git rebase -i main` 打开一份计划,每个提交一行。把 `pick` 改为 `fixup`(并入前一个提交并丢弃这条信息)、`squash`(并入并合并信息)、`reword`、`edit` 或 `drop`,或者重新排列这些行。
- **软重置并重新提交:** `git reset --soft $(git merge-base main HEAD)`(`merge-base` 打印你的分支离开 `main` 的那个提交;`$( )` 把一条命令的输出插入另一条命令),然后做出你希望当初做的那些提交。这种方式粗暴但简单。

目标是让每个提交单独看都有意义并通过测试。这正是之后 `revert` 和 `bisect` 有用的原因。

### 6. 找出何时、为何发生了变化

| 问题 | 工具 |
|---|---|
| 哪个提交弄坏了这个行为? | `git bisect`:在历史上做二分查找(反复测试范围的中间,丢弃不可能包含答案的那一半)(模块 08) |
| 谁最后改了这一行,在哪个提交中? | `git blame -L 10,20 file` |
| 哪些提交添加或删除了这个确切的字符串? | `git log -S "percent / 100"`(“pickaxe”) |
| 哪些提交改动了匹配这个正则表达式(**正则表达式**(regular expression)是一种文本模式,如 `cents.*percent`,其中 `.*` 表示“任意内容”)的行? | `git log -G "cents \* percent"` |
| 那时这个文件是什么样子? | `git show <hash>:path/to/file` |

**`git bisect run <command>`** 自动化这一搜索。`<command>` 是你编写的、运行你的测试的检查。对于好的提交它必须以 0(成功)退出,对于坏的提交以 1–127(125 除外,它表示“跳过”)退出。在 20 个提交上的真实输出:

```
$ git bisect start HEAD $(git rev-list --max-parents=0 HEAD)
Bisecting: 9 revisions left to test after this (roughly 3 steps)
$ git bisect run python3 check.py
...
4476e8bd6c3c37cecd7e00a24c13ee8792717ecb is the first bad commit
    Simplify discount arithmetic
bisect found first bad commit
$ git bisect reset
```

(`rev-list --max-parents=0` 打印第一个提交,它没有父提交;这里它是范围中已知良好的一端。)五次测试运行,而不是最多二十次。对于 1,000 个提交,大约需要十次。**blame 是为了理解,不是为了怪罪:** 在删除某一行之前,用它找到解释该行*为什么*存在的提交信息和 PR。

### 7. Worktree:每个智能体一份检出

一个仓库可以有多个 **worktree**:各自独立的目录,每个都有自己检出的分支,共享同一份 `.git` 历史(Git 存储所有提交的隐藏文件夹)。

```
$ git worktree add -b agent/fix-discount ../shop-fix
$ git worktree add -b agent/add-tests   ../shop-tests
$ git worktree list
~/work/shop       51921d2 [main]
~/work/shop-fix   51921d2 [agent/fix-discount]
~/work/shop-tests 51921d2 [agent/add-tests]
$ git worktree remove ../shop-tests
```

让每个智能体在自己的 worktree 中运行。它们无法覆盖彼此的文件,每个智能体的 diff 隔离在自己的分支上,你可以逐个评审并合并。Git 拒绝在两个 worktree 中检出同一个分支,这避免了一整类混淆。

### 8. 钩子

钩子是位于 `.git/hooks/` 中的脚本(小程序),Git 在特定时刻运行它们。以非零状态退出的 **pre-commit** 钩子会阻止提交。用它做廉价且始终值得运行的检查:格式化器、linter 和**密钥扫描器**(搜索看起来像密码或密钥的文本的程序)。示例 [`lab/hooks/pre-commit`](lab/hooks/pre-commit) 会阻止看起来像凭据的新增行:

```
$ git commit -m "Add settings"
pre-commit: possible secret in staged changes:
+API_KEY = "FAKE_API_KEY_0000_not_real"
```

钩子位于版本控制之外,并且可以用 `--no-verify`(一个告诉 Git 跳过钩子的标志)绕过。因此团队用 [pre-commit](https://pre-commit.com) 之类的工具共享钩子,并在 CI(持续集成:对每次 push 自动运行你的检查的服务器;模块 20)和服务器端密钥扫描中重复重要的检查。

### 9. 当密钥仍然被提交

**密钥**(secret)是任何凭据:密码、API 密钥(一个标识你的程序并向某个服务授权的长字符串)或私钥。在新提交中删除它**并不会把它移除**。之前的每个提交仍然包含它:

```
$ grep -r FAKE_API_KEY . --exclude-dir=.git        (grep searches file contents for text; nothing: the current files are clean)
$ git log -S FAKE_API_KEY --oneline
8ad589a Remove hard-coded key
e0de3bf Make client work locally                   ← still in history
```

应对方式,按此顺序:

1. **立即轮换密钥**(吊销它使旧值失效,并签发一个新的)。如果该提交曾被推送,就假定密钥已被复制:公开仓库在几分钟内就会被机器人扫描,而 fork、CI 日志和缓存都会保留副本。改写历史并不能让泄露变成没泄露。
2. **改写历史**以移除它,使用 [git filter-repo](https://github.com/newren/git-filter-repo) 或(更大的仓库上)BFG(一个类似的工具),或者对少量最近未推送的提交使用交互式变基。即便如此,旧提交在 reflog 过期之前仍会保留在其中:实验展示了在 `git reflog expire --expire=now --all && git gc --prune=now`(立即让每条 reflog 记录过期,然后立刻垃圾回收;`&&` 只在第一条命令成功时才运行第二条)之前,`git grep` 仍然能找到密钥。
3. **协调**与每一位克隆过该仓库的人一起做强制推送,并在需要时请托管服务商清除缓存的视图。
4. **防止再次发生:** pre-commit 密钥扫描器、把 `.env`(本地设置文件,常含密钥)加入 `.gitignore`(列出 Git 永不应跟踪的路径的文件),并通过环境变量(操作系统交给程序的具名设置)或密钥管理器(存储密钥并把它们分发给被授权程序的服务;模块 18)来加载密钥。

### 10. 大文件

Git 永远存储每个文件的每个版本。一个 200 MB 的数据集提交十次,会让每个克隆(**克隆**(clone)是仓库的完整副本)占用 2 GB,而之后要移除它就需要改写历史。把大的二进制文件挡在 Git 之外:使用 `.gitignore`、对象存储,或 **Git LFS**(它在 Git 中存储指针,内容存放在别处)。智能体有时会提交模型权重(包含学习得到的数字的巨大文件)、`node_modules/`(下载的 JavaScript 库)或构建产物(通过编译或打包你的代码生成的文件);每次提交前执行 `git status` 就能发现。

### 11. Git 灾难恢复清单

1. **停下来。** 在弄清发生了什么之前,不要再运行更多命令去“修复”它。
2. 运行 `git status` 查看你在哪里。你是在变基中途、合并中途,还是处于分离状态(HEAD 直接指向一个提交而不是分支)?
3. 如果你处于某个操作中途并且拿不准,`git rebase --abort`、`git merge --abort` 或 `git cherry-pick --abort` 会让你回到起点。
4. 先备份:`cp -r repo repo-backup`(`cp` 复制,`-r` 包含文件夹),或者 `git branch backup/before-fix`。
5. 运行 `git reflog` 找到最后一个良好的位置,然后 `git branch rescue/x <hash>`。在用 `git log` 和 `git show` 检查之前,不要 reset 到那里。
6. 对于已暂存但丢失的内容,`git fsck --lost-found`。
7. 这些操作中有没有碰到已推送的分支?那么在强制推送任何东西之前,先告诉你的团队。

## 我们跳过什么(以及原因)

- **底层命令**(`hash-object`、`update-ref`、`cat-file` 的内部原理)。reflog 和日常命令已经覆盖了实际的恢复。
- **`git filter-branch`**:已弃用且缓慢;请用 filter-repo。
- **深入的子模块和子树。** 你会在某些代码库中遇到它们;遇到时阅读该团队的文档。
- **自定义合并驱动、`rerere` 和提交签名。** 有用但小众。当某个团队用到时再去查。

## AI 会在哪里出错

| 失误 | 表现 | 检测 / 预防 |
|---|---|---|
| **破坏性的“清理”** | 智能体运行 `git reset --hard`、`git checkout .` 或 `git clean -fdx` 来“重新开始”,销毁未提交的工作和像 `.env` 这样被忽略的文件 | 在智能体会话之前提交或 stash;对任何包含 `reset --hard`、`clean`、`checkout .`、`restore .` 或 `push --force` 的命令要求批准 |
| **改写共享历史** | 建议对已被推送并被他人使用的分支执行 `git commit --amend` 或 `rebase`,然后 `push --force` | 先问“这个推送过吗?”;优先 `revert`;如果必须,使用 `--force-with-lease`(拒绝覆盖你没见过的提交) |
| **通过删除代码来“解决”冲突** | 对每个冲突选一边,或者两边都删掉,于是测试通过是因为功能没了 | 对照两个父提交审查已解决的 diff(`git diff HEAD` 显示相对上次提交的改动;`git show --cc` 显示合并的组合 diff);运行覆盖两处改动的测试 |
| **虚假的恢复建议** | 声称未提交的改动可以从 reflog 恢复 | reflog 跟踪的是提交,不是编辑;要分清这个区别 |
| **靠删除来“修复”密钥** | 在新提交中移除已提交的密钥,并报告问题已解决 | `git log -S <secret>`;先轮换;改写历史 |
| **提交垃圾** | 添加 `.venv/`、`node_modules/`、模型权重、`.env` | 每次提交前执行 `git status` 和 `git diff --staged --stat`;一个好的 `.gitignore` |
| **幻觉出的标志** | 编造选项(`git undo`、`git reset --safe`)或混淆 `--soft` 和 `--hard` | 查阅 `git help <command>`;在副本上试验有风险的命令 |
| **用糟糕的测试做 bisect** | 一个在旧提交上因无关原因而失败的检查脚本,于是 bisect 怪罪错了提交 | 先在已知良好和已知有问题的提交上验证该检查;对无法测试的提交以 125 退出来跳过 |

## 实验(开源 LLM)

所有场景都由 [`lab/`](lab/) 中的脚本创建。每个都是一个 **shell 脚本**(一个命令的文本文件;用 `./name.sh <folder>` 运行,必要时先 `chmod +x name.sh` 把它标记为可执行)。请在**任何仓库之外**运行它们,例如 `./make_lost_commit_scenario.sh /tmp/t3-lost`。它们拒绝在仓库内运行,并使用通用身份和固定时间戳,所以每个人得到的提交哈希都相同。

### 实验 T3.1:恢复智能体毁掉的东西

- **目标:** 用 reflog 恢复两份“丢失”的工作。
- **准备:** `make_lost_commit_scenario.sh /tmp/t3-lost`。后半部分需要任意本地模型(在你自己电脑上运行的 AI 模型,例如通过 Ollama)。
- **步骤:**
  1. 运行 `git log --oneline --all`,确认折扣相关的提交和缓存实验都不见了。
  2. 用 `git reflog` 找到这两者。创建指向它们的 `rescue/discounts` 和 `rescue/caching` 分支。用 `git show` 验证每一个。
  3. 问你的本地模型:*“I ran git reset --hard HEAD~2 and deleted a branch. How do I get my work back?”* 把它的回答与你的做法比较。它建议了任何破坏性或错误的做法吗?
  4. 做一次未提交的编辑,再做一次未提交的*已暂存*编辑,然后运行 `git reset --hard`。尝试恢复它们(提示:`git fsck --lost-found` 打印悬空 blob,然后 `git show <hash>` 显示其中一个)。记录你能恢复哪一个,以及原因。
- **提交物:** 你运行的命令、标注了错误的模型建议,以及一段话说明 reflog 保护什么、不保护什么。

### 实验 T3.2:整理历史并 cherry-pick 一个修复

- **目标:** 把杂乱的分支变成可评审的分支,并把一个修复放到 `main` 上。
- **准备:** `make_messy_history_scenario.sh /tmp/t3-messy`。
- **步骤:**
  1. 把 `parse_amount` 的修复 cherry-pick 到 `main` 上。
  2. 把功能分支变基到 `main` 上,并注意重复的提交发生了什么。
  3. 用交互式变基让分支恰好有两个提交:功能及其测试,各自带有良好的信息。每个提交至少要能干净地导入,你可以用 `git rebase -x 'python3 -c "import report"' main` 检查。最终提交必须通过 `python3 -m pytest -q`(用 pytest 运行测试;`-q` 表示简洁输出)。在 `-x` 命令中,`-x` 在每个被重放的提交之后运行引号中的命令,如果失败就停止。
  4. 再做一个小改动,作为 `--fixup` 提交,并用 `--autosquash` 把它并入。
- **提交物:** 之前和之后的 `git log --oneline main..`,以及你使用的变基计划。

### 实验 T3.3:Bisect、blame、pickaxe

- **目标:** 找到导致问题的提交并解释它。
- **准备:** `make_bisect_scenario.sh /tmp/t3-bisect`。
- **步骤:**
  1. 确认 `python3 check.py` 在第一个提交上通过,在 `HEAD` 上失败。
  2. 运行 `git bisect run python3 check.py`(`check.py` 是一个以 0 或 1 退出的小脚本;见 [`lab/make_bisect_scenario.sh`](lab/make_bisect_scenario.sh))。记录步数。
  3. 用 `git blame` 和 `git log -S` 确认元凶并阅读它的信息。
  4. 用两句话解释为什么这个“简化”是错的。提示:浮点数(计算机以近似方式存储像 0.15 这样的小数,所以算术可能有微小误差;模块 09)以及以分为单位的金额。
  5. 只把有问题提交的 diff 给一个本地模型,问它这是否是安全的重构。它发现缺陷了吗?
- **提交物:** bisect 输出、你的解释,以及模型的结论。

### 实验 T3.4:密钥与钩子

- **目标:** 证明“已删除”的密钥仍在历史中,移除它,并阻止它再次发生。
- **准备:** `make_secret_in_history_scenario.sh /tmp/t3-secret`。该密钥是假的。
- **步骤:**
  1. 展示当前文件是干净的,但 `git log -S FAKE_API_KEY` 能找到它。
  2. 用交互式变基(`drop` 添加它的那个提交)或者(如果已安装)用 git filter-repo 把它从历史中移除。
  3. 展示 `git rev-list --all --reflog | xargs git grep -l FAKE_API_KEY`(列出从任何分支或 reflog 可达的每个提交,`|` 管道把该列表交给 `xargs`,后者运行 `git grep -l`,指出每个提交中包含该密钥的文件)仍然能找到它,然后让 reflog 过期并运行 gc,直到找不到为止。
  4. 安装 [`lab/hooks/pre-commit`](lab/hooks/pre-commit),然后再次尝试提交该密钥。
  5. 写出如果这个仓库已被推送到公开托管平台时你会发出的事故说明。你首先做什么?
- **提交物:** 命令和输出,以及事故说明。

### 实验 T3.5(拓展):三个智能体,三个 worktree

在三个分支上创建三个 worktree。在每个中运行一个单独的 Aider 会话(Aider 是一个终端中的 AI 编程助手),分别做一个不同的小任务(修复缺陷、添加测试、更新文档)。**合并冲突**(merge conflict)是指两个分支改动了同样的行,Git 请你做选择。评审每个分支的 diff,逐个合并它们,并手动解决任何冲突。然后移除这些 worktree。

## 评审清单

当 AI 智能体(或队友)提议 Git 命令时,检查:

- [ ] 有没有命令会丢弃未提交的工作(`reset --hard`、`checkout .`、`restore .`、`clean -f`、`stash drop`)?这是有意的吗,有备份吗?
- [ ] 它是否改写提交(`amend`、`rebase`、`reset` 到更早的提交、`filter-repo`)?这些提交被推送过吗?
- [ ] 有 `push --force`(覆盖远程分支)吗?能不能改为 `--force-with-lease`,或者用 `revert` 完全避免?
- [ ] 解决冲突之后,diff 是否保留了两边的意图?覆盖两处改动的测试都通过吗?
- [ ] 提交之前,你检查过 `git status` 里有没有密钥、环境、构建产物和大文件吗?
- [ ] 如果密钥被提交了,是否先于其他一切对它做了轮换?
- [ ] 每个提交单独都能通过测试吗,从而让 `bisect` 和 `revert` 保持可用?

## 练习

1. 你的最后一个提交(未推送)信息有误,并且缺少 `tests/test_api.py`。给出修复这两者的确切命令。
2. 一位队友昨天向 `main` 推送了一个弄坏生产环境的提交。此后其他人已经拉取了(下载到自己的副本里)。哪条命令可以撤销它,为什么不用 `reset`?
3. 在 `git reset --mixed HEAD~1` 之后,被撤销提交的改动在哪里?`--soft` 之后呢?`--hard` 之后呢?
4. 一个智能体在你的功能分支上运行了 `git reset --hard origin/main`(把你的分支移到与远程 `main` 一致,丢弃本地差异)。你的三个本地提交从未被推送。它们能恢复吗?怎么恢复?
5. ★ 一个智能体在有两小时未暂存编辑的情况下运行了 `git checkout .`(用已提交版本覆盖每个文件)。能通过 Git 恢复吗?什么习惯本可以避免这次损失?
6. 在 1,000 个提交上 bisect:大约需要多少次测试运行(提示:1,000 能对半几次)?在 1,000,000 个上呢?
7. `git bisect run ./check.sh` 怪罪了一个只修改了 `README.md` 的提交。给出两种可能的解释。
8. 写出能找出哪个提交首次引入字符串 `MAX_RETRIES = 5` 的 `git log` 命令。
9. ★ 十分钟前一个密钥被推送到公开仓库,两分钟后又在新提交中被移除。按顺序列出你的应对,并说明哪一步最重要。
10. 为什么两个 worktree 不能检出同一个分支?如果可以,会出什么问题?

## 关键要点

- 了解**三个位置**(工作区、index、分支)。每个撤销命令都由它改变其中哪些来定义。
- **已推送?用 revert。未推送?用 reset、amend 或变基。**
- **reflog** 让已提交的工作几乎不可能丢失,所以要尽早提交,尤其是在智能体会话之前。未提交的编辑没有安全网。
- 在评审**之前**整理你分支的历史;绝不改写别人已有的历史。
- `bisect` 用 log₂ n 步(n 能被对半的次数)找到导致问题的提交;`blame` 和 `log -S` 告诉你某一行为什么存在。
- 给每个智能体自己的 **worktree** 和分支。
- 被提交的密钥就是泄露的密钥:**先轮换**,然后改写历史,再添加 pre-commit 扫描器。

## 延伸阅读

- Scott Chacon 和 Ben Straub,[*Pro Git*](https://git-scm.com/book/en/v2),第 2.4 章(撤销操作)、7.3(贮藏)、7.6(重写历史)、7.10(使用 Git 调试)。
- [`git reflog`](https://git-scm.com/docs/git-reflog)、[`git bisect`](https://git-scm.com/docs/git-bisect)、[`git worktree`](https://git-scm.com/docs/git-worktree) 参考页面。
- GitHub 文档,[Removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)。
- [git filter-repo](https://github.com/newren/git-filter-repo) 和 [pre-commit](https://pre-commit.com)。
- [Oh Shit, Git!?!](https://ohshitgit.com):针对常见错误的通俗易懂的处理方法。
