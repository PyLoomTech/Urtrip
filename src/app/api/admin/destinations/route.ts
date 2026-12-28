import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { contentStatusSchema, destinationSchema } from "@/lib/validation/schemas";
import { requireAdminApi } from "@/services/admin-auth.service";
import { syncDestinationTranslations } from "@/services/admin-cms.service";
import { recordAuditLog, revalidatePublicSite } from "@/services/audit.service";

export async function GET(request: Request) {
  const guard = await requireAdminApi("destinations:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") ?? "").trim().toLowerCase();
  const status = searchParams.get("status") ?? "all";

  let query = db
    .from("destinations")
    .select("*")
    .order("sort_order", { ascending: true });

  if (status !== "all") {
    query = query.eq("status", status);
  }
  if (search) {
    query = query.or(`name_en.ilike.%${search}%,name_hi.ilike.%${search}%,slug.ilike.%${search}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, data: data ?? [] });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("destinations:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = destinationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { data: conflict } = await db
    .from("destinations")
    .select("id")
    .eq("slug", parsed.data.slug)
    .maybeSingle();

  if (conflict) {
    return NextResponse.json(
      { ok: false, error: `A destination with slug "${parsed.data.slug}" already exists.` },
      { status: 409 }
    );
  }

  const { id: _id, ...insertPayload } = parsed.data;
  void _id;

  const { data: created, error } = await db
    .from("destinations")
    .insert(insertPayload)
    .select("*")
    .single();

  if (error || !created) {
    return NextResponse.json({ ok: false, error: error?.message || "Failed to create destination." }, { status: 500 });
  }

  await syncDestinationTranslations(db, created.id as string, created as Record<string, unknown>);
  await recordAuditLog(guard.actor, {
    action: "destination.create",
    entityType: "destination",
    entityId: created.id as string,
    summary: `Created destination ${created.name_en} (${created.status})`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true, data: created }, { status: 201 });
}

const destStatusSchema = z.object({ id: z.string().uuid(), status: contentStatusSchema });

export async function PATCH(request: Request) {
  const guard = await requireAdminApi("destinations:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.id !== "string") {
    return NextResponse.json({ ok: false, error: "Destination id is required." }, { status: 400 });
  }

  if (Object.keys(body).length === 2 && typeof body.status === "string") {
    const parsedStatus = destStatusSchema.safeParse(body);
    if (!parsedStatus.success) {
      return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
    }
    const { data: updated, error } = await db
      .from("destinations")
      .update({ status: parsedStatus.data.status })
      .eq("id", parsedStatus.data.id)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json({ ok: false, error: error?.message || "Update failed." }, { status: 500 });
    }

    await recordAuditLog(guard.actor, {
      action: `destination.status.${parsedStatus.data.status}`,
      entityType: "destination",
      entityId: updated.id as string,
      summary: `Changed destination ${updated.slug} status to ${parsedStatus.data.status}`,
    });
    revalidatePublicSite();
    return NextResponse.json({ ok: true, data: updated });
  }

  const parsed = destinationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { data: conflict } = await db
    .from("destinations")
    .select("id")
    .eq("slug", parsed.data.slug)
    .neq("id", body.id)
    .maybeSingle();

  if (conflict) {
    return NextResponse.json(
      { ok: false, error: `Another destination already uses slug "${parsed.data.slug}".` },
      { status: 409 }
    );
  }

  const { data: existingBefore } = await db
    .from("destinations")
    .select("slug")
    .eq("id", body.id)
    .maybeSingle();

  const { id: _id, ...updatePayload } = parsed.data;
  void _id;

  const { data: updated, error } = await db
    .from("destinations")
    .update(updatePayload)
    .eq("id", body.id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json({ ok: false, error: error?.message || "Failed to update destination." }, { status: 500 });
  }

  if (existingBefore && existingBefore.slug !== updated.slug) {
    try {
      await db.from("slug_redirects").upsert(
        {
          entity_type: "destination",
          old_slug: existingBefore.slug,
          new_slug: updated.slug,
        },
        { onConflict: "entity_type,old_slug" }
      );
    } catch {
      // Non-blocking if migration 0006 has not been applied yet
    }
  }

  await syncDestinationTranslations(db, updated.id as string, updated as Record<string, unknown>);
  await recordAuditLog(guard.actor, {
    action: "destination.update",
    entityType: "destination",
    entityId: updated.id as string,
    summary: `Updated destination ${updated.name_en} (${updated.status})`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true, data: updated });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi("destinations:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ ok: false, error: "Destination id is required." }, { status: 400 });
  }

  const { data: removed, error } = await db
    .from("destinations")
    .delete()
    .eq("id", id)
    .select("id, slug")
    .single();

  if (error || !removed) {
    return NextResponse.json({ ok: false, error: error?.message || "Destination not found." }, { status: 404 });
  }

  await recordAuditLog(guard.actor, {
    action: "destination.delete",
    entityType: "destination",
    entityId: removed.id as string,
    summary: `Deleted destination ${removed.slug}`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true });
}
