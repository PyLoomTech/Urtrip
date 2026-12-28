-- UrTrip Security Hardening Migration (0007)
-- 1. Enforce exact role-based RLS across every table and Storage bucket.
-- 2. Add shared PostgreSQL-backed rate_limits table & atomic check_rate_limit() RPC.

-- ---------------------------------------------------------------------------
-- 1. Tighten CMS & Settings RLS Policies (SUPER_ADMIN + CONTENT_MANAGER only)
-- ---------------------------------------------------------------------------
drop policy if exists "Admins manage site_settings" on public.site_settings;
create policy "Content & Super admins manage site_settings"
  on public.site_settings for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published homepage_sections" on public.homepage_sections;
drop policy if exists "Admins manage homepage_sections" on public.homepage_sections;
create policy "Public read published homepage_sections"
  on public.homepage_sections for select
  to anon, authenticated
  using (status = 'published' or public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

create policy "Content & Super admins manage homepage_sections"
  on public.homepage_sections for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published destinations" on public.destinations;
drop policy if exists "Admins manage destinations" on public.destinations;
create policy "Public read published destinations"
  on public.destinations for select
  to anon, authenticated
  using (status = 'published' or public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

create policy "Content & Super admins manage destinations"
  on public.destinations for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published tour_packages" on public.tour_packages;
drop policy if exists "Admins manage tour_packages" on public.tour_packages;
create policy "Public read published tour_packages"
  on public.tour_packages for select
  to anon, authenticated
  using (status = 'published' or public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

create policy "Content & Super admins manage tour_packages"
  on public.tour_packages for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read itineraries of published packages" on public.package_itineraries;
drop policy if exists "Admins manage package_itineraries" on public.package_itineraries;
create policy "Public read itineraries of published packages"
  on public.package_itineraries for select
  to anon, authenticated
  using (
    public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER'])
    or exists (
      select 1 from public.tour_packages tp
      where tp.id = package_itineraries.package_id
        and tp.status = 'published'
    )
  );

create policy "Content & Super admins manage package_itineraries"
  on public.package_itineraries for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published gallery_items" on public.gallery_items;
drop policy if exists "Admins manage gallery_items" on public.gallery_items;
create policy "Public read published gallery_items"
  on public.gallery_items for select
  to anon, authenticated
  using (status = 'published' or public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

create policy "Content & Super admins manage gallery_items"
  on public.gallery_items for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published faqs" on public.faqs;
drop policy if exists "Admins manage faqs" on public.faqs;
create policy "Public read published faqs"
  on public.faqs for select
  to anon, authenticated
  using (status = 'published' or public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

create policy "Content & Super admins manage faqs"
  on public.faqs for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published testimonials" on public.testimonials;
drop policy if exists "Admins manage testimonials" on public.testimonials;
create policy "Public read published testimonials"
  on public.testimonials for select
  to anon, authenticated
  using (status = 'published' or public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

create policy "Content & Super admins manage testimonials"
  on public.testimonials for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published cms_blocks" on public.cms_blocks;
drop policy if exists "Admins manage cms_blocks" on public.cms_blocks;
create policy "Public read published cms_blocks"
  on public.cms_blocks for select
  to anon, authenticated
  using (status = 'published' or public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

create policy "Content & Super admins manage cms_blocks"
  on public.cms_blocks for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

-- Tighten Storage urtrip-media upload/update/delete strictly to CONTENT_MANAGER & SUPER_ADMIN
drop policy if exists "Admins upload urtrip-media" on storage.objects;
create policy "Content & Super admins upload urtrip-media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'urtrip-media'
    and public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER'])
  );

drop policy if exists "Admins update urtrip-media" on storage.objects;
create policy "Content & Super admins update urtrip-media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'urtrip-media'
    and public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER'])
  )
  with check (
    bucket_id = 'urtrip-media'
    and public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER'])
  );

drop policy if exists "Admins delete urtrip-media" on storage.objects;
create policy "Content & Super admins delete urtrip-media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'urtrip-media'
    and public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER'])
  );

-- ---------------------------------------------------------------------------
-- 2. Shared Production-Compatible Rate Limiting Table & Atomic RPC
-- ---------------------------------------------------------------------------
create table if not exists public.rate_limits (
  bucket text not null,
  identifier text not null,
  request_count integer not null default 1,
  window_start timestamptz not null default now(),
  primary key (bucket, identifier)
);

alter table public.rate_limits enable row level security;
-- No anon/authenticated policies: accessible exclusively via service role RPC

create or replace function public.check_rate_limit(
  p_bucket text,
  p_identifier text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_cutoff timestamptz := v_now - make_interval(secs => p_window_seconds);
  v_count integer;
  v_start timestamptz;
begin
  insert into public.rate_limits (bucket, identifier, request_count, window_start)
  values (p_bucket, p_identifier, 1, v_now)
  on conflict (bucket, identifier) do update
  set
    request_count = case
      when rate_limits.window_start < v_cutoff then 1
      else rate_limits.request_count + 1
    end,
    window_start = case
      when rate_limits.window_start < v_cutoff then v_now
      else rate_limits.window_start
    end
  returning rate_limits.request_count, rate_limits.window_start
  into v_count, v_start;

  allowed := v_count <= p_limit;
  remaining := greatest(0, p_limit - v_count);
  reset_at := v_start + make_interval(secs => p_window_seconds);
  return next;
end;
$$;

revoke all on function public.check_rate_limit(text, text, integer, integer) from public;
grant execute on function public.check_rate_limit(text, text, integer, integer) to service_role;
