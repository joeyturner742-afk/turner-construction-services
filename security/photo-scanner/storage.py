"""Small shared helpers for the private storage and tables. Used only on the temporary GitHub runner.

The repository is public, so its run logs are too: never print file names, table rows or customer details.
"""
import os
from urllib.parse import quote

import requests

URL = os.environ["SUPABASE_URL"].rstrip("/")
KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
session = requests.Session()
session.headers.update({"apikey": KEY, "Authorization": f"Bearer {KEY}"})


def object_url(bucket, path):
    if not path or path.startswith("/") or ".." in path.split("/"):
        raise ValueError("Invalid storage object path")
    return f"{URL}/storage/v1/object/{quote(bucket, safe='')}/{quote(path, safe='/')}"


def list_files(bucket, prefix=""):
    """Every file in a bucket, with folders opened."""
    found, offset = [], 0
    while True:
        r = session.post(
            f"{URL}/storage/v1/object/list/{quote(bucket, safe='')}",
            json={"prefix": prefix, "limit": 1000, "offset": offset,
                  "sortBy": {"column": "name", "order": "asc"}},
            timeout=30,
        )
        r.raise_for_status()
        page = r.json()
        for item in page:
            path = f"{prefix}/{item['name']}" if prefix else item["name"]
            if item.get("id") is None:
                found += list_files(bucket, path)
            elif not path.endswith(".emptyFolderPlaceholder"):
                meta = item.get("metadata") or {}
                found.append({
                    "bucket": bucket, "path": path,
                    "size": int(meta.get("size") or 0),
                    "type": meta.get("mimetype") or "application/octet-stream",
                    "version": item.get("updated_at") or item.get("created_at") or "",
                })
        if len(page) < 1000:
            return found
        offset += 1000


def download(bucket, path, limit):
    with session.get(object_url(bucket, path), stream=True, timeout=(15, 90)) as r:
        r.raise_for_status()
        data = bytearray()
        for chunk in r.iter_content(64 * 1024):
            data += chunk
            if len(data) > limit:
                raise ValueError("File exceeds the size limit")
    if not data:
        raise ValueError("Empty file")
    return bytes(data)


def upload(bucket, path, data, content_type, replace=False):
    r = session.post(
        object_url(bucket, path), data=data, timeout=(15, 120),
        headers={"Content-Type": content_type, "x-upsert": "true" if replace else "false",
                 "Cache-Control": "no-store"},
    )
    r.raise_for_status()


def remove(bucket, paths):
    r = session.delete(f"{URL}/storage/v1/object/{quote(bucket, safe='')}",
                       json={"prefixes": paths}, timeout=60)
    r.raise_for_status()
