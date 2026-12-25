-- DRAFT: NOT APPLIED. Needs owner approval. Adds one new empty table; changes nothing that exists.
create table if not exists public.turner_owner_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  kind text not null check (kind in ('note','material','owed')),
  title text not null check (char_length(title) between 1 and 4000),
  who text not null default '' check (char_length(who) <= 200),
  amount numeric(12,2) check (amount is null or amount >= 0),
  done boolean not null default false,
  trashed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.turner_owner_items enable row level security;
revoke all on table public.turner_owner_items from public, anon;
grant select, insert, update, delete on table public.turner_owner_items to authenticated;
create policy "Turner items owner only" on public.turner_owner_items as restrictive for all to authenticated
  using ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()))
  with check ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()));
create policy "Turner items owner permitted access" on public.turner_owner_items for all to authenticated
  using ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()))
  with check ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()));
create index if not exists turner_owner_items_kind_idx on public.turner_owner_items (owner_id, kind, trashed, created_at desc);
