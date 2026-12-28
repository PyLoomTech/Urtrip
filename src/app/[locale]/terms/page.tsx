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
    path: "/terms",
    title: dict.seo.termsTitle,
    description: dict.seo.termsDescription,
  });
}

async function TermsContent({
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
      pageKey="terms"
      eyebrow={dict.footer.legalHeading}
      title={dict.footer.termsConditions}
    />
  );
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return <TermsContent params={params} />;
}
