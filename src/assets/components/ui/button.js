import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../../lib/utils";
const variantClasses = {
    primary: "bg-brand text-white hover:bg-brand-hover focus-visible:ring-brand/30",
    secondary: "bg-white text-body border border-line hover:bg-surface hover:text-ink focus-visible:ring-brand/20",
    success: "bg-success text-white hover:bg-success-hover focus-visible:ring-success/30",
    danger: "bg-danger text-white hover:bg-danger-hover focus-visible:ring-danger/30",
    ghost: "bg-transparent text-body hover:bg-surface hover:text-ink focus-visible:ring-brand/20",
};
const sizeClasses = {
    sm: "h-8 px-3 text-xs gap-1.5 [&_svg]:size-3.5",
    md: "h-10 px-4 text-sm gap-2 [&_svg]:size-4",
    lg: "h-12 px-6 text-base gap-2 [&_svg]:size-5",
};
const normalizeVariant = (v) => v === "solid" || v === undefined ? "primary" : v === "outline" ? "secondary" : v;
/**
 * The one button for the app. Pick a `variant` for meaning, a `size` for
 * prominence — avoid restyling colours through `className`.
 */
const Button = React.forwardRef(({ className, variant, size = "md", loading = false, fullWidth = false, leftIcon, rightIcon, disabled, children, type, ...props }, ref) => (_jsxs("button", { ref: ref, type: type, disabled: disabled || loading, className: cn("inline-flex items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-colors", "focus:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60", variantClasses[normalizeVariant(variant)], sizeClasses[size], fullWidth && "w-full", className), ...props, children: [loading ? _jsx(Loader2, { className: "animate-spin", "aria-hidden": true }) : leftIcon, children, !loading && rightIcon] })));
Button.displayName = "Button";
export { Button };
