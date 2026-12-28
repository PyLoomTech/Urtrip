import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export interface DashboardMetrics {
  totalEnquiries: number;
  newEnquiries: number;
  contactedEnquiries: number;
  convertedEnquiries: number;
  publishedPackages: number;
  publishedDestinations: number;
}

export async function fetchDashboardMetrics(): Promise<{
  metrics: DashboardMetrics;
  recentEnquiries: Record<string, unknown>[];
  configured: boolean;
}> {
  const adminDb = getSupabaseAdminClient();
  if (!adminDb) {
    return {
      configured: false,
      metrics: {
        totalEnquiries: 0,
        newEnquiries: 0,
        contactedEnquiries: 0,
        convertedEnquiries: 0,
        publishedPackages: 0,
        publishedDestinations: 0,
      },
      recentEnquiries: [],
    };
  }

  const [
    totalEnq,
    newEnq,
    contactedEnq,
    convertedEnq,
    pubPkgs,
    pubDests,
    recentEnq,
  ] = await Promise.all([
    adminDb.from("enquiries").select("id", { count: "exact", head: true }),
    adminDb
      .from("enquiries")
      .select("id", { count: "exact", head: true })
      .eq("enquiry_status", "new"),
    adminDb
      .from("enquiries")
      .select("id", { count: "exact", head: true })
      .eq("enquiry_status", "contacted"),
    adminDb
      .from("enquiries")
      .select("id", { count: "exact", head: true })
      .eq("enquiry_status", "converted"),
    adminDb
      .from("tour_packages")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    adminDb
      .from("destinations")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    adminDb
      .from("enquiries")
      .select(
        "id, full_name, whatsapp_number, travelling_from, preferred_destination, travel_date, number_of_travellers, estimated_budget_inr, enquiry_status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  return {
    configured: true,
    metrics: {
      totalEnquiries: totalEnq.count ?? 0,
      newEnquiries: newEnq.count ?? 0,
      contactedEnquiries: contactedEnq.count ?? 0,
      convertedEnquiries: convertedEnq.count ?? 0,
      publishedPackages: pubPkgs.count ?? 0,
      publishedDestinations: pubDests.count ?? 0,
    },
    recentEnquiries: (recentEnq.data as Record<string, unknown>[] | null) ?? [],
  };
}

export async function syncPackageTranslations(
  db: SupabaseClient,
  packageId: string,
  pkg: Record<string, unknown>
): Promise<void> {
  try {
    await db.from("package_translations").upsert(
      [
        {
          package_id: packageId,
          locale: "en",
          title: pkg.title_en,
          short_description: pkg.short_description_en,
          description: pkg.description_en,
          duration_label: pkg.duration_label_en,
          highlights: pkg.highlights_en ?? [],
          accommodation: pkg.accommodation_en ?? [],
          transportation: pkg.transportation_en,
          inclusions: pkg.inclusions_en ?? [],
          exclusions: pkg.exclusions_en ?? [],
          price_label: pkg.price_label_en,
          price_note: pkg.price_note_en,
          seo_title: pkg.seo_title_en ?? null,
          seo_description: pkg.seo_description_en ?? null,
        },
        {
          package_id: packageId,
          locale: "hi",
          title: pkg.title_hi,
          short_description: pkg.short_description_hi,
          description: pkg.description_hi,
          duration_label: pkg.duration_label_hi,
          highlights: pkg.highlights_hi ?? [],
          accommodation: pkg.accommodation_hi ?? [],
          transportation: pkg.transportation_hi,
          inclusions: pkg.inclusions_hi ?? [],
          exclusions: pkg.exclusions_hi ?? [],
          price_label: pkg.price_label_hi,
          price_note: pkg.price_note_hi,
          seo_title: pkg.seo_title_hi ?? null,
          seo_description: pkg.seo_description_hi ?? null,
        },
      ],
      { onConflict: "package_id,locale" }
    );
  } catch {
    // Graceful when normalized table migration hasn't been applied yet
  }
}

export async function syncDestinationTranslations(
  db: SupabaseClient,
  destinationId: string,
  dest: Record<string, unknown>
): Promise<void> {
  try {
    await db.from("destination_translations").upsert(
      [
        {
          destination_id: destinationId,
          locale: "en",
          name: dest.name_en,
          tagline: dest.tagline_en,
          summary: dest.summary_en,
          description: dest.description_en,
          highlights: dest.highlights_en ?? [],
          sightseeing: dest.sightseeing_en ?? [],
          activities: dest.activities_en ?? [],
          best_time: dest.best_time_en,
          travel_tips: dest.travel_tips_en,
          region: dest.region_en,
          seo_title: dest.seo_title_en ?? null,
          seo_description: dest.seo_description_en ?? null,
        },
        {
          destination_id: destinationId,
          locale: "hi",
          name: dest.name_hi,
          tagline: dest.tagline_hi,
          summary: dest.summary_hi,
          description: dest.description_hi,
          highlights: dest.highlights_hi ?? [],
          sightseeing: dest.sightseeing_hi ?? [],
          activities: dest.activities_hi ?? [],
          best_time: dest.best_time_hi,
          travel_tips: dest.travel_tips_hi,
          region: dest.region_hi,
          seo_title: dest.seo_title_hi ?? null,
          seo_description: dest.seo_description_hi ?? null,
        },
      ],
      { onConflict: "destination_id,locale" }
    );
  } catch {
    // Graceful when normalized table migration hasn't been applied yet
  }
}

export async function syncItineraryTranslations(
  db: SupabaseClient,
  itineraryId: string,
  day: Record<string, unknown>
): Promise<void> {
  try {
    await db.from("package_itinerary_translations").upsert(
      [
        {
          itinerary_id: itineraryId,
          locale: "en",
          title: day.title_en,
          description: day.description_en,
          activities: day.activities_en ?? [],
          meals: day.meals_en ?? null,
          stay: day.stay_en ?? null,
          transportation: day.transportation_en ?? null,
        },
        {
          itinerary_id: itineraryId,
          locale: "hi",
          title: day.title_hi,
          description: day.description_hi,
          activities: day.activities_hi ?? [],
          meals: day.meals_hi ?? null,
          stay: day.stay_hi ?? null,
          transportation: day.transportation_hi ?? null,
        },
      ],
      { onConflict: "itinerary_id,locale" }
    );
  } catch {
    // Graceful when normalized table migration hasn't been applied yet
  }
}

/**
 * Prevents CSV formula injection (=, +, -, @, tab, CR) and quotes fields cleanly.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
