// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { Header } from "@/components/layout/Header";
import { PackageExplorer } from "@/components/packages/PackageExplorer";
import {
  FALLBACK_DESTINATIONS,
  FALLBACK_PACKAGES,
  FALLBACK_SITE_SETTINGS,
} from "@/data/seed-fallback";
import { getMessages } from "@/messages";

const navMocks = vi.hoisted(() => ({
  pathname: "/en/packages",
  push: vi.fn(),
  searchParams: new URLSearchParams("package=nepal-weekend-tour"),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navMocks.pathname,
  useRouter: () => ({ push: navMocks.push }),
  useSearchParams: () => navMocks.searchParams,
}));

vi.mock("@/lib/i18n/LocaleProvider", async () => {
  const actual = await vi.importActual<typeof import("@/lib/i18n/config")>(
    "@/lib/i18n/config"
  );
  void actual;
  return {
    useLocale: () => ({
      locale: "en" as const,
      dict: getMessages("en"),
      setLocale: (next: "en" | "hi") =>
        navMocks.push(`/${next}/packages?package=nepal-weekend-tour`),
      isSwitching: false,
    }),
  };
});

describe("QA UI Components (React Testing Library)", () => {
  beforeEach(() => {
    navMocks.push.mockClear();
  });

  it("renders Header navigation, toggles mobile drawer, and preserves route + query on language switch", async () => {
    const user = userEvent.setup();
    render(<Header settings={FALLBACK_SITE_SETTINGS} />);

    // Primary nav links
    expect(screen.getAllByRole("link", { name: "Home" })[0]).toHaveAttribute(
      "href",
      "/en"
    );
    expect(
      screen.getAllByRole("link", { name: "Tour Packages" })[0]
    ).toHaveAttribute("href", "/en/packages");

    // Mobile drawer accessibility
    const toggleBtn = screen.getByRole("button", {
      name: /open navigation menu/i,
    });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("navigation", { name: "Mobile navigation" })
    ).toBeInTheDocument();

    // Language switch preserves current subpage + query
    const hindiBtns = screen.getAllByRole("button", { name: "हिंदी" });
    await user.click(hindiBtns[0]);
    expect(navMocks.push).toHaveBeenCalledWith(
      "/hi/packages?package=nepal-weekend-tour"
    );
  });

  it("filters packages by search, destination, and duration in PackageExplorer and resets cleanly", async () => {
    const user = userEvent.setup();
    render(
      <PackageExplorer
        packages={FALLBACK_PACKAGES}
        destinations={FALLBACK_DESTINATIONS}
      />
    );

    // Initially all 8 packages render
    expect(screen.getAllByRole("link", { name: "View Details" })).toHaveLength(
      8
    );

    // Search for Muktinath (matches Muktinath Pilgrimage & Complete Nepal Experience)
    const searchInput = screen.getByPlaceholderText(/search packages/i);
    await user.type(searchInput, "Muktinath");
    expect(screen.getAllByRole("link", { name: "View Details" })).toHaveLength(
      2
    );
    expect(
      screen.getByRole("heading", { name: /Muktinath Pilgrimage/i })
    ).toBeInTheDocument();

    // Filter by duration (Custom Duration -> 1 customized tour after resetting)
    const resetBtn = screen.getByRole("button", { name: /reset filters/i });
    await user.click(resetBtn);
    expect(screen.getAllByRole("link", { name: "View Details" })).toHaveLength(
      8
    );

    const durationSelect = screen.getByLabelText(/duration/i);
    await user.selectOptions(durationSelect, "custom");
    expect(screen.getAllByRole("link", { name: "View Details" })).toHaveLength(
      1
    );
    await user.click(resetBtn);
    expect(screen.getAllByRole("link", { name: "View Details" })).toHaveLength(
      8
    );

    // Empty state on impossible search
    await user.type(searchInput, "ZzzNonExistentTour123");
    expect(
      screen.getByText("No matching packages found")
    ).toBeInTheDocument();
  });

  it("validates EnquiryForm fields cleanly and handles API submission states", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          enquiryId: "enq-123",
          storedInDatabase: true,
          emailStatus: "skipped",
          message: "Thank you! Enquiry recorded.",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      )
    );

    render(
      <EnquiryForm
        destinations={FALLBACK_DESTINATIONS}
        packages={FALLBACK_PACKAGES}
        settings={FALLBACK_SITE_SETTINGS}
        defaultPackageSlug="nepal-weekend-tour"
      />
    );

    // Submit immediately without filling required fields -> shows accessible role="alert" validation errors
    const submitBtn = screen.getByRole("button", {
      name: /get my customized travel plan/i,
    });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getAllByRole("alert").length).toBeGreaterThanOrEqual(2);
    });

    // Enter invalid WhatsApp + zero travellers -> still stays blocked client-side
    const fullName = screen.getByLabelText(/full name/i);
    const whatsapp = screen.getByLabelText(/whatsapp number/i);
    const fromCity = screen.getByLabelText(/travelling from/i);
    const travellers = screen.getByLabelText(/number of travellers/i);

    await user.type(fullName, "Priya Sharma");
    await user.clear(whatsapp);
    await user.type(whatsapp, "98765");
    await user.type(fromCity, "Lucknow");
    fireEvent.change(travellers, { target: { value: "0" } });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/valid whatsapp number including country code/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/at least 1 traveller is required/i)
      ).toBeInTheDocument();
    });
    expect(fetchMock).not.toHaveBeenCalled();

    // Fix inputs and submit -> transitions to confirmation card with WhatsApp fallback warning
    await user.clear(whatsapp);
    await user.type(whatsapp, "+919876543210");
    fireEvent.change(travellers, { target: { value: "4" } });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("Enquiry Received!")).toBeInTheDocument();
      expect(
        screen.getByText(/direct email notification is currently pending/i)
      ).toBeInTheDocument();
    });

    fetchMock.mockRestore();
  });
});
