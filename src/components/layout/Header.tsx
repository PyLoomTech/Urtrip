"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { BrandMark, LinkButton } from "@/components/ui";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { pickLocalized } from "@/lib/i18n/config";
import type { SiteSettings } from "@/types/database";
import type { NavLinkItem } from "@/types/navigation";

export function Header({ settings }: { settings: SiteSettings }) {
  const { locale, dict } = useLocale();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const tagline = pickLocalized(
    settings as unknown as Record<string, unknown>,
    "tagline",
    locale
  );

  const base = `/${locale}`;
  const navItems: NavLinkItem[] = [
    { href: base, label: dict.nav.home, exact: true },
    { href: `${base}/about`, label: dict.nav.about },
    { href: `${base}/destinations`, label: dict.nav.destinations },
    { href: `${base}/packages`, label: dict.nav.packages },
    { href: `${base}/travel-guide`, label: dict.nav.travelGuide },
    { href: `${base}/gallery`, label: dict.nav.gallery },
    { href: `${base}/contact`, label: dict.nav.contact },
  ];

  const isActive = (item: NavLinkItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <BrandMark href={base} tagline={tagline} />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {navItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-forest-soft font-semibold text-forest"
                    : "text-ink-muted hover:bg-surface-subtle hover:text-forest"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher />
          <LinkButton href={`${base}/contact`} size="md" variant="primary">
            {dict.nav.getQuote}
          </LinkButton>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher compact />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? dict.nav.closeMenu : dict.nav.openMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border text-forest hover:bg-surface-subtle"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-border bg-white px-4 pb-5 pt-3 lg:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col space-y-1"
          >
            {navItems.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-forest-soft font-semibold text-forest"
                      : "text-ink-muted hover:bg-surface-subtle hover:text-forest"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <LinkButton
              href={`${base}/contact`}
              onClick={() => setMobileOpen(false)}
              className="mt-2 w-full"
            >
              {dict.nav.getQuote}
            </LinkButton>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
