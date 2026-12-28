import { revalidatePath } from "next/cache";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AdminActor } from "@/services/admin-auth.service";

export async function recordAuditLog(
  actor: AdminActor,
  entry: {
    action: string;
    entityType: string;
    entityId?: string | null;
    summary: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) return;

  try {
    await adminClient.from("audit_logs").insert({
      actor_user_id: actor.userId,
      actor_email: actor.email,
      actor_role: actor.role,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId ?? null,
      summary: entry.summary,
      metadata: entry.metadata ?? {},
    });
  } catch {
    // Non-blocking audit log guard if migration 0005 has not yet been applied
  }
}

export function revalidatePublicSite(): void {
  try {
    revalidatePath("/en", "layout");
    revalidatePath("/hi", "layout");
  } catch {
    // Ignored outside Next.js request lifecycle (e.g., unit tests)
  }
}
