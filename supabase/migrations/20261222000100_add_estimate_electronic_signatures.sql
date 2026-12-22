alter table public.tcs_document_shares
  add column if not exists document_id uuid references public.turner_customer_documents(id) on delete cascade,
  add column if not exists expected_total numeric(12,2),
  add column if not exists customer_name text,
  add column if not exists customer_signature jsonb,
  add column if not exists customer_signed_at timestamptz,
  add column if not exists owner_signature jsonb,
  add column if not exists owner_signed_at timestamptz,
  add column if not exists document_updated_at timestamptz,
  add column if not exists document_content_hash text;

create index if not exists tcs_document_shares_document_id_idx
  on public.tcs_document_shares(document_id, created_at desc);
