# Turner customer-photo antivirus scanner

This is a server-side ClamAV scanner for customer photo attachments in the existing Turner Construction Services Supabase project. It uses GitHub Actions' temporary runner, not an always-on paid server. It scans pending requests once per hour after the workflow is merged to the default branch; a push to the dedicated security branch also runs a scan so activation can be verified before merge.

## Required GitHub Actions secrets

Add these two repository Actions secrets under **Settings → Secrets and variables → Actions**:

- `TCS_SUPABASE_URL`: the URL for the existing Turner Supabase project.
- `TCS_SUPABASE_SERVICE_ROLE_KEY`: the service-role key for that same project.

These secrets are read only by the hosted workflow. They must never be committed, placed in website JavaScript, printed in logs, or pasted into chat. The connected GitHub controls in this session cannot create repository Actions secrets.

## Behavior and safeguards

- Workflow: `.github/workflows/scan-customer-photos.yml`; hourly schedule after merge to the default branch, manual run, and a scan on pushes to the security branch.
- Uses the private `turner-customer-uploads` bucket and service-role credentials only inside the runner.
- Refreshes ClamAV signatures before every one-shot run.
- Runs a harmless EICAR self-test before querying customer uploads. If ClamAV does not detect the EICAR test file, the job stops without processing customer photos.
- A request becomes `clean` only after every attached object downloads and receives a clean ClamAV result.
- ClamAV detections mark the request `infected`.
- Download errors, file-size violations, scanner errors, timeouts, missing/outdated signatures, and changed attachment lists leave the request `pending` (fail closed).
- The update is conditional on the exact attachment list still matching the list scanned, preventing a newly replaced photo from being marked clean by an older scan.
- Maximum file size is 8 MiB; batch size is 10 requests per run.
- The worker does not create public or signed URLs and does not change customer email or estimate handling.
- GitHub Actions runs are temporary; no always-on server or Railway project is required. Hourly scans use the repository's GitHub Actions allowance. They are not instant.

## Storage protection already applied

The live Turner Supabase Storage SELECT policy for `turner-customer-uploads` now allows the Turner owner to read a customer attachment only when the matching request has `photo_scan_status = 'clean'`. Pending and infected customer attachments remain unreadable. The separate owner-job-photo path policy and public project-gallery policy were not changed. Anonymous and non-owner access to private customer uploads remains denied.

## Activation and verification

The workflow cannot connect to Supabase until the two Actions secrets above exist. After adding them, push to this branch or run **Scan customer photo uploads** manually. Confirm that the workflow reports a successful ClamAV signature update and EICAR self-test, then verify actual pending uploads become clean or infected as appropriate. A scanner/download/signature failure must leave the request pending. Verify Storage access for the owner, a non-owner, and an anonymous session before merging to main. Until a successful workflow run is confirmed, do not claim customer uploads are antivirus-scanned.

## Every other stored file (added 2026-12-26)

`sweep.py` runs right after the customer-photo scan. It checks every file in `turner-customer-uploads`, `turner-project-gallery` and `tcs-shared-documents`: new or replaced files on the next run, and all files again after a week. Results are kept in `public.tcs_file_scans`, which only the server can read. The owner's sign-in cannot open a file marked infected. The owner's phone gets one alert per infected file, and the run fails so GitHub sends an email too. Running the workflow by hand with **test_alert** ticked sends a harmless test alert.

## Private daily backup (added 2026-12-26)

`backup.py` runs daily from `.github/workflows/private-backup.yml`. It saves every `turner_*` and `tcs_*` record to `data/` in the private bucket `tcs-backups` (newest 30 kept) and copies each clean file once to `files/`. It reads the copy back and compares it before the run passes. The owner can save the newest record copy to their phone from **Sign-in and safety** in the dashboard.

Limits: the backup lives in the same Supabase project, so the copy saved to the phone is the one that survives losing the whole project. It does not hold sign-in accounts, passwords or phone alert addresses. To put records back, unzip the file: `records` holds one list of rows per table.

Run `python test_worker.py` to test all of this on made-up files.
