"use client";

import { useEffect } from "react";
import { trackAnalyticsEvent } from "@/lib/analytics/events";
import type { Locale } from "@/types/database";

export function PackageViewTracker({
  locale,
  packageSlug,
  durationLabel,
}: {
  locale: Locale;
  packageSlug: string;
  durationLabel: string;
}) {
  useEffect(() => {
    trackAnalyticsEvent("package_detail_view", {
      locale,
      package_slug: packageSlug,
      duration: durationLabel,
    });
  }, [locale, packageSlug, durationLabel]);

  return null;
}
