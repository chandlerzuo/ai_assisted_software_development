# Translation guide (Chinese `zh`, Spanish `es`)

Each translated edition mirrors the English one. The Chinese sections below apply to `zh`; the Spanish rules are in the last section. English stays the source of truth; when an English page changes, update its Chinese counterpart.

## File layout

| English | Chinese |
|---|---|
| `X/Y.md`, `X/README.md` (anywhere except `slides/`) | `zh/X/Y.md`, `zh/X/README.md` (same relative path under `zh/`) |
| `slides/NN-name/index.html` | `slides/NN-name/index.zh.html` (next to the English deck, so `../vendor` and `../shared` paths still work) |
| `slides/index.html` (deck catalog) | `slides/index.zh.html` |

`site/build.mjs` builds both languages. Language switch links appear in the site top bar and on every deck (`slides/shared/deck.js`).

## Rules for Markdown pages

- **Link targets stay exactly as in the English file** (relative to the English file's location). The build resolves them and points to the Chinese page when one exists. Translate only the link text.
- Keep the structure identical: same headings in the same order, same tables, same lists, same code fences.
- Title line: `# 模块 NN:…` for `# Module NN: …`, and `# 工具箱 TN:…` for `# Toolkit TN: …` (the navigation strips these prefixes).
- **Do not translate**: code, commands, file names and paths, identifiers, URLs, command output, the contents of code fences (but translate comments inside code fences in teaching snippets only when they are explanatory prose; keep tokens like `TODO` as they are), model names, product names.
- Translate headings, prose, table text, callouts, exercise text, and answers.
- Mermaid diagrams: translate node labels only; keep the syntax intact.
- Keep Markdown valid: balanced code fences, tables with the same column count.
- Style: natural, clear Simplified Chinese (zh-CN) for university students, concise, matching the English tone. Use full-width punctuation in Chinese sentences; use a half-width space between Chinese and Latin letters/digits (e.g. `使用 Git 提交`).

## Terminology

On **first use in a page**, write 中文术语 (English) for terms below and for any other technical term a Chinese-speaking student may meet in English at work: e.g. `提交(commit)`. Afterwards use the Chinese term alone, unless the English form is the normal one (Git, API, JSON, HTTP, SQL, CPU, token, prompt).

| English | 中文 |
|---|---|
| AI-assisted software development | AI 辅助软件开发 |
| specification / spec | 规格说明(规格) |
| prompt | 提示词(prompt) |
| coding agent | 编程智能体 |
| LLM / large language model | 大语言模型(LLM) |
| open-weight model | 开放权重模型 |
| context window | 上下文窗口 |
| hallucination | 幻觉 |
| token | token |
| test / unit test | 测试 / 单元测试 |
| assertion | 断言 |
| coverage | 覆盖率 |
| mutation testing | 变异测试 |
| regression | 回归 |
| bug | 缺陷(bug) |
| debugger / breakpoint | 调试器 / 断点 |
| code review | 代码评审 |
| pull request | 拉取请求(pull request) |
| repository | 仓库 |
| commit / branch / merge / rebase | 提交 / 分支 / 合并 / 变基 |
| working tree / staging area | 工作区 / 暂存区 |
| remote | 远程仓库 |
| terminal / shell | 终端 / shell |
| compiler / interpreter | 编译器 / 解释器 |
| compile | 编译 |
| bytecode | 字节码 |
| kernel | 内核 |
| operating system | 操作系统 |
| process / thread | 进程 / 线程 |
| concurrency / parallelism | 并发 / 并行 |
| race condition | 竞态条件 |
| deadlock | 死锁 |
| mutex / lock | 互斥锁 / 锁 |
| file descriptor | 文件描述符 |
| system call | 系统调用 |
| memory / stack / heap | 内存 / 栈 / 堆 |
| cache | 缓存 |
| data structure / algorithm | 数据结构 / 算法 |
| time complexity / Big-O | 时间复杂度 / 大 O 记号 |
| hash table | 哈希表 |
| array / linked list | 数组 / 链表 |
| tree / graph | 树 / 图 |
| queue / stack (data structure) | 队列 / 栈 |
| network / protocol / packet | 网络 / 协议 / 数据包 |
| client / server | 客户端 / 服务器 |
| API / endpoint | API / 端点 |
| database / transaction / index | 数据库 / 事务 / 索引 |
| schema / migration | 模式(schema) / 迁移 |
| container / image | 容器 / 镜像 |
| CI/CD / pipeline | 持续集成与持续交付(CI/CD) / 流水线 |
| deploy / rollback / canary | 部署 / 回滚 / 金丝雀发布 |
| observability / logs / metrics / traces | 可观测性 / 日志 / 指标 / 链路追踪 |
| reliability / availability | 可靠性 / 可用性 |
| latency / throughput | 延迟 / 吞吐量 |
| SLO / SLA / SLI | SLO / SLA / SLI |
| postmortem / blameless | 事后复盘 / 无责 |
| incident / on-call | 事故 / 值班 |
| refactoring | 重构 |
| module / class / object / function | 模块 / 类 / 对象 / 函数 |
| immutable | 不可变 |
| design document | 设计文档 |
| trade-off | 权衡 |
| scalability | 可扩展性 |
| load balancer | 负载均衡器 |
| shard / replica | 分片 / 副本 |
| consistency / eventual consistency | 一致性 / 最终一致性 |
| idempotent | 幂等 |
| authentication / authorization | 认证 / 授权 |
| injection / XSS / CSRF | 注入 / XSS / CSRF |
| threat model | 威胁模型 |
| lab / exercise / project / capstone | 实验 / 练习 / 项目 / 毕业设计(capstone) |

Inclusive language: translate primary/replica as 主节点/副本 and leader/follower as 领导者/追随者; do not use 主从 (the Chinese equivalent of master/slave), and do not translate to anything meaning whitelist/blacklist (use 允许列表/拒绝列表).

## Rules for slide decks (`index.zh.html`)

- Start from a copy: `cp slides/NN-name/index.html slides/NN-name/index.zh.html`, set `<html lang="zh-CN">`.
- Translate everything the audience reads: titles, bullets, table text, callouts, captions, button/label text, and speaker notes (`<aside class="notes">`).
- That includes **string literals inside the deck's `<script>`** that are shown on screen (visualization captions, labels, comments, step descriptions, terminal comments).
- Do **not** change: HTML structure, class names, ids, selectors, attributes, `data-*` values, CSS, script logic, numbers used in computations, code samples, terminal commands, real command output, URLs.
- Keep line breaks and element structure so animations and fragments (`class="fragment"`) behave the same. Keep text length reasonable: Chinese is shorter than English, so layout normally still fits; do not add content.
- Do not edit `slides/shared/` or `slides/vendor/`.
- Check: the deck must have the same number of `<section>` tags as the English one, and `cd slides/tools && node check.mjs <deck-dir-name> --file index.zh.html` must report OK (no JS errors, no overflow). Install is already done (`npm install` has been run); if it fails with a missing Chrome, skip it and report that.


---

# Spanish edition (`es`)

Same file layout as Chinese with `es` instead of `zh`: Markdown goes to `es/<same relative path>`, decks to `slides/NN-name/index.es.html`, the catalog to `slides/index.es.html`. `<html lang="es">` in decks. Link targets are never changed (see the link rule above). Title lines: `# Módulo NN: …` for `# Module NN: …`, and `# Herramientas TN: …` for `# Toolkit TN: …`; the navigation strips these prefixes (`Módulo`, `Herramientas`).

## Style

- Neutral international Spanish for Latin American and Spanish students: no regionalisms, no voseo. Address the reader as **tú** (informal singular), matching the friendly tone of the English "you". Use "computadora" for computer.
- Natural, idiomatic Spanish, not word-for-word English. Keep the same tone: concise, concrete, direct. Restructure sentences when needed, but keep the same content, headings, and order.
- Use inverted question and exclamation marks (¿ ¡), accents, and ñ. Use Spanish quotation style « » or plain quotes consistently within a page. Decimal comma is not required: keep numbers as in the English source (do not alter numeric examples or code).
- Headings: sentence case (only the first word and proper nouns capitalized), as is normal in Spanish.
- Inclusive language: neutral phrasing where possible ("el estudiantado", "las personas que..."), but do not make the text awkward; never use "maestro/esclavo" (use primario/réplica, líder/seguidor), never "lista blanca/negra" (use lista de permitidos / lista de bloqueados).

## Markdown pitfalls learned from the Chinese edition

- Emphasis markers must stay valid CommonMark: do not put `**` or `*` directly against punctuation on the inside with a letter on the outside (e.g. `palabra**¿Qué?**` fails). Put a space outside the markers, or keep punctuation outside the bold: `**¿Qué puede salir mal?**` is fine only when preceded by a space or line start.
- **In-page anchors:** a link like `[texto](#some-heading)` or `[x](../README.md#some-heading)` points at a heading's generated id, and ids are derived from the translated heading text (lowercase, spaces to hyphens, punctuation removed, accents kept). When a link target has a `#fragment`, rewrite the fragment to the slug of the **Spanish** heading it points to. Never leave the English fragment.
- Keep tables with the same number of columns; keep code fences balanced.
- Do not translate `data-*` attribute values or ids in decks; do translate the `data-footer` text (it is displayed).

## Terminology (Spanish)

On first use in a page write the Spanish term followed by the English term in parentheses when the English one is the common one in the industry (for example "solicitud de extracción (pull request)"), then use the Spanish term alone. For widely used English terms keep them in English (Git, API, JSON, HTTP, SQL, token, prompt, commit when used as a verb of the Git command) with a short gloss on first use.

| English | Español |
|---|---|
| AI-assisted software development | desarrollo de software asistido por IA |
| specification / spec | especificación |
| prompt | prompt (instrucción al modelo) |
| coding agent | agente de programación |
| LLM / large language model | modelo de lenguaje grande (LLM) |
| open-weight model | modelo de pesos abiertos |
| context window | ventana de contexto |
| hallucination | alucinación |
| token | token |
| test / unit test | prueba / prueba unitaria |
| assertion | aserción |
| coverage | cobertura |
| mutation testing | pruebas de mutación |
| regression | regresión |
| bug | error (bug) |
| debugger / breakpoint | depurador / punto de interrupción |
| code review | revisión de código |
| pull request | solicitud de extracción (pull request) |
| repository | repositorio |
| commit / branch / merge / rebase | commit / rama / fusión (merge) / rebase |
| working tree / staging area | árbol de trabajo / área de preparación (staging) |
| remote | remoto |
| terminal / shell | terminal / shell |
| compiler / interpreter | compilador / intérprete |
| compile | compilar |
| bytecode | bytecode |
| kernel | kernel (núcleo) |
| operating system | sistema operativo |
| process / thread | proceso / hilo |
| concurrency / parallelism | concurrencia / paralelismo |
| race condition | condición de carrera |
| deadlock | interbloqueo (deadlock) |
| mutex / lock | mutex / candado |
| file descriptor | descriptor de archivo |
| system call | llamada al sistema |
| memory / stack / heap | memoria / pila / montículo (heap) |
| cache | caché |
| data structure / algorithm | estructura de datos / algoritmo |
| time complexity / Big-O | complejidad temporal / notación O grande |
| hash table | tabla hash |
| array / linked list | arreglo / lista enlazada |
| tree / graph | árbol / grafo |
| queue / stack (data structure) | cola / pila |
| network / protocol / packet | red / protocolo / paquete |
| client / server | cliente / servidor |
| API / endpoint | API / endpoint (punto de acceso) |
| database / transaction / index | base de datos / transacción / índice |
| schema / migration | esquema / migración |
| container / image | contenedor / imagen |
| CI/CD / pipeline | integración y entrega continuas (CI/CD) / pipeline |
| deploy / rollback / canary | desplegar / revertir (rollback) / despliegue canario |
| observability / logs / metrics / traces | observabilidad / registros (logs) / métricas / trazas |
| reliability / availability | fiabilidad / disponibilidad |
| latency / throughput | latencia / rendimiento (throughput) |
| SLO / SLA / SLI | SLO / SLA / SLI |
| postmortem / blameless | análisis posincidente (postmortem) / sin culpas |
| incident / on-call | incidente / guardia (on-call) |
| refactoring | refactorización |
| module / class / object / function | módulo / clase / objeto / función |
| immutable | inmutable |
| design document | documento de diseño |
| trade-off | compromiso (trade-off) |
| scalability | escalabilidad |
| load balancer | balanceador de carga |
| shard / replica | fragmento (shard) / réplica |
| consistency / eventual consistency | consistencia / consistencia eventual |
| idempotent | idempotente |
| authentication / authorization | autenticación / autorización |
| injection / XSS / CSRF | inyección / XSS / CSRF |
| threat model | modelo de amenazas |
| lab / exercise / project / capstone | laboratorio / ejercicio / proyecto / proyecto final (capstone) |

## Quality bar

Translate completely: no summarizing, omissions, or added content. After translating a file, re-read it against the English and check: nothing missing (compare heading, table-row, link, and code-fence counts), numbers and code unchanged, terminology consistent with the table, no leftover untranslated prose, no calques that read as translated English.
