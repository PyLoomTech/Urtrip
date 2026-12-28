import type { Metadata } from "next";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  Compass,
  Info,
  Landmark,
  MapPin,
  Sparkles,
} from "lucide-react";
import { TourPackagePreviewCard } from "@/components/home/ShowcaseCards";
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
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbJsonLd,
  buildTouristDestinationJsonLd,
} from "@/lib/seo/structured-data";
import { getMessages } from "@/messages";
import {
  fetchPublishedDestinationBySlug,
  fetchPublishedDestinations,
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

  const res = await fetchPublishedDestinationBySlug(slug);
  if (!res.data) {
    return buildLocalizedMetadata({
      locale,
      path: `/destinations/${slug}`,
      title: dict.destinations.notFoundTitle,
      description: dict.destinations.notFoundDescription,
      noIndex: true,
    });
  }

  const record = res.data as unknown as Record<string, unknown>;
  const name = pickLocalized(record, "name", locale);
  const seoTitle = pickLocalized(record, "seo_title", locale);
  const seoDesc = pickLocalized(record, "seo_description", locale);
  const summary = pickLocalized(record, "summary", locale);

  return buildLocalizedMetadata({
    locale,
    path: `/destinations/${res.data.slug}`,
    title: seoTitle || `${name} — ${dict.destinations.title} | UrTrip`,
    description: seoDesc || summary,
    imageUrl: res.data.cover_image_url,
    imageAlt: name,
  });
}

async function DestinationDetailContent({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);
  const base = `/${locale}`;

  const [destRes, allDestsRes, packagesRes] = await Promise.all([
    fetchPublishedDestinationBySlug(slug),
    fetchPublishedDestinations(),
    fetchPublishedPackages(),
  ]);

  const destination = destRes.data;
  if (!destination) {
    const redirectedSlug = await resolveSlugRedirect("destination", slug);
    if (redirectedSlug) {
      permanentRedirect(`${base}/destinations/${redirectedSlug}`);
    }
    notFound();
  }

  const record = destination as unknown as Record<string, unknown>;
  const name = pickLocalized(record, "name", locale);
  const tagline = pickLocalized(record, "tagline", locale);
  const summary = pickLocalized(record, "summary", locale);
  const description = pickLocalized(record, "description", locale);
  const region = pickLocalized(record, "region", locale);
  const bestTime = pickLocalized(record, "best_time", locale);
  const travelTips = pickLocalized(record, "travel_tips", locale);

  const attractions = pickLocalizedArray(record, "highlights", locale);
  const sightseeing = pickLocalizedArray(record, "sightseeing", locale);
  const activities = pickLocalizedArray(record, "activities", locale);

  const relatedPackages = packagesRes.data.filter((pkg) =>
    pkg.destination_slugs.includes(destination.slug)
  );
  const destinationNameMap = Object.fromEntries(
    allDestsRes.data.map((d) => [
      d.slug,
      pickLocalized(d as unknown as Record<string, unknown>, "name", locale),
    ])
  );

  const breadcrumbs = [
    { name: dict.nav.home, href: base },
    { name: dict.nav.destinations, href: `${base}/destinations` },
    { name, href: `${base}/destinations/${destination.slug}` },
  ];

  return (
    <div>
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={buildTouristDestinationJsonLd(destination, locale)} />
      {/* Cover Hero */}
      <section className="border-b border-border bg-forest text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-4 lg:col-span-6">
            <Breadcrumbs items={breadcrumbs} inverted />
            <div className="flex items-center gap-2 text-xs font-semibold text-gold">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>{region}</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              {name}
            </h1>
            <p className="text-base font-medium text-gold">{tagline}</p>
            <p className="text-sm leading-relaxed text-white/85 sm:text-base">
              {summary}
            </p>
            <div className="pt-2">
              <LinkButton
                href={`${base}/contact?destination=${encodeURIComponent(name)}`}
                variant="accent"
                size="lg"
              >
                <span>{dict.destinations.enquiryCtaButton}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/20 shadow-xl">
              <Image
                src={
                  destination.cover_image_url ||
                  "/images/destinations/kathmandu.jpg"
                }
                alt={name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Details */}
      <section className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardContent className="space-y-4">
              <Badge variant="forest">{dict.destinations.introHeading}</Badge>
              <h2 className="text-2xl font-bold text-forest">{name}</h2>
              <p className="text-base leading-relaxed text-ink-muted">
                {description}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-surface-subtle">
            <CardContent className="space-y-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                  <Calendar className="h-4 w-4 text-gold-dark" aria-hidden="true" />
                  <span>{dict.destinations.bestTimeHeading}</span>
                </div>
                <p className="mt-1.5 text-sm font-medium text-ink">
                  {bestTime}
                </p>
              </div>
              <div className="border-t border-border pt-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                  <Info className="h-4 w-4 text-gold-dark" aria-hidden="true" />
                  <span>{dict.destinations.travelInfoHeading}</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {travelTips}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Attractions, Sightseeing & Activities */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-forest">
                <Sparkles className="h-4 w-4 text-gold-dark" aria-hidden="true" />
                <h3>{dict.destinations.attractionsHeading}</h3>
              </div>
              <ul className="space-y-2 text-sm text-ink-muted">
                {attractions.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-dark" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-forest">
                <Landmark className="h-4 w-4 text-gold-dark" aria-hidden="true" />
                <h3>{dict.destinations.sightseeingHeading}</h3>
              </div>
              <ul className="space-y-2 text-sm text-ink-muted">
                {(sightseeing.length > 0 ? sightseeing : attractions).map(
                  (item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-forest" />
                      <span>{item}</span>
                    </li>
                  )
                )}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-forest">
                <Compass className="h-4 w-4 text-gold-dark" aria-hidden="true" />
                <h3>{dict.destinations.activitiesHeading}</h3>
              </div>
              <ul className="space-y-2 text-sm text-ink-muted">
                {(activities.length > 0 ? activities : attractions).map(
                  (item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-dark" />
                      <span>{item}</span>
                    </li>
                  )
                )}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Related Packages */}
        {relatedPackages.length > 0 ? (
          <div className="space-y-6 border-t border-border pt-12">
            <SectionHeading title={dict.destinations.relatedPackagesHeading} />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPackages.map((pkg) => (
                <TourPackagePreviewCard
                  key={pkg.slug}
                  pkg={pkg}
                  locale={locale}
                  dict={dict}
                  destinationNameMap={destinationNameMap}
                />
              ))}
            </div>
          </div>
        ) : null}

        {/* Enquiry CTA */}
        <div className="rounded-2xl bg-forest p-8 text-white sm:flex sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">
              {dict.destinations.enquiryCtaTitle}
            </h2>
            <p className="mt-1 text-sm text-white/80">{name}</p>
          </div>
          <div className="mt-4 sm:mt-0">
            <LinkButton
              href={`${base}/contact?destination=${encodeURIComponent(name)}`}
              variant="accent"
              size="lg"
            >
              <span>{dict.destinations.enquiryCtaButton}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>
        </div>
      </section>
    </div>
  );
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  return <DestinationDetailContent params={params} />;
}
