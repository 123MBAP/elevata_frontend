import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "../../../lib/utils";
const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
};
/**
 * Standard dialog: dark header, scrollable body, sticky footer.
 * Closes on Escape and on backdrop click.
 */
export function Modal({ open, onClose, title, description, icon: Icon, footer, size = "md", headerActions, className, children }) {
    React.useEffect(() => {
        if (!open)
            return;
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);
    return (_jsx(AnimatePresence, { children: open && (_jsx(motion.div, { className: "fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm", initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, onMouseDown: (e) => e.target === e.currentTarget && onClose(), children: _jsxs(motion.div, { role: "dialog", "aria-modal": "true", initial: { opacity: 0, y: 16, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 16, scale: 0.98 }, transition: { type: "spring", damping: 28, stiffness: 320 }, className: cn("flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-modal", sizeClasses[size], className), children: [_jsxs("div", { className: "flex shrink-0 items-center justify-between gap-4 bg-header px-6 py-4 text-white", children: [_jsxs("div", { className: "flex min-w-0 items-center gap-3", children: [Icon && (_jsx("span", { className: "flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-line", children: _jsx(Icon, { className: "size-5" }) })), _jsxs("div", { className: "min-w-0", children: [_jsx("h3", { className: "truncate text-base font-semibold !text-white", children: title }), description && _jsx("p", { className: "truncate text-sm text-slate-300", children: description })] })] }), _jsxs("div", { className: "flex shrink-0 items-center gap-2", children: [headerActions, _jsx("button", { type: "button", onClick: onClose, "aria-label": "Close", className: "rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white", children: _jsx(X, { className: "size-5" }) })] })] }), _jsx("div", { className: "flex-1 overflow-y-auto p-6", children: children }), footer && (_jsx("div", { className: "flex shrink-0 items-center justify-end gap-2 border-t border-line bg-surface px-6 py-4", children: footer }))] }) })) }));
}
