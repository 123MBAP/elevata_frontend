import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { X, Send, Building2, Landmark, AlertCircle, Sparkles, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useApp } from '../../../context/AppContext';
import { feedbackService } from '../../../services/feedbackService';
const CATEGORIES = [
    { label: 'Credit & Financing', description: 'Loan terms, grant eligibility, financing limits' },
    { label: 'Underwriting & Applications', description: 'Application dossier status, documentation review' },
    { label: 'Platform & Usability', description: 'User experience, speed, bugs, navigation' },
    { label: 'Accounting & Ledger', description: 'Sales book, purchases, inventory sync, P&L' },
    { label: 'KYC & Verification', description: 'Business registration, RRA tax clearance, tin' },
    { label: 'Virtual Academy', description: 'Live training sessions, certificates, materials' },
    { label: 'Feature Suggestion', description: 'Propose new capabilities or integrations' },
    { label: 'General Inquiry', description: 'General questions or advisory guidance' }
];
export default function CreateFeedbackModal({ isOpen, onClose, onCreated, defaultRole }) {
    const { user } = useAuth();
    const { activeSme } = useApp();
    // Role resolution
    const userEffectiveRole = defaultRole ||
        (user?.role === 'FINANCIAL_INSTITUTION' ? 'FINANCIAL_INSTITUTION' : 'BUSINESS');
    const [role, setRole] = useState(userEffectiveRole);
    const [subject, setSubject] = useState('');
    const [category, setCategory] = useState('Credit & Financing');
    const [priority, setPriority] = useState('Medium');
    const [message, setMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    if (!isOpen)
        return null;
    // Derive sender details
    const isBusiness = role === 'BUSINESS';
    const senderOrgName = isBusiness
        ? (activeSme?.name || user?.business?.businessName || 'Business Entity')
        : (user?.financialInstitution?.institutionName || 'Financial Institution');
    const senderName = isBusiness
        ? (user?.business?.ownerName || activeSme?.ownerName || user?.name || 'Business Owner')
        : (user?.financialInstitution?.representativeName || user?.name || 'Institutional Officer');
    const senderEmail = user?.email || (isBusiness ? 'business@elevata.rw' : 'institution@elevata.rw');
    const senderSector = isBusiness
        ? (activeSme?.sector || user?.business?.businessType || 'General SME')
        : (user?.financialInstitution?.category || 'Financial Services');
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!subject.trim()) {
            setError('Please provide a subject title for your feedback.');
            return;
        }
        if (!message.trim()) {
            setError('Please type your message or inquiry for the Administrator.');
            return;
        }
        setIsSubmitting(true);
        setError(null);
        try {
            const newTicket = await feedbackService.createTicket({
                subject: subject.trim(),
                category,
                priority,
                senderId: user?.id || (isBusiness ? 'sme-user' : 'fi-user'),
                senderName,
                senderEmail,
                senderPhone: user?.phone || '',
                senderRole: role,
                organizationName: senderOrgName,
                organizationSector: senderSector,
                initialMessage: message.trim()
            });
            onCreated(newTicket);
            onClose();
        }
        catch (err) {
            setError(err?.message || 'Failed to submit feedback. Please try again.');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    return (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200", children: _jsxs("div", { className: "w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]", onClick: (e) => e.stopPropagation(), children: [_jsxs("div", { className: "px-5 py-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center gap-2.5", children: [_jsx("div", { className: "w-9 h-9 rounded-xl bg-brand/20 border border-sky-400/30 flex items-center justify-center text-sky-400", children: _jsx(Sparkles, { className: "w-5 h-5" }) }), _jsxs("div", { children: [_jsx("h3", { className: "text-sm sm:text-base font-bold text-white font-heading", children: "Submit Feedback / Inquiry to Admin" }), _jsx("p", { className: "text-xs text-slate-300", children: "Direct 2-way verified support chat with Elevata Platform Management" })] })] }), _jsx("button", { type: "button", onClick: onClose, className: "p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50 transition cursor-pointer", children: _jsx(X, { className: "w-5 h-5" }) })] }), _jsxs("form", { onSubmit: handleSubmit, className: "p-5 overflow-y-auto space-y-4 text-xs", children: [error && (_jsxs("div", { className: "p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-center gap-2 text-xs", children: [_jsx(AlertCircle, { className: "w-4 h-4 shrink-0 text-rose-500" }), _jsx("span", { children: error })] })), _jsxs("div", { className: "p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2", children: [_jsxs("div", { children: [_jsx("span", { className: "text-xs text-slate-400 font-bold uppercase tracking-wider block", children: "Submitting Entity" }), _jsxs("div", { className: "flex items-center gap-2 mt-0.5", children: [isBusiness ? (_jsx(Building2, { className: "w-4 h-4 text-teal-600" })) : (_jsx(Landmark, { className: "w-4 h-4 text-brand" })), _jsx("strong", { className: "text-slate-800 text-xs", children: senderOrgName }), _jsxs("span", { className: "text-xs text-slate-500 font-mono", children: ["(", senderName, ")"] })] })] }), _jsxs("div", { className: "flex items-center bg-slate-200 p-0.5 rounded-lg shrink-0", children: [_jsx("button", { type: "button", onClick: () => setRole('BUSINESS'), className: `px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer ${role === 'BUSINESS'
                                                ? 'bg-white text-slate-900 shadow-sm'
                                                : 'text-slate-600 hover:text-slate-900'}`, children: "SME Business" }), _jsx("button", { type: "button", onClick: () => setRole('FINANCIAL_INSTITUTION'), className: `px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer ${role === 'FINANCIAL_INSTITUTION'
                                                ? 'bg-white text-slate-900 shadow-sm'
                                                : 'text-slate-600 hover:text-slate-900'}`, children: "Bank / FI" })] })] }), _jsxs("div", { children: [_jsxs("label", { className: "accounting-label font-bold text-slate-700 mb-1 block", children: ["Feedback Subject / Issue Title ", _jsx("span", { className: "text-rose-500", children: "*" })] }), _jsx("input", { type: "text", required: true, value: subject, onChange: (e) => setSubject(e.target.value), placeholder: "e.g. Request for enhanced credit ceiling, API integration question, etc.", className: "w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-brand/30 focus:border-brand focus:outline-none placeholder:text-slate-400" })] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3", children: [_jsxs("div", { children: [_jsx("label", { className: "accounting-label font-bold text-slate-700 mb-1 block", children: "Category" }), _jsx("select", { value: category, onChange: (e) => setCategory(e.target.value), className: "accounting-select w-full", children: CATEGORIES.map((c) => (_jsx("option", { value: c.label, children: c.label }, c.label))) })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label font-bold text-slate-700 mb-1 block", children: "Priority" }), _jsxs("select", { value: priority, onChange: (e) => setPriority(e.target.value), className: "accounting-select w-full", children: [_jsx("option", { value: "Low", children: "Low - General Suggestion" }), _jsx("option", { value: "Medium", children: "Medium - Standard Request" }), _jsx("option", { value: "High", children: "High - Impairing Daily Operations" }), _jsx("option", { value: "Urgent", children: "Urgent - Critical Transaction / Underwriting" })] })] })] }), _jsxs("div", { children: [_jsxs("label", { className: "accounting-label font-bold text-slate-700 mb-1 block", children: ["Detailed Message / Inquiry ", _jsx("span", { className: "text-rose-500", children: "*" })] }), _jsx("textarea", { required: true, rows: 4, value: message, onChange: (e) => setMessage(e.target.value), placeholder: "Provide complete context, affected loan application ID, specific transaction, or suggested feature enhancement...", className: "w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-brand/30 focus:border-brand focus:outline-none placeholder:text-slate-400 leading-relaxed" })] }), _jsxs("div", { className: "p-3 bg-sky-50/70 border border-sky-200/80 rounded-xl flex items-start gap-2.5 text-slate-600", children: [_jsx(ShieldCheck, { className: "w-4 h-4 text-brand shrink-0 mt-0.5" }), _jsxs("p", { className: "text-xs leading-relaxed", children: ["Elevata Platform Administrators review and respond to institutional and SME tickets within", ' ', _jsx("strong", { className: "text-slate-800", children: "2 hours" }), ". All chat messages are logged securely to your business compliance record."] })] }), _jsxs("div", { className: "flex items-center justify-end gap-2.5 pt-3 border-t border-slate-150", children: [_jsx("button", { type: "button", onClick: onClose, className: "accounting-btn-secondary", children: "Cancel" }), _jsxs("button", { type: "submit", disabled: isSubmitting, className: "px-4 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50", children: [_jsx(Send, { className: "w-3.5 h-3.5" }), _jsx("span", { children: isSubmitting ? 'Submitting...' : 'Send to Admin' })] })] })] })] }) }));
}
