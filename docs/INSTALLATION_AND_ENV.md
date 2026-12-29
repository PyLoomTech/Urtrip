# Installation & Environment Variable Guide

## 1. Local Installation

### Prerequisites
- **Node.js:** `22.x` or `24.x` (verified with Node `v24.19.0` and npm `11.17.0`)
- **Supabase Project:** Separate Staging/Dev and Production projects (never mix dev credentials or customer enquiries into production)
- **Resend Account:** With a verified sending domain for transactional team notifications

### Step-by-Step Setup

1. **Install dependencies**
   ```bash
   npm ci
   ```

2. **Create local environment configuration**
   Copy the template file:
   ```bash
   cp .env.example .env.local
   ```
   Fill in **development/staging** credentials in `.env.local`. Never commit `.env.local` or secret tokens to GitHub.

3. **Apply Supabase SQL migrations (`0001` through `0007`)**
   Execute the migration files in strict numerical order (`supabase/migrations/0001_initial_schema.sql` through `0007_security_hardening.sql`) inside your staging/dev Supabase SQL Editor or via `supabase db push`.

4. **Provision an initial `SUPER_ADMIN` user**
   Public administrator sign-up is disabled. Create the first admin in **Supabase Dashboard → Authentication → Users**, then insert their `user_id` into `public.profiles` with `role = 'SUPER_ADMIN'` and `is_active = true` (see [Deployment & SEO Guide](DEPLOYMENT_AND_SEO.md)).

5. **Run the development server & quality checks**
   ```bash
   npm run dev
   npm run typecheck
   npm run lint
   npm test
   ```

---

## 2. Environment Variable Reference

Validated at runtime by `src/lib/env.ts` (client-safe) and `src/lib/env.server.ts` (server-only, throws if imported in browser code).

### Public Variables (`NEXT_PUBLIC_*`)

| Variable | Required in Prod | Description & Example |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | **Yes** | Canonical HTTPS production URL without trailing slash (e.g. `https://www.urtrip.in`). Used for metadata canonicals, `hreflang`, `sitemap.xml`, `robots.txt`, CSP `upgrade-insecure-requests`, and CSRF origin verification. |
| `NEXT_PUBLIC_SUPABASE_URL` | **Yes** | Supabase Project URL (`https://<project-ref>.supabase.co`). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Yes** | Supabase public `anon` key. Safe for browser exposure because all tables enforce Row-Level Security (RLS). |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Optional | Google Analytics 4 Measurement ID (`G-XXXXXXXXXX`). When set, consent-gated GA4 scripts and CSP allowlists are enabled automatically. |
| `NEXT_PUBLIC_GSC_VERIFICATION` | Optional | Google Search Console HTML meta verification token rendered in `src/app/layout.tsx`. |

### Server-Only Secrets (NEVER prefix with `NEXT_PUBLIC_`)

| Variable | Required in Prod | Description & Safety Rules |
| --- | --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes** | Privileged key used exclusively in server-side API routes (`/api/enquiries`, `/api/admin/**`, `src/lib/supabase/admin.ts`). Bypasses RLS for server-side enquiry insertion and rate-limit RPC calls. Rotate immediately if exposed. |
| `RESEND_API_KEY` | **Yes** (for email) | Resend API key (`re_...`) used by `src/services/enquiry.service.ts` to alert the UrTrip team upon valid new enquiries. |
| `ENQUIRY_NOTIFICATION_TO` | **Yes** (for email) | Valid email address where UrTrip staff receive new customer enquiry notifications (e.g., `bookings@urtrip.in`). |
| `ENQUIRY_NOTIFICATION_FROM` | **Yes** (for email) | Verified Resend sender identity (e.g., `UrTrip Enquiries <enquiries@urtrip.in>`). Domain must have SPF, DKIM, and DMARC configured. |

---

## 3. Environment Separation Policy
- **Local Development:** Uses local `.env.local` pointing only to a development Supabase project (`http://localhost:3000`).
- **Vercel Preview:** Uses staging Supabase credentials and preview deployment protection.
- **Vercel Production:** Uses dedicated production Supabase credentials, verified production Resend domain, HTTPS `NEXT_PUBLIC_SITE_URL`, and `SUPER_ADMIN` TOTP MFA enforcement.

---

## 4. Running with Docker Compose

The repository includes `Dockerfile`, `.dockerignore`, and `docker-compose.yml` using Next.js `standalone` output (`NEXT_OUTPUT_STANDALONE=true`, enabled automatically inside Docker builds without affecting Vercel builds).

1. **Production Container (`web`)**
   ```bash
   docker compose up --build -d
   ```
   - Exposes `http://localhost:3000` (health check on `/api/health`).
   - Reads runtime variables from `.env.local` when present (ignored safely if absent so fallback data works immediately).
   - Export `NEXT_PUBLIC_*` variables in your shell or `.env` before building if baking Supabase/Analytics client configuration into the image.

2. **Development Container (`web-dev` profile)**
   ```bash
   docker compose --profile dev up web-dev
   ```
