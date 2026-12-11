"""Zipf-distributed load generator for Lab 23.1.

Run:   uv run --with httpx python zipf_load.py --url http://127.0.0.1:8023 \
           --requests 2000 --concurrency 20 --s 1.1

Prints p50/p90/p99 latency and throughput. Keys follow a Zipf distribution,
so a few keys are very hot and most are rarely requested.
(Zipf: the key ranked n-th most popular gets traffic proportional to 1/n^s,
like real-world popularity of web pages or words. A larger --s means more
skew. Latency is how long a request takes; p50/p90/p99 mean 50%/90%/99% of
requests finished at least that fast; throughput is requests handled per
second; concurrency is how many requests are in flight at once.)
"""
import argparse
import asyncio
import random
import statistics
import time

import httpx


# Draw `count` keys at random, weighting key number `rank` by 1/rank**s.
# The seed makes the "random" sequence repeatable between runs.
def zipf_keys(n_keys, s, count, seed=0):
    rng = random.Random(seed)
    weights = [1 / (rank ** s) for rank in range(1, n_keys + 1)]
    return rng.choices([f"k{i}" for i in range(n_keys)], weights=weights, k=count)


async def main(args):
    keys = zipf_keys(args.keys, args.s, args.requests)
    latencies, errors = [], 0
    sem = asyncio.Semaphore(args.concurrency)  # a counter that caps how many requests run at once

    async with httpx.AsyncClient(base_url=args.url, timeout=10) as client:
        async def one(key):
            nonlocal errors
            async with sem:
                t0 = time.perf_counter()
                try:
                    r = await client.get(f"/items/{key}")
                    if r.status_code >= 500:
                        errors += 1
                except httpx.HTTPError:
                    errors += 1
                latencies.append((time.perf_counter() - t0) * 1000)

        start = time.perf_counter()
        await asyncio.gather(*(one(k) for k in keys))
        elapsed = time.perf_counter() - start

    q = statistics.quantiles(latencies, n=100)
    print(f"requests={len(latencies)} errors={errors} throughput={len(latencies)/elapsed:.0f} rps")
    print(f"p50={q[49]:.1f}ms p90={q[89]:.1f}ms p99={q[98]:.1f}ms")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--url", default="http://127.0.0.1:8023")
    p.add_argument("--requests", type=int, default=2000)
    p.add_argument("--concurrency", type=int, default=20)
    p.add_argument("--keys", type=int, default=10_000)
    p.add_argument("--s", type=float, default=1.1, help="Zipf exponent")
    asyncio.run(main(p.parse_args()))
