import type { BadgeVariant } from "@/types/ui";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  forest: "bg-forest-soft text-forest border-forest/15",
  gold: "bg-gold-soft text-forest-dark border-gold/40",
  neutral: "bg-surface-subtle text-ink-muted border-border",
  success: "bg-emerald-50 text-emerald-800 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  danger: "bg-red-50 text-red-800 border-red-200",
};

export function Badge({
  variant = "forest",
  children,
  className = "",
}: {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
