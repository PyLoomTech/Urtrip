"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { ANALYTICS_CONSENT_COOKIE } from "@/lib/analytics/events";
import { useLocale } from "@/lib/i18n/LocaleProvider";

type ConsentChoice = "pending" | "granted" | "denied";

function readConsentChoice(): ConsentChoice {
  if (typeof document === "undefined") return "pending";
  if (document.cookie.includes(`${ANALYTICS_CONSENT_COOKIE}=granted`)) {
    return "granted";
  }
  if (document.cookie.includes(`${ANALYTICS_CONSENT_COOKIE}=denied`)) {
    return "denied";
  }
  return "pending";
}

export function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  const { locale } = useLocale();
  const [choice, setChoice] = useState<ConsentChoice>(() => readConsentChoice());

  const enabled = Boolean(measurementId && /^G-[A-Z0-9]+$/i.test(measurementId));

  useEffect(() => {
    if (!enabled || choice !== "granted") return;

    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args);
      };
    }

    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
    });
    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      anonymize_ip: true,
      allow_google_signals: false,
    });

    const scriptId = "urtrip-ga4-script";
    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
        measurementId
      )}`;
      document.head.appendChild(script);
    }
  }, [enabled, choice, measurementId]);

  const persistChoice = (next: "granted" | "denied") => {
    document.cookie = `${ANALYTICS_CONSENT_COOKIE}=${next}; Path=/; Max-Age=15552000; SameSite=Lax${
      window.location.protocol === "https:" ? "; Secure" : ""
    }`;
    setChoice(next);
  };

  if (!enabled || choice !== "pending") return null;

  return (
    <aside
      aria-label="Analytics consent"
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-xl rounded-2xl border border-border bg-white p-4 shadow-xl sm:left-5 sm:right-auto"
    >
      <p className="text-xs leading-relaxed text-ink-muted">
        {locale === "hi"
          ? "UrTrip वेबसाइट अनुभव बेहतर बनाने के लिए गोपनीयता-अनुकूल एनालिटिक्स का उपयोग करता है। कोई व्यक्तिगत पूछताछ विवरण साझा नहीं किया जाता।"
          : "UrTrip uses privacy-conscious analytics (without sharing personal enquiry details) to improve trip planning resources."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="primary"
          onClick={() => persistChoice("granted")}
        >
          {locale === "hi" ? "एनालिटिक्स स्वीकार करें" : "Accept Analytics"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => persistChoice("denied")}
        >
          {locale === "hi" ? "केवल आवश्यक" : "Essential Only"}
        </Button>
      </div>
    </aside>
  );
}
