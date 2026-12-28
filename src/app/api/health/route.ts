import { NextResponse } from "next/server";
import { isSupabasePublicConfigured } from "@/lib/env";
import { getServerEnv } from "@/lib/env.server";
import { getSupabasePublicClient } from "@/lib/supabase/public";

export async function GET() {
  const supabaseConfigured = isSupabasePublicConfigured();
  const serverEnv = getServerEnv();
  const emailConfigured = Boolean(
    serverEnv.RESEND_API_KEY &&
      serverEnv.ENQUIRY_NOTIFICATION_TO &&
      serverEnv.ENQUIRY_NOTIFICATION_FROM
  );

  let databaseConnected = false;
  if (supabaseConfigured) {
    const supabase = getSupabasePublicClient();
    if (supabase) {
      const { error } = await supabase.from("destinations").select("slug").limit(1);
      databaseConnected = !error;
    }
  }

  const healthy = !supabaseConfigured || databaseConnected;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: "urtrip",
      supabaseConfigured,
      databaseConnected,
      emailConfigured,
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 }
  );
}
