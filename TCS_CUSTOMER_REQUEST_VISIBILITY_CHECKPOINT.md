# Turner Construction Services — Customer Request Visibility Fix
Date: December 17, 2026

## User issue
Customer estimate requests with photo attachments were automatically marked as security-flagged and the Owner Dashboard disabled the estimate-creation action. This incorrectly treated pending photo scanning as a reason to block the entire customer request.

## Production changes
- Applied Supabase migration `20261217_separate_request_review_from_photo_quarantine` to the dedicated Turner project `mbmacrujelwvwricreys`.
- Updated `private.guard_tcs_customer_photo_release()` so uploaded photos remain `pending` and quarantined, but do not automatically set the entire request to `flagged`.
- Kept the service-role-only restriction on changing photo scan status.
- Existing requests whose only security reasons were the automatic photo-quarantine messages were changed to request-level `clear`; their photo scan status remains `pending`.
- Updated and deployed the `turner-customer-request` Edge Function to stop adding the generic unscanned-photo warning to request-level security reasons. Other suspicious content checks remain unchanged.
- No customer records or photo files were deleted. Request status (Inbox/Archived/Trash) was not changed.

## Important limitation
A real runtime antivirus scanner is still not integrated. Pending customer photos must not be described as scanned or clean. Do not release pending photos until a trusted scanner is connected and returns a clean result. No customer photos have been sent to a third-party scanning provider.

## Verification still required
- Query request rows to confirm photo-bearing requests are no longer flagged solely due to pending photos.
- Confirm the Edge Function version is active and test a new synthetic customer request with an image.
- Verify the Owner Dashboard can open request text and expose the Create Estimate action.
- The three existing customer requests currently marked Archived remain in Archived Requests; they were not silently restored or otherwise reclassified by workflow status.
