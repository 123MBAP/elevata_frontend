import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from "../../../lib/utils";
const toneAccent = {
    neutral: "bg-slate-100 text-body",
    brand: "bg-brand-soft text-brand",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    info: "bg-info-soft text-info",
};
const toneValue = {
    neutral: "text-ink",
    brand: "text-ink",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
    info: "text-ink",
};
const toneBar = {
    neutral: "bg-slate-400",
    brand: "bg-brand",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    info: "bg-info",
};
/** KPI tile: label, big number, optional hint / progress. */
export function StatCard({ label, value, hint, icon: Icon, tone = "neutral", progress, className }) {
    return (_jsxs("div", { className: cn("rounded-xl border border-line bg-white p-5 shadow-card", className), children: [_jsxs("div", { className: "flex items-start justify-between gap-3", children: [_jsx("span", { className: "text-sm font-medium text-body", children: label }), Icon && (_jsx("span", { className: cn("flex size-9 shrink-0 items-center justify-center rounded-lg", toneAccent[tone]), children: _jsx(Icon, { className: "size-[18px]" }) }))] }), _jsx("div", { className: cn("mt-2 truncate font-mono text-2xl font-bold", toneValue[tone]), children: value }), progress !== undefined && (_jsxs("div", { className: "mt-3 flex items-center gap-2", children: [_jsx("div", { className: "h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100", children: _jsx("div", { className: cn("h-full rounded-full transition-all", toneBar[tone]), style: { width: `${Math.max(0, Math.min(100, progress))}%` } }) }), _jsxs("span", { className: "font-mono text-xs font-semibold text-body", children: [Math.round(progress), "%"] })] })), hint && _jsx("p", { className: "mt-1.5 text-xs text-muted", children: hint })] }));
}
