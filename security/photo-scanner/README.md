# Turner customer-photo scanner

This scanner can run without a paid always-on host using GitHub Actions on the repository's free monthly runner allowance. It runs once per hour (and can be manually dispatched), scans up to 10 pending customer requests per run, then exits. The one-shot mode refreshes ClamAV definitions successfully before it queries or scans any customer upload.

## Required GitHub Actions secrets

Add these two repository Actions secrets under Settings → Secrets and variables → Actions:

- `TCS_SUPABASE_URL`: the URL for the existing Turner Supabase project.
- `TCS_SUPABASE_SERVICE_ROLE_KEY`: the service-role key for that same project.

These secrets are read only by the hosted workflow. They must never be committed, placed in website JavaScript, printed in logs, or pasted into chat. The GitHub connector available in this session cannot create repository Actions secrets, so the workflow cannot reach customer data until these two secrets exist.

## Behavior and safeguards

- Workflow: `.github/workflows/scan-customer-photos.yml`; hourly schedule plus manual run.
- Uses the private `turner-customer-uploads` bucket and service-role credentials only inside the runner.
- A request becomes `clean` only after every attached object downloads and receives a clean ClamAV result.
- ClamAV detections mark the request `infected`.
- Download errors, file-size violations, scanner errors, timeouts, or missing/outdated signatures leave the request `pending`. Signature refresh failure stops the run before any file is released.
- Maximum file size is 8 MiB; batch size is 10 requests per run.
- The worker does not create public or signed URLs and does not change Storage policies.
- GitHub Actions runs are temporary; no always-on server or Railway project is required. Hourly scans are not instant, and runner usage is subject to GitHub's free allowance.

## Production safety gate

The existing owner-preview Storage policy permits the Turner owner to read attached photos even while their scan status is pending. Do not enable automatic clean release until the Storage policy is changed to allow owner preview only for clean scans and owner/non-owner/anonymous access is verified. Public and non-owner access must remain denied. Never manually mark existing photos clean.

## Validation still required

After adding the two secrets, manually run the workflow and verify: a benign image becomes clean; a test-only EICAR antivirus sample becomes infected; a forced download/scanner failure remains pending. Also verify Storage access for owner, non-owner, and anonymous sessions. Until those end-to-end checks pass, antivirus scanning is not active and customer photos remain quarantined.
