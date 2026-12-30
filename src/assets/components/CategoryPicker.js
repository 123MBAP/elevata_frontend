import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { iconFor, useBusinessTemplate } from '../../lib/categoryTemplate';
const matches = (text, q) => Boolean(text && text.toLowerCase().includes(q));
/**
 * Two-step business picker: first the sector group, then what exactly the business does
 * inside it. The sub-type decides how the business earns money (resell goods, rent out
 * assets, run projects, repair jobs…), which shapes its journals and reports.
 * Styled for the auth screens (login / register).
 */
export default function CategoryPicker({ categories, value, subTypes: chosen = [], onChange, loading, error }) {
    const [query, setQuery] = useState('');
    const q = query.trim().toLowerCase();
    const visible = useMemo(() => {
        if (!q)
            return categories.map((category) => ({ category, hits: [] }));
        return categories
            .map((category) => ({
            category,
            hits: (category.template?.subTypes || []).filter((s) => matches(s.label, q)).map((s) => s.label)
        }))
            .filter(({ category, hits }) => hits.length > 0 || [category.businessType, category.description, category.template?.terms?.products].some((field) => matches(field, q)));
    }, [categories, q]);
    const selected = categories.find((c) => (c.businessType || '').toLowerCase() === value.toLowerCase());
    const subTypes = selected?.template?.subTypes || [];
    const pickGroup = (category) => {
        if (category.businessType === selected?.businessType)
            return;
        // If the search named exactly one sub-type of this group, pick it too.
        const hit = q ? (category.template?.subTypes || []).filter((s) => matches(s.label, q)) : [];
        onChange(category.businessType || '', hit.length === 1 ? [hit[0].key] : []);
    };
    if (loading) {
        return _jsx("div", { className: "rounded-md border border-slate-200 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500", children: "Loading categories\u2026" });
    }
    if (error) {
        return _jsx("div", { className: "rounded-md border border-danger-line bg-danger-soft px-3 py-3 text-xs text-danger", children: error });
    }
    return (_jsxs("div", { className: "space-y-2", children: [categories.length > 6 && (_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "text", value: query, onChange: (e) => setQuery(e.target.value), placeholder: "Search, e.g. garage, car rental, forex, farm", "aria-label": "Search business categories", className: "h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-brand" })] })), _jsxs("div", { role: "radiogroup", "aria-label": "Business sector", className: "max-h-[260px] space-y-1.5 overflow-y-auto pr-1", children: [visible.length === 0 && (_jsxs("p", { className: "px-1 py-3 text-center text-xs text-slate-500", children: ["No category matches \u201C", query, "\u201D. Try another word or pick \u201COther Services\u201D."] })), visible.map(({ category, hits }) => {
                        const Icon = iconFor(category.icon);
                        const isSelected = category.businessType === selected?.businessType;
                        return (_jsxs("button", { type: "button", role: "radio", "aria-checked": isSelected, onClick: () => pickGroup(category), className: `flex w-full items-start gap-2.5 rounded-md border px-2.5 py-2 text-left transition ${isSelected ? 'border-brand bg-sky-50/60 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`, children: [_jsx("span", { className: `mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${isSelected ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'}`, children: _jsx(Icon, { className: "h-4 w-4" }) }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: `block text-sm font-semibold ${isSelected ? 'text-info' : 'text-slate-800'}`, children: category.businessType }), _jsx("span", { className: "block text-xs leading-snug text-slate-500", children: category.description }), hits.length > 0 && (_jsxs("span", { className: "mt-0.5 block text-xs font-medium text-info", children: ["Includes: ", hits.join(', ')] }))] }), isSelected && _jsx(Check, { className: "mt-1 h-4 w-4 shrink-0 text-info" })] }, category.id || category.businessType));
                    })] }), selected && subTypes.length > 0 && (_jsxs("div", { className: "space-y-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-2", children: [_jsx("p", { className: "text-xs font-semibold text-slate-700", children: "What exactly does your business do?" }), _jsx("div", { role: "group", "aria-label": "Kind of business", className: "space-y-1", children: subTypes.map((s) => {
                            const isOn = chosen.includes(s.key);
                            const toggle = () => onChange(selected.businessType || '', isOn ? chosen.filter((k) => k !== s.key) : [...chosen, s.key]);
                            return (_jsxs("label", { className: `relative flex w-full cursor-pointer select-none items-center gap-2.5 border px-2.5 py-2 text-sm transition ${isOn ? 'border-brand bg-sky-50/60 text-ink' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'}`, children: [_jsx("input", { type: "checkbox", className: "peer sr-only", checked: isOn, onChange: toggle }), _jsx("span", { className: `flex size-4 shrink-0 items-center justify-center border transition peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20 ${isOn ? 'border-brand bg-brand text-white' : 'border-slate-400 bg-white'}`, children: isOn && _jsx(Check, { className: "size-3 stroke-[3.5]", "aria-hidden": true }) }), s.label] }, s.key));
                        }) })] })), selected && _jsx(SetupPreview, { businessType: selected.businessType || '', subType: chosen[0] || null })] }));
}
/** "Elevata will set up…" summary for the chosen group / sub-type. */
function SetupPreview({ businessType, subType }) {
    const { template } = useBusinessTemplate(businessType, subType);
    return (_jsxs("div", { className: "rounded-md border border-sky-100 bg-sky-50/60 px-3 py-2 text-xs leading-relaxed text-slate-600", children: [template.revenueModelLabel && (_jsxs("span", { className: "mb-0.5 block", children: [_jsx("span", { className: "font-semibold text-slate-800", children: "How you earn: " }), template.revenueModelLabel] })), _jsx("span", { className: "font-semibold text-slate-800", children: "Elevata will set up: " }), [
                `${template.terms.customers.toLowerCase()} & ${template.terms.products.toLowerCase()}`,
                Object.values(template.journals).filter((j) => j.enabled).map((j) => j.label).join(', '),
                template.tracksStock ? 'stock tracking' : 'no stock tracking (services)'
            ].join(' · '), ". You can change this later in your business profile."] }));
}
