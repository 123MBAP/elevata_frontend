import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, BarChart3, Check, CheckCircle2, Compass, Eye, EyeOff, Landmark, GraduationCap } from 'lucide-react';
import logo from '../../images/elevata.png';
import { cn } from '../../../lib/utils';
import { Input, Select } from '../ui';
import PoweredBy from '../PoweredBy';
const DEFAULT_PANEL = {
    key: 'default',
    heading: 'We help small businesses grow with smarter finance.',
    text: 'Keep your books, understand your performance and connect with financial institutions — all in one place.',
    highlights: [
        { icon: BarChart3, text: 'Sales, expenses and reports set up for your business' },
        { icon: Landmark, text: 'Matched financing offers from trusted institutions' },
        { icon: GraduationCap, text: 'Attend virtual financial training sessions' },
    ],
};
/**
 * Shared shell for sign-in / registration: one square card centred on the page,
 * brand-blue panel on the left (desktop) and the form on the right.
 */
export function AuthLayout({ title, description, size = 'sm', footer, panel = DEFAULT_PANEL, children }) {
    const NoteIcon = panel.note?.icon;
    return (_jsx("div", { className: "min-h-dvh w-full bg-surface px-4 py-6 font-sans sm:px-6 lg:bg-white lg:p-0", children: _jsxs(motion.div, { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.25, ease: 'easeOut' }, className: "mx-auto w-full max-w-xl lg:max-w-none", children: [_jsxs(Link, { to: "/home", className: "mb-5 flex items-center justify-center gap-2.5 lg:hidden", children: [_jsx("img", { src: logo, alt: "", className: "size-9 object-contain" }), _jsx("span", { className: "font-heading text-lg font-semibold tracking-tight text-ink", children: "Elevata" })] }), _jsxs("div", { className: cn('grid border border-line bg-white shadow-card lg:min-h-dvh lg:border-0 lg:shadow-none', size === 'sm' ? 'lg:grid-cols-2' : 'lg:grid-cols-[5fr_7fr]'), children: [_jsxs("aside", { className: "hidden flex-col justify-center bg-brand px-10 py-10 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:self-start xl:px-16", children: [_jsxs(Link, { to: "/home", className: "flex items-center gap-3", children: [_jsx("span", { className: "flex size-14 items-center justify-center", children: _jsx("img", { src: logo, alt: "", className: "size-8 object-contain" }) }), _jsx("span", { className: "font-heading text-2xl font-semibold tracking-tight !text-white", children: "Elevata" })] }), _jsx("hr", { className: "my-8 border-white/25" }), _jsxs(motion.div, { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2, ease: 'easeOut' }, "aria-live": "polite", children: [panel.eyebrow && (_jsx("p", { className: "mb-3 text-xs font-semibold uppercase tracking-wider text-white/70", children: panel.eyebrow })), _jsx("h2", { className: "font-heading text-3xl font-semibold leading-tight tracking-tight !text-white", children: panel.heading }), _jsx("p", { className: "mt-4 text-sm leading-relaxed text-white/80", children: panel.text }), _jsx("ul", { className: "mt-8 space-y-3", children: panel.highlights.map(({ icon: Icon, text }) => (_jsxs("li", { className: "flex items-center gap-3 text-sm text-white/90", children: [_jsx("span", { className: "flex size-8 shrink-0 items-center justify-center bg-white/15", children: _jsx(Icon, { className: "size-4" }) }), text] }, text))) }), panel.note && NoteIcon && (_jsxs("p", { className: "mt-8 flex items-start gap-2.5 border-t border-white/25 pt-5 text-xs leading-relaxed text-white/80", children: [_jsx(NoteIcon, { className: "mt-0.5 size-4 shrink-0" }), panel.note.text] }))] }, panel.key ?? panel.heading), _jsxs(Link, { to: "/home", className: "group mt-10 inline-flex items-center gap-2 self-start border border-white/40 px-4 py-2.5 text-sm font-semibold !text-white transition-colors hover:bg-white/10", children: [_jsx(Compass, { className: "size-4" }), "Discover how Elevata works", _jsx(ArrowRight, { className: "size-4 transition-transform group-hover:translate-x-0.5" })] })] }), _jsx("main", { className: "flex min-w-0 flex-col justify-center px-6 py-7 sm:px-10 lg:py-8", children: _jsxs("div", { className: cn('mx-auto w-full', size === 'sm' ? 'max-w-md' : 'max-w-xl'), children: [_jsxs("div", { className: "mb-6", children: [_jsx("h1", { className: "text-xl font-semibold tracking-tight text-ink sm:text-2xl", children: title }), description && _jsx("p", { className: "mt-1 text-sm text-body", children: description })] }), children, footer && _jsx("div", { className: "mt-6 border-t border-line pt-5 text-center text-sm text-body", children: footer }), _jsxs("div", { className: "mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-muted", children: [_jsx(Link, { to: "/home", className: "font-medium text-brand transition-colors hover:text-brand-hover lg:hidden", children: "About Elevata" }), _jsx("span", { "aria-hidden": true, className: "lg:hidden", children: "\u2022" }), _jsx(Link, { to: "/terms", className: "transition-colors hover:text-body", children: "Terms & Conditions" }), _jsx("span", { "aria-hidden": true, children: "\u2022" }), _jsx(Link, { to: "/privacy", className: "transition-colors hover:text-body", children: "Privacy Policy" })] }), _jsx("div", { className: "mt-3 flex justify-center", children: _jsx(PoweredBy, {}) })] }) })] })] }) }));
}
/** Stronger outline than the default control so fields stand out on the white form. */
const authControl = 'rounded-none border-slate-400 bg-white text-ink shadow-sm placeholder:text-slate-400 hover:border-slate-500 focus:border-brand';
/** Square-cornered text input for the auth pages. */
export const AuthInput = React.forwardRef(({ className, ...props }, ref) => _jsx(Input, { ref: ref, className: cn(authControl, className), ...props }));
AuthInput.displayName = 'AuthInput';
/** Square-cornered select for the auth pages. */
export const AuthSelect = React.forwardRef(({ className, ...props }, ref) => _jsx(Select, { ref: ref, className: cn(authControl, className), ...props }));
AuthSelect.displayName = 'AuthSelect';
/** Error / notice banner used on the auth pages. */
export function AuthAlert({ title, children, tone = 'danger' }) {
    const success = tone === 'success';
    const Icon = success ? CheckCircle2 : AlertCircle;
    return (_jsxs(motion.div, { role: success ? 'status' : 'alert', initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, className: cn('mb-5 flex items-start gap-2.5 border px-3.5 py-3', success ? 'border-success-line bg-success-soft' : 'border-danger-line bg-danger-soft'), children: [_jsx(Icon, { className: cn('mt-0.5 size-4 shrink-0', success ? 'text-success' : 'text-danger'), "aria-hidden": true }), _jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: cn('text-sm font-semibold', success ? 'text-success-ink' : 'text-danger-ink'), children: title }), _jsx("p", { className: cn('mt-0.5 text-sm', success ? 'text-success-ink' : 'text-danger'), children: children })] })] }));
}
/** Design-system checkbox (brand fill) with a label. */
export function AuthCheckbox({ checked, onChange, children, className, }) {
    return (_jsxs("label", { className: cn('relative flex cursor-pointer select-none items-start gap-2.5 text-sm text-body', className), children: [_jsx("input", { type: "checkbox", className: "peer sr-only", checked: checked, onChange: (e) => onChange(e.target.checked) }), _jsx("span", { className: cn('mt-0.5 flex size-4 shrink-0 items-center justify-center border transition peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20', checked ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white'), children: checked && _jsx(Check, { className: "size-3 stroke-[3.5]", "aria-hidden": true }) }), _jsx("span", { className: "leading-snug", children: children })] }));
}
/** Show / hide button that sits at the right edge of a password input. */
export function PasswordToggle({ shown, onToggle, label = 'password' }) {
    return (_jsx("button", { type: "button", onClick: onToggle, className: "absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center text-muted transition hover:bg-surface hover:text-body", "aria-label": shown ? `Hide ${label}` : `Show ${label}`, "aria-pressed": shown, title: shown ? `Hide ${label}` : `Show ${label}`, children: shown ? _jsx(EyeOff, { className: "size-4" }) : _jsx(Eye, { className: "size-4" }) }));
}
