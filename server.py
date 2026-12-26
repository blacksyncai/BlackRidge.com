import json
import os
import sqlite3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DB = ROOT / "requests.sqlite3"
MAX_BODY = 8192
FIELDS = (
    "kind", "street", "city", "state", "stateAbbr", "zip", "address", "condition",
    "timeline", "occupancy", "price", "reason", "name", "email", "phone",
    "source", "page", "referrer",
)
REQUIRED = ("name", "email")


def clean(value, limit=400):
    return str(value or "").strip()[:limit]


def ensure_schema(db):
    db.execute(
        "CREATE TABLE IF NOT EXISTS requests("
        "id INTEGER PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP, "
        "kind TEXT, address TEXT, name TEXT, email TEXT)"
    )
    existing = {row[1] for row in db.execute("PRAGMA table_info(requests)")}
    for column in FIELDS:
        if column not in existing:
            db.execute(f"ALTER TABLE requests ADD COLUMN {column} TEXT")


def validate(data):
    values = {field: clean(data.get(field)) for field in FIELDS}
    if not values["address"] and not values["street"]:
        return None
    address = values["address"] or f"{values['street']}, {values['city']} {values['state']} {values['zip']}"
    if not 4 <= len(address) <= 300:
        return None
    for field in REQUIRED:
        if not values[field]:
            return None
    if len(values["name"]) > 100 or not 3 <= len(values["email"]) <= 200:
        return None
    if "@" not in values["email"] or "." not in values["email"].split("@")[-1]:
        return None
    if values["phone"] and len([digit for digit in values["phone"] if digit.isdigit()]) < 10:
        return None
    if values["kind"] not in ("agent", "cash"):
        return None
    values["address"] = address
    values["email"] = values["email"].lower()
    return values


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "public"), **kwargs)

    def do_POST(self):
        if self.path != "/requests" or self.headers.get_content_type() != "application/json":
            return self.send_error(400)
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= MAX_BODY:
                raise ValueError
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError
            if clean(data.get("company")):
                return self._empty(204)
            values = validate(data)
            if values is None:
                raise ValueError
        except (ValueError, KeyError, TypeError, AttributeError):
            return self.send_error(400)
        columns = ", ".join(FIELDS)
        placeholders = ", ".join("?" for _ in FIELDS)
        with sqlite3.connect(DB) as db:
            ensure_schema(db)
            db.execute(
                f"INSERT INTO requests({columns}) VALUES({placeholders})",
                [values[field] for field in FIELDS],
            )
        self._empty(204)

    def _empty(self, status):
        self.send_response(status)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, format, *args):
        if self.command == "POST":
            super().log_message(format, *args)


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", int(os.getenv("PORT", 8000))), Handler).serve_forever()
