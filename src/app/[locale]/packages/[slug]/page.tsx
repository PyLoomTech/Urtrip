import type { Metadata } from "next";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import {
  ArrowRight,
  BedDouble,
  Bus,
  CalendarClock,
  Check,
  X,
} from "lucide-react";
import { PackageViewTracker } from "@/components/analytics/PackageViewTracker";
import { TourPackagePreviewCard } from "@/components/home/ShowcaseCards";
import { PackageGallery } from "@/components/packages/PackageGallery";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  Badge,
  Card,
  CardContent,
  LinkButton,
  SectionHeading,
} from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { pickLocalized, pickLocalizedArray } from "@/lib/i18n/config";
import { getPackagePriceDisplay } from "@/lib/pricing";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbJsonLd,
  buildTourPackageJsonLd,
} from "@/lib/seo/structured-data";
import { getMessages } from "@/messages";
import {
  fetchPublishedDestinations,
  fetchPublishedPackageBySlug,
  fetchPublishedPackages,
  resolveSlugRedirect,
} from "@/services/catalog.service";
import type { Locale } from "@/types/database";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);

  const res = await fetchPublishedPackageBySlug(slug);
  if (!res.data) {
    return buildLocalizedMetadata({
      locale,
      path: `/packages/${slug}`,
      title: dict.packages.notFoundTitle,
      description: dict.packages.notFoundDescription,
      noIndex: true,
    });
  }

  const record = res.data as unknown as Record<string, unknown>;
  const title = pickLocalized(record, "title", locale);
  const seoTitle = pickLocalized(record, "seo_title", locale);
  const seoDesc = pickLocalized(record, "seo_description", locale);
  const shortDesc = pickLocalized(record, "short_description", locale);

  return buildLocalizedMetadata({
    locale,
    path: `/packages/${res.data.slug}`,
    title: seoTitle || `${title} — ${dict.packages.title} | UrTrip`,
    description: seoDesc || shortDesc,
    imageUrl: res.data.cover_image_url,
    imageAlt: title,
  });
}

async function PackageDetailContent({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);
  const base = `/${locale}`;

  const [pkgRes, allPackagesRes, destinationsRes] = await Promise.all([
    fetchPublishedPackageBySlug(slug),
    fetchPublishedPackages(),
    fetchPublishedDestinations(),
  ]);

  const pkg = pkgRes.data;
  if (!pkg) {
    const redirectedSlug = await resolveSlugRedirect("package", slug);
    if (redirectedSlug) {
      permanentRedirect(`${base}/packages/${redirectedSlug}`);
    }
    notFound();
  }

  const record = pkg as unknown as Record<string, unknown>;
  const title = pickLocalized(record, "title", locale);
  const shortDesc = pickLocalized(record, "short_description", locale);
  const description = pickLocalized(record, "description", locale);
  const durationLabel = pickLocalized(record, "duration_label", locale);
  const transportation = pickLocalized(record, "transportation", locale);
  const priceNote = pickLocalized(record, "price_note", locale);

  const accommodation = pickLocalizedArray(record, "accommodation", locale);
  const inclusions = pickLocalizedArray(record, "inclusions", locale);
  const exclusions = pickLocalizedArray(record, "exclusions", locale);

  const destinationNameMap = Object.fromEntries(
    destinationsRes.data.map((d) => [
      d.slug,
      pickLocalized(d as unknown as Record<string, unknown>, "name", locale),
    ])
  );

  const galleryImages =
    pkg.gallery_images.length > 0
      ? pkg.gallery_images
      : pkg.cover_image_url
      ? [{ url: pkg.cover_image_url, alt_en: title, alt_hi: title }]
      : [];

  const priceInfo = getPackagePriceDisplay(pkg, locale, dict);
  const highlights = pickLocalizedArray(record, "highlights", locale);

  const relatedPackages = allPackagesRes.data
    .filter(
      (other) =>
        other.slug !== pkg.slug &&
        other.destination_slugs.some((d) => pkg.destination_slugs.includes(d))
    )
    .slice(0, 3);

  const breadcrumbs = [
    { name: dict.nav.home, href: base },
    { name: dict.nav.packages, href: `${base}/packages` },
    { name: title, href: `${base}/packages/${pkg.slug}` },
  ];

  return (
    <div>
      <PackageViewTracker
        locale={locale}
        packageSlug={pkg.slug}
        durationLabel={durationLabel}
      />
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={buildTourPackageJsonLd(pkg, locale)} />
      {/* Hero Banner */}
      <section className="border-b border-border bg-forest text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-4 lg:col-span-6">
            <Breadcrumbs items={breadcrumbs} inverted />
            <Badge
              variant="gold"
              className="border-gold/40 bg-white/10 text-gold-light"
            >
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{durationLabel}</span>
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-white/85 sm:text-base">
              {shortDesc}
            </p>
            {pkg.destination_slugs.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {pkg.destination_slugs.map((dSlug) => (
                  <span
                    key={dSlug}
                    className="rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-white"
                  >
                    {destinationNameMap[dSlug] ?? dSlug}
                  </span>
                ))}
              </div>
            ) : null}
            <div className="pt-2">
              <LinkButton
                href={`${base}/contact?package=${encodeURIComponent(pkg.slug)}`}
                variant="accent"
                size="lg"
              >
                <span>{dict.packages.enquiryCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/20 shadow-xl">
              <Image
                src={pkg.cover_image_url || "/images/destinations/pokhara.jpg"}
                alt={title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <Card>
              <CardContent className="space-y-3">
                <h2 className="text-xl font-bold text-forest">
                  {dict.packages.descriptionHeading}
                </h2>
                <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                  {description}
                </p>
                {highlights.length > 0 ? (
                  <ul className="grid gap-2 pt-2 sm:grid-cols-2">
                    {highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-sm text-ink"
                      >
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </CardContent>
            </Card>

            <PackageGallery images={galleryImages} packageTitle={title} />

            {/* Day-Wise Itinerary */}
            {pkg.itinerary && pkg.itinerary.length > 0 ? (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-forest">
                  {dict.packages.itineraryHeading}
                </h2>
                <div className="space-y-4">
                  {pkg.itinerary.map((day) => {
                    const dayRecord = day as unknown as Record<string, unknown>;
                    const dayTitle = pickLocalized(dayRecord, "title", locale);
                    const dayDesc = pickLocalized(
                      dayRecord,
                      "description",
                      locale
                    );
                    const stay = pickLocalized(dayRecord, "stay", locale);
                    const meals = pickLocalized(dayRecord, "meals", locale);
                    const dayTransport = pickLocalized(dayRecord, "transportation", locale);
                    const dayActivities = pickLocalizedArray(dayRecord, "activities", locale);

                    return (
                      <Card key={day.id}>
                        <CardContent className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant="forest">
                              {dict.packages.dayLabel} {day.day_number}
                            </Badge>
                            <div className="flex flex-wrap gap-3 text-xs text-ink-muted">
                              {stay ? (
                                <span>
                                  <strong>{dict.packages.stayLabel}:</strong>{" "}
                                  {stay}
                                </span>
                              ) : null}
                              {meals ? (
                                <span>
                                  <strong>{dict.packages.mealsLabel}:</strong>{" "}
                                  {meals}
                                </span>
                              ) : null}
                              {dayTransport ? (
                                <span>
                                  <strong>{dict.packages.transportationHeading}:</strong>{" "}
                                  {dayTransport}
                                </span>
                              ) : null}
                            </div>
                          </div>
                          <h3 className="text-base font-bold text-ink">
                            {dayTitle}
                          </h3>
                          <p className="text-sm leading-relaxed text-ink-muted">
                            {dayDesc}
                          </p>
                          {dayActivities.length > 0 ? (
                            <ul className="flex flex-wrap gap-2 pt-1">
                              {dayActivities.map((act) => (
                                <li
                                  key={act}
                                  className="rounded-md bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink"
                                >
                                  {act}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Sidebar Details */}
          <div className="space-y-6">
            <Card className="border-gold/50 bg-gold-soft/45">
              <CardContent className="space-y-3">
                <h2 className="text-base font-bold text-forest">
                  {dict.packages.pricingHeading}
                </h2>
                {priceInfo.showNumericPrice ? (
                  <div className="space-y-1">
                    {pkg.pricing_mode === "starting_from" ? (
                      <p className="text-xs font-semibold uppercase tracking-wide text-forest-dark">
                        {dict.packages.startingFromLabel}
                      </p>
                    ) : null}
                    <p className="text-2xl font-bold text-forest">
                      {priceInfo.formattedNumericPrice}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm font-semibold text-ink">
                    {priceInfo.displayText}
                  </p>
                )}
                <p className="text-xs leading-relaxed text-ink-muted">
                  {priceNote || dict.packages.quoteOnlyNote}
                </p>
                <LinkButton
                  href={`${base}/contact?package=${encodeURIComponent(pkg.slug)}`}
                  variant="primary"
                  className="w-full"
                >
                  {dict.packages.enquiryCta}
                </LinkButton>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-forest">
                  <BedDouble className="h-4 w-4 text-gold-dark" aria-hidden="true" />
                  <h3>{dict.packages.accommodationHeading}</h3>
                </div>
                <ul className="space-y-2 text-sm text-ink-muted">
                  {accommodation.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-forest">
                  <Bus className="h-4 w-4 text-gold-dark" aria-hidden="true" />
                  <h3>{dict.packages.transportationHeading}</h3>
                </div>
                <p className="text-sm leading-relaxed text-ink-muted">
                  {transportation}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-forest">
                    {dict.packages.inclusionsHeading}
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-ink-muted">
                    {inclusions.map((inc) => (
                      <li key={inc} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-border pt-4">
                  <h3 className="text-sm font-bold text-ink">
                    {dict.packages.exclusionsHeading}
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-ink-muted">
                    {exclusions.map((exc) => (
                      <li key={exc} className="flex items-start gap-2">
                        <X
                          className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                          aria-hidden="true"
                        />
                        <span>{exc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {relatedPackages.length > 0 ? (
          <div className="space-y-6 border-t border-border pt-12">
            <SectionHeading title={dict.packages.relatedHeading} />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPackages.map((rel) => (
                <TourPackagePreviewCard
                  key={rel.slug}
                  pkg={rel}
                  locale={locale}
                  dict={dict}
                  destinationNameMap={destinationNameMap}
                />
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  return <PackageDetailContent params={params} />;
}
