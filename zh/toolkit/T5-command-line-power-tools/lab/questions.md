# T5 实验:日志侦探

生成日志,然后**只用命令行工具**回答每个问题:`rg`、`grep`、`jq`、`sort`、`uniq`、`cut`、`wc`、`head`、`tail`、`awk`、`sed`。不用 Python,不用电子表格,不用编辑器。对每个问题,除了答案之外,还要把你**使用的命令**记录在 `commands.md` 中。

```bash
python3 make_logs.py                 # writes app.log.jsonl (12,000 lines, synthetic)
```

(术语:*JSON* 是由命名字段组成的文本格式;*种子(seed)* 是让随机生成可重复的一个数字;`ts` 是时间戳;*status* 是 HTTP 结果码,例如 503 = 服务不可用,429 = 请求过多;*延迟(latency)* 是一个请求花费的时间,单位为毫秒;*p50/中位数*是中间值。参见 README 的关键术语。)

每一行是一个 JSON 对象:

```json
{"ts":"2026-03-14T09:00:00.543Z","level":"INFO","service":"api-3","method":"GET","path":"/v1/events/{id}/seats","status":200,"latency_ms":40,"user":"u0663","request_id":"req-6b8e7aa6e9","msg":"ok"}
```

## 问题

把答案写在 `my_answers.txt` 中,每行一个,格式为 `N: answer`。

1. 有多少行的 level 是 `ERROR`?
2. 哪个服务返回的 `503` 响应最多?
3. 第一个 `503` 出现在哪一分钟(`HH:MM`)?
4. 哪个用户收到的 `429`(被限流)响应最多,有多少个?格式:`user count`。
5. 按 5xx 响应数量排序的前 3 个路径,最多的在前,用逗号分隔。
6. 文件中最高的 `latency_ms` 及其 `request_id`。格式:`latency request_id`。
7. 有多少个不同的用户至少发出过一次请求?
8. `GET /v1/events` 的中位数延迟。(如果个数为偶数,取中间两个值中较小的那个。)
9. 有多少个 `500` 响应,它们共有的消息是什么?格式:`count message`。
10. 每小时的请求数。格式:`09 N, 10 N, 11 N`。
11. 第 6001 行的请求的方法、路径和状态码是什么?格式:`METHOD path status`。
12. ★ 在 11:20(含)到 11:45(不含)之间,`api-2` 的请求中有百分之多少返回了 5xx 状态码?四舍五入到整数百分比。格式:`43%`。

然后自行检查:

```bash
python3 check_answers.py app.log.jsonl my_answers.txt
```

## 第 2 部分:AI 环节

1. 选三个你觉得困难的问题。让你的本地模型为每个问题写一条单行管道。**在运行任何东西之前**,先写下你预期它的管道每一级会输出什么。
2. 运行它的管道。它们得出正确答案了吗?要留意的常见失败:`uniq -c` 前面没有 `sort`、`grep 503` 匹配到延迟 1503、对数字使用 `sort` 却没加 `-n`、会丢掉缺少字段的行的 `jq` 过滤器,以及差一错误的中位数计算。
3. 用 `python3 make_logs.py --seed 99 --out other.jsonl` 生成第二份日志。*你的*命令在它上面还能给出正确答案吗?AI 的呢?(只在一个文件上有效的命令就是把答案写死了。)

## 第 3 部分:讲述这个故事

用不超过五句话,写出这些日志所描述的事故摘要:什么坏了、何时、在哪里、有多严重,以及同时发生的另一件事。用 `commands.md` 中的命令来支撑每一项说法。

## 交付物

`commands.md`、`my_answers.txt`、检查程序的输出、你的 AI 环节笔记,以及事故摘要。
