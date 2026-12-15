# Turner Construction Services — Fix Handoff
Updated: 2026-12-15

## Safe work completed on development branch
Branch: `fix/tcs-notifications-owner-security`

Commits:
- `77aa871fedeed90bcedade9530c0032e96816836` — corrected the customer-request guardrail workflow to test the dedicated Turner Supabase project `mbmacrujelwvwricreys`, not the retired shared project.
- `32285ea4c6eee2b7e54d1b3f1dfbe1cfb7ab116a` — owner dashboard no longer labels a browser subscription as fully active phone push. It now says delivery is not verified until the server test succeeds.
- `f4ffec73ec67a7e428bf0287912f70909de0621b` — added an isolated GitHub Actions validation workflow for this fix branch. It checks JavaScript syntax and critical security boundaries and does not publish GitHub Pages.

## Verified findings / remaining blockers
- Dedicated Turner customer-request Edge Function uses a configured public VAPID key but skips push delivery when server secret `VAPID_PRIVATE_KEY` is absent.
- Dedicated `turner-push-test` Edge Function currently deliberately returns HTTP 503 with a clear “not yet configured” message after validating the signed-in owner.
- The current connected Supabase tools expose Edge Function inspection/deployment but no secure Edge Function secret-setting operation. Do not put the private VAPID key in public GitHub files or website code. Configure it only as a Supabase Edge Function secret using an authorized secure secret-management path.
- Owner account currently has no verified TOTP MFA factor. Enrolling TOTP requires the owner to scan a QR code and verify a one-time code in an authenticator app while signed in. Do not fabricate enrollment or ask the owner to share passwords or OTP codes.
- Supabase Auth redirect allowlist still requires confirmation. Leaked-password protection warning remains disabled and is not changed. Latest Supabase security scan reports only this one warning; security, performance, and health checks completed.
- User reported repeated phone alerts and URL-copy prompts. Repository inspection found the tracked-link copy prompt only runs on explicit tracked-link button clicks; realtime owner notifications are triggered on new customer-request inserts. No confirmed source yet for repeated alerts on every site action; do not claim that symptom fixed without reproducing it on the owner's phone or obtaining the exact notification text.

## Safety / publication
- No changes to `main`, GitHub Pages production, customer records, photos, RLS policies, Auth settings, or live Edge Functions.
- No production deployment was triggered.
- Existing data and the preserved source Supabase project remain untouched.

## Next actions
1. Securely set the VAPID private key as a Supabase Edge Function secret for the dedicated Turner project; then update/test the push-test function so it sends a real test notification and verifies subscription ownership.
2. Implement and test permanent owner TOTP enrollment + AAL2 enforcement in the owner sign-in flow; owner must complete QR/code enrollment themselves.
3. Verify Auth Site URL and redirect allowlist.
4. Reproduce the repeated phone alert on device and identify the exact Android/Chrome notification source before changing notification behavior.
5. Confirm the isolated branch-validation workflow has run and passed; it was not yet visible in the commit-run lookup at the time of this update. Then complete browser testing. Only after successful review should a pull request be offered for production publication.
