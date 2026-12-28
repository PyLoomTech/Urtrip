import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";

let cachedPublicClient: SupabaseClient | null = null;

/**
 * Cookie-free Supabase anon client for public published content & sitemap
 * generation. Avoids tying public RSC / sitemap renders to request cookies.
 */
export function getSupabasePublicClient(): SupabaseClient | null {
  const env = getPublicEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }

  if (!cachedPublicClient) {
    cachedPublicClient = createClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );
  }

  return cachedPublicClient;
}
