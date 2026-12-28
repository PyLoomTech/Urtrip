import { describe, expect, it, vi } from "vitest";
import { parseBoundedJson, verifySameOriginRequest } from "@/lib/security/csrf";
import { logSecurityEvent } from "@/lib/security/logger";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import {
  isSafeHttpUrl,
  isSafeMediaUrl,
  stripCrlf,
} from "@/lib/security/sanitize";
import { isAdminSessionIdleExpired } from "@/lib/security/session";
import { validateUploadBinary } from "@/lib/security/upload-guard";
import {
  adminProvisionSchema,
  enquiryInputSchema,
  tourPackageSchema,
} from "@/lib/validation/schemas";
import { evaluateAdminAccess } from "@/services/admin-auth.service";

describe("Security Hardening: Authentication, RBAC & Session Controls", () => {
  it("denies unauthenticated users (401) and idle-expired sessions (401)", () => {
    const unauth = evaluateAdminAccess(
      {
        authenticated: false,
        isAuthorizedAdmin: false,
        supabaseConfigured: true,
        idleExpired: false,
        userId: null,
        email: null,
        fullName: null,
        role: null,
      },
      "packages:manage"
    );
    expect(unauth.ok).toBe(false);
    if (!unauth.ok) expect(unauth.response.status).toBe(401);

    const idle = evaluateAdminAccess(
      {
        authenticated: false,
        isAuthorizedAdmin: false,
        supabaseConfigured: true,
        idleExpired: true,
        userId: null,
        email: null,
        fullName: null,
        role: null,
      },
      "dashboard:view"
    );
    expect(idle.ok).toBe(false);
    if (!idle.ok) expect(idle.response.status).toBe(401);

    const now = Date.now();
    expect(isAdminSessionIdleExpired(String(now - 5 * 60 * 1000), now)).toBe(false);
    expect(isAdminSessionIdleExpired(String(now - 31 * 60 * 1000), now)).toBe(true);
    expect(isAdminSessionIdleExpired("not-a-number", now)).toBe(true);
  });

  it("blocks cross-role privilege escalation across CONTENT_MANAGER and ENQUIRY_MANAGER", () => {
    const contentMgr = {
      authenticated: true,
      isAuthorizedAdmin: true,
      supabaseConfigured: true,
      idleExpired: false,
      userId: "u1",
      email: "cm@urtrip.example",
      fullName: "CM",
      role: "CONTENT_MANAGER" as const,
    };

    const cmTryUsers = evaluateAdminAccess(contentMgr, "admins:manage");
    expect(cmTryUsers.ok).toBe(false);
    if (!cmTryUsers.ok) expect(cmTryUsers.response.status).toBe(403);

    const cmTryEnquiries = evaluateAdminAccess(contentMgr, "enquiries:manage");
    expect(cmTryEnquiries.ok).toBe(false);
    if (!cmTryEnquiries.ok) expect(cmTryEnquiries.response.status).toBe(403);

    const enquiryMgr = { ...contentMgr, role: "ENQUIRY_MANAGER" as const };
    const emTryPkg = evaluateAdminAccess(enquiryMgr, "packages:manage");
    expect(emTryPkg.ok).toBe(false);
    if (!emTryPkg.ok) expect(emTryPkg.response.status).toBe(403);
  });

  it("enforces strong password complexity on admin provisioning", () => {
    expect(
      adminProvisionSchema.safeParse({
        email: "staff@urtrip.example",
        full_name: "Staff",
        role: "CONTENT_MANAGER",
        password: "weakpassword",
      }).success
    ).toBe(false);

    expect(
      adminProvisionSchema.safeParse({
        email: "staff@urtrip.example",
        full_name: "Staff",
        role: "CONTENT_MANAGER",
        password: "UrTrip$StrongPass2026",
      }).success
    ).toBe(true);
  });
});

describe("Security Hardening: CSRF, Rate Limiting & Payload Bounds", () => {
  it("rejects cross-origin state-changing requests with 403 and allows same-origin", () => {
    const crossOriginReq = new Request("http://localhost:3000/api/admin/packages", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://attacker.example",
      },
    });
    const blocked = verifySameOriginRequest(crossOriginReq);
    expect(blocked?.status).toBe(403);

    const sameOriginReq = new Request("http://localhost:3000/api/admin/packages", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
    });
    expect(verifySameOriginRequest(sameOriginReq)).toBeNull();
  });

  it("rejects oversized JSON payloads with 413", async () => {
    const bigBody = JSON.stringify({ data: "x".repeat(5000) });
    const req = new Request("http://localhost:3000/api/enquiries", {
      method: "POST",
      body: bigBody,
    });
    const res = await parseBoundedJson(req, 1024);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.response.status).toBe(413);
  });

  it("enforces rate limiting and returns 429 with Retry-After header", async () => {
    const bucket = `test-bucket-${Date.now()}`;
    const id = "198.51.100.10";

    expect(
      await enforceRateLimit({ bucket, identifier: id, limit: 2, windowSeconds: 60 })
    ).toBeNull();
    expect(
      await enforceRateLimit({ bucket, identifier: id, limit: 2, windowSeconds: 60 })
    ).toBeNull();

    const third = await enforceRateLimit({
      bucket,
      identifier: id,
      limit: 2,
      windowSeconds: 60,
    });
    expect(third).not.toBeNull();
    expect(third?.status).toBe(429);
    expect(third?.headers.get("Retry-After")).toBeTruthy();
  });
});

describe("Security Hardening: File Upload Magic Bytes, Injection & URL Safety", () => {
  it("validates binary signatures and rejects disguised scripts or mismatched extensions", () => {
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(validateUploadBinary(validPng, "image/png", "photo.png").ok).toBe(true);

    const fakeHtmlAsJpg = Buffer.from("<script>alert(1)</script>");
    const rejected = validateUploadBinary(fakeHtmlAsJpg, "image/jpeg", "evil.jpg");
    expect(rejected.ok).toBe(false);

    const wrongExtension = validateUploadBinary(validPng, "image/png", "photo.exe");
    expect(wrongExtension.ok).toBe(false);
  });

  it("blocks javascript:, data:, protocol-relative, and path traversal URLs", () => {
    expect(isSafeMediaUrl("/images/destinations/kathmandu.jpg")).toBe(true);
    expect(isSafeMediaUrl("https://project.supabase.co/storage/v1/object/public/urtrip-media/a.jpg")).toBe(true);
    expect(isSafeMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeMediaUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeMediaUrl("/images/../secret.txt")).toBe(false);
    expect(isSafeMediaUrl("//evil.example/a.png")).toBe(false);
    expect(isSafeHttpUrl("javascript:void(0)")).toBe(false);
    expect(isSafeHttpUrl("https://instagram.com/urtrip")).toBe(true);
  });

  it("rejects SQLi/XSS slugs and unsafe URLs in CMS schemas", () => {
    expect(
      tourPackageSchema.safeParse({
        slug: "bad-slug'; DROP TABLE enquiries;--",
        title_en: "Test",
        title_hi: "टेस्ट",
        short_description_en: "Valid description here.",
        short_description_hi: "मान्य विवरण यहाँ।",
        description_en: "Detailed description exceeding twenty chars.",
        description_hi: "बीस अक्षरों से अधिक विस्तृत विवरण।",
        nights: 2,
        days: 3,
        duration_label_en: "2N/3D",
        duration_label_hi: "2 रात/3 दिन",
        transportation_en: "Private car",
        transportation_hi: "निजी कार",
        price_label_en: "Request quote",
        price_label_hi: "कोटेशन मांगें",
        price_note_en: "Editable note",
        price_note_hi: "नोट",
      }).success
    ).toBe(false);

    expect(
      enquiryInputSchema.safeParse({
        fullName: "Aarav",
        whatsappNumber: "+919876543210",
        travellingFrom: "Delhi",
        preferredDestination: "Kathmandu",
        numberOfTravellers: 2,
      }).success
    ).toBe(true);
  });

  it("strips CRLF header injection characters and redacts sensitive log fields", () => {
    expect(stripCrlf("Kathmandu\r\nBcc: evil@attacker.example")).toBe(
      "Kathmandu Bcc: evil@attacker.example"
    );

    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    logSecurityEvent({
      event: "test.redaction",
      level: "warn",
      ip: "203.0.113.45",
      detail: {
        password: "SecretPassword123!",
        whatsappNumber: "+919876543210",
        safeCode: "ERR_TEST",
      },
    });
    expect(spy).toHaveBeenCalledTimes(1);
    const logged = String(spy.mock.calls[0][0]);
    expect(logged).not.toContain("SecretPassword123!");
    expect(logged).not.toContain("9876543210");
    expect(logged).toContain("[REDACTED]");
    expect(logged).toContain("203.0.113.x");
    spy.mockRestore();
  });
});
