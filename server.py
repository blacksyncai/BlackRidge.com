import json
import os
import sqlite3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DB = ROOT / "requests.sqlite3"


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "public"), **kwargs)

    def do_POST(self):
        if self.path != "/requests" or self.headers.get_content_type() != "application/json":
            return self.send_error(400)
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= 8192:
                raise ValueError
            data = json.loads(self.rfile.read(length))
            kind, address, name, email = [
                data[key].strip() for key in ("kind", "address", "name", "email")
            ]
            if (kind not in ("agent", "cash") or not 5 <= len(address) <= 220
                    or not 1 <= len(name) <= 100 or "@" not in email or len(email) > 200):
                raise ValueError
        except (ValueError, KeyError, TypeError, AttributeError):
            return self.send_error(400)
        with sqlite3.connect(DB) as db:
            db.execute("CREATE TABLE IF NOT EXISTS requests(created DEFAULT CURRENT_TIMESTAMP, kind, address, name, email)")
            db.execute("INSERT INTO requests(kind,address,name,email) VALUES(?,?,?,?)",
                       (kind, address, name, email))
        self.send_response(204)
        self.end_headers()


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", int(os.getenv("PORT", 8000))), Handler).serve_forever()
