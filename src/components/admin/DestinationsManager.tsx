"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit3, Globe, Plus, Search, Trash2 } from "lucide-react";
import {
  AdminToastBanner,
  LinesArrayField,
  MediaUploadField,
  StatusBadge,
} from "@/components/admin/AdminUiHelpers";
import {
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
import type { ContentStatus, Destination } from "@/types/database";

type DestFormState = {
  id?: string;
  slug: string;
  name_en: string;
  name_hi: string;
  tagline_en: string;
  tagline_hi: string;
  summary_en: string;
  summary_hi: string;
  description_en: string;
  description_hi: string;
  highlights_en: string[];
  highlights_hi: string[];
  sightseeing_en: string[];
  sightseeing_hi: string[];
  activities_en: string[];
  activities_hi: string[];
  best_time_en: string;
  best_time_hi: string;
  travel_tips_en: string;
  travel_tips_hi: string;
  region_en: string;
  region_hi: string;
  cover_image_url: string;
  gallery_urls_text: string;
  seo_title_en: string;
  seo_title_hi: string;
  seo_description_en: string;
  seo_description_hi: string;
  is_featured: boolean;
  sort_order: number;
  status: ContentStatus;
};

const EMPTY_DEST: DestFormState = {
  slug: "",
  name_en: "",
  name_hi: "",
  tagline_en: "",
  tagline_hi: "",
  summary_en: "",
  summary_hi: "",
  description_en: "",
  description_hi: "",
  highlights_en: [],
  highlights_hi: [],
  sightseeing_en: [],
  sightseeing_hi: [],
  activities_en: [],
  activities_hi: [],
  best_time_en: "October to April",
  best_time_hi: "अक्टूबर से अप्रैल",
  travel_tips_en: "",
  travel_tips_hi: "",
  region_en: "",
  region_hi: "",
  cover_image_url: "",
  gallery_urls_text: "",
  seo_title_en: "",
  seo_title_hi: "",
  seo_description_en: "",
  seo_description_hi: "",
  is_featured: false,
  sort_order: 10,
  status: "draft",
};

export function DestinationsManager() {
  const [items, setItems] = useState<Destination[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [langTab, setLangTab] = useState<"en" | "hi">("en");
  const [form, setForm] = useState<DestFormState>(EMPTY_DEST);
  const [deleteTarget, setDeleteTarget] = useState<Destination | null>(null);

  const loadDestinations = useCallback(async () => {
    const qs = new URLSearchParams({ search, status: statusFilter });
    try {
      const res = await fetch(`/api/admin/destinations?${qs.toString()}`);
      const json = (await res.json()) as {
        ok?: boolean;
        data?: Destination[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Unable to load destinations.");
      } else {
        setItems(json.data ?? []);
      }
    } catch {
      setErrorMsg("Network error loading destinations.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({ search, status: statusFilter });
    fetch(`/api/admin/destinations?${qs.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setErrorMsg(json.error || "Unable to load destinations.");
        } else {
          setItems(json.data ?? []);
          setErrorMsg(null);
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Network error loading destinations.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, statusFilter]);

  const openEdit = (d: Destination) => {
    setForm({
      id: d.id,
      slug: d.slug,
      name_en: d.name_en,
      name_hi: d.name_hi,
      tagline_en: d.tagline_en,
      tagline_hi: d.tagline_hi,
      summary_en: d.summary_en,
      summary_hi: d.summary_hi,
      description_en: d.description_en,
      description_hi: d.description_hi,
      highlights_en: d.highlights_en ?? [],
      highlights_hi: d.highlights_hi ?? [],
      sightseeing_en: d.sightseeing_en ?? [],
      sightseeing_hi: d.sightseeing_hi ?? [],
      activities_en: d.activities_en ?? [],
      activities_hi: d.activities_hi ?? [],
      best_time_en: d.best_time_en,
      best_time_hi: d.best_time_hi,
      travel_tips_en: d.travel_tips_en,
      travel_tips_hi: d.travel_tips_hi,
      region_en: d.region_en,
      region_hi: d.region_hi,
      cover_image_url: d.cover_image_url ?? "",
      gallery_urls_text: (d.gallery_images ?? []).map((g) => g.url).join("\n"),
      seo_title_en: d.seo_title_en ?? "",
      seo_title_hi: d.seo_title_hi ?? "",
      seo_description_en: d.seo_description_en ?? "",
      seo_description_hi: d.seo_description_hi ?? "",
      is_featured: d.is_featured,
      sort_order: d.sort_order,
      status: d.status,
    });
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
        alt_en: form.name_en,
        alt_hi: form.name_hi || form.name_en,
      }));

    const res = await fetch("/api/admin/destinations", {
      method: form.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(form.id ? { id: form.id } : {}),
        slug: form.slug.trim(),
        name_en: form.name_en,
        name_hi: form.name_hi,
        tagline_en: form.tagline_en,
        tagline_hi: form.tagline_hi,
        summary_en: form.summary_en,
        summary_hi: form.summary_hi,
        description_en: form.description_en,
        description_hi: form.description_hi,
        highlights_en: form.highlights_en,
        highlights_hi: form.highlights_hi,
        sightseeing_en: form.sightseeing_en,
        sightseeing_hi: form.sightseeing_hi,
        activities_en: form.activities_en,
        activities_hi: form.activities_hi,
        best_time_en: form.best_time_en,
        best_time_hi: form.best_time_hi,
        travel_tips_en: form.travel_tips_en,
        travel_tips_hi: form.travel_tips_hi,
        region_en: form.region_en,
        region_hi: form.region_hi,
        cover_image_url: form.cover_image_url.trim() || null,
        gallery_images,
        seo_title_en: form.seo_title_en.trim() || null,
        seo_title_hi: form.seo_title_hi.trim() || null,
        seo_description_en: form.seo_description_en.trim() || null,
        seo_description_hi: form.seo_description_hi.trim() || null,
        is_featured: form.is_featured,
        sort_order: Number(form.sort_order),
        status: form.status,
      }),
    });

    const json = (await res.json()) as { ok?: boolean; error?: string };
    setSaving(false);

    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || "Failed to save destination.");
    } else {
      setSuccessMsg("Destination saved successfully.");
      setEditorOpen(false);
      await loadDestinations();
    }
  };

  const handleStatus = async (dest: Destination, status: ContentStatus) => {
    const res = await fetch("/api/admin/destinations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: dest.id, status }),
    });
    if (res.ok) {
      setSuccessMsg(`"${dest.name_en}" set to ${status}.`);
      await loadDestinations();
    } else {
      setErrorMsg("Failed to change destination status.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    const res = await fetch(`/api/admin/destinations?id=${deleteTarget.id}`, {
      method: "DELETE",
    });
    setSaving(false);
    if (res.ok) {
      setSuccessMsg(`Deleted "${deleteTarget.name_en}".`);
      setDeleteTarget(null);
      await loadDestinations();
    } else {
      setErrorMsg("Failed to delete destination.");
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="CMS Module"
        title="Destinations"
        subtitle="Manage Nepal destinations, attractions, activities, travel tips, and bilingual copy."
        action={
          <Button
            variant="primary"
            onClick={() => {
              setForm(EMPTY_DEST);
              setLangTab("en");
              setEditorOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Destination</span>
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

      <Card>
        <CardContent className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="relative md:col-span-7">
            <Input
              label="Search Destinations"
              placeholder="Search by name or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
            <Search className="pointer-events-none absolute bottom-3 left-3.5 h-4 w-4 text-ink-muted" />
          </div>
          <div className="md:col-span-5">
            <Select
              label="Publication Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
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

      <Card>
        <CardContent>
          {loading ? (
            <LoadingIndicator message="Loading destinations..." />
          ) : items.length === 0 ? (
            <EmptyState
              title="No destinations found"
              description="Create a new destination profile to display on the public website."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-ink-muted">
                    <th className="py-3 pr-4">Destination</th>
                    <th className="py-3 pr-4">Region</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((dest) => (
                    <tr key={dest.id}>
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold text-ink">
                          {dest.name_en} / {dest.name_hi}
                        </div>
                        <div className="text-xs text-ink-muted">/{dest.slug}</div>
                      </td>
                      <td className="py-3.5 pr-4 text-ink-muted">
                        {dest.region_en}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge status={dest.status} />
                      </td>
                      <td className="py-3.5">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(dest)}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </Button>
                          {dest.status !== "published" ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleStatus(dest, "published")}
                            >
                              <Globe className="h-3.5 w-3.5" />
                              <span>Publish</span>
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleStatus(dest, "unpublished")}
                            >
                              Unpublish
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteTarget(dest)}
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
          )}
        </CardContent>
      </Card>

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={form.id ? `Edit: ${form.name_en}` : "Create New Destination"}
        maxWidthClass="max-w-4xl"
      >
        <form onSubmit={handleSave} className="max-h-[75vh] space-y-5 overflow-y-auto pr-1">
          <div className="flex gap-2 border-b border-border pb-3">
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

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Unique Slug"
              required
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
            <Input
              label="Sort Order"
              type="number"
              min={0}
              value={form.sort_order}
              onChange={(e) =>
                setForm({ ...form, sort_order: Number(e.target.value) })
              }
            />
            <Select
              label="Status"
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

          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) =>
                setForm({ ...form, is_featured: e.target.checked })
              }
            />
            <span>Featured on Homepage</span>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <MediaUploadField
              label="Main Cover Image URL"
              folder="destinations"
              value={form.cover_image_url}
              onChange={(cover_image_url) =>
                setForm({ ...form, cover_image_url })
              }
            />
            <Textarea
              label="Gallery Image URLs"
              hint="One URL per line."
              rows={3}
              value={form.gallery_urls_text}
              onChange={(e) =>
                setForm({ ...form, gallery_urls_text: e.target.value })
              }
            />
          </div>

          {langTab === "en" ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Destination Name (EN)"
                  required
                  value={form.name_en}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      name_en: e.target.value,
                      slug: prev.id
                        ? prev.slug
                        : e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/^-|-$/g, ""),
                    }))
                  }
                />
                <Input
                  label="Region & Elevation (EN)"
                  required
                  value={form.region_en}
                  onChange={(e) =>
                    setForm({ ...form, region_en: e.target.value })
                  }
                />
              </div>
              <Input
                label="Tagline (EN)"
                required
                value={form.tagline_en}
                onChange={(e) =>
                  setForm({ ...form, tagline_en: e.target.value })
                }
              />
              <Textarea
                label="Short Summary (EN)"
                required
                rows={2}
                value={form.summary_en}
                onChange={(e) =>
                  setForm({ ...form, summary_en: e.target.value })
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
              <div className="grid gap-4 sm:grid-cols-3">
                <LinesArrayField
                  label="Attractions (EN)"
                  items={form.highlights_en}
                  onChange={(highlights_en) =>
                    setForm({ ...form, highlights_en })
                  }
                />
                <LinesArrayField
                  label="Sightseeing (EN)"
                  items={form.sightseeing_en}
                  onChange={(sightseeing_en) =>
                    setForm({ ...form, sightseeing_en })
                  }
                />
                <LinesArrayField
                  label="Activities (EN)"
                  items={form.activities_en}
                  onChange={(activities_en) =>
                    setForm({ ...form, activities_en })
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Best Time to Visit (EN)"
                  required
                  value={form.best_time_en}
                  onChange={(e) =>
                    setForm({ ...form, best_time_en: e.target.value })
                  }
                />
                <Input
                  label="Travel Tips (EN)"
                  required
                  value={form.travel_tips_en}
                  onChange={(e) =>
                    setForm({ ...form, travel_tips_en: e.target.value })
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
                  label="Destination Name (HI)"
                  required
                  value={form.name_hi}
                  onChange={(e) =>
                    setForm({ ...form, name_hi: e.target.value })
                  }
                />
                <Input
                  label="Region & Elevation (HI)"
                  required
                  value={form.region_hi}
                  onChange={(e) =>
                    setForm({ ...form, region_hi: e.target.value })
                  }
                />
              </div>
              <Input
                label="Tagline (HI)"
                required
                value={form.tagline_hi}
                onChange={(e) =>
                  setForm({ ...form, tagline_hi: e.target.value })
                }
              />
              <Textarea
                label="Short Summary (HI)"
                required
                rows={2}
                value={form.summary_hi}
                onChange={(e) =>
                  setForm({ ...form, summary_hi: e.target.value })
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
              <div className="grid gap-4 sm:grid-cols-3">
                <LinesArrayField
                  label="Attractions (HI)"
                  items={form.highlights_hi}
                  onChange={(highlights_hi) =>
                    setForm({ ...form, highlights_hi })
                  }
                />
                <LinesArrayField
                  label="Sightseeing (HI)"
                  items={form.sightseeing_hi}
                  onChange={(sightseeing_hi) =>
                    setForm({ ...form, sightseeing_hi })
                  }
                />
                <LinesArrayField
                  label="Activities (HI)"
                  items={form.activities_hi}
                  onChange={(activities_hi) =>
                    setForm({ ...form, activities_hi })
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Best Time to Visit (HI)"
                  required
                  value={form.best_time_hi}
                  onChange={(e) =>
                    setForm({ ...form, best_time_hi: e.target.value })
                  }
                />
                <Input
                  label="Travel Tips (HI)"
                  required
                  value={form.travel_tips_hi}
                  onChange={(e) =>
                    setForm({ ...form, travel_tips_hi: e.target.value })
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
              Save Destination
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        destructive
        loading={saving}
        title="Delete Destination"
        message={`Delete "${deleteTarget?.name_en}" permanently?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
