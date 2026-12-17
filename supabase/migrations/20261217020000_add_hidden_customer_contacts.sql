-- Allow the owner to hide a contact from the Contacts list without deleting
-- the original estimate requests, documents, invoices, or uploaded photos.
alter table public.turner_customer_contacts
  add column if not exists is_hidden boolean not null default false;

create index if not exists turner_customer_contacts_visible_name_idx
  on public.turner_customer_contacts (lower(name))
  where is_hidden = false;
