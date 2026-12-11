"""A deliberately slow key-value HTTP service for Lab 23.1.

A key-value store is a lookup table: you ask for a key (a name) and get back its
value. Here the "database" is a Python dict with an artificial delay, so that
caching has something to speed up. HTTP is the request/response protocol web
clients use; GET reads data and PUT replaces it. Flask is a small Python library
for writing web services.

Run:   uv run --with flask python slow_service.py
       (uv runs a Python script, temporarily installing the listed library)
GET  /items/<key>          -> value (simulated 50 ms "database" read)
PUT  /items/<key>  body=v  -> updates value (simulated 20 ms write)
GET  /stats                -> how many DB reads/writes have happened

Binds to 127.0.0.1 only (reachable from your own machine, not the network). Students add caching on top of this.
"""
import threading
import time

from flask import Flask, request, jsonify

app = Flask(__name__)
_db = {f"k{i}": f"value-{i}-v0" for i in range(10_000)}
_stats = {"db_reads": 0, "db_writes": 0}
_lock = threading.Lock()  # lets only one thread (one of several concurrent workers) update the counters at a time


def db_read(key):
    time.sleep(0.050)
    with _lock:
        _stats["db_reads"] += 1
        return _db.get(key)


def db_write(key, value):
    time.sleep(0.020)
    with _lock:
        _stats["db_writes"] += 1
        _db[key] = value


@app.get("/items/<key>")
def get_item(key):
    value = db_read(key)
    if value is None:
        return jsonify(error="not found"), 404
    return jsonify(key=key, value=value)


@app.put("/items/<key>")
def put_item(key):
    db_write(key, request.get_data(as_text=True))
    return jsonify(ok=True)


@app.get("/stats")
def stats():
    with _lock:
        return jsonify(_stats)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8023, threaded=True)
