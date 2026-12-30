import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { useAuth } from "../../context/AuthContext";
import ElevataLogo from '../images/elevata.png';
import { Building, LogOut } from 'lucide-react';
const Navigationbar = () => {
    const { activeSme } = useApp();
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const businessName = user?.role === 'ADMIN'
        ? 'Elevata Platform Admin'
        : user?.role === 'FINANCIAL_INSTITUTION'
            ? (user.financialInstitution?.institutionName || 'Credit Institution')
            : (activeSme.name || user?.business?.businessName || 'Business Entity');
    const userInitials = user?.role === 'ADMIN'
        ? 'AD'
        : user?.role === 'FINANCIAL_INSTITUTION'
            ? (user?.financialInstitution?.representativeName || 'FI').split(' ').map((n) => n[0]).slice(0, 2).join('')
            : (user?.business?.ownerName || 'BO').split(' ').map((n) => n[0]).slice(0, 2).join('');
    return (_jsx("header", { className: "sticky top-0 z-50 border-b border-header-line bg-header-raised text-slate-200 shadow-md", children: _jsx("div", { className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8", children: _jsxs("div", { className: "flex justify-between items-center h-14", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs(Link, { to: user?.role === 'ADMIN' ? '/admin/users' : user?.role === 'FINANCIAL_INSTITUTION' ? '/banker' : '/', className: "flex items-center gap-2", children: [_jsx("div", { className: "flex h-8 w-10 items-center justify-center", children: _jsx("img", { src: ElevataLogo, alt: "Elevata Logo", className: "h-8 w-10 object-contain" }) }), _jsx("div", { className: "flex items-baseline gap-1", children: _jsx("span", { className: "font-heading text-base font-bold tracking-wider text-white", children: "ELEVATA" }) })] }), _jsxs("div", { className: "flex items-center gap-1.5 rounded-md border border-header-line bg-header-raised px-2.5 py-1 text-xs font-semibold text-slate-200 ml-2", children: [_jsx(Building, { className: "h-3.5 w-3.5 shrink-0 text-sky-400" }), _jsx("span", { className: "truncate max-w-[160px] sm:max-w-[240px]", children: businessName })] })] }), _jsxs("div", { className: "flex items-center gap-2 sm:gap-3", children: [_jsxs(Link, { to: "/profile", title: "Business Profile", className: "flex items-center gap-2 rounded-full p-1 transition hover:bg-white/10 focus:outline-none cursor-pointer", children: [_jsx("div", { className: "flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white text-xs font-bold ring-2 ring-white/20", children: userInitials }), _jsx("span", { className: "hidden md:inline text-xs font-semibold text-slate-300 hover:text-white truncate max-w-[120px]", children: user?.role === 'ADMIN'
                                            ? 'Admin'
                                            : user?.role === 'FINANCIAL_INSTITUTION'
                                                ? (user?.financialInstitution?.representativeName || 'Banker')
                                                : (user?.business?.ownerName || 'Profile') })] }), _jsx("button", { onClick: async () => {
                                    await logout();
                                }, title: "Sign Out", className: "flex items-center justify-center h-8 w-8 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer", children: _jsx(LogOut, { className: "h-4 w-4" }) })] })] }) }) }));
};
export default Navigationbar;
