# Turner Construction Services — Customer Photo Antivirus Checkpoint

Updated: 2026-12-22

## Scope
Turner Construction Services only. BuildScope, customer estimate/email handling, public project-gallery photos, and owner job-photo behavior are outside this change and were not modified. No paid hosting was added.

## Live implementation
- Website: https://joeyturner742-afk.github.io/turner-construction-services/
- Supabase project: mbmacrujelwvwricreys
- Private customer upload bucket: turner-customer-uploads
- GitHub Actions workflow: `.github/workflows/scan-customer-photos.yml`
- Merged into the default branch `main` by PR #23 (merge commit `bd7c26e3aedb0e0f142ce97f9cd3232653274c3c`).
- GitHub reports the workflow state as `active`; its hourly schedule is now configured on the default branch.
- Repository Actions secrets configured: `TCS_SUPABASE_URL` and `TCS_SUPABASE_SERVICE_ROLE_KEY`. Secret values are never stored in source or printed.
- Live Storage SELECT policy allows the Turner owner to read a customer attachment only when its request has `photo_scan_status='clean'`. Pending/infected attachments remain blocked. The owner-job-photo policy and public gallery policy were left unchanged.

## Scanner safeguards
- ClamAV signatures are refreshed before each run.
- A local EICAR self-test must be detected before any customer rows are scanned.
- Every photo on a request must download and scan clean before the request becomes clean.
- A detected infection marks the request infected.
- Download errors, oversize files, scanner errors, signature failures, and changed attachment lists leave the request pending.
- Updates are conditional on the exact photo path list that was scanned.
- Maximum file size: 8 MiB. Batch size: 10 requests per run.
- No public or signed URLs are generated; no third-party scanning service receives customer photos.

## Verified results
- GitHub Actions run on the security branch completed successfully: both validation and scan jobs passed.
- ClamAV 1.5.5 installed and loaded three signature databases; signature refresh succeeded.
- EICAR self-test passed.
- Eight actual customer photos across four existing requests were scanned clean.
- A live database query confirmed all four requests have `photo_scan_status='clean'` (1, 1, 5, and 1 photos respectively).
- Live Storage policy definition was re-read after applying it.
- Authenticated owner access test returned all 8 clean customer objects.
- Authenticated non-owner access test returned 0 customer objects.
- Anonymous access test returned 0 customer objects.
- The first scheduled run on the default branch has not yet been observed in this verification session. Do not claim the hourly cycle itself has been observed until its scheduled run succeeds.
- A new customer upload has not yet been submitted as a controlled end-to-end test; the scanner is configured to process new pending uploads on its hourly run.

## Preservation
- No existing customer photo objects were deleted, moved, or rewritten.
- Customer estimate submission, notifications, and email handling were not edited.
- Public project-gallery photos and owner job photos were not modified.
- BuildScope was not accessed or changed.
