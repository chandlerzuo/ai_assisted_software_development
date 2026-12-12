# AI 辅助软件开发

**语言:** 中文 · <a href="../index.html">English</a> · <a href="../es/index.html">Español</a>

这是一门为期两个学期的课程,面向**没有任何编程经验**(但具备扎实高中数学基础)的学生,带领他们达到**大型科技公司初级软件工程师**的水平。学生将学习软件开发中日益普遍的工作方式:**由 AI 系统编写大部分代码,人类负责提供规格说明、判断、评审和验证。**

> **对这一切还很陌生?** 开始学习不需要任何计算机科学基础。每个技术术语在首次出现的地方都会得到解释,或指向讲授该术语的模块。需要快速查阅时,请使用[术语表](resources/glossary.md)。

**在线阅读:** [课程网站](https://chandlerzuo.github.io/ai_assisted_software_development/) · [全部课件](https://chandlerzuo.github.io/ai_assisted_software_development/slides/)

本课程的毕业生并不需要凭记忆流畅地敲出代码。他们应当能够:

- 把模糊的需求转化为 AI 系统能够实现的精确规格说明(spec)。
- 批判性地阅读和评审代码,并发现 AI 的输出何时是错误的、不安全的、缓慢的或难以维护的。
- 设计真正能发现缺陷(bug)的测试,并判断一套测试是否值得信任。
- 选择合适的数据结构、算法和架构,并解释其中的权衡。
- 理解底层的机器:进程(正在运行的程序)、内存、并发(多件事情同时发生)、网络、存储。
- 设计小型到中型的系统,使其可靠、安全、可观测(能通过日志和测量数据了解系统在做什么),并且可扩展(使用量增长时仍能正常工作)。
- 在软件的整个生命周期中运维软件:版本控制(记录变更历史)、CI/CD(自动测试与发布)、部署(把软件放到用户可以运行的地方)、监控和事故响应(处理故障)。

## 关于作者

我是亚马逊首席 AI 科学家,前 Meta AI 技术带头人,拥有 10 年以上的业界经验。我的工作涵盖推荐系统、大语言模型、自然语言处理,以及面向硬件加速器的算法设计。我拥有威斯康星大学麦迪逊分校的统计学博士学位和计算机科学硕士学位。[LinkedIn](https://www.linkedin.com/in/chandler-zuo/)。

## 为什么要开设一门新课程?

传统的计算机科学课程假定瓶颈在于手工*编写*代码。这个假定已经不再成立。现在的瓶颈是**知道要构建什么、判断构建出来的东西是否正确,以及让它在生产环境中持续运行。** 本课程围绕这一新的瓶颈,重构了计算机学位的核心内容(编程入门、数据结构与算法、计算机系统、操作系统、网络、数据库、软件工程、安全和系统设计)。(*数据结构*、*算法*和*操作系统*等术语会在各模块和[术语表](resources/glossary.md)中解释。)关于我们保留什么、压缩什么、跳过什么,请参见 [PHILOSOPHY.md](PHILOSOPHY.md)。

## 课程地图

| 学期 | 单元 | 模块 |
|---|---|---|
| 1 | 0. 导论 | [00 AI 辅助工程师](modules/00-the-ai-assisted-engineer/) |
| 1 | 1. 基础 | [01 阅读程序](modules/01-reading-programs/) · [02 规格说明](modules/02-specifications/) · [03 大语言模型如何编写代码](modules/03-how-llms-write-code/) · [04 工程师的工具](modules/04-tools-of-the-trade/) · [05 测试基础](modules/05-testing-fundamentals/) |
| 1 | 2. 数据结构与算法 | [06 成本模型与复杂度](modules/06-cost-models-and-complexity/) · [07 核心数据结构](modules/07-core-data-structures/) · [08 实践中的算法](modules/08-algorithms-in-practice/) |
| 1 | 3. 计算机系统 | [09 计算机如何执行程序](modules/09-how-computers-execute-programs/) · [10 操作系统](modules/10-operating-systems/) · [11 并发](modules/11-concurrency/) · [12 网络与 Web](modules/12-networking-and-the-web/) |
| 2 | 4. 软件设计 | [13 代码质量与模块化](modules/13-code-quality-and-modularity/) · [14 面向对象与函数式设计](modules/14-object-oriented-and-functional-design/) · [15 数据建模与数据库](modules/15-data-modeling-and-databases/) · [16 API 设计与契约](modules/16-api-design-and-contracts/) · [17 代码评审](modules/17-code-review/) |
| 2 | 5. 生产工程 | [18 安全](modules/18-security/) · [19 可靠性与可观测性](modules/19-reliability-and-observability/) · [20 交付:CI/CD 与部署](modules/20-delivery-ci-cd-and-deployment/) · [21 大规模测试策略](modules/21-test-strategy-at-scale/) · [22 调试与遗留代码](modules/22-debugging-and-legacy-code/) |
| 2 | 6. 系统设计 | [23 系统设计基础](modules/23-system-design-fundamentals/) · [24 分布式系统模式](modules/24-distributed-systems-patterns/) · [25 设计文档与估算](modules/25-design-documents-and-estimation/) · [26 软件中的 AI 组件](modules/26-ai-components-inside-software/) · [27 职业实践](modules/27-professional-practice/) |

**工具箱主线。** 这是围绕工程师日常所用工具的简短实操模块,在实验课期间与主线课程并行进行。其中 Git 占三个模块。

| 工具箱模块 | 周次 | 重点 |
|---|---|---|
| [T4 编辑器、语言服务器与调试器](toolkit/T4-editor-and-debugger/) | 第 1 学期,第 2 周 | 浏览代码、重构工具(安全地重新组织代码)、断点与单步执行(暂停程序以检查其状态)、编辑器内的 AI 助手 |
| [T1 Git 基础](toolkit/T1-git-foundations/) | 第 1 学期,第 5 周 | Git 是记录项目历史的工具。提交(保存下来的快照)、日常命令、分支(并行的工作线)、合并、解决冲突 |
| [T2 Git 协作](toolkit/T2-git-collaboration/) | 第 1 学期,第 6 周 | 远程仓库(托管在线上的副本)、拉取请求(提交供评审的变更)、变基与合并的对比、受保护分支、`gh` 命令行工具、每个 AI 智能体一个分支 |
| [T5 命令行利器](toolkit/T5-command-line-power-tools/) | 第 1 学期,第 8 周 | 用于搜索文件、整理数据、调用 Web 服务和自动化任务的文本模式工具:`rg`、`find`、`jq`、`curl`、`ssh`、`tmux`、`make`、小型 shell 脚本 |
| [T3 Git 恢复与进阶工具](toolkit/T3-git-recovery-and-power-tools/) | 第 1 学期,第 11 周 | 撤销错误与 Git 进阶:reset / revert / reflog、改写历史、bisect、blame、stash、worktree、钩子、历史中的密钥 |
| [T6 容器与开发环境](toolkit/T6-containers-and-dev-environments/) | 第 1 学期,第 13 周 | 容器(打包好的、相互隔离的程序):Docker、Compose、开发容器、可复现的环境配置 |
| [T7 团队与运维工具](toolkit/T7-team-and-operations-tools/) | 第 2 学期,第 8 周 | 问题跟踪系统、文档、CI(自动化测试)仪表盘、日志/指标/链路追踪查看器、事故沟通渠道 |

**项目**

| 项目 | 时间 | 你要构建什么 |
|---|---|---|
| [P1 本地搜索引擎命令行工具](projects/p1-local-search-cli/) | 第 1 学期,第 7–9 周 | 一个命令行工具(通过输入命令来运行的程序),对一个文档文件夹建立索引并排序。涵盖规格说明、数据结构、测试和 Git。 |
| [P2 活动票务服务](projects/p2-ticketing-service/) | 第 1 学期第 13 周 – 第 2 学期第 4 周 | 一个带有数据库、认证(确认用户身份)的 Web API(通过互联网与其他程序交互的程序),并且在许多人同时订座时行为依然正确。 |
| [P3 毕业设计:生产级系统](projects/p3-capstone/) | 第 2 学期,第 9–14 周 | 团队项目:设计文档、带有异步工作进程(稍后再完成工作的后台程序)的可扩展服务、可观测性、负载测试、故障注入(故意制造故障以检验恢复能力)和事后复盘(对一次故障的书面回顾)。 |

完整的每周日程和评分方式:[SYLLABUS.md](SYLLABUS.md)。

## 课件

每个模块都有一套讲课课件,位于 [slides/](slides/):在浏览器中打开 [`slides/index.html`](slides/index.html) 即可,离线可用,无需服务器。课件使用动画可视化来讲解抽象概念:排序与搜索算法、带实时变量的代码追踪、逐步展示的编译过程(把人类可读的代码翻译成计算机运行的指令)、并发交错(同时进行的任务可能出现的不同运行顺序)、网络协议(计算机之间通信所遵循的约定规则)、缓存(数据的快速副本)、复制(在多台机器上保存副本)以及队列(排队等待的工作)。课件还包含终端演示(在文本窗口中输入命令),配有真实捕获的输出,以及用于授课或录制的讲稿备注。

## 使用开源模型动手实践

每个模块都有可以用**开放权重大语言模型**完成的实验(大语言模型即聊天助手背后的 AI 系统,开放权重是指其训练得到的参数已公开,任何人都可以下载),这些模型**运行在你自己的机器上**(通过 [Ollama](https://ollama.com) 或 llama.cpp),并由 [Aider](https://aider.chat)、[Continue](https://continue.dev) 或 [OpenHands](https://github.com/All-Hands-AI/OpenHands) 等开源编程智能体(替你阅读、编辑和运行代码的 AI 工具)驱动。不需要任何付费 API。有些实验用小型本地模型反而*效果更好*,因为它的错误更频繁、也更有启发性。参见 [setup/](setup/)。

## 仓库结构

```
README.md            this file
SYLLABUS.md          schedule, grading, policies
PHILOSOPHY.md        design principles; mapping to traditional CS courses
setup/               installing local models and AI coding tools
modules/NN-*/        one directory per module (lesson, labs, exercises)
modules/TEMPLATE.md  the structure every module follows
toolkit/T*-*/        toolkit modules: git, editor/debugger, command line, containers, team tools
slides/              lecture decks (browser-based slide framework plus an animation library); see slides/AUTHORING.md
site/                static website generator; a GitHub Actions workflow (`.github/workflows/pages.yml`) builds it from `main` and publishes it to GitHub Pages (free web hosting from GitHub)
projects/            the three course projects with specs and rubrics
resources/           checklists, prompt patterns, glossary, rubrics
```

## 先修要求

- 高中代数、函数、基础概率,以及对数与指数。
- 建议使用 16 GB 内存的笔记本电脑;8 GB 内存配合较小的模型也可以。如果你的硬件有限,请参见 [setup/](setup/) 中的备选方案。
- 无需任何编程经验。

## 许可

© 2026 Chandler Zuo。保留所有权利。本课程材料可免费阅读和学习,但未经书面许可,**不得复制、再分发、修改、翻译或再利用**(包括用于教学、商业用途或训练机器学习模型)。完整条款见 [LICENSE](LICENSE)。随附的第三方软件(reveal.js、KaTeX)沿用其各自的 MIT 许可证。
