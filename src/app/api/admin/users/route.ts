import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  adminProfileUpdateSchema,
  adminProvisionSchema,
} from "@/lib/validation/schemas";
import { requireAdminApi } from "@/services/admin-auth.service";
import { recordAuditLog } from "@/services/audit.service";

export async function GET(request: Request) {
  const guard = await requireAdminApi("admins:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const [profilesRes, auditRes] = await Promise.all([
    db.from("profiles").select("*").order("created_at", { ascending: true }),
    db
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  return NextResponse.json({
    ok: true,
    profiles: profilesRes.data ?? [],
    auditLogs: auditRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("admins:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminProvisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { email, full_name, role, password } = parsed.data;

  // Controlled provisioning via Supabase Auth Admin API (never public sign-up)
  const { data: createdUser, error: authErr } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });

  if (authErr || !createdUser.user) {
    return NextResponse.json(
      { ok: false, error: authErr?.message || "Failed to provision Auth user." },
      { status: 400 }
    );
  }

  const { data: profile, error: profErr } = await db
    .from("profiles")
    .insert({
      user_id: createdUser.user.id,
      email,
      full_name,
      role,
      is_active: true,
    })
    .select("*")
    .single();

  if (profErr || !profile) {
    return NextResponse.json(
      { ok: false, error: profErr?.message || "User created in Auth, failed to save profile." },
      { status: 500 }
    );
  }

  await recordAuditLog(guard.actor, {
    action: "admin.provision",
    entityType: "profile",
    entityId: createdUser.user.id,
    summary: `Provisioned ${role} account for ${email}`,
  });

  return NextResponse.json({ ok: true, data: profile }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApi("admins:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid profile update payload." }, { status: 400 });
  }

  if (
    parsed.data.user_id === guard.actor.userId &&
    (!parsed.data.is_active || parsed.data.role !== "SUPER_ADMIN")
  ) {
    return NextResponse.json(
      { ok: false, error: "You cannot deactivate or demote your own SUPER_ADMIN account." },
      { status: 400 }
    );
  }

  const { data: updated, error } = await db
    .from("profiles")
    .update({ role: parsed.data.role, is_active: parsed.data.is_active })
    .eq("user_id", parsed.data.user_id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json({ ok: false, error: error?.message || "Update failed." }, { status: 500 });
  }

  await recordAuditLog(guard.actor, {
    action: "admin.role_update",
    entityType: "profile",
    entityId: parsed.data.user_id,
    summary: `Updated ${updated.email} -> role=${updated.role}, active=${updated.is_active}`,
  });

  return NextResponse.json({ ok: true, data: updated });
}
