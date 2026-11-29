import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../../lib/utils";

export type ButtonVariant = "primary" | "secondary" | "success" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

/** Legacy variant names kept so existing screens keep working. */
type LegacyVariant = "solid" | "outline";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant | LegacyVariant;
  size?: ButtonSize;
  /** Shows a spinner and disables the button. */
  loading?: boolean;
  /** Stretch to the full width of the parent. */
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-hover focus-visible:ring-brand/30",
  secondary: "bg-white text-body border border-line hover:bg-surface hover:text-ink focus-visible:ring-brand/20",
  success: "bg-success text-white hover:bg-success-hover focus-visible:ring-success/30",
  danger: "bg-danger text-white hover:bg-danger-hover focus-visible:ring-danger/30",
  ghost: "bg-transparent text-body hover:bg-surface hover:text-ink focus-visible:ring-brand/20",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 [&_svg]:size-3.5",
  md: "h-10 px-4 text-sm gap-2 [&_svg]:size-4",
  lg: "h-12 px-6 text-base gap-2 [&_svg]:size-5",
};

const normalizeVariant = (v: ButtonProps["variant"]): ButtonVariant =>
  v === "solid" || v === undefined ? "primary" : v === "outline" ? "secondary" : v;

/**
 * The one button for the app. Pick a `variant` for meaning, a `size` for
 * prominence — avoid restyling colours through `className`.
 */
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size = "md", loading = false, fullWidth = false, leftIcon, rightIcon, disabled, children, type, ...props },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-colors",
        "focus:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60",
        variantClasses[normalizeVariant(variant)],
        sizeClasses[size],
        fullWidth && "w-full",
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="animate-spin" aria-hidden /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
);
Button.displayName = "Button";

export { Button };
