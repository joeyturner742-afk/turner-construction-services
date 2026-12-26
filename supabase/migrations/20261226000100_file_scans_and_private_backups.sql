-- Results of the virus check on every stored file. Only the server can read or change them.
create table public.tcs_file_scans (
  bucket text not null,
  path text not null,
  version text not null,
  status text not null check (status in ('clean', 'infected')),
  scanned_at timestamptz not null default now(),
  alerted_at timestamptz,
  primary key (bucket, path)
);
alter table public.tcs_file_scans enable row level security;
revoke all on public.tcs_file_scans from public, anon, authenticated;
grant select, insert, update, delete on public.tcs_file_scans to service_role;

create function private.tcs_file_is_infected(p_bucket text, p_path text)
returns boolean language sql stable security definer set search_path to ''
as $$
  select exists (
    select 1 from public.tcs_file_scans s
    where s.bucket = p_bucket and s.path = p_path and s.status = 'infected'
  );
$$;
revoke all on function private.tcs_file_is_infected(text, text) from public, anon;
grant execute on function private.tcs_file_is_infected(text, text) to authenticated;

-- Added on top of the existing rules: a file with a virus in it cannot be opened, even by the owner.
create policy "Infected files stay locked" on storage.objects
  as restrictive for select to authenticated
  using (not private.tcs_file_is_infected(bucket_id, name));

-- Private daily copies. The owner may download them; nobody signed in can change or delete them.
insert into storage.buckets (id, name, public, file_size_limit)
values ('tcs-backups', 'tcs-backups', false, 52428800);
create policy "Turner owner may read private backups" on storage.objects
  for select to authenticated
  using (bucket_id = 'tcs-backups' and private.is_turner_owner_account());
