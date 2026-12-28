-- UrTrip Phase 1: Initial Database Schema
-- Authoritative PostgreSQL schema for Supabase (bilingual EN/HI CMS + Enquiries)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enumerated types
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.content_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.pricing_display_mode as enum ('quote_only', 'starting_from', 'placeholder');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.package_availability as enum ('available', 'seasonal', 'on_request', 'unavailable');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.media_kind as enum ('image', 'video');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.enquiry_workflow_status as enum ('new', 'contacted', 'quoted', 'closed', 'archived');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.email_delivery_status as enum ('pending', 'sent', 'failed', 'skipped');
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Updated-at trigger function
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Authorized Admin Users (linked to Supabase Auth)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'admin' check (role in ('super_admin', 'admin', 'editor')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_admin_users_updated_at on public.admin_users;
create trigger trg_admin_users_updated_at
before update on public.admin_users
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. Global Site Settings (singleton row: id = 1)
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'UrTrip',
  tagline_en text not null,
  tagline_hi text not null,
  contact_phone text not null,
  whatsapp_number text not null,
  whatsapp_prefill_en text not null,
  whatsapp_prefill_hi text not null,
  contact_email text not null,
  office_address_en text not null,
  office_address_hi text not null,
  business_hours_en text not null,
  business_hours_hi text not null,
  facebook_url text,
  instagram_url text,
  youtube_url text,
  logo_url text,
  is_temporary_branding boolean not null default true,
  footer_note_en text not null,
  footer_note_hi text not null,
  about_summary_en text not null,
  about_summary_hi text not null,
  travel_guide_intro_en text not null,
  travel_guide_intro_hi text not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
before update on public.site_settings
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Homepage Sections (CMS-driven bilingual blocks)
-- ---------------------------------------------------------------------------
create table if not exists public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique,
  eyebrow_en text,
  eyebrow_hi text,
  title_en text not null,
  title_hi text not null,
  subtitle_en text,
  subtitle_hi text,
  body_en text,
  body_hi text,
  cta_label_en text,
  cta_label_hi text,
  cta_href text,
  image_url text,
  extra_json jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_homepage_sections_updated_at on public.homepage_sections;
create trigger trg_homepage_sections_updated_at
before update on public.homepage_sections
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Destinations
-- ---------------------------------------------------------------------------
create table if not exists public.destinations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_hi text not null,
  tagline_en text not null,
  tagline_hi text not null,
  summary_en text not null,
  summary_hi text not null,
  description_en text not null,
  description_hi text not null,
  highlights_en jsonb not null default '[]'::jsonb,
  highlights_hi jsonb not null default '[]'::jsonb,
  best_time_en text not null,
  best_time_hi text not null,
  travel_tips_en text not null,
  travel_tips_hi text not null,
  region_en text not null,
  region_hi text not null,
  cover_image_url text,
  gallery_images jsonb not null default '[]'::jsonb,
  seo_title_en text,
  seo_title_hi text,
  seo_description_en text,
  seo_description_hi text,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_destinations_status_sort on public.destinations(status, sort_order);

drop trigger if exists trg_destinations_updated_at on public.destinations;
create trigger trg_destinations_updated_at
before update on public.destinations
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Tour Packages
-- ---------------------------------------------------------------------------
create table if not exists public.tour_packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_en text not null,
  title_hi text not null,
  short_description_en text not null,
  short_description_hi text not null,
  description_en text not null,
  description_hi text not null,
  nights integer check (nights is null or nights >= 0),
  days integer check (days is null or days >= 1),
  is_custom_duration boolean not null default false,
  duration_label_en text not null,
  duration_label_hi text not null,
  destination_slugs jsonb not null default '[]'::jsonb,
  cover_image_url text,
  gallery_images jsonb not null default '[]'::jsonb,
  accommodation_en jsonb not null default '[]'::jsonb,
  accommodation_hi jsonb not null default '[]'::jsonb,
  transportation_en text not null,
  transportation_hi text not null,
  inclusions_en jsonb not null default '[]'::jsonb,
  inclusions_hi jsonb not null default '[]'::jsonb,
  exclusions_en jsonb not null default '[]'::jsonb,
  exclusions_hi jsonb not null default '[]'::jsonb,
  pricing_mode public.pricing_display_mode not null default 'placeholder',
  starting_price_inr integer check (starting_price_inr is null or starting_price_inr >= 0),
  price_label_en text not null,
  price_label_hi text not null,
  price_note_en text not null,
  price_note_hi text not null,
  show_price boolean not null default false,
  availability_status public.package_availability not null default 'on_request',
  seo_title_en text,
  seo_title_hi text,
  seo_description_en text,
  seo_description_hi text,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tour_packages_status_sort on public.tour_packages(status, sort_order);

drop trigger if exists trg_tour_packages_updated_at on public.tour_packages;
create trigger trg_tour_packages_updated_at
before update on public.tour_packages
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 6. Package Itineraries (day-wise bilingual breakdown)
-- ---------------------------------------------------------------------------
create table if not exists public.package_itineraries (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.tour_packages(id) on delete cascade,
  day_number integer not null check (day_number >= 1),
  title_en text not null,
  title_hi text not null,
  description_en text not null,
  description_hi text not null,
  stay_en text,
  stay_hi text,
  meals_en text,
  meals_hi text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (package_id, day_number)
);

create index if not exists idx_package_itineraries_pkg on public.package_itineraries(package_id, day_number);

drop trigger if exists trg_package_itineraries_updated_at on public.package_itineraries;
create trigger trg_package_itineraries_updated_at
before update on public.package_itineraries
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. Gallery Items (Images & Videos)
-- ---------------------------------------------------------------------------
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_hi text not null,
  caption_en text,
  caption_hi text,
  media_type public.media_kind not null default 'image',
  media_url text not null,
  thumbnail_url text,
  destination_slug text,
  package_slug text,
  sort_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_gallery_items_status_sort on public.gallery_items(status, sort_order);

drop trigger if exists trg_gallery_items_updated_at on public.gallery_items;
create trigger trg_gallery_items_updated_at
before update on public.gallery_items
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. FAQs (Travel Guide & Package Questions)
-- ---------------------------------------------------------------------------
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'general' check (
    category in ('general', 'visa_entry', 'currency_sim', 'packages', 'custom_trips', 'transport')
  ),
  question_en text not null,
  question_hi text not null,
  answer_en text not null,
  answer_hi text not null,
  sort_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_faqs_status_sort on public.faqs(status, category, sort_order);

drop trigger if exists trg_faqs_updated_at on public.faqs;
create trigger trg_faqs_updated_at
before update on public.faqs
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 9. Customer Enquiries (Lead Capture — NOT online booking)
-- ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  whatsapp_number text not null,
  travelling_from text not null,
  preferred_destination text not null,
  travel_date date,
  number_of_travellers integer not null check (number_of_travellers >= 1 and number_of_travellers <= 200),
  estimated_budget_inr integer check (estimated_budget_inr is null or estimated_budget_inr >= 0),
  additional_requirements text,
  package_slug text,
  locale text not null default 'en' check (locale in ('en', 'hi')),
  source_page text,
  enquiry_status public.enquiry_workflow_status not null default 'new',
  email_status public.email_delivery_status not null default 'pending',
  email_error text,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_enquiries_created_at on public.enquiries(created_at desc);
create index if not exists idx_enquiries_status on public.enquiries(enquiry_status);

drop trigger if exists trg_enquiries_updated_at on public.enquiries;
create trigger trg_enquiries_updated_at
before update on public.enquiries
for each row execute function public.set_updated_at();
