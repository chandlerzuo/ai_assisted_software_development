"""A tiny HTTP API for Lab 12.2, using only the Python standard library.

Run:  python tiny_api.py
Binds to 127.0.0.1:8000 (this machine only). Do not change the bind address.

Endpoints:
  GET  /ok      -> 200 {"status": "ok"}
  GET  /slow    -> sleeps 10 seconds, then 200
  GET  /flaky   -> 503 about half the time, otherwise 200
  POST /echo    -> 200 with the JSON body you sent; 400 if the body is not JSON
  anything else -> 404
"""

import json
import random
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST, PORT = "127.0.0.1", 8000
MAX_BODY = 64 * 1024


class Handler(BaseHTTPRequestHandler):
    def _send(self, status, payload, extra_headers=None):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        for k, v in (extra_headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/ok":
            self._send(200, {"status": "ok"})
        elif self.path == "/slow":
            time.sleep(10)
            self._send(200, {"status": "finally"})
        elif self.path == "/flaky":
            if random.random() < 0.5:
                self._send(503, {"error": "temporarily unavailable"}, {"Retry-After": "1"})
            else:
                self._send(200, {"status": "ok", "value": random.randint(1, 100)})
        else:
            self._send(404, {"error": "not found"})

    def do_POST(self):
        if self.path != "/echo":
            self._send(404, {"error": "not found"})
            return
        length = int(self.headers.get("Content-Length") or 0)
        if length > MAX_BODY:
            self._send(413, {"error": "body too large"})
            return
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw or b"null")
        except json.JSONDecodeError:
            self._send(400, {"error": "body must be JSON"})
            return
        self._send(200, {"you_sent": data})


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"listening on http://{HOST}:{PORT}  (Ctrl-C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
