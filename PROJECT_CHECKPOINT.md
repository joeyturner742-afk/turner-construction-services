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


## Planned feature: send estimates by text (December 13, 2026)
- User explicitly authorized one narrowly scoped feature only: send an existing estimate by SMS either (a) from a customer website request, or (b) directly to a manually entered customer name and phone number, without requiring an email address or website request.
- Preserve the existing estimate editor, estimate rendering, customer request inbox/unread state, Sent folder behavior, website design, public pages, database records, branding, and all unrelated features. Do not refactor or alter unrelated code.
- Intended owner workflow: choose an existing estimate; choose **Send by Text**; enter/confirm customer name and phone number; review the message/link; send. For a request-origin estimate, reuse its linked customer details. For an independent estimate, support manually entered contact details. Customer receives a short branded SMS with a secure read-only estimate link and does not need an account.
- Existing implementation inspected:
  - `owner-documents.js` already creates secure customer document links by writing a rendered document to the private `tcs-shared-documents` Supabase Storage bucket and sharing a signed URL through `document-viewer.html`.
  - `document-viewer.html` validates the Supabase signed-storage URL host/path, loads the HTML in a sandboxed iframe, and provides the existing customer view/print/download behavior.
  - Independent estimates are saved to `turner_customer_documents` with `request_id = null`; request-origin estimates are linked by `request_id`.
  - The repository is a static GitHub Pages site; no SMS backend/provider is configured in the repository.
  - Current Supabase Edge Functions include `turner-owner-login-alert`, `turner-customer-request`, `turner-owner-portal`, `turner-push-test`, and `turner-site-analytics`; none is an SMS sender.
- Security requirements before implementation:
  - Send SMS only from a Supabase Edge Function or equivalent server-side endpoint; never expose SMS provider credentials in browser code.
  - Require the authenticated Turner owner session and validate owner identity server-side before reading/sending any estimate.
  - Scope each share link to exactly one estimate, use a private-storage signed URL with a short practical expiry (or another narrowly scoped revocable token), and never grant access to other customer records.
  - Validate/normalize phone numbers, confirm the recipient and message before sending, record send outcome in the existing owner-only Sent history without mutating customer request unread/status fields.
  - Include appropriate customer consent/opt-out handling and provider-compliant STOP handling; do not claim carrier delivery unless delivery receipts confirm it.
- Provider discovery: no Twilio-specific plugin was found. No SMS provider account, sending number, or credentials were confirmed. Do not invent credentials or deploy a nonfunctional UI.
- Required dependency to resume: establish which SMS provider/account and sending number to use (Twilio is a candidate); obtain provider credentials securely as Supabase Edge Function secrets, never in chat or frontend. Check pricing/registration requirements before enabling paid sending.
- Publication status at checkpoint: GitHub Actions run #322, ID `49156170181`, attempt 2, for merge commit `cdfec693d91ca4d434277f5b9973d7d2b39232c4`, is `completed/cancelled`; jobs endpoint returned no jobs. Do not claim this merge was successfully published based on that run. Retry/verify the existing website publication workflow before or alongside feature release.
- Working branch created for this feature: `feature/text-estimates`, based on main checkpoint commit `4ab42d0e60ac73a316a6adf8957a6f9eea36c328`. At this point this branch contains only this checkpoint note; no application files or Supabase resources have been changed for SMS.
- Exact next action: confirm whether the owner already has a Twilio (or other SMS provider) account and an SMS-capable sending number. Then inspect current Supabase function secrets without revealing values, add only required server-side secrets with owner approval, implement the smallest isolated Edge Function and owner-dashboard SMS action, add focused tests, verify the existing inbox/estimate/email workflows remain unchanged, and verify successful Pages publication plus controlled end-to-end SMS delivery before calling the feature complete.


## Security preflight for native-phone Text Estimate feature (December 13, 2026)
- User authorized work limited to adding a Text Estimate action that opens the phone's native messaging app with a prefilled customer number/message/link; owner manually reviews and presses Send. No other website behavior may change.
- Before any application change, rechecked the live Supabase project `atkcqeeafsxrenuuwbbb` (ACTIVE_HEALTHY) and current security findings. Security checks completed successfully; no critical findings were returned.
- Confirmed RLS is enabled on Turner private tables `turner_customer_requests`, `turner_customer_documents`, `turner_owner_mail_messages`, and `turner_owner_jobs`. Policies restrict authenticated access to the configured Turner owner email (and owner_id for job folders). Current table grants show no `anon` access to those tables.
- Confirmed `tcs-shared-documents` and `turner-customer-uploads` buckets are private. Shared-document storage read/write policy is owner-only; customer receives only a generated signed URL to a single uniquely named HTML snapshot.
- Existing `document-viewer.html` does not initialize Supabase or owner auth, has noindex/nofollow and no-referrer, validates HTTPS + exact Supabase host + exact shared-document storage path, fetches with credentials omitted and redirects rejected, and renders the document in an empty-sandbox iframe.
- Existing customer share links expire after 7 days. Link possession is a bearer capability during that period; anyone the recipient forwards the link to can view that same estimate until expiry. It does not provide dashboard/session/database access. The viewer permits customer download/printing of the estimate as currently designed.
- Current Supabase security advisor has one warning: leaked-password protection is disabled. No critical findings were returned. This is an existing Auth setting unrelated to this feature; do not change it or other unrelated settings without separate approval.
- Existing estimate print/share template already displays the business contact number `334-322-6149`. Sending from the phone's own SMS app necessarily reveals the sending phone number to the recipient; the recipient can save it as a contact. A website cannot prevent this or hide the sender number while sending ordinary SMS from that phone.
- GitHub Actions publication run #322 for main merge `cdfec693d91ca4d434277f5b9973d7d2b39232c4` remains completed/cancelled. Live publication has not been verified.
- No application code, database schema/policies/data, storage objects, Edge Functions, secrets, or customer records were changed during this preflight.
- The feature branch's commits to date modify only this checkpoint file; no application files are changed.
- Exact next action: obtain owner's confirmation that showing/saving the existing business sender number is acceptable. If confirmed, implement only the native SMS composer action using the existing single-estimate signed-link flow; no SMS provider or server-side sending credentials are needed. Verify recipient prefill, message/link composition, no account/session exposure, no request inbox/read-state changes, no other diffs, and successful website publication before declaring complete.


## Implemented: native-phone Text Estimate action (December 13, 2026)
- User confirmed it is acceptable for the customer to see/save the existing business sender number. User reiterated: make only this feature; do not rewrite the program or change anything else.
- Added an owner-only **TEXT ESTIMATE** action in the existing estimate editor and existing standalone estimate list.
- Added the same action in the existing customer-request estimate editor and request-linked estimate list. The action is shown only for documents whose type is Estimate.
- Works for both request-origin estimates and independent estimates. Existing customer name/phone are reused; if missing in the independent estimate list, the owner is prompted for the customer's name and phone. No customer email is required.
- The action saves the current estimate first, creates the customer snapshot using the existing private `tcs-shared-documents` bucket and existing 7-day signed-link flow, then opens the phone's native SMS composer addressed to the customer with a short Turner Construction Services message and the one-estimate link prefilled. The owner reviews it and presses Send.
- It does not send automatically, does not mark an estimate Sent merely because the composer opened, and does not change request status, unread/read state, inbox placement, or existing email workflow.
- No SMS provider, new phone number, paid SMS service, backend function, database schema/policy, storage policy, or credential was added.
- Existing customer link limitations remain: the signed estimate link is a bearer link valid for 7 days; a recipient can forward/save that link to share the same estimate during that period. It does not provide dashboard access, owner authentication, Supabase session access, or access to other customer records.
- The native SMS app will display the existing sending business phone number; the user explicitly approved this. A website cannot stop the recipient from saving the sender number as a contact.
- Changed application files only:
  - `owner-documents.js`: shared native SMS preparation helper, text action for saved estimates, and text action in estimate editor.
  - `customer-documents.js`: text action in request-origin estimate editor and request-linked estimate list.
  - `owner.html`: only the owner-documents.js cache-busting version changed from `20261213-6` to `20261213-7`.
- Static verification passed: both modified JavaScript files parse; all six inline scripts in owner.html parse; helper test confirms phone normalization, correct recipient prefill, encoded single-estimate secure link in SMS body, and rejection of invalid phone numbers; checks confirm no email address is required and text buttons are restricted to Estimate documents.
- Diff against main contains exactly four files: the three application files above plus this checkpoint. No unrelated application files, database objects, storage policies, customer records, or Supabase secrets were changed.
- Supabase security advisor was rechecked after implementation: check completed; no critical findings returned. One existing warning remains: leaked-password protection is disabled. It is unrelated to this feature and was not changed.
- Not yet verified: real Android SMS composer handoff on the owner's phone, customer receipt/opening of a live estimate link, and GitHub Pages publication. The prior main publication workflow run #322 was cancelled; do not claim the live site is updated until publication succeeds.
- Exact next steps: open a pull request from `feature/text-estimates` to `main`; inspect all PR checks and the exact diff; only merge after checks pass and owner approval. After successful publication, perform a controlled test to the owner's own test phone (do not send to a real customer), verify recipient/body/link and customer-only document view, and confirm the owner dashboard/inbox remain private and unchanged.


### Pull request and final pre-release verification
- Opened draft PR #5: https://github.com/joeyturner742-afk/turner-construction-services/pull/5
- PR head at creation: `6ca036005155156901b904743c2980033c59c184`; base main: `4ab42d0e60ac73a316a6adf8957a6f9eea36c328`.
- PR changed-file list was independently fetched and contains exactly: `PROJECT_CHECKPOINT.md`, `customer-documents.js`, `owner-documents.js`, and `owner.html`.
- Combined commit status endpoint returned no status checks; pull_request workflow-run lookup returned no runs. Therefore automated CI and production deployment are not verified. The PR remains draft and unmerged.
- No live Android SMS composer launch, actual SMS send, recipient receipt, or customer device link-opening test has been performed. Static simulation verified the generated `sms:` URI and message contents only.
- Current exact next action: review PR #5, arrange a controlled test on the owner's Android phone using the owner's own test number, then verify website publication. Do not merge or claim live functionality until those checks are completed.
