"use client";

import { MessageCircle } from "lucide-react";
import { trackAnalyticsEvent } from "@/lib/analytics/events";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { pickLocalized } from "@/lib/i18n/config";
import type { SiteSettings } from "@/types/database";

export function WhatsAppFloat({ settings }: { settings: SiteSettings }) {
  const { locale, dict } = useLocale();

  const digits = settings.whatsapp_number.replace(/\D/g, "");
  if (!digits) return null;

  const message = pickLocalized(
    settings as unknown as Record<string, unknown>,
    "whatsapp_prefill",
    locale
  );
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={dict.common.whatsappTooltip}
      onClick={() =>
        trackAnalyticsEvent("whatsapp_click", {
          locale,
          location: "floating_button",
        })
      }
      className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-forest px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-forest-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
    >
      <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
      <span className="hidden sm:inline">{dict.common.whatsappLabel}</span>
    </a>
  );
}
