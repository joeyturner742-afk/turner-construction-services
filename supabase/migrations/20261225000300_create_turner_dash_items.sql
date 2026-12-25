-- DRAFT: NOT APPLIED. Needs owner approval. Adds two new empty tables and one function; changes nothing that exists.
-- Apply after 20261225000100 so the two-step rule covers these records too.
create table if not exists public.turner_dash_items (
  owner_id uuid not null default auth.uid(),
  key text not null check (char_length(key) between 1 and 400),
  kind text not null check (kind in ('job','contact','note','look')),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000),
  gone boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, key)
);
alter table public.turner_dash_items enable row level security;
revoke all on table public.turner_dash_items from public, anon, authenticated;
grant select, insert, update on table public.turner_dash_items to authenticated;
create policy "Turner dash owner only" on public.turner_dash_items as restrictive for all to authenticated
  using ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()))
  with check ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()));
create policy "Turner dash owner permitted access" on public.turner_dash_items for all to authenticated
  using ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()))
  with check ((select private.is_turner_owner_account()) and owner_id = (select auth.uid()));

-- Daily limit for the AI helper, so a stolen session or a bug cannot run up a bill.
create table if not exists private.turner_ai_usage (
  day date primary key,
  used integer not null default 0
);
revoke all on table private.turner_ai_usage from public, anon, authenticated;
create or replace function public.turner_ai_allow()
returns boolean language plpgsql security definer set search_path to ''
as $function$
declare n integer;
begin
  if not coalesce(private.is_turner_owner_account(), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into private.turner_ai_usage as u (day, used)
  values ((now() at time zone 'America/Chicago')::date, 1)
  on conflict (day) do update set used = u.used + 1 where u.used < 300
  returning used into n;
  return n is not null;
end;
$function$;
revoke all on function public.turner_ai_allow() from public, anon;
grant execute on function public.turner_ai_allow() to authenticated;
