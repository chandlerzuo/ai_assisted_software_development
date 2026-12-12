# 工具箱 T6:容器与开发环境

> **幻灯片:** [课程讲义](../../slides/T6-containers-and-dev-environments/index.html),包含镜像层、缓存命中、端口发布和 compose 启动的动画演示
> **取代 / 压缩:** 新工程师通常要在入职第一个月里吃苦头才能学会的"在我机器上能跑"相关知识:镜像、容器、Dockerfile、compose、卷和开发容器。
> **时间:** 90 分钟工作坊(第 1 学期第 13 周)+ 2–3 小时练习
> **先修内容:** [10 操作系统](../../modules/10-operating-systems/)(进程、文件、权限),[12 网络](../../modules/12-networking-and-the-web/)(端口、localhost),[T5 命令行利器](../T5-command-line-power-tools/)

## 关键术语(通俗说明)

- **操作系统(OS)与内核(kernel):** 操作系统是计算机上的基础软件(Linux、macOS、Windows)。它的**内核**是核心部分,负责控制硬件,并决定哪些程序可以使用 CPU、内存、文件和网络。
- **进程(process):** 一个正在运行的程序。**root** 是 Linux 上拥有全部权限的管理员账户;以 root 身份运行的进程可以修改系统上的任何东西。
- **依赖 / 运行时 / 库:** *库*是别人写好、供你的程序使用的代码;*依赖*是你的程序需要的任何库或工具;*运行时*是执行你代码的程序(对 Python 来说就是 `python` 解释器)。
- **环境变量(environment variable):** 程序启动时交给它的、放在源代码之外的命名设置(例如 `SECRET_KEY=abc`)。
- **端口(port):** 机器上一扇带编号的门(0-65535),一个程序在它上面监听网络连接。`localhost` / `127.0.0.1` 表示"这台机器本身"。**Docker** 是构建和运行容器的工具;当你输入 `docker` 命令时,真正干活的是它的后台服务 **Docker 守护进程**(*守护进程*是在后台持续运行的程序)。
- **数据库、缓存:** *数据库*(Postgres)永久存储数据;*缓存*(Redis)把常用数据放在高速内存里。两者都是独立的服务器程序,你的应用通过网络连接它们。
- **YAML:** 一种用于写设置的纯文本格式,由缩进的 `key: value` 行和 `- item` 列表组成。`compose.yaml` 就使用它。
- **CI(持续集成):** 每次你推送改动时,在干净的机器上自动构建并测试代码的服务。
- **shell / 终端命令:** 你在终端里输入命令(见 [T5](../T5-command-line-power-tools/));像 `-d` 或 `--rm` 这样的*标志(flag)* 是改变命令行为的选项。

## 为什么重要

你的应用在你的笔记本上能跑。到队友的机器上就崩了,因为他装的是 Python 3.10,而不是 3.12。在 CI 里失败,因为没装 Postgres。在生产环境失败,因为缺了一个环境变量。这些都是同一个问题:**环境是程序的一部分,但没人把它写下来。**

容器镜像(image)*就是*被写下来的环境(**仓库**,即"repo",是由 Git 跟踪的项目文件夹;Dockerfile 就放在仓库里你的代码旁边):操作系统库、语言运行时、依赖和你的代码,全都由仓库里的一个文本文件(`Dockerfile`)构建出来,并且像代码一样接受评审。在任何机器上运行同一个镜像,得到的行为都相同。`docker compose up` 把"安装并配置 Postgres 16 和 Redis 7"变成一条命令。

AI 助手经常写 Dockerfile,而且它们的产出通常*能跑*。这正是陷阱所在。典型的 AI Dockerfile 以 root 运行,使用 `python:latest`,体积是必要大小的十倍,每次改代码都重新构建所有依赖,把密码烤进任何拿到镜像的人都能读取的层里,还把你的数据库发布给整个网络。这些都不会表现为报错。你必须知道该检查什么。

## 学习目标

学完本模块后,学生能够:

- **解释**容器是什么(与宿主机共享内核的隔离进程),它与虚拟机有何不同,以及镜像与容器有何不同。
- **逐行阅读和编写** Dockerfile,并在某个文件改变时预测哪些层会重新构建、哪些来自缓存。
- **构建**小而安全的镜像:固定版本的精简基础镜像、依赖层先于源代码、运行时不含构建工具、非 root 用户、exec 形式的 `CMD`、`.dockerignore`。
- **运行并检查**容器,使用 `run`、`ps`、`logs`、`exec`、`stop` 和 `rm`。
- **安全地发布端口**(`127.0.0.1:8080:8080`),并解释为什么 `8080:8080` 会把服务暴露给网络上的所有机器。
- 用命名卷**持久化数据**,用绑定挂载共享代码,并知道哪一种在 `docker compose down -v` 后还能保留。
- 在运行时通过环境变量和 `.env` 文件**传入配置和密钥**,绝不放进镜像。
- 用健康检查和 `depends_on: condition: service_healthy` **编排**多服务栈(应用 + Postgres + Redis)。
- **评审** AI 生成的 Dockerfile 和 compose 文件,找出体积、安全和可复现性方面的问题。

## 核心概念

### 1. 为什么用容器:可复现性与隔离

| 没有容器 | 有容器 |
|---|---|
| README 里写着"先装 Python 3.12,再装 Postgres 16,然后……",却没人更新 | `docker compose up` |
| 两个项目在同一台笔记本上需要不同版本的 Postgres | 各自运行自己的容器 |
| CI 的环境与你的逐渐偏离 | CI 运行同一个镜像 |
| "在我机器上能跑" | 镜像*就是*那台机器 |

### 2. 容器与虚拟机

**虚拟机**(VM)用软件模拟一整台计算机,并运行带有自己内核的完整客户操作系统。它很重(几个 GB,启动需要几十秒),但隔离性很强。

**容器**是宿主机上的一个普通进程,由内核对它进行*隔离*:*命名空间*(namespace,一种内核功能)让它拥有私有的进程 ID、文件系统和网络视图,*cgroups*(控制组,另一种内核功能)限制它的 CPU 和内存。它与宿主机共享内核,因此启动只需几毫秒,额外开销很小。在 macOS 和 Windows 上,Docker Desktop(这些系统上的 Docker 应用)会运行一个小型 Linux 虚拟机,因为容器需要 Linux 内核,你的容器就运行在这个虚拟机里。

**结论:** 容器提供的是隔离,但其安全边界不如虚拟机强。在容器内以 root 运行的进程,比虚拟机里的 root 用户更接近宿主机上的 root。这就是要以非 root 用户运行的原因之一。

### 3. 镜像与容器

- **镜像(image)** 是只读模板(可以想象成计算机文件的一份冻结快照):由若干文件系统**层**加上元数据(默认命令、环境、暴露的端口)堆叠而成。它由名称和标签(`python:3.12-slim`)标识,精确地说是由内容摘要(digest,`sha256:…`,根据镜像内容计算出的指纹,因此任何改动都会产生不同的摘要)标识。*标签*(tag)是冒号后面便于人阅读的标记,例如 `3.12-slim`。镜像存放在**镜像仓库**(registry,托管镜像的服务器,如 Docker Hub)上,通过 *pull* 下载。
- **容器(container)** 是镜像的一个运行中(或已停止)的实例,顶部有一层很薄的可写层。删除容器,这个可写层也随之消失。

这种关系就像类与它的对象:一个镜像,许多容器。

### 4. 逐行解读 Dockerfile

**Dockerfile** 是一个由构建指令组成的文本文件,每行一条,每条以大写关键字(`FROM`、`RUN` 等)开头。Docker 按顺序执行它们,生成镜像。下面是所用关键字的简要参考:`FROM` 选择起始镜像;`RUN` 在构建时执行命令;`WORKDIR` 设置当前目录(类似 `cd`);`COPY` 把项目中的文件复制到镜像里;`USER` 设置应用以哪个账户运行;`EXPOSE` 记录应用使用的端口;`CMD` 是容器启动时运行的命令。`PID 1` 是容器里的第一个进程,`SIGTERM` 是操作系统发给进程的礼貌的"请关闭"信号(`SIGKILL` 是强制终止,无法拒绝)。

```dockerfile
# 1. base image: pinned version, slim variant
FROM python:3.12-slim
# 2. a non-root user (rarely changes, so it goes early)
RUN useradd --create-home --uid 10001 appuser
# 3. cd /app (created if missing)
WORKDIR /app
# 4. ONLY the dependency list first...
COPY app/requirements.txt app/requirements.txt
# 5. ...so this slow layer stays cached when the code changes
RUN pip install --no-cache-dir -r app/requirements.txt
# 6. now the source, which changes often
COPY app/ app/
# 7. the app runs as this user, not root
USER appuser
# 8. documentation only: EXPOSE publishes nothing
EXPOSE 8080
# 9. exec form: the app is PID 1 and receives SIGTERM
CMD ["python", "app/app.py"]
```

Dockerfile 的注释必须单独占一行。`RUN pip install x  # comment` 会把 `# comment` 传给 shell(在那里无害),但在 `COPY` 或 `EXPOSE` 上,`#` 之后的文字会被当作更多参数。

**层与缓存。**(*层*是一组保存下来的文件改动;镜像就是由它们堆叠而成。*缓存*是 Docker 对先前结果的记忆。)每条 `RUN`、`COPY` 和 `ADD` 都会产生一个文件系统层;其他指令只设置元数据。重新构建时,只要**指令及其输入(对 `COPY` 来说是被复制文件的内容)没变,并且它之前的每一步也都命中了缓存**,Docker 就会复用缓存中的这一步。第一次未命中会使其后的所有步骤失效。因此要按改动频率从*低*到*高*排列指令:

| 你编辑了 | 糟糕的顺序(先 `COPY . .` 再 `pip install`) | 好的顺序(先 requirements、安装,最后源代码) |
|---|---|---|
| `app/app.py` | `COPY . .` 未命中,所以安装重新运行(几分钟) | 只有第 6 步及之后重新运行(几秒) |
| `requirements.txt` | 安装重新运行 | 安装重新运行(这是正确的) |

**小镜像。** `python:3.12` 约 1 GB;`python:3.12-slim` 约 150 MB。镜像越小,拉取越快,启动越快,包含的有漏洞的软件包也越少。其他技巧:给 `pip`(Python 的包安装器)加 `--no-cache-dir`(避免它保留没人需要的下载文件);`apt-get` 是 Debian/Ubuntu Linux 上的包安装器,所以 `apt-get update && ... && rm -rf /var/lib/apt/lists/*` 这种写法会先下载包列表、安装,再删除列表,全部放在 `apt-get update && apt-get install -y --no-install-recommends … && rm -rf /var/lib/apt/lists/*` **同一条** `RUN` 里;还有**多阶段构建**,它在一个大镜像里编译,只把结果复制进一个小镜像。

**在后面的层里删除并不会让镜像变小。** 层是堆叠的,所以在后面的层里执行 `RUN rm big.tar` 只是把文件隐藏起来,前面的层依然包含它。密钥也是如此:`ENV SECRET_KEY=…` 或 `COPY .env` 会永远留在镜像历史里,任何能拉取该镜像的人都能读取(`docker history`、`docker save`)。

**固定基础镜像版本。** `python:latest` 的意思是"这台机器上次拉取时最新的那个版本"。相隔一个月的两次构建可能得到不同的 Python 版本。至少要固定一个标签(`python:3.12-slim`);要做到完全可复现,就固定摘要(`python:3.12-slim@sha256:…`),并有意识地更新它。

**`.dockerignore`** 让文件不进入构建上下文:`.env`、`.git`、`node_modules/`、`__pycache__/`、大型数据。没有它,`COPY . .` 会把你的密钥和 Git 历史一起复制进镜像。

### 5. 运行容器

```bash
docker build -t tix:dev .                     # build an image from ./Dockerfile, tag it tix:dev
docker images                                 # list images and their sizes
docker run --rm -d --name tix -p 127.0.0.1:8080:8080 --env-file .env tix:dev
docker ps                                     # running containers (-a: include stopped)
docker logs -f tix                            # stdout/stderr of the container (-f: follow)
docker exec -it tix sh                        # a shell inside the running container
docker stop tix                               # SIGTERM, then SIGKILL after 10 s
docker rm tix                                 # delete a stopped container (--rm did this for us)
```

`docker stop` 会向 PID 1 发送 SIGTERM。如果使用 shell 形式的 `CMD python app.py`,PID 1 是 `/bin/sh`,它不会转发这个信号,所以每次停止都要等满 10 秒,然后在应用没有干净关闭的情况下将其杀掉。请使用 exec 形式:`CMD ["python", "app.py"]`。

### 6. 端口:127.0.0.1 与 0.0.0.0

在自己的网络命名空间里,应用必须监听 `0.0.0.0`,即*容器*的所有网络接口。如果它监听 `127.0.0.1`,就只有容器内的进程能访问它,宿主机通过 `-p` 的转发就不会生效。

**发布**(`-p` 或 compose 的 `ports:`)才是把它暴露在*宿主机*上的操作:

| 发布规格 | 谁能连接 |
|---|---|
| `"127.0.0.1:8080:8080"` | 只有你机器上的程序 |
| `"8080:8080"` | **任何能访问你机器的人**:咖啡馆 Wi-Fi、办公室网络,如果你在云虚拟机上,甚至整个互联网 |
| (没有 `ports:`) | 只有同一个 compose 网络里的其他容器 |

数据库和缓存几乎从不需要发布。应用通过 compose 网络上的服务名(`db:5432`)访问它们。Docker 还会插入自己的防火墙规则,所以在 Linux 上,一个发布到 `0.0.0.0` 的端口可能绕过 `ufw` 这样的主机防火墙。

### 7. 卷与绑定挂载

| | 命名卷(`pgdata:/var/lib/postgresql/data`) | 绑定挂载(`./app:/app/app`) |
|---|---|---|
| 存放位置 | Docker 的存储区,由 Docker 管理 | 宿主机上的一个目录 |
| 用途 | 数据库文件等必须比容器活得更久的数据 | 开发时实时编辑源代码 |
| `docker compose down` 后是否保留 | 是 | 是(那是你自己的目录) |
| `docker compose down -v` 后是否保留 | **否:`-v` 会删除命名卷** | 是 |

容器自己的可写层会随容器一起被删除。如果你的数据库没有卷,`docker compose down` 就会删掉你的数据。

### 8. 环境变量与密钥

随环境变化的配置(主机名、端口、功能开关、凭据)在运行时来自**环境变量**,遵循 [twelve-factor](https://12factor.net/config) 约定。使用 compose 时:

```yaml
services:
  app:
    env_file: .env                  # SECRET_KEY=..., git-ignored
    environment:
      DB_HOST: db                   # non-secret config can be inline
  db:
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set it in .env}   # fail loudly if missing
```

提交带占位值的 `.env.example`;把 `.env` 加入 git 忽略。环境变量对任何能运行 `docker inspect` 的人仍然可见。生产系统使用密钥管理服务或 Docker/Kubernetes 密钥(以文件形式挂载),但规则不变:**镜像里绝不包含密钥。**

### 9. docker compose:多服务栈

```yaml
services:
  app:
    build: .
    ports: ["127.0.0.1:8080:8080"]
    depends_on:
      db:    { condition: service_healthy }
      cache: { condition: service_healthy }
  db:
    image: postgres:16-alpine
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U tix"], interval: 2s, retries: 15 }
    volumes: [pgdata:/var/lib/postgresql/data]
  cache:
    image: redis:7-alpine
    healthcheck: { test: ["CMD", "redis-cli", "ping"], interval: 2s, retries: 15 }
volumes:
  pgdata:
```

Compose 会创建一个私有网络,每个服务都可以**通过名称**(`db`、`cache`)访问。普通的 `depends_on: [db]` 只等到 db *容器启动*,而 Postgres 还需要几秒钟才能接受连接。`condition: service_healthy` 则会等到健康检查通过。即便如此,你的应用也应该重试连接,因为依赖在生产环境中同样会重启。

日常命令:`docker compose up -d --build`、`ps`、`logs -f app`、`exec db psql -U tix`、`down`,以及 `config`(打印完整解析后的文件,便于检查变量替换)。

### 10. 开发容器

**开发容器**(dev container,`.devcontainer/devcontainer.json`)描述的是*开发*环境:镜像、编辑器扩展、转发的端口和一条初始化命令。VS Code、GitHub Codespaces 和 JetBrains IDE 都可以在其中打开仓库,所以新队友从 `git clone` 到拥有可用的调试器只需几分钟。它也是 AI 智能体的好沙箱:智能体的命令在容器里运行,而不是直接在你的笔记本上。

### 11. 调试容器

| 症状 | 首先运行的命令 |
|---|---|
| 容器立即退出 | `docker ps -a`(退出码)、`docker logs <name>` |
| 从宿主机访问报"Connection refused" | 端口发布了吗?应用在容器*内部*监听的是 `0.0.0.0` 吗?`docker port <name>` |
| 应用连不上数据库 | 使用服务名,而不是 `localhost`;db 健康吗?`docker compose ps` |
| "`docker run` 能行,compose 里不行" | 用 `docker compose config` 查看真实的环境变量和端口 |
| 需要进去看看 | `docker exec -it <name> sh`(精简镜像可能没有 `bash`、`curl`、`ps`) |
| 每次构建都很慢 | 阅读构建输出,找到第一个不是 `CACHED` 的步骤;调整顺序 |
| 写文件时 Permission denied | 你是以非 root 身份运行(很好);在 Dockerfile 里对该目录执行 `chown` |

在容器内部,`localhost` 指的是容器自己,既不是你的笔记本,也不是数据库容器。

## 我们略过的内容(及原因)

- **Kubernetes。** 它是跨多台机器编排大量容器的编排器。你需要先理解镜像、容器、端口、卷和健康检查,而这些概念可以直接迁移。[模块 20](../../modules/20-delivery-ci-cd-and-deployment/)讲部署。
- **超出概念层面的容器内部原理**(手写命名空间和 cgroups、overlay 文件系统)。模块 10 讲操作系统的相关概念。
- **镜像仓库与发布。** 推送镜像属于部署问题;规则(固定版本、扫描、不含密钥)是相同的。
- **Podman、containerd 及其他运行时。** 命令和文件格式几乎一致;你在这里学到的可以迁移。

## AI 在哪里会出错

| 失败类型 | 示例 | 如何发现 / 预防 |
|---|---|---|
| **镜像巨大** | `FROM python:latest`(约 1 GB),外加 `build-essential`、`vim`、`git` | 精简基础镜像;运行时不带开发工具;`docker images` |
| **以 root 运行** | 没有 `USER` 行 | `USER appuser`;`docker run --rm img id` 不应打印 `uid=0` |
| **密钥烤进层里** | `ENV SECRET_KEY=dev-secret-123`,在存在 `.env` 时 `COPY . .` | `.dockerignore`;运行时传入环境变量;`docker history` |
| **端口绑定在 0.0.0.0** | `ports: ["5432:5432"]`,数据库暴露给网络 | 加 `127.0.0.1:` 前缀;根本不要发布数据库 |
| **`latest` 标签** | `image: redis` 或 `postgres:latest` | 固定版本;要完全可复现就用摘要 |
| **破坏缓存的顺序** | 在 `pip install` 之前 `COPY . .` | 先依赖清单,最后源代码 |
| **过期的 apt 层** | 单独一行 `RUN apt-get update` | 把 `update && install && rm -rf /var/lib/apt/lists/*` 放在同一条 `RUN` 里 |
| **shell 形式的 CMD** | `CMD python app.py`:`docker stop` 要花 10 秒并且是强制杀死 | `CMD ["python", "app.py"]` |
| **把"就绪"当成"已启动"** | `depends_on: [db]`,首次启动就崩溃 | 健康检查 + `service_healthy`,并在应用里加重试 |
| **数据库没有卷** | `docker compose down` 后数据消失 | 命名卷;清楚 `down -v` 会删除什么 |
| **容器内的 `localhost`** | compose 里写 `DB_HOST=localhost` | 使用服务名 |

## 实验(开源 LLM)

### 实验 T6.1:把 tix 栈容器化

- **目标:** 把一个臃肿、不安全的 Dockerfile 和一个脆弱的 compose 文件,改造成小巧、安全、可靠的栈。
- **准备:** [`lab/`](lab/):`app/app.py`(标准库 Web 服务)、`Dockerfile.bloated`、`compose.yaml`(三处标记的 GAP)、`.env.example`,以及两个静态检查器 [`check_dockerfile.py`](lab/check_dockerfile.py) 和 [`check_compose.py`](lab/check_compose.py)。检查器不需要 Docker,所以每一部分都可以在任何机器上评分。装有 Docker 的话,学生还可以测量镜像体积和缓存行为。
- **步骤:** 按照 [`lab/TASKS.md`](lab/TASKS.md):直接运行应用;逐行批判 `Dockerfile.bloated`;写出能通过检查器的 `Dockerfile` 和 `.dockerignore`;补上 compose 的三处 GAP(受健康检查约束的启动、Postgres 卷、Redis 健康检查);可选地添加一个开发容器。
- **关注什么:** 上面的"AI 在哪里会出错"表格。`Dockerfile.bloated` 几乎包含了其中所有问题。
- **交付物:** 你的 `Dockerfile`、`.dockerignore`、修好的 `compose.yaml`、显示 `0 fail` 的检查器输出,以及包含批判、答案和测量结果的 `NOTES.md`。

### 实验 T6.2:评审 AI 的栈

- **目标:** 在检查器发现之前,先抓住全新的 AI 生成的 Dockerfile 和 compose 文件中的失败模式。
- **步骤:** 请你的本地模型生成"一个带 Postgres 和 Redis 的 Python Web 应用的 Dockerfile 和 docker-compose.yml"。先用下面的检查清单手工评审,再运行两个检查器。比较各自发现了什么。不给任何提示,请模型"从安全和镜像体积角度评审",并记录它是否能发现自己的问题。
- **交付物:** AI 的原始输出、你的评审、检查器对比,以及模型的自我评审。

### 实验 T6.3:把你的项目容器化

- **目标:** 让你的 P1 或 P2 项目在一台全新的机器上用一条命令就能启动。
- **步骤:** 添加 `Dockerfile`、`.dockerignore`、`compose.yaml`(如有数据库则包含它)、`.env.example`,以及 README 中的"本地运行"一节。让一位同学克隆仓库,只按你的 README 从零运行。修复他们卡住的每一个地方。
- **交付物:** 这些文件,以及同学记录的卡住之处。

## 评审检查清单

- [ ] 基础镜像固定了版本(不是 `latest`,也不是无标签),并尽可能使用 slim 或 alpine?
- [ ] 依赖清单在源代码**之前**复制并安装?
- [ ] 运行时镜像里没有编译器、编辑器或 Git(或使用了多阶段构建)?
- [ ] `apt-get update && install && rm -rf /var/lib/apt/lists/*` 在同一条 `RUN` 里;`pip install --no-cache-dir`?
- [ ] 有 `USER` 行,使应用不以 root 运行?
- [ ] `ENV`、`ARG`、复制的文件和 compose 文件里都没有密钥;`.env` 被 git 忽略并列入 `.dockerignore`?
- [ ] 使用 exec 形式的 `CMD ["…"]`?
- [ ] 每个发布的端口都带 `127.0.0.1:` 前缀;数据库和缓存除非需要否则不发布?
- [ ] 依赖服务有健康检查,并且 `depends_on` 使用 `condition: service_healthy`?
- [ ] 每份必须在 `docker compose down` 后保留的数据都有命名卷?
- [ ] 服务之间用服务名互相引用,而不是 `localhost`?

## 练习

1. 用你自己的话说:镜像和容器有什么区别?容器和虚拟机有什么区别?
2. 某个 Dockerfile 第 3 行是 `COPY . .`,第 4 行是 `RUN pip install -r requirements.txt`。你修改了 `app.py` 中的一条注释。哪些步骤会重新运行?重新排序,使得只有一个开销很小的步骤重新运行。
3. `RUN wget big.tar.gz && tar xzf big.tar.gz`,然后在后面一行 `RUN rm big.tar.gz`。镜像会变小吗?为什么不会,又该如何修复?
4. 为什么应用必须在容器**内部**监听 `0.0.0.0`?为什么 `127.0.0.1:8080:8080` 仍然是安全的?
5. AI 为 Postgres 生成了 `ports: ["5432:5432"]` 和 `POSTGRES_PASSWORD: postgres`。你正连着咖啡馆的网络。陌生人能做什么?给出两种修复办法。
6. 你的应用在第一次 `docker compose up` 时因连接数据库被拒绝("connection refused")而崩溃,第二次却能正常运行。解释原因并修复。
7. 你运行了 `docker compose down -v`,本地数据没了。`-v` 做了什么?只用 `down` 会保留什么?
8. `docker stop` 每次都恰好花 10 秒。Dockerfile 里可能出了什么问题?
9. ★ 写一个两阶段的 Dockerfile:第一阶段安装 `build-essential` 并为你的依赖构建 wheel;第二阶段是 `python:3.12-slim`,只安装这些 wheel。解释最终镜像里有什么、没有什么。
10. ★ Dockerfile 里曾有 `ENV SECRET_KEY=dev-secret-123`,镜像已被推送到共享镜像仓库。这一行后来已被删除。列出你需要做的所有事情。

## 关键要点

- 镜像是被写下来的环境。容器是从它运行起来的进程,相互隔离但共享宿主机的内核。
- 按改动频率从低到高排列 Dockerfile 指令。第一次缓存未命中会导致其后的一切都重新构建。
- 小、固定版本、非 root、exec 形式、`.dockerignore`:修复大多数 AI Dockerfile 的五个习惯。
- 密钥在运行时传入。任何进入层里的东西都会永远留在镜像里。
- 在 `127.0.0.1` 上发布。`8080:8080` 意味着整个网络。
- 命名卷比容器活得更久;`down -v` 会删除它们。
- "已启动"不等于"就绪"。使用健康检查和 `service_healthy`,并且仍要在应用里重试。

## 延伸阅读

- [Docker 文档:构建最佳实践](https://docs.docker.com/build/building/best-practices/)
- [Docker 文档:Compose 文件参考](https://docs.docker.com/reference/compose-file/),包括 `depends_on` 和 `healthcheck`
- [Docker 文档:端口发布与映射](https://docs.docker.com/engine/network/port-publishing/)
- [The Twelve-Factor App:配置](https://12factor.net/config)
- [开发容器规范(Development Containers specification)](https://containers.dev/)
- [OWASP Docker 安全速查表](https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html)
