# Deployment, Domain & SEO Operations Guide

This guide covers end-to-end production release on **GitHub + Supabase + Resend + Vercel**, custom domain DNS/SSL setup, analytics/Search Console activation, and post-deploy verification.

---

## 1. Pre-Deployment Checklist

Before deploying, confirm:
- [ ] All local checks pass (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`).
- [ ] Dedicated **Production** Supabase project exists (isolated from development/staging data).
- [ ] Migrations `0001_initial_schema.sql` through `0007_security_hardening.sql` have been applied to Production Supabase.
- [ ] Only approved catalog seed data (`0003_seed_data.sql`) exists in Production—**zero** development test enquiries copied.
- [ ] `ENQUIRY_NOTIFICATION_FROM` sending domain has verified **SPF**, **DKIM**, and **DMARC** records in Resend (see [Security Operations Runbook](SECURITY_OPERATIONS.md)).

---

## 2. GitHub & Vercel Configuration

1. **Create & Push Repository to GitHub**
   ```bash
   git add .
   git commit -m "Release UrTrip production build"
   git remote add origin https://github.com/<your-org>/urtrip.git
   git branch -M main
   git push -u origin main
   ```
   Enable branch protection on `main` (require pull request checks before merge).

2. **Create Vercel Project**
   - Import the GitHub repository in **Vercel Dashboard → Add New Project**.
   - Framework Preset: **Next.js** (reads [`vercel.json`](../vercel.json) targeting `bom1` Mumbai region).
   - Build Command: `npm run build` | Install Command: `npm ci`.

3. **Configure Vercel Environment Variables Separately**
   - **Production Scope:** Set Production `NEXT_PUBLIC_SITE_URL` (`https://www.yourdomain.com`), Production Supabase keys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`), Production `RESEND_API_KEY`, `ENQUIRY_NOTIFICATION_TO`, `ENQUIRY_NOTIFICATION_FROM`, and optional `NEXT_PUBLIC_GA_MEASUREMENT_ID` / `NEXT_PUBLIC_GSC_VERIFICATION`.
   - **Preview Scope:** Point only to **Staging** Supabase & test email credentials; never attach production secrets to Preview deployments.
   - **Deployment Protection:** Under **Vercel → Project Settings → Deployment Protection**, keep **Vercel Authentication** enabled on Preview deployments so unapproved staging builds are never indexed or publicly exposed.

---

## 3. Initial Production Admin Provisioning

1. Open **Production Supabase Dashboard → Authentication → Providers** and keep **Allow new users to sign up** disabled.
2. Enable **TOTP Multi-Factor Authentication (MFA)** under **Authentication → Multi-Factor Authentication**.
3. Under **Authentication → Users → Add User**, create your first `SUPER_ADMIN` staff account with a strong password (`12+` characters, upper/lower/number/symbol) and confirmed email.
4. Execute in Supabase **SQL Editor** (substituting the real UUID and email):
   ```sql
   insert into public.profiles (user_id, email, full_name, role, is_active)
   values (
     '<auth-user-uuid>',
     'founder@yourdomain.com',
     'UrTrip Principal Admin',
     'SUPER_ADMIN',
     true
   );
   ```
5. Sign in at `https://www.yourdomain.com/admin/login`, immediately replace placeholder phone/WhatsApp/address details in **Settings & Admins**, and enroll TOTP MFA. Provision `CONTENT_MANAGER` and `ENQUIRY_MANAGER` staff via `/admin/settings` afterward.

---

## 4. Custom Domain, HTTPS, DNS & SEO

1. **Custom Domain & Canonical Redirects:**
   - Add both `yourdomain.com` and `www.yourdomain.com` in **Vercel → Settings → Domains**.
   - Set one canonical primary domain (matching `NEXT_PUBLIC_SITE_URL`, e.g. `https://www.yourdomain.com`) and configure the apex/alternate host to `308 Permanent Redirect` to the canonical host.
   - Vercel automatically issues Let's Encrypt **TLS/SSL certificates** and enforces HTTPS. Because `NEXT_PUBLIC_SITE_URL` starts with `https://`, `next.config.ts` automatically activates both `Strict-Transport-Security` (HSTS) and CSP `upgrade-insecure-requests`.

2. **Sitemap & Robots Verification:**
   - `https://www.yourdomain.com/robots.txt` automatically allows crawling of public pages while disallowing `/admin` and `/api`.
   - `https://www.yourdomain.com/sitemap.xml` dynamically lists all published destinations, published tour packages, static pages, and India departure guides across `/en/*` and `/hi/*` with `hreflang` (`en-IN`, `hi-IN`, `x-default`).

3. **Google Analytics & Google Search Console:**
   - Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` (`G-...`) in Vercel Production env vars and redeploy. Verify consent-aware tracking without PII capture (`tests/seo.test.ts`).
   - Add domain property in **Google Search Console**, set `NEXT_PUBLIC_GSC_VERIFICATION` meta token (or DNS TXT verification), and submit `https://www.yourdomain.com/sitemap.xml`.

---

## 5. Post-Deployment Verification (Mandatory Before Go-Live)

Run the automated smoke script against your live URL:
```bash
npm run verify:prod -- https://www.yourdomain.com
```
Then verify manually in a clean browser session:
1. Check `/api/health` returns `{ "status": "ok", "supabaseConfigured": true, "databaseConnected": true, "emailConfigured": true }`.
2. Browse all 7 main pages, all 6 destinations, and all 8 packages in **English** and **Hindi** (`EN` <-> `हिंदी` switcher).
3. Submit a test customer enquiry on `/en/contact`, verify the row appears in `/admin/enquiries`, and confirm notification delivery in `ENQUIRY_NOTIFICATION_TO` (then archive/clean up your test entry).
4. Test WhatsApp button prefill URL (`https://wa.me/...`).
5. Sign in to `/admin/login`, create/unpublish/re-publish a draft test package, upload & delete a test image in Gallery, and confirm public cache invalidation (`revalidatePublicSite()`).
6. Inspect HTTP security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options: DENY`).
