import { AlertCircle, Compass, Loader2 } from "lucide-react";

export function LoadingIndicator({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface-subtle px-6 py-12 text-center"
    >
      <Loader2 className="h-7 w-7 animate-spin text-forest" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-ink-muted">{message}</p>
    </div>
  );
}

/** Backwards-compatible alias for LoadingIndicator */
export const LoadingState = LoadingIndicator;

export function ErrorMessage({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-6 py-10 text-center"
    >
      <AlertCircle className="h-7 w-7 text-red-700" aria-hidden="true" />
      <h3 className="mt-3 text-base font-semibold text-red-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-red-700">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Backwards-compatible alias for ErrorMessage */
export const ErrorState = ErrorMessage;

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface-subtle px-6 py-12 text-center">
      <Compass className="h-7 w-7 text-forest" aria-hidden="true" />
      <h3 className="mt-3 text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-ink-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-border bg-white">
      <div className="aspect-[16/10] w-full bg-surface-subtle" />
      <div className="space-y-3 p-6">
        <div className="h-3 w-24 rounded bg-surface-subtle" />
        <div className="h-5 w-3/4 rounded bg-surface-subtle" />
        <div className="h-4 w-full rounded bg-surface-subtle" />
        <div className="h-4 w-2/3 rounded bg-surface-subtle" />
      </div>
    </div>
  );
}
