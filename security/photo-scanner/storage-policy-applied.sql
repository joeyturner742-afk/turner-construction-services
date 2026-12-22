-- Applied directly to the live Turner Construction Services Supabase project
-- mbmacrujelwvwricreys on 2026-12-21.
-- This is an audit record, not a migration runner script.
--
-- Customer attachments are readable by the Turner owner only after the
-- matching request's trusted scanner status is clean. The separate
-- owner-jobs policy and public gallery policy are unchanged.

DROP POLICY IF EXISTS "Turner owner may inspect private customer photos"
ON storage.objects;

CREATE POLICY "Turner owner may inspect antivirus-clean customer photos"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'turner-customer-uploads'
  AND private.is_turner_owner_account()
  AND EXISTS (
    SELECT 1
    FROM public.turner_customer_requests AS request
    WHERE request.photo_scan_status = 'clean'
      AND storage.objects.name = ANY(
        COALESCE(request.photo_paths, ARRAY[]::text[])
      )
  )
);
