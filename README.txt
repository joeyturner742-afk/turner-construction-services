TURNER CONSTRUCTION SERVICES — PROJECT HANDOFF
Last checked: 2026-12-11

PROJECT SEPARATION
This repository is the Turner Construction Services business website only.
BuildScope is a separate contractor software product and must not be merged into this website or its customer workflow.

LIVE WEBSITE
https://joeyturner742-afk.github.io/turner-construction-services/

OWNER DASHBOARD
https://joeyturner742-afk.github.io/turner-construction-services/owner.html
Private owner sign-in only. Do not share owner access with customers.

BUSINESS DETAILS
Business: Turner Construction Services
Phone: 334-322-6149
Email: joeyturner742@gmail.com
Service area: Prattville, Montgomery, Wetumpka and nearby communities in Autauga and Elmore counties.

CUSTOMER WEBSITE
- Mobile-first responsive website with Turner green-and-black branding.
- Service information, dynamic project gallery, service area, process and FAQs.
- Tap-to-call and tap-to-email contact links.
- Customer estimate request form securely sends request details and optional photos to the Turner request service.
- Up to five customer photos, maximum 8 MB each; browser compression is used where supported.
- Customer-uploaded photos are private and only owner-authorized access is permitted.
- Public project photos open in an enlarged viewer.
- Search description, canonical URL, sitemap, robots rules and contractor structured data are present.

OWNER DASHBOARD
- Separate owner sign-in through Supabase Auth for joeyturner742@gmail.com.
- Private customer requests, saved contacts, project photos, traffic analytics and document workspace.
- Lock dashboard and full sign-out controls.
- Customer request folders include Inbox, Sent, Drafts, Archived and Trash.
- Customer requests can be moved to Trash and restored.
- Published project photos can be uploaded, removed and reordered; current gallery supports touch drag-and-drop plus move controls.
- Website activity and trackable Facebook, Nextdoor and Google links are private to the owner.

MY DOCUMENTS — TURNER WEBSITE ONLY
- Create and save independent Estimates, Receipts, Contracts, Invoices and Change Orders.
- Reopen and edit saved documents.
- Print or save professional Turner-branded PDFs.
- SAVE & EMAIL sends the customer a secure document link through the configured EmailJS service.
- The secure link uses a private Supabase Storage object and a time-limited signed URL, opened through document-viewer.html.
- Successful email acceptance updates the saved document to Sent and records sent_at.
- Customer-request documents can be created from the private inbox and approved/shared using the same email sender.
- EmailJS sender configuration lives in owner-documents.js. Preserve the current service/template/public-key configuration; do not substitute mailto: or change IDs without checking the actual EmailJS account.
- Automated repository checks verify the sender integration, customer document link variables, viewer validation, required website assets and JavaScript syntax. These checks do not independently prove final inbox delivery or the customer's email-button behavior.

SECURITY / DATA
- turner_customer_requests and turner_customer_documents have RLS enabled.
- Their row policies restrict customer data and document access to the authorized Turner owner account.
- Customer upload and shared-document storage buckets are private.
- Only the public project-gallery bucket is public-read; gallery writes are owner-authorized.
- The public website uses the Supabase publishable key only. Server-side secret keys remain in Supabase Edge Function environment settings.
- Never publish customer details, customer-uploaded photos, signed document URLs or owner sign-in messages.

PUBLISHING / VERIFICATION
- Main branch publishes through GitHub Pages using .github/workflows/pages.yml.
- Latest checked main commit: 936c9c1ffb7afb74a326452887bc641a802a5e02.
- Latest website publishing workflow run: 48761629566 — completed successfully.
- Workflow checks required website assets, structured metadata, document-email integration, document viewer validation and JavaScript syntax.
- A live browser/device end-to-end test of customer estimate submission, EmailJS inbox receipt and the customer's clickable document button remains separate from automated repository checks.

IMPORTANT
The Turner Construction Services website and BuildScope are separate projects. Do not merge their repositories, deployments, customer databases or product plans.


CURRENT VERIFIED STATUS — 2026-12-13

The following checks were completed against the current main branch and live website:

- The visible business name is Turner Construction Services in the website title and install name.
- The Gmail-style left owner menu is present. Its five expandable groups, menu opening and closing, Escape key, page layout, and lock button passed the automated browser test on a phone-sized screen and a desktop-sized screen.
- The owner dashboard remains hidden before sign-in. The lock button still saves the locked state, hides the dashboard, and keeps the saved sign-in session available for the owner's unlock button.
- The extra close button that used to hide customer messages from the screen was removed. The browser test now inserts a temporary sample inbox row and confirms it stays visible without an extra close button.
- All 27 tables in the public database area have row protection turned on.
- Read-only access checks confirmed that a non-owner account sees no Turner customer requests or private documents, while the authorized owner policy can see the existing records.
- Private customer-upload and shared-document storage remain private. Public visitors do not see those private files.
- The latest publishing run passed: browser checks, JavaScript checks, website-file virus scan, publishing, and live page checks all succeeded.

Existing Turner records were left in place during these checks. At the time of the check, the current database contained 4 customer requests, 2 saved customer documents, 15 public gallery photo records, 7 private customer-upload files, and 10 private shared-document files. No customer records, photos, or notifications were moved or deleted.

REMAINING ITEMS THAT STILL NEED A REAL-WORLD CHECK

- A real customer estimate request with photos still needs a live submission test. Photo requests are held in the private security-review folder; their photos stay hidden until the owner reviews and approves them. The upload service checks the claimed image type, but it does not run a full antivirus scan on each uploaded customer photo.
- Actual delivery of a customer document email still needs to be confirmed in a real inbox. The website's email service is configured, but an automated website build cannot prove that the message arrived and that the customer can open its link.
- Supabase logs show the phone push-test endpoint returned HTTP 200 on December 13, and one phone registration is active. The push service accepted the test notification; the owner still needs to confirm it appeared on the phone.
- The current live Turner website remains connected to its existing database. That database still contains BuildScope tables, two sign-in accounts, and BuildScope files too. The separate Turner project is empty. No database move or connection change has been made. A safe separation needs a full transfer of BuildScope tables, saved records, sign-in accounts, access rules, and files before changing only the BuildScope app connection. The current connection does not provide a safe one-step transfer for all of those pieces, so this has been left untouched rather than risk losing access or data. Do not change the Turner website's current database connection during that work.
- An unused owner-portal function still returns a 404 response. The website does not use it. The old ZIP file is being retained rather than deleted.

Do not describe the website as 100% complete until the remaining live email, phone notification, customer form/photo, and database-separation checks have been completed.


ONE-TAP JOB & ESTIMATE WORKFLOW — December 13, 2026

Added to the existing Owner Dashboard:

- A bright “New Job & Photos” button in the dashboard header and the Gmail-style left menu.
- The phone photo picker accepts multiple images from the camera or photo gallery.
- Photos are resized and uploaded into the existing private Turner customer-upload storage, under their own owner-only job folder.
- A new owner-only job-folder record links the folder, customer details, photos, and saved estimate.
- The estimate opens on the same screen after the upload. It shows the attached job photos and has larger phone-friendly fields for customer information, work items, prices, tax, and totals.
- Saving or emailing an estimate keeps the estimate screen open. Job photos are included in estimate previews and customer copies.
- Sidebar sections now open one at a time, and the dashboard has a one-step Back button.
- The existing exit-lock behavior and sign-in connection were left in place.

Safety and verification:

- The current live Turner website remains connected to its original Supabase project and the existing private storage bucket. No database URL or key was changed.
- The new job-folder table has row protection enabled. Only the Turner owner account can read, create, or update job folders. No delete permission was granted.
- The new storage upload rule only accepts files in the owner’s own job-folder path. The existing upload bucket remains private.
- A test owner session successfully passed the new job-folder permission check. A non-owner test could not see any job folders.
- The publishing checks passed on mobile and desktop, including the one-at-a-time menu, Back button, photo-picker buttons, and estimate editor with a sample photo reference. JavaScript checks and the website-file virus scan passed, and the live website publishing check passed.
- No real camera upload was performed from the owner’s phone yet. The first real photo selection and upload should be tested while signed in to Owner Dashboard.

Existing data was checked after the changes and remained present: 4 customer requests, 2 saved customer documents, 15 gallery photo records, 7 private customer-upload files, 10 private shared-document files, and 3 BuildScope files. No existing customer records, photos, notifications, or BuildScope files were deleted or moved.
