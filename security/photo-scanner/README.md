# Turner customer-photo scanner

This is a private, server-side ClamAV worker for the dedicated Turner Construction Services Supabase project. It polls only `turner_customer_requests` rows whose `photo_scan_status` is `pending`, downloads each attached object from the private `turner-customer-uploads` bucket using a server-only service-role credential, scans every object, and changes the row to `clean` only when every attached file receives a clean ClamAV result.

## Required runtime environment

- `SUPABASE_URL`: URL of the dedicated Turner Supabase project.
- `SUPABASE_SERVICE_ROLE_KEY`: service-role key stored only in the hosting provider's encrypted secret manager. Never place it in GitHub, website JavaScript, logs, or chat.
- Optional: `UPLOAD_BUCKET` (defaults to `turner-customer-uploads`), `POLL_SECONDS` (20), `BATCH_SIZE` (10), `MAX_FILE_BYTES` (8388608), `PORT` (8080).

Deploy this directory as a Docker service with persistent outbound HTTPS access to Supabase. Set minimum instances to one (or use a worker-capable always-on service); do not use a scale-to-zero configuration because pending uploads must be scanned without waiting for an unrelated HTTP request. The HTTP endpoint is only a health check; it does not accept upload bytes or expose a scan endpoint.

## Security behavior

- The service-role key exists only in the scanner host's secret store.
- Customer uploads remain in a private bucket. This worker never creates public or signed URLs.
- A request is marked `clean` only after every attached object downloads successfully and ClamAV returns exit code 0 for each.
- ClamAV detection (exit code 1) marks the request `infected`; the bucket remains private to public and non-owner accounts. The current production owner-preview policy permits the authenticated Turner owner to inspect attached photos even while unscanned. Before production scanning is enabled, tighten this policy to clean-only and verify owner, non-owner, and anonymous access tests.
- Download errors, size violations, scanner errors, timeouts, missing signatures, and service outages leave the row `pending` (fail closed).
- Do not add a client-side status update path or weaken Storage RLS.

## Before production use

1. Configure the secrets in the host. Never commit them.
2. Build and start the container; confirm `GET /health` returns HTTP 200.
3. Confirm ClamAV definitions have downloaded successfully from the container logs.
4. Test with a harmless JPEG/PNG and confirm the row becomes `clean`.
5. Test the EICAR antivirus test string uploaded as an attachment and confirm the row becomes `infected` and remains unreadable from Storage.
6. Test a forced scanner/download failure and confirm the row remains `pending`.
7. Only then scan the existing pending photo requests.

This service source alone is not a live scanner. It becomes operational only after deployment with the correct project URL and secret key and the end-to-end tests above.
