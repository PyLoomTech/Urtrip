import { NextResponse } from "next/server";
import { logSecurityEvent } from "@/lib/security/logger";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface MemoryEntry {
  count: number;
  resetAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __urtripRateLimits?: Map<string, MemoryEntry>;
};

function checkInMemoryRateLimit(
  bucket: string,
  identifier: string,
  limit: number,
  windowSeconds: number
): { allowed: boolean; remaining: number; resetAt: number } {
  if (!globalStore.__urtripRateLimits) {
    globalStore.__urtripRateLimits = new Map();
  }
  const map = globalStore.__urtripRateLimits;
  const key = `${bucket}:${identifier}`;
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const existing = map.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    map.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt };
  }

  existing.count += 1;
  map.set(key, existing);
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export interface RateLimitOptions {
  bucket: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
  path?: string;
}

/**
 * Shared PostgreSQL-backed rate limiter (via `public.check_rate_limit` RPC)
 * with an in-memory fallback when Supabase service credentials are not present.
 */
export async function enforceRateLimit(
  opts: RateLimitOptions
): Promise<NextResponse | null> {
  let allowed = true;
  let retryAfterSeconds = opts.windowSeconds;

  const db = getSupabaseAdminClient();
  let usedSharedStore = false;

  if (db) {
    try {
      const { data, error } = await db.rpc("check_rate_limit", {
        p_bucket: opts.bucket,
        p_identifier: opts.identifier,
        p_limit: opts.limit,
        p_window_seconds: opts.windowSeconds,
      });

      if (!error && Array.isArray(data) && data.length > 0) {
        usedSharedStore = true;
        const row = data[0] as {
          allowed: boolean;
          remaining: number;
          reset_at: string;
        };
        allowed = row.allowed;
        const ms = new Date(row.reset_at).getTime() - Date.now();
        retryAfterSeconds = Math.max(1, Math.ceil(ms / 1000));
      }
    } catch {
      usedSharedStore = false;
    }
  }

  if (!usedSharedStore) {
    const mem = checkInMemoryRateLimit(
      opts.bucket,
      opts.identifier,
      opts.limit,
      opts.windowSeconds
    );
    allowed = mem.allowed;
    retryAfterSeconds = Math.max(1, Math.ceil((mem.resetAt - Date.now()) / 1000));
  }

  if (!allowed) {
    logSecurityEvent({
      event: "rate_limit.exceeded",
      level: "warn",
      ip: opts.identifier,
      path: opts.path,
      detail: { bucket: opts.bucket, limit: opts.limit },
    });

    return NextResponse.json(
      {
        ok: false,
        error: "Too many requests. Please wait a moment before trying again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
        },
      }
    );
  }

  return null;
}
