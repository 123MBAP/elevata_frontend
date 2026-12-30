import { jsx as _jsx } from "react/jsx-runtime";
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SHOW_FULL_SIDEBAR } from '../../lib/navigation';
/** Back button placed inside a page's own title bar; always returns to Quick Actions. */
export default function BackToQuickActions({ variant = 'dark' }) {
    const navigate = useNavigate();
    // The slim sidebar already has the back button.
    if (!SHOW_FULL_SIDEBAR)
        return null;
    const tone = variant === 'dark'
        ? 'bg-white/15 text-white hover:bg-white hover:text-brand-strong'
        : 'border border-line bg-white text-body hover:border-brand hover:text-brand-strong';
    return (_jsx("button", { type: "button", onClick: () => navigate('/quick-actions'), title: "Back to quick actions", "aria-label": "Back to quick actions", className: `inline-flex size-9 shrink-0 items-center justify-center rounded-md transition ${tone}`, children: _jsx(ArrowLeft, { className: "h-5 w-5" }) }));
}
