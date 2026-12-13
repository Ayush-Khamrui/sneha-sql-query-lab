"""Serve Query Lab and isolated SQLite practice databases with Python 3."""
import json
import re
import sqlite3
import time
import webbrowser
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Timer

ROOT = Path(__file__).resolve().parent
ORIGIN = "http://127.0.0.1:8765"
SEED = re.search(r"const seedSQL = `(.*?)`;", (ROOT / "data.js").read_text(), re.S)[1]
ASSETS = {
    "/": ("index.html", "text/html"),
    "/styles.css": ("styles.css", "text/css"),
    "/app.js": ("app.js", "text/javascript"),
    "/data.js": ("data.js", "text/javascript"),
    "/course.js": ("course.js", "text/javascript"),
}

def authorize(action, name, value, _database, _trigger):
    if action in (sqlite3.SQLITE_ATTACH, sqlite3.SQLITE_DETACH):
        return sqlite3.SQLITE_DENY
    if action == sqlite3.SQLITE_PRAGMA and name.lower() not in {
        "table_info", "table_xinfo", "index_info", "index_list", "foreign_key_list"
    }:
        return sqlite3.SQLITE_DENY
    return sqlite3.SQLITE_OK

def run_sql(sql):
    with closing(sqlite3.connect(":memory:")) as db:
        db.executescript(SEED)
        db.set_authorizer(authorize)
        deadline = time.monotonic() + 3
        db.set_progress_handler(lambda: int(time.monotonic() > deadline), 1000)
        statements = re.split(r"(;)", sql)
        pending = ""
        results = []
        for part in [*statements, ";"]:
            pending += part
            if part != ";" or not sqlite3.complete_statement(pending):
                continue
            cursor = db.execute(pending)
            pending = ""
            if cursor.description:
                columns = [column[0] for column in cursor.description]
                rows = cursor.fetchmany(20001)
                if len(rows) > 20000:
                    raise ValueError("Limit this result to 20,000 rows or fewer.")
                values = [[value.hex() if isinstance(value, bytes) else value for value in row] for row in rows]
                results.append({"columns": columns, "values": values})
        if pending.strip() and not re.fullmatch(r"(?:\s*--[^\n]*(?:\n|$))*\s*", pending):
            raise ValueError("Finish the SQL statement before running it.")
        return results

def check(request):
    results = run_sql(request["sql"])
    response = {"results": results}
    if request.get("reference"):
        target = run_sql(request["reference"])[-1]
        def keys(table):
            rows = [str(tuple(
                float(f"{value:.11g}") if isinstance(value, (float, int)) else value
                for value in row
            )) for row in table["values"]]
            return rows if request.get("ordered") else sorted(rows)
        response.update(
            passed=bool(results and len(target["columns"]) == len(results[-1]["columns"])
                        and keys(target) == keys(results[-1])),
            expectedRows=len(target["values"]), expectedColumns=len(target["columns"]),
        )
    return response

class Handler(BaseHTTPRequestHandler):
    def send_bytes(self, body, content_type):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        asset = ASSETS.get(self.path)
        if asset is None:
            self.send_error(404)
            return
        filename, mime = asset
        self.send_bytes((ROOT / filename).read_bytes(), f"{mime}; charset=utf-8")

    def do_POST(self):
        if self.path != "/query":
            self.send_error(404)
            return
        if self.headers.get("Origin", ORIGIN) != ORIGIN or self.headers.get_content_type() != "application/json":
            self.send_error(403)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size < 150_000:
                raise ValueError("The SQL request is empty or too large.")
            request = json.loads(self.rfile.read(size))
            response = check(request)
        except (ValueError, KeyError, TypeError, sqlite3.Error) as error:
            response = {"error": str(error)}
        self.send_bytes(json.dumps(response, allow_nan=False).encode(), "application/json")

if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8765), Handler) as server:
        print(f"Query Lab is running at {ORIGIN}. Press Ctrl+C to stop.", flush=True)
        Timer(.3, webbrowser.open, [ORIGIN]).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
