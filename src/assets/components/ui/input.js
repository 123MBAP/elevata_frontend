import { jsx as _jsx } from "react/jsx-runtime";
import * as React from "react";
import { cn } from "../../../lib/utils";
/** Shared look for every text control (input, select, textarea). */
export const controlClasses = "ui-control w-full rounded-lg border border-line bg-white text-sm text-ink transition placeholder:text-muted " +
    "hover:border-slate-300 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 " +
    "disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted " +
    "aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/15";
const Input = React.forwardRef(({ className, ...props }, ref) => (_jsx("input", { ref: ref, className: cn(controlClasses, "h-11 px-3.5", className), ...props })));
Input.displayName = "Input";
const Select = React.forwardRef(({ className, children, ...props }, ref) => (_jsx("select", { ref: ref, className: cn(controlClasses, "h-11 px-3.5 pr-9 cursor-pointer", className), ...props, children: children })));
Select.displayName = "Select";
const Textarea = React.forwardRef(({ className, rows = 4, ...props }, ref) => (_jsx("textarea", { ref: ref, rows: rows, className: cn(controlClasses, "px-3.5 py-2.5 resize-y", className), ...props })));
Textarea.displayName = "Textarea";
export { Input, Select, Textarea };
