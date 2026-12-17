# Turner Construction Services — Project Checkpoint
Updated: 2026-12-13

## Completed: Create estimate from customer request
- Added an owner-only **CREATE ESTIMATE FROM THIS REQUEST** action to each customer request detail view.
- The action opens a new estimate editor immediately instead of requiring the owner to leave the request and scroll to the separate New Estimate control.
- Prefills customer name, phone, email, project type, job address/location, and the customer's submitted project details/scope.
- Customer fields remain editable so the owner can correct contact details before sending.
- Saves the estimate in `turner_customer_documents` with the original `request_id`; the original customer request is not overwritten or deleted.
- Carries reviewed customer-upload photo paths into the estimate document so the existing secure customer-document share flow can include the photos.
- Sharing uses the email stored in the estimate, including an email corrected by the owner.
- The action is not shown while a request is flagged for security review or moved to Trash. Flagged requests still require manual owner review.

## Repository changes
- Merged PR #1: https://github.com/joeyturner742-afk/turner-construction-services/pull/1
- Merged PR #2: https://github.com/joeyturner742-afk/turner-construction-services/pull/2
- Main branch contains the changes in `owner.html` and `customer-documents.js`.
- No database schema, RLS policy, storage policy, credentials, or customer records were changed.

## Security review performed before implementation
- Confirmed RLS is enabled for `turner_customer_requests` and `turner_customer_documents`.
- Confirmed request read/update/delete and customer-document CRUD policies are restricted to the configured Turner owner email.
- Confirmed no `anon` table grants exist for those two private tables.
- Confirmed `turner-customer-uploads` and `tcs-shared-documents` storage buckets are private, with owner-restricted storage policies.
- Confirmed the Owner Dashboard uses Supabase OTP sign-in and rejects/signs out accounts that do not match the configured owner email.
- Confirmed flagged requests are excluded from the normal inbox and held for manual review; the new estimate CTA is hidden until the request is no longer flagged.
- Supabase critical security findings: none returned.
- Existing Supabase warning-level findings remain and are unrelated to this feature: leaked-password protection is disabled; `public.create_buildscope_organization(text)` is a callable SECURITY DEFINER function. These were not modified.

## Verification
- JavaScript syntax compilation passed for `customer-documents.js` and both inline scripts in `owner.html`.
- Static checks passed for CTA presence, flagged-request guard, request linkage, customer field prefill/persistence, reviewed photo path inclusion, and corrected-email sharing.
- Main-branch fetch after both merges confirmed the expected changes are present.
- No GitHub Actions workflow runs were returned for the merge commits.
- Live GitHub Pages publication and authenticated end-to-end phone testing have not yet been independently verified.

## Exact next step
- Open the Turner Owner Dashboard on the phone, open a non-flagged customer request, tap **CREATE ESTIMATE FROM THIS REQUEST**, confirm the customer details and scope are prefilled, save a draft, reopen it, and test preview/share using a controlled test customer address. Do not send a real customer estimate until the owner confirms the preview and recipient.
- If the new button is not visible, refresh the Owner Dashboard after GitHub Pages has published the latest main-branch files.

## Completed: archive request after successful estimate email (December 13, 2026)
- Merged PR #3: https://github.com/joeyturner742-afk/turner-construction-services/pull/3
- Merge commit: `d7e93e41aafe5092d699a18667ae4d21c78d46aa`
- Only two application files changed:
  - `customer-documents.js`: after secure email delivery succeeds and the estimate status is saved as `Sent`, update the linked customer request to `Archived`, set `is_read=true`, and set `read_at` to the sent timestamp. Remove the request from the currently displayed inbox list. If request archiving fails, the already-sent estimate remains recorded in Sent and the owner receives a clear warning.
  - `owner-documents.js`: the Sent folder now includes documents linked to customer requests. The separate active/all-documents list retains its existing `request_id IS NULL` filter; no other document list behavior was changed.
- No schema, RLS policy, storage policy, credential, customer record, or unrelated application code changed.

### Security and verification for PR #3
- Before implementation, confirmed RLS remains enabled on `turner_customer_requests` and `turner_customer_documents`; owner-only authenticated policies are in place; neither table has `anon` grants.
- Supabase security advisors returned no critical findings. Existing unrelated warnings remain: leaked-password protection disabled; callable SECURITY DEFINER function `public.create_buildscope_organization(text)`; an informational RLS-without-policy finding for private BuildScope admin table. No unrelated findings were changed.
- PR diff verified as exactly 2 files, 8 additions, 2 deletions. Static checks confirmed request archive runs only after successful email + Sent status update, linked estimates are included in Sent, and the separate standalone-document filter remains intact.
- No GitHub Actions runs were configured/returned for the feature branch. Authenticated end-to-end email/inbox test and live GitHub Pages publication still need owner-device verification.

### Exact next step
- Refresh the Turner Owner Dashboard after GitHub Pages publishes the merged main branch. Send a controlled test estimate from a non-flagged request. Verify that the original request disappears from Inbox and appears under Archived Requests, and that the emailed estimate appears in Sent. Do not resend an already-delivered customer email just to test the folder display.

 
## Change in progress: keep emailed estimate requests in Inbox (December 13, 2026)
- User requested that successfully responded-to customer estimate requests remain in the Inbox for later reference, rather than being automatically moved to Archived. Requests must not be deleted.
- Exact code change is limited to `customer-documents.js`, inside the existing `approveAndShare` success path:
  - Preserve the existing secure email-delivery step.
  - Preserve the estimate document update to `status: 'Sent'`, including `sent_at` and `updated_at`.
  - Remove the automatic update of the linked `turner_customer_requests` row to `Archived` and `is_read: true`.
  - Do not remove the request row from the inbox DOM.
  - Do not modify the request's status, `is_read`, or `read_at`; the existing inbox logic continues to show its unread dot when `is_read` is false and hides it when the owner has read it.
  - Updated success message confirms the estimate is in Sent and the original request remains in Inbox.
- Existing inbox logic in `owner.html` was inspected and left unchanged: requests with non-Archived/non-Completed/non-Trash statuses remain in Inbox; unread dot is driven by `is_read`; opening a request marks it read through the existing read handler.
- Branch: `fix/keep-responded-requests-in-inbox`
- Application change commit: `2034f8a166ca70f7a11002d701d4dd08cf512f95`
- Static verification: `customer-documents.js` parses successfully; all inline scripts in `owner.html` parse successfully; checks confirm Sent status remains, no request archive/read mutation remains in the email-success path, no inbox row removal remains, and secure email delivery remains in place.
- No schema, RLS, storage, customer records, or other application files changed for this feature.
- Merged PR #4: https://github.com/joeyturner742-afk/turner-construction-services/pull/4
- Merge commit: `cdfec693d91ca4d434277f5b9973d7d2b39232c4`.
- Main-branch file re-fetch confirms the change is present. GitHub Actions push runs returned: [{"id":49156170181,"name":"Publish Turner Construction Services website","status":"in_progress","conclusion":null,"run_number":322,"jobs_url":"https://api.github.com/repos/joeyturner742-afk/turner-construction-services/actions/runs/49156170181/jobs","logs_url":"https://api.github.com/repos/joeyturner742-afk/turner-construction-services/actions/runs/49156170181/logs","workflow_id":445082684}].
- Live GitHub Pages publication and authenticated phone test have not yet been independently verified.
- Exact next step: monitor GitHub Actions run #322 (currently in progress at the mobile/desktop owner-dashboard browser test), confirm rerun #322 completes successfully through Pages upload/publication, then perform an authenticated phone test of Inbox, Unread, and Sent. Do not resend a real customer email; use an existing test record or a controlled test request.


## Security and shared-backend review — December 14, 2026
- Read-only review confirmed the Turner Owner Dashboard in `owner.html` and BuildScope `cloud.js` both reference Supabase project `atkcqeeafsxrenuuwbbb`. The public Turner landing page itself uses a mailto-based estimate form; the owner dashboard and customer request/analytics functions use the shared backend.
- The separately named Supabase project `mbmacrujelwvwricreys` ("Turner Construction Services") was verified empty: zero public tables, zero Auth users, zero storage buckets, and zero Edge Functions. A pause request was accepted; follow-up status check confirmed `INACTIVE` (paused). It was not deleted.
- No schema, data, Auth, storage, Edge Function, policy, repository application code, or deployment changes were made in this review.
- Read-only authorization tests on the active shared backend:
  - A synthetic unrelated authenticated user saw zero rows in Turner private tables, BuildScope organizations/customers/projects/estimates/invoices/job photos, and zero objects in BuildScope/TCS private storage buckets.
  - Both confirmed owner accounts could read the existing Turner owner records and private storage objects (4 requests, 4 customer documents, 1 owner job, 88 analytics events, 22 private files at time of test).
  - Anonymous access to the Turner private customer tables is blocked by missing anon table grants. Anonymous SELECT on the gallery returned 17 active public gallery records, as intended.
  - `customer_quote_view` is configured with `security_invoker=true`; an unrelated authenticated test account saw zero rows.
- Storage policy review confirmed the Turner private-storage restriction is explicitly RESTRICTIVE, not permissive; BuildScope file policies remain organization-member scoped. No broad storage access policy was changed.
- Edge Function review:
  - `turner-customer-request` and `turner-site-analytics` are intentionally public endpoints (JWT verification disabled) and enforce the Turner site origin, input limits, and IP-hash rate limits; customer-request photo uploads are quarantined/flagged for manual review because antivirus scanning is not present.
  - `turner-owner-login-alert` verifies the JWT and checks the authenticated owner email before accessing push registrations.
  - `turner-owner-portal` currently returns 404 and does not expose portal data.
- Auth review found only the two previously confirmed owner accounts in the user table. The recent login audit rows previously inspected matched those two Android Chrome owner accounts; the IP fields were blank, so geographic origin could not be verified. The session/MFA catalog query found no active session rows and no verified MFA factors at the time checked.
- Supabase security advisor reports no critical findings; one warning remains: leaked-password protection is disabled. The available connector does not expose the Auth setting needed to change it. Do not claim MFA or password-breach protection is enabled.
- GitHub searches of both repositories returned no matches for service-role key names or common private-key environment variable names in indexed source. This is not a substitute for GitHub secret-scanning or full history review.
- Architectural status: there is one active shared Supabase backend with app-specific tables and access rules, plus the now-pausing empty extra project. This is not yet full infrastructure separation. No production URL or app deployment was changed. The user wants one backend if safely possible; keep BuildScope and Turner customer/owner data access isolated by explicit policies and continue testing before any structural migration.
- Next security tasks: confirm the empty extra project reaches PAUSED; check the live public/owner app behavior after the existing Pages workflow; review MFA and leaked-password protection through supported account settings; perform a two-real-account cross-workspace test when a disposable second workspace/account is available. Preserve all existing customer data and avoid moving/deleting tables or buckets without a verified migration/backup.


## December 15, 2026 — Turner-only Supabase migration and live-site cutover

### Destination and owner
- Dedicated Turner Construction Services Supabase project: `mbmacrujelwvwricreys` (ACTIVE_HEALTHY, us-east-1).
- Original shared source project: `atkcqeeafsxrenuuwbbb`. It has been preserved unchanged as a rollback/source copy; do not delete or pause it until the new live setup has been fully accepted.
- Destination owner Auth user: `joeyturner742@gmail.com`, UUID `ddefae3b-2ef2-4138-82e2-968df3909c8f`, confirmed account.
- The one migrated owner job's `owner_id` was remapped to the destination owner UUID. Its existing storage folder path and photo paths were preserved so the job photos remain linked.

### Data and file transfer — verified
- Database rows copied: 4 customer requests, 4 customer documents, 1 owner job, 0 mail messages, 17 gallery records, and 88 analytics events (114 rows total).
- Storage files copied: 11 private shared documents, 11 private customer-upload photos, and 17 public gallery photos (39 total).
- All 39 destination storage objects were checked against the source by object path, byte size, and storage ETag; every count and fingerprint matched.
- Destination bucket visibility and upload restrictions now match the source: shared documents private (5 MiB, HTML only), customer uploads private (8 MiB, approved image types), project gallery public (10 MiB, approved image types).
- Source data and source storage objects were not deleted.

### Access-control correction and verification
- The destination's Turner owner policies initially had restrictive policies without the matching permissive owner policies. This was corrected before cutover.
- Each private Turner table now has a permissive owner policy plus a restrictive owner-only policy. Public active gallery metadata is readable to anonymous visitors; authenticated non-owners do not receive gallery table access.
- Test as the destination owner: 4 requests, 4 documents, 1 job, 0 mail messages, 17 gallery records, and 88 analytics events visible.
- Test as a synthetic unrelated authenticated account: zero requests, documents, jobs, mail messages, gallery rows, or analytics events visible.
- Storage test as owner: all 39 objects visible. Synthetic non-owner: only the 17 public gallery objects visible; zero private documents or customer uploads.
- Anonymous direct access to customer request records remains denied.
- Destination security advisor currently reports no critical Turner-specific findings. Remaining Auth warning: leaked-password protection is disabled. The available Supabase connection does not expose the Auth setting needed to enable it. One unused-index info notice is expected while the push-subscription table is empty.

### Website connection and deployment
- `index.html` and `owner.html` now use the destination Supabase URL and destination publishable key.
- `document-viewer.html` accepts signed document links from both the new destination and preserved source project so previously issued customer links can continue to work.
- GitHub Pages workflow run #333 completed successfully, including customer workflow checks, mobile/desktop owner-dashboard navigation tests, JavaScript syntax checks, ClamAV scan, Pages publication, and the live-site smoke test. The later documentation-only run #335 also completed successfully with its Pages publication and live smoke test.
- Destination `turner-push-test` currently returns a clear configuration notice. Phone push notifications are not configured on the destination because the VAPID private key is not available through the connected controls. Customer requests and dashboard records remain available; do not claim phone push alerts are active.
- Temporary storage-transfer endpoints were replaced with HTTP 410 handlers requiring JWT verification, and temporary `http` / `pg_net` database extensions were removed.

### Remaining checks before final sign-off
1. The GitHub Pages publication and live-site smoke test are complete (runs #333 and #335 succeeded). The actual owner email-link login still needs a real sign-in confirmation; the connected controls do not expose the Auth Site URL/redirect allowlist.
2. Enable leaked-password protection if the Supabase organization plan is upgraded to a plan that supports it; the current organization is on the Free plan.
3. Configure the destination VAPID private key securely before advertising phone push notifications as working.
4. Keep the source project intact until the owner confirms the new dashboard and customer document links work.

## Release work — December 15, 2026

### Production release of owner-alert guardrail correction
- Merged PR #6 to main as commit `e71280ba83b03068d447a6284617da9864d79227`.
- GitHub Pages workflow run #339 completed successfully (customer guardrail, mobile/desktop navigation, JavaScript syntax, ClamAV, Pages publication, live smoke test).
- Owner dashboard now distinguishes a registered browser push subscription from verified delivery; no claim that push delivery is active.
- Customer-request workflow guardrail now targets the dedicated Turner Supabase project `mbmacrujelwvwricreys`, not the retired shared project.
- No customer records, storage objects, RLS policies, Auth settings, secrets, or live Edge Functions were changed by this release.

### Safe email and text-estimate implementation in review branch
- Branch: `release/tcs-safe-email-text-estimates-v2`.
- Adds owner-side and request-linked **TEXT ESTIMATE** actions. The owner saves the estimate, creates a private single-document share link using the existing seven-day signed-link process, and opens the phone's SMS composer with recipient and message prefilled. The owner reviews and presses Send; no SMS provider or automatic SMS sending is used.
- Removes all browser-side EmailJS sending paths (estimate sharing and the owner mail composer) and EmailJS CSP network permissions. Email sharing now prepares a `mailto:` draft in the owner's email app. The owner must review and press Send; the website does not claim delivery or mark a document Sent automatically.
- Existing private storage, signed-link viewer, customer request records, inbox/read state, database schema, RLS, and unrelated website features are not intentionally changed.
- Updated owner script cache-busting query to load the new owner document logic.
- This branch is not yet merged or published. It requires automated syntax/security validation and PR review before release.
- Real Android SMS composer launch and actual customer email-client behavior cannot be proven by repository tests alone; do not claim device-level delivery until verified on the owner's phone.

### Remaining owner/security-only blockers
- Phone push delivery still requires the VAPID private key to be securely configured as a Supabase Edge Function secret. Never place it in public files, chat, or logs. The connected secure controls do not currently expose a secret-setting action.
- Owner account has no verified TOTP factor. MFA enrollment requires the owner to scan a QR code and enter a one-time code while signed in. Do not bypass this or request passwords/OTP values in chat.
- Auth Site URL/redirect allowlist and the reported repeated Android notification behavior still need owner-device confirmation.
- EmailJS Google authorization was revoked by the owner on December 15. Do not reauthorize it. The new branch removes its use from the website.


## Production release checkpoint — December 15, 2026 (latest)

### Published and verified
- PR #6 owner-alert/customer-request guardrail correction is merged into `main`.
- PR #7 safe email and text-estimate workflow is merged into `main` as commit `4788510850ec58b9fa19ce9a4d3dc03e658a0b6a`.
- The initial Pages build after PR #7 exposed obsolete workflow assertions that still expected EmailJS. Updated only `.github/workflows/pages.yml` to validate the new safe mailto/SMS draft flow, private signed document sharing, cache-busted owner document script, and absence of EmailJS in website files.
- Updated Pages workflow commit: `19fcd5a54a16130e0c8eda58eaa42f15903d0721`.
- Production GitHub Pages workflow run `49642668663` completed successfully. Asset/customer workflow checks, customer-request service guardrails (allowed origin, blocked origin, invalid form without creating a request), mobile/desktop owner navigation browser test, JavaScript syntax checks, and ClamAV scan passed. Pages deployment and live smoke tests for homepage, owner sign-in page, and sandboxed document viewer all passed.
- Production URL: https://joeyturner742-afk.github.io/turner-construction-services/
- EmailJS is absent from the published owner and document JavaScript files. Email sharing now opens an owner-reviewed email draft; text estimates open an owner-reviewed native SMS draft. Neither is auto-sent or marked Sent automatically.
- Existing seven-day signed document link process and private storage bucket are preserved. No customer records, photos, database schema, RLS policies, Auth settings, or live Supabase Edge Functions were modified by this release.
- Older draft PR #5 was closed as superseded by PR #7. PR #6 and PR #7 are merged.

### Remaining items — not falsely marked complete
- Push delivery remains unverified until the private VAPID key is securely configured as a Supabase Edge Function secret and a real owner push test succeeds. The connected Supabase tools do not expose a secure secret-setting action; do not place this key in GitHub, website code, logs, or chat.
- Owner TOTP enrollment and AAL2 enforcement remain outstanding. The owner must personally enroll an authenticator and verify the code while signed in; never request passwords or one-time codes in chat.
- Supabase Auth Site URL/redirect allowlist needs owner confirmation.
- Repeated Android notification behavior and actual Android SMS/email-app handoff need device-level verification. Do not claim those symptoms are fixed or messages delivered without that test.
- Do not reauthorize EmailJS to personal Gmail. The website no longer depends on EmailJS.

### Safety boundary
- Only the Turner Construction Services repository and its Pages workflow were changed. BuildScope was not touched.
- Do not modify unrelated site features, customer data/photos, RLS, storage, Auth configuration, or live Edge Functions while completing the remaining owner-only security checks.


## Follow-up repair — December 15, 2026 (owner push test)

- Replaced the placeholder `turner-push-test` Edge Function with version 2 in the dedicated Supabase project `mbmacrujelwvwricreys`.
- The endpoint now validates the bearer session against the fixed Turner owner user ID and owner email, reads only that owner's saved push subscriptions under the signed-in user's RLS context, and attempts a real Web Push delivery using the server-only `VAPID_PRIVATE_KEY`.
- The endpoint never returns or logs the private key. If the key is absent, it returns a specific configuration message without changing the existing phone subscription. If delivery succeeds, it reports the number of subscriptions sent.
- Deployment was confirmed ACTIVE at version 2 and the deployed source was fetched back for inspection. No customer data, subscriptions, Auth factors, Auth settings, RLS, storage, or website files were changed.
- End-to-end phone delivery is **not yet verified**: this session does not have the owner's live bearer token, and the connected Supabase controls do not provide a safe way to inspect or set the Edge Function secret. The owner must not be asked to repeat phone subscription setup. First real test should use the existing saved subscription from Owner Access after the server secret is confirmed.
- The Supabase security advisor still reports only the existing leaked-password-protection warning. It was not changed.
- Authenticator clarification: the dedicated Turner Supabase account currently has no verified `auth.mfa_factors` row and its active sessions are AAL1. This is not evidence that the user's authenticator app was never set up for another service/account. Do not force re-enrollment or enable AAL2 enforcement until the intended authenticator account is positively identified and an owner-controlled enrollment can be completed.


## Production security repair — December 15, 2026 (continued)

- Merged PR #9, commit `719ec305fc8d71f0d34d746f34d3c3154a4ef201`, removing the manual customer-photo approval bypass and requiring the owner dashboard to keep request photos hidden unless the trusted scan status is clean. Branch validation passed before merge.
- The first Pages production workflow run `49664939057` failed at the live customer-request service guardrail check before publishing. Investigation identified a malformed Content-Length digit regex in the production Edge Function; it rejected normal numeric Content-Length headers.
- Corrected the Edge Function in the dedicated production Turner Supabase project. Function `turner-customer-request` is ACTIVE at version 3. The exact corrected source is being synchronized to the repository so the live service and source of truth stay aligned.
- This correction is a request-size validation fix; it is not antivirus scanning.
- Existing request photos remain quarantined. No existing customer records or uploaded objects were deleted.
- The public upload handler still does not have an integrated runtime antivirus engine. Do not release quarantined photos or claim malware scanning is active until a trusted scanner is deployed and its clean/infected/error outcomes are tested end to end.
- The owner account still has no verified Supabase TOTP factor; AAL2 enforcement, leaked-password protection, and push delivery remain unverified/outstanding as noted above.
- Only Turner Construction Services resources were changed. BuildScope was not accessed.


## Production photo quarantine hardening — December 15, 2026

- PR #9 is merged to `main`; the live Owner Dashboard removes the manual photo-approval bypass and keeps customer request photos hidden until the trusted scan state is clean.
- The live `turner-customer-request` Supabase Edge Function is ACTIVE at version 3. Fixed a malformed Content-Length validation regex and synchronized the exact deployed source to `supabase/functions/turner-customer-request/index.ts`.
- Production Pages run `49665185004` completed successfully: website asset/customer workflow assertions, live endpoint allowed-origin/blocked-origin/invalid-form tests, mobile and desktop owner navigation browser tests, inline JavaScript syntax checks, repository ClamAV scan, Pages publication, and live homepage/owner/document-viewer smoke tests all passed.
- Tightened live Storage RLS: owner job photos are accessible only under the authenticated owner's `owner-jobs/{owner-id}/` path; shared documents and gallery retain owner-only management; customer-request photo objects were initially limited to clean-scan state; this was superseded on December 16 by an owner-only preview policy. The bucket remains private and non-owner/public reads remain blocked.
- Versioned the Storage RLS policy change in `supabase/migrations/20261215_restrict_customer_photo_storage_to_clean_scans.sql`. Migration was applied to the dedicated Turner Supabase project before the policy test.
- Existing customer requests and photo objects were preserved. See the December 16 update below for the current verified count and owner-only access behavior.
- Important: repository ClamAV scan covers website source files only. There is still no runtime antivirus engine scanning incoming customer photos. They remain fail-closed in quarantine; do not release them until a trusted scanner is deployed and verified end-to-end.
- Supabase security advisor's remaining warning is leaked-password protection disabled. The available connected controls do not expose the Auth setting needed to enable it. Owner TOTP MFA is also not enrolled/verified in this Supabase Auth account; do not claim account MFA protection is active. Push delivery remains unverified until its server-only VAPID secret is configured.
- Production URL remains `https://joeyturner742-afk.github.io/turner-construction-services/`. No preview URL was substituted. BuildScope was not accessed or changed.


## Customer estimate inbox and photo visibility fix — December 16, 2026

- Fixed the Owner Dashboard inbox so requests marked `flagged` are no longer hidden from Inbox or unread counts. They remain visibly marked for security review; Archived, Completed, and Trash handling remains separate.
- Current database check: five requests total; one active request (the owner's own test submission) was previously hidden because it was flagged and includes one photo; four older requests are archived. There are no verified external customer estimate submissions in this current set.
- Made the project description optional in the public estimate form and the live `turner-customer-request` Edge Function. The server still enforces the 4,000-character maximum and validates name/phone.
- Added customer photo thumbnails, filenames/sizes, and per-photo remove controls before submission.
- Added an owner-only preview path for attached customer photos. The storage bucket remains private. The authenticated Turner owner can read attached photo objects; SQL role tests returned 8 visible objects for the owner, 0 for a non-owner authenticated user, and 0 for anon. The owner's Auth ID was confirmed to match `joeyturner742@gmail.com`.
- Versioned the policy in `supabase/migrations/20261216_owner_only_unscanned_customer_photo_preview.sql` and applied it to dedicated project `mbmacrujelwvwricreys`.
- Customer photos are still not antivirus-scanned. The owner dashboard labels these previews as unscanned and owner-only. Do not describe this as antivirus protection, and do not make the bucket public.
- Updated the repository Edge Function source to match deployed `turner-customer-request` version 5; blank descriptions are accepted. No test customer request was inserted and no existing request/photo was deleted.
- Pages workflow run `49730070114` completed successfully: asset/workflow validation, request endpoint guardrails, mobile and desktop browser tests, inline JavaScript syntax checks, ClamAV scan of website source files, publication, and live homepage/owner/document-viewer HTTP smoke tests all passed.
- Production URL remains `https://joeyturner742-afk.github.io/turner-construction-services/`. BuildScope was not accessed or changed.


## Owner estimate inbox / customer photo visibility checkpoint — December 16, 2026

**User request:** Make customer estimates visible in the owner dashboard, allow the owner to see submitted photos, and fix/test the estimate request flow. The user now asked to save progress for later. Keep Turner Construction Services separate from BuildScope.

### Implemented changes
- Owner Inbox no longer filters out requests marked `flagged`; flagged requests remain visibly marked for review.
- Public estimate form project description is optional; the deployed `turner-customer-request` Edge Function validation was updated to match while retaining its 4,000-character maximum.
- Public estimate form now shows selected photo previews, filenames/sizes, and per-photo remove controls before submission.
- Owner dashboard now shows private attached customer photos even when they have not been antivirus-scanned, with a clear unscanned warning.
- Dedicated Supabase project `mbmacrujelwvwricreys`: applied migration `20261216055500_owner_only_unscanned_customer_photo_preview`. It replaces the previous clean-only photo-read gate with an owner-only read policy scoped to objects attached to customer requests. Bucket `turner-customer-uploads` remains private.
- Access test results: owner can read 8 attached photo objects; non-owner authenticated user can read 0; anonymous user can read 0.
- Existing customer data and photos were preserved. Database currently has five requests total: one active owner test request, four archived older requests. No active external-customer estimate was verified.
- No new test customer request was submitted.

### Verification and publication
- GitHub Pages workflow run `49730070114` passed its asset validation, request endpoint guardrails, mobile/desktop browser tests, JavaScript syntax checks, website-source ClamAV scan, Pages publication, and live HTTP smoke tests.
- A later workflow run `49730357336` was triggered by the policy migration/checkpoint updates; at the last check it was still in progress. Recheck this run before making any claim about its final result.
- Live site: `https://joeyturner742-afk.github.io/turner-construction-services/`
- Owner dashboard: `https://joeyturner742-afk.github.io/turner-construction-services/owner.html`

### Important limitations / next actions
- There is still **no actual antivirus scanner for customer-uploaded photos**. ClamAV in the passing workflow scanned website source files, not customer-uploaded images. The owner-only photo preview is not antivirus protection; photos are labeled unscanned. Never mark them clean or make the bucket public.
- User declined paid hosting/scanning. Do not send private customer photos to a public scanning service or add recurring costs without explicit informed approval.
- The prior email authorization remains revoked; user said leave email setup alone. Do not reauthorize EmailJS or Gmail.
- On resume, first verify final status of workflow run `49730357336` and confirm the live Pages files contain the latest changes. Then ask user to check the Owner Dashboard Inbox and open the existing test request/photo. Do not mark the full customer estimate/photo workflow complete until an actual external customer submission is tested end-to-end.
- Do not proceed to the next checklist item until user accepts this item.
- No BuildScope files, database, or deployment were changed in this work.


## Owner dashboard navigation and production verification — December 17, 2026

- Fixed the browser smoke test so it reopens the owner navigation drawer after returning from Customer Contacts; the drawer intentionally closes after navigation. This was a test-flow correction, not a change to the drawer's close behavior.
- Earlier in this change set, corrected the Add Contact editor so its dialog overlay is appended to the document body; updated its script cache version to `owner-documents.js?v=20261217-5`.
- Updated owner navigation cache version to `owner-navigation.js?v=20261217-6`.
- Production commit: `ad209144f3e1065a29791b0593054e656e9145fd` (message: Reopen owner drawer before subsequent navigation smoke checks).
- GitHub Actions run #449 (`50025304791`) completed successfully. Build and deploy jobs both passed. Automated Chromium tests passed on mobile and desktop for the private-state gate, dashboard landing, six-section drawer, contact editor, accordion, navigation, Back, outside tap, Escape, new-job shortcut, lock, and responsive layout. Public homepage rendering, contact links, service updates, form visibility, branding, social links, and HTML-injection resistance also passed.
- GitHub Pages deployment reported success for the exact production commit. The live smoke test fetched the homepage, owner sign-in page, and document viewer with HTTP 200 and passed content checks.
- The Node.js 20 deprecation notice is a warning from the GitHub action runtime; it did not fail the workflow. No need to change application code for that warning.
- Scope: no Supabase schema, RLS, customer records, storage, credentials, or EmailJS/Gmail connections were changed in this fix.
- Verification boundary: CI confirms the tested public/live routes and simulated owner-dashboard interactions. It does not constitute a manual authenticated session on the owner's phone or prove every private customer-data workflow.

### Current state / next verification
- Production Pages release for `ad20914` is published and the workflow is green.
- Owner should refresh the dashboard on the phone and visually confirm the updated sidebar and Add Contact flow. A real authenticated phone session was not performed by CI.
- Keep the existing separate security/push-notification limitations recorded in the December 15 handoff; this navigation fix does not resolve VAPID push delivery, owner TOTP enrollment, or Auth redirect allowlist confirmation.


## Customer Contacts mobile layout and remove action — December 17, 2026
- User reported the private Owner Control Center's Customer Contacts list is unusable on Android: contact names/details were collapsing into a narrow vertical column and Edit / Start Estimate buttons overlapped the details. Screenshot reviewed at 720 × 1604.
- Updated `owner-documents.js` on branch `fix/mobile-customer-contacts-delete`: each contact now uses a full-width stacked layout, readable wrapping for names/details, and full-width responsive action buttons below the details.
- Added **REMOVE CONTACT** with confirmation. This hides the contact from the Contacts list but explicitly preserves the underlying customer estimate requests, estimates, invoices, documents, and photos.
- Added migration `20261217020000_add_hidden_customer_contacts.sql` to add owner-managed `is_hidden` flag; hidden contacts are suppressed from automatically aggregated request/document contacts. Re-adding or saving a contact unhides it.
- Existing customer records and storage objects were not modified. Applied the additive `is_hidden` column migration to the dedicated Turner Supabase project `mbmacrujelwvwricreys` and verified the column is boolean, NOT NULL, default false. No contact rows were changed. Live website deployment has not yet occurred. Run mobile/desktop owner-dashboard tests before merging/publishing.

- Final production verification: PR #13 merged to `main` as commit `7f2d4a33d10719277acee74bcf7df8bbb3868297`. GitHub Pages production workflow run `50059079263` completed successfully. All build gates passed: website/customer workflow checks, customer-request service guardrails, Playwright browser checks on mobile and desktop, JavaScript syntax, static source security, and ClamAV scan. Publish step and live smoke-test of homepage, owner sign-in page, and sandboxed document viewer all passed. Live site is published at https://joeyturner742-afk.github.io/turner-construction-services/ . User should force-refresh on Android to clear cached site assets.
