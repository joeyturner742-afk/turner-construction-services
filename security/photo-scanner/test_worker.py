"""Tests the file sweep, virus alert and backup against a made-up service. Nothing real is reached.

Uses the installed ClamAV if there is one; otherwise a stand-in that only knows the harmless EICAR test text.
"""
import base64
import gzip
import http.server
import json
import os
import re
import shutil
import stat
import sys
import tempfile
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

if not shutil.which("clamscan"):
    d = tempfile.mkdtemp()
    s = Path(d) / "clamscan"
    s.write_text('#!/bin/sh\nfor a in "$@"; do t="$a"; done\nf=$(grep -rl EICAR-STANDARD "$t") || exit 0\n'
                 'echo "$f" | sed "s/$/: Eicar FOUND/"\nexit 1\n')
    s.chmod(s.stat().st_mode | stat.S_IEXEC)
    os.environ["PATH"] = d + os.pathsep + os.environ["PATH"]

FILES, SCANS, PUSHED, PATCHED = {}, {}, [], []
REQUESTS = [{"id": n, "customer_name": f"Made Up {n}"} for n in range(2500)]
FAIL = set()
T0 = "2026-12-01T00:00:00+00:00"


def put(bucket, path, data, version=T0):
    FILES[(bucket, path)] = (data, version)


class Fake(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def say(self, data, code=200, head=()):
        body = data if isinstance(data, bytes) else json.dumps(data).encode()
        self.send_response(code)
        for k, v in head: self.send_header(k, v)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def handle_any(self):
        u = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        path, m = unquote(u.path), self.command
        body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        if path.startswith("/push/"):
            PUSHED.append((path, dict(self.headers), body))
            return self.say(b"", 201)
        assert self.headers["apikey"] == "test-key"
        if path == "/rest/v1/":
            return self.say({"definitions": {
                "turner_customer_requests": {"properties": {"id": {"description": "Note:\nThis is a Primary Key.<pk/>"}}},
                "tcs_file_scans": {"properties": {"bucket": {"description": "<pk/>"}, "path": {"description": "<pk/>"}}},
                "tcs_push_subscriptions": {"properties": {}}, "other": {"properties": {}}}})
        if path == "/rest/v1/rpc/get_tcs_vapid_private_key":
            return self.say(VAPID)
        if path == "/rest/v1/tcs_push_subscriptions":
            return self.say([{"endpoint": BASE + "/push/1", "keys": PHONE}])
        if path == "/rest/v1/turner_customer_requests":
            a = int(q["offset"])
            return self.say(REQUESTS[a:a + int(q["limit"])], 200, [("Content-Range", f"{a}-/{len(REQUESTS)}")])
        if path == "/rest/v1/tcs_file_scans":
            if m == "POST":
                for r in json.loads(body): SCANS[(r["bucket"], r["path"])] = r
                return self.say(b"", 201)
            new = [r for r in SCANS.values() if q.get("status") != "eq.infected"
                   or r["status"] == "infected" and not r["alerted_at"]]
            if m == "PATCH":
                assert q["status"] == "eq.infected" and q["alerted_at"] == "is.null"
                for r in new: r.update(json.loads(body))
                return self.say(b"", 204)
            return self.say(new, 200, [("Content-Range", f"0-/{len(new)}")])
        g = re.fullmatch(r"/storage/v1/object/list/([^/]+)", path)
        if g:
            j = json.loads(body)
            pre = j["prefix"] + "/" if j["prefix"] else ""
            names, out = set(), []
            for (b, p), (data, ver) in sorted(FILES.items()):
                if b != g[1] or not p.startswith(pre): continue
                head, _, rest = p[len(pre):].partition("/")
                if head in names: continue
                names.add(head)
                out.append({"name": head, "id": None} if rest else
                           {"name": head, "id": "x", "updated_at": ver, "metadata": {"size": len(data), "mimetype": "image/jpeg"}})
            return self.say(out[j["offset"]:j["offset"] + j["limit"]])
        g = re.fullmatch(r"/storage/v1/object/([^/]+)(?:/(.+))?", path)
        if m == "GET":
            return self.say(b"", 500) if g[2] in FAIL else self.say(FILES[(g[1], g[2])][0])
        if m == "POST":
            put(g[1], g[2], body, datetime.now(timezone.utc).isoformat())
            return self.say({})
        if m == "DELETE":
            assert g[1] == "tcs-backups", "only backups may ever be deleted"
            for p in json.loads(body)["prefixes"]: del FILES[(g[1], p)]
            return self.say([])

    do_GET = do_POST = do_PATCH = do_DELETE = handle_any


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Fake)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_port}"
os.environ.update(SUPABASE_URL=BASE, SUPABASE_SERVICE_ROLE_KEY="test-key", no_proxy="127.0.0.1", NO_PROXY="127.0.0.1")

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()
VAPID = b64(ec.generate_private_key(ec.SECP256R1()).private_numbers().private_value.to_bytes(32, "big"))
PHONE = {"p256dh": b64(ec.generate_private_key(ec.SECP256R1()).public_key().public_bytes(
    serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)), "auth": b64(os.urandom(16))}

import backup
import sweep
from scanner import EICAR_TEST

UP, GAL, DOC = sweep.BUCKETS
fails = []


def ok(c, what):
    print("ok " if c else "NOT", what)
    if not c: fails.append(what)


def raises(f, text):
    try: f()
    except RuntimeError as e: return text in str(e)
    return False


put(UP, "loose.jpg", b"loose picture")
put(UP, "owner-jobs/u/job one/it's.jpg", b"job picture")
put(GAL, "projects/a.jpg", b"deck")
put(DOC, "customer-documents/x.html", b"<!doctype html>paper")
sweep.sweep(EICAR_TEST)
ok(len(SCANS) == 4 and all(r["status"] == "clean" for r in SCANS.values()), "every bucket and folder is checked")
ok(not PUSHED, "no alert when nothing is wrong")
at = {k: r["scanned_at"] for k, r in SCANS.items()}
sweep.sweep(EICAR_TEST)
ok(at == {k: r["scanned_at"] for k, r in SCANS.items()}, "a checked file is not checked again right away")

SCANS[(GAL, "projects/a.jpg")]["scanned_at"] = (datetime.now(timezone.utc) - timedelta(days=8)).isoformat()
sweep.sweep(EICAR_TEST)
ok(SCANS[(GAL, "projects/a.jpg")]["scanned_at"] > at[(GAL, "projects/a.jpg")], "it is checked again after a week")

put(UP, "bad.jpg", EICAR_TEST)
ok(raises(lambda: sweep.sweep(EICAR_TEST), "1 infected"), "a virus fails the run, so GitHub sends an email too")
ok(SCANS[(UP, "bad.jpg")]["status"] == "infected" and SCANS[(UP, "loose.jpg")]["status"] == "clean", "only the bad file is marked")
ok(len(PUSHED) == 1 and b"bad.jpg" not in PUSHED[0][2], "the phone gets one sealed alert")
ok(bool(SCANS[(UP, "bad.jpg")]["alerted_at"]), "the alert is remembered")
sweep.sweep(EICAR_TEST)
ok(len(PUSHED) == 1, "the same virus does not alert twice")
put(UP, "loose.jpg", EICAR_TEST, "2026-12-02T00:00:00+00:00")
ok(raises(lambda: sweep.sweep(EICAR_TEST), "infected") and len(PUSHED) == 2, "a replaced file is checked again")
put(UP, "loose.jpg", b"loose picture", "2026-12-03T00:00:00+00:00")
put(UP, "lost.jpg", b"x"); FAIL.add("lost.jpg")
ok(raises(lambda: sweep.sweep(EICAR_TEST), "could not be checked") and (UP, "lost.jpg") not in SCANS, "a file that will not load is never called clean")
FAIL.clear(); del FILES[(UP, "lost.jpg")]

backup.main()
B = "tcs-backups"
today = f"data/turner-backup-{datetime.now(timezone.utc):%Y-%m-%d}.json.gz"
saved = json.loads(gzip.decompress(FILES[(B, today)][0]))
ok(saved["records"]["turner_customer_requests"] == REQUESTS, "all 2,500 records are in the copy, in order")
ok("tcs_push_subscriptions" not in saved["records"] and "other" not in saved["records"], "phone addresses are left out")
ok(FILES[(B, f"files/{UP}/owner-jobs/u/job one/it's.jpg")][0] == b"job picture", "pictures are copied")
ok((B, f"files/{UP}/bad.jpg") not in FILES, "an infected file is not copied")
stamp = FILES[(B, f"files/{GAL}/projects/a.jpg")][1]
backup.main()
ok(FILES[(B, f"files/{GAL}/projects/a.jpg")][1] == stamp, "a copied picture is not copied again")

del FILES[(GAL, "projects/a.jpg")]
backup.main()
ok((B, f"files/{GAL}/projects/a.jpg") in FILES, "a deleted picture stays in the backup")
old = gzip.compress(json.dumps({"records": {}, "files": [{"bucket": GAL, "path": "projects/a.jpg"}]}).encode())
for n in range(1, 31):
    put(B, f"data/turner-backup-2026-11-{n:02d}.json.gz", old)
backup.main()
days = [p for b, p in FILES if b == B and p.startswith("data/")]
ok(len(days) == 30 and today in days and "data/turner-backup-2026-11-01.json.gz" not in days, "the newest 30 copies are kept")
ok((B, f"files/{GAL}/projects/a.jpg") in FILES, "still kept while any kept day had it")
new = gzip.compress(json.dumps({"records": {}, "files": []}).encode())
for p in days:
    if p != today: put(B, p, new)
put(B, "data/turner-backup-2026-11-01.json.gz", new)
backup.main()
ok((B, f"files/{GAL}/projects/a.jpg") not in FILES and (B, f"files/{UP}/loose.jpg") in FILES, "dropped only after 30 days gone")
ok((UP, "loose.jpg") in FILES and (DOC, "customer-documents/x.html") in FILES, "the real files are never touched")
room, backup.ROOM = backup.ROOM, 10
put(UP, "more.jpg", b"one more")
ok(raises(backup.main, "nearly full"), "a full storage is reported, not hidden")
backup.ROOM = room

print("FAILED" if fails else "PASS", *fails, sep="\n")
sys.exit(bool(fails))
