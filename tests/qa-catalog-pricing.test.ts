import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  FALLBACK_DESTINATIONS,
  FALLBACK_PACKAGES,
} from "@/data/seed-fallback";
import { getPackagePriceDisplay } from "@/lib/pricing";
import { getMessages } from "@/messages";

const publicMock = vi.hoisted(() => ({
  client: null as null | Record<string, unknown>,
}));

vi.mock("@/lib/supabase/public", () => ({
  getSupabasePublicClient: () => publicMock.client,
}));

import {
  fetchPublishedDestinationBySlug,
  fetchPublishedDestinations,
  fetchPublishedPackageBySlug,
  fetchPublishedPackages,
} from "@/services/catalog.service";

const EXPECTED_DESTINATION_SLUGS = [
  "kathmandu",
  "pokhara",
  "muktinath",
  "chitwan",
  "lumbini",
  "janakpur",
];

const EXPECTED_PACKAGE_SLUGS = [
  "nepal-weekend-tour",
  "kathmandu-spiritual-tour",
  "kathmandu-pokhara-tour",
  "muktinath-pilgrimage-tour",
  "nepal-family-holiday",
  "nepal-honeymoon-tour",
  "complete-nepal-experience",
  "customized-nepal-tour",
];

describe("QA Destination Verification (All 6 Destinations)", () => {
  it("exposes all 6 published destinations with bilingual EN/HI metadata, cover assets, and related packages", async () => {
    publicMock.client = null;
    const [destRes, pkgRes] = await Promise.all([
      fetchPublishedDestinations(),
      fetchPublishedPackages(),
    ]);

    const slugs = destRes.data.map((d) => d.slug);
    for (const expected of EXPECTED_DESTINATION_SLUGS) {
      expect(slugs).toContain(expected);
    }
    expect(destRes.data).toHaveLength(6);

    for (const dest of destRes.data) {
      expect(dest.status).toBe("published");
      expect(dest.name_en.length).toBeGreaterThan(2);
      expect(dest.name_hi.length).toBeGreaterThan(2);
      expect(dest.summary_en.length).toBeGreaterThan(15);
      expect(dest.summary_hi.length).toBeGreaterThan(15);
      expect(dest.description_en.length).toBeGreaterThan(30);
      expect(dest.description_hi.length).toBeGreaterThan(30);
      expect(dest.cover_image_url).toBeTruthy();

      if (dest.cover_image_url?.startsWith("/")) {
        const assetPath = path.join(
          process.cwd(),
          "public",
          dest.cover_image_url.replace(/^\//, "")
        );
        expect(fs.existsSync(assetPath)).toBe(true);
      }

      const related = pkgRes.data.filter((p) =>
        p.destination_slugs.includes(dest.slug)
      );
      expect(related.length).toBeGreaterThan(0);

      const bySlug = await fetchPublishedDestinationBySlug(dest.slug);
      expect(bySlug.data?.slug).toBe(dest.slug);
    }

    const missing = await fetchPublishedDestinationBySlug("non-existent-place");
    expect(missing.data).toBeNull();
  });
});

describe("QA Package Verification (All 8 Packages & All 6 Pricing Modes)", () => {
  it("exposes all 8 published packages with itineraries, inclusions, exclusions, accommodation, transport & assets", async () => {
    publicMock.client = null;
    const res = await fetchPublishedPackages();
    expect(res.data).toHaveLength(8);

    const slugs = res.data.map((p) => p.slug);
    for (const expected of EXPECTED_PACKAGE_SLUGS) {
      expect(slugs).toContain(expected);
    }

    for (const pkg of res.data) {
      expect(pkg.status).toBe("published");
      expect(pkg.title_en.length).toBeGreaterThan(4);
      expect(pkg.title_hi.length).toBeGreaterThan(4);
      expect(pkg.duration_label_en.length).toBeGreaterThan(2);
      expect(pkg.duration_label_hi.length).toBeGreaterThan(2);
      expect(pkg.inclusions_en.length).toBeGreaterThan(0);
      expect(pkg.inclusions_hi.length).toBeGreaterThan(0);
      expect(pkg.exclusions_en.length).toBeGreaterThan(0);
      expect(pkg.exclusions_hi.length).toBeGreaterThan(0);
      expect(pkg.accommodation_en.length).toBeGreaterThan(0);
      expect(pkg.transportation_en.length).toBeGreaterThan(4);

      if (!pkg.is_custom_duration) {
        expect(pkg.itinerary && pkg.itinerary.length > 0).toBe(true);
      }

      if (pkg.cover_image_url?.startsWith("/")) {
        const assetPath = path.join(
          process.cwd(),
          "public",
          pkg.cover_image_url.replace(/^\//, "")
        );
        expect(fs.existsSync(assetPath)).toBe(true);
      }
    }
  });

  it("renders all 6 pricing display modes consistently and never leaks unapproved numeric prices", () => {
    const en = getMessages("en");
    const hi = getMessages("hi");

    const base = {
      starting_price_inr: 24500,
      currency: "INR" as const,
      price_label_en: "Custom quotation on request",
      price_label_hi: "अनुरोध पर कस्टम कोटेशन",
    };

    const fixed = getPackagePriceDisplay(
      { ...base, show_price: true, pricing_mode: "fixed_price" },
      "en",
      en
    );
    expect(fixed.showNumericPrice).toBe(true);
    expect(fixed.displayText).toBe("INR 24,500");

    const starting = getPackagePriceDisplay(
      { ...base, show_price: true, pricing_mode: "starting_from" },
      "en",
      en
    );
    expect(starting.showNumericPrice).toBe(true);
    expect(starting.displayText).toContain("Approved Starting Price");
    expect(starting.displayText).toContain("INR 24,500");

    const startingHi = getPackagePriceDisplay(
      { ...base, show_price: true, pricing_mode: "starting_from" },
      "hi",
      hi
    );
    expect(startingHi.displayText).toContain(hi.packages.startingFromLabel);
    expect(startingHi.displayText).toContain("स्वीकृत प्रारंभिक मूल्य");

    for (const mode of [
      "request_quote",
      "contact_for_price",
      "quote_only",
      "placeholder",
    ] as const) {
      // Even if show_price is inadvertently true in data, non-numeric modes never show raw amount
      const outEn = getPackagePriceDisplay(
        { ...base, show_price: true, pricing_mode: mode },
        "en",
        en
      );
      expect(outEn.showNumericPrice).toBe(false);
      expect(outEn.displayText).toBe("Custom quotation on request");

      const outHi = getPackagePriceDisplay(
        { ...base, show_price: true, pricing_mode: mode },
        "hi",
        hi
      );
      expect(outHi.showNumericPrice).toBe(false);
      expect(outHi.displayText).toBe("अनुरोध पर कस्टम कोटेशन");
    }

    // Even in numeric modes, if show_price is false, hide numbers
    const hidden = getPackagePriceDisplay(
      { ...base, show_price: false, pricing_mode: "fixed_price" },
      "en",
      en
    );
    expect(hidden.showNumericPrice).toBe(false);
    expect(hidden.formattedNumericPrice).toBeNull();
  });

  it("blocks unpublished, draft, and archived packages from public catalog lookups", async () => {
    const queryBuilder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockImplementation((col: string, val: string) => {
        if (col === "status" && val === "published") {
          return queryBuilder;
        }
        return queryBuilder;
      }),
      order: vi.fn().mockResolvedValue({
        data: [FALLBACK_PACKAGES[0]],
        error: null,
      }),
      maybeSingle: vi.fn().mockResolvedValue({
        data: null,
        error: null,
      }),
    };

    publicMock.client = {
      from: vi.fn().mockReturnValue(queryBuilder),
    };

    // Query filters status = 'published' on list
    await fetchPublishedPackages();
    expect(queryBuilder.eq).toHaveBeenCalledWith("status", "published");

    // When a package is unpublished/archived in DB, maybeSingle returns null so page triggers 404
    const res = await fetchPublishedPackageBySlug("archived-secret-package");
    expect(res.data).toBeNull();
    expect(queryBuilder.eq).toHaveBeenCalledWith("status", "published");

    publicMock.client = null;
  });

  it("keeps fallback catalog destinations & packages non-empty and properly ordered", () => {
    expect(FALLBACK_DESTINATIONS.map((d) => d.sort_order)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
    expect(FALLBACK_PACKAGES.map((p) => p.sort_order)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
  });
});
