import * as React from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "../../../lib/utils";

interface FieldProps {
  label: React.ReactNode;
  /** Wire the label to the control: pass the same id to the input. */
  htmlFor?: string;
  required?: boolean;
  /** Help text shown under the control. Hidden while there is an error. */
  hint?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/**
 * Label + control + hint/error, always laid out the same way.
 *
 *   <Field label="Account number" htmlFor="acct" required error={errors.acct}>
 *     <Input id="acct" aria-invalid={!!errors.acct} … />
 *   </Field>
 */
export function Field({ label, htmlFor, required, hint, error, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger">*</span>}
      </label>
      {children}
      {error ? (
        <p className="flex items-start gap-1.5 text-xs text-danger">
          <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
