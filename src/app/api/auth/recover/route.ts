import { NextResponse } from "next/server";
import { getSiteBaseUrl } from "@/lib/seo/metadata";
import {
  extractClientIp,
  parseBoundedJson,
  verifySameOriginRequest,
} from "@/lib/security/csrf";
import { logSecurityEvent } from "@/lib/security/logger";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { adminRecoverSchema } from "@/lib/validation/schemas";

const GENERIC_RECOVER_MESSAGE =
  "If an authorized administrator account matches that email, a recovery link has been sent.";

export async function POST(request: Request) {
  const csrfErr = verifySameOriginRequest(request);
  if (csrfErr) return csrfErr;

  const ip = extractClientIp(request);
  const rateErr = await enforceRateLimit({
    bucket: "admin_recover",
    identifier: ip,
    limit: 4,
    windowSeconds: 900,
    path: "/api/auth/recover",
  });
  if (rateErr) return rateErr;

  const parsedBody = await parseBoundedJson(request, 4 * 1024);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = adminRecoverSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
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

  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getSiteBaseUrl()}/admin/login`,
  });

  logSecurityEvent({
    event: "auth.password_recovery_requested",
    level: "info",
    ip,
    path: "/api/auth/recover",
  });

  return NextResponse.json({ ok: true, message: GENERIC_RECOVER_MESSAGE });
}
