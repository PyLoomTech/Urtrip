import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Info, Train } from "lucide-react";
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
import {
  DEPARTURE_CITY_GUIDES,
  getDepartureCityGuide,
} from "@/data/departure-guides";
import { pickLocalized } from "@/lib/i18n/config";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/structured-data";
import { getMessages } from "@/messages";
import {
  fetchPublishedDestinations,
  fetchPublishedPackages,
} from "@/services/catalog.service";
import type { Locale } from "@/types/database";

export function generateStaticParams() {
  return DEPARTURE_CITY_GUIDES.map((city) => ({ city: city.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; city: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, city } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const guide = getDepartureCityGuide(city);

  if (!guide) {
    return buildLocalizedMetadata({
      locale,
      path: `/tours-from/${city}`,
      title: "Route Guide Not Found | UrTrip",
      description: "Departure city guide not found.",
      noIndex: true,
    });
  }

  return buildLocalizedMetadata({
    locale,
    path: `/tours-from/${guide.slug}`,
    title: locale === "hi" ? guide.seoTitle_hi : guide.seoTitle_en,
    description:
      locale === "hi" ? guide.seoDescription_hi : guide.seoDescription_en,
    keywords: [
      `Nepal tour package from ${guide.city_en}`,
      "Nepal tour packages from India",
      "Nepal trip by road from India",
    ],
  });
}

async function DepartureCityContent({
  params,
}: {
  params: Promise<{ locale: string; city: string }>;
}) {
  const { locale: rawLocale, city } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);
  const base = `/${locale}`;
  const guide = getDepartureCityGuide(city);

  if (!guide) {
    notFound();
  }

  const [packagesRes, destinationsRes] = await Promise.all([
    fetchPublishedPackages(),
    fetchPublishedDestinations(),
  ]);

  const recommended = packagesRes.data.filter((pkg) =>
    guide.recommendedSlugs.includes(pkg.slug)
  );
  const destinationNameMap = Object.fromEntries(
    destinationsRes.data.map((d) => [
      d.slug,
      pickLocalized(d as unknown as Record<string, unknown>, "name", locale),
    ])
  );

  const cityName = locale === "hi" ? guide.city_hi : guide.city_en;
  const headline = locale === "hi" ? guide.headline_hi : guide.headline_en;
  const intro = locale === "hi" ? guide.intro_hi : guide.intro_en;
  const routeSummary =
    locale === "hi" ? guide.routeSummary_hi : guide.routeSummary_en;
  const modes =
    locale === "hi" ? guide.transportModes_hi : guide.transportModes_en;
  const tips = locale === "hi" ? guide.tips_hi : guide.tips_en;

  const breadcrumbs = [
    { name: dict.nav.home, href: base },
    { name: dict.nav.packages, href: `${base}/packages` },
    { name: headline, href: `${base}/tours-from/${guide.slug}` },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <Breadcrumbs items={breadcrumbs} />

      <div className="space-y-4">
        <Badge variant="forest">
          {locale === "hi" ? "प्रस्थान शहर गाइड" : "India Departure Guide"}
        </Badge>
        <SectionHeading as="h1" title={headline} subtitle={intro} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-forest">
              <Train className="h-4 w-4 text-gold-dark" aria-hidden="true" />
              <h2>
                {locale === "hi"
                  ? "प्रमुख मार्ग और कनेक्टिविटी"
                  : "Primary Routes & Connectivity"}
              </h2>
            </div>
            <p className="rounded-xl border border-border bg-surface-subtle p-4 text-sm font-medium text-ink">
              {routeSummary}
            </p>
            <ul className="space-y-2.5">
              {modes.map((m) => (
                <li key={m} className="flex items-start gap-2.5 text-sm text-ink-muted">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                    aria-hidden="true"
                  />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-gold/40 bg-gold-soft/40">
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-forest">
              <Info className="h-4 w-4 text-gold-dark" aria-hidden="true" />
              <h2>{locale === "hi" ? "यात्री सुझाव" : "Traveller Notes"}</h2>
            </div>
            <p className="text-sm leading-relaxed text-ink-muted">{tips}</p>
            <LinkButton
              href={`${base}/contact?from=${encodeURIComponent(cityName)}`}
              variant="primary"
              className="w-full"
            >
              <span>{dict.home.primaryCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </CardContent>
        </Card>
      </div>

      {recommended.length > 0 ? (
        <div className="space-y-6 border-t border-border pt-10">
          <SectionHeading
            title={
              locale === "hi"
                ? `${cityName} से अनुशंसित नेपाल पैकेज`
                : `Recommended Nepal Packages From ${cityName}`
            }
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recommended.map((pkg) => (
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
    </div>
  );
}

export default async function DepartureCityPage({
  params,
}: {
  params: Promise<{ locale: string; city: string }>;
}) {
  return <DepartureCityContent params={params} />;
}
