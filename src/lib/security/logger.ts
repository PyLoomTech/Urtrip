type SecurityLogLevel = "info" | "warn" | "error";

export interface SecurityEvent {
  event: string;
  level: SecurityLogLevel;
  actorId?: string | null;
  actorRole?: string | null;
  ip?: string | null;
  path?: string | null;
  detail?: Record<string, unknown>;
}

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|authorization|cookie|api_key|apikey|service_role|whatsapp|phone|email|full_name|fullName/i;

function redactDetail(
  value: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (!value) return undefined;
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      clean[k] = "[REDACTED]";
    } else if (typeof v === "string" && v.length > 250) {
      clean[k] = `${v.slice(0, 250)}...[truncated]`;
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export function maskIp(ip: string | null | undefined): string {
  if (!ip) return "unknown";
  if (ip.includes(".")) {
    const parts = ip.split(".");
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.x`;
  }
  if (ip.includes(":")) {
    return `${ip.split(":").slice(0, 3).join(":")}::x`;
  }
  return "masked";
}

/**
 * Emits structured JSON security telemetry without leaking credentials,
 * tokens, passwords, or complete customer PII.
 */
export function logSecurityEvent(input: SecurityEvent): void {
  const entry = {
    timestamp: new Date().toISOString(),
    service: "urtrip-security",
    event: input.event,
    level: input.level,
    actorId: input.actorId ?? null,
    actorRole: input.actorRole ?? null,
    ip: maskIp(input.ip),
    path: input.path ?? null,
    detail: redactDetail(input.detail),
  };

  const serialized = JSON.stringify(entry);
  if (input.level === "error") {
    console.error(serialized);
  } else if (input.level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}
