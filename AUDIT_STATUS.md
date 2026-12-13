# Turner Construction Services — Website Audit
**December 13, 2026**

First, the important part: **I did not change, rewrite, or delete anything.** This was a read-only inspection of your actual GitHub files and Supabase setup.

My honest verdict: Your website is substantially built. It is not starting from scratch, but there are still some things that need attention before I would call it finished.

## 1. WHAT IS ACTUALLY FINISHED ✅

I found three actual website pages:

| Page | What is built |
|---|---|
| Public Homepage | Business information, services, contact information, FAQs and estimate requests |
| Owner Dashboard | Private sign-in, customer inbox, contacts, activity, photos and settings |
| Customer Document Viewer | Secure viewing and downloading of customer documents |

Additional features already built:

- Customer estimate requests with photo uploads.
- Owner customer-request inbox.
- Project photo gallery with 15 stored photos.
- Uploading, deleting and rearranging gallery photos.
- Estimates, contracts, invoices, receipts and change orders.
- Document saving, editing and printing.
- Customer document email integration.
- Website visitor tracking.
- Phone notification setup.
- Mobile navigation and website installation support.

**Good news:** Your latest website publishing check passed successfully.

## 2. WHAT IS BROKEN OR HALF-FINISHED ⚠️

I found these issues:

1. **Extra close buttons:** An added close button removes customer requests from the screen without deleting them from the database. They can reappear after refreshing.
2. **Customer photo protection:** Photos receive basic file checks, but automatic antivirus scanning is not implemented.
3. **Email delivery:** The document-email system is built, but actual customer inbox delivery has not been fully verified.
4. **Phone notifications:** The notification system exists, but reliable delivery to your phone remains unconfirmed.
5. **Old leftovers:** There is an unused owner-portal function that returns an error, plus outdated project notes and an old website ZIP file.

The automated tests mainly check dashboard navigation. They do not prove every feature works.

## 3. SECURITY CHECK 🔒

Here is what I found.

| Security question | Actual finding |
|---|---|
| Can strangers open the dashboard link? | Yes, they can reach the sign-in screen. |
| Can they see your private dashboard? | No, not without authorized owner authentication. |
| Are secret keys exposed? | No private Supabase service keys found in the inspected website files. |
| Is the public key visible? | Yes. This is expected and is not a secret key. |
| Are customer records protected? | Yes, the inspected customer tables have owner-only access rules. |
| Are customer uploads private? | Yes. |
| Is the public project gallery accessible? | Yes, intentionally. |

**One important problem I discovered:**

Your website currently connects to a Supabase project that contains BOTH Turner Construction Services and BuildScope database tables.

There is also a newer Supabase project named Turner Construction Services, but it currently has no tables or functions, and your website is not connected to it.

That separation needs attention.

**Exit-screen lockdown:**

The code is actually present.

- Leaving the dashboard triggers its lock.
- Returning to the page reapplies the lock.
- You can unlock the saved session.
- You can completely sign out.

However, this is a convenience lock, not a separate password. Someone holding your already-signed-in phone can unlock the saved session.

## 4. THE FINAL FINISH LINE — PRIORITY ORDER

These are the remaining jobs I would prioritize:

1. **Separate Turner and BuildScope databases** without losing existing customer information.
2. Strengthen and verify owner access and phone-lock behavior.
3. Fix the misleading close buttons and clean up the closing behavior.
4. Test actual customer requests, photo uploads, saved documents and customer email delivery.
5. Verify phone notifications and improve uploaded-photo security.
6. Remove outdated project leftovers and update the project handoff notes.

---

## My final assessment

**You have a real website, a real owner dashboard, real customer-request storage and a functioning foundation for your business documents.**

You are not back at the beginning.

But I would not honestly tell you it is 100% finished or fully security-verified yet.

The biggest thing I found tonight is the shared Supabase backend. That deserves to be addressed before expanding anything else.

And I want to be clear: **Nothing was changed during this inspection.** Your existing website and its files were left untouched. 👍
