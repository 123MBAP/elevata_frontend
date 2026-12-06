import * as React from "react";
import { CheckCircle, Clock, XCircle, AlertTriangle, Circle, Send, Eye, Banknote } from "lucide-react";
import { cn } from "../../../lib/utils";
import type { Tone } from "./stat-card";

const toneClasses: Record<Tone, string> = {
  neutral: "bg-slate-100 text-body border-slate-200",
  brand: "bg-brand-soft text-brand-strong border-brand-line",
  success: "bg-success-soft text-success-ink border-success-line",
  warning: "bg-warning-soft text-warning-ink border-warning-line",
  danger: "bg-danger-soft text-danger-ink border-danger-line",
  info: "bg-info-soft text-info-ink border-info-line",
};

type IconType = React.ComponentType<{ className?: string }>;

/**
 * Every status in the app maps to ONE tone + icon, so "Approved" or "Overdue"
 * looks identical on every page. Add new statuses here, not in pages.
 */
const STATUS_MAP: Record<string, { tone: Tone; icon: IconType; label?: string }> = {
  // Applications
  draft: { tone: "neutral", icon: Circle },
  submitted: { tone: "info", icon: Send },
  "under review": { tone: "warning", icon: Eye },
  approved: { tone: "success", icon: CheckCircle },
  rejected: { tone: "danger", icon: XCircle },
  disbursed: { tone: "brand", icon: Banknote },
  completed: { tone: "success", icon: CheckCircle },
  // Repayments
  paid: { tone: "success", icon: CheckCircle, label: "Fully repaid" },
  partial: { tone: "warning", icon: Clock, label: "Partially repaid" },
  unpaid: { tone: "danger", icon: AlertTriangle, label: "Not repaid" },
  overdue: { tone: "danger", icon: AlertTriangle },
  pending: { tone: "warning", icon: Clock },
  "pending approval": { tone: "warning", icon: Clock, label: "Waiting for approval" },
  // Generic
  active: { tone: "success", icon: CheckCircle },
  closed: { tone: "neutral", icon: Circle },
  inactive: { tone: "neutral", icon: Circle },
};

interface StatusBadgeProps {
  /** A known status (case-insensitive), e.g. "Approved", "under review", "paid". */
  status?: string;
  /** Override the displayed text (e.g. "Partially repaid (40%)"). */
  label?: React.ReactNode;
  /** Use when the status isn't in the map. */
  tone?: Tone;
  icon?: IconType | null;
  size?: "sm" | "md";
  className?: string;
}

export function StatusBadge({ status = "", label, tone, icon, size = "md", className }: StatusBadgeProps) {
  const entry = STATUS_MAP[status.trim().toLowerCase()];
  const finalTone = tone ?? entry?.tone ?? "neutral";
  const Icon = icon === null ? null : icon ?? entry?.icon ?? null;
  const pretty = status ? status.charAt(0).toUpperCase() + status.slice(1) : status;
  const text = label ?? entry?.label ?? pretty;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-medium",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
        toneClasses[finalTone],
        className
      )}
    >
      {Icon && <Icon className="size-3.5 shrink-0" />}
      {text}
    </span>
  );
}
