-- Applied to the dedicated Turner Construction Services Supabase project.
-- Customer request photos are not readable until a trusted server-side scanner
-- sets photo_scan_status='clean'. Owner job photos remain private and owner-only.

drop policy if exists "Turner owner manages gallery objects" on storage.objects;
drop policy if exists "Turner owner reads private document objects" on storage.objects;
drop policy if exists "Turner owner updates private document objects" on storage.objects;
drop policy if exists "Turner owner uploads private document objects" on storage.objects;
drop policy if exists "Turner owner deletes private document objects" on storage.objects;

create policy "Turner owner manages shared documents and gallery"
on storage.objects
for all
to authenticated
using (
  bucket_id in ('tcs-shared-documents', 'turner-project-gallery')
  and private.is_turner_owner_account()
)
with check (
  bucket_id in ('tcs-shared-documents', 'turner-project-gallery')
  and private.is_turner_owner_account()
);

create policy "Turner owner manages only own job photo objects"
on storage.objects
for all
to authenticated
using (
  bucket_id = 'turner-customer-uploads'
  and name like ('owner-jobs/' || auth.uid()::text || '/%')
  and private.is_turner_owner_account()
)
with check (
  bucket_id = 'turner-customer-uploads'
  and name like ('owner-jobs/' || auth.uid()::text || '/%')
  and private.is_turner_owner_account()
);

create policy "Turner owner reads customer photos only after clean scan"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'turner-customer-uploads'
  and private.is_turner_owner_account()
  and exists (
    select 1
    from public.turner_customer_requests r
    where name = any(r.photo_paths)
      and r.photo_scan_status = 'clean'
  )
);
