import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { FALLBACK_DESTINATIONS, FALLBACK_FAQS, FALLBACK_PACKAGES, FALLBACK_SITE_SETTINGS } from "@/data/seed-fallback";
import { trackAnalyticsEvent } from "@/lib/analytics/events";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildOrganizationJsonLd,
  buildTouristDestinationJsonLd,
  buildTourPackageJsonLd,
} from "@/lib/seo/structured-data";

describe("SEO Metadata, Hreflang & Structured Data", () => {
  it("generates unique canonical URLs and en-IN / hi-IN / x-default hreflang alternates", () => {
    const enMeta = buildLocalizedMetadata({
      locale: "en",
      path: "/packages/nepal-weekend-tour",
      title: "Nepal Weekend Tour",
      description: "2N/3D Kathmandu tour",
    });
    const hiMeta = buildLocalizedMetadata({
      locale: "hi",
      path: "/packages/nepal-weekend-tour",
      title: "नेपाल वीकेंड टूर",
      description: "2 रात / 3 दिन काठमांडू यात्रा",
    });

    expect(enMeta.alternates?.canonical).toBe(
      "http://localhost:3000/en/packages/nepal-weekend-tour"
    );
    expect(hiMeta.alternates?.canonical).toBe(
      "http://localhost:3000/hi/packages/nepal-weekend-tour"
    );
    expect(enMeta.alternates?.languages).toEqual({
      "en-IN": "http://localhost:3000/en/packages/nepal-weekend-tour",
      "hi-IN": "http://localhost:3000/hi/packages/nepal-weekend-tour",
      "x-default": "http://localhost:3000/en/packages/nepal-weekend-tour",
    });
    expect(enMeta.title).not.toBe(hiMeta.title);
  });

  it("never emits placeholder contact details or fabricated ratings in JSON-LD", () => {
    const org = buildOrganizationJsonLd(FALLBACK_SITE_SETTINGS, "en");
    expect(org["@type"]).toBe("Organization");
    expect(org).not.toHaveProperty("telephone");
    expect(org).not.toHaveProperty("address");

    const pkgNoPrice = buildTourPackageJsonLd(FALLBACK_PACKAGES[0], "en");
    expect(pkgNoPrice["@type"]).toBe("TouristTrip");
    expect(pkgNoPrice).not.toHaveProperty("offers");
    expect(pkgNoPrice).not.toHaveProperty("aggregateRating");

    const pkgWithApprovedPrice = buildTourPackageJsonLd(
      {
        ...FALLBACK_PACKAGES[0],
        show_price: true,
        pricing_mode: "starting_from",
        currency: "INR",
        starting_price_inr: 19999,
      },
      "en"
    );
    expect(pkgWithApprovedPrice).toHaveProperty("offers");
    expect(
      (pkgWithApprovedPrice.offers as { price: number; priceCurrency: string })
        .price
    ).toBe(19999);
    expect(
      (pkgWithApprovedPrice.offers as { priceCurrency: string }).priceCurrency
    ).toBe("INR");

    const dest = buildTouristDestinationJsonLd(FALLBACK_DESTINATIONS[0], "en");
    expect(dest["@type"]).toBe("TouristDestination");

    const crumbs = buildBreadcrumbJsonLd([
      { name: "Home", href: "/en" },
      { name: "Packages", href: "/en/packages" },
    ]);
    expect(crumbs["@type"]).toBe("BreadcrumbList");

    const faqSchema = buildFaqPageJsonLd(FALLBACK_FAQS, "hi");
    expect(faqSchema?.["@type"]).toBe("FAQPage");
  });

  it("generates valid multilingual sitemap entries and robots disallowing /admin and /api", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls).toContain("http://localhost:3000/en");
    expect(urls).toContain("http://localhost:3000/hi");
    expect(urls).toContain("http://localhost:3000/en/packages/nepal-weekend-tour");
    expect(urls).toContain("http://localhost:3000/hi/packages/nepal-weekend-tour");
    expect(urls).toContain("http://localhost:3000/en/destinations/kathmandu");
    expect(urls).toContain("http://localhost:3000/en/tours-from/gorakhpur");
    expect(urls).toContain("http://localhost:3000/hi/tours-from/delhi");
    expect(urls.every((u) => !u.includes("/admin"))).toBe(true);

    const robotsConfig = robots();
    const rules = Array.isArray(robotsConfig.rules)
      ? robotsConfig.rules[0]
      : robotsConfig.rules;
    expect(rules.disallow).toContain("/admin/");
    expect(rules.disallow).toContain("/api/");
    expect(robotsConfig.sitemap).toBe("http://localhost:3000/sitemap.xml");
  });

  it("never sends PII or fires analytics events without consent", () => {
    const calls: unknown[] = [];
    const origWindow = (globalThis as { window?: unknown }).window;
    const origDoc = (globalThis as { document?: unknown }).document;

    (globalThis as { window?: unknown }).window = {
      gtag: (...args: unknown[]) => calls.push(args),
    };
    (globalThis as { document?: unknown }).document = {
      cookie: "urtrip_analytics_consent=denied",
    };

    trackAnalyticsEvent("enquiry_submit", { fullName: "Secret", locale: "en" });
    expect(calls).toHaveLength(0);

    (globalThis as { document?: unknown }).document = {
      cookie: "urtrip_analytics_consent=granted",
    };
    trackAnalyticsEvent("enquiry_submit", {
      fullName: "Secret",
      whatsappNumber: "+919876543210",
      locale: "en",
      destination: "Pokhara",
    });
    expect(calls).toHaveLength(1);
    const sentParams = (calls[0] as unknown[])[2] as Record<string, unknown>;
    expect(sentParams).not.toHaveProperty("fullName");
    expect(sentParams).not.toHaveProperty("whatsappNumber");
    expect(sentParams.destination).toBe("Pokhara");

    if (origWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = origWindow;
    if (origDoc === undefined) delete (globalThis as { document?: unknown }).document;
    else (globalThis as { document?: unknown }).document = origDoc;
  });
});
