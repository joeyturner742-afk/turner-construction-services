# Turner Construction Services — Work Checkpoint
Date: December 15, 2026

## Project boundaries
- Turner Construction Services website only; BuildScope is separate and untouched.
- Repository: joeyturner742-afk/turner-construction-services
- Live site: https://joeyturner742-afk.github.io/turner-construction-services/
- Dedicated Supabase project: mbmacrujelwvwricreys

## Work completed
- Created development branch fix/owner-security-and-alerts from main.
- Updated .github/workflows/pages.yml customer-request guardrail test to use the dedicated Turner Supabase endpoint instead of the old source project endpoint.
- Commit: 19d83ce91dcf3955443fedc983666df1b14faa4b.
- Verified the Pages workflow publishes only on pushes to main; this branch change does not publish or replace the live website.
- Reviewed the website-share link handler. The “Copy this public link” fallback appears only after someone presses Share Website and the browser cannot copy automatically; it is not part of photo upload.
- Reviewed Owner Dashboard tracked-link copy handler. Its “Copy was blocked…” message appears only after a tracked-link copy attempt fails.
- Reviewed push setup UI and the deployed turner-push-test function. A browser subscription can exist, but the server function deliberately returns HTTP 503 stating push notifications are not configured. The UI currently labels a stored browser subscription “PHONE PUSH ALERTS ON” before server delivery is confirmed. This misleading status still needs a safe code fix.
- Confirmed turner-push-test validates the signed-in owner identity and currently sends no push notification.
- Reviewed owner login code: password and email-link sign-in exist, but verified TOTP enrollment/challenge/AAL2 enforcement is not implemented in dashboard code.

## Not changed
- No production/main-branch files changed; no live deployment or publish occurred.
- No Supabase database, Auth settings, RLS policies, Edge Functions, or secrets changed.
- No customer photos, requests, or records changed.
- No secrets or private keys exposed or committed.

## Remaining work / blockers
1. Correct Owner Dashboard push status so it never claims push is ON until server configuration is confirmed and a test notification succeeds.
2. Complete VAPID configuration. Connected Supabase tools do not expose an Edge Function secrets setter. Never put the private VAPID key in GitHub or browser code; use secure Supabase secret management.
3. Implement proper owner TOTP enrollment, verification, and step-up enforcement through existing Supabase Auth. Do not create a separate login system or call MFA active until a factor is verified and AAL2 is enforced.
4. Investigate the exact repeated phone notification/message. The website copy-link fallback is click-triggered only; inspected code does not explain a message appearing after every unrelated action. If needed, request a screenshot of the exact notification wording.
5. Verify Auth Site URL/redirect allowlist and review leaked-password protection warning. Do not change Auth settings without explicit approval.
6. Re-run CI on this branch after further safe changes. It does not publish Pages unless changes are pushed to main.

## Exact next action
Fix misleading push status in Owner Dashboard on this development branch, with a fail-closed status that checks server configuration rather than just browser subscription. Continue MFA and repeated-notification investigation. Keep production untouched until owner explicitly approves publishing.
