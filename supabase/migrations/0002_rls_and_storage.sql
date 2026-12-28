-- UrTrip Phase 1: Row Level Security (RLS) & Storage Policies
-- Principle of least privilege: public reads only published content;
-- admins verified via public.is_admin(); enquiries never readable publicly.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and is_active = true
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

-- Enable RLS on every application table
alter table public.admin_users enable row level security;
alter table public.site_settings enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.destinations enable row level security;
alter table public.tour_packages enable row level security;
alter table public.package_itineraries enable row level security;
alter table public.gallery_items enable row level security;
alter table public.faqs enable row level security;
alter table public.enquiries enable row level security;

-- ---------------------------------------------------------------------------
-- admin_users policies
-- ---------------------------------------------------------------------------
drop policy if exists "Admins can view own or all admin_users" on public.admin_users;
create policy "Admins can view own or all admin_users"
  on public.admin_users for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Super admins manage admin_users" on public.admin_users;
create policy "Super admins manage admin_users"
  on public.admin_users for all
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid() and au.is_active = true and au.role = 'super_admin'
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid() and au.is_active = true and au.role = 'super_admin'
    )
  );

-- ---------------------------------------------------------------------------
-- site_settings policies (singleton)
-- ---------------------------------------------------------------------------
drop policy if exists "Public read site_settings" on public.site_settings;
create policy "Public read site_settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins manage site_settings" on public.site_settings;
create policy "Admins manage site_settings"
  on public.site_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- homepage_sections policies
-- ---------------------------------------------------------------------------
drop policy if exists "Public read published homepage_sections" on public.homepage_sections;
create policy "Public read published homepage_sections"
  on public.homepage_sections for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "Admins manage homepage_sections" on public.homepage_sections;
create policy "Admins manage homepage_sections"
  on public.homepage_sections for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- destinations policies
-- ---------------------------------------------------------------------------
drop policy if exists "Public read published destinations" on public.destinations;
create policy "Public read published destinations"
  on public.destinations for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "Admins manage destinations" on public.destinations;
create policy "Admins manage destinations"
  on public.destinations for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- tour_packages policies
-- ---------------------------------------------------------------------------
drop policy if exists "Public read published tour_packages" on public.tour_packages;
create policy "Public read published tour_packages"
  on public.tour_packages for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "Admins manage tour_packages" on public.tour_packages;
create policy "Admins manage tour_packages"
  on public.tour_packages for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- package_itineraries policies
-- ---------------------------------------------------------------------------
drop policy if exists "Public read itineraries of published packages" on public.package_itineraries;
create policy "Public read itineraries of published packages"
  on public.package_itineraries for select
  to anon, authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.tour_packages tp
      where tp.id = package_itineraries.package_id
        and tp.status = 'published'
    )
  );

drop policy if exists "Admins manage package_itineraries" on public.package_itineraries;
create policy "Admins manage package_itineraries"
  on public.package_itineraries for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- gallery_items policies
-- ---------------------------------------------------------------------------
drop policy if exists "Public read published gallery_items" on public.gallery_items;
create policy "Public read published gallery_items"
  on public.gallery_items for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "Admins manage gallery_items" on public.gallery_items;
create policy "Admins manage gallery_items"
  on public.gallery_items for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- faqs policies
-- ---------------------------------------------------------------------------
drop policy if exists "Public read published faqs" on public.faqs;
create policy "Public read published faqs"
  on public.faqs for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "Admins manage faqs" on public.faqs;
create policy "Admins manage faqs"
  on public.faqs for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- enquiries policies
-- Note: Public inserts happen exclusively through validated Next.js API
-- routes using the server-side service role so Zod validation, spam checks,
-- and email notifications cannot be bypassed via direct REST calls.
-- ---------------------------------------------------------------------------
drop policy if exists "Admins manage enquiries" on public.enquiries;
create policy "Admins manage enquiries"
  on public.enquiries for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Supabase Storage bucket: urtrip-media
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'urtrip-media',
  'urtrip-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read urtrip-media" on storage.objects;
create policy "Public read urtrip-media"
  on storage.objects for select
  to public
  using (bucket_id = 'urtrip-media');

drop policy if exists "Admins upload urtrip-media" on storage.objects;
create policy "Admins upload urtrip-media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'urtrip-media' and public.is_admin());

drop policy if exists "Admins update urtrip-media" on storage.objects;
create policy "Admins update urtrip-media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'urtrip-media' and public.is_admin())
  with check (bucket_id = 'urtrip-media' and public.is_admin());

drop policy if exists "Admins delete urtrip-media" on storage.objects;
create policy "Admins delete urtrip-media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'urtrip-media' and public.is_admin());
