import type { Metadata } from "next";
import { GalleryClient } from "@/components/destinations/GalleryClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/structured-data";
import { getMessages } from "@/messages";
import {
  fetchPublishedDestinations,
  fetchPublishedGalleryItems,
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
    path: "/gallery",
    title: dict.seo.galleryTitle,
    description: dict.seo.galleryDescription,
  });
}

async function GalleryContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);

  const [galleryRes, destinationsRes] = await Promise.all([
    fetchPublishedGalleryItems(),
    fetchPublishedDestinations(),
  ]);

  const base = `/${locale}`;
  const breadcrumbs = [
    { name: dict.nav.home, href: base },
    { name: dict.nav.gallery, href: `${base}/gallery` },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <Breadcrumbs items={breadcrumbs} />
      <SectionHeading
        as="h1"
        eyebrow={dict.gallery.eyebrow}
        title={dict.gallery.title}
        subtitle={dict.gallery.subtitle}
      />
      <GalleryClient
        items={galleryRes.data}
        destinations={destinationsRes.data}
      />
    </div>
  );
}

export default async function GalleryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return <GalleryContent params={params} />;
}
