"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { pickLocalized } from "@/lib/i18n/config";
import type { FaqItem } from "@/types/database";

export function FaqAccordion({ faqs }: { faqs: FaqItem[] }) {
  const { locale } = useLocale();
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  return (
    <div className="space-y-3">
      {faqs.map((faq) => {
        const record = faq as unknown as Record<string, unknown>;
        const question = pickLocalized(record, "question", locale);
        const answer = pickLocalized(record, "answer", locale);
        const isOpen = openId === faq.id;

        return (
          <Card key={faq.id} className="overflow-hidden">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : faq.id)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-ink hover:bg-surface-subtle sm:text-base"
            >
              <span>{question}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-forest transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen ? (
              <div className="border-t border-border bg-surface-subtle/50 px-6 py-4 text-sm leading-relaxed text-ink-muted">
                {answer}
              </div>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
