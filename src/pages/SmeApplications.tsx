import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardCheck,
  Building2,
  Clock,
  CheckCircle,
  AlertTriangle,
  FileText,
  Search,
  ArrowRight,
  Coins,
  X,
  Target,
  Calendar,
  Phone,
  Mail,
  Check,
} from 'lucide-react';
import { useApp, Application } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import { Button } from '../assets/components/ui/button';
import { StatusBadge } from '../assets/components/ui';
import BackToQuickActions from '../assets/components/BackToQuickActions';

export default function SmeApplications() {
  const { applications, opportunities, activeSme } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  // Filter applications
  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const oppTitle = app.opportunityTitle?.toLowerCase() || '';
      const institution = app.institution?.toLowerCase() || '';
      const ref = app.id.toLowerCase();
      const term = searchTerm.toLowerCase();

      const matchesSearch =
        oppTitle.includes(term) ||
        institution.includes(term) ||
        ref.includes(term);

      if (!matchesSearch) return false;

      if (statusFilter === 'All') return true;
      if (statusFilter === 'Submitted') return app.status === 'Submitted';
      if (statusFilter === 'Under Review') return app.status === 'Under Review';
      if (statusFilter === 'Approved') return app.status === 'Approved' || app.status === 'Disbursed';
      if (statusFilter === 'Completed') return app.status === 'Completed';
      if (statusFilter === 'Rejected') return app.status === 'Rejected';

      return true;
    });
  }, [applications, searchTerm, statusFilter]);

  // Statistics
  const stats = useMemo(() => {
    const total = applications.length;
    const underReview = applications.filter(a => a.status === 'Under Review' || a.status === 'Submitted').length;
    const approved = applications.filter(a => a.status === 'Approved' || a.status === 'Disbursed' || a.status === 'Completed').length;
    const totalRequested = applications.reduce((acc, a) => acc + (a.requestedAmount || 0), 0);

    return { total, underReview, approved, totalRequested };
  }, [applications]);

  // Helper to match opportunity details
  const getOpportunity = (oppId: string) => {
    return opportunities.find(o => o.id === oppId);
  };

  return (
    <div className="space-y-5 pb-16">
      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <ClipboardCheck className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">My applications</h1>
            <p className="text-sm text-white/80">Track each financing request from submission to decision.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 bg-brand-strong">
          <Link to="/repayments" className="cell-btn cell-btn-dark border-l border-white/40">
            <Coins /> My repayments
          </Link>
          <Link to="/opportunity-hub" className="cell-btn cell-btn-success border-l border-white/40">
            <Target /> Find opportunities
          </Link>
        </div>
      </div>

      {/* ===== Overview ===== */}
      <section className="cell-panel">
        <div className="cell-title"><h2>Overview</h2><small>{stats.total} applications</small></div>
        <div className="cell-stats">
          <div>
            <div className="stat-head"><FileText className="h-4 w-4" /> Submitted</div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-hint">Across all lenders</div>
          </div>
          <div>
            <div className="stat-head"><Clock className="h-4 w-4" /> In review</div>
            <div className={`stat-value ${stats.underReview > 0 ? 'text-warning' : ''}`}>{stats.underReview}</div>
            <div className="stat-hint">Waiting for a decision</div>
          </div>
          <div>
            <div className="stat-head"><CheckCircle className="h-4 w-4" /> Approved</div>
            <div className="stat-value text-success">{stats.approved}</div>
            <div className="stat-hint">Approved or disbursed</div>
          </div>
          <div>
            <div className="stat-head"><Coins className="h-4 w-4" /> Requested</div>
            <div className="stat-value !text-lg text-brand xl:!text-2xl 2xl:!text-3xl">{formatRWF(stats.totalRequested)}</div>
            <div className="stat-hint">Total amount asked for</div>
          </div>
        </div>
      </section>

      {/* ===== Filters ===== */}
      <section className="cell-panel">
        <div className="no-scrollbar grid grid-flow-col overflow-x-auto border-b border-slate-400">
          {['All', 'Submitted', 'Under Review', 'Approved', 'Completed', 'Rejected'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`min-h-11 whitespace-nowrap border-r border-slate-300 px-4 text-sm font-semibold transition last:border-r-0 ${
                statusFilter === status ? 'bg-brand text-white' : 'bg-white text-slate-700 hover:bg-brand-soft hover:text-brand-strong'
              }`}
            >
              {status === 'Rejected' ? 'Declined' : status}
            </button>
          ))}
        </div>
        <div className="cell-toolbar !border-b-0">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search opportunity, lender or reference…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3"
            />
          </div>
        </div>
      </section>

      {/* ===== Applications ===== */}
      {filteredApplications.length === 0 ? (
        <section className="cell-panel px-6 py-12 text-center">
          <ClipboardCheck className="mx-auto h-9 w-9 text-slate-300" />
          <h3 className="mt-2 font-semibold text-slate-700">No applications found</h3>
          <p className="mx-auto max-w-md text-sm text-slate-500">
            {searchTerm || statusFilter !== 'All'
              ? 'No applications match these filters.'
              : 'You have not applied for financing yet. Browse matched loans and grants in the Opportunity Hub.'}
          </p>
          <Link to="/opportunity-hub" className="mt-4 inline-flex cell-btn cell-btn-primary">
            <Target /> Find opportunities
          </Link>
        </section>
      ) : (
        <div className="space-y-5">
          {filteredApplications.map((app) => {
            const opp = getOpportunity(app.opportunityId);
            const isApprovedOrActive = app.status === 'Approved' || app.status === 'Disbursed' || app.status === 'Completed';
            const isDisbursed = app.disbursed === true || app.status === 'Disbursed' || (app.disbursedAmount && app.disbursedAmount > 0);
            const isCompleted = app.status === 'Completed' || (app.remainingBalance !== undefined && app.remainingBalance <= 0 && isDisbursed);
            const stages = [
              { label: 'Submitted', hint: 'Application received', state: 'done' as const },
              {
                label: 'Under review',
                hint: app.status === 'Submitted' ? 'Waiting for an officer' : 'Risk assessment',
                state: app.status === 'Submitted' ? ('current' as const) : ('done' as const),
              },
              {
                label: app.status === 'Rejected' ? 'Declined' : isCompleted ? 'Fully settled' : 'Decision',
                hint: isApprovedOrActive ? (isDisbursed ? 'Money released' : 'Approved') : app.status === 'Rejected' ? 'See feedback' : 'Pending',
                state: isApprovedOrActive ? ('done' as const) : app.status === 'Rejected' ? ('failed' as const) : ('todo' as const),
              },
            ];
            return (
              <motion.section key={app.id} layout className="cell-panel">
                <div className="cell-title">
                  <div className="min-w-0">
                    <h2 className="truncate">{app.opportunityTitle}</h2>
                    <p className="flex flex-wrap items-center gap-x-3 text-sm">
                      <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {app.institution || opp?.institution || 'Partner bank'}</span>
                      <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Applied {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : 'recently'}</span>
                      <span className="font-mono">#{app.id.slice(0, 8)}</span>
                    </p>
                  </div>
                  <span className="shrink-0 bg-white px-1 py-0.5">
                    {isCompleted ? (
                      <StatusBadge label="Fully settled" tone="success" size="sm" />
                    ) : app.status === 'Rejected' ? (
                      <StatusBadge label="Declined" tone="danger" size="sm" icon={AlertTriangle} />
                    ) : isApprovedOrActive ? (
                      <StatusBadge label={isDisbursed ? 'Disbursed' : 'Approved'} tone="success" size="sm" />
                    ) : (
                      <StatusBadge status={app.status} size="sm" />
                    )}
                  </span>
                </div>

                {/* Progress as cells */}
                <div className="grid grid-cols-3 border-b border-slate-300">
                  {stages.map((st, i) => (
                    <div
                      key={i}
                      className={`flex items-center gap-2.5 border-r border-slate-300 px-4 py-3 last:border-r-0 ${
                        st.state === 'done' ? 'bg-success-soft' : st.state === 'current' ? 'bg-warning-soft' : st.state === 'failed' ? 'bg-danger-soft' : 'bg-white'
                      }`}
                    >
                      <span
                        className={`flex size-7 shrink-0 items-center justify-center text-sm font-bold text-white ${
                          st.state === 'done' ? 'bg-success' : st.state === 'current' ? 'bg-warning' : st.state === 'failed' ? 'bg-danger' : 'bg-slate-300'
                        }`}
                      >
                        {st.state === 'done' ? <Check className="size-4 stroke-[3]" aria-hidden /> : st.state === 'failed' ? <X className="size-4 stroke-[3]" aria-hidden /> : i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-ink">{st.label}</span>
                        <span className="block truncate text-xs text-slate-600">{st.hint}</span>
                      </span>
                    </div>
                  ))}
                </div>

                {/* Key values */}
                <div className="grid grid-cols-2 border-b border-slate-300 sm:grid-cols-4">
                  {[
                    { k: 'Requested', v: formatRWF(app.requestedAmount || 0), mono: true },
                    { k: 'Term', v: `${app.termMonths || 12} months`, mono: true },
                    { k: 'Purpose', v: app.purpose || 'Working capital' },
                    { k: 'Contact', v: app.contactPhone || '—', mono: true },
                  ].map((c) => (
                    <div key={c.k} className="border-r border-slate-300 px-4 py-2.5 last:border-r-0">
                      <div className="text-xs font-semibold text-slate-500">{c.k}</div>
                      <div className={`truncate font-semibold text-ink ${c.mono ? 'font-mono' : ''}`} title={String(c.v)}>{c.v}</div>
                    </div>
                  ))}
                </div>

                {app.feedback && (
                  <div className="border-b border-l-4 border-slate-300 border-l-brand bg-brand-soft/50 px-4 py-3 text-sm">
                    <div className="mb-0.5 flex items-center gap-1.5 text-xs font-bold text-brand-strong">
                      <Building2 className="h-3.5 w-3.5" /> Lender feedback
                    </div>
                    <p className="italic leading-relaxed text-body">“{app.feedback}”</p>
                  </div>
                )}

                {isApprovedOrActive && (
                  <div className="flex flex-col items-stretch justify-between border-b border-slate-300 bg-success-soft sm:flex-row">
                    <div className="flex items-center gap-3 px-4 py-3">
                      <span className="flex size-9 shrink-0 items-center justify-center bg-success text-white"><Coins className="h-4 w-4" /></span>
                      <div className="text-sm">
                        <div className="font-semibold text-success-ink">{isDisbursed ? 'Loan disbursed — repayments active' : 'Approved — ready for repayment'}</div>
                        <div className="text-slate-700">
                          Approved <strong className="font-mono">{formatRWF(app.approvedAmount || app.requestedAmount || 0)}</strong>
                          {app.monthlyInstallment ? <> · Monthly <strong className="font-mono">{formatRWF(app.monthlyInstallment)}</strong></> : null}
                        </div>
                      </div>
                    </div>
                    <Link to="/repayments" className="cell-btn bg-success text-white hover:bg-success-hover">
                      Repayments <ArrowRight />
                    </Link>
                  </div>
                )}

                <div className="flex items-stretch justify-between">
                  <span className="flex items-center px-4 text-xs text-slate-500">
                    Last update {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : 'today'}
                  </span>
                  <button type="button" onClick={() => setSelectedApp(app)} className="cell-btn cell-btn-primary !shadow-none border-l border-slate-300">
                    <FileText /> View application
                  </button>
                </div>
              </motion.section>
            );
          })}
        </div>
      )}

      {/* APPLICATION DOSSIER MODAL */}
      <AnimatePresence>
        {selectedApp && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="square-cells review-cells flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden border border-brand-strong bg-white shadow-modal"
            >
              {/* Modal Header */}
              <div className="flex shrink-0 items-center justify-between bg-brand-strong p-4 text-white sm:p-5">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-white/10 text-brand">
                    <ClipboardCheck className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider">
                      Application Dossier Details
                    </h3>
                    <p className="text-xs text-slate-300">
                      Ref #{selectedApp.id} · {selectedApp.opportunityTitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 space-y-4 overflow-y-auto text-xs">
                {/* Credit Desk & Status */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Target Financial Institution
                    </span>
                    <span className="font-bold text-slate-900 text-sm">
                      {selectedApp.institution || 'Partner Commercial Bank'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block text-right">
                      Current Status
                    </span>
                    <span className="font-bold text-brand uppercase tracking-wider text-xs">
                      {selectedApp.status}
                    </span>
                  </div>
                </div>

                {/* Key Financing Parameters */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-white border border-slate-200 rounded-lg">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Requested Facility
                    </span>
                    <span className="font-bold text-slate-900 font-mono text-sm">
                      {formatRWF(selectedApp.requestedAmount || 0)}
                    </span>
                  </div>
                  <div className="p-3 bg-white border border-slate-200 rounded-lg">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Requested Tenor
                    </span>
                    <span className="font-bold text-slate-900 font-mono text-sm">
                      {selectedApp.termMonths || 12} Months
                    </span>
                  </div>
                  <div className="p-3 bg-white border border-slate-200 rounded-lg">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Applied Date
                    </span>
                    <span className="font-bold text-slate-900 text-sm">
                      {selectedApp.appliedAt ? new Date(selectedApp.appliedAt).toLocaleDateString() : 'Recent'}
                    </span>
                  </div>
                </div>

                {/* Purpose & Notes */}
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                    Loan Purpose & Business Utilization
                  </span>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 leading-relaxed">
                    {selectedApp.purpose || 'Working capital and operational expansion for business growth.'}
                  </div>
                </div>

                {/* Applicant Notes if any */}
                {selectedApp.notes && (
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                      Applicant Supporting Notes
                    </span>
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 leading-relaxed italic">
                      "{selectedApp.notes}"
                    </div>
                  </div>
                )}

                {/* Contact information */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                    Registered Contact Details
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-800">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{selectedApp.contactPhone || '0788 123 456'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{selectedApp.contactEmail || activeSme.email || 'info@sme.rw'}</span>
                    </div>
                  </div>
                </div>

                {/* Approved Terms if present */}
                {(selectedApp.status === 'Approved' || selectedApp.status === 'Disbursed') && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                    <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                      Formal Approved Facility Terms
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <div>
                        <span className="text-xs text-emerald-600 block">Approved Principal</span>
                        <span className="font-bold font-mono text-emerald-950 text-sm">
                          {formatRWF(selectedApp.approvedAmount || selectedApp.requestedAmount || 5000000)}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-emerald-600 block">Interest Rate</span>
                        <span className="font-bold font-mono text-emerald-950 text-sm">
                          {selectedApp.interestRate || 14}% p.a.
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-emerald-600 block">Monthly Installment</span>
                        <span className="font-bold font-mono text-emerald-950 text-sm">
                          {formatRWF(selectedApp.monthlyInstallment || 450000)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
                <Button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold text-xs h-9 px-4"
                >
                  Close Dossier
                </Button>

                {(selectedApp.status === 'Approved' || selectedApp.status === 'Disbursed') && (
                  <Link to="/repayments">
                    <Button className="bg-brand hover:bg-brand-hover text-white font-bold text-xs h-9 px-5 border-none flex items-center gap-2">
                      <Coins className="w-4 h-4 text-emerald-300" />
                      Go to Repayments Ledger
                    </Button>
                  </Link>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

