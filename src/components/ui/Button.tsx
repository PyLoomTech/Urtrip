import { forwardRef } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ButtonSize, ButtonVariant } from "@/types/ui";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-forest text-white hover:bg-forest-dark focus-visible:ring-gold border border-transparent",
  secondary:
    "bg-forest-soft text-forest hover:bg-forest/15 focus-visible:ring-forest border border-transparent",
  accent:
    "bg-gold text-forest-dark hover:bg-gold-dark hover:text-white focus-visible:ring-forest border border-transparent",
  outline:
    "bg-white text-forest border border-border hover:bg-surface-subtle hover:border-forest/40 focus-visible:ring-gold",
  ghost:
    "bg-transparent text-ink-muted hover:bg-surface-subtle hover:text-forest focus-visible:ring-gold border border-transparent",
  danger:
    "bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-500 border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-lg gap-2",
  lg: "px-6 py-3.5 text-sm rounded-lg gap-2",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className = ""
): string {
  return `inline-flex items-center justify-center font-semibold transition-colors focus:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-55 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim();
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      className = "",
      children,
      type = "button",
      ...props
    },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={`cursor-pointer ${buttonClasses(variant, size, className)}`}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        {children}
      </button>
    );
  }
);

export interface LinkButtonProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link
      href={href}
      className={buttonClasses(variant, size, className)}
      {...props}
    >
      {children}
    </Link>
  );
}
