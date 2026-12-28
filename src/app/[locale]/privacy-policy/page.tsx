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
    path: "/privacy-policy",
    title: dict.seo.privacyTitle,
    description: dict.seo.privacyDescription,
  });
}

async function PrivacyContent({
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
      pageKey="privacy_policy"
      eyebrow={dict.footer.legalHeading}
      title={dict.footer.privacyPolicy}
    />
  );
}

export default async function PrivacyPolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return <PrivacyContent params={params} />;
}
