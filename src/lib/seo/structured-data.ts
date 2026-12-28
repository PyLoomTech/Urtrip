import { pickLocalized } from "@/lib/i18n/config";
import { buildAbsoluteUrl } from "@/lib/seo/metadata";
import type {
  Destination,
  FaqItem,
  Locale,
  SiteSettings,
  TourPackage,
} from "@/types/database";

export interface BreadcrumbItem {
  name: string;
  href: string;
}

export function isPlaceholderValue(value: string | null | undefined): boolean {
  if (!value) return true;
  const lower = value.toLowerCase();
  return (
    lower.includes("placeholder") ||
    lower.includes(".example") ||
    lower.includes("0000000") ||
    lower.includes("प्लेसहोल्डर")
  );
}

/**
 * Generates Organization JSON-LD, upgrading to TravelAgency only when
 * non-placeholder business contact details are configured in the CMS.
 */
export function buildOrganizationJsonLd(
  settings: SiteSettings,
  locale: Locale
): Record<string, unknown> {
  const hasRealContact =
    !isPlaceholderValue(settings.contact_phone) &&
    !isPlaceholderValue(settings.contact_email) &&
    !isPlaceholderValue(settings.office_address_en);

  const sameAs = [
    settings.facebook_url,
    settings.instagram_url,
    settings.youtube_url,
  ].filter((u): u is string => Boolean(u && u.startsWith("http")));

  const tagline = pickLocalized(
    settings as unknown as Record<string, unknown>,
    "tagline",
    locale
  );

  return {
    "@context": "https://schema.org",
    "@type": hasRealContact ? ["Organization", "TravelAgency"] : "Organization",
    name: settings.brand_name,
    description: tagline,
    url: buildAbsoluteUrl(`/${locale}`),
    ...(settings.logo_url ? { logo: buildAbsoluteUrl(settings.logo_url) } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(hasRealContact
      ? {
          telephone: settings.contact_phone,
          email: settings.contact_email,
          address: {
            "@type": "PostalAddress",
            streetAddress: pickLocalized(
              settings as unknown as Record<string, unknown>,
              "office_address",
              locale
            ),
            addressCountry: "NP",
          },
        }
      : {}),
  };
}

export function buildBreadcrumbJsonLd(
  items: BreadcrumbItem[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: buildAbsoluteUrl(item.href),
    })),
  };
}

export function buildTouristDestinationJsonLd(
  destination: Destination,
  locale: Locale
): Record<string, unknown> {
  const record = destination as unknown as Record<string, unknown>;
  const name = pickLocalized(record, "name", locale);
  const description = pickLocalized(record, "description", locale);

  return {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name,
    description,
    url: buildAbsoluteUrl(`/${locale}/destinations/${destination.slug}`),
    image: buildAbsoluteUrl(
      destination.cover_image_url || "/images/destinations/kathmandu.jpg"
    ),
    touristType: ["Indian Tourists", "Pilgrims", "Families"],
    containedInPlace: {
      "@type": "Country",
      name: "Nepal",
    },
  };
}

/**
 * Generates TouristTrip structured data for a package.
 * Offer pricing is attached ONLY when an administrator has explicitly
 * approved and configured a verified starting/fixed price.
 */
export function buildTourPackageJsonLd(
  pkg: TourPackage,
  locale: Locale
): Record<string, unknown> {
  const record = pkg as unknown as Record<string, unknown>;
  const name = pickLocalized(record, "title", locale);
  const description = pickLocalized(record, "description", locale);
  const url = buildAbsoluteUrl(`/${locale}/packages/${pkg.slug}`);

  const hasApprovedPrice =
    pkg.show_price &&
    (pkg.pricing_mode === "fixed_price" || pkg.pricing_mode === "starting_from") &&
    typeof pkg.starting_price_inr === "number" &&
    pkg.starting_price_inr > 0;

  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name,
    description,
    url,
    image: buildAbsoluteUrl(
      pkg.cover_image_url || "/images/destinations/pokhara.jpg"
    ),
    touristType: "Indian Tourists",
    provider: {
      "@type": "Organization",
      name: "UrTrip",
      url: buildAbsoluteUrl(`/${locale}`),
    },
    ...(hasApprovedPrice
      ? {
          offers: {
            "@type": "Offer",
            price: pkg.starting_price_inr,
            priceCurrency: pkg.currency ?? "INR",
            availability: "https://schema.org/InStock",
            url,
          },
        }
      : {}),
  };
}

export function buildFaqPageJsonLd(
  faqs: FaqItem[],
  locale: Locale
): Record<string, unknown> | null {
  if (faqs.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => {
      const record = faq as unknown as Record<string, unknown>;
      return {
        "@type": "Question",
        name: pickLocalized(record, "question", locale),
        acceptedAnswer: {
          "@type": "Answer",
          text: pickLocalized(record, "answer", locale),
        },
      };
    }),
  };
}
