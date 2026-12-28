import { NextResponse } from "next/server";
import { verifySameOriginRequest } from "@/lib/security/csrf";
import { clearAdminActivityCookie } from "@/lib/security/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const csrfErr = verifySameOriginRequest(request);
  if (csrfErr) return csrfErr;

  const supabase = await getSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut({ scope: "global" });
  }
  await clearAdminActivityCookie();

  return NextResponse.json({ ok: true });
}
