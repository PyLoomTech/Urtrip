import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarClock, MapPin } from "lucide-react";
import { Badge, Card, CardContent, LinkButton } from "@/components/ui";
import { pickLocalized } from "@/lib/i18n/config";
import { getPackagePriceDisplay } from "@/lib/pricing";
import type { Messages } from "@/messages";
import type { Destination, Locale, TourPackage } from "@/types/database";

export function DestinationPreviewCard({
  destination,
  locale,
  exploreLabel,
}: {
  destination: Destination;
  locale: Locale;
  exploreLabel: string;
}) {
  const record = destination as unknown as Record<string, unknown>;
  const name = pickLocalized(record, "name", locale);
  const summary = pickLocalized(record, "summary", locale);
  const region = pickLocalized(record, "region", locale);

  return (
    <Card className="group flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-forest-soft">
        <Image
          src={
            destination.cover_image_url || "/images/destinations/kathmandu.jpg"
          }
          alt={name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <CardContent className="flex flex-1 flex-col">
        <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
          <MapPin className="h-3.5 w-3.5 text-gold-dark" aria-hidden="true" />
          <span>{region}</span>
        </div>
        <h3 className="mt-2 text-lg font-bold text-forest">{name}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
          {summary}
        </p>
        <Link
          href={`/${locale}/destinations/${destination.slug}`}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:text-gold-dark"
        >
          <span>{exploreLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}

export function TourPackagePreviewCard({
  pkg,
  locale,
  dict,
  destinationNameMap,
}: {
  pkg: TourPackage;
  locale: Locale;
  dict: Messages;
  destinationNameMap?: Record<string, string>;
}) {
  const record = pkg as unknown as Record<string, unknown>;
  const title = pickLocalized(record, "title", locale);
  const shortDesc = pickLocalized(record, "short_description", locale);
  const durationLabel = pickLocalized(record, "duration_label", locale);

  const priceInfo = getPackagePriceDisplay(pkg, locale, dict);

  return (
    <Card className="group flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-forest-soft">
        <Image
          src={pkg.cover_image_url || "/images/destinations/pokhara.jpg"}
          alt={title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <CardContent className="flex flex-1 flex-col p-5">
        <Badge variant="forest" className="w-fit">
          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{durationLabel}</span>
        </Badge>
        <h3 className="mt-3 text-base font-bold text-ink">{title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
          {shortDesc}
        </p>

        {destinationNameMap && pkg.destination_slugs.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {pkg.destination_slugs.slice(0, 3).map((slug) => (
              <span
                key={slug}
                className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-muted"
              >
                {destinationNameMap[slug] ?? slug}
              </span>
            ))}
          </div>
        ) : null}

        {priceInfo.showNumericPrice ? (
          <p className="mt-3 rounded-lg border border-gold/40 bg-gold-soft px-3 py-1.5 text-xs font-semibold text-forest-dark">
            {priceInfo.displayText}
          </p>
        ) : null}

        <div className="mt-4 flex items-center gap-2">
          <LinkButton
            href={`/${locale}/packages/${pkg.slug}`}
            variant="outline"
            size="sm"
            className="flex-1"
          >
            {dict.home.viewPackageDetails}
          </LinkButton>
          <LinkButton
            href={`/${locale}/contact?package=${encodeURIComponent(pkg.slug)}`}
            variant="primary"
            size="sm"
            className="flex-1"
          >
            {dict.home.getQuoteForPackage}
          </LinkButton>
        </div>
      </CardContent>
    </Card>
  );
}
