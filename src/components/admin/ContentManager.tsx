"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit3, Plus, Trash2 } from "lucide-react";
import {
  AdminToastBanner,
  LinesArrayField,
  MediaUploadField,
  StatusBadge,
} from "@/components/admin/AdminUiHelpers";
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  Input,
  LoadingIndicator,
  Modal,
  SectionHeading,
  Select,
  Textarea,
} from "@/components/ui";
import type {
  CmsBlock,
  ContentStatus,
  FaqCategory,
  FaqItem,
  HomepageSection,
  Testimonial,
} from "@/types/database";

export function ContentManager() {
  const [tab, setTab] = useState<"hero" | "blocks" | "testimonials" | "faqs">(
    "hero"
  );
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [blocks, setBlocks] = useState<CmsBlock[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editingSection, setEditingSection] = useState<HomepageSection | null>(
    null
  );
  const [editingBlock, setEditingBlock] = useState<CmsBlock | null>(null);
  const [editingTestimonial, setEditingTestimonial] = useState<
    Partial<Testimonial> | null
  >(null);
  const [editingFaq, setEditingFaq] = useState<Partial<FaqItem> | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    kind: "testimonial" | "faq";
    id: string;
    label: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/content");
      const json = (await res.json()) as {
        ok?: boolean;
        homepageSections?: HomepageSection[];
        cmsBlocks?: CmsBlock[];
        testimonials?: Testimonial[];
        faqs?: FaqItem[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Unable to load website content.");
      } else {
        setSections(json.homepageSections ?? []);
        setBlocks(json.cmsBlocks ?? []);
        setTestimonials(json.testimonials ?? []);
        setFaqs(json.faqs ?? []);
      }
    } catch {
      setErrorMsg("Network error loading content.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/content")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setErrorMsg(json.error || "Unable to load website content.");
        } else {
          setSections(json.homepageSections ?? []);
          setBlocks(json.cmsBlocks ?? []);
          setTestimonials(json.testimonials ?? []);
          setFaqs(json.faqs ?? []);
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Network error loading content.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveEntity = async (
    method: "POST" | "PATCH",
    kind: string,
    payload: unknown
  ) => {
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = await fetch("/api/admin/content", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, payload }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    setSaving(false);
    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || "Save failed.");
      return false;
    }
    setSuccessMsg("Content updated and synced with the public website.");
    await loadAll();
    return true;
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setSaving(true);
    const res = await fetch(
      `/api/admin/content?kind=${deleteConfirm.kind}&id=${deleteConfirm.id}`,
      { method: "DELETE" }
    );
    setSaving(false);
    if (res.ok) {
      setSuccessMsg(`Deleted "${deleteConfirm.label}".`);
      setDeleteConfirm(null);
      await loadAll();
    } else {
      setErrorMsg("Delete failed.");
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="CMS Module"
        title="Website Content (English & Hindi)"
        subtitle="Edit Homepage Hero, About Us, Mission & Vision, Why Choose Us, Travel Guide, Testimonials, and FAQs without modifying code."
      />

      <AdminToastBanner
        success={successMsg}
        error={errorMsg}
        onClear={() => {
          setSuccessMsg(null);
          setErrorMsg(null);
        }}
      />

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={tab === "hero" ? "primary" : "outline"}
          onClick={() => setTab("hero")}
        >
          Homepage Sections
        </Button>
        <Button
          size="sm"
          variant={tab === "blocks" ? "primary" : "outline"}
          onClick={() => setTab("blocks")}
        >
          About, Why Choose Us & Guide Blocks
        </Button>
        <Button
          size="sm"
          variant={tab === "testimonials" ? "primary" : "outline"}
          onClick={() => setTab("testimonials")}
        >
          Testimonials
        </Button>
        <Button
          size="sm"
          variant={tab === "faqs" ? "primary" : "outline"}
          onClick={() => setTab("faqs")}
        >
          FAQs
        </Button>
      </div>

      {loading ? (
        <LoadingIndicator message="Loading editable website content..." />
      ) : tab === "hero" ? (
        <div className="space-y-4">
          {sections.map((sec) => (
            <Card key={sec.id}>
              <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="gold">{sec.section_key}</Badge>
                    <StatusBadge status={sec.status} />
                  </div>
                  <h3 className="text-base font-bold text-ink">
                    {sec.title_en}
                  </h3>
                  <p className="text-xs text-ink-muted">{sec.subtitle_en}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingSection(sec)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit EN / HI</span>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : tab === "blocks" ? (
        <div className="space-y-4">
          {blocks.map((blk) => (
            <Card key={blk.id}>
              <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="forest">
                      {blk.page_key} / {blk.block_key}
                    </Badge>
                    <StatusBadge status={blk.status} />
                  </div>
                  <h3 className="text-base font-bold text-ink">
                    {blk.title_en}
                  </h3>
                  <p className="line-clamp-2 text-xs text-ink-muted">
                    {blk.body_en}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingBlock(blk)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit EN / HI</span>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : tab === "testimonials" ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="primary"
              onClick={() =>
                setEditingTestimonial({
                  author_name: "",
                  author_city: "",
                  trip_taken_en: "",
                  trip_taken_hi: "",
                  quote_en: "",
                  quote_hi: "",
                  is_sample: false,
                  sort_order: testimonials.length + 1,
                  status: "published",
                })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Testimonial</span>
            </Button>
          </div>

          {testimonials.map((t) => (
            <Card key={t.id}>
              <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink">
                      {t.author_name} ({t.author_city})
                    </span>
                    {t.is_sample ? <Badge variant="gold">Sample</Badge> : null}
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-xs text-ink-muted">{t.quote_en}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingTestimonial(t)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setDeleteConfirm({
                        kind: "testimonial",
                        id: t.id,
                        label: t.author_name,
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="primary"
              onClick={() =>
                setEditingFaq({
                  category: "general",
                  question_en: "",
                  question_hi: "",
                  answer_en: "",
                  answer_hi: "",
                  sort_order: faqs.length + 1,
                  status: "published",
                })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add FAQ</span>
            </Button>
          </div>

          {faqs.map((faq) => (
            <Card key={faq.id}>
              <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral">{faq.category}</Badge>
                    <StatusBadge status={faq.status} />
                  </div>
                  <p className="font-semibold text-ink">{faq.question_en}</p>
                  <p className="line-clamp-2 text-xs text-ink-muted">
                    {faq.answer_en}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingFaq(faq)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setDeleteConfirm({
                        kind: "faq",
                        id: faq.id,
                        label: faq.question_en,
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Homepage Section Modal */}
      <Modal
        open={editingSection !== null}
        onClose={() => setEditingSection(null)}
        title={`Edit Section: ${editingSection?.section_key ?? ""}`}
        maxWidthClass="max-w-3xl"
      >
        {editingSection ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await saveEntity(
                "PATCH",
                "homepage_section",
                editingSection
              );
              if (ok) setEditingSection(null);
            }}
            className="max-h-[75vh] space-y-4 overflow-y-auto pr-1"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Title (EN)"
                required
                value={editingSection.title_en}
                onChange={(e) =>
                  setEditingSection({
                    ...editingSection,
                    title_en: e.target.value,
                  })
                }
              />
              <Input
                label="Title (HI)"
                required
                value={editingSection.title_hi}
                onChange={(e) =>
                  setEditingSection({
                    ...editingSection,
                    title_hi: e.target.value,
                  })
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Textarea
                label="Subtitle (EN)"
                rows={2}
                value={editingSection.subtitle_en ?? ""}
                onChange={(e) =>
                  setEditingSection({
                    ...editingSection,
                    subtitle_en: e.target.value,
                  })
                }
              />
              <Textarea
                label="Subtitle (HI)"
                rows={2}
                value={editingSection.subtitle_hi ?? ""}
                onChange={(e) =>
                  setEditingSection({
                    ...editingSection,
                    subtitle_hi: e.target.value,
                  })
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="CTA Label (EN)"
                value={editingSection.cta_label_en ?? ""}
                onChange={(e) =>
                  setEditingSection({
                    ...editingSection,
                    cta_label_en: e.target.value,
                  })
                }
              />
              <Input
                label="CTA Label (HI)"
                value={editingSection.cta_label_hi ?? ""}
                onChange={(e) =>
                  setEditingSection({
                    ...editingSection,
                    cta_label_hi: e.target.value,
                  })
                }
              />
            </div>
            <MediaUploadField
              label="Section Image URL"
              folder="homepage"
              value={editingSection.image_url ?? ""}
              onChange={(image_url) =>
                setEditingSection({ ...editingSection, image_url })
              }
            />
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button variant="outline" onClick={() => setEditingSection(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                Save Section
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      {/* CMS Block Modal */}
      <Modal
        open={editingBlock !== null}
        onClose={() => setEditingBlock(null)}
        title={`Edit ${editingBlock?.page_key ?? ""}/${editingBlock?.block_key ?? ""}`}
        maxWidthClass="max-w-3xl"
      >
        {editingBlock ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await saveEntity("PATCH", "cms_block", editingBlock);
              if (ok) setEditingBlock(null);
            }}
            className="max-h-[75vh] space-y-4 overflow-y-auto pr-1"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Title (EN)"
                required
                value={editingBlock.title_en}
                onChange={(e) =>
                  setEditingBlock({ ...editingBlock, title_en: e.target.value })
                }
              />
              <Input
                label="Title (HI)"
                required
                value={editingBlock.title_hi}
                onChange={(e) =>
                  setEditingBlock({ ...editingBlock, title_hi: e.target.value })
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Textarea
                label="Body (EN)"
                required
                rows={4}
                value={editingBlock.body_en}
                onChange={(e) =>
                  setEditingBlock({ ...editingBlock, body_en: e.target.value })
                }
              />
              <Textarea
                label="Body (HI)"
                required
                rows={4}
                value={editingBlock.body_hi}
                onChange={(e) =>
                  setEditingBlock({ ...editingBlock, body_hi: e.target.value })
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <LinesArrayField
                label="Bullets (EN)"
                items={editingBlock.bullets_en}
                onChange={(bullets_en) =>
                  setEditingBlock({ ...editingBlock, bullets_en })
                }
              />
              <LinesArrayField
                label="Bullets (HI)"
                items={editingBlock.bullets_hi}
                onChange={(bullets_hi) =>
                  setEditingBlock({ ...editingBlock, bullets_hi })
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Last Reviewed Date (YYYY-MM-DD)"
                type="date"
                value={editingBlock.last_reviewed_at ?? ""}
                onChange={(e) =>
                  setEditingBlock({
                    ...editingBlock,
                    last_reviewed_at: e.target.value || null,
                  })
                }
              />
              <Select
                label="Status"
                value={editingBlock.status}
                onChange={(e) =>
                  setEditingBlock({
                    ...editingBlock,
                    status: e.target.value as ContentStatus,
                  })
                }
                options={[
                  { value: "published", label: "Published" },
                  { value: "draft", label: "Draft" },
                  { value: "unpublished", label: "Unpublished" },
                ]}
              />
            </div>
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button variant="outline" onClick={() => setEditingBlock(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                Save Content Block
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      {/* Testimonial Modal */}
      <Modal
        open={editingTestimonial !== null}
        onClose={() => setEditingTestimonial(null)}
        title={editingTestimonial?.id ? "Edit Testimonial" : "Add Testimonial"}
        maxWidthClass="max-w-2xl"
      >
        {editingTestimonial ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await saveEntity(
                editingTestimonial.id ? "PATCH" : "POST",
                "testimonial",
                editingTestimonial
              );
              if (ok) setEditingTestimonial(null);
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Guest Name"
                required
                value={editingTestimonial.author_name ?? ""}
                onChange={(e) =>
                  setEditingTestimonial({
                    ...editingTestimonial,
                    author_name: e.target.value,
                  })
                }
              />
              <Input
                label="City"
                required
                value={editingTestimonial.author_city ?? ""}
                onChange={(e) =>
                  setEditingTestimonial({
                    ...editingTestimonial,
                    author_city: e.target.value,
                  })
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Trip Taken (EN)"
                required
                value={editingTestimonial.trip_taken_en ?? ""}
                onChange={(e) =>
                  setEditingTestimonial({
                    ...editingTestimonial,
                    trip_taken_en: e.target.value,
                  })
                }
              />
              <Input
                label="Trip Taken (HI)"
                required
                value={editingTestimonial.trip_taken_hi ?? ""}
                onChange={(e) =>
                  setEditingTestimonial({
                    ...editingTestimonial,
                    trip_taken_hi: e.target.value,
                  })
                }
              />
            </div>
            <Textarea
              label="Quote (EN)"
              required
              rows={3}
              value={editingTestimonial.quote_en ?? ""}
              onChange={(e) =>
                setEditingTestimonial({
                  ...editingTestimonial,
                  quote_en: e.target.value,
                })
              }
            />
            <Textarea
              label="Quote (HI)"
              required
              rows={3}
              value={editingTestimonial.quote_hi ?? ""}
              onChange={(e) =>
                setEditingTestimonial({
                  ...editingTestimonial,
                  quote_hi: e.target.value,
                })
              }
            />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(editingTestimonial.is_sample)}
                  onChange={(e) =>
                    setEditingTestimonial({
                      ...editingTestimonial,
                      is_sample: e.target.checked,
                    })
                  }
                />
                <span>Mark as Sample Placeholder</span>
              </label>
              <Select
                label="Status"
                value={editingTestimonial.status ?? "published"}
                onChange={(e) =>
                  setEditingTestimonial({
                    ...editingTestimonial,
                    status: e.target.value as ContentStatus,
                  })
                }
                options={[
                  { value: "published", label: "Published" },
                  { value: "unpublished", label: "Unpublished" },
                ]}
              />
            </div>
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button
                variant="outline"
                onClick={() => setEditingTestimonial(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                Save Testimonial
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      {/* FAQ Modal */}
      <Modal
        open={editingFaq !== null}
        onClose={() => setEditingFaq(null)}
        title={editingFaq?.id ? "Edit FAQ" : "Add FAQ"}
        maxWidthClass="max-w-2xl"
      >
        {editingFaq ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await saveEntity(
                editingFaq.id ? "PATCH" : "POST",
                "faq",
                editingFaq
              );
              if (ok) setEditingFaq(null);
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Category"
                value={editingFaq.category ?? "general"}
                onChange={(e) =>
                  setEditingFaq({
                    ...editingFaq,
                    category: e.target.value as FaqCategory,
                  })
                }
                options={[
                  { value: "general", label: "General" },
                  { value: "visa_entry", label: "Visa & Entry" },
                  { value: "currency_sim", label: "Currency & SIM" },
                  { value: "packages", label: "Packages" },
                  { value: "custom_trips", label: "Custom Trips" },
                  { value: "transport", label: "Transport" },
                ]}
              />
              <Select
                label="Status"
                value={editingFaq.status ?? "published"}
                onChange={(e) =>
                  setEditingFaq({
                    ...editingFaq,
                    status: e.target.value as ContentStatus,
                  })
                }
                options={[
                  { value: "published", label: "Published" },
                  { value: "unpublished", label: "Unpublished" },
                ]}
              />
            </div>
            <Input
              label="Question (EN)"
              required
              value={editingFaq.question_en ?? ""}
              onChange={(e) =>
                setEditingFaq({ ...editingFaq, question_en: e.target.value })
              }
            />
            <Input
              label="Question (HI)"
              required
              value={editingFaq.question_hi ?? ""}
              onChange={(e) =>
                setEditingFaq({ ...editingFaq, question_hi: e.target.value })
              }
            />
            <Textarea
              label="Answer (EN)"
              required
              rows={3}
              value={editingFaq.answer_en ?? ""}
              onChange={(e) =>
                setEditingFaq({ ...editingFaq, answer_en: e.target.value })
              }
            />
            <Textarea
              label="Answer (HI)"
              required
              rows={3}
              value={editingFaq.answer_hi ?? ""}
              onChange={(e) =>
                setEditingFaq({ ...editingFaq, answer_hi: e.target.value })
              }
            />
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button variant="outline" onClick={() => setEditingFaq(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                Save FAQ
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleteConfirm !== null}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDelete}
        destructive
        loading={saving}
        title="Confirm Delete"
        message={`Permanently delete "${deleteConfirm?.label}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
