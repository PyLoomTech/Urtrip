export type ButtonVariant =
  | "primary"
  | "secondary"
  | "accent"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

export type BadgeVariant =
  | "forest"
  | "gold"
  | "neutral"
  | "success"
  | "warning"
  | "danger";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface DropdownItem {
  id: string;
  label: string;
  href?: string;
  onSelect?: () => void;
  danger?: boolean;
}
