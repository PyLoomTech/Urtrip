import type { Metadata } from "next";
import { LegalBlocksView } from "@/components/forms/LegalBlocksView";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { getMessages } from "@/messages";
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
    path: "/service-partners",
    title: dict.seo.partnersTitle,
    description: dict.seo.partnersDescription,
  });
}

async function ServicePartnersContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = rawLocale === "hi" ? "hi" : "en";
  const dict = getMessages(locale);

  return (
    <LegalBlocksView
      locale={locale}
      pageKey="service_partners"
      eyebrow={dict.footer.legalHeading}
      title={dict.footer.serviceDisclosures}
    />
  );
}

export default async function ServicePartnersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return <ServicePartnersContent params={params} />;
}
