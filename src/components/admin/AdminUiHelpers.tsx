"use client";

import { useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Upload } from "lucide-react";
import { Badge, Button, ErrorMessage, Input, Textarea } from "@/components/ui";
import type { ContentStatus } from "@/types/database";

export function StatusBadge({ status }: { status: ContentStatus | string }) {
  if (status === "published" || status === "converted") {
    return <Badge variant="success">{status}</Badge>;
  }
  if (status === "draft" || status === "new") {
    return <Badge variant="gold">{status}</Badge>;
  }
  if (status === "unpublished" || status === "contacted" || status === "quotation_prepared") {
    return <Badge variant="warning">{status.replace("_", " ")}</Badge>;
  }
  return <Badge variant="neutral">{status}</Badge>;
}

export function AdminToastBanner({
  success,
  error,
  onClear,
}: {
  success: string | null;
  error: string | null;
  onClear?: () => void;
}) {
  if (!success && !error) return null;

  return (
    <div className="space-y-2">
      {success ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>{success}</span>
          </div>
          {onClear ? (
            <button
              type="button"
              onClick={onClear}
              className="cursor-pointer text-xs underline"
            >
              Dismiss
            </button>
          ) : null}
        </div>
      ) : null}
      {error ? <ErrorMessage title="Action Failed" description={error} /> : null}
    </div>
  );
}

export function PaginationControls({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;

  return (
    <div className="flex items-center justify-between border-t border-border pt-4 text-xs text-ink-muted">
      <span>
        Showing page {page} of {totalPages} ({total} total)
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Previous</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function MediaUploadField({
  label,
  value,
  folder = "cms",
  accept = "image/jpeg,image/png,image/webp,image/avif",
  onChange,
}: {
  label: string;
  value: string;
  folder?: string;
  accept?: string;
  onChange: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.url) {
        setUploadError(data.error || "Upload failed.");
      } else {
        onChange(data.url);
      }
    } catch {
      setUploadError("Upload request failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <Input
        label={label}
        placeholder="/images/destinations/kathmandu.jpg or https://..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-forest hover:bg-surface-subtle">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{uploading ? "Uploading to Supabase..." : "Upload File (max 10 MB)"}</span>
          <input
            type="file"
            accept={accept}
            onChange={handleFile}
            disabled={uploading}
            className="hidden"
          />
        </label>
        {uploadError ? (
          <span className="text-xs font-medium text-red-700">{uploadError}</span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Editable multi-line textarea mapped cleanly to/from string[] arrays
 * so non-technical staff can manage highlights, inclusions, exclusions, and stays easily.
 */
export function LinesArrayField({
  label,
  hint,
  items,
  onChange,
  rows = 3,
}: {
  label: string;
  hint?: string;
  items: string[];
  onChange: (next: string[]) => void;
  rows?: number;
}) {
  return (
    <Textarea
      label={label}
      hint={hint ?? "Enter one item per line."}
      rows={rows}
      value={items.join("\n")}
      onChange={(e) =>
        onChange(
          e.target.value
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
        )
      }
    />
  );
}
