# 运维手册:checkout-api

负责人:checkout 团队 · 最后评审:2026-10-02 · 合成数据,用于 T7 实验。

**运维手册(runbook)** 是针对某条具体告警的分步响应指南。术语:*p99* = 99% 的请求都比它快的延迟;*p50* = 中位数;*p95* = 95% 的请求都比它快的延迟;*pod* = 服务的一个运行中的副本;*事故频道* = 为一次故障专设的聊天室。

## Checkout 延迟过高

**告警:** `CheckoutLatencyHigh`:checkout-api 的 p99 延迟连续 5 分钟 > 1500 ms。严重程度:呼叫(会给值班人员打电话)。

**对客户意味着什么:** checkout 很慢或失败。人们在点击"Pay"之后看到转圈,有些人看到"Something went wrong"。每过一分钟都在损失销售额。

### 1. 确认并通告(前 5 分钟)

1. 确认呼叫,让它停止升级。
2. 开启一个名为 `#inc-<short-description>` 的事故频道。发布告警和仪表盘链接。
3. 说明谁是**事故指挥官(IC)**。在有人接手之前,就是你。
4. 如果客户受到影响,请一个人负责**沟通**,并在 15 分钟内发布第一条状态更新,哪怕只是"调查中"。

### 2. 查看仪表盘

打开 checkout-api 仪表盘。回答以下问题,并把答案发布到频道里:

- p99 是什么时候越过阈值的?p50 也升高了吗(所有人都慢),还是只有 p99(少数请求非常慢)?
- 错误率升高了吗?是哪些状态码?(HTTP 状态码:504 = 等待某个东西超时;500 = 我们的代码崩溃了。)
- 开始时间附近有**部署标记**吗?有配置变更吗?有流量激增吗?

### 3. 用日志和链路追踪缩小范围

`jq` 过滤 JSON;`select(...)` 保留匹配的行;`sort | uniq -c | sort -rn` 统计相同的行并把最多的排在前面(见 T5)。`.ts` 是时间戳。

```bash
# which endpoints are failing, since the alert window started?
jq -r 'select(.status >= 500 and .ts >= "<START>") | .path' app.log.jsonl | sort | uniq -c | sort -rn
# which version and pod are they on?
jq -r 'select(.status >= 500 and .ts >= "<START>") | "\(.version) \(.pod)"' app.log.jsonl | sort | uniq -c
```

打开一个慢请求的链路追踪。找最宽的 span,以及大量重复的 span(循环中做 I/O)。

### 4. 先缓解,再找根本原因

| 如果你看到 | 就这样做 |
|---|---|
| 在一次部署后 30 分钟内开始,且错误出现在新版本上 | **回滚**(重新部署上一个版本)。事故期间不要向前调试。 |
| DB(数据库)连接达到连接池上限(应用维持一组固定的已打开数据库连接,而全部都在使用),DB CPU 正常 | 应用持有连接的时间过长(慢查询,或每个请求使用过多连接)。回滚,或降低流量。 |
| DB CPU 高或锁等待高 | 呼叫 DB 值班人员。 |
| 某个依赖(payments-api)很慢 | 查看它的状态页并提醒它的值班人员。考虑快速失败。 |

回滚 checkout-api(`--to previous` 选择上一个版本;`status` 显示每个 pod 正在运行什么):

```bash
deployctl rollback checkout-api --to previous     # one pod at a time, ~1 min per pod
deployctl status checkout-api                      # wait until all pods show the old version
```

缓解之后,在宣布事故解决之前,先观察仪表盘 10–15 分钟。

### 5. 收尾

- 最终状态更新:发生了什么,何时开始、何时结束,以及客户应当做什么(通常什么也不用做)。
- 提交后续工单:根本原因的修复、测试或告警方面的缺口,以及你顺路发现的其他问题。
- 确定事后复盘(对事故的无责书面评审)的负责人和日期。

### 已知的红鲱鱼

- **DB 维护通知。** 副本演练(对备份数据库副本进行的故障转移练习)不会影响主节点(线上正在使用的那份)。在怪罪数据库之前,先检查主节点的 CPU 和锁等待。
- **`unhandled ValueError: invalid seat id`。** 大约每隔几分钟出现一次 500 是由错误的客户端输入造成的正常背景噪声。与事故前一小时对比。
