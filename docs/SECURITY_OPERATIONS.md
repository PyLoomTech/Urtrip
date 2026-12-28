# UrTrip Security Operations, Backup & Incident Response Runbook

## 1. Backup & Recovery Strategy

> **Important:** A Supabase PostgreSQL database backup captures table rows (`tour_packages`, `destinations`, `package_itineraries`, `gallery_items` metadata, `cms_blocks`, `site_settings`, `enquiries`, `profiles`, `audit_logs`), **but does NOT automatically include binary files stored in the `urtrip-media` Supabase Storage bucket**. Both must be backed up separately.

### Backup Schedule & Retention
| Asset | Mechanism | Frequency | Retention |
| --- | --- | --- | --- |
| Supabase PostgreSQL Database | Supabase Automated Daily Backups + Point-in-Time Recovery (PITR on Pro) + weekly `pg_dump` export | Daily (automated) + Weekly encrypted off-site snapshot | 30 days daily / 90 days weekly |
| Supabase Storage (`urtrip-media`) | Scheduled `rclone` / Supabase Storage sync script to encrypted object storage (S3/R2) | Daily incremental sync | 90 days versioned |
| Application Source & Migrations | GitHub repository (`main` branch + protected tags) | On every commit / release | Indefinite |
| Environment Configuration | Encrypted password manager / Vercel Environment Variables | On every credential rotation | Current + previous rotated audit window |

### Restoration Procedure
1. **Database Restoration:**
   - Provision clean staging/target database or trigger Supabase PITR restore to the timestamp immediately preceding the incident.
   - Verify migrations `0001_initial_schema.sql` through `0007_security_hardening.sql` are intact (`supabase migration list`).
   - Run verification queries checking row counts for `destinations`, `tour_packages`, `package_itineraries`, `site_settings`, `enquiries`, and `profiles`.
2. **Storage Asset Restoration (`urtrip-media`):**
   - Sync the encrypted off-site media backup back into the `urtrip-media` bucket using service-role credentials.
   - Spot-check cover image URLs on `/en/packages`, `/en/destinations`, and `/en/gallery`.
3. **Recovery Testing Cadence:**
   - Perform a **non-destructive staging restore drill quarterly**: restore latest DB snapshot + `urtrip-media` mirror into a staging project and verify public rendering + admin login.

---

## 2. Incident Response Procedure

1. **Detect & Triage:** Review structured `urtrip-security` JSON logs and `public.audit_logs` for anomalies (`rate_limit.exceeded`, `auth.login_failed`, `upload.rejected`, unexpected `admin.role_update`).
2. **Contain:**
   - Disable compromised administrator accounts immediately in `/admin/settings` (`is_active = false`) or via Supabase Dashboard (`auth.users` ban + `profiles.is_active = false`).
   - Revoke active sessions in Supabase Auth.
3. **Rotate Credentials:**
   - Rotate `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and any compromised admin passwords immediately in Supabase, Resend, and Vercel Environment Variables, then redeploy.
4. **Investigate & Remediate:** Preserve `audit_logs` and server logs, identify root cause, patch and deploy verified fix.
5. **Notify & Document:** Assess whether customer enquiry PII (`enquiries`) was accessed and follow applicable Indian DPDP / regulatory notification timelines.

---

## 3. Email Authentication (SPF, DKIM, DMARC)

Before enabling `RESEND_API_KEY` in production for `ENQUIRY_NOTIFICATION_FROM`:
1. **SPF:** Publish TXT record permitting Resend's sending infrastructure on your sending domain.
2. **DKIM:** Add Resend-issued CNAME/TXT DKIM keys and verify domain status in Resend.
3. **DMARC:** Publish `_dmarc.<yourdomain>` TXT record (`v=DMARC1; p=quarantine; rua=mailto:dmarc@<yourdomain>`), progressing to `p=reject` once verified.

---

## 4. SUPER_ADMIN Multi-Factor Authentication (MFA)

- Enable TOTP MFA in **Supabase Dashboard → Authentication → Multi-Factor Authentication**.
- Require all `SUPER_ADMIN` staff accounts to enroll a TOTP authenticator app upon first provisioning and verify `aal2` status before granting production `SUPER_ADMIN` privileges.
