"""Scans every stored file, not only photos on new customer requests, and warns the owner about a virus.

Covers the owner's job photos, leftover customer photos, website pictures and shared papers.
Results go in public.tcs_file_scans, which only the server can read or change.
A file listed there as infected cannot be opened by the owner's sign-in (see the 20261226 migration).
"""
import json
import logging
import os
import subprocess
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

import storage

log = logging.getLogger("tcs-file-sweep")
BUCKETS = ("turner-customer-uploads", "turner-project-gallery", "tcs-shared-documents")
MAX_BYTES = 12 * 1024 * 1024
MAX_FILES = 200
RESCAN_AFTER = timedelta(days=7)  # newer signatures can recognise an older file
TABLE = f"{storage.URL}/rest/v1/tcs_file_scans"
OWNER_PAGE = "https://joeyturner742-afk.github.io/turner-construction-services/dashboard.html"


def scan_folder(folder):
    """Names of infected files in a folder. One ClamAV start covers all of them."""
    r = subprocess.run(["clamscan", "--no-summary", "--infected", str(folder)],
                       capture_output=True, text=True, timeout=400)
    if r.returncode not in (0, 1):
        raise RuntimeError(f"ClamAV scanner error ({r.returncode})")
    infected = {Path(line.rsplit(": ", 1)[0]).name
                for line in r.stdout.splitlines() if line.endswith(" FOUND")}
    if bool(infected) != (r.returncode == 1):
        raise RuntimeError("ClamAV answer could not be read; nothing is marked clean")
    return infected


def self_test(eicar):
    with tempfile.TemporaryDirectory(prefix="tcs-sweep-test-") as temp:
        (Path(temp) / "0.bin").write_bytes(b"an ordinary file")
        (Path(temp) / "1.bin").write_bytes(eicar)
        if scan_folder(temp) != {"1.bin"}:
            raise RuntimeError("Sweep self-test failed; refusing to scan")


def due(files, known, now):
    """New or replaced files first, then the ones checked longest ago."""
    fresh, old = [], []
    for f in files:
        k = known.get((f["bucket"], f["path"]))
        if not k or k["version"] != f["version"]:
            fresh.append(f)
        elif datetime.fromisoformat(k["scanned_at"]) < now - RESCAN_AFTER:
            old.append((k["scanned_at"], f))
    return (fresh + [f for _, f in sorted(old, key=lambda x: x[0])])[:MAX_FILES]


def load_known():
    rows, start = {}, 0
    while True:
        r = storage.session.get(TABLE, params={
            "select": "bucket,path,version,status,scanned_at,alerted_at",
            "order": "bucket,path", "limit": "1000", "offset": str(start)}, timeout=30)
        r.raise_for_status()
        page = r.json()
        rows.update({(k["bucket"], k["path"]): k for k in page})
        if len(page) < 1000:
            return rows
        start += 1000


def send_push(title, body, tag):
    """Dings the owner's phones. Returns how many accepted it."""
    from pywebpush import webpush
    r = storage.session.post(f"{storage.URL}/rest/v1/rpc/get_tcs_vapid_private_key", json={}, timeout=30)
    r.raise_for_status()
    key = r.json()
    r = storage.session.get(f"{storage.URL}/rest/v1/tcs_push_subscriptions",
                            params={"select": "endpoint,keys", "limit": "5"}, timeout=30)
    r.raise_for_status()
    sent = 0
    for row in r.json():
        try:
            webpush({"endpoint": row["endpoint"], "keys": row["keys"]},
                    json.dumps({"title": title, "body": body, "url": OWNER_PAGE, "tag": tag}),
                    vapid_private_key=key, vapid_claims={"sub": "https://joeyturner742-afk.github.io"}, ttl=86400, timeout=30)
            sent += 1
        except Exception as error:  # the address of a phone is private, so only the kind of error is logged
            log.warning("A phone did not take the alert: %s", type(error).__name__)
    return sent


def sweep(eicar):
    self_test(eicar)
    now = datetime.now(timezone.utc)
    known = load_known()
    files = [f for b in BUCKETS for f in storage.list_files(b)]
    todo, results, failed = due(files, known, now), [], 0
    with tempfile.TemporaryDirectory(prefix="tcs-sweep-") as temp:
        ready = {}
        for n, f in enumerate(todo):
            try:
                (Path(temp) / f"{n}.bin").write_bytes(storage.download(f["bucket"], f["path"], MAX_BYTES))
                ready[f"{n}.bin"] = f
            except Exception as error:
                failed += 1
                log.warning("A file could not be checked: %s", type(error).__name__)
        infected = scan_folder(temp) if ready else set()
    for name, f in ready.items():
        bad = name in infected
        was = known.get((f["bucket"], f["path"])) or {}
        results.append({
            "bucket": f["bucket"], "path": f["path"], "version": f["version"],
            "status": "infected" if bad else "clean", "scanned_at": now.isoformat(),
            "alerted_at": was.get("alerted_at") if bad and was.get("version") == f["version"] else None,
        })
    if results:
        r = storage.session.post(TABLE, params={"on_conflict": "bucket,path"}, json=results,
                                 headers={"Prefer": "resolution=merge-duplicates,return=minimal"}, timeout=60)
        r.raise_for_status()
    log.info("Sweep: %d files stored, %d checked now, %d clean, %d infected, %d could not be checked",
             len(files), len(results), len(results) - len(infected), len(infected), failed)
    warn(now)
    if failed:
        raise RuntimeError(f"{failed} stored file(s) could not be checked")


def warn(now):
    q = {"status": "eq.infected", "alerted_at": "is.null"}
    r = storage.session.get(TABLE, params={**q, "select": "bucket,path"}, timeout=30)
    r.raise_for_status()
    count = len(r.json())
    if not count:
        return
    what = "A picture or paper" if count == 1 else f"{count} pictures or papers"
    sent = send_push("Virus found", f"{what} on your website had a virus in it. Do not open it. Ask for help with it.",
                     "tcs-virus")
    if sent:
        storage.session.patch(TABLE, params=q, json={"alerted_at": now.isoformat()}, timeout=30).raise_for_status()
    # Failing the run also makes GitHub email the owner, in case the phone alert is missed.
    raise RuntimeError(f"{count} infected file(s) found; {sent} phone(s) alerted")


if __name__ == "__main__":
    logging.basicConfig(level="INFO")
    if os.getenv("TEST_ALERT") == "true":
        sent = send_push("Virus alert test", "This is only a test. Nothing is wrong. You will get one like this if a virus is ever found.", "tcs-virus-test")
        log.info("Test alert accepted for %d phone(s)", sent)
        if not sent:
            raise SystemExit("No phone took the test alert")
    else:
        from scanner import EICAR_TEST
        sweep(EICAR_TEST)
