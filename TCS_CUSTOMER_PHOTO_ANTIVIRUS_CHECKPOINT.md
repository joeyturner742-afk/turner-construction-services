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
- Scanner source and workflow are in the feature branch. The workflow uses ClamAV, refreshes signatures, scans at most 10 pending requests per hourly run, and supports manual dispatch.
- Every attached photo must scan clean before request status can become clean. Detections become infected. Download/scanner/signature failures remain pending (fail closed).
- Required repository Actions secrets: TCS_SUPABASE_URL and TCS_SUPABASE_SERVICE_ROLE_KEY. The available GitHub connector has no Actions-secret write capability, so these must be added by the repository owner. Never paste the service-role key into chat or commit it.

## Verification update — 2026-12-17
- GitHub Actions run 50037759216 for commit 808ae8973a714f1105f338babc773249aef29b80 completed successfully for the push-triggered validation workflow.
- The `validate` job passed both Python syntax validation and required-file validation.
- The `scan` job was skipped because this was a push validation event, not a scheduled or manual scan run.
- Therefore, no customer uploads have been scanned and no production scanner is active.

## Not yet verified / activation gates
- Required Actions secrets have not been confirmed present.
- No actual ClamAV scan against customer uploads has run.
- Clean/EICAR/failure end-to-end tests are outstanding.
- Owner/non-owner/anonymous Storage access tests are outstanding.
- Owner-preview Storage policy still needs clean-only restriction and testing before activation.
- Do not merge or activate until secrets exist, a manual/scheduled scan run succeeds, tests pass, and Storage access is tightened and verified.

## Exact next action
Repository owner adds Actions secrets TCS_SUPABASE_URL and TCS_SUPABASE_SERVICE_ROLE_KEY in GitHub Settings → Secrets and variables → Actions, then manually runs “Scan customer photo uploads.” After that, verify scan results, complete EICAR/failure and Storage access tests, and only then consider merging.
