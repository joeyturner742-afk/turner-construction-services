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
