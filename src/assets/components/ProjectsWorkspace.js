import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Fragment, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { formatRWF } from '../../lib/mockData';
import { toLocalInputDate } from '../../lib/ledgerClassification';
import { PAYMENT_STATUS_STYLE, projectsApi } from '../../lib/projectsApi';
const PAYMENT_METHODS = ['Cash', 'Mobile Money', 'Bank Transfer', 'Cheque'];
const PROJECT_STATUSES = ['Active', 'On Hold', 'Completed', 'Cancelled'];
const MILESTONE_STATUSES = ['Planned', 'In Progress', 'Completed'];
const fmtDate = (value) => value ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const inputDate = (value) => (value ? toLocalInputDate(new Date(value)) : '');
const num = (value) => (value.trim() === '' ? undefined : Number(value));
/** What the payment status will be once `amount` more is received. */
const statusAfter = (value, received) => {
    if (value <= 0)
        return received > 0 ? 'Fully paid' : 'Not applicable';
    if (received <= 0)
        return 'Not paid';
    return received >= value - 0.5 ? 'Fully paid' : 'Partially paid';
};
function StatusPill({ status }) {
    return _jsx("span", { className: `inline-flex items-center border px-2 py-0.5 text-xs font-semibold ${PAYMENT_STATUS_STYLE[status]}`, children: status });
}
const errorText = (err, fallback) => (err instanceof Error && err.message ? err.message : fallback);
export default function ProjectsWorkspace({ projects, loading, loadError, upsert, drop, showToast, showError, onMoneyChanged }) {
    const [filter, setFilter] = useState('open');
    const [creating, setCreating] = useState(false);
    const [expandedId, setExpandedId] = useState(null);
    const visible = projects.filter((p) => (filter === 'all' ? true : filter === 'open' ? p.isOpen : !p.isOpen));
    return (_jsxs("div", { className: "space-y-4 pt-3", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [_jsx("div", { className: "flex items-center gap-1", children: ['open', 'closed', 'all'].map((f) => (_jsx("button", { type: "button", onClick: () => setFilter(f), className: `cell-btn ${filter === f ? 'cell-btn-primary' : ''}`, children: f === 'open' ? `In progress (${projects.filter((p) => p.isOpen).length})` : f === 'closed' ? 'Completed / cancelled' : 'All' }, f))) }), !creating && (_jsxs("button", { type: "button", onClick: () => setCreating(true), className: "accounting-btn-primary", children: [_jsx(Plus, { className: "h-4 w-4" }), _jsx("span", { children: "New project" })] }))] }), creating && (_jsx(NewProjectForm, { onCancel: () => setCreating(false), onCreated: async (project) => {
                    upsert(project);
                    setCreating(false);
                    setExpandedId(project.id);
                    showToast(`Project "${project.name}" created.`);
                    if (project.received > 0)
                        await onMoneyChanged();
                }, showError: showError })), loadError && _jsx("div", { className: "border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800", children: loadError }), loading && projects.length === 0 && _jsx("p", { className: "text-sm text-slate-500", children: "Loading projects\u2026" }), !loading && visible.length === 0 && !creating && (_jsx("div", { className: "border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500", children: filter === 'open'
                    ? 'No project in progress. Create one when you receive work from a client: total amount, client, dates and any advance paid.'
                    : 'Nothing here yet.' })), _jsx("div", { className: "space-y-3", children: visible.map((project) => (_jsx(ProjectCard, { project: project, expanded: expandedId === project.id, onToggle: () => setExpandedId(expandedId === project.id ? null : project.id), upsert: upsert, drop: drop, showToast: showToast, showError: showError, onMoneyChanged: onMoneyChanged }, project.id))) })] }));
}
/* ------------------------------------------------------------------ */
/* New project                                                         */
/* ------------------------------------------------------------------ */
function NewProjectForm({ onCancel, onCreated, showError }) {
    const [name, setName] = useState('');
    const [contractValue, setContractValue] = useState('');
    const [startDate, setStartDate] = useState(() => toLocalInputDate());
    const [expectedEndDate, setExpectedEndDate] = useState('');
    const [notes, setNotes] = useState('');
    const [clientName, setClientName] = useState('');
    const [clientPhone, setClientPhone] = useState('');
    const [clientEmail, setClientEmail] = useState('');
    const [clientTin, setClientTin] = useState('');
    const [clientAddress, setClientAddress] = useState('');
    const [hasAdvance, setHasAdvance] = useState(false);
    const [advanceAmount, setAdvanceAmount] = useState('');
    const [advanceMethod, setAdvanceMethod] = useState('Bank Transfer');
    const [advanceDate, setAdvanceDate] = useState(() => toLocalInputDate());
    const [advanceRef, setAdvanceRef] = useState('');
    const [milestones, setMilestones] = useState([]);
    const [saving, setSaving] = useState(false);
    const value = Number(contractValue) || 0;
    const advance = hasAdvance ? Number(advanceAmount) || 0 : 0;
    const status = statusAfter(value, advance);
    const submit = async (e) => {
        e.preventDefault();
        if (!name.trim() || !clientName.trim())
            return showError('Enter the project name and the client name.');
        if (expectedEndDate && expectedEndDate < startDate)
            return showError('The expected end date is before the start date.');
        if (value > 0 && advance > value)
            return showError('The advance is more than the total project amount.');
        try {
            setSaving(true);
            const project = await projectsApi.create({
                name: name.trim(),
                clientName: clientName.trim(),
                clientPhone: clientPhone.trim() || undefined,
                clientEmail: clientEmail.trim() || undefined,
                clientTin: clientTin.trim() || undefined,
                clientAddress: clientAddress.trim() || undefined,
                contractValue: value,
                startDate,
                expectedEndDate: expectedEndDate || undefined,
                notes: notes.trim() || undefined,
                advance: advance > 0 ? { amount: advance, paymentMethod: advanceMethod, date: advanceDate, reference: advanceRef.trim() || undefined } : undefined,
                milestones: milestones
                    .filter((m) => m.title.trim())
                    .map((m) => ({ title: m.title.trim(), amount: num(m.amount), dueDate: m.dueDate || undefined }))
            });
            await onCreated(project);
        }
        catch (err) {
            showError(errorText(err, 'Could not create the project. Nothing was saved.'));
        }
        finally {
            setSaving(false);
        }
    };
    return (_jsxs("form", { onSubmit: submit, className: "space-y-4 border border-brand-strong bg-white p-3", children: [_jsxs("div", { className: "ebm-form", "data-title": "Project", children: [_jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Project name ", _jsx("span", { className: "text-rose-600", children: "*" })] }), _jsx("input", { value: name, onChange: (e) => setName(e.target.value), className: "accounting-input w-full", placeholder: "e.g. Gacuriro residential house", required: true })] }), _jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Total project amount (RWF) ", _jsx("span", { className: "text-rose-600", children: "*" })] }), _jsx("input", { type: "number", min: 0, value: contractValue, onChange: (e) => setContractValue(e.target.value), className: "accounting-input w-full", placeholder: "Agreed with the client", required: true })] }), _jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Start date ", _jsx("span", { className: "text-rose-600", children: "*" })] }), _jsx("input", { type: "date", value: startDate, onChange: (e) => setStartDate(e.target.value), className: "accounting-input w-full", required: true })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Expected end date" }), _jsx("input", { type: "date", value: expectedEndDate, min: startDate, onChange: (e) => setExpectedEndDate(e.target.value), className: "accounting-input w-full" })] }), _jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "accounting-label", children: "Scope / notes" }), _jsx("input", { value: notes, onChange: (e) => setNotes(e.target.value), className: "accounting-input w-full", placeholder: "What was agreed" })] })] }), _jsxs("div", { className: "ebm-form", "data-title": "Client details", children: [_jsxs("div", { children: [_jsxs("label", { className: "accounting-label", children: ["Client name ", _jsx("span", { className: "text-rose-600", children: "*" })] }), _jsx("input", { value: clientName, onChange: (e) => setClientName(e.target.value), className: "accounting-input w-full", placeholder: "Person or company", required: true })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Phone" }), _jsx("input", { value: clientPhone, onChange: (e) => setClientPhone(e.target.value), className: "accounting-input w-full", placeholder: "07\u2026" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Email" }), _jsx("input", { type: "email", value: clientEmail, onChange: (e) => setClientEmail(e.target.value), className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "TIN" }), _jsx("input", { value: clientTin, onChange: (e) => setClientTin(e.target.value), className: "accounting-input w-full" })] }), _jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "accounting-label", children: "Address / location" }), _jsx("input", { value: clientAddress, onChange: (e) => setClientAddress(e.target.value), className: "accounting-input w-full" })] })] }), _jsxs("div", { className: "ebm-form", "data-title": "Advance (upfront payment)", children: [_jsxs("label", { className: "flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink sm:col-span-3", children: [_jsx("input", { type: "checkbox", checked: hasAdvance, onChange: (e) => setHasAdvance(e.target.checked) }), "The client has paid an advance"] }), hasAdvance && (_jsxs(_Fragment, { children: [_jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Advance amount (RWF)" }), _jsx("input", { type: "number", min: 1, max: value || undefined, value: advanceAmount, onChange: (e) => setAdvanceAmount(e.target.value), className: "accounting-input w-full", required: true })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Received by" }), _jsx("select", { value: advanceMethod, onChange: (e) => setAdvanceMethod(e.target.value), className: "accounting-select w-full", children: PAYMENT_METHODS.map((m) => _jsx("option", { value: m, children: m }, m)) })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Date received" }), _jsx("input", { type: "date", value: advanceDate, onChange: (e) => setAdvanceDate(e.target.value), className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Reference (optional)" }), _jsx("input", { value: advanceRef, onChange: (e) => setAdvanceRef(e.target.value), className: "accounting-input w-full", placeholder: "Receipt / transfer no." })] })] }))] }), _jsx("div", { className: "ebm-form", "data-title": "Milestones (optional \u2014 you can add more later)", children: _jsxs("div", { className: "space-y-2 sm:col-span-3", children: [milestones.map((m, i) => (_jsxs("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]", children: [_jsx("input", { value: m.title, onChange: (e) => setMilestones(milestones.map((x, j) => (j === i ? { ...x, title: e.target.value } : x))), className: "accounting-input", placeholder: "e.g. Foundation" }), _jsx("input", { type: "number", min: 0, value: m.amount, onChange: (e) => setMilestones(milestones.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x))), className: "accounting-input", placeholder: "Amount (optional)" }), _jsx("input", { type: "date", value: m.dueDate, onChange: (e) => setMilestones(milestones.map((x, j) => (j === i ? { ...x, dueDate: e.target.value } : x))), className: "accounting-input" }), _jsx("button", { type: "button", onClick: () => setMilestones(milestones.filter((_, j) => j !== i)), className: "cell-btn", title: "Remove", children: _jsx(X, { className: "h-3.5 w-3.5" }) })] }, i))), _jsx("button", { type: "button", onClick: () => setMilestones([...milestones, { title: '', amount: '', dueDate: '' }]), className: "text-xs font-semibold text-info hover:text-info-hover", children: "+ Add milestone" })] }) }), _jsxs("div", { className: "ebm-totalbar flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-3 text-sm", children: [_jsxs("span", { children: ["Total ", _jsx("strong", { className: "font-mono", children: formatRWF(value) })] }), _jsxs("span", { children: ["Paid ", _jsx("strong", { className: "font-mono", children: formatRWF(advance) })] }), _jsxs("span", { children: ["Balance ", _jsx("strong", { className: "font-mono", children: formatRWF(Math.max(0, value - advance)) })] }), _jsx(StatusPill, { status: status })] }), _jsxs("div", { className: "flex items-center gap-2 self-end sm:self-auto", children: [_jsxs("button", { type: "submit", disabled: saving, className: "accounting-btn-primary", children: [_jsx(Check, { className: "h-4 w-4" }), _jsx("span", { children: saving ? 'Saving…' : 'Create project' })] }), _jsx("button", { type: "button", onClick: onCancel, className: "accounting-btn-secondary", children: "Cancel" })] })] })] }));
}
function ProjectCard({ project: p, expanded, onToggle, upsert, drop, showToast, showError, onMoneyChanged }) {
    const overdue = p.isOpen && p.expectedEndDate && new Date(p.expectedEndDate) < new Date();
    const run = async (action, success, moneyChanged = false) => {
        try {
            const result = await action();
            if (result)
                upsert(result);
            showToast(success);
            if (moneyChanged)
                await onMoneyChanged();
            return true;
        }
        catch (err) {
            showError(errorText(err, 'Could not save the change.'));
            return false;
        }
    };
    return (_jsxs("div", { className: "border border-line bg-white", children: [_jsxs("button", { type: "button", onClick: onToggle, className: "flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3 text-left hover:bg-surface", children: [expanded ? _jsx(ChevronDown, { className: "h-4 w-4 shrink-0" }) : _jsx(ChevronRight, { className: "h-4 w-4 shrink-0" }), _jsxs("div", { className: "min-w-[12rem] flex-1", children: [_jsx("div", { className: "font-semibold text-ink", children: p.name }), _jsxs("div", { className: "text-xs text-slate-500", children: [p.clientName, " \u00B7 ", fmtDate(p.startDate), " \u2192 ", fmtDate(p.expectedEndDate), overdue && _jsx("span", { className: "ml-1 font-semibold text-rose-700", children: "(past expected end)" })] })] }), _jsxs("div", { className: "text-xs text-slate-500", children: ["Milestones ", _jsxs("strong", { className: "text-ink", children: [p.milestonesDone, "/", p.milestonesTotal] })] }), _jsxs("div", { className: "text-right text-xs", children: [_jsxs("div", { children: [_jsx("span", { className: "text-slate-500", children: "Received" }), " ", _jsx("strong", { className: "font-mono", children: formatRWF(p.received) }), " ", _jsx("span", { className: "text-slate-500", children: "of" }), " ", _jsx("strong", { className: "font-mono", children: formatRWF(p.contractValue) })] }), _jsx("div", { className: "mt-1 h-1.5 w-40 bg-slate-200", children: _jsx("div", { className: "h-full bg-emerald-600", style: { width: `${p.paidPercent ?? 0}%` } }) })] }), _jsx(StatusPill, { status: p.paymentStatus }), _jsx("span", { className: "border border-line px-2 py-0.5 text-xs font-semibold", children: p.status })] }), expanded && (_jsxs("div", { className: "space-y-4 border-t border-line px-3 py-3", children: [_jsx(ProjectFacts, { project: p, onSave: (input, msg) => run(() => projectsApi.update(p.id, input), msg) }), _jsx(MilestonesSection, { project: p, run: run }), _jsx(PaymentsSection, { project: p, run: run }), _jsx(CostsSection, { project: p }), _jsx("div", { className: "flex justify-end", children: _jsxs("button", { type: "button", className: "cell-btn text-rose-700", onClick: async () => {
                                if (!window.confirm(`Delete project "${p.name}"? Its payments and costs stay in your books, without the project link.`))
                                    return;
                                if (await run(() => projectsApi.remove(p.id), `Project "${p.name}" deleted.`, true))
                                    drop(p.id);
                            }, children: [_jsx(Trash2, { className: "h-3.5 w-3.5" }), " Delete project"] }) })] }))] }));
}
function ProjectFacts({ project: p, onSave }) {
    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState({
        contractValue: String(p.contractValue),
        expectedEndDate: inputDate(p.expectedEndDate),
        clientName: p.clientName,
        clientPhone: p.clientPhone || '',
        clientEmail: p.clientEmail || '',
        clientTin: p.clientTin || '',
        clientAddress: p.clientAddress || ''
    });
    const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
    const changeStatus = async (status) => {
        if (status === 'Completed' && p.balance > 0 && !window.confirm(`The client still owes ${formatRWF(p.balance)}. Mark the work as completed anyway? You can still record payments after.`))
            return;
        await onSave({ status }, `Project marked ${status.toLowerCase()}.`);
    };
    return (_jsx("div", { className: "ebm-form", "data-title": "Project & client", children: !editing ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "text-sm", children: [_jsx("div", { className: "accounting-label", children: "Client" }), _jsx("div", { className: "font-semibold", children: p.clientName }), _jsx("div", { className: "text-xs text-slate-500", children: [p.clientPhone, p.clientEmail, p.clientTin && `TIN ${p.clientTin}`, p.clientAddress].filter(Boolean).join(' · ') || 'No contact details' })] }), _jsxs("div", { className: "text-sm", children: [_jsx("div", { className: "accounting-label", children: "Dates" }), _jsxs("div", { children: ["Started ", fmtDate(p.startDate)] }), _jsxs("div", { className: "text-xs text-slate-500", children: ["Expected end ", fmtDate(p.expectedEndDate), p.completedAt ? ` · Completed ${fmtDate(p.completedAt)}` : ''] })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Project status" }), _jsx("select", { value: p.status, onChange: (e) => changeStatus(e.target.value), className: "accounting-select w-full", children: PROJECT_STATUSES.map((s) => _jsx("option", { value: s, children: s }, s)) })] }), p.notes && _jsx("p", { className: "text-xs text-slate-600 sm:col-span-3", children: p.notes }), _jsx("div", { className: "sm:col-span-3", children: _jsx("button", { type: "button", onClick: () => setEditing(true), className: "text-xs font-semibold text-info hover:text-info-hover", children: "Update amount, end date or client details" }) })] })) : (_jsxs(_Fragment, { children: [_jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Total project amount" }), _jsx("input", { type: "number", min: 0, value: form.contractValue, onChange: set('contractValue'), className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Expected end date" }), _jsx("input", { type: "date", value: form.expectedEndDate, onChange: set('expectedEndDate'), className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Client name" }), _jsx("input", { value: form.clientName, onChange: set('clientName'), className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Phone" }), _jsx("input", { value: form.clientPhone, onChange: set('clientPhone'), className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Email" }), _jsx("input", { value: form.clientEmail, onChange: set('clientEmail'), className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "TIN" }), _jsx("input", { value: form.clientTin, onChange: set('clientTin'), className: "accounting-input w-full" })] }), _jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "accounting-label", children: "Address" }), _jsx("input", { value: form.clientAddress, onChange: set('clientAddress'), className: "accounting-input w-full" })] }), _jsxs("div", { className: "flex items-end gap-2", children: [_jsxs("button", { type: "button", className: "accounting-btn-primary", onClick: async () => {
                                const ok = await onSave({
                                    contractValue: Number(form.contractValue) || 0,
                                    expectedEndDate: form.expectedEndDate || undefined,
                                    clientName: form.clientName,
                                    clientPhone: form.clientPhone,
                                    clientEmail: form.clientEmail,
                                    clientTin: form.clientTin,
                                    clientAddress: form.clientAddress
                                }, 'Project updated.');
                                if (ok)
                                    setEditing(false);
                            }, children: [_jsx(Check, { className: "h-4 w-4" }), " ", _jsx("span", { children: "Save" })] }), _jsx("button", { type: "button", onClick: () => setEditing(false), className: "accounting-btn-secondary", children: "Cancel" })] })] })) }));
}
function MilestonesSection({ project: p, run }) {
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [dueDate, setDueDate] = useState('');
    const add = async (e) => {
        e.preventDefault();
        if (!title.trim())
            return;
        const ok = await run(() => projectsApi.addMilestone(p.id, { title: title.trim(), amount: num(amount) ?? null, dueDate: dueDate || null }), `Milestone "${title.trim()}" added.`);
        if (ok) {
            setTitle('');
            setAmount('');
            setDueDate('');
        }
    };
    return (_jsxs("div", { className: "ebm-items", children: [_jsx("div", { className: "accounting-label font-bold text-slate-800", children: "Milestones" }), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "text-left text-xs text-slate-500", children: [_jsx("th", { className: "py-1 pr-2", children: "Milestone" }), _jsx("th", { className: "pr-2", children: "Due" }), _jsx("th", { className: "pr-2", children: "Recorded" }), _jsx("th", { className: "pr-2 text-right", children: "Amount" }), _jsx("th", { className: "pr-2 text-right", children: "Received" }), _jsx("th", { className: "pr-2", children: "Payment" }), _jsx("th", { className: "pr-2", children: "Progress" }), _jsx("th", {})] }) }), _jsxs("tbody", { children: [p.milestones.length === 0 && (_jsx("tr", { children: _jsx("td", { colSpan: 8, className: "py-2 text-xs text-slate-500", children: "No milestones yet. Add one each time a stage of the work is planned or done." }) })), p.milestones.map((m) => (_jsxs("tr", { className: "border-t border-line", children: [_jsx("td", { className: "py-1.5 pr-2 font-semibold", children: m.title }), _jsx("td", { className: "pr-2", children: fmtDate(m.dueDate) }), _jsxs("td", { className: "pr-2 text-xs text-slate-500", children: [fmtDate(m.recordedAt), m.completedAt ? ` · done ${fmtDate(m.completedAt)}` : ''] }), _jsx("td", { className: "pr-2 text-right font-mono", children: m.amount ? formatRWF(m.amount) : '—' }), _jsx("td", { className: "pr-2 text-right font-mono", children: formatRWF(m.received) }), _jsx("td", { className: "pr-2", children: _jsx(StatusPill, { status: m.paymentStatus }) }), _jsx("td", { className: "pr-2", children: _jsx("select", { value: m.status, onChange: (e) => run(() => projectsApi.updateMilestone(p.id, m.id, { status: e.target.value }), `"${m.title}" marked ${e.target.value.toLowerCase()}.`), className: "accounting-select", children: MILESTONE_STATUSES.map((s) => _jsx("option", { value: s, children: s }, s)) }) }), _jsx("td", { children: _jsx("button", { type: "button", className: "cell-btn", title: "Delete milestone", onClick: () => window.confirm(`Delete milestone "${m.title}"?`) && run(() => projectsApi.removeMilestone(p.id, m.id), 'Milestone deleted.'), children: _jsx(Trash2, { className: "h-3.5 w-3.5" }) }) })] }, m.id)))] })] }) }), p.isOpen && (_jsxs("form", { onSubmit: add, className: "mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]", children: [_jsx("input", { value: title, onChange: (e) => setTitle(e.target.value), className: "accounting-input", placeholder: "New milestone, e.g. Roofing" }), _jsx("input", { type: "number", min: 0, value: amount, onChange: (e) => setAmount(e.target.value), className: "accounting-input", placeholder: "Amount (optional)" }), _jsx("input", { type: "date", value: dueDate, onChange: (e) => setDueDate(e.target.value), className: "accounting-input", title: "Due date" }), _jsxs("button", { type: "submit", className: "accounting-btn-secondary", children: [_jsx(Plus, { className: "h-4 w-4" }), " Add"] })] }))] }));
}
function PaymentsSection({ project: p, run }) {
    const [amount, setAmount] = useState('');
    const [kind, setKind] = useState(p.received > 0 ? 'Installment' : 'Advance');
    const [method, setMethod] = useState('Bank Transfer');
    const [date, setDate] = useState(() => toLocalInputDate());
    const [milestoneId, setMilestoneId] = useState('');
    const [reference, setReference] = useState('');
    const value = Number(amount) || 0;
    const after = statusAfter(p.contractValue, p.received + value);
    const record = async (e) => {
        e.preventDefault();
        if (value <= 0)
            return;
        const ok = await run(() => projectsApi.recordPayment(p.id, { amount: value, kind, paymentMethod: method, date, milestoneId: milestoneId || undefined, reference: reference.trim() || undefined }), `${kind} of ${formatRWF(value)} recorded.`, true);
        if (ok) {
            setAmount('');
            setReference('');
            setMilestoneId('');
            setKind('Installment');
        }
    };
    const milestoneName = (id) => p.milestones.find((m) => m.id === id)?.title;
    return (_jsxs("div", { className: "ebm-items", children: [_jsx("div", { className: "accounting-label font-bold text-slate-800", children: "Payments from the client" }), _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "text-left text-xs text-slate-500", children: [_jsx("th", { className: "py-1 pr-2", children: "Date" }), _jsx("th", { className: "pr-2", children: "Type" }), _jsx("th", { className: "pr-2", children: "Milestone" }), _jsx("th", { className: "pr-2", children: "Method" }), _jsx("th", { className: "pr-2", children: "Reference" }), _jsx("th", { className: "text-right", children: "Amount" })] }) }), _jsxs("tbody", { children: [p.payments.length === 0 && _jsx("tr", { children: _jsx("td", { colSpan: 6, className: "py-2 text-xs text-slate-500", children: "No payment received yet." }) }), p.payments.map((pay) => (_jsxs("tr", { className: "border-t border-line", children: [_jsx("td", { className: "py-1.5 pr-2", children: fmtDate(pay.occurredAt) }), _jsx("td", { className: "pr-2", children: pay.kind }), _jsx("td", { className: "pr-2", children: milestoneName(pay.milestoneId) || '—' }), _jsx("td", { className: "pr-2", children: pay.paymentMethod || '—' }), _jsx("td", { className: "pr-2 text-xs", children: pay.reference || '—' }), _jsx("td", { className: "text-right font-mono", children: formatRWF(pay.amount) })] }, pay.id))), _jsxs("tr", { className: "border-t border-line font-semibold", children: [_jsxs("td", { colSpan: 5, className: "py-1.5", children: ["Received ", formatRWF(p.received), " \u00B7 Balance ", formatRWF(p.balance)] }), _jsx("td", { className: "text-right", children: _jsx(StatusPill, { status: p.paymentStatus }) })] })] })] }), p.status !== 'Cancelled' && (p.balance > 0 || p.contractValue === 0) && (_jsxs("form", { onSubmit: record, className: "mt-3 space-y-2", children: [_jsxs("div", { className: "ebm-form", "data-title": "Record a payment", children: [_jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Amount (RWF)" }), _jsx("input", { type: "number", min: 1, max: p.contractValue > 0 ? p.balance : undefined, value: amount, onChange: (e) => setAmount(e.target.value), className: "accounting-input w-full", required: true })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Type" }), _jsxs("select", { value: kind, onChange: (e) => setKind(e.target.value), className: "accounting-select w-full", children: [_jsx("option", { value: "Advance", children: "Advance (upfront)" }), _jsx("option", { value: "Installment", children: "Installment" }), _jsx("option", { value: "Final payment", children: "Final payment" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "For milestone (optional)" }), _jsxs("select", { value: milestoneId, onChange: (e) => setMilestoneId(e.target.value), className: "accounting-select w-full", children: [_jsx("option", { value: "", children: "\u2014 Whole project \u2014" }), p.milestones.filter((m) => m.paymentStatus !== 'Fully paid').map((m) => (_jsxs("option", { value: m.id, children: [m.title, m.amount ? ` (${formatRWF(m.balance)} left)` : ''] }, m.id)))] })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Received by" }), _jsx("select", { value: method, onChange: (e) => setMethod(e.target.value), className: "accounting-select w-full", children: PAYMENT_METHODS.map((m) => _jsx("option", { value: m, children: m }, m)) })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Date received" }), _jsx("input", { type: "date", value: date, onChange: (e) => setDate(e.target.value), className: "accounting-input w-full" })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Reference (optional)" }), _jsx("input", { value: reference, onChange: (e) => setReference(e.target.value), className: "accounting-input w-full", placeholder: "Receipt / transfer no." })] })] }), _jsxs("div", { className: "ebm-totalbar flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { className: "flex items-center gap-2 text-sm", children: ["After this payment: balance ", _jsx("strong", { className: "font-mono", children: formatRWF(Math.max(0, p.contractValue - p.received - value)) }), _jsx(StatusPill, { status: after })] }), _jsxs("button", { type: "submit", className: "accounting-btn-primary self-end sm:self-auto", children: [_jsx(Check, { className: "h-4 w-4" }), " ", _jsx("span", { children: "Record payment" })] })] })] }))] }));
}
function CostsSection({ project: p }) {
    const milestoneName = (id) => p.milestones.find((m) => m.id === id)?.title;
    return (_jsxs("div", { className: "ebm-items", children: [_jsx("div", { className: "accounting-label font-bold text-slate-800", children: "Costs linked to this project" }), p.costs.length === 0 ? (_jsx("p", { className: "text-xs text-slate-500", children: "None yet. When you record a purchase (e.g. raw materials) or an expense, tick \u201CLink to a project\u201D to count it here." })) : (_jsx("table", { className: "w-full text-sm", children: _jsx("tbody", { children: p.costs.map((c) => (_jsx(Fragment, { children: _jsxs("tr", { className: "border-t border-line", children: [_jsx("td", { className: "py-1.5 pr-2", children: fmtDate(c.date) }), _jsx("td", { className: "pr-2", children: c.label }), _jsx("td", { className: "pr-2 text-xs text-slate-500", children: milestoneName(c.milestoneId) || '' }), _jsx("td", { className: "text-right font-mono", children: formatRWF(c.amount) })] }) }, `${c.source}-${c.id}`))) }) })), _jsxs("div", { className: "mt-2 flex flex-wrap justify-end gap-4 border-t border-line pt-2 text-sm", children: [_jsxs("span", { children: ["Materials ", formatRWF(p.materialCosts)] }), _jsxs("span", { children: ["Other costs ", formatRWF(p.otherCosts)] }), _jsxs("span", { children: ["Received ", formatRWF(p.received)] }), _jsxs("strong", { className: p.profit < 0 ? 'text-rose-700' : 'text-emerald-700', children: ["Profit so far ", formatRWF(p.profit)] })] })] }));
}
