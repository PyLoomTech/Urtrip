import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { itineraryDaySchema } from "@/lib/validation/schemas";
import { requireAdminApi } from "@/services/admin-auth.service";
import { syncItineraryTranslations } from "@/services/admin-cms.service";
import { recordAuditLog, revalidatePublicSite } from "@/services/audit.service";

export async function GET(request: Request) {
  const guard = await requireAdminApi("itineraries:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const packageId = searchParams.get("packageId");
  if (!packageId) {
    return NextResponse.json({ ok: false, error: "packageId is required." }, { status: 400 });
  }

  const { data, error } = await db
    .from("package_itineraries")
    .select("*")
    .eq("package_id", packageId)
    .order("day_number", { ascending: true });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, data: data ?? [] });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("itineraries:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  // Duplicate entire itinerary from another package
  if (typeof body.copyFromPackageId === "string" && typeof body.targetPackageId === "string") {
    const { data: sourceDays } = await db
      .from("package_itineraries")
      .select("*")
      .eq("package_id", body.copyFromPackageId)
      .order("day_number", { ascending: true });

    if (!sourceDays || sourceDays.length === 0) {
      return NextResponse.json({ ok: false, error: "Source package has no itinerary days." }, { status: 404 });
    }

    await db.from("package_itineraries").delete().eq("package_id", body.targetPackageId);
    const cloned = sourceDays.map((d) => ({
      package_id: body.targetPackageId,
      day_number: d.day_number,
      title_en: d.title_en,
      title_hi: d.title_hi,
      description_en: d.description_en,
      description_hi: d.description_hi,
      activities_en: d.activities_en ?? [],
      activities_hi: d.activities_hi ?? [],
      stay_en: d.stay_en,
      stay_hi: d.stay_hi,
      meals_en: d.meals_en,
      meals_hi: d.meals_hi,
      transportation_en: d.transportation_en,
      transportation_hi: d.transportation_hi,
      image_url: d.image_url,
    }));

    const { data: inserted, error: insErr } = await db
      .from("package_itineraries")
      .insert(cloned)
      .select("*");

    if (insErr) {
      return NextResponse.json({ ok: false, error: insErr.message }, { status: 500 });
    }

    for (const row of inserted ?? []) {
      await syncItineraryTranslations(db, row.id as string, row as Record<string, unknown>);
    }

    await recordAuditLog(guard.actor, {
      action: "itinerary.duplicate",
      entityType: "package_itinerary",
      entityId: body.targetPackageId,
      summary: `Duplicated ${cloned.length} itinerary days onto package ${body.targetPackageId}`,
    });
    revalidatePublicSite();

    return NextResponse.json({ ok: true, data: inserted ?? [] }, { status: 201 });
  }

  const parsed = itineraryDaySchema.safeParse(body);
  if (!parsed.success || !parsed.data.package_id) {
    return NextResponse.json(
      { ok: false, error: "Validation failed or missing package_id." },
      { status: 400 }
    );
  }

  const { id: _id, ...insertPayload } = parsed.data;
  void _id;

  const { data: created, error } = await db
    .from("package_itineraries")
    .insert(insertPayload)
    .select("*")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Could not add itinerary day." },
      { status: error?.code === "23505" ? 409 : 500 }
    );
  }

  await syncItineraryTranslations(db, created.id as string, created as Record<string, unknown>);
  await recordAuditLog(guard.actor, {
    action: "itinerary.create",
    entityType: "package_itinerary",
    entityId: created.id as string,
    summary: `Added Day ${created.day_number} to package ${created.package_id}`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true, data: created }, { status: 201 });
}

const reorderSchema = z.object({
  packageId: z.string().uuid(),
  orderedDayIds: z.array(z.string().uuid()).min(1),
});

export async function PATCH(request: Request) {
  const guard = await requireAdminApi("itineraries:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  // Reorder days atomically (temporary high offset avoids unique constraint collisions)
  if (Array.isArray(body.orderedDayIds)) {
    const parsedOrder = reorderSchema.safeParse(body);
    if (!parsedOrder.success) {
      return NextResponse.json({ ok: false, error: "Invalid reorder payload." }, { status: 400 });
    }

    const { packageId, orderedDayIds } = parsedOrder.data;
    for (let i = 0; i < orderedDayIds.length; i++) {
      await db
        .from("package_itineraries")
        .update({ day_number: 1000 + i + 1 })
        .eq("id", orderedDayIds[i])
        .eq("package_id", packageId);
    }
    for (let i = 0; i < orderedDayIds.length; i++) {
      await db
        .from("package_itineraries")
        .update({ day_number: i + 1 })
        .eq("id", orderedDayIds[i])
        .eq("package_id", packageId);
    }

    await recordAuditLog(guard.actor, {
      action: "itinerary.reorder",
      entityType: "package_itinerary",
      entityId: packageId,
      summary: `Reordered ${orderedDayIds.length} itinerary days`,
    });
    revalidatePublicSite();
    return NextResponse.json({ ok: true });
  }

  if (typeof body.id !== "string") {
    return NextResponse.json({ ok: false, error: "Itinerary day id is required." }, { status: 400 });
  }

  const parsed = itineraryDaySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { id: _id, ...updatePayload } = parsed.data;
  void _id;

  const { data: updated, error } = await db
    .from("package_itineraries")
    .update(updatePayload)
    .eq("id", body.id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Failed to update itinerary day." },
      { status: 500 }
    );
  }

  await syncItineraryTranslations(db, updated.id as string, updated as Record<string, unknown>);
  await recordAuditLog(guard.actor, {
    action: "itinerary.update",
    entityType: "package_itinerary",
    entityId: updated.id as string,
    summary: `Updated Day ${updated.day_number}: ${updated.title_en}`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true, data: updated });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi("itineraries:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ ok: false, error: "Itinerary day id is required." }, { status: 400 });
  }

  const { data: removed, error } = await db
    .from("package_itineraries")
    .delete()
    .eq("id", id)
    .select("id, package_id, day_number")
    .single();

  if (error || !removed) {
    return NextResponse.json({ ok: false, error: error?.message || "Not found." }, { status: 404 });
  }

  // Compact remaining day numbers sequentially
  const { data: remaining } = await db
    .from("package_itineraries")
    .select("id")
    .eq("package_id", removed.package_id)
    .order("day_number", { ascending: true });

  if (remaining) {
    for (let i = 0; i < remaining.length; i++) {
      await db
        .from("package_itineraries")
        .update({ day_number: i + 1 })
        .eq("id", remaining[i].id);
    }
  }

  await recordAuditLog(guard.actor, {
    action: "itinerary.delete",
    entityType: "package_itinerary",
    entityId: removed.id as string,
    summary: `Deleted Day ${removed.day_number} from package ${removed.package_id}`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true });
}
