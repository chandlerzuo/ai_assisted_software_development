# T6 实验:把 tix 栈容器化

**你会遇到的术语:** *容器(container)* 是由*镜像(image)*(应用及其文件的只读快照)创建的隔离运行进程;*Dockerfile* 是构建镜像的文本配方;*Docker Compose* 根据 `compose.yaml` 同时启动多个容器;*Postgres* 是一种数据库,*Redis* 是一种高速内存缓存;*环境变量(environment variable)* 是程序启动时传给它的命名设置;*stdlib* 指 Python 内置的标准库,不需要额外安装任何东西。如有不清楚的,请参阅 [README](README.md) 中的关键术语。

你会得到一个能正常运行的小型 Web 应用(`app/app.py`,只用 Python 标准库),以及围绕它的一套有问题的容器配置。你的任务是让镜像小巧、安全、可复现,并让这个三服务栈可靠地启动。

```
lab/
├── app/app.py            # the service: /healthz, /readyz, /visits, /config
├── app/requirements.txt  # empty for now (stdlib only); P2 will add pinned deps
├── Dockerfile.bloated    # what an AI assistant produced. Don't use it; fix it.
├── compose.yaml          # app + Postgres + Redis, with 3 marked GAPs
├── .env.example          # copy to .env and change the values
├── check_dockerfile.py   # static checks for your Dockerfile (no Docker needed)
└── check_compose.py      # static checks for compose.yaml (no Docker needed)
```

**基本规则**

- 每个发布的端口都绑定到 `127.0.0.1`。本实验中的任何东西都不应能从另一台机器访问。
- 密钥只放在 `.env`(被 git 忽略)里,不放在其他任何地方:不放进 Dockerfile,不放进 `compose.yaml`,不放进镜像。
- 检查器是必要条件,而非充分条件。通过检查并不证明这个栈能工作;`docker compose up` 和 `curl` 才能证明。

## 第 0 部分:不用 Docker 运行应用(10 分钟)

在把某个东西容器化之前,先知道"正常工作"是什么样子。

```bash
cd lab                     # cd = change directory
# VAR=value before a command sets an environment variable for that run only
SECRET_KEY=dev APP_HOST=127.0.0.1 python3 app/app.py
# in another terminal
# curl sends a web request and prints the reply; -s = silent (no progress bar), -i = also show the status line and headers
curl -s http://127.0.0.1:8080/healthz     # {"status": "alive"}            200
curl -s -i http://127.0.0.1:8080/readyz   # {"db": false, "cache": false}  503 (no DB or Redis yet)
```

1. 不设置 `SECRET_KEY` 运行它。会发生什么?为什么在启动时失败比在第一次请求时失败更好?
2. (`/healthz` 和 `/readyz` 是 *HTTP 端点*:应用响应的 URL 路径;200 和 503 是 HTTP 状态码,分别表示 OK 和"服务不可用"。)各用一句话回答:`/healthz`(存活检查)和 `/readyz`(就绪检查)有什么区别?负载均衡器(把收到的请求分散到应用多个副本上的服务器)应该用哪一个来决定是否发送流量?

## 第 1 部分:修复臃肿的 Dockerfile(40 分钟)

```bash
python3 check_dockerfile.py Dockerfile.bloated     # 8 fail, 6 warn
```

1. **先读后改。** 对 `Dockerfile.bloated` 的每一行,在 `NOTES.md` 里写下它做了什么、有什么问题。至少有八个问题。检查器能发现其中大部分,但不是全部。例如,它看不出这个应用根本不需要编译器(它的 requirements 文件是空的),也不知道 `EXPOSE` 本身并不会发布任何端口。
2. 写一个新的 `Dockerfile`,要求:
   - 使用**固定版本的精简**基础镜像(`python:3.12-slim`;加分项:用摘要固定);
   - 在复制源代码**之前**先复制 `app/requirements.txt` 并安装依赖,这样修改代码不会重新运行安装;
   - 不安装运行时不需要的东西(没有 `vim`、`git`、`build-essential`);
   - **不含密钥**:`SECRET_KEY` 在运行时来自 `.env`;
   - 创建并切换到**非 root 用户**;
   - 使用 **exec 形式**的 `CMD ["python", "app/app.py"]`;
   - 可选:加一个调用 `/healthz` 的 `HEALTHCHECK`。
3. 写一个 `.dockerignore`,至少排除 `.env`、`.git`、`__pycache__/` 和 `Dockerfile.bloated`。
4. `python3 check_dockerfile.py Dockerfile` 应当输出 `0 fail`。在 `NOTES.md` 里解释剩余的 WARN 行,或者把它们修掉。

**如果你有 Docker**,请测量:

```bash
docker build -f Dockerfile.bloated -t tix:bloated .
docker build -t tix:slim .
docker images tix                                   # record both sizes
docker history tix:bloated | head                   # which layers are big?
docker run --rm tix:slim id                         # uid should NOT be 0
docker run --rm tix:bloated env | grep SECRET       # the bloated image leaks SECRET_KEY
docker run --rm tix:bloated ls -a /app              # ...and .env, if you created one
```

然后修改 `app/app.py` 中的一行,重新构建两个镜像,记录哪些步骤显示 `CACHED`。解释其中的差异。

## 第 2 部分:补上 compose 的 GAP(30 分钟)

```bash
# cp = copy a file
cp .env.example .env          # then edit both values
python3 check_compose.py compose.yaml    # 4 fail
```

1. **GAP 1:启动顺序。** 用普通列表写的 `depends_on` 只等待容器*启动*。Postgres 启动后还要几秒才能接受连接。把 `db` 和 `cache` 都改成 `condition: service_healthy`。
2. **GAP 2:数据持久化。** 为 Postgres 添加一个**命名卷**(`pgdata:/var/lib/postgresql/data`),并在顶层的 `volumes:` 键下声明它。
3. **GAP 3:Redis 健康检查。** 用 `redis-cli ping` 添加一个。
4. `python3 check_compose.py compose.yaml` 应当输出 `0 fail`。

**如果你有 Docker:**

```bash
docker compose up -d --build
docker compose ps                         # all three should be "healthy" or "running"
curl -s http://127.0.0.1:8080/readyz      # {"db": true, "cache": true}
curl -s http://127.0.0.1:8080/visits      # run it three times
docker compose logs app --tail 20
docker compose down                       # containers gone...
docker compose up -d
docker volume ls                          # ...but the pgdata volume is still there
docker compose down -v                    # -v deletes volumes too. Know what you're deleting.
```

证明端口只对本机开放(`lsof` 和 `ss` 列出在网络端口上监听的程序;`grep` 过滤行;`|` 把一条命令的输出传给下一条):`lsof -iTCP:8080 -sTCP:LISTEN`(macOS/Linux)或 `ss -ltnp | grep 8080`(Linux)应当显示 `127.0.0.1:8080`,而不是 `*:8080` 或 `0.0.0.0:8080`。

`NOTES.md` 的问题:在容器内部,应用监听 `0.0.0.0:8080`。为什么这是必要的?为什么在这里仍然是安全的?(提示:容器自己的网络接口与宿主机的端口发布。)

## 第 3 部分:开发容器(20 分钟,可选)

添加 `.devcontainer/devcontainer.json`(*开发容器(dev container)* 是用作开发环境的容器;这个 JSON 文件描述它),这样队友就能在 VS Code(或任何开发容器工具)中打开仓库,得到一个现成的 Python 环境:

- `"image": "mcr.microsoft.com/devcontainers/python:3.12"`(固定的标签,而不是 `latest`);
- `"forwardPorts": [8080]`(让容器的端口可以从你的机器访问);
- `"postCreateCommand"` 用来安装 `app/requirements.txt`;
- 文件里**没有密钥**。在 README 中说明每位开发者要创建自己的 `.env`。

写两句话:开发容器解决了哪个 `Dockerfile` 没有解决的问题?

## 第 4 部分:AI 环节(30 分钟)

使用你的本地模型(7B 以上)。

1. 提示词:*"Write a Dockerfile and docker-compose.yml for a Python web app on port 8080 with Postgres and Redis."* 把输出原样保存为 `ai/Dockerfile` 和 `ai/compose.yaml`。
2. 在运行任何检查器之前,先对照[评审检查清单](../README.md#review-checklist)手工评审,并列出你发现的每一个问题。
3. 对它运行两个检查器。检查器发现了哪些你漏掉的问题?你发现了哪些检查器漏掉的?
4. 让模型修复这些问题,**但不告诉它问题是什么**("review this for security and image size")。它发现了吗?修复有没有引入新的问题?

典型发现:`python:latest` 或 `python:3`;没有 `USER`;`ports: "8080:8080"`(所有接口)和 `"5432:5432"`(你的数据库暴露给了网络);明文的 `POSTGRES_PASSWORD: password`;没有健康条件的 `depends_on`;没有 `--no-cache-dir` 的 `pip install`;没有 `.dockerignore`。

## 交付物

- `Dockerfile`、`.dockerignore`、修好的 `compose.yaml`(以及可选的 `.devcontainer/devcontainer.json`)
- 两个检查器对你的文件的输出,显示 `0 fail`
- `NOTES.md`:对 `Dockerfile.bloated` 的逐行批判、上述问题的答案,以及(如果你用了 Docker)前后的镜像体积和缓存命中实验
- `ai/` 文件夹,包含模型的输出、你的评审和检查器对比

**绝不要提交 `.env`。**(*提交(commit)* 是 Git 历史中保存的一份快照,所以一旦提交,内容就会被永久保留。)每次提交之前运行 `git status`,确认它没有出现在列表里。
