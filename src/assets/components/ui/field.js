import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AlertCircle } from "lucide-react";
import { cn } from "../../../lib/utils";
/**
 * Label + control + hint/error, always laid out the same way.
 *
 *   <Field label="Account number" htmlFor="acct" required error={errors.acct}>
 *     <Input id="acct" aria-invalid={!!errors.acct} … />
 *   </Field>
 */
export function Field({ label, htmlFor, required, hint, error, className, children }) {
    return (_jsxs("div", { className: cn("space-y-1.5", className), children: [_jsxs("label", { htmlFor: htmlFor, className: "block text-sm font-medium text-ink", children: [label, required && _jsx("span", { className: "ml-0.5 text-danger", children: "*" })] }), children, error ? (_jsxs("p", { className: "flex items-start gap-1.5 text-xs text-danger", children: [_jsx(AlertCircle, { className: "mt-px size-3.5 shrink-0", "aria-hidden": true }), error] })) : hint ? (_jsx("p", { className: "text-xs text-muted", children: hint })) : null] }));
}
