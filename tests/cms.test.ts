import { describe, expect, it } from "vitest";
import { hasPermission, normalizeAdminRole } from "@/lib/auth/rbac";
import {
  adminProvisionSchema,
  contentStatusSchema,
  currencyCodeSchema,
  destinationSchema,
  enquiryStatusUpdateSchema,
  galleryItemSchema,
  itineraryDaySchema,
  pricingDisplayModeSchema,
  tourPackageSchema,
} from "@/lib/validation/schemas";
import { escapeCsvCell } from "@/services/admin-cms.service";

describe("CMS RBAC & Role Permissions", () => {
  it("normalizes supported admin roles strictly", () => {
    expect(normalizeAdminRole("SUPER_ADMIN")).toBe("SUPER_ADMIN");
    expect(normalizeAdminRole("CONTENT_MANAGER")).toBe("CONTENT_MANAGER");
    expect(normalizeAdminRole("ENQUIRY_MANAGER")).toBe("ENQUIRY_MANAGER");
    expect(normalizeAdminRole("unknown_role")).toBeNull();
  });

  it("grants SUPER_ADMIN full CMS, enquiry, and admin management permissions", () => {
    expect(hasPermission("SUPER_ADMIN", "packages:manage")).toBe(true);
    expect(hasPermission("SUPER_ADMIN", "enquiries:manage")).toBe(true);
    expect(hasPermission("SUPER_ADMIN", "admins:manage")).toBe(true);
    expect(hasPermission("SUPER_ADMIN", "audit:view")).toBe(true);
  });

  it("restricts CONTENT_MANAGER from enquiry and admin account management", () => {
    expect(hasPermission("CONTENT_MANAGER", "packages:manage")).toBe(true);
    expect(hasPermission("CONTENT_MANAGER", "destinations:manage")).toBe(true);
    expect(hasPermission("CONTENT_MANAGER", "itineraries:manage")).toBe(true);
    expect(hasPermission("CONTENT_MANAGER", "gallery:manage")).toBe(true);
    expect(hasPermission("CONTENT_MANAGER", "content:manage")).toBe(true);
    expect(hasPermission("CONTENT_MANAGER", "enquiries:manage")).toBe(false);
    expect(hasPermission("CONTENT_MANAGER", "admins:manage")).toBe(false);
    expect(hasPermission("CONTENT_MANAGER", "audit:view")).toBe(false);
  });

  it("restricts ENQUIRY_MANAGER strictly to dashboard and enquiries", () => {
    expect(hasPermission("ENQUIRY_MANAGER", "dashboard:view")).toBe(true);
    expect(hasPermission("ENQUIRY_MANAGER", "enquiries:manage")).toBe(true);
    expect(hasPermission("ENQUIRY_MANAGER", "enquiries:export")).toBe(true);
    expect(hasPermission("ENQUIRY_MANAGER", "packages:manage")).toBe(false);
    expect(hasPermission("ENQUIRY_MANAGER", "destinations:manage")).toBe(false);
    expect(hasPermission("ENQUIRY_MANAGER", "itineraries:manage")).toBe(false);
    expect(hasPermission("ENQUIRY_MANAGER", "gallery:manage")).toBe(false);
    expect(hasPermission("ENQUIRY_MANAGER", "content:manage")).toBe(false);
    expect(hasPermission("ENQUIRY_MANAGER", "admins:manage")).toBe(false);
  });
});

describe("CMS API Authorization Enforcement", () => {
  it("rejects unauthenticated and unauthorized roles with 401/403 and allows permitted roles", async () => {
    const { evaluateAdminAccess } = await import("@/services/admin-auth.service");

    const unauthGuard = evaluateAdminAccess(
      {
        authenticated: false,
        isAuthorizedAdmin: false,
        supabaseConfigured: true,
        idleExpired: false,
        userId: null,
        email: null,
        fullName: null,
        role: null,
      },
      "packages:manage"
    );
    expect(unauthGuard.ok).toBe(false);
    if (!unauthGuard.ok) {
      expect(unauthGuard.response.status).toBe(401);
    }

    const enquiryMgrSession = {
      authenticated: true,
      isAuthorizedAdmin: true,
      supabaseConfigured: true,
      idleExpired: false,
      userId: "00000000-0000-0000-0000-000000000001",
      email: "enquiries@urtrip.example",
      fullName: "Enquiry Staff",
      role: "ENQUIRY_MANAGER" as const,
    };

    const pkgGuard = evaluateAdminAccess(enquiryMgrSession, "packages:manage");
    expect(pkgGuard.ok).toBe(false);
    if (!pkgGuard.ok) {
      expect(pkgGuard.response.status).toBe(403);
    }

    const adminUsersGuard = evaluateAdminAccess(
      { ...enquiryMgrSession, role: "CONTENT_MANAGER" },
      "admins:manage"
    );
    expect(adminUsersGuard.ok).toBe(false);
    if (!adminUsersGuard.ok) {
      expect(adminUsersGuard.response.status).toBe(403);
    }

    const allowedEnqGuard = evaluateAdminAccess(
      enquiryMgrSession,
      "enquiries:manage"
    );
    expect(allowedEnqGuard.ok).toBe(true);
  });
});

describe("Public Package API Filtering & CMS Schemas", () => {
  it("supports all required publishing states, pricing modes, and INR/NPR currencies", () => {
    for (const status of ["draft", "published", "unpublished", "archived"]) {
      expect(contentStatusSchema.safeParse(status).success).toBe(true);
    }
    for (const mode of [
      "fixed_price",
      "starting_from",
      "request_quote",
      "contact_for_price",
    ]) {
      expect(pricingDisplayModeSchema.safeParse(mode).success).toBe(true);
    }
    expect(currencyCodeSchema.safeParse("INR").success).toBe(true);
    expect(currencyCodeSchema.safeParse("NPR").success).toBe(true);
    expect(currencyCodeSchema.safeParse("USD").success).toBe(false);
  });

  it("validates packages, itinerary days, destinations, gallery items, enquiry updates, and admin provisioning", () => {
    expect(
      tourPackageSchema.safeParse({
        slug: "test-nepal-tour",
        title_en: "Test Nepal Tour",
        title_hi: "टेस्ट नेपाल टूर",
        short_description_en: "A short valid English description.",
        short_description_hi: "एक संक्षिप्त मान्य हिंदी विवरण।",
        description_en: "Detailed description exceeding twenty characters.",
        description_hi: "बीस अक्षरों से अधिक विस्तृत हिंदी विवरण।",
        nights: 2,
        days: 3,
        duration_label_en: "2 Nights / 3 Days",
        duration_label_hi: "2 रातें / 3 दिन",
        transportation_en: "Private AC vehicle",
        transportation_hi: "निजी AC वाहन",
        pricing_mode: "starting_from",
        currency: "INR",
        starting_price_inr: 24999,
        show_price: true,
        price_label_en: "Starting from INR 24,999",
        price_label_hi: "INR 24,999 से शुरू",
        price_note_en: "Per person twin sharing.",
        price_note_hi: "प्रति व्यक्ति साझा आवास।",
        status: "unpublished",
      }).success
    ).toBe(true);

    expect(
      itineraryDaySchema.safeParse({
        day_number: 1,
        title_en: "Arrival in Kathmandu",
        title_hi: "काठमांडू आगमन",
        description_en: "Arrive and transfer to hotel comfortably.",
        description_hi: "आगमन और होटल स्थानांतरण।",
        activities_en: ["Evening Aarti"],
        activities_hi: ["संध्या आरती"],
      }).success
    ).toBe(true);

    expect(
      destinationSchema.safeParse({
        slug: "nagarkot",
        name_en: "Nagarkot",
        name_hi: "नागरकोट",
        tagline_en: "Sunrise ridge near Kathmandu",
        tagline_hi: "काठमांडू के पास सूर्योदय स्थल",
        summary_en: "Panoramic Himalayan sunrise views near Kathmandu.",
        summary_hi: "काठमांडू के पास हिमालयी सूर्योदय के दृश्य।",
        description_en: "Nagarkot is a peaceful hill station east of Kathmandu.",
        description_hi: "नागरकोट काठमांडू के पूर्व में एक शांत पहाड़ी स्थल है।",
        best_time_en: "October to April",
        best_time_hi: "अक्टूबर से अप्रैल",
        travel_tips_en: "Carry warm jackets for sunrise mornings.",
        travel_tips_hi: "सूर्योदय के समय गर्म कपड़े साथ रखें।",
        region_en: "Bagmati Province",
        region_hi: "बागमती प्रांत",
        status: "published",
      }).success
    ).toBe(true);

    expect(
      galleryItemSchema.safeParse({
        title_en: "Himalayan Sunrise",
        title_hi: "हिमालयी सूर्योदय",
        media_type: "image",
        category: "mountains",
        media_url: "/images/destinations/hero-nepal.jpg",
        status: "published",
      }).success
    ).toBe(true);

    expect(
      enquiryStatusUpdateSchema.safeParse({
        enquiry_status: "quotation_prepared",
        note: "Sent 4N/5D quote via WhatsApp.",
      }).success
    ).toBe(true);

    expect(
      adminProvisionSchema.safeParse({
        email: "content@urtrip.example",
        full_name: "Content Editor",
        role: "CONTENT_MANAGER",
        password: "StrongPassword!123",
      }).success
    ).toBe(true);
  });

  it("sanitizes CSV formula injection payloads cleanly", () => {
    expect(escapeCsvCell("=CMD('calc')")).toBe(`"'=CMD('calc')"`);
    expect(escapeCsvCell("+1+2")).toBe(`"'+1+2"`);
    expect(escapeCsvCell(`He said "Namaste"`)).toBe(`"He said ""Namaste"""`);
  });

  it("public packages API returns only published items and 404s non-existent slugs", async () => {
    const { GET } = await import("@/app/api/public/packages/route");
    const listRes = await GET(new Request("http://localhost:3000/api/public/packages"));
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      ok: boolean;
      data: Array<{ status: string }>;
    };
    expect(listJson.ok).toBe(true);
    expect(listJson.data.every((p) => p.status === "published")).toBe(true);

    const missingRes = await GET(
      new Request("http://localhost:3000/api/public/packages?slug=non-existent-draft")
    );
    expect(missingRes.status).toBe(404);
  });
});
