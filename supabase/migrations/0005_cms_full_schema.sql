-- UrTrip Phase 3/4: Complete Normalized CMS Schema, RBAC Profiles, Audit Logs,
-- Enquiry Notes, Expanded Pricing/Publishing States & Storage Controls

-- ---------------------------------------------------------------------------
-- 1. Expand content_status & enquiry_workflow_status & pricing_display_mode
-- ---------------------------------------------------------------------------
alter type public.content_status add value if not exists 'unpublished';

alter type public.pricing_display_mode add value if not exists 'fixed_price';
alter type public.pricing_display_mode add value if not exists 'request_quote';
alter type public.pricing_display_mode add value if not exists 'contact_for_price';

alter type public.enquiry_workflow_status add value if not exists 'quotation_prepared';
alter type public.enquiry_workflow_status add value if not exists 'converted';

-- ---------------------------------------------------------------------------
-- 2. Profiles table (Authoritative RBAC Admin Accounts)
--    Roles: SUPER_ADMIN, CONTENT_MANAGER, ENQUIRY_MANAGER
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'CONTENT_MANAGER' check (
    role in ('SUPER_ADMIN', 'CONTENT_MANAGER', 'ENQUIRY_MANAGER')
  ),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Migrate any legacy rows from admin_users into profiles
insert into public.profiles (user_id, email, full_name, role, is_active)
select
  au.user_id,
  au.email,
  au.full_name,
  case
    when au.role = 'super_admin' then 'SUPER_ADMIN'
    when au.role = 'admin' then 'SUPER_ADMIN'
    else 'CONTENT_MANAGER'
  end,
  au.is_active
from public.admin_users au
on conflict (user_id) do nothing;

-- Role lookup functions (SECURITY DEFINER)
create or replace function public.get_admin_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.role
  from public.profiles p
  where p.user_id = auth.uid()
    and p.is_active = true
  limit 1;
$$;

create or replace function public.has_admin_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.is_active = true
      and p.role = any(allowed_roles)
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER', 'ENQUIRY_MANAGER']);
$$;

revoke all on function public.get_admin_role() from public;
grant execute on function public.get_admin_role() to authenticated, anon;

revoke all on function public.has_admin_role(text[]) from public;
grant execute on function public.has_admin_role(text[]) to authenticated, anon;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

alter table public.profiles enable row level security;

drop policy if exists "Admins view own profile or super admin views all" on public.profiles;
create policy "Admins view own profile or super admin views all"
  on public.profiles for select
  to authenticated
  using (auth.uid() = user_id or public.has_admin_role(array['SUPER_ADMIN']));

drop policy if exists "Only super admin manages profiles" on public.profiles;
create policy "Only super admin manages profiles"
  on public.profiles for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN']))
  with check (public.has_admin_role(array['SUPER_ADMIN']));

-- ---------------------------------------------------------------------------
-- 3. Extend tour_packages, package_itineraries, gallery_items
-- ---------------------------------------------------------------------------
alter table public.tour_packages
  add column if not exists category text not null default 'General',
  add column if not exists travel_type text not null default 'Private Tour',
  add column if not exists currency text not null default 'INR' check (currency in ('INR', 'NPR')),
  add column if not exists highlights_en jsonb not null default '[]'::jsonb,
  add column if not exists highlights_hi jsonb not null default '[]'::jsonb;

alter table public.package_itineraries
  add column if not exists activities_en jsonb not null default '[]'::jsonb,
  add column if not exists activities_hi jsonb not null default '[]'::jsonb,
  add column if not exists transportation_en text,
  add column if not exists transportation_hi text,
  add column if not exists image_url text;

alter table public.gallery_items
  add column if not exists category text not null default 'destinations' check (
    category in ('destinations', 'temples', 'mountains', 'wildlife', 'culture', 'videos', 'general')
  );

-- ---------------------------------------------------------------------------
-- 4. Normalized Translation & Content Tables
-- ---------------------------------------------------------------------------
create table if not exists public.destination_translations (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid not null references public.destinations(id) on delete cascade,
  locale text not null check (locale in ('en', 'hi')),
  name text not null,
  tagline text not null,
  summary text not null,
  description text not null,
  highlights jsonb not null default '[]'::jsonb,
  sightseeing jsonb not null default '[]'::jsonb,
  activities jsonb not null default '[]'::jsonb,
  best_time text not null,
  travel_tips text not null,
  region text not null,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (destination_id, locale)
);

create table if not exists public.package_translations (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.tour_packages(id) on delete cascade,
  locale text not null check (locale in ('en', 'hi')),
  title text not null,
  short_description text not null,
  description text not null,
  duration_label text not null,
  highlights jsonb not null default '[]'::jsonb,
  accommodation jsonb not null default '[]'::jsonb,
  transportation text not null,
  inclusions jsonb not null default '[]'::jsonb,
  exclusions jsonb not null default '[]'::jsonb,
  price_label text not null,
  price_note text not null,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (package_id, locale)
);

create table if not exists public.package_itinerary_translations (
  id uuid primary key default gen_random_uuid(),
  itinerary_id uuid not null references public.package_itineraries(id) on delete cascade,
  locale text not null check (locale in ('en', 'hi')),
  title text not null,
  description text not null,
  activities jsonb not null default '[]'::jsonb,
  meals text,
  stay text,
  transportation text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (itinerary_id, locale)
);

create table if not exists public.website_content (
  id uuid primary key default gen_random_uuid(),
  page_key text not null,
  content_key text not null,
  image_url text,
  last_reviewed_at date,
  sort_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page_key, content_key)
);

create table if not exists public.website_content_translations (
  id uuid primary key default gen_random_uuid(),
  website_content_id uuid not null references public.website_content(id) on delete cascade,
  locale text not null check (locale in ('en', 'hi')),
  eyebrow text,
  title text not null,
  subtitle text,
  body text not null,
  bullets jsonb not null default '[]'::jsonb,
  cta_label text,
  cta_href text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (website_content_id, locale)
);

-- Updated_at triggers for normalized tables
drop trigger if exists trg_dest_trans_updated_at on public.destination_translations;
create trigger trg_dest_trans_updated_at before update on public.destination_translations
for each row execute function public.set_updated_at();

drop trigger if exists trg_pkg_trans_updated_at on public.package_translations;
create trigger trg_pkg_trans_updated_at before update on public.package_translations
for each row execute function public.set_updated_at();

drop trigger if exists trg_itin_trans_updated_at on public.package_itinerary_translations;
create trigger trg_itin_trans_updated_at before update on public.package_itinerary_translations
for each row execute function public.set_updated_at();

drop trigger if exists trg_website_content_updated_at on public.website_content;
create trigger trg_website_content_updated_at before update on public.website_content
for each row execute function public.set_updated_at();

drop trigger if exists trg_website_content_trans_updated_at on public.website_content_translations;
create trigger trg_website_content_trans_updated_at before update on public.website_content_translations
for each row execute function public.set_updated_at();

-- Enable RLS on normalized translation tables
alter table public.destination_translations enable row level security;
alter table public.package_translations enable row level security;
alter table public.package_itinerary_translations enable row level security;
alter table public.website_content enable row level security;
alter table public.website_content_translations enable row level security;

drop policy if exists "Public read published destination_translations" on public.destination_translations;
create policy "Public read published destination_translations"
  on public.destination_translations for select to anon, authenticated
  using (
    public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER'])
    or exists (select 1 from public.destinations d where d.id = destination_id and d.status = 'published')
  );

drop policy if exists "Content managers manage destination_translations" on public.destination_translations;
create policy "Content managers manage destination_translations"
  on public.destination_translations for all to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published package_translations" on public.package_translations;
create policy "Public read published package_translations"
  on public.package_translations for select to anon, authenticated
  using (
    public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER'])
    or exists (select 1 from public.tour_packages p where p.id = package_id and p.status = 'published')
  );

drop policy if exists "Content managers manage package_translations" on public.package_translations;
create policy "Content managers manage package_translations"
  on public.package_translations for all to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published package_itinerary_translations" on public.package_itinerary_translations;
create policy "Public read published package_itinerary_translations"
  on public.package_itinerary_translations for select to anon, authenticated
  using (
    public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER'])
    or exists (
      select 1 from public.package_itineraries pi
      join public.tour_packages tp on tp.id = pi.package_id
      where pi.id = itinerary_id and tp.status = 'published'
    )
  );

drop policy if exists "Content managers manage package_itinerary_translations" on public.package_itinerary_translations;
create policy "Content managers manage package_itinerary_translations"
  on public.package_itinerary_translations for all to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published website_content" on public.website_content;
create policy "Public read published website_content"
  on public.website_content for select to anon, authenticated
  using (status = 'published' or public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Content managers manage website_content" on public.website_content;
create policy "Content managers manage website_content"
  on public.website_content for all to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Public read published website_content_translations" on public.website_content_translations;
create policy "Public read published website_content_translations"
  on public.website_content_translations for select to anon, authenticated
  using (
    public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER'])
    or exists (select 1 from public.website_content wc where wc.id = website_content_id and wc.status = 'published')
  );

drop policy if exists "Content managers manage website_content_translations" on public.website_content_translations;
create policy "Content managers manage website_content_translations"
  on public.website_content_translations for all to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'CONTENT_MANAGER']));

-- ---------------------------------------------------------------------------
-- 5. Enquiry Internal Notes (never exposed to public)
-- ---------------------------------------------------------------------------
create table if not exists public.enquiry_notes (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  author_user_id uuid references auth.users(id) on delete set null,
  author_email text not null,
  note text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_enquiry_notes_enquiry on public.enquiry_notes(enquiry_id, created_at desc);

alter table public.enquiry_notes enable row level security;

drop policy if exists "Enquiry managers manage enquiry_notes" on public.enquiry_notes;
create policy "Enquiry managers manage enquiry_notes"
  on public.enquiry_notes for all to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'ENQUIRY_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'ENQUIRY_MANAGER']));

-- Restrict enquiries table RLS specifically to SUPER_ADMIN & ENQUIRY_MANAGER
drop policy if exists "Admins manage enquiries" on public.enquiries;
create policy "Enquiry managers manage enquiries"
  on public.enquiries for all to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'ENQUIRY_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'ENQUIRY_MANAGER']));

-- ---------------------------------------------------------------------------
-- 6. Audit Logs (Sensitive Admin Actions)
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_email text not null,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs(entity_type, entity_id);

alter table public.audit_logs enable row level security;

drop policy if exists "Super admins read audit_logs" on public.audit_logs;
create policy "Super admins read audit_logs"
  on public.audit_logs for select to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN']));

drop policy if exists "Authenticated admins insert audit_logs" on public.audit_logs;
create policy "Authenticated admins insert audit_logs"
  on public.audit_logs for insert to authenticated
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 7. Backfill Normalized Translation Tables from Seeded Data
-- ---------------------------------------------------------------------------
insert into public.destination_translations (
  destination_id, locale, name, tagline, summary, description, highlights, sightseeing, activities, best_time, travel_tips, region, seo_title, seo_description
)
select id, 'en', name_en, tagline_en, summary_en, description_en, highlights_en, sightseeing_en, activities_en, best_time_en, travel_tips_en, region_en, seo_title_en, seo_description_en
from public.destinations
on conflict (destination_id, locale) do nothing;

insert into public.destination_translations (
  destination_id, locale, name, tagline, summary, description, highlights, sightseeing, activities, best_time, travel_tips, region, seo_title, seo_description
)
select id, 'hi', name_hi, tagline_hi, summary_hi, description_hi, highlights_hi, sightseeing_hi, activities_hi, best_time_hi, travel_tips_hi, region_hi, seo_title_hi, seo_description_hi
from public.destinations
on conflict (destination_id, locale) do nothing;

insert into public.package_translations (
  package_id, locale, title, short_description, description, duration_label, highlights, accommodation, transportation, inclusions, exclusions, price_label, price_note, seo_title, seo_description
)
select id, 'en', title_en, short_description_en, description_en, duration_label_en, highlights_en, accommodation_en, transportation_en, inclusions_en, exclusions_en, price_label_en, price_note_en, seo_title_en, seo_description_en
from public.tour_packages
on conflict (package_id, locale) do nothing;

insert into public.package_translations (
  package_id, locale, title, short_description, description, duration_label, highlights, accommodation, transportation, inclusions, exclusions, price_label, price_note, seo_title, seo_description
)
select id, 'hi', title_hi, short_description_hi, description_hi, duration_label_hi, highlights_hi, accommodation_hi, transportation_hi, inclusions_hi, exclusions_hi, price_label_hi, price_note_hi, seo_title_hi, seo_description_hi
from public.tour_packages
on conflict (package_id, locale) do nothing;

insert into public.package_itinerary_translations (
  itinerary_id, locale, title, description, activities, meals, stay, transportation
)
select id, 'en', title_en, description_en, activities_en, meals_en, stay_en, transportation_en
from public.package_itineraries
on conflict (itinerary_id, locale) do nothing;

insert into public.package_itinerary_translations (
  itinerary_id, locale, title, description, activities, meals, stay, transportation
)
select id, 'hi', title_hi, description_hi, activities_hi, meals_hi, stay_hi, transportation_hi
from public.package_itineraries
on conflict (itinerary_id, locale) do nothing;

insert into public.website_content (page_key, content_key, last_reviewed_at, sort_order, status)
select page_key, block_key, last_reviewed_at, sort_order, status
from public.cms_blocks
on conflict (page_key, content_key) do nothing;

insert into public.website_content_translations (
  website_content_id, locale, eyebrow, title, body, bullets
)
select wc.id, 'en', cb.eyebrow_en, cb.title_en, cb.body_en, cb.bullets_en
from public.cms_blocks cb
join public.website_content wc on wc.page_key = cb.page_key and wc.content_key = cb.block_key
on conflict (website_content_id, locale) do nothing;

insert into public.website_content_translations (
  website_content_id, locale, eyebrow, title, body, bullets
)
select wc.id, 'hi', cb.eyebrow_hi, cb.title_hi, cb.body_hi, cb.bullets_hi
from public.cms_blocks cb
join public.website_content wc on wc.page_key = cb.page_key and wc.content_key = cb.block_key
on conflict (website_content_id, locale) do nothing;
