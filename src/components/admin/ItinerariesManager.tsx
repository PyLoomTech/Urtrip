"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Edit3, Plus, Trash2 } from "lucide-react";
import {
  AdminToastBanner,
  LinesArrayField,
  MediaUploadField,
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
import type { PackageItineraryDay, TourPackage } from "@/types/database";

type DayFormState = {
  id?: string;
  day_number: number;
  title_en: string;
  title_hi: string;
  description_en: string;
  description_hi: string;
  activities_en: string[];
  activities_hi: string[];
  meals_en: string;
  meals_hi: string;
  stay_en: string;
  stay_hi: string;
  transportation_en: string;
  transportation_hi: string;
  image_url: string;
};

export function ItinerariesManager() {
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [copySourceId, setCopySourceId] = useState("");
  const [days, setDays] = useState<PackageItineraryDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PackageItineraryDay | null>(
    null
  );
  const [form, setForm] = useState<DayFormState>({
    day_number: 1,
    title_en: "",
    title_hi: "",
    description_en: "",
    description_hi: "",
    activities_en: [],
    activities_hi: [],
    meals_en: "Breakfast",
    meals_hi: "नाश्ता",
    stay_en: "",
    stay_hi: "",
    transportation_en: "",
    transportation_hi: "",
    image_url: "",
  });

  useEffect(() => {
    fetch("/api/admin/packages?pageSize=50")
      .then((r) => r.json())
      .then((j: { ok?: boolean; data?: TourPackage[] }) => {
        if (j.ok && j.data && j.data.length > 0) {
          setPackages(j.data);
          setSelectedPackageId(j.data[0].id);
        } else {
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
  }, []);

  const loadDays = useCallback(async () => {
    if (!selectedPackageId) return;
    try {
      const res = await fetch(
        `/api/admin/itineraries?packageId=${selectedPackageId}`
      );
      const json = (await res.json()) as {
        ok?: boolean;
        data?: PackageItineraryDay[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Unable to load itinerary.");
      } else {
        setDays(json.data ?? []);
      }
    } catch {
      setErrorMsg("Network error while loading itinerary.");
    } finally {
      setLoading(false);
    }
  }, [selectedPackageId]);

  useEffect(() => {
    if (!selectedPackageId) return;
    let active = true;
    fetch(`/api/admin/itineraries?packageId=${selectedPackageId}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setErrorMsg(json.error || "Unable to load itinerary.");
        } else {
          setDays(json.data ?? []);
          setErrorMsg(null);
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Network error while loading itinerary.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedPackageId]);

  const openAddDay = () => {
    setForm({
      day_number: days.length + 1,
      title_en: "",
      title_hi: "",
      description_en: "",
      description_hi: "",
      activities_en: [],
      activities_hi: [],
      meals_en: "Breakfast",
      meals_hi: "नाश्ता",
      stay_en: "",
      stay_hi: "",
      transportation_en: "",
      transportation_hi: "",
      image_url: "",
    });
    setModalOpen(true);
  };

  const openEditDay = (day: PackageItineraryDay) => {
    setForm({
      id: day.id,
      day_number: day.day_number,
      title_en: day.title_en,
      title_hi: day.title_hi,
      description_en: day.description_en,
      description_hi: day.description_hi,
      activities_en: day.activities_en ?? [],
      activities_hi: day.activities_hi ?? [],
      meals_en: day.meals_en ?? "",
      meals_hi: day.meals_hi ?? "",
      stay_en: day.stay_en ?? "",
      stay_hi: day.stay_hi ?? "",
      transportation_en: day.transportation_en ?? "",
      transportation_hi: day.transportation_hi ?? "",
      image_url: day.image_url ?? "",
    });
    setModalOpen(true);
  };

  const handleSaveDay = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const payload = {
      ...(form.id ? { id: form.id } : {}),
      package_id: selectedPackageId,
      day_number: Number(form.day_number),
      title_en: form.title_en,
      title_hi: form.title_hi,
      description_en: form.description_en,
      description_hi: form.description_hi,
      activities_en: form.activities_en,
      activities_hi: form.activities_hi,
      meals_en: form.meals_en.trim() || null,
      meals_hi: form.meals_hi.trim() || null,
      stay_en: form.stay_en.trim() || null,
      stay_hi: form.stay_hi.trim() || null,
      transportation_en: form.transportation_en.trim() || null,
      transportation_hi: form.transportation_hi.trim() || null,
      image_url: form.image_url.trim() || null,
    };

    const res = await fetch("/api/admin/itineraries", {
      method: form.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    setSaving(false);

    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || "Failed to save itinerary day.");
    } else {
      setSuccessMsg("Itinerary day saved.");
      setModalOpen(false);
      await loadDays();
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= days.length) return;
    const reordered = [...days];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item);

    const res = await fetch("/api/admin/itineraries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        packageId: selectedPackageId,
        orderedDayIds: reordered.map((d) => d.id),
      }),
    });
    if (res.ok) {
      setSuccessMsg("Itinerary day order updated.");
      await loadDays();
    } else {
      setErrorMsg("Unable to reorder days.");
    }
  };

  const handleCopyItinerary = async () => {
    if (!copySourceId || !selectedPackageId || copySourceId === selectedPackageId)
      return;
    setSaving(true);
    const res = await fetch("/api/admin/itineraries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        copyFromPackageId: copySourceId,
        targetPackageId: selectedPackageId,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setSuccessMsg("Itinerary duplicated onto selected package.");
      await loadDays();
    } else {
      setErrorMsg("Unable to duplicate itinerary.");
    }
  };

  const handleDeleteDay = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    const res = await fetch(`/api/admin/itineraries?id=${deleteTarget.id}`, {
      method: "DELETE",
    });
    setSaving(false);
    if (res.ok) {
      setSuccessMsg(`Deleted Day ${deleteTarget.day_number}.`);
      setDeleteTarget(null);
      await loadDays();
    } else {
      setErrorMsg("Failed to delete itinerary day.");
    }
  };

  const selectedPkg = packages.find((p) => p.id === selectedPackageId);

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="CMS Module"
        title="Itinerary Management"
        subtitle="Add, edit, delete, reorder, and duplicate day-by-day tour itineraries in English and Hindi."
        action={
          <Button
            variant="primary"
            disabled={!selectedPackageId}
            onClick={openAddDay}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Itinerary Day</span>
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
          <div className="md:col-span-6">
            <Select
              label="Select Tour Package"
              value={selectedPackageId}
              onChange={(e) => setSelectedPackageId(e.target.value)}
              options={packages.map((p) => ({
                value: p.id,
                label: `${p.title_en} (${p.status})`,
              }))}
            />
          </div>
          <div className="md:col-span-4">
            <Select
              label="Duplicate Itinerary From"
              placeholder="Choose source package..."
              value={copySourceId}
              onChange={(e) => setCopySourceId(e.target.value)}
              options={packages
                .filter((p) => p.id !== selectedPackageId)
                .map((p) => ({ value: p.id, label: p.title_en }))}
            />
          </div>
          <div className="md:col-span-2">
            <Button
              variant="outline"
              className="w-full"
              disabled={!copySourceId || saving}
              onClick={handleCopyItinerary}
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {selectedPkg && selectedPkg.status !== "published" ? (
        <p className="rounded-xl border border-gold/50 bg-gold-soft px-4 py-2.5 text-xs font-medium text-forest-dark">
          This package is currently <strong>{selectedPkg.status}</strong>.
          Itinerary changes are saved safely without appearing publicly until
          the package is published.
        </p>
      ) : null}

      {loading ? (
        <LoadingIndicator message="Loading package itinerary..." />
      ) : days.length === 0 ? (
        <EmptyState
          title="No itinerary days yet"
          description="Add Day 1 or duplicate an itinerary from an existing package."
          action={
            <Button variant="primary" onClick={openAddDay}>
              Add Day 1
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {days.map((day, idx) => (
            <Card key={day.id}>
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="forest">Day {day.day_number}</Badge>
                    {day.stay_en ? (
                      <Badge variant="neutral">Stay: {day.stay_en}</Badge>
                    ) : null}
                    {day.meals_en ? (
                      <Badge variant="gold">Meals: {day.meals_en}</Badge>
                    ) : null}
                  </div>
                  <h3 className="text-base font-bold text-ink">
                    {day.title_en}{" "}
                    <span className="text-xs font-normal text-ink-muted">
                      / {day.title_hi}
                    </span>
                  </h3>
                  <p className="text-sm text-ink-muted">{day.description_en}</p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    title="Move Up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={idx === days.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    title="Move Down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditDay(day)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeleteTarget(day)}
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
        title={form.id ? `Edit Day ${form.day_number}` : "Add Itinerary Day"}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSaveDay} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Day Number"
              type="number"
              min={1}
              required
              value={form.day_number}
              onChange={(e) =>
                setForm({ ...form, day_number: Number(e.target.value) })
              }
            />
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
              label="Description (EN)"
              required
              rows={3}
              value={form.description_en}
              onChange={(e) =>
                setForm({ ...form, description_en: e.target.value })
              }
            />
            <Textarea
              label="Description (HI)"
              required
              rows={3}
              value={form.description_hi}
              onChange={(e) =>
                setForm({ ...form, description_hi: e.target.value })
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <LinesArrayField
              label="Activities (EN)"
              items={form.activities_en}
              onChange={(activities_en) => setForm({ ...form, activities_en })}
            />
            <LinesArrayField
              label="Activities (HI)"
              items={form.activities_hi}
              onChange={(activities_hi) => setForm({ ...form, activities_hi })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Accommodation / Stay (EN)"
              value={form.stay_en}
              onChange={(e) => setForm({ ...form, stay_en: e.target.value })}
            />
            <Input
              label="Accommodation / Stay (HI)"
              value={form.stay_hi}
              onChange={(e) => setForm({ ...form, stay_hi: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Meals (EN)"
              value={form.meals_en}
              onChange={(e) => setForm({ ...form, meals_en: e.target.value })}
            />
            <Input
              label="Meals (HI)"
              value={form.meals_hi}
              onChange={(e) => setForm({ ...form, meals_hi: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Transportation (EN)"
              value={form.transportation_en}
              onChange={(e) =>
                setForm({ ...form, transportation_en: e.target.value })
              }
            />
            <Input
              label="Transportation (HI)"
              value={form.transportation_hi}
              onChange={(e) =>
                setForm({ ...form, transportation_hi: e.target.value })
              }
            />
          </div>

          <MediaUploadField
            label="Optional Day Image URL"
            folder="itineraries"
            value={form.image_url}
            onChange={(image_url) => setForm({ ...form, image_url })}
          />

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save Day
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteDay}
        destructive
        loading={saving}
        title="Delete Itinerary Day"
        message={`Remove Day ${deleteTarget?.day_number} ("${deleteTarget?.title_en}")? Remaining days will be renumbered automatically.`}
        confirmLabel="Delete Day"
      />
    </div>
  );
}
