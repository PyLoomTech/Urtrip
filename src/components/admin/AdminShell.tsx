"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FileText,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MapPin,
  Package,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { Badge, BrandMark, Button, LinkButton } from "@/components/ui";
import { hasPermission, type AdminPermission } from "@/lib/auth/rbac";
import type { AdminRole } from "@/types/database";

interface NavDef {
  href: string;
  label: string;
  permission: AdminPermission;
  icon: typeof LayoutDashboard;
}

const ADMIN_NAV_ITEMS: NavDef[] = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    permission: "dashboard:view",
    icon: LayoutDashboard,
  },
  {
    href: "/admin/packages",
    label: "Tour Packages",
    permission: "packages:manage",
    icon: Package,
  },
  {
    href: "/admin/itineraries",
    label: "Itineraries",
    permission: "itineraries:manage",
    icon: ListChecks,
  },
  {
    href: "/admin/destinations",
    label: "Destinations",
    permission: "destinations:manage",
    icon: MapPin,
  },
  {
    href: "/admin/gallery",
    label: "Gallery",
    permission: "gallery:manage",
    icon: ImageIcon,
  },
  {
    href: "/admin/content",
    label: "Website Content",
    permission: "content:manage",
    icon: FileText,
  },
  {
    href: "/admin/enquiries",
    label: "Enquiries",
    permission: "enquiries:manage",
    icon: Inbox,
  },
  {
    href: "/admin/settings",
    label: "Settings & Admins",
    permission: "settings:site",
    icon: Settings,
  },
];

export function AdminShell({
  adminEmail,
  adminRole,
  children,
}: {
  adminEmail: string | null;
  adminRole: AdminRole | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const visibleItems = ADMIN_NAV_ITEMS.filter((item) =>
    hasPermission(adminRole, item.permission)
  );

  const handleLogout = async () => {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-surface-subtle text-ink lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="border-b border-border bg-forest text-white lg:min-h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-white/15 px-5 py-4">
          <BrandMark href="/admin/dashboard" inverted tagline="UrTrip CMS" />
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex flex-row gap-1 overflow-x-auto p-3 lg:flex-col"
        >
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-white/15 font-semibold text-gold"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-white px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-forest" aria-hidden="true" />
            <span className="text-sm font-semibold text-ink">
              UrTrip Administration
            </span>
            {adminRole ? <Badge variant="forest">{adminRole}</Badge> : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {adminEmail ? (
              <span className="text-xs text-ink-muted">{adminEmail}</span>
            ) : null}
            <LinkButton href="/en" variant="outline" size="sm">
              View Public Site
            </LinkButton>
            <Button
              variant="ghost"
              size="sm"
              loading={signingOut}
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
