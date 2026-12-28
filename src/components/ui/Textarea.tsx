import { forwardRef, useId } from "react";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    { label, hint, error, id, rows = 4, className = "", required, ...props },
    ref
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = `${fieldId}-error`;
    const hintId = `${fieldId}-hint`;

    return (
      <div className="space-y-1.5">
        {label ? (
          <label
            htmlFor={fieldId}
            className="block text-sm font-medium text-ink"
          >
            {label}
            {required ? (
              <span className="ml-1 text-red-600" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>
        ) : null}

        <textarea
          ref={ref}
          id={fieldId}
          rows={rows}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={
            [hint ? hintId : null, error ? errorId : null]
              .filter(Boolean)
              .join(" ") || undefined
          }
          className={`block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/65 transition-colors focus:outline-none focus:ring-2 ${
            error
              ? "border-red-500 focus:border-red-600 focus:ring-red-200"
              : "border-border focus:border-forest focus:ring-forest/20"
          } disabled:bg-surface-subtle disabled:text-ink-muted ${className}`}
          {...props}
        />

        {hint && !error ? (
          <p id={hintId} className="text-xs text-ink-muted">
            {hint}
          </p>
        ) : null}

        {error ? (
          <p id={errorId} role="alert" className="text-xs font-medium text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    );
  }
);
