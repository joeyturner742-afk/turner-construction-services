-- Private owner-only calendar entries for Turner Construction Services.
create table if not exists public.turner_owner_calendar_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_date date not null,
  title text not null default 'Job / Appointment' check (char_length(btrim(title)) between 1 and 180),
  notes text not null default '' check (char_length(notes) <= 6000),
  contact_id uuid references public.turner_customer_contacts(id) on delete set null,
  contact_name text not null default '',
  contact_phone text not null default '',
  contact_email text not null default '',
  ink_strokes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint turner_calendar_ink_array check (jsonb_typeof(ink_strokes) = 'array')
);
create index if not exists turner_owner_calendar_events_date_idx
  on public.turner_owner_calendar_events (owner_id, event_date);
alter table public.turner_owner_calendar_events enable row level security;
revoke all on table public.turner_owner_calendar_events from anon;
grant select, insert, update, delete on public.turner_owner_calendar_events to authenticated;
drop policy if exists "Turner calendar owner only" on public.turner_owner_calendar_events;
create policy "Turner calendar owner only"
  on public.turner_owner_calendar_events as restrictive for all to authenticated
  using ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()))
  with check ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()));
drop policy if exists "Turner calendar owner permitted access" on public.turner_owner_calendar_events;
create policy "Turner calendar owner permitted access"
  on public.turner_owner_calendar_events as permissive for all to authenticated
  using ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()))
  with check ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()));
