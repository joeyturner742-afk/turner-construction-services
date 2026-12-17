-- Turner Construction Services: public website content controlled by the owner.
create table if not exists public.turner_site_content (
  id text primary key default 'public' check (id = 'public'),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.turner_site_content enable row level security;
revoke all on table public.turner_site_content from public;
grant select on table public.turner_site_content to anon, authenticated;
grant insert, update on table public.turner_site_content to authenticated;
revoke insert, update, delete, truncate, references, trigger on table public.turner_site_content from anon;
revoke delete, truncate, references, trigger on table public.turner_site_content from authenticated;
drop policy if exists "Public can read published site content" on public.turner_site_content;
create policy "Public can read published site content"
  on public.turner_site_content for select to anon, authenticated
  using (id = 'public');
drop policy if exists "Owner can insert site content" on public.turner_site_content;
create policy "Owner can insert site content"
  on public.turner_site_content for insert to authenticated
  with check (id = 'public' and (select auth.uid()) = 'ddefae3b-2ef2-4138-82e2-968df3909c8f'::uuid);
drop policy if exists "Owner can update site content" on public.turner_site_content;
create policy "Owner can update site content"
  on public.turner_site_content for update to authenticated
  using (id = 'public' and (select auth.uid()) = 'ddefae3b-2ef2-4138-82e2-968df3909c8f'::uuid)
  with check (id = 'public' and (select auth.uid()) = 'ddefae3b-2ef2-4138-82e2-968df3909c8f'::uuid);
insert into public.turner_site_content (id, content)
values ('public', jsonb_build_object(
  'heroTitle', 'Built with care.',
  'heroEmphasis', 'Done with pride.',
  'heroCopy', 'From decks and screen rooms to repairs and remodeling, get dependable help for the projects that make your house feel more like home.',
  'phone', '334-322-6149',
  'email', 'joeyturner742@gmail.com',
  'serviceArea', 'Prattville · Montgomery · Wetumpka',
  'quoteFormEnabled', true
))
on conflict (id) do nothing;
