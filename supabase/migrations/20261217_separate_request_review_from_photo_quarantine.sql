-- Keep estimate-request review separate from customer-photo quarantine.
-- Pending photos remain private and are not marked clean by this migration.
CREATE OR REPLACE FUNCTION private.guard_tcs_customer_photo_release()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF COALESCE(cardinality(NEW.photo_paths), 0) > 0 THEN
      NEW.photo_scan_status := 'pending';
      NEW.security_reasons := array_remove(
        array_remove(COALESCE(NEW.security_reasons, ARRAY[]::text[]),
          'Photo files are quarantined until an antivirus scan returns clean.'),
        'Photo attachment passed file-signature checks but has not received antivirus scanning; keep it quarantined until manually reviewed.');
    ELSE
      NEW.photo_scan_status := 'not_required';
    END IF;
  ELSE
    IF NEW.photo_paths IS DISTINCT FROM OLD.photo_paths THEN
      IF COALESCE(cardinality(NEW.photo_paths), 0) > 0 THEN
        NEW.photo_scan_status := 'pending';
      ELSE
        NEW.photo_scan_status := 'not_required';
      END IF;
      NEW.security_reasons := array_remove(
        array_remove(COALESCE(NEW.security_reasons, ARRAY[]::text[]),
          'Photo files are quarantined until an antivirus scan returns clean.'),
        'Photo attachment passed file-signature checks but has not received antivirus scanning; keep it quarantined until manually reviewed.');
    ELSIF NEW.photo_scan_status IS DISTINCT FROM OLD.photo_scan_status THEN
      IF COALESCE(auth.role(), '') <> 'service_role' THEN
        RAISE EXCEPTION 'Only the trusted malware-scanning service may change photo scan status.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

UPDATE public.turner_customer_requests AS r
SET
  security_reasons = COALESCE((
    SELECT array_agg(reason)
    FROM unnest(COALESCE(r.security_reasons, ARRAY[]::text[])) AS reason
    WHERE reason NOT IN (
      'Photo files are quarantined until an antivirus scan returns clean.',
      'Photo attachment passed file-signature checks but has not received antivirus scanning; keep it quarantined until manually reviewed.'
    )
  ), ARRAY[]::text[]),
  security_status = CASE
    WHEN NOT EXISTS (
      SELECT 1 FROM unnest(COALESCE(r.security_reasons, ARRAY[]::text[])) AS reason
      WHERE reason NOT IN (
        'Photo files are quarantined until an antivirus scan returns clean.',
        'Photo attachment passed file-signature checks but has not received antivirus scanning; keep it quarantined until manually reviewed.'
      )
    ) THEN 'clear'
    ELSE 'flagged'
  END
WHERE r.photo_scan_status = 'pending'
  AND r.security_status = 'flagged'
  AND NOT EXISTS (
    SELECT 1 FROM unnest(COALESCE(r.security_reasons, ARRAY[]::text[])) AS reason
    WHERE reason NOT IN (
      'Photo files are quarantined until an antivirus scan returns clean.',
      'Photo attachment passed file-signature checks but has not received antivirus scanning; keep it quarantined until manually reviewed.'
    )
  );
