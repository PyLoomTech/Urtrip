"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Edit3, Globe, Plus, Trash2 } from "lucide-react";
import {
  AdminToastBanner,
  MediaUploadField,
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
  GalleryCategory,
  GalleryItem,
  MediaKind,
} from "@/types/database";

type GalleryFormState = {
  id?: string;
  title_en: string;
  title_hi: string;
  caption_en: string;
  caption_hi: string;
  media_type: MediaKind;
  category: GalleryCategory;
  media_url: string;
  thumbnail_url: string;
  destination_slug: string;
  sort_order: number;
  status: ContentStatus;
};

const EMPTY_GALLERY: GalleryFormState = {
  title_en: "",
  title_hi: "",
  caption_en: "",
  caption_hi: "",
  media_type: "image",
  category: "destinations",
  media_url: "",
  thumbnail_url: "",
  destination_slug: "",
  sort_order: 10,
  status: "published",
};

export function GalleryManager() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<GalleryFormState>(EMPTY_GALLERY);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);

  const loadGallery = useCallback(async () => {
    const qs = new URLSearchParams({ category: categoryFilter });
    try {
      const res = await fetch(`/api/admin/gallery?${qs.toString()}`);
      const json = (await res.json()) as {
        ok?: boolean;
        data?: GalleryItem[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Failed to load gallery items.");
      } else {
        setItems(json.data ?? []);
      }
    } catch {
      setErrorMsg("Network error loading gallery.");
    } finally {
      setLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({ category: categoryFilter });
    fetch(`/api/admin/gallery?${qs.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setErrorMsg(json.error || "Failed to load gallery items.");
        } else {
          setItems(json.data ?? []);
          setErrorMsg(null);
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Network error loading gallery.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryFilter]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await fetch("/api/admin/gallery", {
      method: form.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(form.id ? { id: form.id } : {}),
        title_en: form.title_en,
        title_hi: form.title_hi,
        caption_en: form.caption_en.trim() || null,
        caption_hi: form.caption_hi.trim() || null,
        media_type: form.media_type,
        category: form.category,
        media_url: form.media_url.trim(),
        thumbnail_url: form.thumbnail_url.trim() || null,
        destination_slug: form.destination_slug.trim() || null,
        sort_order: Number(form.sort_order),
        status: form.status,
      }),
    });

    const json = (await res.json()) as { ok?: boolean; error?: string };
    setSaving(false);

    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || "Failed to save gallery item.");
    } else {
      setSuccessMsg("Gallery media saved.");
      setModalOpen(false);
      await loadGallery();
    }
  };

  const handleStatus = async (item: GalleryItem, status: ContentStatus) => {
    const res = await fetch("/api/admin/gallery", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, status }),
    });
    if (res.ok) {
      setSuccessMsg(`"${item.title_en}" marked as ${status}.`);
      await loadGallery();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    const res = await fetch(`/api/admin/gallery?id=${deleteTarget.id}`, {
      method: "DELETE",
    });
    setSaving(false);
    if (res.ok) {
      setSuccessMsg(`Deleted "${deleteTarget.title_en}".`);
      setDeleteTarget(null);
      await loadGallery();
    } else {
      setErrorMsg("Delete failed.");
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="CMS Module"
        title="Gallery & Media"
        subtitle="Upload photos or videos to Supabase Storage, categorize media, and control publication."
        action={
          <Button
            variant="primary"
            onClick={() => {
              setForm(EMPTY_GALLERY);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Media Item</span>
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
        <CardContent className="max-w-xs">
          <Select
            label="Filter by Category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[
              { value: "all", label: "All Categories" },
              { value: "destinations", label: "Destinations" },
              { value: "temples", label: "Temples" },
              { value: "mountains", label: "Mountains" },
              { value: "wildlife", label: "Wildlife" },
              { value: "culture", label: "Culture" },
              { value: "videos", label: "Videos" },
              { value: "general", label: "General" },
            ]}
          />
        </CardContent>
      </Card>

      {loading ? (
        <LoadingIndicator message="Loading gallery media..." />
      ) : items.length === 0 ? (
        <EmptyState
          title="No gallery media yet"
          description="Upload your first photo or add an approved video URL."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              <div className="relative aspect-[16/10] w-full bg-forest-soft">
                {item.media_type === "image" && item.media_url ? (
                  <Image
                    src={item.media_url}
                    alt={item.title_en}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-forest text-xs font-semibold text-gold">
                    Video Item ({item.media_url ? "Linked" : "URL Pending"})
                  </div>
                )}
              </div>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="neutral">{item.category ?? "destinations"}</Badge>
                  <StatusBadge status={item.status} />
                </div>
                <h3 className="text-sm font-bold text-ink">{item.title_en}</h3>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setForm({
                        id: item.id,
                        title_en: item.title_en,
                        title_hi: item.title_hi,
                        caption_en: item.caption_en ?? "",
                        caption_hi: item.caption_hi ?? "",
                        media_type: item.media_type,
                        category: item.category ?? "destinations",
                        media_url: item.media_url,
                        thumbnail_url: item.thumbnail_url ?? "",
                        destination_slug: item.destination_slug ?? "",
                        sort_order: item.sort_order,
                        status: item.status,
                      });
                      setModalOpen(true);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </Button>
                  {item.status !== "published" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleStatus(item, "published")}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>Publish</span>
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatus(item, "unpublished")}
                    >
                      Unpublish
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Gallery Media" : "Add Gallery Media"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Media Type"
              value={form.media_type}
              onChange={(e) =>
                setForm({ ...form, media_type: e.target.value as MediaKind })
              }
              options={[
                { value: "image", label: "Photo" },
                { value: "video", label: "Video" },
              ]}
            />
            <Select
              label="Category"
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as GalleryCategory })
              }
              options={[
                { value: "destinations", label: "Destinations" },
                { value: "temples", label: "Temples" },
                { value: "mountains", label: "Mountains" },
                { value: "wildlife", label: "Wildlife" },
                { value: "culture", label: "Culture" },
                { value: "videos", label: "Videos" },
                { value: "general", label: "General" },
              ]}
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as ContentStatus })
              }
              options={[
                { value: "published", label: "Published" },
                { value: "draft", label: "Draft" },
                { value: "unpublished", label: "Unpublished" },
              ]}
            />
          </div>

          <MediaUploadField
            label="Media File / URL"
            folder="gallery"
            accept="image/jpeg,image/png,image/webp,image/avif,video/mp4"
            value={form.media_url}
            onChange={(media_url) => setForm({ ...form, media_url })}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Title (EN)"
              required
              value={form.title_en}
              onChange={(e) => setForm({ ...form, title_en: e.target.value })}
            />
            <Input
              label="Title (HI)"
              required
              value={form.title_hi}
              onChange={(e) => setForm({ ...form, title_hi: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Textarea
              label="Description / Caption (EN)"
              rows={2}
              value={form.caption_en}
              onChange={(e) => setForm({ ...form, caption_en: e.target.value })}
            />
            <Textarea
              label="Description / Caption (HI)"
              rows={2}
              value={form.caption_hi}
              onChange={(e) => setForm({ ...form, caption_hi: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Destination Slug (Optional)"
              placeholder="e.g., kathmandu"
              value={form.destination_slug}
              onChange={(e) =>
                setForm({ ...form, destination_slug: e.target.value })
              }
            />
            <Input
              label="Display Order"
              type="number"
              min={0}
              value={form.sort_order}
              onChange={(e) =>
                setForm({ ...form, sort_order: Number(e.target.value) })
              }
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save Media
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
        title="Delete Gallery Item"
        message={`Delete "${deleteTarget?.title_en}" from the gallery?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
