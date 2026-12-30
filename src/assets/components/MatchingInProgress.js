import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ScanSearch } from 'lucide-react';
import { cn } from '../../lib/utils';
/**
 * Shown to financial institutions where SME matches will appear, while the
 * system is still analysing SME performance. No business data is shown.
 */
export default function MatchingInProgress({ title = 'Analysing SME performance', text = 'Elevata is analysing SME records and performance to find businesses that meet your requirements. Matches will appear here.', className, }) {
    return (_jsxs("div", { role: "status", className: cn('flex flex-col items-center px-6 py-10 text-center', className), children: [_jsxs("span", { className: "relative flex size-12 items-center justify-center bg-brand-soft text-brand", children: [_jsx("span", { className: "absolute inset-0 animate-ping bg-brand/10", "aria-hidden": true }), _jsx(ScanSearch, { className: "relative size-6", "aria-hidden": true })] }), _jsx("p", { className: "mt-4 text-sm font-semibold text-ink", children: title }), _jsx("p", { className: "mt-1 max-w-md text-sm leading-relaxed text-body", children: text })] }));
}
