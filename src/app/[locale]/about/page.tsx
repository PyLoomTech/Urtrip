import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Compass } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  LinkButton,
  SectionHeading,
} from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { pickLocalized, pickLocalizedArray } from "@/lib/i18n/config";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/structured-data";
import { getMessages } from "@/messages";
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
    path: "/about",
    title: dict.seo.aboutTitle,
    description: dict.seo.aboutDescription,
  });
}

async function AboutContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);
  const base = `/${locale}`;

  const [blocksRes, settingsRes] = await Promise.all([
    fetchCmsBlocks("about"),
    fetchSiteSettings(),
  ]);

  const blocks = blocksRes.data;
  const aboutSummary = pickLocalized(
    settingsRes.data as unknown as Record<string, unknown>,
    "about_summary",
    locale
  );

  const breadcrumbs = [
    { name: dict.nav.home, href: base },
    { name: dict.nav.about, href: `${base}/about` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <Breadcrumbs items={breadcrumbs} />
      <div className="max-w-3xl space-y-4">
        <Badge variant="forest">{dict.about.eyebrow}</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-forest sm:text-4xl">
          {dict.about.title}
        </h1>
        <p className="text-base leading-relaxed text-ink-muted sm:text-lg">
          {aboutSummary}
        </p>
      </div>

      {blocks.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={dict.common.emptyTitle}
            description={dict.common.emptyFallback}
          />
        </div>
      ) : (
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {blocks.map((block) => {
            const record = block as unknown as Record<string, unknown>;
            const eyebrow = pickLocalized(record, "eyebrow", locale);
            const title = pickLocalized(record, "title", locale);
            const body = pickLocalized(record, "body", locale);
            const bullets = pickLocalizedArray(record, "bullets", locale);

            return (
              <Card key={block.block_key} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-dark">
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    <span>{eyebrow}</span>
                  </div>
                  <h2 className="text-xl font-bold text-forest">{title}</h2>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {body}
                  </p>
                  {bullets.length > 0 ? (
                    <ul className="space-y-2 pt-2">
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

      <div className="mt-14 rounded-2xl border border-border bg-forest p-8 text-white sm:flex sm:items-center sm:justify-between sm:p-10">
        <div className="max-w-xl">
          <SectionHeading
            title={dict.about.ctaTitle}
            className="[&_h2]:text-white"
          />
        </div>
        <div className="mt-6 sm:mt-0">
          <LinkButton href={`${base}/contact`} variant="accent" size="lg">
            <span>{dict.about.ctaButton}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        </div>
      </div>
    </div>
  );
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return <AboutContent params={params} />;
}
