import type { MetadataRoute } from "next";
import { DEPARTURE_CITY_GUIDES } from "@/data/departure-guides";
import { buildHreflangAlternates, buildAbsoluteUrl } from "@/lib/seo/metadata";
import {
  fetchPublishedDestinations,
  fetchPublishedPackages,
} from "@/services/catalog.service";

const STATIC_PUBLIC_PATHS = [
  "",
  "/about",
  "/destinations",
  "/packages",
  "/travel-guide",
  "/gallery",
  "/contact",
  "/privacy-policy",
  "/terms",
  "/service-partners",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [destinationsRes, packagesRes] = await Promise.all([
    fetchPublishedDestinations(),
    fetchPublishedPackages(),
  ]);

  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  const addLocalizedEntries = (
    path: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]
  ) => {
    const languages = buildHreflangAlternates(path);
    for (const locale of ["en", "hi"] as const) {
      entries.push({
        url: buildAbsoluteUrl(`/${locale}${path}`),
        lastModified: now,
        changeFrequency,
        priority,
        alternates: { languages },
      });
    }
  };

  for (const path of STATIC_PUBLIC_PATHS) {
    addLocalizedEntries(path, path === "" ? 1.0 : 0.8, "weekly");
  }

  for (const dest of destinationsRes.data) {
    if (dest.status === "published") {
      addLocalizedEntries(`/destinations/${dest.slug}`, 0.85, "weekly");
    }
  }

  for (const pkg of packagesRes.data) {
    if (pkg.status === "published") {
      addLocalizedEntries(`/packages/${pkg.slug}`, 0.9, "weekly");
    }
  }

  for (const city of DEPARTURE_CITY_GUIDES) {
    addLocalizedEntries(`/tours-from/${city.slug}`, 0.8, "monthly");
  }

  return entries;
}
