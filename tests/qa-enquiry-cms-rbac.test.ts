import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminRole } from "@/types/database";

const mockState = vi.hoisted(() => ({
  authUser: null as null | { id: string; email: string },
  profileRole: null as null | { role: AdminRole; is_active: boolean; full_name: string },
  resendError: null as null | { message: string },
  sentEmails: [] as Record<string, unknown>[],
  enquiries: [] as Record<string, unknown>[],
  packages: [
    {
      id: "11111111-1111-4111-8111-111111111111",
      slug: "nepal-weekend-tour",
      title_en: "Nepal Weekend Tour",
      title_hi: "नेपाल सप्ताहांत यात्रा",
      short_description_en: "A calm weekend tour of Kathmandu Valley.",
      short_description_hi: "काठमांडू घाटी की शांत सप्ताहांत यात्रा।",
      description_en: "Detailed Nepal weekend tour covering Kathmandu temples and heritage.",
      description_hi: "काठमांडू मंदिरों और विरासत को कवर करने वाली विस्तृत यात्रा।",
      nights: 2,
      days: 3,
      is_custom_duration: false,
      duration_label_en: "2 Nights / 3 Days",
      duration_label_hi: "2 रातें / 3 दिन",
      category: "Weekend",
      travel_type: "Private Tour",
      highlights_en: ["Pashupatinath"],
      highlights_hi: ["पशुपतिनाथ"],
      destination_slugs: ["kathmandu"],
      cover_image_url: "/images/destinations/kathmandu.jpg",
      gallery_images: [],
      accommodation_en: ["3-star hotel"],
      accommodation_hi: ["3-स्टार होटल"],
      transportation_en: "Private AC vehicle",
      transportation_hi: "निजी एसी वाहन",
      inclusions_en: ["Breakfast"],
      inclusions_hi: ["नाश्ता"],
      exclusions_en: ["Flights"],
      exclusions_hi: ["उड़ानें"],
      pricing_mode: "request_quote",
      currency: "INR",
      starting_price_inr: null,
      price_label_en: "Request Quote",
      price_label_hi: "कोटेशन मांगें",
      price_note_en: "Custom quotation on request.",
      price_note_hi: "अनुरोध पर कोटेशन।",
      show_price: false,
      availability_status: "on_request",
      is_featured: true,
      sort_order: 1,
      status: "published",
    },
  ] as Record<string, unknown>[],
  itineraries: [
    {
      id: "22222222-2222-4222-8222-222222222221",
      package_id: "11111111-1111-4111-8111-111111111111",
      day_number: 1,
      title_en: "Arrival in Kathmandu",
      title_hi: "काठमांडू आगमन",
      description_en: "Airport welcome and evening temple visit.",
      description_hi: "हवाई अड्डे पर स्वागत और संध्या दर्शन।",
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      package_id: "11111111-1111-4111-8111-111111111111",
      day_number: 2,
      title_en: "Kathmandu Heritage",
      title_hi: "काठमांडू विरासत",
      description_en: "Full-day sacred temples and stupas tour.",
      description_hi: "पवित्र मंदिरों और स्तूपों का पूरे दिन का भ्रमण।",
    },
  ] as Record<string, unknown>[],
  destinations: [] as Record<string, unknown>[],
  faqs: [] as Record<string, unknown>[],
  galleryItems: [] as Record<string, unknown>[],
  homepageSections: [
    {
      id: "33333333-3333-4333-8333-333333333333",
      section_key: "hero",
      heading_en: "Discover the Magic of Nepal",
      heading_hi: "नेपाल के जादू को जानें",
    },
  ] as Record<string, unknown>[],
  forceDbInsertError: null as null | string,
  adminDbUnavailable: false,
}));

function createQueryChain(table: string) {
  const filters: { type: string; col?: string; val?: unknown }[] = [];
  let action: "select" | "insert" | "update" | "delete" = "select";
  let payload: Record<string, unknown> | Record<string, unknown>[] | null = null;

  const getStore = () => {
    if (table === "enquiries") return mockState.enquiries;
    if (table === "tour_packages") return mockState.packages;
    if (table === "package_itineraries") return mockState.itineraries;
    if (table === "destinations") return mockState.destinations;
    if (table === "faqs") return mockState.faqs;
    if (table === "gallery_items") return mockState.galleryItems;
    if (table === "homepage_sections") return mockState.homepageSections;
    return [];
  };

  const applyFilters = (rows: Record<string, unknown>[]) =>
    rows.filter((row) =>
      filters.every((f) => {
        if (f.type === "eq" && f.col) return row[f.col] === f.val;
        if (f.type === "gte" && f.col) {
          return String(row[f.col] ?? "") >= String(f.val ?? "");
        }
        return true;
      })
    );

  const execute = (): {
    data: unknown;
    error: { message: string } | null;
    count?: number;
  } => {
    if (table === "profiles") {
      return { data: mockState.profileRole, error: null };
    }
    if (table === "audit_logs" || table === "slug_redirects" || table.endsWith("_translations")) {
      return { data: [], error: null };
    }

    const store = getStore();
    if (action === "insert" && payload) {
      if (mockState.forceDbInsertError && table === "enquiries") {
        return { data: null, error: { message: mockState.forceDbInsertError } };
      }
      const items = Array.isArray(payload) ? payload : [payload];
      const inserted = items.map((item) => ({
        id: (item.id as string | undefined) || crypto.randomUUID(),
        created_at: new Date().toISOString(),
        ...item,
      }));
      store.push(...inserted);
      return {
        data: Array.isArray(payload) ? inserted : inserted[0],
        error: null,
      };
    }

    if (action === "update" && payload && !Array.isArray(payload)) {
      const matches = applyFilters(store);
      for (const m of matches) {
        Object.assign(m, payload);
      }
      return { data: matches[0] ?? null, error: null };
    }

    if (action === "delete") {
      const matches = applyFilters(store);
      for (const m of matches) {
        const idx = store.indexOf(m);
        if (idx >= 0) store.splice(idx, 1);
      }
      return { data: matches[0] ?? null, error: null };
    }

    const matched = applyFilters(store);
    return { data: matched, error: null, count: matched.length };
  };

  const chain: Record<string, unknown> = {
    select: () => chain,
    insert: (data: Record<string, unknown> | Record<string, unknown>[]) => {
      action = "insert";
      payload = data;
      return chain;
    },
    update: (data: Record<string, unknown>) => {
      action = "update";
      payload = data;
      return chain;
    },
    delete: () => {
      action = "delete";
      return chain;
    },
    upsert: () => {
      action = "insert";
      return chain;
    },
    eq: (col: string, val: unknown) => {
      filters.push({ type: "eq", col, val });
      return chain;
    },
    gte: (col: string, val: unknown) => {
      filters.push({ type: "gte", col, val });
      return chain;
    },
    lte: () => chain,
    ilike: () => chain,
    or: () => chain,
    in: () => chain,
    order: () => chain,
    limit: () => chain,
    range: () => {
      const res = execute();
      return Promise.resolve({
        data: Array.isArray(res.data) ? res.data : [],
        error: res.error,
        count: res.count ?? 0,
      });
    },
    single: () => {
      const res = execute();
      const row = Array.isArray(res.data) ? res.data[0] ?? null : res.data;
      return Promise.resolve({
        data: row,
        error: res.error ?? (!row ? { message: "Not found" } : null),
      });
    },
    maybeSingle: () => {
      const res = execute();
      const row = Array.isArray(res.data) ? res.data[0] ?? null : res.data;
      return Promise.resolve({ data: row, error: res.error });
    },
    then: (resolve: (val: unknown) => void) => resolve(execute()),
  };
  return chain;
}

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
    set: () => {},
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/env.server", () => ({
  getServerEnv: () => ({
    SUPABASE_SERVICE_ROLE_KEY: "test-service-role",
    RESEND_API_KEY: "re_test_key",
    ENQUIRY_NOTIFICATION_TO: "team@urtrip.example",
    ENQUIRY_NOTIFICATION_FROM: "UrTrip <noreply@urtrip.example>",
  }),
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: async (msg: Record<string, unknown>) => {
        if (mockState.resendError) {
          return { data: null, error: mockState.resendError };
        }
        mockState.sentEmails.push(msg);
        return { data: { id: "email-1" }, error: null };
      },
    };
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: mockState.authUser } }),
    },
    from: (table: string) => createQueryChain(table),
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: () => {
    if (mockState.adminDbUnavailable) return null;
    return {
      from: (table: string) => createQueryChain(table),
      rpc: async () => ({ data: null, error: null }),
      auth: {
        admin: {
          createUser: async ({ email }: { email: string }) => ({
            data: { user: { id: "new-admin-id", email } },
            error: null,
          }),
        },
      },
    };
  },
}));

import { POST as submitEnquiryRoute } from "@/app/api/enquiries/route";
import {
  GET as getPackagesRoute,
  POST as postPackageRoute,
  PATCH as patchPackageRoute,
  DELETE as deletePackageRoute,
} from "@/app/api/admin/packages/route";
import {
  PATCH as patchItineraryRoute,
} from "@/app/api/admin/itineraries/route";
import {
  POST as postDestinationRoute,
} from "@/app/api/admin/destinations/route";
import {
  POST as postContentRoute,
  PATCH as patchContentRoute,
} from "@/app/api/admin/content/route";
import {
  POST as postGalleryRoute,
  DELETE as deleteGalleryRoute,
} from "@/app/api/admin/gallery/route";
import {
  GET as getEnquiriesRoute,
  PATCH as patchEnquiriesRoute,
} from "@/app/api/admin/enquiries/route";
import {
  GET as getUsersRoute,
} from "@/app/api/admin/users/route";

function jsonReq(url: string, method: string, body?: unknown, ip = "192.0.2.10") {
  return new Request(url, {
    method,
    headers: {
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("QA Enquiry Workflow & Edge Cases", () => {
  beforeEach(() => {
    mockState.enquiries.length = 0;
    mockState.sentEmails.length = 0;
    mockState.resendError = null;
    mockState.forceDbInsertError = null;
    mockState.adminDbUnavailable = false;
  });

  it("saves valid enquiry to database, sends Resend email, and detects formatted WhatsApp duplicates", async () => {
    const req1 = jsonReq(
      "http://localhost:3000/api/enquiries",
      "POST",
      {
        fullName: "Rohan Deshmukh",
        whatsappNumber: "+91 98765 43210",
        travellingFrom: "Mumbai",
        preferredDestination: "Kathmandu & Pokhara Tour",
        travelDate: "2027-04-15",
        numberOfTravellers: 4,
        estimatedBudgetInr: 75000,
        additionalRequirements: "Pure vegetarian meals needed.",
        locale: "en",
      },
      "198.51.100.11"
    );

    const res1 = await submitEnquiryRoute(req1);
    expect(res1.status).toBe(201);
    const data1 = (await res1.json()) as {
      ok: boolean;
      storedInDatabase: boolean;
      emailStatus: string;
      enquiryId: string;
    };
    expect(data1.ok).toBe(true);
    expect(data1.storedInDatabase).toBe(true);
    expect(data1.emailStatus).toBe("sent");
    expect(mockState.enquiries).toHaveLength(1);
    expect(mockState.enquiries[0].whatsapp_number).toBe("+919876543210");
    expect(mockState.sentEmails).toHaveLength(1);

    // Duplicate submission within 5 min with different WhatsApp spacing
    const reqDup = jsonReq(
      "http://localhost:3000/api/enquiries",
      "POST",
      {
        fullName: "Rohan Deshmukh",
        whatsappNumber: "+919876543210",
        travellingFrom: "Mumbai",
        preferredDestination: "Kathmandu & Pokhara Tour",
        numberOfTravellers: 4,
      },
      "198.51.100.12"
    );
    const resDup = await submitEnquiryRoute(reqDup);
    expect(resDup.status).toBe(201);
    const dataDup = (await resDup.json()) as { emailStatus: string; message: string };
    expect(dataDup.emailStatus).toBe("skipped");
    expect(dataDup.message).toMatch(/already received/i);
    expect(mockState.enquiries).toHaveLength(1);
  });

  it("rejects missing fields, invalid WhatsApp, invalid/past dates, zero travellers, honeypot spam & oversized payload", async () => {
    const cases: { payload: Record<string, unknown>; expectedStatus: number; ip: string }[] = [
      {
        payload: { fullName: "", whatsappNumber: "", travellingFrom: "", preferredDestination: "", numberOfTravellers: 2 },
        expectedStatus: 400,
        ip: "198.51.100.21",
      },
      {
        payload: { fullName: "Aarav", whatsappNumber: "9876543210", travellingFrom: "Delhi", preferredDestination: "Pokhara", numberOfTravellers: 2 },
        expectedStatus: 400,
        ip: "198.51.100.22",
      },
      {
        // Impossible calendar day Feb 30
        payload: { fullName: "Aarav", whatsappNumber: "+919876543210", travellingFrom: "Delhi", preferredDestination: "Pokhara", travelDate: "2027-02-30", numberOfTravellers: 2 },
        expectedStatus: 400,
        ip: "198.51.100.23",
      },
      {
        // Past travel date
        payload: { fullName: "Aarav", whatsappNumber: "+919876543210", travellingFrom: "Delhi", preferredDestination: "Pokhara", travelDate: "2020-01-10", numberOfTravellers: 2 },
        expectedStatus: 400,
        ip: "198.51.100.24",
      },
      {
        // Zero travellers
        payload: { fullName: "Aarav", whatsappNumber: "+919876543210", travellingFrom: "Delhi", preferredDestination: "Pokhara", numberOfTravellers: 0 },
        expectedStatus: 400,
        ip: "198.51.100.25",
      },
      {
        // Spam honeypot populated
        payload: { fullName: "Bot", whatsappNumber: "+919876543210", travellingFrom: "Delhi", preferredDestination: "Pokhara", numberOfTravellers: 2, website: "https://spam.example" },
        expectedStatus: 400,
        ip: "198.51.100.26",
      },
      {
        // Exceeds 16KB body cap
        payload: { fullName: "Aarav", whatsappNumber: "+919876543210", travellingFrom: "Delhi", preferredDestination: "Pokhara", numberOfTravellers: 2, additionalRequirements: "x".repeat(17000) },
        expectedStatus: 413,
        ip: "198.51.100.27",
      },
    ];

    for (const c of cases) {
      const res = await submitEnquiryRoute(
        jsonReq("http://localhost:3000/api/enquiries", "POST", c.payload, c.ip)
      );
      expect(res.status).toBe(c.expectedStatus);
    }
    expect(mockState.enquiries).toHaveLength(0);
  });

  it("handles Resend email failure gracefully while failing loudly on database errors", async () => {
    mockState.resendError = { message: "Resend quota exceeded" };
    const resEmailFail = await submitEnquiryRoute(
      jsonReq(
        "http://localhost:3000/api/enquiries",
        "POST",
        {
          fullName: "Meera Nair",
          whatsappNumber: "+919811112222",
          travellingFrom: "Kochi",
          preferredDestination: "Lumbini",
          numberOfTravellers: 3,
        },
        "198.51.100.31"
      )
    );
    expect(resEmailFail.status).toBe(201);
    const body = (await resEmailFail.json()) as {
      ok: boolean;
      storedInDatabase: boolean;
      emailStatus: string;
    };
    expect(body.ok).toBe(true);
    expect(body.storedInDatabase).toBe(true);
    expect(body.emailStatus).toBe("failed");

    mockState.forceDbInsertError = "Connection refused to PostgreSQL";
    const resDbFail = await submitEnquiryRoute(
      jsonReq(
        "http://localhost:3000/api/enquiries",
        "POST",
        {
          fullName: "Vikram Patel",
          whatsappNumber: "+919822223333",
          travellingFrom: "Ahmedabad",
          preferredDestination: "Chitwan",
          numberOfTravellers: 2,
        },
        "198.51.100.32"
      )
    );
    expect(resDbFail.status).toBe(503);
  });
});

describe("QA CMS Workflows & Server-Side RBAC Enforcement", () => {
  beforeEach(() => {
    mockState.adminDbUnavailable = false;
  });

  it("enforces anonymous 401 and strict least-privilege RBAC across all 3 admin roles", async () => {
    // 1. Anonymous visitor blocked across protected endpoints
    mockState.authUser = null;
    mockState.profileRole = null;
    expect(
      (await getPackagesRoute(jsonReq("http://localhost:3000/api/admin/packages", "GET"))).status
    ).toBe(401);
    expect(
      (await getEnquiriesRoute(jsonReq("http://localhost:3000/api/admin/enquiries", "GET"))).status
    ).toBe(401);
    expect(
      (await getUsersRoute(jsonReq("http://localhost:3000/api/admin/users", "GET"))).status
    ).toBe(401);

    // 2. ENQUIRY_MANAGER can view/update enquiries, blocked from CMS & user management
    mockState.authUser = { id: "em-1", email: "em@urtrip.example" };
    mockState.profileRole = { role: "ENQUIRY_MANAGER", is_active: true, full_name: "Enquiry Staff" };

    expect(
      (await getEnquiriesRoute(jsonReq("http://localhost:3000/api/admin/enquiries", "GET"))).status
    ).toBe(200);
    expect(
      (await getPackagesRoute(jsonReq("http://localhost:3000/api/admin/packages", "GET"))).status
    ).toBe(403);
    expect(
      (await patchItineraryRoute(jsonReq("http://localhost:3000/api/admin/itineraries", "PATCH", {}))).status
    ).toBe(403);
    expect(
      (await getUsersRoute(jsonReq("http://localhost:3000/api/admin/users", "GET"))).status
    ).toBe(403);

    // 3. CONTENT_MANAGER can manage CMS, blocked from enquiries and admin accounts
    mockState.authUser = { id: "cm-1", email: "cm@urtrip.example" };
    mockState.profileRole = { role: "CONTENT_MANAGER", is_active: true, full_name: "Content Staff" };

    expect(
      (await getPackagesRoute(jsonReq("http://localhost:3000/api/admin/packages", "GET"))).status
    ).toBe(200);
    expect(
      (await getEnquiriesRoute(jsonReq("http://localhost:3000/api/admin/enquiries", "GET"))).status
    ).toBe(403);
    expect(
      (await patchEnquiriesRoute(jsonReq("http://localhost:3000/api/admin/enquiries", "PATCH", {}))).status
    ).toBe(403);
    expect(
      (await getUsersRoute(jsonReq("http://localhost:3000/api/admin/users", "GET"))).status
    ).toBe(403);

    // 4. SUPER_ADMIN allowed across all domains
    mockState.authUser = { id: "sa-1", email: "sa@urtrip.example" };
    mockState.profileRole = { role: "SUPER_ADMIN", is_active: true, full_name: "Super Admin" };
    expect(
      (await getUsersRoute(jsonReq("http://localhost:3000/api/admin/users", "GET"))).status
    ).toBe(200);
  });

  it("supports full CMS lifecycle: package create/edit/duplicate/publish/unpublish/delete, itinerary reorder, destination, homepage, FAQ & gallery", async () => {
    mockState.authUser = { id: "cm-1", email: "cm@urtrip.example" };
    mockState.profileRole = { role: "CONTENT_MANAGER", is_active: true, full_name: "Content Staff" };

    // Create package with bilingual Hindi + English content
    const createRes = await postPackageRoute(
      jsonReq("http://localhost:3000/api/admin/packages", "POST", {
        slug: "janakpur-heritage-special",
        title_en: "Janakpur Heritage Special",
        title_hi: "जनकपुर विरासत विशेष यात्रा",
        short_description_en: "Sacred Mithila and Janaki Mandir pilgrimage tour.",
        short_description_hi: "पवित्र मिथिला और जानकी मंदिर तीर्थयात्रा।",
        description_en: "Complete bilingual package for Janakpur Dham pilgrimage from India.",
        description_hi: "भारत से जनकपुर धाम तीर्थयात्रा के लिए संपूर्ण द्विभाषी पैकेज।",
        nights: 2,
        days: 3,
        is_custom_duration: false,
        duration_label_en: "2 Nights / 3 Days",
        duration_label_hi: "2 रातें / 3 दिन",
        category: "Pilgrimage",
        travel_type: "Private Tour",
        highlights_en: ["Janaki Mandir"],
        highlights_hi: ["जानकी मंदिर"],
        destination_slugs: ["janakpur"],
        cover_image_url: "/images/destinations/janakpur.jpg",
        gallery_images: [],
        accommodation_en: ["Heritage hotel"],
        accommodation_hi: ["हेरिटेज होटल"],
        transportation_en: "Private AC cab from Darbhanga",
        transportation_hi: "दरभंगा से निजी एसी कैब",
        inclusions_en: ["Pure veg breakfast"],
        inclusions_hi: ["शुद्ध शाकाहारी नाश्ता"],
        exclusions_en: ["Personal shopping"],
        exclusions_hi: ["व्यक्तिगत खरीदारी"],
        pricing_mode: "request_quote",
        currency: "INR",
        starting_price_inr: null,
        price_label_en: "Quote on request",
        price_label_hi: "अनुरोध पर कोटेशन",
        price_note_en: "Rates depend on group size.",
        price_note_hi: "समूह के अनुसार दरें।",
        show_price: false,
        availability_status: "on_request",
        is_featured: false,
        sort_order: 9,
        status: "draft",
      })
    );
    expect(createRes.status).toBe(201);
    const createdPkg = ((await createRes.json()) as { data: { id: string } }).data;

    // Publish then unpublish package
    const pubRes = await patchPackageRoute(
      jsonReq("http://localhost:3000/api/admin/packages", "PATCH", {
        id: createdPkg.id,
        status: "published",
      })
    );
    expect(pubRes.status).toBe(200);
    expect(
      mockState.packages.find((p) => p.id === createdPkg.id)?.status
    ).toBe("published");

    const unpubRes = await patchPackageRoute(
      jsonReq("http://localhost:3000/api/admin/packages", "PATCH", {
        id: createdPkg.id,
        status: "unpublished",
      })
    );
    expect(unpubRes.status).toBe(200);
    expect(
      mockState.packages.find((p) => p.id === createdPkg.id)?.status
    ).toBe("unpublished");

    // Duplicate package
    const dupRes = await postPackageRoute(
      jsonReq("http://localhost:3000/api/admin/packages", "POST", {
        duplicateFromId: createdPkg.id,
      })
    );
    expect(dupRes.status).toBe(201);

    // Delete duplicated/created package
    const delRes = await deletePackageRoute(
      jsonReq(`http://localhost:3000/api/admin/packages?id=${createdPkg.id}`, "DELETE")
    );
    expect(delRes.status).toBe(200);

    // Reorder itinerary days cleanly
    const reorderRes = await patchItineraryRoute(
      jsonReq("http://localhost:3000/api/admin/itineraries", "PATCH", {
        packageId: "11111111-1111-4111-8111-111111111111",
        orderedDayIds: [
          "22222222-2222-4222-8222-222222222222",
          "22222222-2222-4222-8222-222222222221",
        ],
      })
    );
    expect(reorderRes.status).toBe(200);
    expect(
      mockState.itineraries.find(
        (d) => d.id === "22222222-2222-4222-8222-222222222222"
      )?.day_number
    ).toBe(1);

    // Create Destination, edit Homepage section, add FAQ, create + delete Gallery item
    const destRes = await postDestinationRoute(
      jsonReq("http://localhost:3000/api/admin/destinations", "POST", {
        slug: "bandipur",
        name_en: "Bandipur",
        name_hi: "बंदीपुर",
        tagline_en: "Preserved Newari hilltop town",
        tagline_hi: "संरक्षित नेवारी पहाड़ी शहर",
        summary_en: "Scenic heritage town overlooking Himalayan peaks.",
        summary_hi: "हिमालय की चोटियों का सुंदर विरासत शहर।",
        description_en: "A pedestrian-friendly ridge town rich in Newari culture and mountain views.",
        description_hi: "नेवारी संस्कृति और पर्वत दृश्यों से भरपूर शांत शहर।",
        best_time_en: "October to April",
        best_time_hi: "अक्टूबर से अप्रैल",
        travel_tips_en: "Wear comfortable walking shoes.",
        travel_tips_hi: "आरामदायक जूते पहनें।",
        region_en: "Gandaki Province",
        region_hi: "गंडकी प्रदेश",
        status: "published",
      })
    );
    expect(destRes.status).toBe(201);

    const hpRes = await patchContentRoute(
      jsonReq("http://localhost:3000/api/admin/content", "PATCH", {
        kind: "homepage_section",
        payload: {
          id: "33333333-3333-4333-8333-333333333333",
          section_key: "hero",
          title_en: "Discover Nepal with UrTrip",
          title_hi: "UrTrip के साथ नेपाल की खोज करें",
          subtitle_en: "Tailored pilgrimages and scenic holidays.",
          subtitle_hi: "व्यक्तिगत तीर्थ और पर्वतीय यात्राएं।",
          body_en: "Trusted India-to-Nepal assistance.",
          body_hi: "भारत से नेपाल यात्रा सहायता।",
          cta_label_en: "Explore Packages",
          cta_label_hi: "पैकेज देखें",
          status: "published",
        },
      })
    );
    expect(hpRes.status).toBe(200);

    const faqRes = await postContentRoute(
      jsonReq("http://localhost:3000/api/admin/content", "POST", {
        kind: "faq",
        payload: {
          question_en: "Are Aadhaar cards accepted for overland crossings?",
          question_hi: "क्या सड़क सीमा पार करने के लिए आधार स्वीकार्य है?",
          answer_en: "Carry a valid Indian Passport or Voter ID per official immigration rules.",
          answer_hi: "आधिकारिक नियमों के अनुसार वैध भारतीय पासपोर्ट या मतदाता पहचान पत्र साथ रखें।",
          category: "visa_entry",
          status: "published",
        },
      })
    );
    expect(faqRes.status).toBe(201);

    const galCreate = await postGalleryRoute(
      jsonReq("http://localhost:3000/api/admin/gallery", "POST", {
        title_en: "Phewa Sunset",
        title_hi: "फेवा सूर्यास्त",
        media_type: "image",
        media_url: "/images/destinations/pokhara.jpg",
        category: "destinations",
        status: "published",
      })
    );
    expect(galCreate.status).toBe(201);
    const createdMediaId = ((await galCreate.json()) as { data: { id: string } }).data.id;

    const galDel = await deleteGalleryRoute(
      jsonReq(`http://localhost:3000/api/admin/gallery?id=${createdMediaId}`, "DELETE")
    );
    expect(galDel.status).toBe(200);
  });
});
