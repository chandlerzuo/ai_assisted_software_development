# T7 实验:处理一起(模拟的)事故

你是 **checkout-api** 的备用值班人员(如果主值班人员没有响应,就会被呼叫的后备人员)。checkout-api 是一个售票网站"支付"按钮背后的服务(持续运行并响应其他程序请求的程序)。UTC 时间 14:08,一次呼叫(自动发到值班人员手机上的告警)被触发了。UTC 是工程师使用的全球统一时区,这样时间戳才能一致。你手里有真实响应人员会有的同样材料:告警、仪表盘、日志、两条链路追踪、运维手册和事故频道。一切都是合成的。

下面的命令在终端里运行(见 T5)。`cd` 进入一个文件夹;`python3 file.py` 运行一个 Python 脚本;`open` 用默认应用打开文件。

```bash
cd lab
python3 make_incident.py            # writes incident/ (deterministic; about 3 MB)
open incident/dashboard.html        # or xdg-open / start; it's a self-contained file
```

| 文件 | 它是什么 | 现实中的对应物 |
|---|---|---|
| `incident/alert.json` | 告警(被触发的指标规则),附带其呼叫事件(已通知、已升级、已确认) | PagerDuty / Opsgenie / Grafana OnCall |
| `incident/dashboard.html` | p99 和 p50 延迟、错误率、请求速率、部署标记 | Grafana 仪表盘 |
| `incident/metrics.csv` | 仪表盘背后逐分钟的数字 | Prometheus 查询结果 |
| `incident/app.log.jsonl`(每行一条 JSON 记录) | 来自三个 pod 的约 11,000 条结构化日志 | Loki / Elasticsearch / CloudWatch Logs |
| `incident/traces/*.json` | 一个慢的和一个正常的 confirm 请求,以 span 表示 | Jaeger / Tempo / Zipkin |
| `incident/runbook.md` | 告警说该怎么做 | 团队 wiki |
| `incident/chat.md` | 导出的事故频道 | Slack / Teams / Zulip |

## 第 1 部分:分诊(30 分钟)

根据这些材料工作,而不是根据 `make_incident.py` 文档字符串里的故事(先不要读它)。

1. **阅读告警。** 触发了什么条件?什么时候?谁被呼叫了,谁确认了?为什么是别人?
2. **阅读仪表盘。** 各用一句话回答:什么变了,什么时候变的,部署标记在告诉你什么?是 p50 也升高了,还是只有 p99?这个差别意味着什么?
3. **缩小日志范围**(逐步过滤,直到只剩少数几行),使用运维手册里的查询或你自己的查询。写下每条查询及其结果。是哪个端点?哪个版本?哪个状态码和消息?`unhandled ValueError` 是这次事故的一部分吗?(与之前一小时对比。)
4. **阅读两条链路追踪。** 画出(或描述)每一条的瀑布图。慢的那条时间花在哪里?快的那条为什么快?
5. **找出第二个问题。** 日志里有些东西本不应该出现。它是什么,从什么时候开始,有多少行?

把你的答案记录在 `my_facts.txt`(你创建的纯文本文件)中,每行一个 `key: value`,然后检查它们。`facts` 参数告诉脚本把你的答案与数据比较:

```bash
python3 check_incident.py facts incident/ my_facts.txt
```

键:`impact_start`、`alert_fired`、`acknowledged`、`minutes_to_ack`、`escalated`、`trigger_version`、`worst_endpoint`、`recovered`、`failed_requests`、`failed_confirms`、`peak_error_minute`、`leaked_header_lines`。`python3 check_incident.py facts incident/`(不带答案文件)会列出每个键的含义。时间格式为 `HH:MM` UTC。`recovered` 是**回滚开始之后**(回滚就是重新部署上一个版本)p95(95% 的请求都比它快的延迟)低于 500 毫秒的第一分钟。这是数据的属性,而不是某人*说*已缓解的时间。

## 第 2 部分:写下来(40 分钟)

### 2a. 缺陷工单(`ticket.md`)

工单是团队跟踪器里的一条书面工作项。使用以下结构。好的工单,没在频道里的人也能接手。

```markdown
**Title:** <what's broken, where, since when>, in under 80 characters
**Severity / priority:** <S1–S4 / P0–P3, and one line on why>   (severity = how bad; priority = how soon; see the module README)
**Summary:** 2–3 sentences: symptom, scope, current state (mitigated? still happening?)
**Impact:** who was affected, how many requests/users, for how long (with numbers)
**Timeline (UTC):** bullet list, from the first bad deploy to resolution
**Evidence:** the exact queries you ran and their results; trace IDs; dashboard panel
**Root cause (suspected or confirmed):** what, and how you know
**Next steps:** numbered, each with an owner role and a definition of done
**Links:** PR #1482 (pull request: the proposed code change), the alert, the dashboard, follow-up tickets
```

同时把**第二个问题**作为独立的工单(`ticket-security.md`)提交。保持简短、基于事实,并且不要把泄露的值写进去。

### 2b. 状态更新(`status_updates.md`)

写出 jordan(负责沟通)本应发布的三条公开状态页更新(客户阅读的公开通告):

1. **调查中**(约 14:22):客户看到了什么,你们正在处理,以及下一次更新的时间。
2. **监控中**(约 14:37):已应用修复,以及客户应当做什么(如果需要的话)。
3. **已解决**(约 14:55):用平实的语言说明发生了什么,开始和结束的时间,必要时致歉。

规则:不含内部名称(pod、PR 编号、人名),不指责,不把猜测当作事实陈述,不含密钥,并且每一条非最终的发布都要写明下一次更新的时间。

### 2c. 分享之前先扫描

```bash
python3 check_incident.py scan ticket.md ticket-security.md status_updates.md
```

扫描会查找形似密钥的文本(Bearer 令牌、API 密钥、邮箱)。它必须输出 `0 finding(s): clean`。然后对 `incident/chat.md` 运行它,并解释每一个发现。

## 第 3 部分:AI 环节(30 分钟)

使用你的本地模型(7B+ 表示 70 亿参数或更多;更大的模型更能遵循指令)。**先脱敏**:绝不要把真实的事故频道(**Bearer 令牌**是在 `Authorization` 头里发送、用来证明身份的秘密字符串;任何持有它的人都可以冒充该用户)、真实日志,或任何含有令牌、邮箱或客户数据的内容,粘贴到你所在组织未批准的 AI 工具里。在本实验中,制作一份脱敏后的 `chat.md` 副本,把令牌和邮箱替换为 `[REDACTED]`,并对它运行 `scan` 以证明它是干净的。

1. **总结。** 把脱敏后的聊天记录交给模型,并问:*"Summarize this incident in five bullets: cause, impact, timeline, mitigation, follow-ups."* 把输出保存为 `ai/summary.md`。
2. **事实核查**:对照你的 `my_facts.txt` 逐行核查。把每项说法标为*有依据*、*无依据*(不在证据中)或*错误*。常见的失败要留意:
   - 怪罪数据库演练(riley 在频道里这么说;证据表明并非如此);
   - 把某人*说*"已缓解"的时间(14:36)当作恢复时间(数据显示是 14:33);
   - 为"失败的结账"编造一个数字(聊天里从未给出;是你计算出来的);
   - 漏掉安全方面的后续事项,或者把它并入延迟问题。
3. **起草工单。** 让模型用上面的模板把聊天记录变成一张缺陷工单。与你的对比。它哪些地方对了?哪些地方会误导下周阅读它的工程师?
4. **用提示词要求诚实。** 用这个提示词重做第 1 步:*"Only state facts that appear in the text. Mark anything uncertain as (unconfirmed). Do not estimate numbers."* 有帮助吗?

## 交付物

- `my_facts.txt` 和检查器的输出(12/12)
- `queries.md`:你运行的每一条日志或指标查询,及其结果
- `ticket.md`、`ticket-security.md`、`status_updates.md`,以及显示它们干净的扫描输出
- `ai/`:脱敏后的聊天记录、模型的总结和工单、你逐项说法的事实核查,以及与你自己版本的对比
- 三句话:基于这次事故,你会在**告警**、**运维手册**或**值班安排**上改变什么?(提示:确认花了 6 分钟。)
