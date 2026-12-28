import { describe, expect, it } from "vitest";
import {
  FALLBACK_CMS_BLOCKS,
  FALLBACK_DESTINATIONS,
  FALLBACK_GALLERY_ITEMS,
  FALLBACK_PACKAGES,
  FALLBACK_TESTIMONIALS,
} from "@/data/seed-fallback";
import { getMessages } from "@/messages";

describe("Phase 2: Public Website Content & Bilingual Completeness", () => {
  it("provides matching English and Hindi message key trees", () => {
    const en = getMessages("en");
    const hi = getMessages("hi");

    expect(Object.keys(en)).toEqual(Object.keys(hi));
    for (const section of Object.keys(en) as (keyof typeof en)[]) {
      expect(Object.keys(en[section])).toEqual(Object.keys(hi[section]));
    }
  });

  it("provides sightseeing, activities, and authentic cover images for all 6 destinations", () => {
    expect(FALLBACK_DESTINATIONS).toHaveLength(6);
    for (const dest of FALLBACK_DESTINATIONS) {
      expect(dest.cover_image_url).toMatch(/^\/images\/destinations\/.+\.jpg$/);
      expect(dest.highlights_en.length).toBeGreaterThan(0);
      expect(dest.highlights_hi.length).toBeGreaterThan(0);
      expect(dest.sightseeing_en.length).toBeGreaterThan(0);
      expect(dest.activities_en.length).toBeGreaterThan(0);
    }
  });

  it("provides day-wise itineraries for all 8 packages without unverified prices shown", () => {
    expect(FALLBACK_PACKAGES).toHaveLength(8);
    for (const pkg of FALLBACK_PACKAGES) {
      expect(pkg.itinerary?.length ?? 0).toBeGreaterThanOrEqual(2);
      expect(pkg.show_price).toBe(false);
    }
  });

  it("marks all sample testimonials explicitly as is_sample = true", () => {
    expect(FALLBACK_TESTIMONIALS.length).toBeGreaterThanOrEqual(1);
    for (const t of FALLBACK_TESTIMONIALS) {
      expect(t.is_sample).toBe(true);
    }
  });

  it("includes CMS blocks for home, about (6), travel_guide (10), and legal pages", () => {
    const countByPage = (key: string) =>
      FALLBACK_CMS_BLOCKS.filter((b) => b.page_key === key).length;

    expect(countByPage("home")).toBe(2);
    expect(countByPage("about")).toBe(6);
    expect(countByPage("travel_guide")).toBe(10);
    expect(countByPage("privacy_policy")).toBe(1);
    expect(countByPage("terms")).toBe(1);
    expect(countByPage("service_partners")).toBe(1);

    const entryDocs = FALLBACK_CMS_BLOCKS.find(
      (b) => b.page_key === "travel_guide" && b.block_key === "documents_entry"
    );
    expect(entryDocs?.last_reviewed_at).toBeTruthy();
  });

  it("includes both photo and video items in gallery seed data", () => {
    expect(FALLBACK_GALLERY_ITEMS.some((g) => g.media_type === "image")).toBe(
      true
    );
    expect(FALLBACK_GALLERY_ITEMS.some((g) => g.media_type === "video")).toBe(
      true
    );
  });
});
