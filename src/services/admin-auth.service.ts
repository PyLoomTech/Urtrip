import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  hasPermission,
  normalizeAdminRole,
  type AdminPermission,
} from "@/lib/auth/rbac";
import { extractClientIp, verifySameOriginRequest } from "@/lib/security/csrf";
import { logSecurityEvent } from "@/lib/security/logger";
import {
  ADMIN_ACTIVITY_COOKIE,
  isAdminSessionIdleExpired,
  touchAdminActivityCookie,
} from "@/lib/security/session";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminRole } from "@/types/database";

export interface AdminSessionStatus {
  authenticated: boolean;
  isAuthorizedAdmin: boolean;
  supabaseConfigured: boolean;
  idleExpired: boolean;
  userId: string | null;
  email: string | null;
  fullName: string | null;
  role: AdminRole | null;
}

export interface AdminActor {
  userId: string;
  email: string;
  fullName: string;
  role: AdminRole;
}

/**
 * Verifies the current request's Supabase Auth session, enforces idle timeout,
 * and resolves the authoritative RBAC role from `public.profiles`.
 */
export async function getAdminSessionStatus(): Promise<AdminSessionStatus> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return {
      authenticated: false,
      isAuthorizedAdmin: false,
      supabaseConfigured: false,
      idleExpired: false,
      userId: null,
      email: null,
      fullName: null,
      role: null,
    };
  }

  const cookieStore = await cookies();
  const lastActive = cookieStore.get(ADMIN_ACTIVITY_COOKIE)?.value;
  if (isAdminSessionIdleExpired(lastActive)) {
    return {
      authenticated: false,
      isAuthorizedAdmin: false,
      supabaseConfigured: true,
      idleExpired: true,
      userId: null,
      email: null,
      fullName: null,
      role: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      authenticated: false,
      isAuthorizedAdmin: false,
      supabaseConfigured: true,
      idleExpired: false,
      userId: null,
      email: null,
      fullName: null,
      role: null,
    };
  }

  const adminDb = getSupabaseAdminClient() ?? supabase;

  const { data: profileRow, error: profileError } = await adminDb
    .from("profiles")
    .select("role, is_active, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profileError && profileRow) {
    const role = profileRow.is_active
      ? normalizeAdminRole(profileRow.role as string)
      : null;

    return {
      authenticated: true,
      isAuthorizedAdmin: Boolean(role),
      supabaseConfigured: true,
      idleExpired: false,
      userId: user.id,
      email: user.email ?? null,
      fullName: (profileRow.full_name as string | undefined) ?? null,
      role,
    };
  }

  const { data: legacyAdmin } = await adminDb
    .from("admin_users")
    .select("role, is_active, full_name")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  const role = legacyAdmin
    ? normalizeAdminRole(legacyAdmin.role as string)
    : null;

  return {
    authenticated: true,
    isAuthorizedAdmin: Boolean(role),
    supabaseConfigured: true,
    idleExpired: false,
    userId: user.id,
    email: user.email ?? null,
    fullName: (legacyAdmin?.full_name as string | undefined) ?? null,
    role,
  };
}

export type AdminGuardResult =
  | { ok: true; actor: AdminActor }
  | { ok: false; response: NextResponse };

export function evaluateAdminAccess(
  session: AdminSessionStatus,
  permission: AdminPermission
): AdminGuardResult {
  if (!session.supabaseConfigured) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Supabase backend is not configured." },
        { status: 503 }
      ),
    };
  }

  if (session.idleExpired) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Session expired due to inactivity. Please sign in again." },
        { status: 401 }
      ),
    };
  }

  if (!session.authenticated || !session.userId || !session.email) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (!session.isAuthorizedAdmin || !session.role) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          error: "Forbidden: administrator profile is inactive or missing.",
        },
        { status: 403 }
      ),
    };
  }

  if (!hasPermission(session.role, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          error: `Forbidden: role ${session.role} lacks ${permission} permission.`,
        },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    actor: {
      userId: session.userId,
      email: session.email,
      fullName: session.fullName ?? session.email,
      role: session.role,
    },
  };
}

/**
 * Enforces same-origin CSRF verification (when `request` is supplied),
 * idle-timeout, server-side authentication, RBAC permission, and logs denials.
 */
export async function requireAdminApi(
  permission: AdminPermission,
  request?: Request
): Promise<AdminGuardResult> {
  if (request) {
    const csrfErr = verifySameOriginRequest(request);
    if (csrfErr) {
      return { ok: false, response: csrfErr };
    }
  }

  const session = await getAdminSessionStatus();
  const result = evaluateAdminAccess(session, permission);

  if (!result.ok) {
    logSecurityEvent({
      event: "admin_api.access_denied",
      level: "warn",
      actorId: session.userId,
      actorRole: session.role,
      ip: request ? extractClientIp(request) : null,
      path: request ? new URL(request.url).pathname : null,
      detail: { permission, status: result.response.status },
    });
    return result;
  }

  await touchAdminActivityCookie();
  return result;
}
