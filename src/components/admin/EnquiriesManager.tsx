"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Eye, Search } from "lucide-react";
import {
  AdminToastBanner,
  PaginationControls,
  StatusBadge,
} from "@/components/admin/AdminUiHelpers";
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  LoadingIndicator,
  Modal,
  SectionHeading,
  Select,
  Textarea,
} from "@/components/ui";
import type { EnquiryRecord, EnquiryWorkflowStatus } from "@/types/database";

export function EnquiriesManager() {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [destinationFilter, setDestinationFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selected, setSelected] = useState<EnquiryRecord | null>(null);
  const [nextStatus, setNextStatus] = useState<EnquiryWorkflowStatus>("new");
  const [newNote, setNewNote] = useState("");

  const loadEnquiries = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(page),
      pageSize: "15",
      status: statusFilter,
      search,
      destination: destinationFilter,
      dateFrom,
      dateTo,
    });
    try {
      const res = await fetch(`/api/admin/enquiries?${qs.toString()}`);
      const json = (await res.json()) as {
        ok?: boolean;
        data?: EnquiryRecord[];
        total?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Unable to load enquiries.");
      } else {
        setEnquiries(json.data ?? []);
        setTotal(json.total ?? 0);
      }
    } catch {
      setErrorMsg("Network error loading enquiries.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search, destinationFilter, dateFrom, dateTo]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      page: String(page),
      pageSize: "15",
      status: statusFilter,
      search,
      destination: destinationFilter,
      dateFrom,
      dateTo,
    });
    fetch(`/api/admin/enquiries?${qs.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setErrorMsg(json.error || "Unable to load enquiries.");
        } else {
          setEnquiries(json.data ?? []);
          setTotal(json.total ?? 0);
          setErrorMsg(null);
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Network error loading enquiries.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, statusFilter, search, destinationFilter, dateFrom, dateTo]);

  const openDetail = (enq: EnquiryRecord) => {
    setSelected(enq);
    setNextStatus(enq.enquiry_status);
    setNewNote("");
  };

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selected.id,
        enquiry_status: nextStatus,
        note: newNote.trim() || undefined,
      }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    setSaving(false);

    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || "Failed to update enquiry.");
    } else {
      setSuccessMsg(`Enquiry for ${selected.full_name} updated.`);
      setSelected(null);
      await loadEnquiries();
    }
  };

  const exportCsvUrl = `/api/admin/enquiries/export?${new URLSearchParams({
    status: statusFilter,
    destination: destinationFilter,
    dateFrom,
    dateTo,
  }).toString()}`;

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="CMS Module"
        title="Customer Enquiries"
        subtitle="Track quotation requests, update enquiry status, record internal notes, and export to CSV."
        action={
          <a
            href={exportCsvUrl}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-forest hover:bg-surface-subtle"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </a>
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
          <div className="relative md:col-span-4">
            <Input
              label="Search"
              placeholder="Name, WhatsApp, or city..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-10"
            />
            <Search className="pointer-events-none absolute bottom-3 left-3.5 h-4 w-4 text-ink-muted" />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Statuses" },
                { value: "new", label: "New" },
                { value: "contacted", label: "Contacted" },
                { value: "quotation_prepared", label: "Quotation Prepared" },
                { value: "converted", label: "Converted" },
                { value: "closed", label: "Closed" },
              ]}
            />
          </div>
          <div className="md:col-span-2">
            <Input
              label="Destination"
              placeholder="e.g. Pokhara"
              value={destinationFilter}
              onChange={(e) => {
                setDestinationFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="md:col-span-2">
            <Input
              label="From Date"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="md:col-span-2">
            <Input
              label="To Date"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          {loading ? (
            <LoadingIndicator message="Loading customer enquiries..." />
          ) : enquiries.length === 0 ? (
            <EmptyState
              title="No enquiries match your filters"
              description="Customer enquiries submitted via the public Contact / Plan My Trip form will appear here."
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-ink-muted">
                      <th className="py-3 pr-4">Customer</th>
                      <th className="py-3 pr-4">City</th>
                      <th className="py-3 pr-4">Destination</th>
                      <th className="py-3 pr-4">Travel Date</th>
                      <th className="py-3 pr-4">Travellers / Budget</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {enquiries.map((enq) => (
                      <tr key={enq.id} className="align-top">
                        <td className="py-3.5 pr-4">
                          <div className="font-semibold text-ink">
                            {enq.full_name}
                          </div>
                          <div className="text-xs text-ink-muted">
                            {enq.whatsapp_number}
                          </div>
                          <div className="text-[11px] text-ink-muted">
                            ID: {enq.id.slice(0, 8)} •{" "}
                            {enq.created_at.slice(0, 10)}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 text-ink-muted">
                          {enq.travelling_from}
                        </td>
                        <td className="py-3.5 pr-4 text-ink">
                          {enq.preferred_destination}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-ink-muted">
                          {enq.travel_date || "Flexible"}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-ink-muted">
                          {enq.number_of_travellers} pax
                          {enq.estimated_budget_inr
                            ? ` • ₹${enq.estimated_budget_inr.toLocaleString("en-IN")}`
                            : ""}
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge status={enq.enquiry_status} />
                        </td>
                        <td className="py-3.5 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openDetail(enq)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Open</span>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <PaginationControls
                page={page}
                pageSize={15}
                total={total}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enquiry Detail & Internal Notes Modal */}
      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `Enquiry: ${selected.full_name}` : ""}
        description={selected ? `Enquiry ID: ${selected.id}` : undefined}
        maxWidthClass="max-w-2xl"
      >
        {selected ? (
          <form onSubmit={handleUpdate} className="space-y-5">
            <div className="grid gap-3 rounded-xl border border-border bg-surface-subtle p-4 text-sm sm:grid-cols-2">
              <div>
                <span className="text-xs font-semibold text-ink-muted">
                  WhatsApp
                </span>
                <p className="font-medium text-ink">{selected.whatsapp_number}</p>
              </div>
              <div>
                <span className="text-xs font-semibold text-ink-muted">
                  Travelling From
                </span>
                <p className="font-medium text-ink">{selected.travelling_from}</p>
              </div>
              <div>
                <span className="text-xs font-semibold text-ink-muted">
                  Preferred Destination
                </span>
                <p className="font-medium text-ink">
                  {selected.preferred_destination}
                </p>
              </div>
              <div>
                <span className="text-xs font-semibold text-ink-muted">
                  Travel Date / Pax / Budget
                </span>
                <p className="font-medium text-ink">
                  {selected.travel_date || "Flexible"} •{" "}
                  {selected.number_of_travellers} pax
                  {selected.estimated_budget_inr
                    ? ` • INR ${selected.estimated_budget_inr.toLocaleString("en-IN")}`
                    : ""}
                </p>
              </div>
              {selected.additional_requirements ? (
                <div className="sm:col-span-2">
                  <span className="text-xs font-semibold text-ink-muted">
                    Requirements
                  </span>
                  <p className="mt-1 text-ink">
                    {selected.additional_requirements}
                  </p>
                </div>
              ) : null}
            </div>

            <Select
              label="Update Status"
              value={nextStatus}
              onChange={(e) =>
                setNextStatus(e.target.value as EnquiryWorkflowStatus)
              }
              options={[
                { value: "new", label: "New" },
                { value: "contacted", label: "Contacted" },
                { value: "quotation_prepared", label: "Quotation Prepared" },
                { value: "converted", label: "Converted" },
                { value: "closed", label: "Closed" },
              ]}
            />

            <Textarea
              label="Add Internal Note (Private — Never Visible Publicly)"
              rows={3}
              placeholder="Record quote sent date, hotel category discussed, or follow-up plan..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
            />

            {selected.notes && selected.notes.length > 0 ? (
              <div className="space-y-2 border-t border-border pt-3">
                <p className="text-xs font-bold uppercase text-ink-muted">
                  Internal Note History
                </p>
                <div className="max-h-40 space-y-2 overflow-y-auto">
                  {selected.notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg border border-border bg-white p-2.5 text-xs"
                    >
                      <div className="flex justify-between text-ink-muted">
                        <span className="font-semibold text-forest">
                          {n.author_email}
                        </span>
                        <span>{n.created_at.slice(0, 16).replace("T", " ")}</span>
                      </div>
                      <p className="mt-1 text-ink">{n.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button variant="outline" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                Save Status & Note
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
