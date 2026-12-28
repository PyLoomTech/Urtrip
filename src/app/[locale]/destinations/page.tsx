import type { Metadata } from "next";
import { DestinationPreviewCard } from "@/components/home/ShowcaseCards";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  EmptyState,
  SectionHeading,
} from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/structured-data";
import { getMessages } from "@/messages";
import { fetchPublishedDestinations } from "@/services/catalog.service";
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
    path: "/destinations",
    title: dict.seo.destinationsTitle,
    description: dict.seo.destinationsDescription,
  });
}

async function DestinationsListContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);
  const { data: destinations } = await fetchPublishedDestinations();

  const base = `/${locale}`;
  const breadcrumbs = [
    { name: dict.nav.home, href: base },
    { name: dict.nav.destinations, href: `${base}/destinations` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <Breadcrumbs items={breadcrumbs} />
      <SectionHeading
        as="h1"
        eyebrow={dict.destinations.eyebrow}
        title={dict.destinations.title}
        subtitle={dict.destinations.subtitle}
      />

      {destinations.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={dict.common.emptyTitle}
            description={dict.common.emptyFallback}
          />
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((dest) => (
            <DestinationPreviewCard
              key={dest.slug}
              destination={dest}
              locale={locale}
              exploreLabel={dict.home.exploreDestination}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default async function DestinationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return <DestinationsListContent params={params} />;
}
