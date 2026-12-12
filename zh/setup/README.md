# 环境搭建:本地模型与 AI 编程工具

本课程的每个实验都可以用在本地运行的**免费开放权重模型**完成。本指南带你从一台全新的笔记本电脑搭建出可用的 AI 编程环境。**开放权重**是指模型学到的数值(即“权重”)已经公开,因此任何人都可以下载模型并在自己的电脑上运行,而无需租用它。如果下面有不熟悉的词,请查看第 1 节末尾的“关键术语”,模块 00 会详细讲解安装步骤。

> **教师须知:** 开源模型和工具变化很快。请在每学期开始时重新检查下面的模型推荐。实验是针对*能力*(“一个 7B 编程模型”、“一个能编辑文件并运行命令的智能体”)而编写的,而不是针对特定版本。

## 1. 基础工具

| 工具 | 用途 | 安装 |
|---|---|---|
| 终端 | 通过输入文字而不是点击来运行命令 | macOS:Terminal。Windows:安装带 Ubuntu 的 [WSL2](https://learn.microsoft.com/windows/wsl/install),并在其中完成所有操作。Linux:任意终端。 |
| git | 版本控制(记录项目的每一次变更,以便你检查和撤销的工具) | 用 `git --version` 检查;否则从 [git-scm.com](https://git-scm.com) 或你的包管理器安装。 |
| Python 3.12 | 实验的主要编程语言 | [python.org](https://www.python.org),或让 `uv` 来安装(`uv python install 3.12`)。3.11 适用于大多数实验。实验 4.3 需要 3.12 或更早的版本。 |
| uv | Python 环境(每个项目各自独立、互不干扰的一组已安装的包)和包(可下载的、可复用的代码集合) | [docs.astral.sh/uv](https://docs.astral.sh/uv/) |
| Node.js LTS | 在浏览器之外运行 JavaScript/TypeScript 程序(第 4–6 单元);LTS = 长期支持版本 | [nodejs.org](https://nodejs.org) |
| Docker 或 Podman | 容器:把程序及其所需的一切封装在一起的包(模块 10、15、20、23、24、P2、P3) | [docker.com](https://www.docker.com) 或 [podman.io](https://podman.io) |
| VS Code(或类似工具) | 编辑器:用于编写和阅读代码的程序 | [code.visualstudio.com](https://code.visualstudio.com) |

**关键术语。** 一条**命令**是你在终端中输入并按回车键运行的一行文字;**`--version`** 是一个**标志**(用来调整命令行为的额外参数),它要求工具打印出自己的版本。**本地**模型运行在你自己的机器上。**RAM** 是计算机的短期工作内存;**GPU** 是图形芯片,运行 AI 模型的速度比普通处理器快得多,而 **VRAM** 是它自己的内存。**Apple Silicon** Mac 使用*统一内存*,即处理器和 GPU 共享同一块内存。**WSL2** 是 Windows 内置的、用来运行真正 Linux 终端的方式。[code.visualstudio.com](https://code.visualstudio.com) |

## 2. 本地模型运行时

我们使用 **[Ollama](https://ollama.com)**,因为它是最简单的选择,并且提供与 OpenAI 兼容的 API(程序向模型发送请求的一种标准方式,仿照 OpenAI 的设计),大多数工具都能理解。[llama.cpp](https://github.com/ggml-org/llama.cpp) 和 [LM Studio](https://lmstudio.ai) 也是不错的替代方案。

```bash
# after installing Ollama
ollama --version
ollama pull <model>          # download a model
ollama run <model>           # chat with it in the terminal
curl http://localhost:11434/v1/models   # the local API other tools use
# curl sends a web request; localhost = this computer; 11434 = Ollama's port (numbered "door")
```

### 根据你的硬件选择模型

使用**量化**版本(模型的数值用更少的比特存储以节省内存,质量略有损失;4 位,例如 `Q4_K_M`),这是 Ollama 对大多数模型的默认设置。大致建议如下:

| 你的机器 | 适用的模型规模(B = 十亿参数,即模型学到的数值) | 示例模型系列(请查看当前版本) |
|---|---|---|
| 8 GB RAM,无 GPU | 1.5B–4B | 小型 Qwen coder 模型、小型 Llama 或 Gemma 模型 |
| 16 GB RAM,或 16 GB 的 Apple Silicon | 7B–14B | Qwen coder 7B/14B、DeepSeek coder “lite” 变体、gpt-oss-20b(勉强装得下) |
| 32 GB 以上 RAM,或拥有 16–24 GB VRAM 的 GPU | 20B–32B | Qwen coder 32B 级别、Devstral、gpt-oss-20b |
| 64 GB 以上统一内存,或多块 GPU | 70B 或混合专家模型(每生成一个词只使用模型的一部分的设计) | 更大的开源编程/智能体模型 |

如果可以,请拉取**两个**模型:一个**小**模型(速度快、经常出错,适合失败模式实验),以及**你的机器能流畅运行的最大模型**(用于项目工作)。

### 上下文长度

智能体式工具(能够采取行动、而不只是聊天的 AI)需要较长的上下文。**上下文窗口**是模型一次能考虑的文本量,以 **token**(文本片段,大约每个 3 到 4 个字符)计量。Ollama 的默认上下文窗口很小(历史上为 2,048–4,096 个 token;请用 `ollama show <model>` 查看当前默认值),所以做智能体工作时需要调大:

```bash
# per session: sets a temporary setting (an environment variable) for this one
# command; `ollama serve` starts Ollama's background server program
OLLAMA_CONTEXT_LENGTH=16384 ollama serve
```

模块 03 解释了这为什么重要。

## 3. AI 编程工具

课程期间你会用到三类工具:

| 类型 | 作用 | 推荐的开源选项 |
|---|---|---|
| **聊天** | 提问、获得解释、粘贴代码片段 | `ollama run`,或 [Open WebUI](https://github.com/open-webui/open-webui) |
| **编辑器助手** | 在编辑器内自动补全和聊天 | [Continue](https://continue.dev)(VS Code / JetBrains) |
| **编程智能体** | 读取你的仓库(仓库:由 git 跟踪的项目文件夹)、编辑文件、运行命令、提交(把快照保存到 git 历史中) | [Aider](https://aider.chat)(终端;简单、原生支持 git)。若需要更自主的智能体,可用 [OpenHands](https://github.com/All-Hands-AI/OpenHands) 或 [Cline](https://github.com/cline/cline)。 |

### Aider 搭配 Ollama

```bash
uv tool install aider-chat   # installs Aider as a command-line program
export OLLAMA_API_BASE=http://127.0.0.1:11434   # tells Aider where Ollama is
cd my-project            # cd = move into a folder; it must be a git repo
aider --model ollama_chat/<model>   # start Aider with your chosen model
```

Aider 会提交它所做的每一次修改,因此你总是可以运行 `git diff HEAD~1`(显示最近一次提交改了什么)来评审它,并用 `git reset`(把项目退回到更早的提交)来撤销它。评审每一个 AI 生成的 diff 这一习惯,是本课程中最重要的习惯。

### Continue 搭配 Ollama

安装 Continue 扩展,然后在其配置中指向 Ollama。自动补全使用小模型,聊天和编辑使用较大的模型。

## 4. 如果你的硬件无法运行模型

- 使用课程的实验室机器。
- 使用托管服务提供商的免费额度,它们通过与 OpenAI 兼容的 API 提供**开放权重**模型。上述所有工具都接受自定义的基础 URL(服务的网址)和 API 密钥(标识你账户的、类似密码的秘密字符串)。
- 在大量使用模型的实验中,与同学结对。

绝不要把密钥、凭据或他人的个人数据粘贴到任何托管服务中。

## 5. 智能体的安全规则

编程智能体会在你的真实机器上运行真实的命令。从第一天起:

1. **在 git 仓库中、在一个分支上工作**(一条独立的工作线,主线保持不受影响)。你应当随时都能丢弃智能体的工作成果。
2. **优先使用审批模式。** 在智能体运行命令之前先审查,尤其是任何包含 `rm`(删除文件)、`sudo`(以管理员权限运行)、`curl | sh`(下载脚本并立即运行)、`git push`(把你的提交上传到共享服务器)或安装软件包的命令。
3. **不要把密钥放进仓库。** 使用列在 `.gitignore`(一个指明 git 绝不能记录哪些内容的文件)中的 `.env` 文件(存放秘密设置的纯文本文件),并且绝不要给智能体生产环境凭据(真实线上系统的登录信息)。
4. **为自主运行设置沙箱。** 当你让智能体无人值守地运行时(例如 OpenHands),请在容器或 VM(虚拟机:在你的电脑中模拟出的一台计算机)中运行。
5. **把本地服务器绑定到 `127.0.0.1`**,而不是 `0.0.0.0`,除非你有意让其他机器访问它们。(**服务器**是等待请求的程序。`127.0.0.1` 表示“只有这台计算机可以连接”;`0.0.0.0` 表示“网络上的任何人都可以连接”。)

## 6. 各模块的额外要求

到达相应模块时再安装这些。每个实验或项目使用一个 `uv` 虚拟环境。你会在各自的模块中接触到每个工具;现在只需知道:`pytest`、`hypothesis` 和 `pytest-timeout` 是测试工具,`fastapi`、`uvicorn` 和 `httpx` 用于构建和调用 Web 服务,`pip-audit` 扫描软件包中已知的安全漏洞,`k6` 和 Locust 生成测试流量,PostgreSQL 和 Redis 是数据库,RabbitMQ 是消息代理(在程序之间用队列保存消息的服务)。

| 模块 | 需要添加什么 |
|---|---|
| 05, 08 | `pytest`、`hypothesis`、`pytest-timeout` |
| 10 | Docker 可用(用于 `docker run -m` 和 `--init` 实验) |
| 11, 12, 16, P2 | `fastapi`、`uvicorn`、`httpx` |
| 15, P2 | 通过 Docker 运行 PostgreSQL(`docker run postgres` 或项目的 `docker compose`) |
| 18 | `pip-audit` |
| 21 | [k6](https://k6.io) 或 [Locust](https://locust.io) |
| 23, 24, P3 | 通过 Docker 运行 Redis。RabbitMQ 为可选。 |
| 26, P3 方案 D | 一个嵌入模型,例如 `ollama pull nomic-embed-text` |

**P3 方案 D** 会在完整的 Docker Compose 环境旁边运行一个本地模型。请准备 32 GB RAM,或为应用使用 3B–4B 的模型。

## 7. 验证你的环境

完成[模块 00 的环境搭建实验](../modules/00-the-ai-assisted-engineer/)。它以一份清单结束,用来确认每个部分都能正常工作。
