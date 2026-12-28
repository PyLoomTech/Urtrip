import type { Locale } from "@/types/database";

export const LOCALE_COOKIE_NAME = "urtrip_locale";
export const SUPPORTED_LOCALES: readonly Locale[] = ["en", "hi"] as const;
export const DEFAULT_LOCALE: Locale = "en";

export function normalizeLocale(value: string | undefined | null): Locale {
  if (value === "hi") return "hi";
  return "en";
}

/**
 * Selects the localized string field (`<prefix>_en` or `<prefix>_hi`) from a CMS record,
 * falling back to English if the Hindi field is null/empty.
 */
export function pickLocalized<T extends Record<string, unknown>>(
  record: T,
  fieldPrefix: string,
  locale: Locale
): string {
  const primaryKey = `${fieldPrefix}_${locale}`;
  const fallbackKey = `${fieldPrefix}_en`;
  const primaryValue = record[primaryKey];
  if (typeof primaryValue === "string" && primaryValue.trim().length > 0) {
    return primaryValue;
  }
  const fallbackValue = record[fallbackKey];
  return typeof fallbackValue === "string" ? fallbackValue : "";
}

/**
 * Selects a localized string array (`<prefix>_en` or `<prefix>_hi`) from a CMS record.
 */
export function pickLocalizedArray<T extends Record<string, unknown>>(
  record: T,
  fieldPrefix: string,
  locale: Locale
): string[] {
  const primaryKey = `${fieldPrefix}_${locale}`;
  const fallbackKey = `${fieldPrefix}_en`;
  const primaryValue = record[primaryKey];
  if (Array.isArray(primaryValue) && primaryValue.length > 0) {
    return primaryValue.filter((v): v is string => typeof v === "string");
  }
  const fallbackValue = record[fallbackKey];
  if (Array.isArray(fallbackValue)) {
    return fallbackValue.filter((v): v is string => typeof v === "string");
  }
  return [];
}
