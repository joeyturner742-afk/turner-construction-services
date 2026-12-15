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

## Resume checkpoint — end of 2026-12-15 session

Current review item:
- Draft pull request #6: https://github.com/joeyturner742-afk/turner-construction-services/pull/6
- Head branch: `fix/tcs-notifications-owner-security`
- Base: `main`
- PR is draft/review-only. Do not merge or publish as part of resuming unless the owner explicitly approves production publication.
- The PR description identifies the remaining security and device-verification blockers. It is not a claim that the public website is fully fixed.
- Added workflow file: `.github/workflows/tcs-branch-validation.yml`. It is designed to run on this branch only and has no GitHub Pages deployment step. Its run status has not yet been confirmed.
- Latest handoff update commit: `8ea16986fa7a0d8883426ad4f6ad641f25d0f458`.

User's immediate priority:
- Get the Turner Construction Services website reliably working so customers can find the business and submit inquiries, and the owner can receive and manage those leads.
- User is exhausted by repeated setup and wants the assistant to carry out the remaining work, not give a checklist and stop. Do not ask the user to repeat setup or perform technical steps unless an owner-only action is genuinely unavoidable.
- Keep Turner Construction Services separate from BuildScope.

Exact resume sequence:
1. Check the current status of draft PR #6 and the isolated branch-validation workflow; inspect any failures and fix them on the same branch.
2. Continue the owner dashboard security work: implement a safe TOTP enrollment/challenge flow and enforce AAL2 without introducing a password-only bypass or locking the owner out. Owner must personally scan the authenticator QR and enter the authenticator code; never ask them to disclose passwords or OTPs in chat.
3. Trace the repeated Android phone alerts and recurring “copy this URL” prompt. Inspect all notification paths and service-worker event handling; reproduce with safe synthetic/local tests where possible. Do not send live customer requests or create real customer records as test data. Do not claim fixed until the trigger is isolated.
4. Determine a secure, supported route to configure `VAPID_PRIVATE_KEY` as a Supabase Edge Function secret. Never put it in GitHub, HTML, JavaScript, logs, or chat. If the connected tools still lack a secure secret-management operation, keep this as the sole push-delivery infrastructure blocker and complete all other work.
5. Review public customer lead form, mobile layout, contact links, gallery, and owner lead handling end-to-end using safe non-production or synthetic checks. Preserve customer records, uploaded photos, existing storage, RLS, and the dedicated Turner Supabase project.
6. Verify GitHub Pages production status and the public customer journey. Do not merge or publish branch changes until the owner explicitly authorizes production publication. Before that point, provide an accurate concise report of what is verified and any owner-only action still needed.

Do not confuse draft PR #6 with the older Text Estimate draft PR #5 on branch `feature/text-estimates`; that is a separate limited-scope change and remains unmerged.
