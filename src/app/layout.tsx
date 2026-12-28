import type { Metadata } from "next";
import { Noto_Sans_Devanagari, Plus_Jakarta_Sans } from "next/font/google";
import { getPublicEnv } from "@/lib/env";
import { getSiteBaseUrl } from "@/lib/seo/metadata";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export function generateMetadata(): Metadata {
  const env = getPublicEnv();
  return {
    metadataBase: new URL(getSiteBaseUrl()),
    title: {
      default: "UrTrip — Your Trip. Your Way. Explore Nepal.",
      template: "%s | UrTrip",
    },
    description:
      "Enquiry-driven Nepal travel discovery and customized tour planning for Indian tourists.",
    ...(env.NEXT_PUBLIC_GSC_VERIFICATION
      ? {
          verification: {
            google: env.NEXT_PUBLIC_GSC_VERIFICATION,
          },
        }
      : {}),
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${notoDevanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-surface text-ink">{children}</body>
    </html>
  );
}
