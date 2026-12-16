drop policy if exists "Turner owner reads customer photos only after clean scan" on storage.objects;
drop policy if exists "Turner owner may inspect private customer photos" on storage.objects;

create policy "Turner owner may inspect private customer photos"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'turner-customer-uploads'
  and private.is_turner_owner_account()
  and exists (
    select 1
    from public.turner_customer_requests r
    where objects.name = any(r.photo_paths)
  )
);
