-- Emptying the trash has to remove a customer's pictures too. The owner may delete an uploaded picture
-- only while the message it came with is in the trash. Nobody else can, and no other picture can go this way.
drop policy if exists "Turner owner may delete photos of trashed messages" on storage.objects;
create policy "Turner owner may delete photos of trashed messages"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'turner-customer-uploads'
    and (select private.is_turner_owner_account())
    and exists (
      select 1 from public.turner_customer_requests request
      where request.status = 'Trash'
        and objects.name = any (coalesce(request.photo_paths, array[]::text[]))
    )
  );
