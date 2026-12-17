# Turner Construction Services — Customer Photo Antivirus Checkpoint
Updated: 2026-12-17

## Scope and constraints
Turner Construction Services only. Do not touch BuildScope, EmailJS, customer records except scan-status updates after actual scans, or unrelated website features. No paid hosting or upgrades. Preserve the private Supabase bucket and all existing customer data.

## Production state
- Website: https://joeyturner742-afk.github.io/turner-construction-services/
- Supabase project: mbmacrujelwvwricreys
- Private upload bucket: turner-customer-uploads
- No runtime antivirus scanner has been activated or verified in production.
- Existing owner-preview Storage policy still permits the Turner owner to inspect attached photos while pending; clean-only owner access must be implemented and tested before enabling automatic release.
- Existing customer requests and uploaded files have not been altered by this scanner-source work.

## Free-hosting implementation
- Railway account was connected but no Railway project exists; no Railway service was deployed and no Railway usage incurred.
- Chosen path: GitHub Actions hourly workflow, avoiding an always-on paid container host.
- Branch: feature/customer-photo-clamav-runtime
- Latest source changes (branch head before this checkpoint update: 47f91714ead79215862de8ad88ba0e62ac1ce80a): scanner one-shot mode, fail-closed ClamAV signature readiness, guarded status updates, and workflow at .github/workflows/scan-customer-photos.yml.
- Workflow refreshes ClamAV definitions and refuses to scan if refresh fails or no signature database is present.
- Scans at most 10 pending requests per hourly run; manual workflow dispatch is available.
- Every attached photo must scan clean before request status can become clean. Detections become infected. Download/scanner/signature failures remain pending.
- Secrets required: TCS_SUPABASE_URL and TCS_SUPABASE_SERVICE_ROLE_KEY in GitHub repository Actions secrets. The available GitHub connector has no Actions-secret write capability, so these must be added by the repository owner. Never paste the service-role key into chat or commit it.

## Not yet verified
- GitHub Actions has not yet produced a verified run for this branch; no scan has run against customer uploads.
- Clean/EICAR/failure end-to-end tests are outstanding.
- Owner/non-owner/anonymous Storage access tests are outstanding.
- Scanner is not active. Do not claim it is deployed or protecting uploads.
- Do not merge or activate until secrets exist, workflow runs successfully, tests pass, and owner Storage access is tightened to clean-only.

## Exact next action
Add repository Actions secrets TCS_SUPABASE_URL and TCS_SUPABASE_SERVICE_ROLE_KEY, then manually run “Scan customer photo uploads” from GitHub Actions. Once available, verify the run and complete the EICAR/failure and Storage access tests before merging.
