import { NextResponse } from "next/server";
import { z } from "zod";
import { hasPermission } from "@/lib/auth/rbac";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { contentStatusSchema, tourPackageSchema } from "@/lib/validation/schemas";
import { requireAdminApi } from "@/services/admin-auth.service";
import { syncPackageTranslations } from "@/services/admin-cms.service";
import { recordAuditLog, revalidatePublicSite } from "@/services/audit.service";

export async function GET(request: Request) {
  const guard = await requireAdminApi("packages:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: "Service role client unavailable." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") ?? "")
    .trim()
    .toLowerCase()
    .replace(/[,()%]/g, "");
  const status = searchParams.get("status") ?? "all";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? "10") || 10));

  let query = db
    .from("tour_packages")
    .select("*", { count: "exact" })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (status !== "all") {
    query = query.eq("status", status);
  }
  if (search) {
    query = query.or(
      `title_en.ilike.%${search}%,title_hi.ilike.%${search}%,slug.ilike.%${search}%`
    );
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await query.range(from, to);

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    data: data ?? [],
    total: count ?? 0,
    page,
    pageSize,
  });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("packages:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: "Service role client unavailable." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  // Duplicate existing package shortcut
  if (typeof body.duplicateFromId === "string") {
    const { data: sourcePkg, error: srcErr } = await db
      .from("tour_packages")
      .select("*")
      .eq("id", body.duplicateFromId)
      .single();

    if (srcErr || !sourcePkg) {
      return NextResponse.json(
        { ok: false, error: "Source package not found." },
        { status: 404 }
      );
    }

    const suffix = Date.now().toString().slice(-4);
    const { id: _ignoredId, created_at: _c, updated_at: _u, ...rest } = sourcePkg as Record<string, unknown>;
    void _ignoredId;
    void _c;
    void _u;

    const duplicatePayload = {
      ...rest,
      slug: `${sourcePkg.slug}-copy-${suffix}`,
      title_en: `${sourcePkg.title_en} (Copy)`,
      title_hi: `${sourcePkg.title_hi} (प्रति)`,
      status: "draft",
      is_featured: false,
    };

    const { data: created, error: createErr } = await db
      .from("tour_packages")
      .insert(duplicatePayload)
      .select("*")
      .single();

    if (createErr || !created) {
      return NextResponse.json(
        { ok: false, error: createErr?.message || "Failed to duplicate package." },
        { status: 500 }
      );
    }

    // Duplicate itinerary days too
    const { data: days } = await db
      .from("package_itineraries")
      .select("*")
      .eq("package_id", sourcePkg.id)
      .order("day_number", { ascending: true });

    if (days && days.length > 0) {
      const clonedDays = days.map((d) => ({
        package_id: created.id,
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
      await db.from("package_itineraries").insert(clonedDays);
    }

    await syncPackageTranslations(db, created.id as string, created as Record<string, unknown>);
    await recordAuditLog(guard.actor, {
      action: "package.duplicate",
      entityType: "tour_package",
      entityId: created.id as string,
      summary: `Duplicated package ${sourcePkg.slug} -> ${created.slug}`,
    });

    return NextResponse.json({ ok: true, data: created }, { status: 201 });
  }

  const parsed = tourPackageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.status === "published" && !hasPermission(guard.actor.role, "packages:publish")) {
    return NextResponse.json(
      { ok: false, error: "You do not have permission to publish packages." },
      { status: 403 }
    );
  }

  const { data: existingSlug } = await db
    .from("tour_packages")
    .select("id")
    .eq("slug", data.slug)
    .maybeSingle();

  if (existingSlug) {
    return NextResponse.json(
      { ok: false, error: `A package with slug "${data.slug}" already exists.` },
      { status: 409 }
    );
  }

  const { id: _id, ...insertPayload } = data;
  void _id;

  const { data: created, error: insertErr } = await db
    .from("tour_packages")
    .insert(insertPayload)
    .select("*")
    .single();

  if (insertErr || !created) {
    return NextResponse.json(
      { ok: false, error: insertErr?.message || "Failed to create package." },
      { status: 500 }
    );
  }

  await syncPackageTranslations(db, created.id as string, created as Record<string, unknown>);
  await recordAuditLog(guard.actor, {
    action: "package.create",
    entityType: "tour_package",
    entityId: created.id as string,
    summary: `Created package ${created.title_en} (${created.status})`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true, data: created }, { status: 201 });
}

const patchStatusSchema = z.object({
  id: z.string().uuid(),
  status: contentStatusSchema,
});

export async function PATCH(request: Request) {
  const guard = await requireAdminApi("packages:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: "Service role client unavailable." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.id !== "string") {
    return NextResponse.json(
      { ok: false, error: "Package id and update payload are required." },
      { status: 400 }
    );
  }

  // Status-only transition (publish / unpublish / archive / draft)
  if (Object.keys(body).length === 2 && typeof body.status === "string") {
    const parsedStatus = patchStatusSchema.safeParse(body);
    if (!parsedStatus.success) {
      return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
    }
    if (
      parsedStatus.data.status === "published" &&
      !hasPermission(guard.actor.role, "packages:publish")
    ) {
      return NextResponse.json(
        { ok: false, error: "Forbidden: cannot publish package." },
        { status: 403 }
      );
    }

    const { data: updated, error } = await db
      .from("tour_packages")
      .update({ status: parsedStatus.data.status })
      .eq("id", parsedStatus.data.id)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { ok: false, error: error?.message || "Update failed." },
        { status: 500 }
      );
    }

    await recordAuditLog(guard.actor, {
      action: `package.status.${parsedStatus.data.status}`,
      entityType: "tour_package",
      entityId: updated.id as string,
      summary: `Changed package ${updated.slug} status to ${parsedStatus.data.status}`,
    });
    revalidatePublicSite();

    return NextResponse.json({ ok: true, data: updated });
  }

  const parsed = tourPackageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.status === "published" && !hasPermission(guard.actor.role, "packages:publish")) {
    return NextResponse.json(
      { ok: false, error: "Forbidden: cannot publish package." },
      { status: 403 }
    );
  }

  const { data: conflict } = await db
    .from("tour_packages")
    .select("id")
    .eq("slug", data.slug)
    .neq("id", body.id)
    .maybeSingle();

  if (conflict) {
    return NextResponse.json(
      { ok: false, error: `Another package already uses slug "${data.slug}".` },
      { status: 409 }
    );
  }

  const { data: existingBefore } = await db
    .from("tour_packages")
    .select("slug")
    .eq("id", body.id)
    .maybeSingle();

  const { id: _id, ...updatePayload } = data;
  void _id;

  const { data: updated, error } = await db
    .from("tour_packages")
    .update(updatePayload)
    .eq("id", body.id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Failed to update package." },
      { status: 500 }
    );
  }

  if (existingBefore && existingBefore.slug !== updated.slug) {
    try {
      await db.from("slug_redirects").upsert(
        {
          entity_type: "package",
          old_slug: existingBefore.slug,
          new_slug: updated.slug,
        },
        { onConflict: "entity_type,old_slug" }
      );
    } catch {
      // Non-blocking if migration 0006 has not been applied yet
    }
  }

  await syncPackageTranslations(db, updated.id as string, updated as Record<string, unknown>);
  await recordAuditLog(guard.actor, {
    action: "package.update",
    entityType: "tour_package",
    entityId: updated.id as string,
    summary: `Updated package ${updated.title_en} (${updated.status})`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true, data: updated });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi("packages:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: "Service role client unavailable." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ ok: false, error: "Package id is required." }, { status: 400 });
  }

  const { data: removed, error } = await db
    .from("tour_packages")
    .delete()
    .eq("id", id)
    .select("id, slug, title_en")
    .single();

  if (error || !removed) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Package not found." },
      { status: 404 }
    );
  }

  await recordAuditLog(guard.actor, {
    action: "package.delete",
    entityType: "tour_package",
    entityId: removed.id as string,
    summary: `Deleted package ${removed.slug}`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true });
}
