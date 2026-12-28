"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  Archive,
  Copy,
  Edit3,
  Eye,
  Globe,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  AdminToastBanner,
  LinesArrayField,
  MediaUploadField,
  PaginationControls,
  StatusBadge,
} from "@/components/admin/AdminUiHelpers";
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  Input,
  LoadingIndicator,
  Modal,
  SectionHeading,
  Select,
  Textarea,
} from "@/components/ui";
import type {
  ContentStatus,
  CurrencyCode,
  Destination,
  PackageAvailability,
  PricingDisplayMode,
  TourPackage,
} from "@/types/database";

type PackageFormState = {
  id?: string;
  slug: string;
  title_en: string;
  title_hi: string;
  short_description_en: string;
  short_description_hi: string;
  description_en: string;
  description_hi: string;
  nights: number;
  days: number;
  is_custom_duration: boolean;
  duration_label_en: string;
  duration_label_hi: string;
  category: string;
  travel_type: string;
  highlights_en: string[];
  highlights_hi: string[];
  destination_slugs: string[];
  cover_image_url: string;
  gallery_urls_text: string;
  accommodation_en: string[];
  accommodation_hi: string[];
  transportation_en: string;
  transportation_hi: string;
  inclusions_en: string[];
  inclusions_hi: string[];
  exclusions_en: string[];
  exclusions_hi: string[];
  pricing_mode: PricingDisplayMode;
  currency: CurrencyCode;
  starting_price_inr: string;
  price_label_en: string;
  price_label_hi: string;
  price_note_en: string;
  price_note_hi: string;
  show_price: boolean;
  availability_status: PackageAvailability;
  seo_title_en: string;
  seo_title_hi: string;
  seo_description_en: string;
  seo_description_hi: string;
  is_featured: boolean;
  sort_order: number;
  status: ContentStatus;
};

const EMPTY_FORM: PackageFormState = {
  slug: "",
  title_en: "",
  title_hi: "",
  short_description_en: "",
  short_description_hi: "",
  description_en: "",
  description_hi: "",
  nights: 3,
  days: 4,
  is_custom_duration: false,
  duration_label_en: "3 Nights / 4 Days",
  duration_label_hi: "3 रातें / 4 दिन",
  category: "Spiritual",
  travel_type: "Private Tour",
  highlights_en: [],
  highlights_hi: [],
  destination_slugs: [],
  cover_image_url: "",
  gallery_urls_text: "",
  accommodation_en: [],
  accommodation_hi: [],
  transportation_en: "Private AC vehicle (confirmed on quotation)",
  transportation_hi: "निजी AC वाहन (कोटेशन पर पुष्टि)",
  inclusions_en: [],
  inclusions_hi: [],
  exclusions_en: [],
  exclusions_hi: [],
  pricing_mode: "request_quote",
  currency: "INR",
  starting_price_inr: "",
  price_label_en: "Request a Quotation",
  price_label_hi: "कोटेशन का अनुरोध करें",
  price_note_en: "Final quotation depends on travel dates and hotel tier.",
  price_note_hi: "अंतिम कोटेशन यात्रा तिथियों और होटल श्रेणी पर निर्भर है।",
  show_price: false,
  availability_status: "on_request",
  seo_title_en: "",
  seo_title_hi: "",
  seo_description_en: "",
  seo_description_hi: "",
  is_featured: false,
  sort_order: 10,
  status: "draft",
};

function toFormState(pkg: TourPackage): PackageFormState {
  return {
    id: pkg.id,
    slug: pkg.slug,
    title_en: pkg.title_en,
    title_hi: pkg.title_hi,
    short_description_en: pkg.short_description_en,
    short_description_hi: pkg.short_description_hi,
    description_en: pkg.description_en,
    description_hi: pkg.description_hi,
    nights: pkg.nights ?? 0,
    days: pkg.days ?? 1,
    is_custom_duration: pkg.is_custom_duration,
    duration_label_en: pkg.duration_label_en,
    duration_label_hi: pkg.duration_label_hi,
    category: pkg.category ?? "General",
    travel_type: pkg.travel_type ?? "Private Tour",
    highlights_en: pkg.highlights_en ?? [],
    highlights_hi: pkg.highlights_hi ?? [],
    destination_slugs: pkg.destination_slugs ?? [],
    cover_image_url: pkg.cover_image_url ?? "",
    gallery_urls_text: (pkg.gallery_images ?? []).map((g) => g.url).join("\n"),
    accommodation_en: pkg.accommodation_en ?? [],
    accommodation_hi: pkg.accommodation_hi ?? [],
    transportation_en: pkg.transportation_en,
    transportation_hi: pkg.transportation_hi,
    inclusions_en: pkg.inclusions_en ?? [],
    inclusions_hi: pkg.inclusions_hi ?? [],
    exclusions_en: pkg.exclusions_en ?? [],
    exclusions_hi: pkg.exclusions_hi ?? [],
    pricing_mode: pkg.pricing_mode,
    currency: pkg.currency ?? "INR",
    starting_price_inr:
      pkg.starting_price_inr !== null && pkg.starting_price_inr !== undefined
        ? String(pkg.starting_price_inr)
        : "",
    price_label_en: pkg.price_label_en,
    price_label_hi: pkg.price_label_hi,
    price_note_en: pkg.price_note_en,
    price_note_hi: pkg.price_note_hi,
    show_price: pkg.show_price,
    availability_status: pkg.availability_status,
    seo_title_en: pkg.seo_title_en ?? "",
    seo_title_hi: pkg.seo_title_hi ?? "",
    seo_description_en: pkg.seo_description_en ?? "",
    seo_description_hi: pkg.seo_description_hi ?? "",
    is_featured: pkg.is_featured,
    sort_order: pkg.sort_order,
    status: pkg.status,
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function PackagesManager() {
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [langTab, setLangTab] = useState<"en" | "hi">("en");
  const [form, setForm] = useState<PackageFormState>(EMPTY_FORM);

  const [previewPkg, setPreviewPkg] = useState<TourPackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TourPackage | null>(null);

  const loadPackages = useCallback(async () => {
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "10",
        status: statusFilter,
        search,
      });
      const res = await fetch(`/api/admin/packages?${qs.toString()}`);
      const json = (await res.json()) as {
        ok?: boolean;
        data?: TourPackage[];
        total?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Unable to load tour packages.");
      } else {
        setPackages(json.data ?? []);
        setTotal(json.total ?? 0);
      }
    } catch {
      setErrorMsg("Network error while loading tour packages.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      page: String(page),
      pageSize: "10",
      status: statusFilter,
      search,
    });
    fetch(`/api/admin/packages?${qs.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setErrorMsg(json.error || "Unable to load tour packages.");
        } else {
          setPackages(json.data ?? []);
          setTotal(json.total ?? 0);
          setErrorMsg(null);
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Network error while loading tour packages.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, statusFilter, search]);

  useEffect(() => {
    fetch("/api/admin/destinations")
      .then((r) => r.json())
      .then((j: { ok?: boolean; data?: Destination[] }) => {
        if (j.ok && j.data) setDestinations(j.data);
      })
      .catch(() => {});
  }, []);

  const openNew = () => {
    setForm(EMPTY_FORM);
    setLangTab("en");
    setEditorOpen(true);
  };

  const openEdit = (pkg: TourPackage) => {
    setForm(toFormState(pkg));
    setLangTab("en");
    setEditorOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const gallery_images = form.gallery_urls_text
      .split("\n")
      .map((u) => u.trim())
      .filter(Boolean)
      .map((url) => ({
        url,
        alt_en: form.title_en,
        alt_hi: form.title_hi || form.title_en,
      }));

    const payload = {
      ...(form.id ? { id: form.id } : {}),
      slug: form.slug.trim(),
      title_en: form.title_en,
      title_hi: form.title_hi,
      short_description_en: form.short_description_en,
      short_description_hi: form.short_description_hi,
      description_en: form.description_en,
      description_hi: form.description_hi,
      nights: form.is_custom_duration ? null : Number(form.nights),
      days: form.is_custom_duration ? null : Number(form.days),
      is_custom_duration: form.is_custom_duration,
      duration_label_en: form.duration_label_en,
      duration_label_hi: form.duration_label_hi,
      category: form.category,
      travel_type: form.travel_type,
      highlights_en: form.highlights_en,
      highlights_hi: form.highlights_hi,
      destination_slugs: form.destination_slugs,
      cover_image_url: form.cover_image_url.trim() || null,
      gallery_images,
      accommodation_en: form.accommodation_en,
      accommodation_hi: form.accommodation_hi,
      transportation_en: form.transportation_en,
      transportation_hi: form.transportation_hi,
      inclusions_en: form.inclusions_en,
      inclusions_hi: form.inclusions_hi,
      exclusions_en: form.exclusions_en,
      exclusions_hi: form.exclusions_hi,
      pricing_mode: form.pricing_mode,
      currency: form.currency,
      starting_price_inr:
        form.starting_price_inr.trim() !== ""
          ? Number(form.starting_price_inr)
          : null,
      price_label_en: form.price_label_en,
      price_label_hi: form.price_label_hi,
      price_note_en: form.price_note_en,
      price_note_hi: form.price_note_hi,
      show_price: form.show_price,
      availability_status: form.availability_status,
      seo_title_en: form.seo_title_en.trim() || null,
      seo_title_hi: form.seo_title_hi.trim() || null,
      seo_description_en: form.seo_description_en.trim() || null,
      seo_description_hi: form.seo_description_hi.trim() || null,
      is_featured: form.is_featured,
      sort_order: Number(form.sort_order),
      status: form.status,
    };

    try {
      const res = await fetch("/api/admin/packages", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Failed to save package.");
      } else {
        setSuccessMsg(
          form.id ? "Package updated successfully." : "Package created successfully."
        );
        setEditorOpen(false);
        await loadPackages();
      }
    } catch {
      setErrorMsg("Network error while saving package.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (pkg: TourPackage, status: ContentStatus) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = await fetch("/api/admin/packages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: pkg.id, status }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || "Status update failed.");
    } else {
      setSuccessMsg(`"${pkg.title_en}" marked as ${status}.`);
      await loadPackages();
    }
  };

  const handleDuplicate = async (pkg: TourPackage) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = await fetch("/api/admin/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duplicateFromId: pkg.id }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || "Duplicate failed.");
    } else {
      setSuccessMsg(`Duplicated "${pkg.title_en}" as a new draft.`);
      await loadPackages();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    const res = await fetch(`/api/admin/packages?id=${deleteTarget.id}`, {
      method: "DELETE",
    });
    setSaving(false);
    if (res.ok) {
      setSuccessMsg(`Deleted "${deleteTarget.title_en}".`);
      setDeleteTarget(null);
      await loadPackages();
    } else {
      setErrorMsg("Failed to delete package.");
    }
  };

  const toggleDestSlug = (slug: string) => {
    setForm((prev) => ({
      ...prev,
      destination_slugs: prev.destination_slugs.includes(slug)
        ? prev.destination_slugs.filter((s) => s !== slug)
        : [...prev.destination_slugs, slug],
    }));
  };

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="CMS Module"
        title="Tour Packages"
        subtitle="Create, edit, duplicate, preview, publish, unpublish, or archive Nepal tour packages."
        action={
          <Button variant="primary" onClick={openNew}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Tour Package</span>
          </Button>
        }
      />

      <AdminToastBanner
        success={successMsg}
        error={errorMsg}
        onClear={() => {
          setSuccessMsg(null);
          setErrorMsg(null);
        }}
      />

      {/* Search & Status Filters */}
      <Card>
        <CardContent className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="relative md:col-span-7">
            <Input
              label="Search Packages"
              placeholder="Search by title or slug..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-10"
            />
            <Search className="pointer-events-none absolute bottom-3 left-3.5 h-4 w-4 text-ink-muted" />
          </div>
          <div className="md:col-span-5">
            <Select
              label="Publication Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Statuses" },
                { value: "published", label: "Published" },
                { value: "draft", label: "Draft" },
                { value: "unpublished", label: "Unpublished" },
                { value: "archived", label: "Archived" },
              ]}
            />
          </div>
        </CardContent>
      </Card>

      {/* Packages Table */}
      <Card>
        <CardContent>
          {loading ? (
            <LoadingIndicator message="Loading tour packages..." />
          ) : packages.length === 0 ? (
            <EmptyState
              title="No tour packages found"
              description="Adjust your filters or create a new Nepal tour package."
              action={
                <Button variant="primary" onClick={openNew}>
                  Create Tour Package
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-ink-muted">
                      <th className="py-3 pr-4">Package</th>
                      <th className="py-3 pr-4">Duration</th>
                      <th className="py-3 pr-4">Pricing</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {packages.map((pkg) => (
                      <tr key={pkg.id} className="align-top">
                        <td className="py-3.5 pr-4">
                          <div className="font-semibold text-ink">
                            {pkg.title_en}
                          </div>
                          <div className="text-xs text-ink-muted">
                            /{pkg.slug} • {pkg.category ?? "General"}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 text-ink-muted">
                          {pkg.duration_label_en}
                        </td>
                        <td className="py-3.5 pr-4 text-xs">
                          {pkg.show_price && pkg.starting_price_inr ? (
                            <span className="font-semibold text-forest">
                              {pkg.currency ?? "INR"}{" "}
                              {pkg.starting_price_inr.toLocaleString("en-IN")}
                            </span>
                          ) : (
                            <span className="text-ink-muted">
                              {pkg.pricing_mode}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge status={pkg.status} />
                        </td>
                        <td className="py-3.5">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              title="Preview"
                              onClick={() => setPreviewPkg(pkg)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEdit(pkg)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              title="Duplicate"
                              onClick={() => handleDuplicate(pkg)}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                            {pkg.status !== "published" ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                  handleStatusChange(pkg, "published")
                                }
                              >
                                <Globe className="h-3.5 w-3.5" />
                                <span>Publish</span>
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleStatusChange(pkg, "unpublished")
                                }
                              >
                                Unpublish
                              </Button>
                            )}
                            {pkg.status !== "archived" ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                title="Archive"
                                onClick={() =>
                                  handleStatusChange(pkg, "archived")
                                }
                              >
                                <Archive className="h-3.5 w-3.5" />
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              variant="ghost"
                              title="Delete"
                              onClick={() => setDeleteTarget(pkg)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-red-600" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <PaginationControls
                page={page}
                pageSize={10}
                total={total}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Package Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={form.id ? `Edit: ${form.title_en}` : "Create New Tour Package"}
        description="Configure English and Hindi content, pricing display rules, and publication status."
        maxWidthClass="max-w-4xl"
      >
        <form onSubmit={handleSave} className="max-h-[75vh] space-y-6 overflow-y-auto pr-1">
          {/* Language Tabs */}
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={langTab === "en" ? "primary" : "outline"}
                onClick={() => setLangTab("en")}
              >
                English Content
              </Button>
              <Button
                size="sm"
                variant={langTab === "hi" ? "primary" : "outline"}
                onClick={() => setLangTab("hi")}
              >
                Hindi Content (हिंदी)
              </Button>
            </div>
            <Badge variant="gold">Slug & Config Shared</Badge>
          </div>

          {/* Core Identity & Duration */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Unique URL Slug"
              required
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              hint="Lowercase letters, numbers, and hyphens only."
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <Input
                label="Travel Type"
                value={form.travel_type}
                onChange={(e) => setForm({ ...form, travel_type: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <Input
              label="Nights"
              type="number"
              min={0}
              disabled={form.is_custom_duration}
              value={form.nights}
              onChange={(e) => setForm({ ...form, nights: Number(e.target.value) })}
            />
            <Input
              label="Days"
              type="number"
              min={1}
              disabled={form.is_custom_duration}
              value={form.days}
              onChange={(e) => setForm({ ...form, days: Number(e.target.value) })}
            />
            <Input
              label="Sort Order"
              type="number"
              min={0}
              value={form.sort_order}
              onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
            />
            <Select
              label="Publication Status"
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as ContentStatus })
              }
              options={[
                { value: "draft", label: "Draft" },
                { value: "published", label: "Published" },
                { value: "unpublished", label: "Unpublished" },
                { value: "archived", label: "Archived" },
              ]}
            />
          </div>

          <div className="flex flex-wrap gap-6 text-sm">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_custom_duration}
                onChange={(e) =>
                  setForm({ ...form, is_custom_duration: e.target.checked })
                }
              />
              <span>Custom duration (&ldquo;As per requirement&rdquo;)</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) =>
                  setForm({ ...form, is_featured: e.target.checked })
                }
              />
              <span>Featured on Homepage</span>
            </label>
          </div>

          {/* Destination Associations */}
          {destinations.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-ink">
                Associated Destinations
              </p>
              <div className="flex flex-wrap gap-2">
                {destinations.map((d) => (
                  <label
                    key={d.slug}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs font-medium"
                  >
                    <input
                      type="checkbox"
                      checked={form.destination_slugs.includes(d.slug)}
                      onChange={() => toggleDestSlug(d.slug)}
                    />
                    <span>{d.name_en}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          {/* Media */}
          <div className="grid gap-4 sm:grid-cols-2">
            <MediaUploadField
              label="Cover Image URL"
              folder="packages"
              value={form.cover_image_url}
              onChange={(url) => setForm({ ...form, cover_image_url: url })}
            />
            <Textarea
              label="Additional Gallery Image URLs"
              hint="One image URL per line."
              rows={3}
              value={form.gallery_urls_text}
              onChange={(e) =>
                setForm({ ...form, gallery_urls_text: e.target.value })
              }
            />
          </div>

          {/* Pricing Configuration */}
          <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-4">
            <p className="text-sm font-bold text-forest">
              Pricing Display Configuration
            </p>
            <div className="grid gap-4 sm:grid-cols-4">
              <Select
                label="Pricing Mode"
                value={form.pricing_mode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    pricing_mode: e.target.value as PricingDisplayMode,
                  })
                }
                options={[
                  { value: "request_quote", label: "Request a Quotation" },
                  { value: "contact_for_price", label: "Contact for Price" },
                  { value: "starting_from", label: "Starting From Price" },
                  { value: "fixed_price", label: "Fixed Price" },
                ]}
              />
              <Select
                label="Currency"
                value={form.currency}
                onChange={(e) =>
                  setForm({ ...form, currency: e.target.value as CurrencyCode })
                }
                options={[
                  { value: "INR", label: "INR (₹)" },
                  { value: "NPR", label: "NPR (रू)" },
                ]}
              />
              <Input
                label="Configured Price"
                type="number"
                min={0}
                placeholder="Optional integer"
                value={form.starting_price_inr}
                onChange={(e) =>
                  setForm({ ...form, starting_price_inr: e.target.value })
                }
              />
              <Select
                label="Availability"
                value={form.availability_status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    availability_status: e.target.value as PackageAvailability,
                  })
                }
                options={[
                  { value: "on_request", label: "On Request" },
                  { value: "available", label: "Available" },
                  { value: "seasonal", label: "Seasonal" },
                  { value: "unavailable", label: "Unavailable" },
                ]}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={form.show_price}
                onChange={(e) =>
                  setForm({ ...form, show_price: e.target.checked })
                }
              />
              <span>
                Explicitly show public starting/fixed price (only enable when
                rate is approved)
              </span>
            </label>
          </div>

          {/* Bilingual Fields */}
          {langTab === "en" ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Package Title (EN)"
                  required
                  value={form.title_en}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title_en: nextTitle,
                      slug: prev.id ? prev.slug : slugify(nextTitle),
                    }));
                  }}
                />
                <Input
                  label="Duration Label (EN)"
                  required
                  value={form.duration_label_en}
                  onChange={(e) =>
                    setForm({ ...form, duration_label_en: e.target.value })
                  }
                />
              </div>
              <Textarea
                label="Short Description (EN)"
                required
                rows={2}
                value={form.short_description_en}
                onChange={(e) =>
                  setForm({ ...form, short_description_en: e.target.value })
                }
              />
              <Textarea
                label="Full Description (EN)"
                required
                rows={4}
                value={form.description_en}
                onChange={(e) =>
                  setForm({ ...form, description_en: e.target.value })
                }
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <LinesArrayField
                  label="Package Highlights (EN)"
                  items={form.highlights_en}
                  onChange={(highlights_en) =>
                    setForm({ ...form, highlights_en })
                  }
                />
                <LinesArrayField
                  label="Accommodation Options (EN)"
                  items={form.accommodation_en}
                  onChange={(accommodation_en) =>
                    setForm({ ...form, accommodation_en })
                  }
                />
              </div>
              <Textarea
                label="Transportation Details (EN)"
                required
                rows={2}
                value={form.transportation_en}
                onChange={(e) =>
                  setForm({ ...form, transportation_en: e.target.value })
                }
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <LinesArrayField
                  label="Inclusions (EN)"
                  items={form.inclusions_en}
                  onChange={(inclusions_en) =>
                    setForm({ ...form, inclusions_en })
                  }
                />
                <LinesArrayField
                  label="Exclusions (EN)"
                  items={form.exclusions_en}
                  onChange={(exclusions_en) =>
                    setForm({ ...form, exclusions_en })
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Price Label (EN)"
                  required
                  value={form.price_label_en}
                  onChange={(e) =>
                    setForm({ ...form, price_label_en: e.target.value })
                  }
                />
                <Input
                  label="Price Note (EN)"
                  required
                  value={form.price_note_en}
                  onChange={(e) =>
                    setForm({ ...form, price_note_en: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="SEO Title (EN)"
                  value={form.seo_title_en}
                  onChange={(e) =>
                    setForm({ ...form, seo_title_en: e.target.value })
                  }
                />
                <Input
                  label="SEO Description (EN)"
                  value={form.seo_description_en}
                  onChange={(e) =>
                    setForm({ ...form, seo_description_en: e.target.value })
                  }
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Package Title (HI)"
                  required
                  value={form.title_hi}
                  onChange={(e) =>
                    setForm({ ...form, title_hi: e.target.value })
                  }
                />
                <Input
                  label="Duration Label (HI)"
                  required
                  value={form.duration_label_hi}
                  onChange={(e) =>
                    setForm({ ...form, duration_label_hi: e.target.value })
                  }
                />
              </div>
              <Textarea
                label="Short Description (HI)"
                required
                rows={2}
                value={form.short_description_hi}
                onChange={(e) =>
                  setForm({ ...form, short_description_hi: e.target.value })
                }
              />
              <Textarea
                label="Full Description (HI)"
                required
                rows={4}
                value={form.description_hi}
                onChange={(e) =>
                  setForm({ ...form, description_hi: e.target.value })
                }
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <LinesArrayField
                  label="Package Highlights (HI)"
                  items={form.highlights_hi}
                  onChange={(highlights_hi) =>
                    setForm({ ...form, highlights_hi })
                  }
                />
                <LinesArrayField
                  label="Accommodation Options (HI)"
                  items={form.accommodation_hi}
                  onChange={(accommodation_hi) =>
                    setForm({ ...form, accommodation_hi })
                  }
                />
              </div>
              <Textarea
                label="Transportation Details (HI)"
                required
                rows={2}
                value={form.transportation_hi}
                onChange={(e) =>
                  setForm({ ...form, transportation_hi: e.target.value })
                }
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <LinesArrayField
                  label="Inclusions (HI)"
                  items={form.inclusions_hi}
                  onChange={(inclusions_hi) =>
                    setForm({ ...form, inclusions_hi })
                  }
                />
                <LinesArrayField
                  label="Exclusions (HI)"
                  items={form.exclusions_hi}
                  onChange={(exclusions_hi) =>
                    setForm({ ...form, exclusions_hi })
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Price Label (HI)"
                  required
                  value={form.price_label_hi}
                  onChange={(e) =>
                    setForm({ ...form, price_label_hi: e.target.value })
                  }
                />
                <Input
                  label="Price Note (HI)"
                  required
                  value={form.price_note_hi}
                  onChange={(e) =>
                    setForm({ ...form, price_note_hi: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="SEO Title (HI)"
                  value={form.seo_title_hi}
                  onChange={(e) =>
                    setForm({ ...form, seo_title_hi: e.target.value })
                  }
                />
                <Input
                  label="SEO Description (HI)"
                  value={form.seo_description_hi}
                  onChange={(e) =>
                    setForm({ ...form, seo_description_hi: e.target.value })
                  }
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {form.id ? "Save Package Changes" : "Create Package"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Preview Before Publication Modal */}
      <Modal
        open={previewPkg !== null}
        onClose={() => setPreviewPkg(null)}
        title={previewPkg ? `Preview: ${previewPkg.title_en}` : ""}
        description="Admin-only preview (supports draft, unpublished, and archived states)."
        maxWidthClass="max-w-2xl"
      >
        {previewPkg ? (
          <div className="space-y-4">
            {previewPkg.cover_image_url ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-forest-soft">
                <Image
                  src={previewPkg.cover_image_url}
                  alt={previewPkg.title_en}
                  fill
                  className="object-cover"
                />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={previewPkg.status} />
              <Badge variant="forest">{previewPkg.duration_label_en}</Badge>
              <Badge variant="gold">{previewPkg.category ?? "General"}</Badge>
            </div>
            <p className="text-sm text-ink-muted">{previewPkg.description_en}</p>
            <div className="rounded-lg border border-border bg-surface-subtle p-3 text-xs">
              <strong>Public Price Display:</strong>{" "}
              {previewPkg.show_price && previewPkg.starting_price_inr
                ? `${previewPkg.currency ?? "INR"} ${previewPkg.starting_price_inr.toLocaleString("en-IN")}`
                : `${previewPkg.price_label_en} (${previewPkg.pricing_mode})`}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        destructive
        loading={saving}
        title="Delete Tour Package"
        message={`Permanently delete "${deleteTarget?.title_en}" and all of its day-wise itinerary items? Consider archiving instead if you may reuse it later.`}
        confirmLabel="Delete Package"
      />
    </div>
  );
}
