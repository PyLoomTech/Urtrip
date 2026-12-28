import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";

let cachedBrowserClient: SupabaseClient | null = null;

/**
 * Returns a Supabase browser client using public anon credentials,
 * or null if Supabase environment variables have not yet been configured.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  const env = getPublicEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }

  if (!cachedBrowserClient) {
    cachedBrowserClient = createBrowserClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  return cachedBrowserClient;
}
