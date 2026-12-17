create table if not exists public.turner_customer_contacts (
  id uuid primary key default gen_random_uuid(),
  match_key text not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  phone text not null default '' check (char_length(phone) <= 40),
  email text not null default '' check (char_length(email) <= 254),
  project text not null default '' check (char_length(project) <= 160),
  location text not null default '' check (char_length(location) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.turner_customer_contacts enable row level security;
revoke all on table public.turner_customer_contacts from anon;
grant select, insert, update, delete on table public.turner_customer_contacts to authenticated;

create policy "Turner contacts owner only"
on public.turner_customer_contacts
as restrictive
for all
to authenticated
using (private.is_turner_owner_account())
with check (private.is_turner_owner_account());

create policy "Turner contacts owner permitted access"
on public.turner_customer_contacts
as permissive
for all
to authenticated
using ((select private.is_turner_owner_account()))
with check ((select private.is_turner_owner_account()));

create index if not exists turner_customer_contacts_name_idx
on public.turner_customer_contacts (lower(name));
