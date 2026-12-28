import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { BreadcrumbItem } from "@/lib/seo/structured-data";

export function Breadcrumbs({
  items,
  inverted = false,
}: {
  items: BreadcrumbItem[];
  inverted?: boolean;
}) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol
        className={`flex flex-wrap items-center gap-1.5 text-xs font-medium ${
          inverted ? "text-white/90" : "text-ink-muted"
        }`}
      >
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={item.href} className="inline-flex items-center gap-1.5">
              {idx > 0 ? (
                <ChevronRight
                  className={`h-3.5 w-3.5 ${
                    inverted ? "text-white/70" : "text-ink-muted/60"
                  }`}
                  aria-hidden="true"
                />
              ) : null}
              {isLast ? (
                <span
                  aria-current="page"
                  className={`font-semibold ${
                    inverted ? "text-gold-light" : "text-forest"
                  }`}
                >
                  {item.name}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className={
                    inverted
                      ? "hover:text-gold-light hover:underline"
                      : "hover:text-forest hover:underline"
                  }
                >
                  {item.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
