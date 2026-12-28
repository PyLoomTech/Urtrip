import { cookies } from "next/headers";
import { LOCALE_COOKIE_NAME, normalizeLocale } from "@/lib/i18n/config";
import type { Locale } from "@/types/database";

/**
 * Reads the active public language ('en' or 'hi') from request cookies.
 * Must be called inside a dynamic Server Component / Suspense boundary.
 */
export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  return normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);
}
