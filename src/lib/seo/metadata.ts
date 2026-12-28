import type { Metadata } from "next";
import { getPublicEnv } from "@/lib/env";
import type { Locale } from "@/types/database";

export function getSiteBaseUrl(): string {
  return getPublicEnv().NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
}

export function normalizeSeoPath(path: string): string {
  if (!path || path === "/") return "";
  return path.startsWith("/") ? path : `/${path}`;
}

export function buildAbsoluteUrl(path: string): string {
  const base = getSiteBaseUrl();
  if (!path) return base;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildHreflangAlternates(path: string) {
  const suffix = normalizeSeoPath(path);
  return {
    "en-IN": buildAbsoluteUrl(`/en${suffix}`),
    "hi-IN": buildAbsoluteUrl(`/hi${suffix}`),
    "x-default": buildAbsoluteUrl(`/en${suffix}`),
  };
}

export interface LocalizedMetadataInput {
  locale: Locale;
  /** Route path without leading locale (e.g., "", "/about", "/packages/nepal-weekend-tour") */
  path: string;
  title: string;
  description: string;
  keywords?: string[];
  imageUrl?: string | null;
  imageAlt?: string;
  noIndex?: boolean;
}

export function buildLocalizedMetadata({
  locale,
  path,
  title,
  description,
  keywords,
  imageUrl,
  imageAlt,
  noIndex = false,
}: LocalizedMetadataInput): Metadata {
  const suffix = normalizeSeoPath(path);
  const canonicalUrl = buildAbsoluteUrl(`/${locale}${suffix}`);
  const ogImage = buildAbsoluteUrl(
    imageUrl || "/images/destinations/hero-nepal.jpg"
  );

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
      languages: buildHreflangAlternates(suffix),
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "UrTrip",
      locale: locale === "hi" ? "hi_IN" : "en_IN",
      alternateLocale: locale === "hi" ? ["en_IN"] : ["hi_IN"],
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: imageAlt || title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
  };
}
