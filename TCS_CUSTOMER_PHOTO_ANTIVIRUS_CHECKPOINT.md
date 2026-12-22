# Turner Construction Services — Customer Photo Antivirus Checkpoint

Updated: 2026-12-21

## Scope and constraints
Turner Construction Services only. Do not touch BuildScope, customer email/estimate-request handling, customer records except scan-status updates after actual scans, or unrelated website features. No paid hosting or upgrades. Preserve the private Supabase bucket and all existing customer data.

## Production state
- Website: https://joeyturner742-afk.github.io/turner-construction-services/
- Supabase project: mbmacrujelwvwricreys
- Private upload bucket: turner-customer-uploads
- Incoming customer photo uploads remain accepted and stored in the existing private bucket.
- Live Storage SELECT policy was tightened on 2026-12-21: owner reads of customer-request attachments are allowed only when the matching request has `photo_scan_status='clean'`. Pending/infected attachments remain unreadable. The separate owner-job-photo policy and public project-gallery policy were not changed.
- The live policy definition was queried after the change and confirmed present.
- No runtime ClamAV scan of customer uploads has yet been confirmed in production.

## Scanner implementation
- Dedicated branch created from current main: `security/customer-photo-clamav-runtime`.
- GitHub Actions workflow: `.github/workflows/scan-customer-photos.yml`.
- Uses ClamAV in temporary GitHub-hosted runners, with hourly scheduled scans after merge to main, manual dispatch, and push-triggered scans on the dedicated security branch.
- Refreshes signatures before scanning and requires a harmless EICAR self-test to be detected before any customer data is queried.
- Scans up to 10 pending requests per run. Every attachment must scan clean before the request can become clean. Detections become infected. Download/scanner/signature errors remain pending.
- Scan status updates are conditional on the exact photo path list still matching the files scanned, preventing stale scan results from clearing a newer upload.
- No customer files are sent to a third-party scanning service.

## Activation blocker
The GitHub Actions runner requires these two repository secrets:
- `TCS_SUPABASE_URL`
- `TCS_SUPABASE_SERVICE_ROLE_KEY`

The connected GitHub controls in this session do not expose repository Actions-secret creation or workflow-dispatch operations. Do not place the service-role key in chat, source code, or website JavaScript. The scanner workflow performs a non-secret-revealing preflight and fails closed if either secret is missing.

## Verification state
- Live clean-only Storage policy: applied and definition re-read successfully.
- Scanner Python syntax and workflow validation: run automatically on push to the dedicated security branch.
- EICAR self-test: implemented but not yet run in GitHub Actions.
- Real customer upload scan: not yet run.
- Owner/non-owner/anonymous Storage API checks: not yet completed.
- Do not claim runtime antivirus is active until the GitHub scan job passes signature refresh and EICAR self-test and a real pending customer attachment receives an actual ClamAV result.

## Preservation
- No existing customer records or uploaded objects were deleted, moved, or rewritten.
- Customer estimate-request submission and email handling were not edited.
- BuildScope was not accessed or changed.
- Public project-gallery images and owner job photos use separate Storage policies and were not changed.
