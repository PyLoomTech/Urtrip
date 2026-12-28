/**
 * Privacy-safe Google Analytics 4 event helpers.
 * STRICT RULE: Never send personal information (names, WhatsApp/phone numbers,
 * emails, or free-text enquiry notes) to analytics.
 */

export const ANALYTICS_CONSENT_COOKIE = "urtrip_analytics_consent";

export type AnalyticsEventName =
  | "enquiry_submit"
  | "whatsapp_click"
  | "phone_click"
  | "package_detail_view"
  | "contact_form_start";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function hasAnalyticsConsent(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.includes(`${ANALYTICS_CONSENT_COOKIE}=granted`);
}

export function trackAnalyticsEvent(
  eventName: AnalyticsEventName,
  params: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return;
  if (typeof window.gtag !== "function") return;

  // Strip any accidental PII-like keys as defense-in-depth
  const forbiddenKeys = new Set([
    "fullName",
    "full_name",
    "name",
    "email",
    "phone",
    "whatsapp",
    "whatsappNumber",
    "whatsapp_number",
    "requirements",
    "additionalRequirements",
  ]);

  const safeParams: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!forbiddenKeys.has(key)) {
      safeParams[key] = value;
    }
  }

  window.gtag("event", eventName, safeParams);
}
