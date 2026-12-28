import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { enquiryStatusUpdateSchema } from "@/lib/validation/schemas";
import { requireAdminApi } from "@/services/admin-auth.service";
import { recordAuditLog } from "@/services/audit.service";

export async function GET(request: Request) {
  const guard = await requireAdminApi("enquiries:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") ?? "")
    .trim()
    .replace(/[,()%]/g, "");
  const status = searchParams.get("status") ?? "all";
  const destination = (searchParams.get("destination") ?? "").trim();
  const dateFrom = searchParams.get("dateFrom") ?? "";
  const dateTo = searchParams.get("dateTo") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? "15") || 15));

  let query = db
    .from("enquiries")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (status !== "all") {
    query = query.eq("enquiry_status", status);
  }
  if (destination && destination !== "all") {
    query = query.ilike("preferred_destination", `%${destination}%`);
  }
  if (dateFrom) {
    query = query.gte("created_at", `${dateFrom}T00:00:00.000Z`);
  }
  if (dateTo) {
    query = query.lte("created_at", `${dateTo}T23:59:59.999Z`);
  }
  if (search) {
    query = query.or(
      `full_name.ilike.%${search}%,whatsapp_number.ilike.%${search}%,travelling_from.ilike.%${search}%,preferred_destination.ilike.%${search}%`
    );
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data: enquiries, error, count } = await query.range(from, to);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const rows = (enquiries ?? []) as Record<string, unknown>[];
  const ids = rows.map((r) => r.id as string);

  let notesByEnquiry: Record<string, unknown[]> = {};
  if (ids.length > 0) {
    const { data: notesData } = await db
      .from("enquiry_notes")
      .select("*")
      .in("enquiry_id", ids)
      .order("created_at", { ascending: false });

    if (notesData) {
      notesByEnquiry = notesData.reduce<Record<string, unknown[]>>((acc, note) => {
        const key = note.enquiry_id as string;
        if (!acc[key]) acc[key] = [];
        acc[key].push(note);
        return acc;
      }, {});
    }
  }

  const enriched = rows.map((row) => ({
    ...row,
    notes: notesByEnquiry[row.id as string] ?? [],
  }));

  return NextResponse.json({
    ok: true,
    data: enriched,
    total: count ?? 0,
    page,
    pageSize,
  });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApi("enquiries:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.id !== "string") {
    return NextResponse.json({ ok: false, error: "Enquiry id is required." }, { status: 400 });
  }

  const parsed = enquiryStatusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid status or note payload." },
      { status: 400 }
    );
  }

  const { data: updated, error } = await db
    .from("enquiries")
    .update({
      enquiry_status: parsed.data.enquiry_status,
      ...(parsed.data.note ? { admin_notes: parsed.data.note } : {}),
    })
    .eq("id", body.id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json({ ok: false, error: error?.message || "Update failed." }, { status: 500 });
  }

  if (parsed.data.note && parsed.data.note.trim().length > 0) {
    await db.from("enquiry_notes").insert({
      enquiry_id: body.id,
      author_user_id: guard.actor.userId,
      author_email: guard.actor.email,
      note: parsed.data.note.trim(),
    });
  }

  await recordAuditLog(guard.actor, {
    action: "enquiry.update",
    entityType: "enquiry",
    entityId: body.id,
    summary: `Updated enquiry ${body.id} status to ${parsed.data.enquiry_status}`,
  });

  return NextResponse.json({ ok: true, data: updated });
}
