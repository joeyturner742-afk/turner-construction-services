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
SCAN_ONCE = os.getenv("SCAN_ONCE", "false").lower() == "true"
FRESHCLAM_USE_SUDO = os.getenv("FRESHCLAM_USE_SUDO", "false").lower() == "true"

# Standard harmless EICAR antivirus test signature. It is created only in a
# temporary runner directory and is never uploaded to Supabase or committed.
EICAR_TEST = (
    b"X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
)


def freshclam_command():
    command = ["freshclam", "--stdout"]
    return ["sudo", *command] if FRESHCLAM_USE_SUDO else command


HEADERS = {
    "apikey": SERVICE_ROLE_KEY,
    "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
    "Content-Type": "application/json",
}
session = requests.Session()
session.headers.update(HEADERS)


def scan_file(path: Path):
    result = subprocess.run(
        ["clamscan", "--no-summary", str(path)],
        capture_output=True, text=True, timeout=180
    )
    if result.returncode == 0:
        return "clean"
    if result.returncode == 1:
        return "infected"
    raise RuntimeError(
        f"ClamAV scanner error ({result.returncode}): {result.stderr[-500:]}"
    )


def clamav_self_test():
    with tempfile.TemporaryDirectory(prefix="tcs-eicar-selftest-") as temp:
        sample = Path(temp) / "eicar.com"
        sample.write_bytes(EICAR_TEST)
        result = scan_file(sample)
        if result != "infected":
            raise RuntimeError(
                "ClamAV EICAR self-test failed; refusing to scan or release customer photos"
            )
    log.info("ClamAV EICAR self-test passed")


def clamav_ready():
    Path("/var/lib/clamav").mkdir(parents=True, exist_ok=True)
    result = subprocess.run(
        freshclam_command(), capture_output=True, text=True, timeout=300
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"ClamAV signature update failed ({result.returncode}): {result.stderr[-1000:]}"
        )
    databases = list(Path("/var/lib/clamav").glob("*.cvd")) + list(
        Path("/var/lib/clamav").glob("*.cld")
    )
    if not databases:
        raise RuntimeError(
            "ClamAV has no downloaded signature database; refusing to scan"
        )
    version = subprocess.run(
        ["clamscan", "--version"], check=True, capture_output=True, text=True
    )
    log.info(
        "ClamAV ready: %s; signature databases: %s",
        version.stdout.strip(), len(databases)
    )
    clamav_self_test()


def refresh_signatures():
    while True:
        time.sleep(6 * 60 * 60)
        try:
            result = subprocess.run(
                freshclam_command(), capture_output=True, text=True, timeout=300
            )
            if result.returncode != 0:
                log.error("ClamAV signature refresh failed: %s", result.stderr[-1000:])
            else:
                log.info("ClamAV signatures refreshed")
        except Exception:
            log.exception("ClamAV signature refresh failed")


def download_object(object_path: str, destination: Path):
    if (
        not object_path
        or object_path.startswith("/")
        or ".." in Path(object_path).parts
    ):
        raise ValueError("Invalid storage object path")
    url = (
        f"{SUPABASE_URL}/storage/v1/object/"
        f"{quote(BUCKET, safe='')}/{quote(object_path, safe='/')}"
    )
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


def update_request(request_id: str, status: str, scanned_paths: list[str]):
    # Compare-and-set: do not mark a request clean/infected if its attachments
    # changed while the worker was downloading or scanning them.
    array_filter = "eq.{" + ",".join(scanned_paths) + "}"
    url = f"{SUPABASE_URL}/rest/v1/turner_customer_requests"
    response = session.patch(
        url,
        params={
            "id": f"eq.{request_id}",
            "photo_scan_status": "eq.pending",
            "photo_paths": array_filter,
        },
        json={"photo_scan_status": status},
        headers={"Prefer": "return=representation"},
        timeout=30,
    )
    response.raise_for_status()
    updated = response.json()
    if not updated:
        raise RuntimeError(
            f"Request {request_id} was not updated; its status or photo list changed during scanning"
        )


def scan_request(row):
    request_id = row["id"]
    paths = row.get("photo_paths") or []
    if not paths:
        return
    if not all(isinstance(path, str) and path for path in paths):
        raise ValueError("Request contains an invalid photo path")
    outcomes = []
    for object_path in paths:
        with tempfile.TemporaryDirectory(prefix="tcs-scan-") as temp:
            target = Path(temp) / "upload.bin"
            download_object(object_path, target)
            outcomes.append(scan_file(target))
    if all(item == "clean" for item in outcomes):
        update_request(request_id, "clean", paths)
        log.info("Request %s: all %d photos scanned clean", request_id, len(paths))
    elif "infected" in outcomes:
        update_request(request_id, "infected", paths)
        log.warning(
            "Request %s: infected upload detected; photos remain blocked", request_id
        )
    else:
        log.warning(
            "Request %s: incomplete scan; photos remain quarantined", request_id
        )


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
            log.exception(
                "Request %s could not be scanned; remains quarantined",
                row.get("id")
            )


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/health":
            body = json.dumps(
                {"ok": True, "scanner": "clamav", "bucket": BUCKET}
            ).encode()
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
    clamav_ready()
    if SCAN_ONCE:
        poll_once()
        return

    threading.Thread(target=refresh_signatures, daemon=True).start()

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
