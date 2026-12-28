import type { Metadata } from "next";
import {
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  Card,
  CardContent,
  SectionHeading,
} from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { pickLocalized } from "@/lib/i18n/config";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/structured-data";
import { getMessages } from "@/messages";
import {
  fetchPublishedDestinations,
  fetchPublishedPackages,
} from "@/services/catalog.service";
import { fetchSiteSettings } from "@/services/site.service";
import type { Locale } from "@/types/database";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);

  return buildLocalizedMetadata({
    locale,
    path: "/contact",
    title: dict.seo.contactTitle,
    description: dict.seo.contactDescription,
  });
}

async function ContactContent({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ destination?: string; package?: string; from?: string }>;
}) {
  const [{ locale: rawLocale }, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);

  const [settingsRes, destinationsRes, packagesRes] = await Promise.all([
    fetchSiteSettings(),
    fetchPublishedDestinations(),
    fetchPublishedPackages(),
  ]);

  const settings = settingsRes.data;
  const settingsRecord = settings as unknown as Record<string, unknown>;
  const address = pickLocalized(settingsRecord, "office_address", locale);
  const hours = pickLocalized(settingsRecord, "business_hours", locale);
  const whatsappPrefill = pickLocalized(
    settingsRecord,
    "whatsapp_prefill",
    locale
  );
  const whatsappDigits = settings.whatsapp_number.replace(/\D/g, "");
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappPrefill)}`
    : null;

  const base = `/${locale}`;
  const breadcrumbs = [
    { name: dict.nav.home, href: base },
    { name: dict.nav.contact, href: `${base}/contact` },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-14 sm:px-6 lg:px-8">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <Breadcrumbs items={breadcrumbs} />
      <SectionHeading
        as="h1"
        eyebrow={dict.contact.eyebrow}
        title={dict.contact.title}
        subtitle={dict.contact.subtitle}
      />

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Direct Contact Details */}
        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardContent className="space-y-5">
              <div className="flex items-start gap-3">
                <Phone
                  className="mt-0.5 h-5 w-5 shrink-0 text-forest"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                    {dict.contact.phoneLabel}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {settings.contact_phone}
                  </p>
                </div>
              </div>

              {whatsappHref ? (
                <div className="flex items-start gap-3 border-t border-border pt-4">
                  <MessageCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-forest"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                      {dict.contact.whatsappLabel}
                    </p>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-sm font-semibold text-forest underline decoration-gold underline-offset-4 hover:text-gold-dark"
                    >
                      {dict.contact.whatsappAction}
                    </a>
                  </div>
                </div>
              ) : null}

              <div className="flex items-start gap-3 border-t border-border pt-4">
                <Mail
                  className="mt-0.5 h-5 w-5 shrink-0 text-forest"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                    {dict.contact.emailLabel}
                  </p>
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="mt-1 inline-block text-sm font-semibold text-ink hover:text-forest"
                  >
                    {settings.contact_email}
                  </a>
                </div>
              </div>

              {address ? (
                <div className="flex items-start gap-3 border-t border-border pt-4">
                  <MapPin
                    className="mt-0.5 h-5 w-5 shrink-0 text-forest"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                      {dict.contact.addressLabel}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">{address}</p>
                  </div>
                </div>
              ) : null}

              {hours ? (
                <div className="flex items-start gap-3 border-t border-border pt-4">
                  <Clock
                    className="mt-0.5 h-5 w-5 shrink-0 text-forest"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                      {dict.contact.hoursLabel}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">{hours}</p>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {/* Customer Enquiry Form */}
        <div className="lg:col-span-8">
          <EnquiryForm
            destinations={destinationsRes.data}
            packages={packagesRes.data}
            settings={settings}
            defaultDestination={resolvedSearch.destination}
            defaultPackageSlug={resolvedSearch.package}
            defaultTravellingFrom={resolvedSearch.from}
          />
        </div>
      </div>
    </div>
  );
}

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ destination?: string; package?: string; from?: string }>;
}) {
  return <ContactContent params={params} searchParams={searchParams} />;
}
