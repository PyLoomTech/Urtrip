"use client";

import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { BrandMark } from "@/components/ui";
import { trackAnalyticsEvent } from "@/lib/analytics/events";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { pickLocalized } from "@/lib/i18n/config";
import type { Destination, SiteSettings } from "@/types/database";

function SocialIcon({ kind }: { kind: "facebook" | "instagram" | "youtube" }) {
  if (kind === "facebook") {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.6v3h2.7v8h3.2z" />
      </svg>
    );
  }
  if (kind === "instagram") {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.7 12 4.7 12 4.7s-5.9 0-7.6.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.7.5 7.6.5 7.6.5s5.9 0 7.6-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8zM10 15.2V8.8l5.5 3.2-5.5 3.2z" />
    </svg>
  );
}

export function Footer({
  settings,
  destinations,
}: {
  settings: SiteSettings;
  destinations: Destination[];
}) {
  const { locale, dict } = useLocale();
  const base = `/${locale}`;

  const tagline = pickLocalized(
    settings as unknown as Record<string, unknown>,
    "tagline",
    locale
  );
  const footerNote = pickLocalized(
    settings as unknown as Record<string, unknown>,
    "footer_note",
    locale
  );
  const officeAddress = pickLocalized(
    settings as unknown as Record<string, unknown>,
    "office_address",
    locale
  );

  const whatsappDigits = settings.whatsapp_number.replace(/\D/g, "");
  const whatsappPrefill = pickLocalized(
    settings as unknown as Record<string, unknown>,
    "whatsapp_prefill",
    locale
  );
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappPrefill)}`
    : null;

  const socialLinks: {
    label: string;
    href: string;
    kind: "facebook" | "instagram" | "youtube";
  }[] = [
    ...(settings.facebook_url
      ? [{ label: "Facebook", href: settings.facebook_url, kind: "facebook" as const }]
      : []),
    ...(settings.instagram_url
      ? [{ label: "Instagram", href: settings.instagram_url, kind: "instagram" as const }]
      : []),
    ...(settings.youtube_url
      ? [{ label: "YouTube", href: settings.youtube_url, kind: "youtube" as const }]
      : []),
  ];

  return (
    <footer className="border-t border-forest-dark bg-forest text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            <BrandMark href={base} inverted tagline={tagline} />
            <p className="max-w-md text-sm leading-relaxed text-white/80">
              {footerNote}
            </p>
            {settings.is_temporary_branding ? (
              <p className="inline-block rounded-md border border-gold/40 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-gold-light">
                {dict.brand.temporaryBadge}
              </p>
            ) : null}

            {socialLinks.length > 0 ? (
              <div className="pt-2">
                <p className="text-xs font-medium uppercase tracking-wider text-white/65">
                  {dict.footer.followUs}
                </p>
                <div className="mt-2.5 flex items-center gap-3">
                  {socialLinks.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:border-gold hover:text-gold"
                    >
                      <SocialIcon kind={social.kind} />
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gold">
              {dict.footer.exploreHeading}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              <li>
                <Link href={base} className="hover:text-gold">
                  {dict.nav.home}
                </Link>
              </li>
              <li>
                <Link href={`${base}/about`} className="hover:text-gold">
                  {dict.nav.about}
                </Link>
              </li>
              <li>
                <Link href={`${base}/destinations`} className="hover:text-gold">
                  {dict.nav.destinations}
                </Link>
              </li>
              <li>
                <Link href={`${base}/packages`} className="hover:text-gold">
                  {dict.nav.packages}
                </Link>
              </li>
              <li>
                <Link href={`${base}/travel-guide`} className="hover:text-gold">
                  {dict.nav.travelGuide}
                </Link>
              </li>
              <li>
                <Link href={`${base}/gallery`} className="hover:text-gold">
                  {dict.nav.gallery}
                </Link>
              </li>
              <li>
                <Link href={`${base}/contact`} className="hover:text-gold">
                  {dict.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gold">
              {dict.footer.destinationsHeading}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              {destinations.slice(0, 6).map((dest) => (
                <li key={dest.slug}>
                  <Link
                    href={`${base}/destinations/${dest.slug}`}
                    className="hover:text-gold"
                  >
                    {pickLocalized(
                      dest as unknown as Record<string, unknown>,
                      "name",
                      locale
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gold">
              {dict.footer.contactHeading}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-white/85">
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <a
                  href={`tel:${settings.contact_phone.replace(/[^\d+]/g, "")}`}
                  onClick={() =>
                    trackAnalyticsEvent("phone_click", {
                      locale,
                      location: "footer",
                    })
                  }
                  className="hover:text-gold"
                >
                  {settings.contact_phone}
                </a>
              </li>
              {whatsappHref ? (
                <li className="flex items-start gap-2.5">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackAnalyticsEvent("whatsapp_click", {
                        locale,
                        location: "footer",
                      })
                    }
                    className="hover:text-gold"
                  >
                    {dict.contact.whatsappAction}
                  </a>
                </li>
              ) : null}
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <a href={`mailto:${settings.contact_email}`} className="hover:text-gold">
                  {settings.contact_email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <span>{officeAddress}</span>
              </li>
            </ul>

            <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-gold">
              {dict.footer.legalHeading}
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-white/80">
              <li>
                <Link href={`${base}/privacy-policy`} className="hover:text-gold">
                  {dict.footer.privacyPolicy}
                </Link>
              </li>
              <li>
                <Link href={`${base}/terms`} className="hover:text-gold">
                  {dict.footer.termsConditions}
                </Link>
              </li>
              <li>
                <Link href={`${base}/service-partners`} className="hover:text-gold">
                  {dict.footer.serviceDisclosures}
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="text-white/60 hover:text-gold">
                  {dict.footer.adminPortal}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/70 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {dict.footer.copyright}
          </p>
          <p>{dict.common.notBookingNotice}</p>
        </div>
      </div>
    </footer>
  );
}
