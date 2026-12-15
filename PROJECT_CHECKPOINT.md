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
- The separately named Supabase project `mbmacrujelwvwricreys` ("Turner Construction Services") was verified empty: zero public tables, zero Auth users, zero storage buckets, and zero Edge Functions. A pause request was accepted; last observed status was `PAUSING`, so final `PAUSED` status remains unconfirmed. It was not deleted.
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
