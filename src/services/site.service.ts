import {
  FALLBACK_CMS_BLOCKS,
  FALLBACK_HOMEPAGE_SECTIONS,
  FALLBACK_SITE_SETTINGS,
} from "@/data/seed-fallback";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import type {
  CmsBlock,
  CmsPageKey,
  HomepageSection,
  SiteSettings,
} from "@/types/database";

export interface ServiceResult<T> {
  data: T;
  source: "supabase" | "fallback";
  error?: string;
}

export async function fetchSiteSettings(): Promise<ServiceResult<SiteSettings>> {
  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return { data: FALLBACK_SITE_SETTINGS, source: "fallback" };
  }

  const { data, error } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    return {
      data: FALLBACK_SITE_SETTINGS,
      source: "fallback",
      error: error?.message,
    };
  }

  return { data: data as SiteSettings, source: "supabase" };
}

export async function fetchHomepageSections(): Promise<
  ServiceResult<HomepageSection[]>
> {
  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return { data: FALLBACK_HOMEPAGE_SECTIONS, source: "fallback" };
  }

  const { data, error } = await supabase
    .from("homepage_sections")
    .select("*")
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return {
      data: FALLBACK_HOMEPAGE_SECTIONS,
      source: "fallback",
      error: error?.message,
    };
  }

  return { data: data as HomepageSection[], source: "supabase" };
}

export async function fetchCmsBlocks(
  pageKey: CmsPageKey
): Promise<ServiceResult<CmsBlock[]>> {
  const fallback = FALLBACK_CMS_BLOCKS.filter((b) => b.page_key === pageKey);
  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return { data: fallback, source: "fallback" };
  }

  const { data, error } = await supabase
    .from("cms_blocks")
    .select("*")
    .eq("page_key", pageKey)
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return {
      data: fallback,
      source: "fallback",
      error: error?.message,
    };
  }

  return { data: data as CmsBlock[], source: "supabase" };
}
