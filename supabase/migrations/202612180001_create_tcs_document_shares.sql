create table if not exists public.tcs_document_shares (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null check (storage_path ~ '^customer-documents/[0-9a-fA-F-]{36}\.html$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists tcs_document_shares_expires_at_idx on public.tcs_document_shares (expires_at);
alter table public.tcs_document_shares enable row level security;
revoke all on public.tcs_document_shares from anon, authenticated;
