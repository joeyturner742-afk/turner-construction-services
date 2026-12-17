# Turner Construction Services — Customer Request Visibility Fix
Date: December 17, 2026

## User issue
Customer estimate requests with photo attachments were automatically marked as security-flagged, which disabled the Owner Dashboard estimate-creation action. All real customer requests were also sitting in Archived, leaving the Inbox empty.

## Production changes completed
- Applied Supabase migration `20261217_separate_request_review_from_photo_quarantine` to dedicated Turner project `mbmacrujelwvwricreys`.
- Updated `private.guard_tcs_customer_photo_release()` so photo attachments remain `pending`, but pending photo status no longer marks the entire estimate request as security-flagged.
- Kept service-role-only control over changing photo scan status.
- Existing requests flagged only by automatic photo-quarantine messages were changed to request-level `clear`; their photo scan status remains `pending`.
- Updated and deployed `turner-customer-request` Edge Function as version 6. It no longer adds the generic unscanned-photo warning to request-level security reasons. Genuine suspicious-content checks remain unchanged.
- Restored four existing Archived customer requests to `New` so they appear in the Inbox. Two test requests already in Trash were left there.
- No customer request or photo files were deleted. No customer photos were sent to an outside scanning provider.

## Verification completed
- Supabase query after migration: 4 requests in Inbox; 0 requests flagged for security review; 5 customer photos remain `pending`.
- Existing photo-bearing customer requests now have request-level `clear` status while their photo scan status remains `pending`.
- GitHub PR #11 merged to main as commit `1510084bf7f2a907ca82e14e20141682b749e034`.
- GitHub Pages workflow #451 was triggered by the merge and was still running at the last check: https://github.com/joeyturner742-afk/turner-construction-services/actions/runs/50033151365

## Important limitation
A real runtime antivirus scanner is still not integrated. The photos are not marked clean. Do not describe them as antivirus-scanned. The dashboard may show owner-only previews according to the current owner-restricted Storage policy; customer/public access remains blocked. A trusted runtime scanner must be connected before photo scan status can be changed to clean automatically.

## Next verification
- Confirm workflow #451 completes successfully and the live Owner Dashboard loads the four restored requests.
- Sign in as the Turner owner and verify request details and the Create Estimate action on a photo-bearing request.
- Integrate and test a trusted runtime antivirus service before marking any uploaded photo clean.
