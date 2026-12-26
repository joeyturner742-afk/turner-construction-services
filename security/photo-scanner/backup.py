"""Private daily copy of the business records and files.

Everything lands in the private bucket tcs-backups:
  data/turner-backup-YYYY-MM-DD.json.gz   every record, one a day, the newest 30 kept
  files/<bucket>/<path>                   every photo and paper, copied once
A copied file is dropped only after it has been gone from the website for all 30 kept days.
The copy is read back and compared before the run counts as good.
"""
import gzip
import hashlib
import json
import logging
import re
from datetime import datetime, timezone

import storage

log = logging.getLogger("tcs-backup")
BUCKET = "tcs-backups"
SOURCES = ("turner-customer-uploads", "turner-project-gallery", "tcs-shared-documents")
KEEP = 30
ROOM = 800 * 1024 * 1024  # the free plan holds 1 GB in all
SKIP = {"tcs_push_subscriptions"}  # phone alert addresses are re-made by turning alerts on
NAME = re.compile(r"data/turner-backup-\d{4}-\d{2}-\d{2}\.json\.gz")


def tables():
    r = storage.session.get(f"{storage.URL}/rest/v1/", timeout=30)
    r.raise_for_status()
    found = {}
    for name, d in r.json()["definitions"].items():
        if re.match(r"(turner|tcs)_", name) and name not in SKIP:
            found[name] = [c for c, p in d["properties"].items() if "<pk/>" in p.get("description", "")]
    if "turner_customer_requests" not in found:
        raise RuntimeError("The list of records could not be read")
    return found


def rows(table, key):
    out, total = [], None
    while total is None or len(out) < total:
        r = storage.session.get(f"{storage.URL}/rest/v1/{table}", params={
            "select": "*", "order": ",".join(key), "limit": "1000", "offset": str(len(out))},
            headers={"Prefer": "count=exact"}, timeout=60)
        r.raise_for_status()
        total = int(r.headers["Content-Range"].split("/")[1])
        page = r.json()
        if not page and len(out) < total:
            raise RuntimeError("Some records could not be read")
        out += page
    return out


def main():
    now = datetime.now(timezone.utc)
    data = {t: rows(t, k) for t, k in sorted(tables().items())}
    bad = {(r["bucket"], r["path"]) for r in data.get("tcs_file_scans", []) if r["status"] == "infected"}
    files = [f for b in SOURCES for f in storage.list_files(b)]
    kept = storage.list_files(BUCKET)
    have = {f["path"]: f for f in kept}

    used, copied, skipped = sum(f["size"] for f in files + kept), 0, 0
    for f in files:
        to = f"files/{f['bucket']}/{f['path']}"
        old = have.get(to)
        if (f["bucket"], f["path"]) in bad:
            skipped += 1
            continue
        if old and old["size"] == f["size"] and old["version"] >= f["version"]:
            continue
        if used + f["size"] > ROOM:
            raise RuntimeError("The free storage is nearly full, so not every file could be copied")
        storage.upload(BUCKET, to, storage.download(f["bucket"], f["path"], 12 * 1024 * 1024), f["type"], True)
        used += f["size"]
        copied += 1

    path = f"data/turner-backup-{now:%Y-%m-%d}.json.gz"
    body = gzip.compress(json.dumps({"made_at": now.isoformat(), "records": data, "files": files}).encode())
    storage.upload(BUCKET, path, body, "application/gzip", True)
    back = storage.download(BUCKET, path, 50 * 1024 * 1024)
    if hashlib.sha256(back).digest() != hashlib.sha256(body).digest():
        raise RuntimeError("The saved copy does not match")
    again = json.loads(gzip.decompress(back))
    if {t: len(r) for t, r in again["records"].items()} != {t: len(r) for t, r in data.items()}:
        raise RuntimeError("The saved copy is missing records")

    after = {f["path"] for f in storage.list_files(BUCKET)}
    missing = [f for f in files if (f["bucket"], f["path"]) not in bad
               and f"files/{f['bucket']}/{f['path']}" not in after]
    if missing:
        raise RuntimeError(f"{len(missing)} file(s) did not get copied")
    dropped = tidy(after)
    log.info("Backup good: %d kinds of record, %d records, %d files (%d new, %d infected left out), %d old removed",
             len(data), sum(map(len, data.values())), len(files), copied, skipped, dropped)


def tidy(paths):
    """Removes only things inside the backup bucket, and only once 30 newer daily copies exist."""
    days = sorted(p for p in paths if NAME.fullmatch(p))
    if len(days) < KEEP:
        return 0
    keep, old = days[-KEEP:], days[:-KEEP]
    wanted = set()
    for p in keep:
        listed = json.loads(gzip.decompress(storage.download(BUCKET, p, 50 * 1024 * 1024)))["files"]
        wanted |= {f"files/{f['bucket']}/{f['path']}" for f in listed}
    old += [p for p in paths if p.startswith("files/") and p not in wanted]
    if old:
        storage.remove(BUCKET, old[:500])
    return len(old[:500])


if __name__ == "__main__":
    logging.basicConfig(level="INFO")
    main()
