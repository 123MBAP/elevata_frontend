import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useState } from 'react';
import { Search, UserCheck, X } from 'lucide-react';
import { searchContacts } from '../../lib/contacts';
/**
 * Search-first field: type a phone number, TIN or name, pick a match and the
 * form fills itself. Nothing found → just fill the fields below as usual.
 */
export default function ContactSearch({ noun, contacts, onPick }) {
    const [query, setQuery] = useState('');
    const [picked, setPicked] = useState(null);
    const [open, setOpen] = useState(false);
    const matches = searchContacts(contacts, query);
    const pick = (c) => {
        setPicked(c);
        setQuery('');
        setOpen(false);
        onPick(c);
    };
    return (_jsxs("div", { className: "border border-brand-line border-l-4 border-l-brand bg-brand-soft p-3", children: [_jsxs("label", { className: "accounting-label !text-brand-strong", children: ["Find a saved ", noun, " \u2014 search by phone number, TIN or name"] }), _jsxs("div", { className: "relative", children: [_jsx(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" }), _jsx("input", { type: "search", value: query, onChange: (e) => {
                            setQuery(e.target.value);
                            setOpen(true);
                        }, onFocus: () => setOpen(true), onBlur: () => setTimeout(() => setOpen(false), 150), onKeyDown: (e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                if (matches[0])
                                    pick(matches[0]);
                            }
                        }, placeholder: `e.g. 0788 123 456 or TIN 102394118`, className: "accounting-input w-full !pl-9", autoComplete: "off" }), open && query.trim() && (_jsx("div", { className: "absolute left-0 right-0 top-full z-30 border border-slate-400 bg-white shadow-modal", children: matches.length === 0 ? (_jsxs("div", { className: "px-3 py-2.5 text-sm text-slate-600", children: ["No saved ", noun, " matches \u201C", query, "\u201D. Fill in the details below \u2014 they are remembered next time."] })) : (matches.map((c) => (_jsxs("button", { type: "button", onMouseDown: (e) => e.preventDefault(), onClick: () => pick(c), className: "flex w-full items-center justify-between gap-3 border-b border-slate-200 px-3 py-2 text-left last:border-b-0 hover:bg-brand-soft", children: [_jsxs("span", { className: "min-w-0", children: [_jsx("span", { className: "block truncate font-semibold text-ink", children: c.name }), _jsx("span", { className: "block truncate font-mono text-xs text-slate-500", children: [c.phone, c.tin && `TIN ${c.tin}`, c.location].filter(Boolean).join(' · ') || 'No phone or TIN saved' })] }), _jsxs("span", { className: "shrink-0 text-xs text-slate-500", children: [c.uses, " record", c.uses === 1 ? '' : 's'] })] }, c.key)))) }))] }), picked && (_jsxs("div", { className: "mt-2 flex items-center justify-between gap-2 bg-white px-3 py-1.5 text-xs text-success-ink", children: [_jsxs("span", { className: "flex items-center gap-1.5", children: [_jsx(UserCheck, { className: "h-4 w-4 text-success" }), " Filled from saved ", noun, ": ", _jsx("strong", { children: picked.name })] }), _jsx("button", { type: "button", onClick: () => setPicked(null), className: "text-slate-500 hover:text-ink", "aria-label": "Dismiss", children: _jsx(X, { className: "h-3.5 w-3.5" }) })] }))] }));
}
