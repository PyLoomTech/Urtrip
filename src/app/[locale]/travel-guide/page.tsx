import type { Metadata } from "next";
import { AlertTriangle, CalendarCheck2, CheckCircle2 } from "lucide-react";
import { FaqAccordion } from "@/components/forms/FaqAccordion";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  SectionHeading,
} from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { pickLocalized, pickLocalizedArray } from "@/lib/i18n/config";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
} from "@/lib/seo/structured-data";
import { getMessages } from "@/messages";
import { fetchPublishedFaqs } from "@/services/catalog.service";
import { fetchCmsBlocks, fetchSiteSettings } from "@/services/site.service";
import type { Locale } from "@/types/database";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);

  return buildLocalizedMetadata({
    locale,
    path: "/travel-guide",
    title: dict.seo.travelGuideTitle,
    description: dict.seo.travelGuideDescription,
    keywords: [
      "Nepal trip for Indian tourists",
      "Nepal trip by road from India",
      "India to Nepal travel documents",
    ],
  });
}

async function TravelGuideContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);

  const [blocksRes, faqsRes, settingsRes] = await Promise.all([
    fetchCmsBlocks("travel_guide"),
    fetchPublishedFaqs(),
    fetchSiteSettings(),
  ]);

  const intro = pickLocalized(
    settingsRes.data as unknown as Record<string, unknown>,
    "travel_guide_intro",
    locale
  );

  const base = `/${locale}`;
  const breadcrumbs = [
    { name: dict.nav.home, href: base },
    { name: dict.nav.travelGuide, href: `${base}/travel-guide` },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={buildFaqPageJsonLd(faqsRes.data, locale)} />
      <div className="space-y-4">
        <Breadcrumbs items={breadcrumbs} />
        <SectionHeading
          as="h1"
          eyebrow={dict.travelGuide.eyebrow}
          title={dict.travelGuide.title}
          subtitle={intro || dict.travelGuide.subtitle}
        />
        <div className="flex items-start gap-3 rounded-xl border border-gold/50 bg-gold-soft/55 p-4 text-xs leading-relaxed text-forest-dark sm:text-sm">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark"
            aria-hidden="true"
          />
          <p>{dict.travelGuide.regulatoryNote}</p>
        </div>
      </div>

      {blocksRes.data.length === 0 ? (
        <EmptyState
          title={dict.common.emptyTitle}
          description={dict.common.emptyFallback}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {blocksRes.data.map((block) => {
            const record = block as unknown as Record<string, unknown>;
            const eyebrow = pickLocalized(record, "eyebrow", locale);
            const title = pickLocalized(record, "title", locale);
            const body = pickLocalized(record, "body", locale);
            const bullets = pickLocalizedArray(record, "bullets", locale);

            return (
              <Card key={block.block_key} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="forest">{eyebrow}</Badge>
                    {block.last_reviewed_at ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                        <CalendarCheck2
                          className="h-3.5 w-3.5 text-gold-dark"
                          aria-hidden="true"
                        />
                        {dict.travelGuide.lastReviewedLabel}:{" "}
                        {block.last_reviewed_at}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="text-lg font-bold text-forest">{title}</h2>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {body}
                  </p>
                  {bullets.length > 0 ? (
                    <ul className="space-y-1.5 pt-1">
                      {bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-start gap-2 text-sm text-ink"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                            aria-hidden="true"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* FAQs */}
      <div className="space-y-6 border-t border-border pt-12">
        <SectionHeading
          eyebrow={dict.travelGuide.faqsEyebrow}
          title={dict.travelGuide.faqsTitle}
        />
        {faqsRes.data.length === 0 ? (
          <EmptyState
            title={dict.common.emptyTitle}
            description={dict.common.emptyFallback}
          />
        ) : (
          <FaqAccordion faqs={faqsRes.data} />
        )}
      </div>
    </div>
  );
}

export default async function TravelGuidePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return <TravelGuideContent params={params} />;
}
