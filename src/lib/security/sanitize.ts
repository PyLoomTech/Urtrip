/**
 * Strips CR/LF and ASCII control characters to prevent email header injection.
 */
export function stripCrlf(value: string): string {
  return value.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim();
}

/**
 * Validates that a media URL is either a safe local `/images/...` asset path
 * (without `..` traversal) or an HTTPS URL (blocking `javascript:`, `data:`, `http:` etc.).
 */
export function isSafeMediaUrl(value: string | null | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return !trimmed.includes("..") && !trimmed.includes("\\");
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validates external social/website URLs (allows only https:// or http://).
 */
export function isSafeHttpUrl(value: string | null | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
