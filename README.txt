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
