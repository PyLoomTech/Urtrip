import { NextResponse } from "next/server";
import { normalizeAdminRole } from "@/lib/auth/rbac";
import {
  extractClientIp,
  parseBoundedJson,
  verifySameOriginRequest,
} from "@/lib/security/csrf";
import { logSecurityEvent } from "@/lib/security/logger";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { touchAdminActivityCookie } from "@/lib/security/session";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { adminLoginSchema } from "@/lib/validation/schemas";

const GENERIC_LOGIN_ERROR = "Invalid email or password.";

export async function POST(request: Request) {
  const csrfErr = verifySameOriginRequest(request);
  if (csrfErr) return csrfErr;

  const ip = extractClientIp(request);
  const rateErr = await enforceRateLimit({
    bucket: "admin_login",
    identifier: ip,
    limit: 8,
    windowSeconds: 300,
    path: "/api/auth/login",
  });
  if (rateErr) return rateErr;

  const parsedBody = await parseBoundedJson(request, 8 * 1024);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = adminLoginSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: GENERIC_LOGIN_ERROR },
      { status: 400 }
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Authentication service is not configured." },
      { status: 503 }
    );
  }

  const { data: authData, error: authErr } =
    await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

  if (authErr || !authData.user) {
    logSecurityEvent({
      event: "auth.login_failed",
      level: "warn",
      ip,
      path: "/api/auth/login",
    });
    return NextResponse.json(
      { ok: false, error: GENERIC_LOGIN_ERROR },
      { status: 401 }
    );
  }

  const adminDb = getSupabaseAdminClient() ?? supabase;
  const { data: profile } = await adminDb
    .from("profiles")
    .select("role, is_active")
    .eq("user_id", authData.user.id)
    .maybeSingle();

  const role = profile?.is_active
    ? normalizeAdminRole(profile.role as string)
    : null;

  if (!role) {
    await supabase.auth.signOut();
    logSecurityEvent({
      event: "auth.unauthorized_profile",
      level: "warn",
      actorId: authData.user.id,
      ip,
      path: "/api/auth/login",
    });
    return NextResponse.json(
      { ok: false, error: GENERIC_LOGIN_ERROR },
      { status: 403 }
    );
  }

  await touchAdminActivityCookie();
  logSecurityEvent({
    event: "auth.login_success",
    level: "info",
    actorId: authData.user.id,
    actorRole: role,
    ip,
    path: "/api/auth/login",
  });

  return NextResponse.json({ ok: true, role });
}
