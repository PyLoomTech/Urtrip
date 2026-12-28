"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { CalendarClock, RotateCcw, Search } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  LinkButton,
  Select,
} from "@/components/ui";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { pickLocalized } from "@/lib/i18n/config";
import { getPackagePriceDisplay } from "@/lib/pricing";
import type { Destination, TourPackage } from "@/types/database";

export function PackageExplorer({
  packages,
  destinations,
}: {
  packages: TourPackage[];
  destinations: Destination[];
}) {
  const { locale, dict } = useLocale();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDestination, setSelectedDestination] = useState("all");
  const [selectedDuration, setSelectedDuration] = useState("all");

  const destinationNameMap = useMemo(
    () =>
      Object.fromEntries(
        destinations.map((d) => [
          d.slug,
          pickLocalized(d as unknown as Record<string, unknown>, "name", locale),
        ])
      ),
    [destinations, locale]
  );

  const destinationOptions = useMemo(
    () => [
      { value: "all", label: dict.packages.allDestinations },
      ...destinations.map((d) => ({
        value: d.slug,
        label: pickLocalized(
          d as unknown as Record<string, unknown>,
          "name",
          locale
        ),
      })),
    ],
    [destinations, dict.packages.allDestinations, locale]
  );

  const durationOptions = [
    { value: "all", label: dict.packages.allDurations },
    { value: "short", label: dict.packages.durationShort },
    { value: "medium", label: dict.packages.durationMedium },
    { value: "long", label: dict.packages.durationLong },
    { value: "custom", label: dict.packages.durationCustom },
  ];

  const filteredPackages = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return packages.filter((pkg) => {
      const record = pkg as unknown as Record<string, unknown>;
      const title = pickLocalized(record, "title", locale).toLowerCase();
      const shortDesc = pickLocalized(
        record,
        "short_description",
        locale
      ).toLowerCase();

      if (query && !title.includes(query) && !shortDesc.includes(query)) {
        return false;
      }

      if (
        selectedDestination !== "all" &&
        !pkg.destination_slugs.includes(selectedDestination)
      ) {
        return false;
      }

      if (selectedDuration === "custom") {
        return pkg.is_custom_duration;
      }
      if (selectedDuration === "short") {
        return !pkg.is_custom_duration && (pkg.days ?? 0) <= 4;
      }
      if (selectedDuration === "medium") {
        return (
          !pkg.is_custom_duration &&
          (pkg.days ?? 0) >= 5 &&
          (pkg.days ?? 0) <= 6
        );
      }
      if (selectedDuration === "long") {
        return !pkg.is_custom_duration && (pkg.days ?? 0) >= 7;
      }

      return true;
    });
  }, [packages, searchQuery, selectedDestination, selectedDuration, locale]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedDestination !== "all" ||
    selectedDuration !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedDestination("all");
    setSelectedDuration("all");
  };

  return (
    <div className="space-y-8">
      {/* Search & Filter Bar */}
      <Card className="bg-surface-subtle">
        <CardContent className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <div className="relative">
              <Input
                label={dict.nav.packages}
                placeholder={dict.packages.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
              <Search
                className="pointer-events-none absolute bottom-3 left-3.5 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <Select
              label={dict.packages.filterDestinationLabel}
              options={destinationOptions}
              value={selectedDestination}
              onChange={(e) => setSelectedDestination(e.target.value)}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              label={dict.packages.filterDurationLabel}
              options={durationOptions}
              value={selectedDuration}
              onChange={(e) => setSelectedDuration(e.target.value)}
            />
          </div>

          <div className="md:col-span-1">
            <Button
              variant="outline"
              size="md"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              aria-label={dict.packages.clearFilters}
              title={dict.packages.clearFilters}
              className="w-full"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results Grid */}
      {filteredPackages.length === 0 ? (
        <EmptyState
          title={dict.packages.noMatchesTitle}
          description={dict.packages.noMatchesDescription}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              {hasActiveFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  {dict.packages.clearFilters}
                </Button>
              ) : null}
              <LinkButton href={`/${locale}/contact`} variant="primary">
                {dict.home.primaryCta}
              </LinkButton>
            </div>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPackages.map((pkg) => {
            const record = pkg as unknown as Record<string, unknown>;
            const title = pickLocalized(record, "title", locale);
            const shortDesc = pickLocalized(record, "short_description", locale);
            const durationLabel = pickLocalized(record, "duration_label", locale);
            const priceInfo = getPackagePriceDisplay(pkg, locale, dict);

            return (
              <Card
                key={pkg.slug}
                className="group flex flex-col overflow-hidden transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-forest-soft">
                  <Image
                    src={pkg.cover_image_url || "/images/destinations/pokhara.jpg"}
                    alt={title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <CardContent className="flex flex-1 flex-col p-6">
                  <Badge variant="forest" className="w-fit">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{durationLabel}</span>
                  </Badge>
                  <h2 className="mt-3 text-lg font-bold text-ink">{title}</h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
                    {shortDesc}
                  </p>

                  {pkg.destination_slugs.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pkg.destination_slugs.map((slug) => (
                        <span
                          key={slug}
                          className="rounded-md bg-surface-subtle px-2 py-0.5 text-xs font-medium text-ink-muted"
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
                  ) : (
                    <p className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-muted">
                      {priceInfo.displayText}
                    </p>
                  )}

                  <div className="mt-5 flex items-center gap-2.5">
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
          })}
        </div>
      )}
    </div>
  );
}
