-- Restrict owner previews of customer-uploaded photos to files that have
-- completed the trusted antivirus scan. Pending/infected files remain private.
drop policy if exists "Turner owner may inspect private customer photos"
  on storage.objects;

create policy "Turner owner may inspect clean customer photos"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'turner-customer-uploads'
    and private.is_turner_owner_account()
    and exists (
      select 1
      from public.turner_customer_requests r
      where name = any (r.photo_paths)
        and r.photo_scan_status = 'clean'
    )
  );
