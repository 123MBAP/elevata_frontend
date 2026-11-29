import * as React from "react";
import { cn } from "../../../lib/utils";

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

const toneAccent: Record<Tone, string> = {
  neutral: "bg-slate-100 text-body",
  brand: "bg-brand-soft text-brand",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
};

const toneValue: Record<Tone, string> = {
  neutral: "text-ink",
  brand: "text-ink",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-ink",
};

const toneBar: Record<Tone, string> = {
  neutral: "bg-slate-400",
  brand: "bg-brand",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

interface StatCardProps {
  label: React.ReactNode;
  value: React.ReactNode;
  /** Small line under the value, e.g. "Across 3 facilities". */
  hint?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: Tone;
  /** 0–100: draws a progress bar under the value. */
  progress?: number;
  className?: string;
}

/** KPI tile: label, big number, optional hint / progress. */
export function StatCard({ label, value, hint, icon: Icon, tone = "neutral", progress, className }: StatCardProps) {
  return (
    <div className={cn("rounded-xl border border-line bg-white p-5 shadow-card", className)}>
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-body">{label}</span>
        {Icon && (
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", toneAccent[tone])}>
            <Icon className="size-[18px]" />
          </span>
        )}
      </div>
      <div className={cn("mt-2 truncate font-mono text-2xl font-bold", toneValue[tone])}>{value}</div>
      {progress !== undefined && (
        <div className="mt-3 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn("h-full rounded-full transition-all", toneBar[tone])}
              style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
            />
          </div>
          <span className="font-mono text-xs font-semibold text-body">{Math.round(progress)}%</span>
        </div>
      )}
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
