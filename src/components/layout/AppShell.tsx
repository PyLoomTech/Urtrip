import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { WhatsAppFloat } from "@/components/layout/WhatsAppFloat";
import { getPublicEnv } from "@/lib/env";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { fetchPublishedDestinations } from "@/services/catalog.service";
import { fetchSiteSettings } from "@/services/site.service";
import type { Locale } from "@/types/database";

export async function AppShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const [settingsResult, destinationsResult] = await Promise.all([
    fetchSiteSettings(),
    fetchPublishedDestinations(),
  ]);

  const settings = settingsResult.data;
  const destinations = destinationsResult.data;
  const gaMeasurementId = getPublicEnv().NEXT_PUBLIC_GA_MEASUREMENT_ID;

  return (
    <LocaleProvider initialLocale={locale}>
      <div className="flex min-h-screen flex-col bg-surface text-ink">
        <Header settings={settings} />
        <main className="flex-1">{children}</main>
        <Footer settings={settings} destinations={destinations} />
        <WhatsAppFloat settings={settings} />
        <GoogleAnalytics measurementId={gaMeasurementId} />
      </div>
    </LocaleProvider>
  );
}
