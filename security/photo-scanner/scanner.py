import json
import logging
import os
import subprocess
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote

import requests

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
log = logging.getLogger("tcs-photo-scanner")

SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SERVICE_ROLE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
BUCKET = os.getenv("UPLOAD_BUCKET", "turner-customer-uploads")
POLL_SECONDS = int(os.getenv("POLL_SECONDS", "20"))
MAX_BYTES = int(os.getenv("MAX_FILE_BYTES", str(8 * 1024 * 1024)))
BATCH_SIZE = int(os.getenv("BATCH_SIZE", "10"))
PORT = int(os.getenv("PORT", "8080"))

HEADERS = {
    "apikey": SERVICE_ROLE_KEY,
    "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
    "Content-Type": "application/json",
}
session = requests.Session()
session.headers.update(HEADERS)


def clamav_ready():
    Path("/var/lib/clamav").mkdir(parents=True, exist_ok=True)
    db = Path("/var/lib/clamav/daily.cvd")
    if not db.exists():
        subprocess.run(["freshclam", "--stdout"], check=False, timeout=240)
    # Refresh definitions in background; the service never releases files on scan errors.
    threading.Thread(target=refresh_signatures, daemon=True).start()


def refresh_signatures():
    while True:
        try:
            subprocess.run(["freshclam", "--stdout"], check=False, timeout=240)
        except Exception:
            log.exception("ClamAV signature refresh failed")
        time.sleep(6 * 60 * 60)


def scan_file(path: Path):
    result = subprocess.run(
        ["clamscan", "--no-summary", str(path)],
        capture_output=True, text=True, timeout=180
    )
    if result.returncode == 0:
        return "clean"
    if result.returncode == 1:
        return "infected"
    raise RuntimeError(f"ClamAV scanner error ({result.returncode}): {result.stderr[-500:]}")


def download_object(object_path: str, destination: Path):
    if not object_path or object_path.startswith("/") or ".." in Path(object_path).parts:
        raise ValueError("Invalid storage object path")
    url = f"{SUPABASE_URL}/storage/v1/object/{quote(BUCKET, safe='')}/{quote(object_path, safe='/')}"
    with session.get(url, stream=True, timeout=(15, 90)) as response:
        response.raise_for_status()
        length = int(response.headers.get("Content-Length", "0") or 0)
        if length > MAX_BYTES:
            raise ValueError("File exceeds scanner size limit")
        total = 0
        with destination.open("wb") as target:
            for chunk in response.iter_content(64 * 1024):
                if not chunk:
                    continue
                total += len(chunk)
                if total > MAX_BYTES:
                    raise ValueError("File exceeds scanner size limit")
                target.write(chunk)
        if total == 0:
            raise ValueError("Empty upload")


def update_request(request_id: str, status: str):
    url = f"{SUPABASE_URL}/rest/v1/turner_customer_requests"
    response = session.patch(
        url,
        params={"id": f"eq.{request_id}", "photo_scan_status": "eq.pending"},
        json={"photo_scan_status": status},
        headers={"Prefer": "return=minimal"},
        timeout=30,
    )
    response.raise_for_status()


def scan_request(row):
    request_id = row["id"]
    paths = row.get("photo_paths") or []
    if not paths:
        return
    outcomes = []
    for object_path in paths:
        with tempfile.TemporaryDirectory(prefix="tcs-scan-") as temp:
            target = Path(temp) / "upload.bin"
            download_object(object_path, target)
            outcomes.append(scan_file(target))
    # A request is released only if every attached file has a successful clean result.
    if all(item == "clean" for item in outcomes):
        update_request(request_id, "clean")
        log.info("Request %s: all %d photos scanned clean", request_id, len(paths))
    elif "infected" in outcomes:
        update_request(request_id, "infected")
        log.warning("Request %s: infected upload detected; photos remain blocked", request_id)
    else:
        log.warning("Request %s: incomplete scan; photos remain quarantined", request_id)


def poll_once():
    url = f"{SUPABASE_URL}/rest/v1/turner_customer_requests"
    response = session.get(
        url,
        params={
            "select": "id,photo_paths,photo_scan_status",
            "photo_scan_status": "eq.pending",
            "limit": str(BATCH_SIZE),
            "order": "created_at.asc",
        },
        timeout=30,
    )
    response.raise_for_status()
    for row in response.json():
        try:
            scan_request(row)
        except Exception:
            # Fail closed. No scan failure can release a photo.
            log.exception("Request %s could not be scanned; remains quarantined", row.get("id"))


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/health":
            body = json.dumps({"ok": True, "scanner": "clamav", "bucket": BUCKET}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_error(404)

    def log_message(self, *_):
        return


def main():
    # Fail startup if ClamAV is missing. Missing signatures are refreshed before polling.
    subprocess.run(["clamscan", "--version"], check=True, capture_output=True)
    clamav_ready()

    def worker():
        while True:
            try:
                poll_once()
            except Exception:
                log.exception("Scanner polling cycle failed")
            time.sleep(POLL_SECONDS)

    threading.Thread(target=worker, daemon=True).start()
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()


if __name__ == "__main__":
    main()
