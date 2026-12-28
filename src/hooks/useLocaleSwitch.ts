"use client";

import { useCallback, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LOCALE_COOKIE_NAME, SUPPORTED_LOCALES } from "@/lib/i18n/config";
import type { Locale } from "@/types/database";

/**
 * Switches between /en/... and /hi/... routes while preserving the current
 * path and query parameters, and persists the language preference cookie.
 */
export function useLocaleSwitch(currentLocale: Locale) {
  const router = useRouter();
  const pathname = usePathname();
  const [isSwitching, startTransition] = useTransition();

  const switchLocale = useCallback(
    (nextLocale: Locale) => {
      if (nextLocale === currentLocale) return;
      document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; Path=/; Max-Age=31536000; SameSite=Lax`;

      const segments = pathname.split("/").filter(Boolean);
      const hasLocalePrefix =
        segments.length > 0 &&
        SUPPORTED_LOCALES.includes(segments[0] as Locale);

      const basePath = hasLocalePrefix
        ? `/${[nextLocale, ...segments.slice(1)].join("/")}`
        : `/${nextLocale}${pathname === "/" ? "" : pathname}`;

      const queryString =
        typeof window !== "undefined"
          ? window.location.search.replace(/^\?/, "")
          : "";
      const nextUrl = queryString ? `${basePath}?${queryString}` : basePath;

      startTransition(() => {
        router.push(nextUrl);
      });
    },
    [currentLocale, pathname, router]
  );

  return { switchLocale, isSwitching };
}
