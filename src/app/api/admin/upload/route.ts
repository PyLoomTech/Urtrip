import { NextResponse } from "next/server";
import { extractClientIp } from "@/lib/security/csrf";
import { logSecurityEvent } from "@/lib/security/logger";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import {
  MAX_UPLOAD_BYTES,
  validateUploadBinary,
} from "@/lib/security/upload-guard";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/services/admin-auth.service";
import { recordAuditLog } from "@/services/audit.service";

export async function POST(request: Request) {
  const guard = await requireAdminApi("gallery:manage", request);
  if (!guard.ok) return guard.response;

  const rateErr = await enforceRateLimit({
    bucket: "admin_upload",
    identifier: guard.actor.userId,
    limit: 30,
    windowSeconds: 600,
    path: "/api/admin/upload",
  });
  if (rateErr) return rateErr;

  const db = getSupabaseAdminClient();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: "Supabase Storage client unavailable." },
      { status: 503 }
    );
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  const folder = String(formData?.get("folder") || "uploads")
    .replace(/[^a-z0-9-_]/gi, "")
    .slice(0, 40) || "uploads";

  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, error: "A file upload is required." },
      { status: 400 }
    );
  }

  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { ok: false, error: "File size must be between 1 byte and 10 MB." },
      { status: 413 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const binaryCheck = validateUploadBinary(buffer, file.type, file.name);
  if (!binaryCheck.ok) {
    logSecurityEvent({
      event: "upload.rejected",
      level: "warn",
      actorId: guard.actor.userId,
      actorRole: guard.actor.role,
      ip: extractClientIp(request),
      path: "/api/admin/upload",
      detail: { declaredMime: file.type, reason: binaryCheck.error },
    });
    return NextResponse.json(
      { ok: false, error: binaryCheck.error },
      { status: 400 }
    );
  }

  // Generate unpredictable server-controlled storage key (never trust filename)
  const safeName = `${folder}/${Date.now()}-${crypto.randomUUID()}.${binaryCheck.extension}`;

  const { error: uploadErr } = await db.storage
    .from("urtrip-media")
    .upload(safeName, buffer, {
      contentType: binaryCheck.mimeType,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { ok: false, error: uploadErr.message },
      { status: 500 }
    );
  }

  const { data: publicUrlData } = db.storage
    .from("urtrip-media")
    .getPublicUrl(safeName);

  await recordAuditLog(guard.actor, {
    action: "media.upload",
    entityType: "storage_object",
    entityId: safeName,
    summary: `Uploaded ${binaryCheck.mimeType} (${Math.round(buffer.length / 1024)} KB) to ${safeName}`,
  });

  return NextResponse.json(
    {
      ok: true,
      url: publicUrlData.publicUrl,
      path: safeName,
      mimeType: binaryCheck.mimeType,
    },
    { status: 201 }
  );
}
