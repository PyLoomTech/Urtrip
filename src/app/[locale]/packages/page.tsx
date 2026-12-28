import type { Metadata } from "next";
import Link from "next/link";
import { PackageExplorer } from "@/components/packages/PackageExplorer";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { DEPARTURE_CITY_GUIDES } from "@/data/departure-guides";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/structured-data";
import { getMessages } from "@/messages";
import {
  fetchPublishedDestinations,
  fetchPublishedPackages,
} from "@/services/catalog.service";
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
    path: "/packages",
    title: dict.seo.packagesTitle,
    description: dict.seo.packagesDescription,
    keywords: [
      "Nepal tour packages from India",
      "Affordable Nepal holiday packages",
      "Nepal family tour packages",
      "Muktinath tour package from India",
      "Pashupatinath Darshan package",
    ],
  });
}

async function PackagesContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);

  const [packagesRes, destinationsRes] = await Promise.all([
    fetchPublishedPackages(),
    fetchPublishedDestinations(),
  ]);

  const base = `/${locale}`;
  const breadcrumbs = [
    { name: dict.nav.home, href: base },
    { name: dict.nav.packages, href: `${base}/packages` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <Breadcrumbs items={breadcrumbs} />
      <SectionHeading
        as="h1"
        eyebrow={dict.packages.eyebrow}
        title={dict.packages.title}
        subtitle={dict.packages.subtitle}
      />

      <div className="mt-8">
        <PackageExplorer
          packages={packagesRes.data}
          destinations={destinationsRes.data}
        />
      </div>

      {/* Internal links to Departure-City Guides */}
      <div className="mt-14 rounded-2xl border border-border bg-surface-subtle p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-gold-dark">
          {locale === "hi" ? "भारत से प्रस्थान गाइड" : "Departure City Guides"}
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          {DEPARTURE_CITY_GUIDES.map((city) => (
            <Link
              key={city.slug}
              href={`${base}/tours-from/${city.slug}`}
              className="rounded-lg border border-border bg-white px-4 py-2 text-sm font-semibold text-forest hover:border-gold hover:bg-forest-soft"
            >
              {locale === "hi" ? city.headline_hi : city.headline_en}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default async function PackagesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return <PackagesContent params={params} />;
}
