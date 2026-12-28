import { CalendarCheck2, CheckCircle2 } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  LinkButton,
  SectionHeading,
} from "@/components/ui";
import { pickLocalized, pickLocalizedArray } from "@/lib/i18n/config";
import { getMessages } from "@/messages";
import { fetchCmsBlocks } from "@/services/site.service";
import type { CmsPageKey, Locale } from "@/types/database";

export async function LegalBlocksView({
  locale,
  pageKey,
  title,
  eyebrow,
}: {
  locale: Locale;
  pageKey: CmsPageKey;
  title: string;
  eyebrow: string;
}) {
  const dict = getMessages(locale);
  const { data: blocks } = await fetchCmsBlocks(pageKey);

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <Badge variant="gold">{eyebrow}</Badge>
        <SectionHeading as="h1" title={title} />
        <p className="text-xs text-ink-muted">{dict.legal.placeholderNotice}</p>
      </div>

      {blocks.length === 0 ? (
        <EmptyState
          title={dict.common.emptyTitle}
          description={dict.common.emptyFallback}
        />
      ) : (
        <div className="space-y-6">
          {blocks.map((block) => {
            const record = block as unknown as Record<string, unknown>;
            const blockTitle = pickLocalized(record, "title", locale);
            const body = pickLocalized(record, "body", locale);
            const bullets = pickLocalizedArray(record, "bullets", locale);

            return (
              <Card key={block.block_key}>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-forest">
                      {blockTitle}
                    </h2>
                    {block.last_reviewed_at ? (
                      <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                        <CalendarCheck2
                          className="h-3.5 w-3.5 text-gold-dark"
                          aria-hidden="true"
                        />
                        {dict.legal.lastReviewedLabel}: {block.last_reviewed_at}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {body}
                  </p>
                  {bullets.length > 0 ? (
                    <ul className="space-y-2">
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

      <div>
        <LinkButton href={`/${locale}`} variant="outline">
          {dict.common.backToHome}
        </LinkButton>
      </div>
    </div>
  );
}
