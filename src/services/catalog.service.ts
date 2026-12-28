import {
  FALLBACK_DESTINATIONS,
  FALLBACK_FAQS,
  FALLBACK_GALLERY_ITEMS,
  FALLBACK_PACKAGES,
  FALLBACK_TESTIMONIALS,
} from "@/data/seed-fallback";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import type { ServiceResult } from "@/services/site.service";
import type {
  Destination,
  FaqItem,
  GalleryItem,
  PackageItineraryDay,
  Testimonial,
  TourPackage,
} from "@/types/database";

export async function fetchPublishedDestinations(): Promise<
  ServiceResult<Destination[]>
> {
  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return {
      data: FALLBACK_DESTINATIONS.filter((d) => d.status === "published"),
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("destinations")
    .select("*")
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return {
      data: FALLBACK_DESTINATIONS.filter((d) => d.status === "published"),
      source: "fallback",
      error: error?.message,
    };
  }

  return { data: data as Destination[], source: "supabase" };
}

export async function fetchPublishedDestinationBySlug(
  slug: string
): Promise<ServiceResult<Destination | null>> {
  const supabase = getSupabasePublicClient();
  if (!supabase) {
    const match =
      FALLBACK_DESTINATIONS.find(
        (d) => d.slug === slug && d.status === "published"
      ) ?? null;
    return { data: match, source: "fallback" };
  }

  const { data, error } = await supabase
    .from("destinations")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    return { data: null, source: "supabase", error: error.message };
  }

  return { data: (data as Destination | null) ?? null, source: "supabase" };
}

export async function fetchPublishedPackages(): Promise<
  ServiceResult<TourPackage[]>
> {
  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return {
      data: FALLBACK_PACKAGES.filter((p) => p.status === "published"),
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("tour_packages")
    .select("*")
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return {
      data: FALLBACK_PACKAGES.filter((p) => p.status === "published"),
      source: "fallback",
      error: error?.message,
    };
  }

  return { data: data as TourPackage[], source: "supabase" };
}

export async function fetchPublishedPackageBySlug(
  slug: string
): Promise<ServiceResult<TourPackage | null>> {
  const supabase = getSupabasePublicClient();
  if (!supabase) {
    const match =
      FALLBACK_PACKAGES.find(
        (p) => p.slug === slug && p.status === "published"
      ) ?? null;
    return { data: match, source: "fallback" };
  }

  const { data: pkg, error } = await supabase
    .from("tour_packages")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    return { data: null, source: "supabase", error: error.message };
  }

  if (!pkg) {
    return { data: null, source: "supabase" };
  }

  const { data: itineraryData } = await supabase
    .from("package_itineraries")
    .select("*")
    .eq("package_id", pkg.id)
    .order("day_number", { ascending: true });

  return {
    data: {
      ...(pkg as TourPackage),
      itinerary: (itineraryData as PackageItineraryDay[] | null) ?? [],
    },
    source: "supabase",
  };
}

export async function resolveSlugRedirect(
  entityType: "package" | "destination",
  oldSlug: string
): Promise<string | null> {
  const supabase = getSupabasePublicClient();
  if (!supabase) return null;

  try {
    const { data } = await supabase
      .from("slug_redirects")
      .select("new_slug")
      .eq("entity_type", entityType)
      .eq("old_slug", oldSlug)
      .maybeSingle();

    return (data?.new_slug as string | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function fetchPublishedFaqs(): Promise<ServiceResult<FaqItem[]>> {
  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return { data: FALLBACK_FAQS, source: "fallback" };
  }

  const { data, error } = await supabase
    .from("faqs")
    .select("*")
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return {
      data: FALLBACK_FAQS,
      source: "fallback",
      error: error?.message,
    };
  }

  return { data: data as FaqItem[], source: "supabase" };
}

export async function fetchPublishedTestimonials(): Promise<
  ServiceResult<Testimonial[]>
> {
  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return { data: FALLBACK_TESTIMONIALS, source: "fallback" };
  }

  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return {
      data: FALLBACK_TESTIMONIALS,
      source: "fallback",
      error: error?.message,
    };
  }

  return { data: data as Testimonial[], source: "supabase" };
}

export async function fetchPublishedGalleryItems(): Promise<
  ServiceResult<GalleryItem[]>
> {
  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return { data: FALLBACK_GALLERY_ITEMS, source: "fallback" };
  }

  const { data, error } = await supabase
    .from("gallery_items")
    .select("*")
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return {
      data: FALLBACK_GALLERY_ITEMS,
      source: "fallback",
      error: error?.message,
    };
  }

  return { data: data as GalleryItem[], source: "supabase" };
}
