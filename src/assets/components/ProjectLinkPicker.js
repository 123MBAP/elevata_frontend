import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { formatRWF } from '../../lib/mockData';
/**
 * "Link to a project" tick box for purchases and expenses. Only unfinished projects are
 * offered; the milestone is optional. Renders nothing when there is no open project.
 */
export default function ProjectLinkPicker({ projects, value, onChange, subject }) {
    if (projects.length === 0)
        return null;
    const project = value ? projects.find((p) => p.id === value.projectId) : undefined;
    const openMilestones = project ? project.milestones.filter((m) => m.status !== 'Completed') : [];
    return (_jsxs("div", { className: "mt-2 border border-line bg-surface px-3 py-2.5", children: [_jsxs("label", { className: "flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink", children: [_jsx("input", { type: "checkbox", checked: Boolean(value), onChange: (e) => onChange(e.target.checked ? { projectId: projects[0].id } : null) }), "Link ", subject, " to a project"] }), value && (_jsxs("div", { className: "mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Project" }), _jsx("select", { value: value.projectId, onChange: (e) => onChange({ projectId: e.target.value }), className: "accounting-select w-full", children: projects.map((p) => (_jsxs("option", { value: p.id, children: [p.name, " \u2014 ", p.clientName] }, p.id))) })] }), _jsxs("div", { children: [_jsx("label", { className: "accounting-label", children: "Milestone (optional)" }), _jsxs("select", { value: value.milestoneId || '', onChange: (e) => onChange({ projectId: value.projectId, milestoneId: e.target.value || undefined }), className: "accounting-select w-full", disabled: openMilestones.length === 0, children: [_jsx("option", { value: "", children: openMilestones.length ? '— Whole project —' : 'No open milestones' }), openMilestones.map((m) => (_jsxs("option", { value: m.id, children: [m.title, m.amount ? ` (${formatRWF(m.amount)})` : ''] }, m.id)))] })] }), project && (_jsxs("p", { className: "text-xs text-slate-500 sm:col-span-2", children: ["Counted as a cost of \u201C", project.name, "\u201D. Costs so far ", formatRWF(project.totalCosts), "; received from the client ", formatRWF(project.received), "."] }))] }))] }));
}
