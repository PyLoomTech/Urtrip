import { describe, expect, it } from "vitest";
import {
  FALLBACK_DESTINATIONS,
  FALLBACK_PACKAGES,
  FALLBACK_SITE_SETTINGS,
} from "@/data/seed-fallback";
import { getPublicEnv, isSupabasePublicConfigured } from "@/lib/env";
import { getServerEnv } from "@/lib/env.server";
import {
  normalizeLocale,
  pickLocalized,
  pickLocalizedArray,
} from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import {
  destinationSchema,
  enquiryInputSchema,
  tourPackageSchema,
} from "@/lib/validation/schemas";
import { getMessages } from "@/messages";

describe("Phase 1: Environment & Security Boundaries", () => {
  it("parses default public environment values safely", () => {
    const env = getPublicEnv();
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(typeof isSupabasePublicConfigured()).toBe("boolean");
  });

  it("reads server env in Node runtime and blocks browser runtime access", () => {
    expect(() => getServerEnv()).not.toThrow();

    const originalWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {};
    try {
      expect(() => getServerEnv()).toThrow(/cannot be called in browser code/i);
    } finally {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = originalWindow;
      }
    }
  });
});

describe("Phase 1: Bilingual (EN / HI) Support & Messages", () => {
  it("normalizes supported locales and defaults unknown values to en", () => {
    expect(normalizeLocale("hi")).toBe("hi");
    expect(normalizeLocale("en")).toBe("en");
    expect(normalizeLocale("fr")).toBe("en");
    expect(normalizeLocale(undefined)).toBe("en");
  });

  it("picks localized CMS strings and arrays with English fallback", () => {
    const sample = {
      title_en: "Kathmandu",
      title_hi: "काठमांडू",
      empty_en: "Only English",
      empty_hi: "",
      highlights_en: ["Pashupatinath"],
      highlights_hi: ["पशुपतिनाथ"],
    };

    expect(pickLocalized(sample, "title", "hi")).toBe("काठमांडू");
    expect(pickLocalized(sample, "empty", "hi")).toBe("Only English");
    expect(pickLocalizedArray(sample, "highlights", "hi")).toEqual([
      "पशुपतिनाथ",
    ]);
  });

  it("provides complete brand tagline and route copy in English and Hindi messages", () => {
    const en = getMessages("en");
    const hi = getMessages("hi");

    expect(en.brand.tagline).toBe("Your Trip. Your Way. Explore Nepal.");
    expect(hi.brand.tagline).toContain("नेपाल");
    expect(hi.nav.home).not.toBe(en.nav.home);
    expect(hi.home.primaryCta).not.toBe(en.home.primaryCta);
    expect(Object.keys(en)).toEqual(Object.keys(hi));
    expect(getDictionary("en").brand.name).toBe("UrTrip");
  });
});

describe("Phase 1: Seed Data & Schema Validation", () => {
  it("contains all 6 required Nepal destinations with valid bilingual schemas", () => {
    const requiredSlugs = [
      "kathmandu",
      "pokhara",
      "muktinath",
      "chitwan",
      "lumbini",
      "janakpur",
    ];
    expect(FALLBACK_DESTINATIONS.map((d) => d.slug)).toEqual(requiredSlugs);
    for (const dest of FALLBACK_DESTINATIONS) {
      const parsed = destinationSchema.safeParse(dest);
      expect(parsed.success, `Destination ${dest.slug} failed validation`).toBe(
        true
      );
    }
  });

  it("contains all 8 required tour packages with placeholder clarity and valid schemas", () => {
    const requiredSlugs = [
      "nepal-weekend-tour",
      "kathmandu-spiritual-tour",
      "kathmandu-pokhara-tour",
      "muktinath-pilgrimage-tour",
      "nepal-family-holiday",
      "nepal-honeymoon-tour",
      "complete-nepal-experience",
      "customized-nepal-tour",
    ];
    expect(FALLBACK_PACKAGES.map((p) => p.slug)).toEqual(requiredSlugs);
    for (const pkg of FALLBACK_PACKAGES) {
      const parsed = tourPackageSchema.safeParse(pkg);
      expect(parsed.success, `Package ${pkg.slug} failed validation`).toBe(
        true
      );
      expect(pkg.show_price).toBe(false);
    }
    expect(FALLBACK_SITE_SETTINGS.is_temporary_branding).toBe(true);
  });

  it("validates enquiry input with Indian WhatsApp numbers and rejects invalid payloads", () => {
    const futureTravelDate = new Date(Date.now() + 30 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const valid = enquiryInputSchema.safeParse({
      fullName: "Aarav Sharma",
      whatsappNumber: "+91 9876543210",
      travellingFrom: "Delhi",
      preferredDestination: "Kathmandu & Pokhara",
      travelDate: futureTravelDate,
      numberOfTravellers: 4,
      estimatedBudgetInr: 75000,
      additionalRequirements: "Pure vegetarian meals preferred.",
      locale: "en",
    });
    expect(valid.success).toBe(true);

    const missingCountryCode = enquiryInputSchema.safeParse({
      fullName: "Aarav Sharma",
      whatsappNumber: "9876543210",
      travellingFrom: "Delhi",
      preferredDestination: "Kathmandu",
      numberOfTravellers: 2,
    });
    expect(missingCountryCode.success).toBe(false);

    const triggeredHoneypot = enquiryInputSchema.safeParse({
      fullName: "Bot User",
      whatsappNumber: "+919876543210",
      travellingFrom: "Mumbai",
      preferredDestination: "Pokhara",
      numberOfTravellers: 2,
      website: "https://spam.example",
    });
    expect(triggeredHoneypot.success).toBe(false);
  });
});
