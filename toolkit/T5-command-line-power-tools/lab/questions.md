# T5 Lab: Log Detective

Generate the log, then answer each question **with command-line tools only**: `rg`, `grep`, `jq`, `sort`, `uniq`, `cut`, `wc`, `head`, `tail`, `awk`, `sed`. No Python, no spreadsheet, no editor. For each question, record the **command you used** in `commands.md` as well as the answer.

```bash
python3 make_logs.py                 # writes app.log.jsonl (12,000 lines, synthetic)
```

(Terms: *JSON* is a text format of named fields; *seed* is a number that makes random generation repeatable; `ts` is a timestamp; *status* is the HTTP result code, e.g. 503 = service unavailable, 429 = too many requests; *latency* is how long a request took, in milliseconds; *p50/median* is the middle value. See the README's Key terms.)

Each line is one JSON object:

```json
{"ts":"2026-03-14T09:00:00.543Z","level":"INFO","service":"api-3","method":"GET","path":"/v1/events/{id}/seats","status":200,"latency_ms":40,"user":"u0663","request_id":"req-6b8e7aa6e9","msg":"ok"}
```

## Questions

Write answers in `my_answers.txt`, one per line, as `N: answer`.

1. How many lines have level `ERROR`?
2. Which service returned the most `503` responses?
3. At what minute (`HH:MM`) does the first `503` appear?
4. Which user received the most `429` (rate limited) responses, and how many? Format: `user count`.
5. The top 3 paths by number of 5xx responses, most first, comma-separated.
6. The highest `latency_ms` in the file and its `request_id`. Format: `latency request_id`.
7. How many distinct users made at least one request?
8. The median latency of `GET /v1/events`. (If the count is even, use the lower of the two middle values.)
9. How many `500` responses are there, and what message do they all share? Format: `count message`.
10. Requests per hour. Format: `09 N, 10 N, 11 N`.
11. What are the method, path and status of the request on line 6001? Format: `METHOD path status`.
12. ★ What percentage of `api-2` requests between 11:20 (inclusive) and 11:45 (exclusive) returned a 5xx status? Round to a whole percent. Format: `43%`.

Then check yourself:

```bash
python3 check_answers.py app.log.jsonl my_answers.txt
```

## Part 2: the AI round

1. Pick three questions you found hard. Ask your local model for a one-line pipeline that answers each. **Before running anything**, write down what you expect each stage of its pipeline to output.
2. Run its pipelines. Did they produce the right answer? Common failures to look for: `uniq -c` without a preceding `sort`, `grep 503` matching a latency of 1503, `sort` without `-n` on numbers, `jq` filters that drop lines with missing fields, and medians computed with an off-by-one.
3. Generate a second log with `python3 make_logs.py --seed 99 --out other.jsonl`. Do *your* commands still give correct answers on it? Do the AI's? (A command that only works on one file is a hard-coded answer.)

## Part 3: tell the story

In five sentences or fewer, write the incident summary these logs describe: what broke, when, where, how badly, and one other thing that was going on at the same time. Support each claim with a command from `commands.md`.

## Deliverable

`commands.md`, `my_answers.txt`, the checker's output, your AI-round notes, and the incident summary.
