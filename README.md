# UrTrip — Your Trip. Your Way. Explore Nepal.

An enquiry-driven Nepal travel and tourism platform tailored for Indian tourists travelling to Nepal, built with **Next.js 16 (App Router)**, **React 19**, **TypeScript (strict mode)**, **Tailwind CSS v4**, **Supabase** (PostgreSQL, Auth, Storage), **Zod**, **React Hook Form**, and **Resend**.

> **Important Business Rule:** UrTrip is **not** an online booking or payment platform. Visitors browse bilingual English (`en`) and Hindi (`hi`) Nepal destinations, tour packages, itineraries, and travel guidance, then submit travel enquiries or contact UrTrip directly via WhatsApp, phone, or email for customized quotations.

---

## Tech Stack

- **Framework:** Next.js 16.5 (App Router, Turbopack)
- **Language:** TypeScript (strict mode)
- **Styling & Icons:** Tailwind CSS v4 + Lucide React
- **Validation & Forms:** Zod (`jitless` CSP-safe mode) + React Hook Form
- **Backend & Storage:** Supabase PostgreSQL (role-based RLS), Supabase Auth (Admin only), Supabase Storage (`urtrip-media`)
- **Transactional Email:** Resend
- **Testing & Quality:** Vitest, React Testing Library, Playwright (Chromium, Chrome, Edge, Firefox, WebKit, Mobile, Tablet), Lighthouse
- **Deployment Target:** Vercel (Serverless Mumbai `bom1`) + GitHub

---

## Brand & Design System

- **Forest Green:** `#174B3A`
- **White:** `#FFFFFF`
- **Golden Yellow:** `#D6AD45` (accessible text variants `#85620A` on white and `#F0D57A` on dark surfaces)
- **Typography:** `Plus Jakarta Sans` + `Noto Sans Devanagari` (for English and Hindi UI)

Reusable UI primitives live in `src/components/ui/`: `Button`, `LinkButton`, `Input`, `Select`, `Textarea`, `Card`, `SectionHeading`, `Badge`, `Modal`, `Dropdown`, `ConfirmDialog`, `LoadingIndicator`, `ErrorMessage`, `EmptyState`, `SkeletonCard`, `Breadcrumbs`, and `BrandMark`.

---

## Folder Architecture

```text
src/
├── app/
│   ├── [locale]/                 # Bilingual public routes (/en, /hi)
│   │   ├── about/
│   │   ├── contact/
│   │   ├── destinations/[slug]/
│   │   ├── gallery/
│   │   ├── packages/[slug]/
│   │   ├── privacy-policy/
│   │   ├── service-partners/
│   │   ├── terms/
│   │   ├── tours-from/[city]/    # India departure city SEO landing pages
│   │   └── travel-guide/
│   ├── admin/                    # Protected CMS admin portal (/admin/*)
│   │   ├── login/
│   │   └── (protected)/
│   │       ├── content/
│   │       ├── dashboard/
│   │       ├── destinations/
│   │       ├── enquiries/
│   │       ├── gallery/
│   │       ├── itineraries/
│   │       ├── packages/
│   │       └── settings/
│   ├── api/
│   │   ├── admin/                # Authenticated RBAC CMS & enquiry APIs
│   │   ├── auth/                 # login, logout, recover
│   │   ├── enquiries/            # Public quotation enquiry intake
│   │   ├── health/               # Service & DB health check
│   │   └── public/               # Public catalog endpoints
│   ├── robots.ts                 # Dynamic robots.txt
│   └── sitemap.ts                # Multilingual XML sitemap
├── components/                   # Reusable UI, forms, showcase, and admin managers
├── data/                         # Fallback catalog & departure guides
├── hooks/                        # Client hooks (useDisclosure, useLocaleSwitch)
├── lib/                          # env, i18n, pricing, rbac, security/, seo/, supabase/, validation/
├── messages/                     # English (en.json) & Hindi (hi.json) UI dictionaries
├── services/                     # Data, CMS, audit, enquiry & auth services
├── types/                        # Shared TypeScript definitions
└── proxy.ts                      # Locale root redirection & admin header rules
scripts/
└── verify-production.mjs         # Automated post-deployment HTTP/SEO/CSRF smoke test
supabase/
└── migrations/                   # Ordered PostgreSQL schema, RLS, and seed SQL (0001–0007)
tests/                            # Vitest unit/RTL/integration + Playwright E2E specs
docs/                             # Operations, deployment, DB, security & staff guides
```

---

## Documentation Index

| Guide | Audience | Contents |
| --- | --- | --- |
| [Installation & Environment Guide](docs/INSTALLATION_AND_ENV.md) | Developers / DevOps | Prerequisites, local setup, and every public/server environment variable |
| [Database Architecture Guide](docs/DATABASE_ARCHITECTURE.md) | Backend / DB Engineers | Schema tables, ordered migrations (`0001`–`0007`), RLS policies, and Storage bucket |
| [Deployment & SEO Guide](docs/DEPLOYMENT_AND_SEO.md) | DevOps / Release | GitHub, Supabase, Resend, Vercel production/preview setup, DNS/SSL, GA4, GSC & verification |
| [Admin User & Staff Training Guide](docs/ADMIN_USER_GUIDE.md) | UrTrip Staff / CMS Users | Step-by-step guide for login, packages, pricing, itineraries, images, Hindi translations & enquiries |
| [Security Operations & Backup Runbook](docs/SECURITY_OPERATIONS.md) | Security / DevOps | PostgreSQL + `urtrip-media` backups, quarterly restore drills, incident response, SPF/DKIM/DMARC & MFA |

---

## Available Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Build production bundle
- `npm run start` — Serve production build
- `npm run lint` — Run ESLint checks
- `npm run typecheck` — Run strict TypeScript check (`tsc --noEmit`)
- `npm test` — Run Vitest unit, React Testing Library, SEO, security, and mocked integration tests (`50` tests)
- `npm run test:e2e` — Run Playwright cross-browser and responsive device E2E tests (`7` projects)
- `npm run verify:prod -- https://your-domain.com` — Run automated post-deployment smoke verification

---

## Running with Docker Compose

Build and run the standalone production container on port `3000`:

```bash
docker compose up --build -d
```

For hot-reloading development in Docker (`web-dev` profile):

```bash
docker compose --profile dev up web-dev
```

Verify container health at [http://localhost:3000/api/health](http://localhost:3000/api/health). See [Installation & Environment Guide](docs/INSTALLATION_AND_ENV.md) for passing `NEXT_PUBLIC_*` build arguments and `.env.local` runtime variables.
