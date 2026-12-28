"use client";

import { Globe } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { Locale } from "@/types/database";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, isSwitching, dict } = useLocale();

  const options: { code: Locale; label: string }[] = [
    { code: "en", label: "EN" },
    { code: "hi", label: "हिंदी" },
  ];

  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle p-1"
      role="group"
      aria-label={dict.nav.languageLabel}
    >
      {!compact ? (
        <Globe
          className="ml-2 mr-1 h-3.5 w-3.5 text-forest"
          aria-hidden="true"
        />
      ) : null}
      {options.map((opt) => {
        const active = locale === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            disabled={isSwitching}
            onClick={() => setLocale(opt.code)}
            aria-pressed={active}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              active
                ? "bg-forest text-white"
                : "text-ink-muted hover:text-forest"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
