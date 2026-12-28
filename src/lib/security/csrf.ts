import { NextResponse } from "next/server";
import { getPublicEnv } from "@/lib/env";
import { logSecurityEvent } from "@/lib/security/logger";

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return (
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    "127.0.0.1"
  );
}

/**
 * Enforces explicit Origin / Referer same-origin checks on state-changing
 * HTTP requests (POST, PATCH, PUT, DELETE) to mitigate CSRF.
 */
export function verifySameOriginRequest(request: Request): NextResponse | null {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return null;
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("host");
  const configuredHost = new URL(getPublicEnv().NEXT_PUBLIC_SITE_URL).host;

  const allowedHosts = new Set(
    [host, configuredHost].filter((h): h is string => Boolean(h))
  );

  const checkUrl = origin || referer;
  if (checkUrl) {
    try {
      const parsed = new URL(checkUrl);
      if (!allowedHosts.has(parsed.host)) {
        logSecurityEvent({
          event: "csrf.origin_mismatch",
          level: "warn",
          ip: extractClientIp(request),
          path: new URL(request.url).pathname,
          detail: { receivedHost: parsed.host },
        });
        return NextResponse.json(
          { ok: false, error: "Forbidden: cross-origin request rejected." },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json(
        { ok: false, error: "Forbidden: invalid request origin." },
        { status: 403 }
      );
    }
  } else if (process.env.NODE_ENV === "production") {
    // In production browsers always send Origin or Referer on fetch/form state changes
    const secFetchSite = request.headers.get("sec-fetch-site");
    if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
      return NextResponse.json(
        { ok: false, error: "Forbidden: cross-site request blocked." },
        { status: 403 }
      );
    }
  }

  return null;
}

/**
 * Safely parses JSON bodies while enforcing an explicit byte-size cap
 * to prevent oversized payload / memory exhaustion attacks.
 */
export async function parseBoundedJson(
  request: Request,
  maxBytes = 100 * 1024
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Payload too large." },
        { status: 413 }
      ),
    };
  }

  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > maxBytes) {
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, error: "Payload too large." },
          { status: 413 }
        ),
      };
    }
    const data = JSON.parse(raw) as unknown;
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Invalid JSON request body." },
        { status: 400 }
      ),
    };
  }
}
