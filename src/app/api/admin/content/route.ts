import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  cmsBlockSchema,
  faqSchema,
  homepageSectionUpdateSchema,
  testimonialSchema,
} from "@/lib/validation/schemas";
import { requireAdminApi } from "@/services/admin-auth.service";
import { recordAuditLog, revalidatePublicSite } from "@/services/audit.service";

export async function GET(request: Request) {
  const guard = await requireAdminApi("content:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const [sections, blocks, testimonials, faqs] = await Promise.all([
    db.from("homepage_sections").select("*").order("sort_order", { ascending: true }),
    db.from("cms_blocks").select("*").order("page_key").order("sort_order", { ascending: true }),
    db.from("testimonials").select("*").order("sort_order", { ascending: true }),
    db.from("faqs").select("*").order("sort_order", { ascending: true }),
  ]);

  return NextResponse.json({
    ok: true,
    homepageSections: sections.data ?? [],
    cmsBlocks: blocks.data ?? [],
    testimonials: testimonials.data ?? [],
    faqs: faqs.data ?? [],
  });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("content:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }
  const kind = body.kind;

  if (kind === "testimonial") {
    const parsed = testimonialSchema.safeParse(body.payload);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid testimonial payload." }, { status: 400 });
    }
    const { id: _id, ...payload } = parsed.data;
    void _id;
    const { data, error } = await db.from("testimonials").insert(payload).select("*").single();
    if (error || !data) {
      return NextResponse.json({ ok: false, error: error?.message || "Create failed." }, { status: 500 });
    }
    await recordAuditLog(guard.actor, {
      action: "testimonial.create",
      entityType: "testimonial",
      entityId: data.id as string,
      summary: `Created testimonial by ${data.author_name}`,
    });
    revalidatePublicSite();
    return NextResponse.json({ ok: true, data }, { status: 201 });
  }

  if (kind === "faq") {
    const parsed = faqSchema.safeParse(body.payload);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid FAQ payload." }, { status: 400 });
    }
    const { id: _id, ...payload } = parsed.data;
    void _id;
    const { data, error } = await db.from("faqs").insert(payload).select("*").single();
    if (error || !data) {
      return NextResponse.json({ ok: false, error: error?.message || "Create failed." }, { status: 500 });
    }
    await recordAuditLog(guard.actor, {
      action: "faq.create",
      entityType: "faq",
      entityId: data.id as string,
      summary: `Created FAQ: ${data.question_en}`,
    });
    revalidatePublicSite();
    return NextResponse.json({ ok: true, data }, { status: 201 });
  }

  return NextResponse.json({ ok: false, error: "Unsupported content kind." }, { status: 400 });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApi("content:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }
  const kind = body.kind;
  const raw = body?.payload as Record<string, unknown> | undefined;
  if (!raw || typeof raw.id !== "string") {
    return NextResponse.json({ ok: false, error: "Payload and id are required." }, { status: 400 });
  }

  if (kind === "homepage_section") {
    const parsed = homepageSectionUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid homepage section payload." }, { status: 400 });
    }
    const { id: _id, ...payload } = parsed.data;
    void _id;
    const { data, error } = await db
      .from("homepage_sections")
      .update(payload)
      .eq("id", raw.id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: error?.message || "Update failed." }, { status: 500 });
    }
    await recordAuditLog(guard.actor, {
      action: "homepage_section.update",
      entityType: "homepage_section",
      entityId: data.id as string,
      summary: `Updated homepage section ${data.section_key}`,
    });
    revalidatePublicSite();
    return NextResponse.json({ ok: true, data });
  }

  if (kind === "cms_block") {
    const parsed = cmsBlockSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid CMS block payload." }, { status: 400 });
    }
    const { id: _id, ...payload } = parsed.data;
    void _id;
    const { data, error } = await db
      .from("cms_blocks")
      .update(payload)
      .eq("id", raw.id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: error?.message || "Update failed." }, { status: 500 });
    }
    await recordAuditLog(guard.actor, {
      action: "cms_block.update",
      entityType: "cms_block",
      entityId: data.id as string,
      summary: `Updated ${data.page_key}/${data.block_key}`,
    });
    revalidatePublicSite();
    return NextResponse.json({ ok: true, data });
  }

  if (kind === "testimonial") {
    const parsed = testimonialSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid testimonial payload." }, { status: 400 });
    }
    const { id: _id, ...payload } = parsed.data;
    void _id;
    const { data, error } = await db
      .from("testimonials")
      .update(payload)
      .eq("id", raw.id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: error?.message || "Update failed." }, { status: 500 });
    }
    await recordAuditLog(guard.actor, {
      action: "testimonial.update",
      entityType: "testimonial",
      entityId: data.id as string,
      summary: `Updated testimonial by ${data.author_name}`,
    });
    revalidatePublicSite();
    return NextResponse.json({ ok: true, data });
  }

  if (kind === "faq") {
    const parsed = faqSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid FAQ payload." }, { status: 400 });
    }
    const { id: _id, ...payload } = parsed.data;
    void _id;
    const { data, error } = await db
      .from("faqs")
      .update(payload)
      .eq("id", raw.id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: error?.message || "Update failed." }, { status: 500 });
    }
    await recordAuditLog(guard.actor, {
      action: "faq.update",
      entityType: "faq",
      entityId: data.id as string,
      summary: `Updated FAQ: ${data.question_en}`,
    });
    revalidatePublicSite();
    return NextResponse.json({ ok: true, data });
  }

  return NextResponse.json({ ok: false, error: "Unsupported content kind." }, { status: 400 });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi("content:manage", request);
  if (!guard.ok) return guard.response;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Service role client unavailable." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind");
  const id = searchParams.get("id");
  if (!id || (kind !== "testimonial" && kind !== "faq")) {
    return NextResponse.json({ ok: false, error: "Valid kind and id are required." }, { status: 400 });
  }

  const table = kind === "testimonial" ? "testimonials" : "faqs";
  const { error } = await db.from(table).delete().eq("id", id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  await recordAuditLog(guard.actor, {
    action: `${kind}.delete`,
    entityType: kind,
    entityId: id,
    summary: `Deleted ${kind} ${id}`,
  });
  revalidatePublicSite();

  return NextResponse.json({ ok: true });
}
