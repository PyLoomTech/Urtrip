import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const ARTIFACTS_DIR =
  process.env.QA_SCREENSHOT_DIR ||
  "C:/Users/panth/.gemini/antigravity/brain/67ad346c-cb0b-4ca6-9ec1-fed7f8abd552";

const MAIN_PUBLIC_PATHS = [
  "",
  "/about",
  "/destinations",
  "/packages",
  "/travel-guide",
  "/gallery",
  "/contact",
];

const DESTINATIONS = [
  { slug: "kathmandu", en: "Kathmandu", hi: "काठमांडू" },
  { slug: "pokhara", en: "Pokhara", hi: "पोखरा" },
  { slug: "muktinath", en: "Muktinath", hi: "मुक्तिनाथ" },
  { slug: "chitwan", en: "Chitwan", hi: "चितवन" },
  { slug: "lumbini", en: "Lumbini", hi: "लुम्बिनी" },
  { slug: "janakpur", en: "Janakpur", hi: "जनकपुर" },
];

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

async function assertHealthyPage(page: Page, url: string) {
  const errors: string[] = [];
  const onPageError = (err: Error) => errors.push(`pageerror: ${err.message}`);
  const onConsoleError = (msg: { type: () => string; text: () => string }) => {
    if (msg.type() === "error") {
      errors.push(`console.error: ${msg.text()}`);
    }
  };

  page.on("pageerror", onPageError);
  page.on("console", onConsoleError);

  const response = await page.goto(url, { waitUntil: "networkidle" });
  expect(response?.status(), `HTTP status for ${url}`).toBeLessThan(400);

  await expect(page.locator("header").first()).toBeVisible();
  await expect(page.locator("main").first()).toBeVisible();
  await expect(page.locator("footer").first()).toBeVisible();

  // Check zero horizontal overflow on current viewport
  const overflow = await page.evaluate(() => {
    return (
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
    );
  });
  expect(overflow, `Horizontal overflow on ${url}`).toBeLessThanOrEqual(2);

  // Trigger lazy-loaded images once smoothly and let network settle
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForLoadState("networkidle").catch(() => {});

  // Verify loaded visible images have non-zero intrinsic dimensions
  const brokenImages = await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img"));
    const broken: string[] = [];
    for (const img of imgs) {
      if (!img.complete) {
        await new Promise((r) => setTimeout(r, 200));
      }
      if (img.complete && img.naturalWidth === 0) {
        broken.push(img.getAttribute("src") || img.alt || "unknown-img");
      }
    }
    return broken;
  });
  expect(brokenImages, `Broken images on ${url}`).toEqual([]);

  await page.evaluate(() => window.scrollTo(0, 0));
  page.off("pageerror", onPageError);
  page.off("console", onConsoleError);
  expect(errors, `Runtime console/page errors on ${url}`).toEqual([]);
}

test.describe("UrTrip Complete End-to-End & Responsive QA", () => {
  test("verifies public pages, navigation, responsive drawer, language switch, and captures screenshots", async ({
    page,
  }, testInfo) => {
    const isDesktopChromium = testInfo.project.name === "chromium-desktop";
    const isMobilePhone = testInfo.project.name === "mobile-phone";

    // Test homepage + key public routes across every browser & device project
    const samplePaths = isDesktopChromium
      ? MAIN_PUBLIC_PATHS
      : ["", "/destinations", "/packages", "/contact"];

    for (const rel of samplePaths) {
      await assertHealthyPage(page, `/en${rel}`);
      if (isDesktopChromium && rel === "") {
        await page.screenshot({
          path: path.join(ARTIFACTS_DIR, "qa_home_desktop_en.png"),
          fullPage: false,
        });
      }
    }

    if (isDesktopChromium) {

      // Verify legal & India departure pages
      for (const extra of [
        "/en/privacy-policy",
        "/en/terms",
        "/en/service-partners",
        "/en/tours-from/gorakhpur",
        "/en/tours-from/delhi",
        "/en/tours-from/lucknow",
      ]) {
        await assertHealthyPage(page, extra);
      }

      await page.goto("/en/destinations", { waitUntil: "domcontentloaded" });
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, "qa_destinations_en.png"),
        fullPage: false,
      });
    }

    // Mobile drawer check on phone/tablet viewports
    if (isMobilePhone) {
      await page.goto("/hi", { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1").first()).toBeVisible();
      const menuBtn = page.getByRole("button", {
        name: /नेविगेशन मेनू खोलें|open navigation menu/i,
      });
      await expect(menuBtn).toBeVisible();
      await menuBtn.click();
      await expect(
        page.getByRole("navigation", { name: "Mobile navigation" })
      ).toBeVisible();
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, "qa_home_mobile_hi.png"),
        fullPage: false,
      });
    }

    // Language switch preserves path and query parameter
    await page.goto("/en/contact?package=nepal-weekend-tour", {
      waitUntil: "domcontentloaded",
    });
    const hindiBtn = page.getByRole("button", { name: "हिंदी" }).first();
    await hindiBtn.click();
    await page.waitForURL("**/hi/contact?package=nepal-weekend-tour");
    await expect(page.locator("h1").first()).toContainText(/नेपाल/);
  });

  test("verifies all 6 destinations, 8 packages, filtering, 404 guards & quote flow", async ({
    page,
  }, testInfo) => {
    const isDesktopChromium = testInfo.project.name === "chromium-desktop";

    // Filter packages on /en/packages across all browsers
    await page.goto("/en/packages", { waitUntil: "networkidle" });
    await expect(page.getByRole("link", { name: "View Details" })).toHaveCount(
      8
    );

    if (isDesktopChromium) {
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, "qa_packages_explorer.png"),
        fullPage: false,
      });
    }

    const searchInput = page.getByPlaceholder(/search packages/i);
    await searchInput.click();
    await searchInput.fill("Muktinath");
    await expect(page.getByRole("link", { name: "View Details" })).toHaveCount(
      2
    );
    await page.getByRole("button", { name: /reset filters/i }).click();
    await expect(page.getByRole("link", { name: "View Details" })).toHaveCount(
      8
    );

    // Check full 6 destinations + 8 packages catalog on Chromium desktop (and key samples on other browsers)
    const destSubset = isDesktopChromium ? DESTINATIONS : DESTINATIONS.slice(0, 2);
    for (const d of destSubset) {
      await assertHealthyPage(page, `/en/destinations/${d.slug}`);
      await expect(page.locator("h1").first()).toContainText(d.en);

      await assertHealthyPage(page, `/hi/destinations/${d.slug}`);
      await expect(page.locator("h1").first()).toContainText(d.hi);
    }

    const pkgSubset = isDesktopChromium ? PACKAGES : PACKAGES.slice(0, 2);
    for (const slug of pkgSubset) {
      await assertHealthyPage(page, `/en/packages/${slug}`);
      const quoteLink = page
        .getByRole("link", { name: /get a quote for this package/i })
        .first();
      await expect(quoteLink).toHaveAttribute(
        "href",
        `/en/contact?package=${slug}`
      );
      if (isDesktopChromium && slug === "nepal-weekend-tour") {
        await page.screenshot({
          path: path.join(ARTIFACTS_DIR, "qa_package_detail.png"),
          fullPage: false,
        });
      }
      await assertHealthyPage(page, `/hi/packages/${slug}`);
    }

    if (isDesktopChromium) {
      // Dynamic 404 check for nonexistent/unpublished slugs
      const missDest = await page.goto("/en/destinations/unpublished-place");
      expect(missDest?.status()).toBe(404);
      const missPkg = await page.goto("/en/packages/unpublished-package");
      expect(missPkg?.status()).toBe(404);
    }
  });

  test("verifies Enquiry form validation & Admin authentication gate", async ({
    page,
  }, testInfo) => {
    const isDesktopChromium = testInfo.project.name === "chromium-desktop";

    await page.goto("/en/contact?package=nepal-weekend-tour", {
      waitUntil: "domcontentloaded",
    });

    // Prefilled destination from query string
    const destInput = page.getByLabel(/preferred destination/i);
    await expect(destInput).toHaveValue("Nepal Weekend Tour");

    // Client validation check for missing fields + zero travellers
    await page.getByLabel(/number of travellers/i).fill("0");
    await page
      .getByRole("button", { name: /get my customized travel plan/i })
      .click();
    await expect(page.locator('[role="alert"]').first()).toBeVisible();

    if (isDesktopChromium) {
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, "qa_contact_enquiry.png"),
        fullPage: false,
      });
    }

    // Protected admin routes redirect unauthenticated browsers to /admin/login
    await page.goto("/admin/dashboard", { waitUntil: "domcontentloaded" });
    await page.waitForURL("**/admin/login**");
    await expect(page.locator("input[type='email']")).toBeVisible();

    if (isDesktopChromium) {
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, "qa_admin_login.png"),
        fullPage: false,
      });
    }
  });
});
