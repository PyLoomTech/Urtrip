-- UrTrip SEO Extension: Permanent Slug Redirects for Changed Package/Destination Slugs

create table if not exists public.slug_redirects (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('package', 'destination')),
  old_slug text not null,
  new_slug text not null,
  created_at timestamptz not null default now(),
  unique (entity_type, old_slug)
);

create index if not exists idx_slug_redirects_lookup
  on public.slug_redirects(entity_type, old_slug);

alter table public.slug_redirects enable row level security;

drop policy if exists "Public read slug_redirects" on public.slug_redirects;
create policy "Public read slug_redirects"
  on public.slug_redirects for select
  to anon, authenticated
  using (true);

drop policy if exists "Content managers manage slug_redirects" on public.slug_redirects;
create policy "Content managers manage slug_redirects"
  on public.slug_redirects for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));
