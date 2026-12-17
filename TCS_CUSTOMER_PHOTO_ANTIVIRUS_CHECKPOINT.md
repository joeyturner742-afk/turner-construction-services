# Turner Construction Services — Customer Photo Antivirus Checkpoint
Updated: 2026-12-17

## User request
Finish a real automatic antivirus scanner for customer photo uploads. Scope is Turner Construction Services only. Do not touch BuildScope, EmailJS, customer records except controlled scan-status updates after actual scans, or unrelated website features.

## Current production state
- Live site: https://joeyturner742-afk.github.io/turner-construction-services/
- Dedicated Supabase project: mbmacrujelwvwricreys.
- Customer-upload bucket remains private.
- Customer request photo statuses are pending until trusted service-role scanning confirms clean.
- No live runtime scanner is currently deployed. The repository's GitHub Actions ClamAV check scans source code, not customer uploads.
- Do not claim antivirus protection is active until clean, EICAR-infected, and scanner-failure tests pass against real uploaded objects.

## Work completed in this session
- Created branch `feature/customer-photo-clamav-runtime` from main.
- Added `security/photo-scanner/Dockerfile`, `requirements.txt`, and `scanner.py`.
- The worker polls pending customer requests, downloads attached objects from the private `turner-customer-uploads` bucket using server-side credentials, and runs ClamAV.
- It marks a request clean only when every attached file scans clean. A ClamAV detection marks it infected. Any download/scanner/signature/timeout error leaves it pending. It never creates public URLs.
- Verified the live request table includes `photo_paths` and `photo_scan_status`; the status trigger restricts status changes to the service role.
- No production database schema, RLS, Storage policies, customer rows, uploaded objects, or live website files were changed.

## Hard blocker
- Railway connection is not installed/connected in ChatGPT. No other hosting connection is currently available to deploy this container or securely set `SUPABASE_SERVICE_ROLE_KEY`.
- The scanner cannot safely be activated until a host is connected and the secret is configured in its encrypted secret store.
- Do not put the service-role key in source code, GitHub secrets unless the user explicitly approves that route, public frontend code, logs, or chat.
- Do not change Storage RLS or manually mark existing photos clean.

## Exact next actions
1. Connect Railway (or another approved container host) to ChatGPT.
2. Deploy `security/photo-scanner` as a Docker service with the required private environment variables described in its README.
3. Verify ClamAV definitions are present and current.
4. Run a clean-image test, an EICAR test, and a forced-failure test. Confirm clean -> clean, EICAR -> infected, errors -> pending.
5. Confirm a non-owner and anonymous session cannot read pending/infected objects; the current owner-only preview policy currently permits the Turner owner to read attached photos regardless of scan status; public and non-owner access remain denied. Tighten to clean-only before activating automatic release.
6. Only after all tests pass, let the worker process the existing pending photos.
7. Update this checkpoint with actual host/deployment IDs, test outcomes, and exact deployed revision. Do not claim completion based only on source code or a healthy endpoint.

## Source changes
- Branch: `feature/customer-photo-clamav-runtime`
- Initial service files committed on branch:
  - `security/photo-scanner/Dockerfile`
  - `security/photo-scanner/requirements.txt`
  - `security/photo-scanner/scanner.py`
- This branch is not merged or deployed.
