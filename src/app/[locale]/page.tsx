import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Quote,
  ShieldCheck,
  Utensils,
} from "lucide-react";
import {
  DestinationPreviewCard,
  TourPackagePreviewCard,
} from "@/components/home/ShowcaseCards";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  LinkButton,
  SectionHeading,
} from "@/components/ui";
import { pickLocalized, pickLocalizedArray } from "@/lib/i18n/config";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { buildOrganizationJsonLd } from "@/lib/seo/structured-data";
import { getMessages } from "@/messages";
import {
  fetchPublishedDestinations,
  fetchPublishedPackages,
  fetchPublishedTestimonials,
} from "@/services/catalog.service";
import {
  fetchCmsBlocks,
  fetchHomepageSections,
  fetchSiteSettings,
} from "@/services/site.service";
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
    path: "",
    title: dict.seo.homeTitle,
    description: dict.seo.homeDescription,
    keywords: [
      "Nepal tour packages from India",
      "Nepal trip for Indian tourists",
      "Affordable Nepal holiday packages",
      "Pashupatinath Darshan package",
      "Muktinath tour package from India",
      "Nepal family tour packages",
    ],
    imageUrl: "/images/destinations/hero-nepal.jpg",
    imageAlt: dict.home.heroTitle,
  });
}

async function HomePageContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);
  const base = `/${locale}`;

  const [
    sectionsRes,
    destinationsRes,
    packagesRes,
    homeBlocksRes,
    testimonialsRes,
    settingsRes,
  ] = await Promise.all([
    fetchHomepageSections(),
    fetchPublishedDestinations(),
    fetchPublishedPackages(),
    fetchCmsBlocks("home"),
    fetchPublishedTestimonials(),
    fetchSiteSettings(),
  ]);

  const heroSection = sectionsRes.data.find((s) => s.section_key === "hero");
  const heroTitle = heroSection
    ? pickLocalized(
        heroSection as unknown as Record<string, unknown>,
        "title",
        locale
      )
    : dict.home.heroTitle;
  const heroSubtitle = heroSection
    ? pickLocalized(
        heroSection as unknown as Record<string, unknown>,
        "subtitle",
        locale
      )
    : dict.home.heroSubtitle;
  const heroImage =
    heroSection?.image_url || "/images/destinations/hero-nepal.jpg";

  const destinations = destinationsRes.data;
  const featuredPackages = packagesRes.data.filter((p) => p.is_featured);
  const packagesToShow =
    featuredPackages.length > 0
      ? featuredPackages
      : packagesRes.data.slice(0, 6);

  const destinationNameMap = Object.fromEntries(
    destinations.map((d) => [
      d.slug,
      pickLocalized(d as unknown as Record<string, unknown>, "name", locale),
    ])
  );

  const whyBlock = homeBlocksRes.data.find(
    (b) => b.block_key === "why_choose_urtrip"
  );
  const assistanceBlock = homeBlocksRes.data.find(
    (b) => b.block_key === "india_nepal_assistance"
  );

  const whyBullets = whyBlock
    ? pickLocalizedArray(
        whyBlock as unknown as Record<string, unknown>,
        "bullets",
        locale
      )
    : [];
  const assistanceBullets = assistanceBlock
    ? pickLocalizedArray(
        assistanceBlock as unknown as Record<string, unknown>,
        "bullets",
        locale
      )
    : [];

  const whyIcons = [HeartHandshake, Compass, ShieldCheck, CheckCircle2];
  const assistanceIcons = [Compass, ShieldCheck, Utensils, HeartHandshake, CheckCircle2];

  return (
    <div>
      <JsonLd data={buildOrganizationJsonLd(settingsRes.data, locale)} />
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-forest text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <Badge
              variant="gold"
              className="border-gold/40 bg-white/10 text-gold-light"
            >
              {dict.home.heroBadge}
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
              {heroTitle}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              {heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <LinkButton
                href={`${base}/packages`}
                variant="accent"
                size="lg"
              >
                <span>{dict.home.secondaryCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton
                href={`${base}/contact`}
                variant="outline"
                size="lg"
                className="border-white/35 bg-white/10 text-white hover:border-gold hover:bg-white/15 hover:text-gold"
              >
                {dict.home.primaryCta}
              </LinkButton>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-forest-dark p-2.5 shadow-2xl">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl">
                <Image
                  src={heroImage}
                  alt={heroTitle}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Popular Destinations */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={dict.home.destinationsEyebrow}
          title={dict.home.destinationsTitle}
          subtitle={dict.home.destinationsSubtitle}
          action={
            <Link
              href={`${base}/destinations`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:text-gold-dark"
            >
              <span>{dict.home.viewAllDestinations}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        {destinations.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title={dict.common.emptyTitle}
              description={dict.common.emptyFallback}
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {destinations.map((dest) => (
              <DestinationPreviewCard
                key={dest.slug}
                destination={dest}
                locale={locale}
                exploreLabel={dict.home.exploreDestination}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3. Featured Tour Packages */}
      <section className="border-y border-border bg-surface-subtle">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow={dict.home.packagesEyebrow}
            title={dict.home.packagesTitle}
            subtitle={dict.home.packagesSubtitle}
            action={
              <Link
                href={`${base}/packages`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:text-gold-dark"
              >
                <span>{dict.home.viewAllPackages}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />

          {packagesToShow.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                title={dict.common.emptyTitle}
                description={dict.common.emptyFallback}
              />
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {packagesToShow.map((pkg) => (
                <TourPackagePreviewCard
                  key={pkg.slug}
                  pkg={pkg}
                  locale={locale}
                  dict={dict}
                  destinationNameMap={destinationNameMap}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Why Choose UrTrip? */}
      {whyBlock ? (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow={
              pickLocalized(
                whyBlock as unknown as Record<string, unknown>,
                "eyebrow",
                locale
              ) || dict.home.whyEyebrow
            }
            title={pickLocalized(
              whyBlock as unknown as Record<string, unknown>,
              "title",
              locale
            )}
            subtitle={pickLocalized(
              whyBlock as unknown as Record<string, unknown>,
              "body",
              locale
            )}
          />

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {whyBullets.map((item, idx) => {
              const Icon = whyIcons[idx % whyIcons.length];
              return (
                <Card key={item} className="bg-white">
                  <CardContent>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-soft text-forest">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="mt-4 text-sm font-semibold leading-relaxed text-ink">
                      {item}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 5. India-to-Nepal Travel Assistance */}
      {assistanceBlock ? (
        <section className="border-y border-border bg-forest-soft/60">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <Badge variant="forest">
                  {pickLocalized(
                    assistanceBlock as unknown as Record<string, unknown>,
                    "eyebrow",
                    locale
                  ) || dict.home.assistanceEyebrow}
                </Badge>
                <h2 className="text-2xl font-bold tracking-tight text-forest sm:text-3xl">
                  {pickLocalized(
                    assistanceBlock as unknown as Record<string, unknown>,
                    "title",
                    locale
                  )}
                </h2>
                <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                  {pickLocalized(
                    assistanceBlock as unknown as Record<string, unknown>,
                    "body",
                    locale
                  )}
                </p>
                <div className="pt-2">
                  <LinkButton href={`${base}/travel-guide`} variant="primary">
                    <span>{dict.nav.travelGuide}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </LinkButton>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                {assistanceBullets.map((point, idx) => {
                  const Icon = assistanceIcons[idx % assistanceIcons.length];
                  return (
                    <div
                      key={point}
                      className="flex items-start gap-3 rounded-xl border border-border bg-white p-4"
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-soft text-forest-dark">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-medium leading-relaxed text-ink">
                        {point}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* 6. Customer Experiences (CMS-managed; sample entries clearly labelled) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={dict.home.testimonialsEyebrow}
          title={dict.home.testimonialsTitle}
          subtitle={dict.home.testimonialsSubtitle}
        />

        {testimonialsRes.data.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title={dict.common.emptyTitle}
              description={dict.common.emptyFallback}
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {testimonialsRes.data.map((item) => (
              <Card key={item.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <Quote
                      className="h-6 w-6 text-gold"
                      aria-hidden="true"
                    />
                    {item.is_sample ? (
                      <Badge variant="gold">{dict.home.sampleBadge}</Badge>
                    ) : null}
                  </div>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-ink-muted">
                    {pickLocalized(
                      item as unknown as Record<string, unknown>,
                      "quote",
                      locale
                    )}
                  </p>
                  <div className="mt-5 border-t border-border pt-4">
                    <p className="text-sm font-semibold text-ink">
                      {item.author_name}
                    </p>
                    <p className="text-xs text-ink-muted">{item.author_city}</p>
                    <p className="mt-1 text-xs font-medium text-forest">
                      {pickLocalized(
                        item as unknown as Record<string, unknown>,
                        "trip_taken",
                        locale
                      )}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 7. Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-forest px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">
            {dict.home.finalCtaTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
            {dict.home.finalCtaSubtitle}
          </p>
          <div className="mt-6">
            <LinkButton href={`${base}/contact`} variant="accent" size="lg">
              <span>{dict.home.finalCtaButton}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>
        </div>
      </section>
    </div>
  );
}

export default async function LocaleHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return <HomePageContent params={params} />;
}
