# Turner Construction Services — Final Read-Only Sign-Off
**December 13, 2026**

## Final status: READY FOR BUSINESS — WITH SECURITY FOLLOW-UP NOTED

This inspection was read-only except for this status file. No website, dashboard, database, or function code was changed. No customer or business data was changed. Lockdown mode was not disabled.

## 1. Website and dashboard checks

The current files in the GitHub project were inspected.

| Item requested | Finding |
|---|---|
| Gmail-style left sidebar | Present in the owner dashboard, including the slide-out menu and navigation sections. |
| Single-step “← Back” button | Present. It returns to the previous dashboard view, with the dashboard home as the fallback. |
| “+ New Job & Photos” workflow | Present. The owner dashboard has the button and the job/photo selection and upload workflow. The code checks for an unlocked owner session before allowing the workflow. |
| Exit-screen lockdown | Present in the owner dashboard. Leaving the page locks the dashboard view; returning reapplies the lock when the saved lock flag is set. This is a convenience lock on the saved sign-in session, not a replacement for signing out or device security. |
| Turner Construction Services branding | Present on the public homepage and owner access/dashboard pages. |
| Code checks | The latest recorded build/deploy run completed successfully. Its checks included customer workflow validation, mobile/desktop dashboard navigation, JavaScript syntax, file scanning, and a live website smoke test. |

**Limit of this check:** The successful automated checks are good evidence that the tested paths passed. They do not prove that every feature is error-free in every browser or device, and this inspection did not manually exercise every screen or customer workflow.

## 2. Security findings

### Owner access
The owner page starts with a sign-in screen. The dashboard workspace is hidden until an authenticated session is accepted. The code checks the signed-in email against the authorized Turner owner email and signs out an account that does not match. The database policies also restrict Turner private records to the authorized owner account.

### Database connection and RLS
The website and owner dashboard currently point to Supabase project `atkcqeeafsxrenuuwbbb`. The project reports as active and healthy.

Read-only database inspection found Row Level Security enabled on **all 28 tables in the public schema**. The inspected Turner private records have owner-only database policies; the public gallery and basic page-view recording have deliberately public read/insert access as appropriate to those features.

### Important database separation issue
The connected Supabase project contains both Turner Construction Services and BuildScope tables and functions. It is still a shared database. A separate Turner-named Supabase project was not verified as the live database connection during this check. Do not describe the Turner/BuildScope database separation as complete.

The Supabase security report also flags a BuildScope administrative function, `public.create_buildscope_organization(org_name text)`, because authenticated users can execute a SECURITY DEFINER function. This needs a separate review before a full security sign-off. No changes were made to it.

### Keys and password warning
The inspected public website files contain a Supabase publishable key. That type of key is intended to be used in a public website; it is not a private service-role key. No private Supabase service-role/secret key was found in the inspected public website files or owner page.

As requested, the Supabase free-plan leaked-password-protection warning is excluded from this report and is not treated as a blocker.

## 3. What “READY FOR BUSINESS” means here

The public website is published, the owner dashboard and requested navigation/workflow elements are present in the current files, the latest recorded build/deploy checks passed, and the Turner tables have RLS enabled with owner-focused policies.

This is an **operational readiness** sign-off, not a claim that every feature has been manually tested or that the database is fully separated from BuildScope. The shared database and the flagged BuildScope function remain known follow-up items.

## 4. Resume checkpoint

When work resumes:
1. Keep the current website and Supabase connection intact; do not reset or replace the database.
2. Review a safe separation plan for Turner and BuildScope that preserves all existing records.
3. Review the flagged BuildScope SECURITY DEFINER function and its intended access.
4. Separately test real customer request submission, photo uploads, document delivery, and phone notifications.
5. Re-run the build and live-site checks after any future approved changes.

**Final inspection outcome:** Website/dashboard code was left unchanged. Only this `AUDIT_STATUS.md` file was updated to preserve the December 13, 2026 checkpoint.



## December 15, 2026 — Updated migration and security verification

The earlier shared-backend assessment is superseded for the Turner website by the completed migration to dedicated Supabase project `mbmacrujelwvwricreys`. The original shared source project `atkcqeeafsxrenuuwbbb` remains preserved as a rollback copy. The destination contains 114 migrated Turner database records and all 39 original Turner storage objects; every storage object's path, byte size, and ETag matched the source.

The destination owner account is confirmed. RLS was corrected so owner policies include both a permissive owner grant and a restrictive owner-only check. A synthetic owner test read all expected Turner records; a synthetic non-owner test read zero private Turner records. The owner could read all 39 storage objects; the non-owner could read only the 17 public gallery objects. Anonymous customer-request table access remains denied.

The public homepage, owner dashboard, and document viewer were updated to the destination project. The document viewer deliberately still accepts old source-project signed URLs so previously issued links are not immediately invalidated. GitHub Pages workflow runs #333 and #335 completed successfully: build, browser navigation, syntax, asset, customer workflow, malware-scan, Pages publication, and live-site smoke-test steps all passed.

Remaining known limitations: leaked-password protection is disabled in Supabase Auth; the connected controls cannot change that setting. The destination Auth Site URL/redirect allowlist still needs live confirmation. Phone push delivery is not configured because the destination VAPID private key is unavailable through the connected controls. Do not describe these items as complete. The temporary transfer functions were closed with JWT verification required, and temporary HTTP extensions were removed. The source project and all original records remain intact.


## Production security follow-up — December 15, 2026

- PR #9 merged to production source: owner dashboard no longer provides a manual customer-photo approval bypass; request photos stay hidden until trusted server-side scan status is clean.
- First production publish attempt `49664939057` failed at the customer-request endpoint guardrail test before Pages deployment. A malformed Content-Length digit regex was identified and corrected in the live `turner-customer-request` Edge Function (active version 3).
- The corrected Edge Function source is synchronized into the repository in this follow-up commit. A new production publish run must pass before calling the website release complete.
- Runtime antivirus scanning of customer uploads is NOT implemented yet. Signature checks and quarantine are not equivalent to malware scanning. Quarantined photos must remain unavailable until a real trusted scanner is integrated and verified.
- Existing customer files and records were preserved. No third-party antivirus service was authorized or sent customer files.


## Final production audit — December 15, 2026

### Passed
- Production release run `49665185004` succeeded, including the customer-request endpoint origin and invalid-input checks, mobile/desktop owner dashboard browser tests, inline JavaScript syntax validation, ClamAV scan of repository website files, Pages deployment, and live smoke tests of the homepage, owner page, and document viewer.
- Customer request photo manual-approval bypass removed from the production Owner Dashboard.
- Customer-request photo Storage SELECT access is now denied until a corresponding request is marked `photo_scan_status='clean'`. A signed-in owner-context SQL test confirmed zero visibility for all seven currently quarantined photo objects.
- Owner job-photo paths remain owner-only; shared customer documents remain private; public gallery policy remains separate.
- `turner-customer-request` is active at Edge Function version 3; the Content-Length parsing bug is corrected and source is versioned.
- Existing customer records and seven photos were preserved in quarantine.

### Not complete — do not represent as secure/fully scanned
- No runtime antivirus engine is yet integrated for incoming customer photo uploads. The ClamAV workflow scans repository source files, not uploaded customer files. Existing/new request photos remain inaccessible until a trusted scanner can mark them clean.
- Supabase Auth leaked-password protection remains disabled (security advisor warning).
- No verified TOTP factor is enrolled on the dedicated Turner Supabase Auth account. Owner MFA enforcement therefore remains unverified.
- Push delivery remains unverified pending secure server-only VAPID secret configuration and an actual owner-device test.
- No system can guarantee a site is impossible to hack; continue monitoring and security maintenance.

### Scope
- Production website: `https://joeyturner742-afk.github.io/turner-construction-services/`
- Only Turner Construction Services repository and dedicated Supabase project `mbmacrujelwvwricreys` were changed. BuildScope and the older shared Supabase project were not accessed.
