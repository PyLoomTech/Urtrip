import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { SUPPORTED_LOCALES } from "@/lib/i18n/config";
import type { Locale } from "@/types/database";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  params,
  children,
}: {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
}) {
  const { locale } = await params;

  if (!SUPPORTED_LOCALES.includes(locale as Locale)) {
    notFound();
  }

  return <AppShell locale={locale as Locale}>{children}</AppShell>;
}
