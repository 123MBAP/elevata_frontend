import { Fragment, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { formatRWF } from '../../lib/mockData';
import { toLocalInputDate } from '../../lib/ledgerClassification';
import {
  PAYMENT_STATUS_STYLE,
  projectsApi,
  type MilestoneStatus,
  type PaymentKind,
  type PaymentStatus,
  type Project,
  type ProjectStatus
} from '../../lib/projectsApi';

const PAYMENT_METHODS = ['Cash', 'Mobile Money', 'Bank Transfer', 'Cheque'];
const PROJECT_STATUSES: ProjectStatus[] = ['Active', 'On Hold', 'Completed', 'Cancelled'];
const MILESTONE_STATUSES: MilestoneStatus[] = ['Planned', 'In Progress', 'Completed'];

const fmtDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const inputDate = (value?: string | null) => (value ? toLocalInputDate(new Date(value)) : '');
const num = (value: string) => (value.trim() === '' ? undefined : Number(value));

/** What the payment status will be once `amount` more is received. */
const statusAfter = (value: number, received: number): PaymentStatus => {
  if (value <= 0) return received > 0 ? 'Fully paid' : 'Not applicable';
  if (received <= 0) return 'Not paid';
  return received >= value - 0.5 ? 'Fully paid' : 'Partially paid';
};

function StatusPill({ status }: { status: PaymentStatus }) {
  return <span className={`inline-flex items-center border px-2 py-0.5 text-xs font-semibold ${PAYMENT_STATUS_STYLE[status]}`}>{status}</span>;
}

interface ProjectsWorkspaceProps {
  projects: Project[];
  loading: boolean;
  loadError: string | null;
  upsert: (project: Project) => void;
  drop: (id: string) => void;
  showToast: (text: string) => void;
  showError: (text: string) => void;
  /** Payments are income in the books: refresh the activities and dashboard after one. */
  onMoneyChanged: () => Promise<void> | void;
}

const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

export default function ProjectsWorkspace({ projects, loading, loadError, upsert, drop, showToast, showError, onMoneyChanged }: ProjectsWorkspaceProps) {
  const [filter, setFilter] = useState<'open' | 'closed' | 'all'>('open');
  const [creating, setCreating] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const visible = projects.filter((p) => (filter === 'all' ? true : filter === 'open' ? p.isOpen : !p.isOpen));

  return (
    <div className="space-y-4 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(['open', 'closed', 'all'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`cell-btn ${filter === f ? 'cell-btn-primary' : ''}`}
            >
              {f === 'open' ? `In progress (${projects.filter((p) => p.isOpen).length})` : f === 'closed' ? 'Completed / cancelled' : 'All'}
            </button>
          ))}
        </div>
        {!creating && (
          <button type="button" onClick={() => setCreating(true)} className="accounting-btn-primary">
            <Plus className="h-4 w-4" />
            <span>New project</span>
          </button>
        )}
      </div>

      {creating && (
        <NewProjectForm
          onCancel={() => setCreating(false)}
          onCreated={async (project) => {
            upsert(project);
            setCreating(false);
            setExpandedId(project.id);
            showToast(`Project "${project.name}" created.`);
            if (project.received > 0) await onMoneyChanged();
          }}
          showError={showError}
        />
      )}

      {loadError && <div className="border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{loadError}</div>}
      {loading && projects.length === 0 && <p className="text-sm text-slate-500">Loading projects…</p>}
      {!loading && visible.length === 0 && !creating && (
        <div className="border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
          {filter === 'open'
            ? 'No project in progress. Create one when you receive work from a client: total amount, client, dates and any advance paid.'
            : 'Nothing here yet.'}
        </div>
      )}

      <div className="space-y-3">
        {visible.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            expanded={expandedId === project.id}
            onToggle={() => setExpandedId(expandedId === project.id ? null : project.id)}
            upsert={upsert}
            drop={drop}
            showToast={showToast}
            showError={showError}
            onMoneyChanged={onMoneyChanged}
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* New project                                                         */
/* ------------------------------------------------------------------ */

function NewProjectForm({ onCancel, onCreated, showError }: { onCancel: () => void; onCreated: (p: Project) => Promise<void>; showError: (t: string) => void }) {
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
  const [milestones, setMilestones] = useState<{ title: string; amount: string; dueDate: string }[]>([]);
  const [saving, setSaving] = useState(false);

  const value = Number(contractValue) || 0;
  const advance = hasAdvance ? Number(advanceAmount) || 0 : 0;
  const status = statusAfter(value, advance);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !clientName.trim()) return showError('Enter the project name and the client name.');
    if (expectedEndDate && expectedEndDate < startDate) return showError('The expected end date is before the start date.');
    if (value > 0 && advance > value) return showError('The advance is more than the total project amount.');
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
    } catch (err) {
      showError(errorText(err, 'Could not create the project. Nothing was saved.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 border border-brand-strong bg-white p-3">
      <div className="ebm-form" data-title="Project">
        <div>
          <label className="accounting-label">Project name <span className="text-rose-600">*</span></label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="accounting-input w-full" placeholder="e.g. Gacuriro residential house" required />
        </div>
        <div>
          <label className="accounting-label">Total project amount (RWF) <span className="text-rose-600">*</span></label>
          <input type="number" min={0} value={contractValue} onChange={(e) => setContractValue(e.target.value)} className="accounting-input w-full" placeholder="Agreed with the client" required />
        </div>
        <div>
          <label className="accounting-label">Start date <span className="text-rose-600">*</span></label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="accounting-input w-full" required />
        </div>
        <div>
          <label className="accounting-label">Expected end date</label>
          <input type="date" value={expectedEndDate} min={startDate} onChange={(e) => setExpectedEndDate(e.target.value)} className="accounting-input w-full" />
        </div>
        <div className="sm:col-span-2">
          <label className="accounting-label">Scope / notes</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className="accounting-input w-full" placeholder="What was agreed" />
        </div>
      </div>

      <div className="ebm-form" data-title="Client details">
        <div>
          <label className="accounting-label">Client name <span className="text-rose-600">*</span></label>
          <input value={clientName} onChange={(e) => setClientName(e.target.value)} className="accounting-input w-full" placeholder="Person or company" required />
        </div>
        <div>
          <label className="accounting-label">Phone</label>
          <input value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} className="accounting-input w-full" placeholder="07…" />
        </div>
        <div>
          <label className="accounting-label">Email</label>
          <input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} className="accounting-input w-full" />
        </div>
        <div>
          <label className="accounting-label">TIN</label>
          <input value={clientTin} onChange={(e) => setClientTin(e.target.value)} className="accounting-input w-full" />
        </div>
        <div className="sm:col-span-2">
          <label className="accounting-label">Address / location</label>
          <input value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} className="accounting-input w-full" />
        </div>
      </div>

      <div className="ebm-form" data-title="Advance (upfront payment)">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink sm:col-span-3">
          <input type="checkbox" checked={hasAdvance} onChange={(e) => setHasAdvance(e.target.checked)} />
          The client has paid an advance
        </label>
        {hasAdvance && (
          <>
            <div>
              <label className="accounting-label">Advance amount (RWF)</label>
              <input type="number" min={1} max={value || undefined} value={advanceAmount} onChange={(e) => setAdvanceAmount(e.target.value)} className="accounting-input w-full" required />
            </div>
            <div>
              <label className="accounting-label">Received by</label>
              <select value={advanceMethod} onChange={(e) => setAdvanceMethod(e.target.value)} className="accounting-select w-full">
                {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="accounting-label">Date received</label>
              <input type="date" value={advanceDate} onChange={(e) => setAdvanceDate(e.target.value)} className="accounting-input w-full" />
            </div>
            <div>
              <label className="accounting-label">Reference (optional)</label>
              <input value={advanceRef} onChange={(e) => setAdvanceRef(e.target.value)} className="accounting-input w-full" placeholder="Receipt / transfer no." />
            </div>
          </>
        )}
      </div>

      <div className="ebm-form" data-title="Milestones (optional — you can add more later)">
        <div className="space-y-2 sm:col-span-3">
          {milestones.map((m, i) => (
            <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]">
              <input value={m.title} onChange={(e) => setMilestones(milestones.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} className="accounting-input" placeholder="e.g. Foundation" />
              <input type="number" min={0} value={m.amount} onChange={(e) => setMilestones(milestones.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} className="accounting-input" placeholder="Amount (optional)" />
              <input type="date" value={m.dueDate} onChange={(e) => setMilestones(milestones.map((x, j) => (j === i ? { ...x, dueDate: e.target.value } : x)))} className="accounting-input" />
              <button type="button" onClick={() => setMilestones(milestones.filter((_, j) => j !== i))} className="cell-btn" title="Remove">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setMilestones([...milestones, { title: '', amount: '', dueDate: '' }])} className="text-xs font-semibold text-info hover:text-info-hover">
            + Add milestone
          </button>
        </div>
      </div>

      <div className="ebm-totalbar flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>Total <strong className="font-mono">{formatRWF(value)}</strong></span>
          <span>Paid <strong className="font-mono">{formatRWF(advance)}</strong></span>
          <span>Balance <strong className="font-mono">{formatRWF(Math.max(0, value - advance))}</strong></span>
          <StatusPill status={status} />
        </div>
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button type="submit" disabled={saving} className="accounting-btn-primary">
            <Check className="h-4 w-4" />
            <span>{saving ? 'Saving…' : 'Create project'}</span>
          </button>
          <button type="button" onClick={onCancel} className="accounting-btn-secondary">Cancel</button>
        </div>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Project card + details                                              */
/* ------------------------------------------------------------------ */

interface CardProps {
  project: Project;
  expanded: boolean;
  onToggle: () => void;
  upsert: (p: Project) => void;
  drop: (id: string) => void;
  showToast: (t: string) => void;
  showError: (t: string) => void;
  onMoneyChanged: () => Promise<void> | void;
}

function ProjectCard({ project: p, expanded, onToggle, upsert, drop, showToast, showError, onMoneyChanged }: CardProps) {
  const overdue = p.isOpen && p.expectedEndDate && new Date(p.expectedEndDate) < new Date();

  const run = async (action: () => Promise<Project | void>, success: string, moneyChanged = false) => {
    try {
      const result = await action();
      if (result) upsert(result);
      showToast(success);
      if (moneyChanged) await onMoneyChanged();
      return true;
    } catch (err) {
      showError(errorText(err, 'Could not save the change.'));
      return false;
    }
  };

  return (
    <div className="border border-line bg-white">
      <button type="button" onClick={onToggle} className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3 text-left hover:bg-surface">
        {expanded ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
        <div className="min-w-[12rem] flex-1">
          <div className="font-semibold text-ink">{p.name}</div>
          <div className="text-xs text-slate-500">
            {p.clientName} · {fmtDate(p.startDate)} → {fmtDate(p.expectedEndDate)}
            {overdue && <span className="ml-1 font-semibold text-rose-700">(past expected end)</span>}
          </div>
        </div>
        <div className="text-xs text-slate-500">
          Milestones <strong className="text-ink">{p.milestonesDone}/{p.milestonesTotal}</strong>
        </div>
        <div className="text-right text-xs">
          <div><span className="text-slate-500">Received</span> <strong className="font-mono">{formatRWF(p.received)}</strong> <span className="text-slate-500">of</span> <strong className="font-mono">{formatRWF(p.contractValue)}</strong></div>
          <div className="mt-1 h-1.5 w-40 bg-slate-200"><div className="h-full bg-emerald-600" style={{ width: `${p.paidPercent ?? 0}%` }} /></div>
        </div>
        <StatusPill status={p.paymentStatus} />
        <span className="border border-line px-2 py-0.5 text-xs font-semibold">{p.status}</span>
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-line px-3 py-3">
          <ProjectFacts project={p} onSave={(input, msg) => run(() => projectsApi.update(p.id, input), msg)} />
          <MilestonesSection project={p} run={run} />
          <PaymentsSection project={p} run={run} />
          <CostsSection project={p} />
          <div className="flex justify-end">
            <button
              type="button"
              className="cell-btn text-rose-700"
              onClick={async () => {
                if (!window.confirm(`Delete project "${p.name}"? Its payments and costs stay in your books, without the project link.`)) return;
                if (await run(() => projectsApi.remove(p.id), `Project "${p.name}" deleted.`, true)) drop(p.id);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete project
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectFacts({ project: p, onSave }: { project: Project; onSave: (input: Parameters<typeof projectsApi.update>[1], msg: string) => Promise<boolean> }) {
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
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });

  const changeStatus = async (status: ProjectStatus) => {
    if (status === 'Completed' && p.balance > 0 && !window.confirm(`The client still owes ${formatRWF(p.balance)}. Mark the work as completed anyway? You can still record payments after.`)) return;
    await onSave({ status }, `Project marked ${status.toLowerCase()}.`);
  };

  return (
    <div className="ebm-form" data-title="Project & client">
      {!editing ? (
        <>
          <div className="text-sm">
            <div className="accounting-label">Client</div>
            <div className="font-semibold">{p.clientName}</div>
            <div className="text-xs text-slate-500">{[p.clientPhone, p.clientEmail, p.clientTin && `TIN ${p.clientTin}`, p.clientAddress].filter(Boolean).join(' · ') || 'No contact details'}</div>
          </div>
          <div className="text-sm">
            <div className="accounting-label">Dates</div>
            <div>Started {fmtDate(p.startDate)}</div>
            <div className="text-xs text-slate-500">Expected end {fmtDate(p.expectedEndDate)}{p.completedAt ? ` · Completed ${fmtDate(p.completedAt)}` : ''}</div>
          </div>
          <div>
            <label className="accounting-label">Project status</label>
            <select value={p.status} onChange={(e) => changeStatus(e.target.value as ProjectStatus)} className="accounting-select w-full">
              {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          {p.notes && <p className="text-xs text-slate-600 sm:col-span-3">{p.notes}</p>}
          <div className="sm:col-span-3">
            <button type="button" onClick={() => setEditing(true)} className="text-xs font-semibold text-info hover:text-info-hover">Update amount, end date or client details</button>
          </div>
        </>
      ) : (
        <>
          <div><label className="accounting-label">Total project amount</label><input type="number" min={0} value={form.contractValue} onChange={set('contractValue')} className="accounting-input w-full" /></div>
          <div><label className="accounting-label">Expected end date</label><input type="date" value={form.expectedEndDate} onChange={set('expectedEndDate')} className="accounting-input w-full" /></div>
          <div><label className="accounting-label">Client name</label><input value={form.clientName} onChange={set('clientName')} className="accounting-input w-full" /></div>
          <div><label className="accounting-label">Phone</label><input value={form.clientPhone} onChange={set('clientPhone')} className="accounting-input w-full" /></div>
          <div><label className="accounting-label">Email</label><input value={form.clientEmail} onChange={set('clientEmail')} className="accounting-input w-full" /></div>
          <div><label className="accounting-label">TIN</label><input value={form.clientTin} onChange={set('clientTin')} className="accounting-input w-full" /></div>
          <div className="sm:col-span-2"><label className="accounting-label">Address</label><input value={form.clientAddress} onChange={set('clientAddress')} className="accounting-input w-full" /></div>
          <div className="flex items-end gap-2">
            <button
              type="button"
              className="accounting-btn-primary"
              onClick={async () => {
                const ok = await onSave(
                  {
                    contractValue: Number(form.contractValue) || 0,
                    expectedEndDate: form.expectedEndDate || undefined,
                    clientName: form.clientName,
                    clientPhone: form.clientPhone,
                    clientEmail: form.clientEmail,
                    clientTin: form.clientTin,
                    clientAddress: form.clientAddress
                  },
                  'Project updated.'
                );
                if (ok) setEditing(false);
              }}
            >
              <Check className="h-4 w-4" /> <span>Save</span>
            </button>
            <button type="button" onClick={() => setEditing(false)} className="accounting-btn-secondary">Cancel</button>
          </div>
        </>
      )}
    </div>
  );
}

type Run = (action: () => Promise<Project | void>, success: string, moneyChanged?: boolean) => Promise<boolean>;

function MilestonesSection({ project: p, run }: { project: Project; run: Run }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const ok = await run(() => projectsApi.addMilestone(p.id, { title: title.trim(), amount: num(amount) ?? null, dueDate: dueDate || null }), `Milestone "${title.trim()}" added.`);
    if (ok) { setTitle(''); setAmount(''); setDueDate(''); }
  };

  return (
    <div className="ebm-items">
      <div className="accounting-label font-bold text-slate-800">Milestones</div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500">
              <th className="py-1 pr-2">Milestone</th><th className="pr-2">Due</th><th className="pr-2">Recorded</th><th className="pr-2 text-right">Amount</th><th className="pr-2 text-right">Received</th><th className="pr-2">Payment</th><th className="pr-2">Progress</th><th />
            </tr>
          </thead>
          <tbody>
            {p.milestones.length === 0 && (
              <tr><td colSpan={8} className="py-2 text-xs text-slate-500">No milestones yet. Add one each time a stage of the work is planned or done.</td></tr>
            )}
            {p.milestones.map((m) => (
              <tr key={m.id} className="border-t border-line">
                <td className="py-1.5 pr-2 font-semibold">{m.title}</td>
                <td className="pr-2">{fmtDate(m.dueDate)}</td>
                <td className="pr-2 text-xs text-slate-500">{fmtDate(m.recordedAt)}{m.completedAt ? ` · done ${fmtDate(m.completedAt)}` : ''}</td>
                <td className="pr-2 text-right font-mono">{m.amount ? formatRWF(m.amount) : '—'}</td>
                <td className="pr-2 text-right font-mono">{formatRWF(m.received)}</td>
                <td className="pr-2"><StatusPill status={m.paymentStatus} /></td>
                <td className="pr-2">
                  <select
                    value={m.status}
                    onChange={(e) => run(() => projectsApi.updateMilestone(p.id, m.id, { status: e.target.value as MilestoneStatus }), `"${m.title}" marked ${e.target.value.toLowerCase()}.`)}
                    className="accounting-select"
                  >
                    {MILESTONE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td>
                  <button
                    type="button"
                    className="cell-btn"
                    title="Delete milestone"
                    onClick={() => window.confirm(`Delete milestone "${m.title}"?`) && run(() => projectsApi.removeMilestone(p.id, m.id), 'Milestone deleted.')}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {p.isOpen && (
        <form onSubmit={add} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]">
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="accounting-input" placeholder="New milestone, e.g. Roofing" />
          <input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className="accounting-input" placeholder="Amount (optional)" />
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="accounting-input" title="Due date" />
          <button type="submit" className="accounting-btn-secondary"><Plus className="h-4 w-4" /> Add</button>
        </form>
      )}
    </div>
  );
}

function PaymentsSection({ project: p, run }: { project: Project; run: Run }) {
  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState<PaymentKind>(p.received > 0 ? 'Installment' : 'Advance');
  const [method, setMethod] = useState('Bank Transfer');
  const [date, setDate] = useState(() => toLocalInputDate());
  const [milestoneId, setMilestoneId] = useState('');
  const [reference, setReference] = useState('');

  const value = Number(amount) || 0;
  const after = statusAfter(p.contractValue, p.received + value);

  const record = async (e: React.FormEvent) => {
    e.preventDefault();
    if (value <= 0) return;
    const ok = await run(
      () => projectsApi.recordPayment(p.id, { amount: value, kind, paymentMethod: method, date, milestoneId: milestoneId || undefined, reference: reference.trim() || undefined }),
      `${kind} of ${formatRWF(value)} recorded.`,
      true
    );
    if (ok) { setAmount(''); setReference(''); setMilestoneId(''); setKind('Installment'); }
  };

  const milestoneName = (id: string | null) => p.milestones.find((m) => m.id === id)?.title;

  return (
    <div className="ebm-items">
      <div className="accounting-label font-bold text-slate-800">Payments from the client</div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-slate-500"><th className="py-1 pr-2">Date</th><th className="pr-2">Type</th><th className="pr-2">Milestone</th><th className="pr-2">Method</th><th className="pr-2">Reference</th><th className="text-right">Amount</th></tr>
        </thead>
        <tbody>
          {p.payments.length === 0 && <tr><td colSpan={6} className="py-2 text-xs text-slate-500">No payment received yet.</td></tr>}
          {p.payments.map((pay) => (
            <tr key={pay.id} className="border-t border-line">
              <td className="py-1.5 pr-2">{fmtDate(pay.occurredAt)}</td>
              <td className="pr-2">{pay.kind}</td>
              <td className="pr-2">{milestoneName(pay.milestoneId) || '—'}</td>
              <td className="pr-2">{pay.paymentMethod || '—'}</td>
              <td className="pr-2 text-xs">{pay.reference || '—'}</td>
              <td className="text-right font-mono">{formatRWF(pay.amount)}</td>
            </tr>
          ))}
          <tr className="border-t border-line font-semibold">
            <td colSpan={5} className="py-1.5">Received {formatRWF(p.received)} · Balance {formatRWF(p.balance)}</td>
            <td className="text-right"><StatusPill status={p.paymentStatus} /></td>
          </tr>
        </tbody>
      </table>

      {p.status !== 'Cancelled' && (p.balance > 0 || p.contractValue === 0) && (
        <form onSubmit={record} className="mt-3 space-y-2">
          <div className="ebm-form" data-title="Record a payment">
            <div>
              <label className="accounting-label">Amount (RWF)</label>
              <input type="number" min={1} max={p.contractValue > 0 ? p.balance : undefined} value={amount} onChange={(e) => setAmount(e.target.value)} className="accounting-input w-full" required />
            </div>
            <div>
              <label className="accounting-label">Type</label>
              <select value={kind} onChange={(e) => setKind(e.target.value as PaymentKind)} className="accounting-select w-full">
                <option value="Advance">Advance (upfront)</option>
                <option value="Installment">Installment</option>
                <option value="Final payment">Final payment</option>
              </select>
            </div>
            <div>
              <label className="accounting-label">For milestone (optional)</label>
              <select value={milestoneId} onChange={(e) => setMilestoneId(e.target.value)} className="accounting-select w-full">
                <option value="">— Whole project —</option>
                {p.milestones.filter((m) => m.paymentStatus !== 'Fully paid').map((m) => (
                  <option key={m.id} value={m.id}>{m.title}{m.amount ? ` (${formatRWF(m.balance)} left)` : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="accounting-label">Received by</label>
              <select value={method} onChange={(e) => setMethod(e.target.value)} className="accounting-select w-full">
                {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="accounting-label">Date received</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="accounting-input w-full" />
            </div>
            <div>
              <label className="accounting-label">Reference (optional)</label>
              <input value={reference} onChange={(e) => setReference(e.target.value)} className="accounting-input w-full" placeholder="Receipt / transfer no." />
            </div>
          </div>
          <div className="ebm-totalbar flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm">
              After this payment: balance <strong className="font-mono">{formatRWF(Math.max(0, p.contractValue - p.received - value))}</strong>
              <StatusPill status={after} />
            </div>
            <button type="submit" className="accounting-btn-primary self-end sm:self-auto"><Check className="h-4 w-4" /> <span>Record payment</span></button>
          </div>
        </form>
      )}
    </div>
  );
}

function CostsSection({ project: p }: { project: Project }) {
  const milestoneName = (id: string | null) => p.milestones.find((m) => m.id === id)?.title;
  return (
    <div className="ebm-items">
      <div className="accounting-label font-bold text-slate-800">Costs linked to this project</div>
      {p.costs.length === 0 ? (
        <p className="text-xs text-slate-500">
          None yet. When you record a purchase (e.g. raw materials) or an expense, tick &ldquo;Link to a project&rdquo; to count it here.
        </p>
      ) : (
        <table className="w-full text-sm">
          <tbody>
            {p.costs.map((c) => (
              <Fragment key={`${c.source}-${c.id}`}>
                <tr className="border-t border-line">
                  <td className="py-1.5 pr-2">{fmtDate(c.date)}</td>
                  <td className="pr-2">{c.label}</td>
                  <td className="pr-2 text-xs text-slate-500">{milestoneName(c.milestoneId) || ''}</td>
                  <td className="text-right font-mono">{formatRWF(c.amount)}</td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      )}
      <div className="mt-2 flex flex-wrap justify-end gap-4 border-t border-line pt-2 text-sm">
        <span>Materials {formatRWF(p.materialCosts)}</span>
        <span>Other costs {formatRWF(p.otherCosts)}</span>
        <span>Received {formatRWF(p.received)}</span>
        <strong className={p.profit < 0 ? 'text-rose-700' : 'text-emerald-700'}>Profit so far {formatRWF(p.profit)}</strong>
      </div>
    </div>
  );
}
