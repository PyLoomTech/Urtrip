import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { contentStatusSchema, galleryItemSchema } from "@/lib/validation/schemas";
import { requireAdminApi } from "@/services/admin-auth.service";
import { recordAuditLog, revalidatePublicSite } from "@/services/audit.service";

export async function GET(request: Request) {
  const guard = await requireAdminApi("gallery:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") ?? "all";
  const status = searchParams.get("status") ?? "all";

  let query = db
    .from("gallery_items")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (category !== "all") query = query.eq("category", category);
  if (status !== "all") query = query.eq("status", status);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, data: data ?? [] });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("gallery:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = galleryItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { id: _id, ...insertPayload } = parsed.data;
  void _id;

  const { data: created, error } = await db
    .from("gallery_items")
    .insert(insertPayload)
    .select("*")
    .single();

  if (error || !created) {
    return NextResponse.json({ ok: false, error: error?.message || "Failed to add gallery item." }, { status: 500 });
  }

  await recordAuditLog(guard.actor, {
    action: "gallery.create",
    entityType: "gallery_item",
    entityId: created.id as string,
    summary: `Added gallery ${created.media_type}: ${created.title_en}`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true, data: created }, { status: 201 });
}

const statusPatchSchema = z.object({ id: z.string().uuid(), status: contentStatusSchema });

export async function PATCH(request: Request) {
  const guard = await requireAdminApi("gallery:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.id !== "string") {
    return NextResponse.json({ ok: false, error: "Gallery item id is required." }, { status: 400 });
  }

  if (Object.keys(body).length === 2 && typeof body.status === "string") {
    const parsedStatus = statusPatchSchema.safeParse(body);
    if (!parsedStatus.success) {
      return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
    }
    const { data: updated, error } = await db
      .from("gallery_items")
      .update({ status: parsedStatus.data.status })
      .eq("id", parsedStatus.data.id)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json({ ok: false, error: error?.message || "Update failed." }, { status: 500 });
    }

    await recordAuditLog(guard.actor, {
      action: `gallery.status.${parsedStatus.data.status}`,
      entityType: "gallery_item",
      entityId: updated.id as string,
      summary: `Changed gallery item "${updated.title_en}" status to ${parsedStatus.data.status}`,
    });
    revalidatePublicSite();
    return NextResponse.json({ ok: true, data: updated });
  }

  const parsed = galleryItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { id: _id, ...updatePayload } = parsed.data;
  void _id;

  const { data: updated, error } = await db
    .from("gallery_items")
    .update(updatePayload)
    .eq("id", body.id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json({ ok: false, error: error?.message || "Update failed." }, { status: 500 });
  }

  await recordAuditLog(guard.actor, {
    action: "gallery.update",
    entityType: "gallery_item",
    entityId: updated.id as string,
    summary: `Updated gallery item "${updated.title_en}"`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true, data: updated });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi("gallery:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ ok: false, error: "Gallery item id is required." }, { status: 400 });
  }

  const { data: removed, error } = await db
    .from("gallery_items")
    .delete()
    .eq("id", id)
    .select("*")
    .single();

  if (error || !removed) {
    return NextResponse.json({ ok: false, error: error?.message || "Not found." }, { status: 404 });
  }

  await recordAuditLog(guard.actor, {
    action: "gallery.delete",
    entityType: "gallery_item",
    entityId: removed.id as string,
    summary: `Deleted gallery item "${removed.title_en}"`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true });
}
