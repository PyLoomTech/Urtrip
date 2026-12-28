import type { AdminRole } from "@/types/database";

export type AdminPermission =
  | "dashboard:view"
  | "packages:manage"
  | "packages:publish"
  | "destinations:manage"
  | "itineraries:manage"
  | "gallery:manage"
  | "content:manage"
  | "enquiries:manage"
  | "enquiries:export"
  | "settings:site"
  | "admins:manage"
  | "audit:view";

const ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  SUPER_ADMIN: [
    "dashboard:view",
    "packages:manage",
    "packages:publish",
    "destinations:manage",
    "itineraries:manage",
    "gallery:manage",
    "content:manage",
    "enquiries:manage",
    "enquiries:export",
    "settings:site",
    "admins:manage",
    "audit:view",
  ],
  CONTENT_MANAGER: [
    "dashboard:view",
    "packages:manage",
    "packages:publish",
    "destinations:manage",
    "itineraries:manage",
    "gallery:manage",
    "content:manage",
    "settings:site",
  ],
  ENQUIRY_MANAGER: [
    "dashboard:view",
    "enquiries:manage",
    "enquiries:export",
  ],
};

export function normalizeAdminRole(value: string | null | undefined): AdminRole | null {
  if (!value) return null;
  const upper = value.toUpperCase();
  if (upper === "SUPER_ADMIN") return "SUPER_ADMIN";
  if (upper === "CONTENT_MANAGER") return "CONTENT_MANAGER";
  if (upper === "ENQUIRY_MANAGER") return "ENQUIRY_MANAGER";
  if (upper === "SUPER_ADMIN" || upper === "ADMIN") return "SUPER_ADMIN";
  if (upper === "EDITOR") return "CONTENT_MANAGER";
  return null;
}

export function hasPermission(
  role: AdminRole | null | undefined,
  permission: AdminPermission
): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getPermissionsForRole(role: AdminRole): readonly AdminPermission[] {
  return ROLE_PERMISSIONS[role];
}
