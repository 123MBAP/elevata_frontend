import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
/**
 * Route guard that requires users to be authenticated.
 * Displays a premium loading animation if the authentication status is resolving.
 */
export const PrivateRoute = () => {
    const { isAuthenticated, isLoading, user } = useAuth();
    const location = useLocation();
    if (isLoading) {
        return (_jsx("div", { className: "flex h-screen w-screen items-center justify-center bg-slate-950 text-white", children: _jsxs("div", { className: "flex flex-col items-center gap-4", children: [_jsx("div", { className: "h-12 w-12 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" }), _jsx("p", { className: "text-sm font-medium tracking-wide text-emerald-400", children: "Verifying session security..." })] }) }));
    }
    if (!isAuthenticated) {
        // Visitors land on sign in; the public landing page lives at /home.
        return _jsx(Navigate, { to: "/login", replace: true });
    }
    const isRestrictedPath = location.pathname === '/pilot-restricted';
    // Institution accounts can only use the platform once an admin approves them
    // (the API refuses their requests until then).
    const isPendingInstitution = user?.role === 'FINANCIAL_INSTITUTION' && !user?.is_approved;
    if (isPendingInstitution) {
        return isRestrictedPath ? _jsx(Outlet, {}) : _jsx(Navigate, { to: "/pilot-restricted", replace: true });
    }
    if (isRestrictedPath) {
        if (user?.role === 'ADMIN') {
            return _jsx(Navigate, { to: "/admin/users", replace: true });
        }
        if (user?.role === 'FINANCIAL_INSTITUTION') {
            return _jsx(Navigate, { to: "/banker", replace: true });
        }
        return _jsx(Navigate, { to: "/", replace: true });
    }
    return _jsx(Outlet, {});
};
/**
 * Route guard that enforces role-based access control.
 * Must be mounted within a PrivateRoute.
 */
export const RoleRoute = ({ allowedRoles }) => {
    const { user, isLoading } = useAuth();
    if (isLoading) {
        return (_jsx("div", { className: "flex h-screen w-screen items-center justify-center bg-slate-950 text-white", children: _jsxs("div", { className: "flex flex-col items-center gap-4", children: [_jsx("div", { className: "h-12 w-12 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" }), _jsx("p", { className: "text-sm font-medium tracking-wide text-emerald-400", children: "Authorizing access..." })] }) }));
    }
    if (!user || !allowedRoles.includes(user.role)) {
        return (_jsx("div", { className: "flex h-screen w-screen items-center justify-center bg-slate-950 p-6 text-center text-white", children: _jsxs("div", { className: "max-w-md rounded-2xl border border-slate-800 bg-slate-900/60 p-8 shadow-2xl backdrop-blur-md", children: [_jsx("div", { className: "mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger-hover/50 border border-danger/30 text-danger-line", children: _jsx("svg", { xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 24 24", strokeWidth: "2.5", stroke: "currentColor", className: "w-7 h-7", children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M12 9v3.75m0-10.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.75c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.75h-.152c-3.196 0-6.1-1.249-8.25-3.286Zm0 13.036h.008v.008H12v-.008Z" }) }) }), _jsx("h2", { className: "text-xl font-bold tracking-tight text-white mb-2", children: "Access Restricted" }), _jsx("p", { className: "text-sm text-slate-400 mb-6", children: "You do not possess the required credentials to access the banker portal. Please consult your administrator." }), _jsx("a", { href: "/dashboard", className: "inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-emerald-400 bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-500/20 hover:border-emerald-500/30 rounded-xl transition duration-200", children: "Return to SME Dashboard" })] }) }));
    }
    return _jsx(Outlet, {});
};
