#!/usr/bin/env node

/**
 * Post-deployment verification smoke script for UrTrip.
 * Usage:
 *   node scripts/verify-production.mjs https://www.your-urtrip-domain.com
 */

const baseUrl = (process.argv[2] || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

const PUBLIC_PAGES = [
  "/en",
  "/hi",
  "/en/about",
  "/hi/about",
  "/en/destinations",
  "/hi/destinations",
  "/en/packages",
  "/hi/packages",
  "/en/travel-guide",
  "/hi/travel-guide",
  "/en/gallery",
  "/hi/gallery",
  "/en/contact",
  "/hi/contact",
  "/en/privacy-policy",
  "/en/terms",
  "/en/service-partners",
  "/en/tours-from/gorakhpur",
  "/en/tours-from/delhi",
  "/en/tours-from/lucknow",
];

const DESTINATIONS = ["kathmandu", "pokhara", "muktinath", "chitwan", "lumbini", "janakpur"];
const PACKAGES = [
  "nepal-weekend-tour",
  "kathmandu-spiritual-tour",
  "kathmandu-pokhara-tour",
  "muktinath-pilgrimage-tour",
  "nepal-family-holiday",
  "nepal-honeymoon-tour",
  "complete-nepal-experience",
  "customized-nepal-tour",
];

let failed = 0;

async function checkGet(path, expectedStatus = 200) {
  const res = await fetch(`${baseUrl}${path}`, { redirect: "manual" });
  if (res.status !== expectedStatus) {
    console.error(`FAIL GET ${path} -> expected ${expectedStatus}, got ${res.status}`);
    failed++;
  }
  return res;
}

async function main() {
  console.log(`Verifying UrTrip deployment at ${baseUrl}...`);

  const healthRes = await checkGet("/api/health", 200);
  const health = await healthRes.json();
  console.log("Health:", JSON.stringify(health));

  for (const p of PUBLIC_PAGES) {
    await checkGet(p, 200);
  }
  for (const d of DESTINATIONS) {
    await checkGet(`/en/destinations/${d}`, 200);
    await checkGet(`/hi/destinations/${d}`, 200);
  }
  for (const pkg of PACKAGES) {
    await checkGet(`/en/packages/${pkg}`, 200);
    await checkGet(`/hi/packages/${pkg}`, 200);
  }

  await checkGet("/en/destinations/does-not-exist", 404);
  await checkGet("/en/packages/does-not-exist", 404);
  await checkGet("/sitemap.xml", 200);
  await checkGet("/robots.txt", 200);
  await checkGet("/admin/login", 200);

  // Security Headers on /en
  const homeRes = await fetch(`${baseUrl}/en`);
  for (const hdr of [
    "content-security-policy",
    "x-frame-options",
    "x-content-type-options",
    "referrer-policy",
    "permissions-policy",
  ]) {
    if (!homeRes.headers.get(hdr)) {
      console.error(`FAIL missing security header: ${hdr}`);
      failed++;
    }
  }
  if (baseUrl.startsWith("https://") && !homeRes.headers.get("strict-transport-security")) {
    console.error("FAIL missing Strict-Transport-Security on HTTPS deployment");
    failed++;
  }

  // CSRF Origin Guard check
  const csrfRes = await fetch(`${baseUrl}/api/enquiries`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://attacker.example",
    },
    body: JSON.stringify({ fullName: "Probe" }),
  });
  if (csrfRes.status !== 403) {
    console.error(`FAIL CSRF cross-origin probe expected 403, got ${csrfRes.status}`);
    failed++;
  }

  // Protected Admin API check
  const adminRes = await fetch(`${baseUrl}/api/admin/packages`);
  if (adminRes.status !== 401 && adminRes.status !== 503) {
    console.error(`FAIL unauthenticated /api/admin/packages expected 401/503, got ${adminRes.status}`);
    failed++;
  }

  if (failed > 0) {
    console.error(`\nVerification FAILED (${failed} checks failed).`);
    process.exit(1);
  }
  console.log("\nALL post-deployment verification checks passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
