import { useState, useMemo } from 'react';
import { useApp, Application, ApplicationPayment } from '../context/AppContext';
import { pendingPayments, paymentStatusOf, isPendingPayment } from '../lib/repayments';
import { formatRWF } from '../lib/mockData';
import { useNavigate } from 'react-router-dom';
import ThreeDotsLoader from '../assets/components/ui/ThreeDotsLoader';
import { StatusBadge } from '../assets/components/ui';
import { Coins, RefreshCw, Download, BarChart3, ClipboardCheck, Banknote, CheckCircle, Wallet, Layers, Search, X, FileText, Printer, Hourglass, XCircle } from 'lucide-react';
import BackToQuickActions from '../assets/components/BackToQuickActions';

export default function BankerRepaymentsLedger() {
  const {
    applications,
    makeApplicationPayment,
    reviewApplicationPayment,
    refreshApplications,
    disburseApplicationFunds
  } = useApp();

  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Selected application for viewing full repayment history modal
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  // Record offline repayment modal state
  const [payingApp, setPayingApp] = useState<Application | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number | string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('Bank Transfer');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState<boolean>(false);

  // Reviewing a repayment submitted by a borrower
  const [reviewing, setReviewing] = useState<{ app: Application; payment: ApplicationPayment } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Disburse capital modal state
  const [disbursingApp, setDisbursingApp] = useState<Application | null>(null);
  const [disburseAmount, setDisburseAmount] = useState<number | string>('');
  const [disburseNotes, setDisburseNotes] = useState<string>('');
  const [isSubmittingDisburse, setIsSubmittingDisburse] = useState<boolean>(false);

  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'danger' | 'warning' | 'info'; text: string } | null>(null);

  const showToast = (type: 'success' | 'danger' | 'warning' | 'info', text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4500);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshApplications();
      showToast('success', 'Repayment ledger refreshed.');
    } catch {
      showToast('danger', 'Could not refresh the ledger. Please try again.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const openReview = (app: Application, payment: ApplicationPayment) => {
    setReviewing({ app, payment });
    setRejectReason('');
    setIsRejecting(false);
  };

  // Confirm receipt of a borrower's payment (reduces the balance) or reject it with a reason.
  const handleReview = async (decision: 'confirm' | 'reject') => {
    if (!reviewing) return;
    if (decision === 'reject' && rejectReason.trim().length < 3) {
      showToast('warning', 'Tell the borrower why the payment is rejected.');
      return;
    }
    setIsSubmittingReview(true);
    try {
      const updated = await reviewApplicationPayment(reviewing.app.id, reviewing.payment.id, decision, rejectReason.trim() || undefined);
      showToast(
        decision === 'confirm' ? 'success' : 'info',
        decision === 'confirm'
          ? `Confirmed ${formatRWF(reviewing.payment.amount)} from ${reviewing.app.smeName}. Balance updated.`
          : `Payment from ${reviewing.app.smeName} rejected.`
      );
      if (selectedApp?.id === updated.id) setSelectedApp(updated);
      setReviewing(null);
    } catch (err) {
      showToast('danger', err instanceof Error && err.message ? err.message : 'Could not update this payment.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Only consider approved, disbursed, or completed loan facilities
  const loanFacilities = useMemo(() => {
    return applications.filter(app => ['Approved', 'Disbursed', 'Completed'].includes(app.status));
  }, [applications]);

  // Borrower-submitted payments waiting for this lender to confirm receipt (oldest first)
  const awaitingConfirmation = useMemo(() => {
    return loanFacilities
      .flatMap((app) => pendingPayments(app).map((payment) => ({ app, payment })))
      .sort((a, b) => new Date(a.payment.submittedAt || a.payment.paidAt).getTime() - new Date(b.payment.submittedAt || b.payment.paidAt).getTime());
  }, [loanFacilities]);

  // Aggregate portfolio metrics
  const portfolioStats = useMemo(() => {
    const totalFacilities = loanFacilities.length;
    let totalDisbursed = 0;
    let totalPaid = 0;
    let totalRemaining = 0;
    let completedCount = 0;
    let activeDisbursedCount = 0;

    loanFacilities.forEach(app => {
      const disbursed = app.disbursedAmount || app.approvedAmount || app.requestedAmount || 5000000;
      const paid = app.totalPaid || 0;
      const payable = app.totalPayable || Math.round(disbursed * 1.12);
      const remaining = app.remainingBalance !== undefined ? app.remainingBalance : Math.max(0, payable - paid);

      totalDisbursed += disbursed;
      totalPaid += paid;
      totalRemaining += remaining;

      if (remaining <= 0 || app.status === 'Completed') {
        completedCount++;
      } else if (app.disbursed || app.status === 'Disbursed') {
        activeDisbursedCount++;
      }
    });

    const collectionRate = totalDisbursed > 0
      ? Math.min(100, Math.round((totalPaid / (totalDisbursed * 1.12)) * 100))
      : 0;

    return {
      totalFacilities,
      totalDisbursed,
      totalPaid,
      totalRemaining,
      completedCount,
      activeDisbursedCount,
      collectionRate
    };
  }, [loanFacilities]);

  // Filtered facilities list
  const filteredFacilities = useMemo(() => {
    return loanFacilities.filter(app => {
      const matchesSearch =
        app.smeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.opportunityTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (app.contactPhone && app.contactPhone.includes(searchTerm));

      let matchesStatus = true;
      if (statusFilter === 'Disbursed') {
        matchesStatus = Boolean(app.disbursed || app.status === 'Disbursed') && (app.remainingBalance ?? 1) > 0;
      } else if (statusFilter === 'Approved') {
        matchesStatus = !app.disbursed && (app.remainingBalance ?? 1) > 0;
      } else if (statusFilter === 'Completed') {
        matchesStatus = app.status === 'Completed' || (app.remainingBalance !== undefined && app.remainingBalance <= 0);
      }

      const matchesSector = sectorFilter === 'All' || app.smeSector === sectorFilter;

      return matchesSearch && matchesStatus && matchesSector;
    });
  }, [loanFacilities, searchTerm, statusFilter, sectorFilter]);

  // Unique sectors for filter dropdown
  const uniqueSectors = useMemo(() => {
    const set = new Set<string>();
    loanFacilities.forEach(app => {
      if (app.smeSector) set.add(app.smeSector);
    });
    return Array.from(set);
  }, [loanFacilities]);

  // Handle recording payment
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingApp) return;

    const amt = Number(paymentAmount);
    if (!amt || amt <= 0) {
      showToast('warning', 'Please provide a valid repayment amount.');
      return;
    }

    setIsSubmittingPayment(true);
    try {
      const updated = await makeApplicationPayment(payingApp.id, {
        amount: amt,
        paymentMethod,
        reference: paymentRef || `BNK-${Date.now().toString(36).toUpperCase()}`,
        notes: paymentNotes || 'Branch counter repayment recorded by credit officer'
      });

      showToast('success', `Repayment of ${formatRWF(amt)} recorded for ${payingApp.smeName}.`);
      setPayingApp(null);
      if (selectedApp?.id === payingApp.id) {
        setSelectedApp(updated);
      }
    } catch (err) {
      showToast('danger', err instanceof Error && err.message ? err.message : 'Payment recording failed.');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  // Handle capital disbursement
  const handleDisburseCapital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disbursingApp) return;

    const amt = Number(disburseAmount) || disbursingApp.approvedAmount || disbursingApp.requestedAmount || 5000000;
    setIsSubmittingDisburse(true);
    try {
      const updated = await disburseApplicationFunds(disbursingApp.id, {
        disbursedAmount: amt,
        notes: disburseNotes || 'Capital disbursement released from lending desk.'
      });

      showToast('success', `Capital of ${formatRWF(amt)} released to ${disbursingApp.smeName}.`);
      setDisbursingApp(null);
      if (selectedApp?.id === disbursingApp.id) {
        setSelectedApp(updated);
      }
    } catch (err) {
      showToast('danger', err instanceof Error && err.message ? err.message : 'Disbursement recording failed.');
    } finally {
      setIsSubmittingDisburse(false);
    }
  };

  // Export CSV
  const exportLedgerCSV = () => {
    if (filteredFacilities.length === 0) {
      showToast('warning', 'No facilities available to export.');
      return;
    }

    const headers = ['Application Ref', 'SME Name', 'Sector', 'Opportunity Title', 'Disbursed (FRW)', 'Paid (FRW)', 'Remaining (FRW)', 'Next Due', 'Status'];
    const rows = filteredFacilities.map(f => [
      f.id,
      `"${f.smeName}"`,
      f.smeSector,
      `"${f.opportunityTitle}"`,
      f.disbursedAmount || f.approvedAmount || f.requestedAmount || 0,
      f.totalPaid || 0,
      f.remainingBalance ?? 0,
      f.nextDueDate || 'N/A',
      f.disbursed ? 'Disbursed' : f.status
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Elevata_Banker_Repayment_Ledger_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('success', 'Repayment ledger exported to CSV successfully.');
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Toast */}
      {toastMessage && (
        <div className={`fixed right-5 top-5 z-[90] px-4 py-3 text-sm font-semibold text-white shadow-modal ${
          toastMessage.type === 'success' ? 'bg-brand' :
          toastMessage.type === 'danger' ? 'bg-danger' :
          toastMessage.type === 'warning' ? 'bg-warning' : 'bg-ink'
        }`}>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong xl:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <Coins className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">SME repayment ledger</h1>
            <p className="text-sm text-white/80">Track disbursed facilities, collections, balances and statements.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 bg-brand-strong sm:flex">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="cell-btn cell-btn-white border-l border-white/40 disabled:opacity-60"
          >
            <RefreshCw className={isRefreshing ? 'animate-spin' : ''} /> {isRefreshing ? 'Syncing…' : 'Refresh'}
          </button>
          <button type="button" onClick={exportLedgerCSV} className="cell-btn cell-btn-warning border-l border-white/40">
            <Download /> Export CSV
          </button>
          <button type="button" onClick={() => navigate('/banker')} className="cell-btn cell-btn-dark border-l border-white/40">
            <BarChart3 /> Portfolio
          </button>
          <button type="button" onClick={() => navigate('/banker/applications')} className="cell-btn cell-btn-primary border-l border-white/40">
            <ClipboardCheck /> Applications
          </button>
        </div>
      </div>

      {/* ===== Portfolio overview ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Portfolio overview</h2>
          <small>{portfolioStats.totalFacilities} credit facilities</small>
        </div>
        <div className="cell-stats">
          <div>
            <div className="stat-head"><Banknote className="h-4 w-4" /> Capital disbursed</div>
            <div className="stat-value !text-lg xl:!text-2xl 2xl:!text-3xl">{formatRWF(portfolioStats.totalDisbursed)}</div>
            <div className="stat-hint">Across {portfolioStats.totalFacilities} facilities</div>
          </div>
          <div>
            <div className="stat-head"><CheckCircle className="h-4 w-4" /> Collected</div>
            <div className="stat-value !text-lg text-success xl:!text-2xl 2xl:!text-3xl">{formatRWF(portfolioStats.totalPaid)}</div>
            <div className="stat-hint">{portfolioStats.collectionRate}% recovery rate</div>
          </div>
          <div>
            <div className="stat-head"><Wallet className="h-4 w-4" /> Outstanding</div>
            <div className="stat-value !text-lg text-brand xl:!text-2xl 2xl:!text-3xl">{formatRWF(portfolioStats.totalRemaining)}</div>
            <div className="stat-hint">Principal + interest still owed</div>
          </div>
          <div>
            <div className="stat-head"><Layers className="h-4 w-4" /> Settled</div>
            <div className="stat-value !text-2xl sm:!text-3xl">{portfolioStats.completedCount} / {portfolioStats.totalFacilities}</div>
            <div className="stat-hint">{portfolioStats.activeDisbursedCount} still repaying</div>
          </div>
        </div>
      </section>

      {/* ===== Payments awaiting confirmation ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Payments awaiting your confirmation ({awaitingConfirmation.length})</h2>
          <small>Check each one against your records, then confirm or reject</small>
        </div>
        {awaitingConfirmation.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-slate-500">
            <CheckCircle className="mx-auto mb-2 h-6 w-6 text-success" />
            No payments are waiting for confirmation.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="cell-table">
              <thead>
                <tr>
                  <th>Submitted</th>
                  <th>Borrower (SME)</th>
                  <th>Paid by</th>
                  <th>Method</th>
                  <th>Phone / bank</th>
                  <th>Transaction ref</th>
                  <th className="text-right">Amount</th>
                  <th className="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {awaitingConfirmation.map(({ app, payment }) => (
                  <tr key={`${app.id}-${payment.id}`}>
                    <td className="whitespace-nowrap text-xs text-slate-600">
                      {new Date(payment.submittedAt || payment.paidAt).toLocaleString()}
                    </td>
                    <td>
                      <div className="font-semibold">{app.smeName}</div>
                      <div className="text-xs text-slate-500">{app.opportunityTitle}</div>
                    </td>
                    <td className="font-medium">{payment.payerName || payment.paidBy}</td>
                    <td>{payment.method}</td>
                    <td className="font-mono text-xs">
                      {[payment.phoneNumber, payment.bankName].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="font-mono text-xs font-semibold">{payment.reference}</td>
                    <td className="whitespace-nowrap text-right font-mono font-semibold">{formatRWF(payment.amount)}</td>
                    <td className="text-center">
                      <button type="button" onClick={() => openReview(app, payment)} className="cell-btn cell-btn-primary cell-btn-sm">
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ===== Ledger ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Loan facilities ({filteredFacilities.length} of {loanFacilities.length})</h2>
          <small>Statement · Repay · Disburse per row</small>
        </div>

        <div className="cell-toolbar">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search SME, opportunity, reference or phone…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-56 px-3">
            <option value="All">All loan statuses</option>
            <option value="Disbursed">Disbursed (active)</option>
            <option value="Approved">Approved (not disbursed)</option>
            <option value="Completed">Fully repaid</option>
          </select>
          <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)} className="w-48 px-3">
            <option value="All">All sectors</option>
            {uniqueSectors.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          {(searchTerm || statusFilter !== 'All' || sectorFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('All');
                setSectorFilter('All');
              }}
              className="cell-btn bg-white text-danger hover:bg-danger-soft"
            >
              <X /> Clear
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="cell-table">
            <thead>
              <tr>
                <th className="w-12 text-center">#</th>
                <th>Borrower (SME)</th>
                <th>Facility</th>
                <th className="text-right">Disbursed</th>
                <th className="text-right">Monthly due</th>
                <th className="text-right">Paid</th>
                <th className="text-right">Balance</th>
                <th>Progress</th>
                <th>Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isRefreshing ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center">
                    <ThreeDotsLoader size="md" text="Loading repayment balances…" textPosition="bottom" centered />
                  </td>
                </tr>
              ) : filteredFacilities.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500">
                    {loanFacilities.length === 0
                      ? 'No approved or disbursed credit facilities yet.'
                      : 'No facilities match these filters.'}
                  </td>
                </tr>
              ) : (
                filteredFacilities.map((app, index) => {
                  const disbursedAmt = app.disbursedAmount || app.approvedAmount || app.requestedAmount || 5000000;
                  const totalPaid = app.totalPaid || 0;
                  const totalPayable = app.totalPayable || Math.round(disbursedAmt * (1 + ((app.interestRate ?? 12) / 100) * ((app.termMonths || 12) / 12)));
                  const remaining = app.remainingBalance !== undefined ? app.remainingBalance : Math.max(0, totalPayable - totalPaid);
                  const repaymentPct = totalPayable > 0 ? Math.min(100, Math.round((totalPaid / totalPayable) * 100)) : 0;
                  const isSettled = remaining <= 0 || app.status === 'Completed';

                  return (
                    <tr key={app.id}>
                      <td className="text-center font-mono font-semibold text-slate-500">{index + 1}</td>
                      <td>
                        <div className="font-semibold">{app.smeName}</div>
                        <div className="text-xs text-slate-500">{app.smeSector} · {app.contactPhone || 'Contact verified'}</div>
                      </td>
                      <td>
                        <div className="font-medium">{app.opportunityTitle}</div>
                        <div className="font-mono text-xs text-slate-500">Ref #{app.id.slice(0, 8)}</div>
                      </td>
                      <td className="whitespace-nowrap text-right font-mono font-semibold">
                        {formatRWF(disbursedAmt)}
                        <div className="text-xs font-normal text-slate-500">{app.interestRate ?? 12}% p.a. · {app.termMonths || 12}M</div>
                      </td>
                      <td className="whitespace-nowrap text-right font-mono font-semibold text-brand">
                        {formatRWF(app.monthlyInstallment || Math.round(totalPayable / (app.termMonths || 12)))}
                        <div className="text-xs font-normal text-slate-500">Due {app.nextDueDate || 'monthly'}</div>
                      </td>
                      <td className="whitespace-nowrap text-right font-mono font-semibold text-success">{formatRWF(totalPaid)}</td>
                      <td className={`whitespace-nowrap text-right font-mono font-semibold ${isSettled ? 'text-success' : ''}`}>
                        {formatRWF(remaining)}
                        <div className="text-xs font-normal text-slate-500">of {formatRWF(totalPayable)}</div>
                      </td>
                      <td className="min-w-[120px]">
                        <div className="h-2 w-full bg-slate-200">
                          <div className="h-full bg-success" style={{ width: `${repaymentPct}%` }} />
                        </div>
                        <div className="mt-1 font-mono text-xs text-slate-600">{repaymentPct}% repaid</div>
                      </td>
                      <td>
                        {isSettled ? (
                          <StatusBadge status="paid" size="sm" />
                        ) : totalPaid > 0 ? (
                          <StatusBadge status="partial" label={`Partial (${repaymentPct}%)`} size="sm" />
                        ) : (
                          <StatusBadge status="unpaid" size="sm" />
                        )}
                        {pendingPayments(app).length > 0 && (
                          <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-warning-ink">
                            <Hourglass className="h-3 w-3" />
                            {pendingPayments(app).length} to confirm
                          </div>
                        )}
                      </td>
                      <td className="text-center">
                        <div className="inline-flex">
                          <button type="button" onClick={() => setSelectedApp(app)} className="cell-btn cell-btn-primary cell-btn-sm">
                            <FileText /> Statement
                          </button>
                          {!isSettled && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayingApp(app);
                                setPaymentAmount(app.monthlyInstallment || Math.round(totalPayable / (app.termMonths || 12)));
                                setPaymentRef(`BNK-${Date.now().toString(36).toUpperCase()}`);
                                setPaymentNotes(`Counter deposit for ${app.smeName}`);
                              }}
                              className="cell-btn cell-btn-primary cell-btn-sm"
                            >
                              Record payment
                            </button>
                          )}
                          {!app.disbursed && (
                            <button
                              type="button"
                              onClick={() => {
                                setDisbursingApp(app);
                                setDisburseAmount(app.approvedAmount || app.requestedAmount || 5000000);
                                setDisburseNotes(`Capital disbursement release for facility #${app.id}`);
                              }}
                              className="cell-btn cell-btn-sm bg-success text-white hover:bg-success-hover"
                            >
                              Disburse
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. OFFICIAL LOAN REPAYMENT STATEMENT MODAL */}
      {selectedApp && (() => {
        const disbursedAmt = selectedApp.disbursedAmount || selectedApp.approvedAmount || selectedApp.requestedAmount || 5000000;
        const totalPaid = selectedApp.totalPaid || 0;
        const totalPayable = selectedApp.totalPayable || Math.round(disbursedAmt * 1.12);
        const remaining = selectedApp.remainingBalance !== undefined ? selectedApp.remainingBalance : Math.max(0, totalPayable - totalPaid);
        const repaymentPct = totalPayable > 0 ? Math.min(100, Math.round((totalPaid / totalPayable) * 100)) : 0;
        const isSettled = remaining <= 0 || selectedApp.status === 'Completed';

        return (
          <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-3 backdrop-blur-sm sm:p-5">
            <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden border border-brand-strong bg-white shadow-modal">
              
              {/* Statement Header */}
              <div className="flex shrink-0 items-stretch justify-between bg-brand-strong text-white">
                <div className="min-w-0 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold !text-white">
                      Loan repayment statement
                    </h3>
                    <span className="border border-white/35 bg-white/15 px-2 py-0.5 text-xs font-semibold text-white">
                      Official
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-sm text-white/80">
                    {selectedApp.smeName} · {selectedApp.opportunityTitle} (Ref #{selectedApp.id.slice(0, 8)})
                  </p>
                </div>

                <div className="flex items-stretch">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="cell-btn cell-btn-warning border-l border-white/40"
                  >
                    <Printer /> Print
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedApp(null)}
                    className="cell-btn cell-btn-danger border-l border-white/40"
                  >
                    <X /> Close
                  </button>
                </div>
              </div>

              {/* Statement Body */}
              <div className="review-cells flex-1 space-y-4 overflow-y-auto bg-surface p-5 text-sm">
                
                {/* Dossier Information Box */}
                <div className="accounting-card p-4 border-slate-300 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-2">
                    <div>
                      <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">
                        Lending Institution
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 mt-0.5">
                        {selectedApp.institution || 'Accredited Financial Partner'}
                      </h4>
                    </div>
                    <div className="text-left sm:text-right font-mono text-xs text-slate-500">
                      <div>Statement Date: <strong className="text-slate-800">{new Date().toLocaleDateString()}</strong></div>
                      <div>Facility Ref: <strong className="text-slate-800">{selectedApp.id}</strong></div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Borrower Information</span>
                      <div className="font-bold text-slate-900 mt-0.5">{selectedApp.smeName}</div>
                      <div className="text-slate-600">Sector: {selectedApp.smeSector}</div>
                      <div className="text-slate-600 font-mono">Contact: {selectedApp.contactPhone || selectedApp.contactEmail || 'N/A'}</div>
                    </div>

                    <div>
                      <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Facility Terms</span>
                      <div className="font-bold text-slate-900 mt-0.5">{selectedApp.opportunityTitle}</div>
                      <div className="text-slate-600">
                        Interest Rate: {selectedApp.interestRate || 12}% p.a. · Tenor: {selectedApp.termMonths || 12} Months
                      </div>
                      <div className="text-slate-600">
                        Status: {selectedApp.disbursed ? 'Capital Disbursed' : 'Approved (Pending Disbursal)'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status Banner */}
                <div className={`p-3 rounded-md border flex items-center justify-between gap-3 ${
                  isSettled
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : totalPaid > 0
                    ? 'bg-sky-50 border-sky-200 text-sky-950'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider block">
                      {isSettled
                        ? 'Settlement Status: Fully Repaid (100% Settled)'
                        : totalPaid > 0
                        ? `Settlement Status: Active In Repayment (${repaymentPct}% Paid)`
                        : 'Settlement Status: Active (Pending First Repayment Installment)'}
                    </span>
                    <span className="text-xs opacity-80 block font-normal mt-0.5">
                      {isSettled
                        ? 'All principal and scheduled interest have been fulfilled in full. Facility is officially discharged.'
                        : `${formatRWF(totalPaid)} repaid of ${formatRWF(totalPayable)} total payable. Outstanding balance is ${formatRWF(remaining)}.`}
                    </span>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                    isSettled
                      ? 'bg-emerald-200 text-emerald-900'
                      : totalPaid > 0
                      ? 'bg-sky-100 text-sky-800'
                      : 'bg-amber-100 text-amber-900'
                  }`}>
                    {isSettled ? 'Fully Repaid' : `${repaymentPct}% Paid`}
                  </span>
                </div>

                {/* 4 Financial Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="accounting-card p-3 border-slate-300">
                    <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Total Disbursed</span>
                    <div className="text-base font-bold text-slate-900 font-mono mt-0.5">
                      {formatRWF(disbursedAmt)}
                    </div>
                    <span className="text-xs text-slate-500 block mt-0.5">Principal facility</span>
                  </div>

                  <div className="accounting-card p-3 border-slate-300">
                    <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Monthly Installment</span>
                    <div className="text-base font-bold text-brand font-mono mt-0.5">
                      {formatRWF(selectedApp.monthlyInstallment || Math.round(disbursedAmt / 12))}
                    </div>
                    <span className="text-xs text-slate-500 block mt-0.5">Due: {selectedApp.nextDueDate || 'Monthly'}</span>
                  </div>

                  <div className="accounting-card p-3 border-slate-300">
                    <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Total Amount Repaid</span>
                    <div className="text-base font-bold text-emerald-700 font-mono mt-0.5">
                      {formatRWF(totalPaid)}
                    </div>
                    <span className="text-xs text-emerald-600 font-semibold block mt-0.5">
                      {repaymentPct}% of {formatRWF(totalPayable)}
                    </span>
                  </div>

                  <div className="accounting-card p-3 border-slate-300">
                    <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Remaining Balance</span>
                    <div className={`text-base font-bold font-mono mt-0.5 ${isSettled ? 'text-emerald-700' : 'text-slate-900'}`}>
                      {formatRWF(remaining)}
                    </div>
                    <span className="text-xs text-slate-500 block mt-0.5">
                      {isSettled ? 'Zero balance' : 'Outstanding'}
                    </span>
                  </div>
                </div>

                {/* Statement Itemized Ledger Table */}
                <div className="accounting-card p-4 border-slate-300 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-2">
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Itemized Repayments Audit Ledger ({selectedApp.payments?.length || 0} Transactions)
                      </h5>
                      <p className="text-xs text-slate-500">
                        Complete record of all installment payments logged against this credit facility.
                      </p>
                    </div>

                    {!isSettled && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayingApp(selectedApp);
                          setPaymentAmount(selectedApp.monthlyInstallment || 466667);
                          setPaymentRef(`BNK-${Date.now().toString(36).toUpperCase()}`);
                          setPaymentNotes(`Counter deposit recorded for ${selectedApp.smeName}`);
                        }}
                        className="accounting-btn-secondary"
                      >
                        Record a payment received
                      </button>
                    )}
                  </div>

                  {selectedApp.payments && selectedApp.payments.length > 0 ? (
                    <div className="overflow-x-auto border border-slate-300 rounded-md">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-body font-bold border-b border-slate-300 text-xs uppercase tracking-wider">
                            <th className="p-2.5 text-center w-10">#</th>
                            <th className="p-2.5">Payment Date</th>
                            <th className="p-2.5">Transaction Reference</th>
                            <th className="p-2.5">Payment Channel</th>
                            <th className="p-2.5">Payer</th>
                            <th className="p-2.5 text-right">Amount Repaid</th>
                            <th className="p-2.5 text-center">Status</th>
                            <th className="p-2.5">Notes</th>
                            <th className="p-2.5 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line font-mono text-xs bg-white">
                          {selectedApp.payments.map((p, index) => (
                            <tr key={p.id} className="hover:bg-slate-50">
                              <td className="p-2.5 text-center text-slate-400 font-sans">{index + 1}</td>
                              <td className="p-2.5 text-slate-600">{new Date(p.paidAt).toLocaleString()}</td>
                              <td className="p-2.5 font-bold text-slate-900">{p.reference}</td>
                              <td className="p-2.5 font-sans text-slate-700">{p.method}</td>
                              <td className="p-2.5 font-sans text-slate-600">
                                {p.payerName || p.paidBy}
                                {(p.phoneNumber || p.bankName) && (
                                  <div className="font-mono text-xs text-slate-400">{[p.phoneNumber, p.bankName].filter(Boolean).join(' · ')}</div>
                                )}
                              </td>
                              <td className={`p-2.5 text-right font-bold ${paymentStatusOf(p) === 'Completed' ? 'text-emerald-700' : 'text-slate-400'}`}>{formatRWF(p.amount)}</td>
                              <td className="p-2.5 text-center font-sans">
                                <StatusBadge status={paymentStatusOf(p)} size="sm" />
                              </td>
                              <td className="p-2.5 font-sans text-slate-500 text-xs max-w-xs">
                                {p.reviewNote ? `Lender: ${p.reviewNote}` : p.notes || '-'}
                              </td>
                              <td className="p-2.5 text-center font-sans">
                                {isPendingPayment(p) ? (
                                  <button type="button" onClick={() => openReview(selectedApp, p)} className="cell-btn cell-btn-primary cell-btn-sm">
                                    Review
                                  </button>
                                ) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 bg-white rounded-md border border-slate-300 text-center text-xs text-slate-400">
                      No repayment transactions logged yet for this facility.
                    </div>
                  )}
                </div>

              </div>

              {/* Statement Footer */}
              <div className="p-4 border-t border-slate-300 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <p className="text-xs text-slate-500">
                  Official financial statement generated via Elevata Central Repayment Clearing.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="accounting-btn-primary"
                >
                  Close Statement
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 7. RECORD OFFLINE REPAYMENT MODAL */}
      {payingApp && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden border border-brand-strong bg-white shadow-modal">
            <div className="flex items-stretch justify-between bg-brand-strong text-white">
              <div className="min-w-0 px-5 py-3.5">
                <h3 className="text-lg font-bold !text-white">Record a payment you received</h3>
                <p className="truncate text-sm text-white/80">{payingApp.smeName} · Ref #{payingApp.id.slice(0, 8)}</p>
              </div>
              <button
                type="button"
                onClick={() => setPayingApp(null)}
                className="cell-btn cell-btn-danger border-l border-white/40"
              >
                <X /> Close
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="review-cells review-footer space-y-4 p-5 text-sm">
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 border border-slate-300 rounded-md">
                <div>
                  <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Remaining Balance</span>
                  <span className="text-sm font-bold text-slate-900 font-mono">
                    {formatRWF(payingApp.remainingBalance !== undefined ? payingApp.remainingBalance : (payingApp.totalPayable || 5000000))}
                  </span>
                </div>
                <div>
                  <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Monthly Installment</span>
                  <span className="text-sm font-bold text-brand font-mono">
                    {formatRWF(payingApp.monthlyInstallment || 0)}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                  Repayment Amount Received (FRW)
                </label>
                <input
                  type="number"
                  min="1000"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="accounting-input !h-9 text-xs font-mono font-bold w-full"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                  Payment Method / Instrument
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="accounting-select !h-9 text-xs font-bold w-full"
                >
                  <option value="Bank Transfer">Bank transfer</option>
                  <option value="Bank Deposit">Deposit at a branch</option>
                  <option value="Cash">Cash at the counter</option>
                  <option value="Standing Order">Standing order / bank debit</option>
                  <option value="MTN Mobile Money">MTN MoMo</option>
                  <option value="Airtel Money">Airtel Money</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                    Bank Ref / Slip Number
                  </label>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="e.g. SLIP-8921"
                    className="accounting-input !h-9 text-xs font-mono font-bold w-full"
                  />
                </div>
                <div className="space-y-1">
                  <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                    Narration
                  </label>
                  <input
                    type="text"
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    placeholder="e.g. Month 2 installment"
                    className="accounting-input !h-9 text-xs w-full"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setPayingApp(null)}
                  className="accounting-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPayment}
                  className="accounting-btn-primary"
                >
                  {isSubmittingPayment ? 'Saving…' : 'Record payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REVIEW A BORROWER-SUBMITTED PAYMENT */}
      {reviewing && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden border border-brand-strong bg-white shadow-modal">
            <div className="flex items-stretch justify-between bg-brand-strong text-white">
              <div className="min-w-0 px-5 py-3.5">
                <h3 className="text-lg font-bold !text-white">Confirm payment received</h3>
                <p className="truncate text-sm text-white/80">{reviewing.app.smeName} · {reviewing.app.opportunityTitle}</p>
              </div>
              <button type="button" onClick={() => setReviewing(null)} className="cell-btn cell-btn-danger border-l border-white/40">
                <X /> Close
              </button>
            </div>

            <div className="space-y-4 p-5 text-sm">
              <p className="text-slate-600">
                Check that this money reached your account before confirming. Confirming reduces the borrower&apos;s balance.
              </p>
              <dl className="divide-y divide-line border border-slate-300">
                {[
                  ['Amount', formatRWF(reviewing.payment.amount)],
                  ['Paid by', reviewing.payment.payerName || reviewing.payment.paidBy],
                  ['Method', reviewing.payment.method],
                  ['Phone', reviewing.payment.phoneNumber || '—'],
                  ['Bank', reviewing.payment.bankName || '—'],
                  ['Transaction ref', reviewing.payment.reference],
                  ['Submitted', new Date(reviewing.payment.submittedAt || reviewing.payment.paidAt).toLocaleString()],
                  ['Borrower note', reviewing.payment.notes || '—'],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[140px_1fr] gap-3 px-3 py-2">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
                    <dd className={`font-medium text-slate-900 ${label === 'Amount' || label === 'Transaction ref' ? 'font-mono' : ''}`}>{value}</dd>
                  </div>
                ))}
              </dl>

              {isRejecting && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">Reason for rejecting (the borrower sees this)</span>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value.slice(0, 500))}
                    rows={3}
                    placeholder="e.g. No payment with this reference reached our account."
                    className="accounting-input w-full !h-auto py-2 text-sm"
                    autoFocus
                  />
                </label>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
                {isRejecting ? (
                  <>
                    <button type="button" onClick={() => setIsRejecting(false)} className="accounting-btn-secondary" disabled={isSubmittingReview}>
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReview('reject')}
                      disabled={isSubmittingReview}
                      className="cell-btn bg-danger text-white hover:bg-danger-hover disabled:opacity-60"
                    >
                      <XCircle /> {isSubmittingReview ? 'Saving…' : 'Reject payment'}
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => setIsRejecting(true)} className="cell-btn bg-white text-danger hover:bg-danger-soft" disabled={isSubmittingReview}>
                      <XCircle /> Not received
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReview('confirm')}
                      disabled={isSubmittingReview}
                      className="cell-btn bg-success text-white hover:bg-success-hover disabled:opacity-60"
                    >
                      <CheckCircle /> {isSubmittingReview ? 'Confirming…' : `Confirm ${formatRWF(reviewing.payment.amount)} received`}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. DISBURSE CAPITAL MODAL */}
      {disbursingApp && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden border border-brand-strong bg-white shadow-modal">
            <div className="flex items-stretch justify-between bg-brand-strong text-white">
              <div className="min-w-0 px-5 py-3.5">
                <h3 className="text-lg font-bold !text-white">Disburse capital</h3>
                <p className="truncate text-sm text-white/80">{disbursingApp.smeName} · {disbursingApp.opportunityTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setDisbursingApp(null)}
                className="cell-btn cell-btn-danger border-l border-white/40"
              >
                <X /> Close
              </button>
            </div>

            <form onSubmit={handleDisburseCapital} className="review-cells review-footer space-y-4 p-5 text-sm">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md">
                <span className="accounting-label uppercase tracking-wider text-emerald-800 font-bold block">Approved Facility</span>
                <span className="text-base font-bold text-emerald-950 font-mono">
                  {formatRWF(disbursingApp.approvedAmount || disbursingApp.requestedAmount || 5000000)}
                </span>
              </div>

              <div className="space-y-1">
                <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                  Disbursement Amount (FRW)
                </label>
                <input
                  type="number"
                  value={disburseAmount}
                  onChange={(e) => setDisburseAmount(e.target.value)}
                  className="accounting-input !h-9 text-xs font-mono font-bold w-full"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                  Disbursement Reference / Notes
                </label>
                <input
                  type="text"
                  value={disburseNotes}
                  onChange={(e) => setDisburseNotes(e.target.value)}
                  placeholder="e.g. Wire transfer via central clearing"
                  className="accounting-input !h-9 text-xs w-full"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setDisbursingApp(null)}
                  className="accounting-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDisburse}
                  className="accounting-btn-primary"
                >
                  {isSubmittingDisburse ? 'Releasing Funds...' : 'Confirm Capital Disbursement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
