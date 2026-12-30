import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from "../../../lib/utils";
/** Top of every page: icon, title, one-line description, actions. */
export function PageHeader({ title, description, icon: Icon, actions, className }) {
    return (_jsxs("div", { className: cn("flex flex-col gap-4 border-b border-line pb-5 md:flex-row md:items-center md:justify-between", className), children: [_jsxs("div", { className: "flex min-w-0 items-start gap-3", children: [Icon && (_jsx("span", { className: "flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand", children: _jsx(Icon, { className: "size-5" }) })), _jsxs("div", { className: "min-w-0", children: [_jsx("h1", { className: "text-xl font-semibold tracking-tight text-ink sm:text-2xl", children: title }), description && _jsx("p", { className: "mt-1 max-w-2xl text-sm text-body", children: description })] })] }), actions && _jsx("div", { className: "flex flex-wrap items-center gap-2", children: actions })] }));
}
