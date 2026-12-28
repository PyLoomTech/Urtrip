# UrTrip Admin CMS & Staff Training Guide

Welcome to the **UrTrip CMS Administration Portal** (`https://www.yourdomain.com/admin/login`). This guide is written for non-technical UrTrip travel staff to manage packages, destinations, Hindi translations, images, website content, and customer quotation enquiries safely without touching source code.

---

## 1. Staff Roles & Access Permissions

Public registration is disabled. Only a **SUPER_ADMIN** can create or deactivate staff accounts under **Settings & Admins** (`/admin/settings`).

| Role | What Staff Can Do |
| --- | --- |
| **SUPER_ADMIN** | Full access across packages, itineraries, destinations, gallery, website content, customer enquiries, global site settings, and admin user provisioning + security audit logs |
| **CONTENT_MANAGER** | Create, edit, duplicate, publish/unpublish, and delete packages, itineraries, destinations, gallery media, homepage copy, testimonials, and FAQs. Cannot read customer enquiries or manage admin accounts |
| **ENQUIRY_MANAGER** | View customer enquiries, update quotation workflow statuses, add private internal notes, and export CSV reports. Cannot modify website pages or packages |

> **Idle Session Security:** Admin sessions automatically lock after **30 minutes** of inactivity. Simply sign in again to resume.

---

## 2. How to Log Into the Admin Dashboard

1. Open `/admin/login` (or click **Admin Portal** in the website footer).
2. Enter your provisioned **Admin Email** and **Password**.
3. If your account is a `SUPER_ADMIN` with TOTP MFA enabled, enter the 6-digit authenticator code when prompted.
4. Click **Sign In to Admin CMS**. You will land on **Dashboard** (`/admin/dashboard`).
5. Always click **Logout** in the top-right bar when leaving a shared computer.
6. Use **Forgot password?** on the login page if you need a recovery link sent to your provisioned staff email.

---

## 3. Package Management Guide (`/admin/packages`)

### How to Add a New Tour Package
1. Click **Tour Packages** in the left sidebar.
2. Click **Create Tour Package** (or **New Package**).
3. Fill in both **English** and **Hindi** fields:
   - **Title (EN / HI)**, **URL Slug** (lowercase letters, numbers, hyphens, e.g. `janakpur-mithila-tour`), **Category**, and **Travel Type**.
   - **Nights / Days** and readable **Duration Labels (EN / HI)** (or toggle custom duration).
   - **Short Description** & **Full Description (EN / HI)**.
   - Select associated **Destinations** (Kathmandu, Pokhara, etc.).
   - Enter **Highlights**, **Accommodation Options**, **Transportation Details**, **Inclusions**, and **Exclusions** (EN & HI).
4. Set **Status** to `Draft` while editing, then click **Preview** (eye icon) to review before publishing.

### How to Change an Existing Package Price or Pricing Mode
1. Find the package using **Search Packages** and click **Edit**.
2. Scroll to the **Pricing & Quotation** settings:
   - **Pricing Display Mode:** Choose one of:
     - `Request Quote` / `Quote Only` / `Contact for Price` / `Placeholder`: Hides numeric amounts and shows your **Price Label (EN / HI)** (for custom quotations).
     - `Starting From`: Displays `Approved Starting Price: INR ...` on cards and package pages.
     - `Fixed Price`: Displays the exact approved amount without "Starting from".
   - **Currency:** Choose `INR` or `NPR`.
   - **Starting Price:** Enter a whole number only when an approved price is configured.
   - **Show Numeric Price publicly:** Check **only** when the price has been verified and approved by UrTrip management.
   - **Price Note (EN / HI):** Add transparent terms (e.g., hotel category, exclusions, seasonal conditions).
3. Save your changes. Public pages update automatically within seconds.

> **Important Rule:** Changing a published package's **Slug** automatically saves a `301` redirect in `slug_redirects` so existing bookmarks and Google links never break.

### How to Change Package Cover or Gallery Images
1. Open the package via **Edit**.
2. On **Cover Image**, click **Upload Image** (powered by `MediaUploadField`, accepting verified `JPEG`, `PNG`, `WebP`, or `AVIF` files up to `10 MB`) or select/paste an approved `/images/...` or HTTPS image URL.
3. Add or remove images in **Additional Gallery Images**, enter descriptive **Alt Text (EN / HI)** for accessibility and SEO, then save.

### How to Publish, Unpublish, Duplicate, Archive, or Delete Packages
- **Publish:** Click **Publish** on any `Draft` or `Unpublished` row to make the package visible on `/en/packages`, `/hi/packages`, and `/sitemap.xml`.
- **Unpublish:** Click **Unpublish** on a live package to hide it immediately from public visitors (visitors visiting the old URL will receive HTTP `404` while your edits stay safely preserved in the CMS).
- **Duplicate:** Click the **Duplicate** icon to clone any package into a new `Draft` copy without modifying the original.
- **Archive / Delete:** Click the **Archive** icon to retire seasonal packages safely without losing historical records, or the red **Trash / Delete** icon with confirmation to remove unwanted drafts.

---

## 4. How to Update & Reorder Itineraries (`/admin/itineraries`)

1. Click **Itineraries** in the left sidebar.
2. Choose the tour package from **Select Tour Package**.
3. **Add a Day:** Click **Add Itinerary Day**, enter **Day Number**, **Title (EN / HI)**, **Description (EN / HI)**, **Activities**, **Stay**, **Meals**, and **Transportation**, then save.
4. **Edit a Day:** Click **Edit** on any day card and save your updates.
5. **Reorder Days:** Click the **Move Up** (`↑`) or **Move Down** (`↓`) arrows on any day card; day numbers resequence cleanly without conflicts.
6. **Copy from Another Package:** Use **Duplicate Itinerary From** + **Copy** to reuse an existing multi-day itinerary onto a newly created package.

---

## 5. Destination Management Guide (`/admin/destinations`)

### How to Add or Update a Destination
1. Click **Destinations** in the sidebar and click **New Destination** (or **Edit** on Kathmandu, Pokhara, Muktinath, Chitwan, Lumbini, or Janakpur).
2. Complete English and Hindi fields: **Name**, **Region**, **Tagline**, **Summary**, **Full Description**, **Highlights**, **Sightseeing**, **Activities**, **Best Time to Visit**, and **Travel Tips**.
3. Upload or choose a **Cover Image** (`JPEG`, `PNG`, `WebP`, `AVIF` <= `10 MB`).
4. Optional SEO fields: Customize **SEO Title (EN / HI)** and **SEO Description (EN / HI)** for Google search snippets.
5. Set **Status** to `Published` (or `Draft`/`Unpublished`) and save.

---

## 6. Gallery Management (`/admin/gallery`)

### How to Update, Categorize, or Delete Gallery Media
1. Click **Gallery** in the sidebar (`/admin/gallery`).
2. To add a new photo, upload via `MediaUploadField` (`10 MB` max; server validates genuine image binary signatures and stores under a safe UUID path in Supabase `urtrip-media` bucket) or attach a verified `https://` video link.
3. Choose **Category** (`destinations`, `temples`, `mountains`, `wildlife`, `culture`, `videos`, `general`), link an optional destination or package, and add **Title & Caption (EN / HI)**.
4. Toggle **Published / Unpublished** or click **Delete** to remove outdated items from `/en/gallery` and `/hi/gallery`.

---

## 7. Hindi Translation & Website Content (`/admin/content`)

### How UrTrip Bilingual Content Works
Every package, destination, itinerary day, homepage section, testimonial, FAQ, and policy block contains matching **English (`_en`)** and **Hindi (`_hi`)** fields so switching between `/en/...` and `/hi/...` updates every page section—not just menus.

### How to Edit Homepage Sections, FAQs, Testimonials & Hindi Copy
1. Open **Website Content** (`/admin/content`).
2. Use the sections/tabs to edit:
   - **Homepage Sections:** Hero headline, subtitle, CTA labels, **Why Choose UrTrip?**, and **India-to-Nepal Travel Assistance** in both English and Hindi.
   - **Content Blocks:** About Us, Travel Guide advice (Visa/Entry documents, Currency, Veg/Jain dining, Weather, Border crossings), Privacy Policy, Terms & Conditions, and Service Partner Disclosures.
   - **Testimonials:** Click **Add Testimonial** or edit existing stories (uncheck placeholder/sample flags once verified real reviews are added).
   - **FAQs:** Click **Add FAQ**, choose a category (`visa_entry`, `currency_sim`, `packages`, `custom_trips`, `transport`, `general`), and enter clear English and Hindi questions and answers.
3. Save changes—updated English and Hindi text appears immediately on public routes.

---

## 8. Customer Enquiry Management Guide (`/admin/enquiries`)

### How to Review Enquiries, Update Statuses & Add Notes
1. Open **Enquiries** (`/admin/enquiries`)—accessible to `ENQUIRY_MANAGER` and `SUPER_ADMIN`.
2. Filter leads by **Search** (customer name, WhatsApp, or Indian departure city), **Status**, **Destination**, **From Date**, or **To Date**.
3. Click an enquiry row to view complete details: customer WhatsApp, preferred package/destination, travel date, traveller count, INR budget estimate, additional meal/hotel notes, and email notification delivery state.
4. Update **Status** across the quotation lifecycle:
   - `New` → `Contacted` → `Quotation Prepared` → `Converted` / `Closed`
5. Add staff progress comments in **Add Internal Note (Private — Never Visible Publicly)** and save. Internal notes stay strictly inside the admin CRM.

### How to Export Enquiries (CSV)
1. Apply any date range, status, or destination filter at the top of `/admin/enquiries`.
2. Click **Export CSV** in the top-right corner of the Enquiries header to download the filtered spreadsheet for CRM/reporting use.

---

## 9. Global Contact Details & Staff Provisioning (`/admin/settings`)

- Replace placeholder phone number, WhatsApp number, email, office address, business hours, and social links under **Site Settings**, then click **Save Site Settings** (`CONTENT_MANAGER` or `SUPER_ADMIN`).
- **SUPER_ADMIN only:** Scroll to **Administrator Accounts** to provision new staff (`CONTENT_MANAGER`, `ENQUIRY_MANAGER`, or `SUPER_ADMIN`) with strong passwords, deactivate departing staff accounts (`is_active = false`), and review the **Audit Logs** table.
