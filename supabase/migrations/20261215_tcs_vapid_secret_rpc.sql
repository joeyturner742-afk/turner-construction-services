-- Keep the Turner VAPID private signing key encrypted in Supabase Vault.
-- Only the server-side service_role may retrieve it through this function.
create or replace function public.get_tcs_vapid_private_key()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_role text;
begin
  request_role := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    ''
  );
  if request_role <> 'service_role' then
    raise exception 'Access denied';
  end if;

  return (
    select decrypted_secret
    from vault.decrypted_secrets
    where name = 'tcs_vapid_private_key'
    limit 1
  );
end;
$$;

revoke all on function public.get_tcs_vapid_private_key() from public;
revoke all on function public.get_tcs_vapid_private_key() from anon, authenticated;
grant execute on function public.get_tcs_vapid_private_key() to service_role;

notify pgrst, 'reload schema';
