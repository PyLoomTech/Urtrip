# Database Architecture & Migration Guide

UrTrip uses **Supabase PostgreSQL** with strict **Row-Level Security (RLS)**, dedicated administrator **RBAC** roles, multilingual translation tables, and a **Supabase Storage** bucket (`urtrip-media`) for CMS-uploaded photos and videos.

---

## 1. Ordered SQL Migrations

Run every migration in `supabase/migrations/` in exact sequence:

| Order | File | Purpose |
| --- | --- | --- |
| 1 | `0001_initial_schema.sql` | Core tables (`admin_users`, `site_settings`, `homepage_sections`, `destinations`, `tour_packages`, `package_itineraries`, `gallery_items`, `faqs`, `enquiries`) and `set_updated_at()` triggers |
| 2 | `0002_rls_and_storage.sql` | Enables RLS across core tables, creates `urtrip-media` public-read Storage bucket (`10 MB` limit, JPEG/PNG/WebP/AVIF/MP4) |
| 3 | `0003_seed_data.sql` | Approved initial seed records (`6` destinations: Kathmandu, Pokhara, Muktinath, Chitwan, Lumbini, Janakpur; `8` tour packages; FAQs; settings; homepage sections). Contains zero customer enquiries |
| 4 | `0004_public_cms_extensions.sql` | Adds `testimonials`, `cms_blocks`, and bilingual `site_settings` fields |
| 5 | `0005_cms_full_schema.sql` | Adds RBAC `profiles` (`SUPER_ADMIN`, `CONTENT_MANAGER`, `ENQUIRY_MANAGER`), normalized translation tables, `website_content`, `enquiry_notes`, `audit_logs`, and `get_admin_role()` / `has_admin_role()` |
| 6 | `0006_seo_slug_redirects.sql` | Adds `slug_redirects` table for HTTP `301`/`308` redirects when package or destination slugs change |
| 7 | `0007_security_hardening.sql` | Restricts CMS/Storage RLS policies strictly to `SUPER_ADMIN` and `CONTENT_MANAGER`, adds `rate_limits` table and `public.check_rate_limit()` atomic RPC (`service_role` only) |

---

## 2. Tables Overview

### Public Catalog & Content Tables
- `destinations` & `destination_translations`: Published Nepal destinations with bilingual headings, tips, best time, SEO metadata, and `status` (`draft | published | unpublished | archived`).
- `tour_packages` & `package_translations`: Tour packages with `nights`/`days`, `pricing_mode` (`fixed_price | starting_from | request_quote | contact_for_price | quote_only | placeholder`), `currency` (`INR | NPR`), `show_price`, `destination_slugs[]`, inclusions/exclusions, and `status`.
- `package_itineraries` & `package_itinerary_translations`: Day-by-day itinerary items ordered by `(package_id, day_number)` with unique constraints handled safely during reordering.
- `gallery_items`: Categorized photos/videos (`destinations`, `temples`, `mountains`, `wildlife`, `culture`, `videos`, `general`).
- `homepage_sections`, `cms_blocks`, `website_content`, `website_content_translations`, `faqs`, `testimonials`, `site_settings`, `slug_redirects`.

### Customer Enquiry & Admin Operations Tables
- `enquiries`: Customer quotation leads (`full_name`, `whatsapp_number`, `travelling_from`, `preferred_destination`, `travel_date`, `number_of_travellers`, `estimated_budget_inr`, `additional_requirements`, `package_slug`, `locale`, `source_page`, `enquiry_status`, `email_status`, `email_error`).
- `enquiry_notes`: Private internal staff notes linked to `enquiries.id` (never readable publicly).
- `profiles`: Authoritative administrator roles (`SUPER_ADMIN`, `CONTENT_MANAGER`, `ENQUIRY_MANAGER`) and `is_active` status keyed to `auth.users.id`.
- `audit_logs`: Immutable administrative action audit trail (`actor_user_id`, `actor_role`, `action`, `entity_type`, `entity_id`, `summary`, `metadata`).
- `rate_limits`: Shared rate-limiting counters managed exclusively via `public.check_rate_limit()`.

---

## 3. Role-Based RLS Enforcement

| Resource / Table | `anon` (Public Visitor) | `ENQUIRY_MANAGER` | `CONTENT_MANAGER` | `SUPER_ADMIN` |
| --- | --- | --- | --- | --- |
| `tour_packages`, `destinations`, `package_itineraries`, `gallery_items`, `faqs`, `testimonials`, `cms_blocks`, `homepage_sections` | **SELECT** only where `status = 'published'` | Read published only | **ALL** (Create/Edit/Publish/Archive/Delete) | **ALL** |
| `storage.objects` (`urtrip-media`) | **SELECT** public media URLs | **SELECT** only | **INSERT / UPDATE / DELETE** | **INSERT / UPDATE / DELETE** |
| `site_settings` | **SELECT** public contact & branding | **SELECT** only | **ALL** (content/contact) | **ALL** |
| `enquiries` & `enquiry_notes` | **INSERT** via `/api/enquiries` service role only (`0` direct `anon` SELECT/UPDATE/DELETE) | **SELECT & UPDATE** statuses + internal notes | Denied (`403`) | **ALL** |
| `profiles`, `audit_logs` | Denied (`401`) | Denied (`403`) | Denied (`403`) | **ALL** (Provision / disable admins, change roles) |
| `rate_limits` | Denied | Denied | Denied | Service role RPC only (`public.check_rate_limit`) |
