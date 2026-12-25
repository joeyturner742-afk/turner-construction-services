-- DRAFT: NOT APPLIED. Needs owner approval.
-- Once an authenticator is set up, private records require a session that passed the code step.
-- Before setup, access is unchanged, so this cannot lock the owner out on its own.
create or replace function private.is_turner_owner_account()
returns boolean language sql stable security definer set search_path to ''
as $function$
  select (select auth.uid()) is not distinct from 'ddefae3b-2ef2-4138-82e2-968df3909c8f'::uuid
    and (
      (select auth.jwt() ->> 'aal') is not distinct from 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = (select auth.uid()) and f.status = 'verified'
      )
    );
$function$;

alter policy "Owner can insert site content" on public.turner_site_content
  with check (id = 'public' and (select private.is_turner_owner_account()));
alter policy "Owner can update site content" on public.turner_site_content
  using (id = 'public' and (select private.is_turner_owner_account()))
  with check (id = 'public' and (select private.is_turner_owner_account()));
