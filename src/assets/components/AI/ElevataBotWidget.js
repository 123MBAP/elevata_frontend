import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useNavigate, useLocation } from 'react-router-dom';
import { Bot } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
export default function ElevataBotWidget() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    // If user is not logged in or is currently on the AI bot page, hide the button
    if (!user || location.pathname === '/ai-bot') {
        return null;
    }
    const isFI = user?.role === 'FINANCIAL_INSTITUTION' || user?.role === 'ADMIN';
    return (_jsx("div", { className: "fixed bottom-6 right-6 z-50 pointer-events-auto select-none", children: _jsxs("button", { onClick: () => navigate('/ai-bot'), className: `flex items-center gap-2.5 px-4 py-3 rounded-full text-white font-semibold text-xs transition-all hover:scale-105 active:scale-95 border cursor-pointer ${isFI
                ? 'bg-header hover:bg-header-raised border-header-line shadow-modal'
                : 'bg-brand hover:bg-brand-hover border-brand/40 shadow-modal'}`, title: "Open Elevata AI Copilot", children: [_jsx("div", { className: "w-5 h-5 rounded-full bg-white/20 flex items-center justify-center", children: _jsx(Bot, { className: "w-3.5 h-3.5 text-white" }) }), _jsx("span", { children: "Elevata AI Copilot" }), _jsx("span", { className: "text-xs uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-white/20 text-white", children: isFI ? 'Banker' : 'SME' })] }) }));
}
