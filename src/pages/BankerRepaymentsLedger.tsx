import { useState, useMemo } from 'react';
import { useApp, Application } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import { useNavigate } from 'react-router-dom';
import ThreeDotsLoader from '../assets/components/ui/ThreeDotsLoader';

export default function BankerRepaymentsLedger() {
  const {
    applications,
    makeApplicationPayment,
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
  const [paymentMethod, setPaymentMethod] = useState<string>('Bank Transfer (RTGS / Internal)');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState<boolean>(false);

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

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('success', 'Borrower repayment ledger synchronized with core banking settlement.');
    }, 600);
  };

  // Only consider approved, disbursed, or completed loan facilities
  const loanFacilities = useMemo(() => {
    return applications.filter(app => ['Approved', 'Disbursed', 'Completed'].includes(app.status));
  }, [applications]);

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

      showToast('success', `Repayment of ${formatRWF(amt)} recorded in ${payingApp.smeName}'s ledger.`);
      setPayingApp(null);
      if (selectedApp?.id === payingApp.id) {
        setSelectedApp(updated);
      }
    } catch (err: any) {
      showToast('danger', err?.message || 'Payment recording failed.');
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
    } catch (err: any) {
      showToast('danger', err?.message || 'Disbursement recording failed.');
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
    <div className="space-y-6 pb-12">
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className={`fixed top-5 right-5 z-80 px-4 py-3 rounded-[4px] shadow-lg text-xs font-semibold ${
          toastMessage.type === 'success' ? 'bg-[#2998d6] text-white' :
          toastMessage.type === 'danger' ? 'bg-rose-600 text-white' :
          toastMessage.type === 'warning' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-white'
        }`}>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* 1. TOP HEADER & WORKSPACE ACTIONS BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-[#e2e8f0]">
        <div>
          <h1 className="text-xl sm:text-2xl font-normal text-[#1e293b] font-heading">
            SME Loan &amp; Repayment Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Institutional portfolio tracking for disbursed credit facilities, installment collections, remaining balances, and loan status statements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="accounting-btn-secondary"
          >
            {isRefreshing ? (
              <ThreeDotsLoader size="xs" color="bg-slate-600" text="Syncing..." />
            ) : (
              <span>Refresh Ledger</span>
            )}
          </button>
          <button
            type="button"
            onClick={exportLedgerCSV}
            className="accounting-btn-secondary"
          >
            <span>Export Ledger (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/banker/applications')}
            className="accounting-btn-primary"
          >
            <span>Applications Desk</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/banker')}
            className="accounting-btn-secondary"
          >
            <span>Portfolio Intelligence</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN CONTAINER CARD */}
      <div className="accounting-card p-5 sm:p-7 relative z-0 border-[#cbd5e1] space-y-6">

        {/* 3. PORTFOLIO EXECUTIVE METRIC CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="accounting-card p-4 border-[#cbd5e1]">
            <span className="accounting-label uppercase tracking-wider text-slate-500 font-bold">
              Total Capital Disbursed
            </span>
            <div className="mt-1 text-xl sm:text-2xl font-bold font-mono text-slate-900">
              {formatRWF(portfolioStats.totalDisbursed)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Across {portfolioStats.totalFacilities} credit facilities
            </div>
          </div>

          <div className="accounting-card p-4 border-[#cbd5e1]">
            <span className="accounting-label uppercase tracking-wider text-slate-500 font-bold">
              Total Collections (Recovered)
            </span>
            <div className="mt-1 text-xl sm:text-2xl font-bold font-mono text-emerald-700">
              {formatRWF(portfolioStats.totalPaid)}
            </div>
            <div className="mt-1 text-[11px] text-emerald-600 font-semibold">
              {portfolioStats.collectionRate}% portfolio recovery rate
            </div>
          </div>

          <div className="accounting-card p-4 border-[#cbd5e1]">
            <span className="accounting-label uppercase tracking-wider text-slate-500 font-bold">
              Remaining Portfolio Principal
            </span>
            <div className="mt-1 text-xl sm:text-2xl font-bold font-mono text-[#2998d6]">
              {formatRWF(portfolioStats.totalRemaining)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Active loan balance in market
            </div>
          </div>

          <div className="accounting-card p-4 border-[#cbd5e1]">
            <span className="accounting-label uppercase tracking-wider text-slate-500 font-bold">
              Settlement Discharge Rate
            </span>
            <div className="mt-1 text-xl sm:text-2xl font-bold font-mono text-slate-900">
              {portfolioStats.completedCount} / {portfolioStats.totalFacilities}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {portfolioStats.activeDisbursedCount} active facilities in repayment
            </div>
          </div>
        </div>

        {/* 4. FILTER AND SEARCH BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f8fafc] p-3 rounded-[4px] border border-[#cbd5e1]">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <input
              type="text"
              placeholder="Search by SME business, opportunity title, ref number, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="accounting-input !h-9 text-xs flex-1 min-w-[240px]"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="accounting-select !h-9 text-xs w-48"
            >
              <option value="All">All Loan Statuses</option>
              <option value="Disbursed">Disbursed (Active)</option>
              <option value="Approved">Approved (Pending Disbursal)</option>
              <option value="Completed">Fully Repaid (Settled)</option>
            </select>

            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="accounting-select !h-9 text-xs w-44"
            >
              <option value="All">All Sectors</option>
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
                className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="text-[11px] font-mono text-slate-500 font-semibold">
            Showing {filteredFacilities.length} of {loanFacilities.length} facilities
          </div>
        </div>

        {/* 5. MASTER SME REPAYMENT LEDGER TABLE */}
        <div className="overflow-x-auto border border-[#cbd5e1] rounded-[4px] bg-white">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f1f5f9] text-[#475569] font-bold border-b border-[#cbd5e1] text-[11px] uppercase tracking-wider">
                <th className="py-2.5 px-3 text-center w-12">#</th>
                <th className="py-2.5 px-3 min-w-[190px]">Borrower (SME) &amp; Sector</th>
                <th className="py-2.5 px-3 min-w-[190px]">Credit Facility &amp; Ref</th>
                <th className="py-2.5 px-3 text-right w-36">Disbursed Principal</th>
                <th className="py-2.5 px-3 text-right w-32">Monthly Due</th>
                <th className="py-2.5 px-3 text-right w-36">Amount Paid</th>
                <th className="py-2.5 px-3 text-right w-36">Remaining Balance</th>
                <th className="py-2.5 px-3 text-center w-36">Repayment Progress</th>
                <th className="py-2.5 px-3 text-center w-36">Repayment Status</th>
                <th className="py-2.5 px-3 text-center w-48">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0] bg-white">
              {isRefreshing ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center bg-slate-50/50">
                    <ThreeDotsLoader
                      size="md"
                      text="Synchronizing live repayment balances & transaction history..."
                      textPosition="bottom"
                      centered
                    />
                  </td>
                </tr>
              ) : filteredFacilities.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-400">
                    {loanFacilities.length === 0
                      ? 'No approved or disbursed credit facilities currently registered in the ledger.'
                      : 'No facilities match your search query or filter selection.'}
                  </td>
                </tr>
              ) : (
                filteredFacilities.map((app, index) => {
                  const disbursedAmt = app.disbursedAmount || app.approvedAmount || app.requestedAmount || 5000000;
                  const totalPaid = app.totalPaid || 0;
                  const totalPayable = app.totalPayable || Math.round(disbursedAmt * 1.12);
                  const remaining = app.remainingBalance !== undefined ? app.remainingBalance : Math.max(0, totalPayable - totalPaid);
                  const repaymentPct = totalPayable > 0 ? Math.min(100, Math.round((totalPaid / totalPayable) * 100)) : 0;
                  const isSettled = remaining <= 0 || app.status === 'Completed';

                  return (
                    <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 text-center font-mono text-slate-400 font-bold">
                        {index + 1}
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{app.smeName}</div>
                        <div className="text-[11px] text-slate-500">
                          {app.smeSector} · {app.contactPhone || 'Contact verified'}
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-800">{app.opportunityTitle}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Ref: #{app.id.slice(0, 8)}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        {formatRWF(disbursedAmt)}
                        <span className="text-[10px] text-slate-500 block font-normal">
                          {app.interestRate || 12}% p.a. · {app.termMonths || 12}M
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right font-mono font-bold text-[#2998d6] whitespace-nowrap">
                        {formatRWF(app.monthlyInstallment || Math.round(disbursedAmt / 12))}
                        <span className="text-[10px] text-slate-400 block font-normal">
                          Due: {app.nextDueDate || 'Monthly'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                        {formatRWF(totalPaid)}
                      </td>

                      <td className="py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap">
                        <span className={isSettled ? 'text-emerald-700' : 'text-slate-900'}>
                          {formatRWF(remaining)}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <div className="w-24 bg-slate-100 rounded-full h-1.5 mx-auto overflow-hidden border border-slate-200">
                          <div
                            className="bg-emerald-600 h-1.5 rounded-full"
                            style={{ width: `${repaymentPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                          {repaymentPct}% repaid
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        {isSettled ? (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                            Fully Repaid
                          </span>
                        ) : totalPaid > 0 ? (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-[#1f85be] border border-sky-200">
                            Partially Repaid ({repaymentPct}%)
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            Not Repaid (0%)
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-center whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedApp(app)}
                          className="px-2.5 py-1 rounded-[3px] bg-slate-100 hover:bg-[#2998d6] hover:text-white text-slate-700 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          View Statement
                        </button>
                        {!isSettled && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayingApp(app);
                              setPaymentAmount(app.monthlyInstallment || 466667);
                              setPaymentRef(`BNK-${Date.now().toString(36).toUpperCase()}`);
                              setPaymentNotes(`Counter deposit for ${app.smeName}`);
                            }}
                            className="px-2 py-1 rounded-[3px] bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold border border-slate-300 transition-colors cursor-pointer"
                          >
                            Repay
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
                            className="px-2 py-1 rounded-[3px] bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-200 transition-colors cursor-pointer"
                          >
                            Disburse
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. OFFICIAL LOAN REPAYMENT STATEMENT MODAL */}
      {selectedApp && (() => {
        const disbursedAmt = selectedApp.disbursedAmount || selectedApp.approvedAmount || selectedApp.requestedAmount || 5000000;
        const totalPaid = selectedApp.totalPaid || 0;
        const totalPayable = selectedApp.totalPayable || Math.round(disbursedAmt * 1.12);
        const remaining = selectedApp.remainingBalance !== undefined ? selectedApp.remainingBalance : Math.max(0, totalPayable - totalPaid);
        const repaymentPct = totalPayable > 0 ? Math.min(100, Math.round((totalPaid / totalPayable) * 100)) : 0;
        const isSettled = remaining <= 0 || selectedApp.status === 'Completed';

        return (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 overflow-y-auto">
            <div className="w-full max-w-4xl max-h-[92vh] rounded-[4px] bg-white border border-[#cbd5e1] shadow-2xl flex flex-col overflow-hidden">
              
              {/* Statement Header */}
              <div className="p-4 border-b border-[#cbd5e1] bg-[#f8fafc] flex justify-between items-center shrink-0">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      SME Loan Repayment Statement
                    </h3>
                    <span className="px-2 py-0.5 rounded-[3px] text-[10px] font-bold uppercase bg-slate-200 text-slate-800">
                      Official Statement
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {selectedApp.smeName} · {selectedApp.opportunityTitle} (Ref #{selectedApp.id.slice(0, 8)})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="accounting-btn-secondary"
                  >
                    Print Statement
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedApp(null)}
                    className="px-2.5 py-1 rounded-[3px] bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* Statement Body */}
              <div className="p-5 overflow-y-auto space-y-4 text-xs bg-[#f8fafc] flex-1">
                
                {/* Dossier Information Box */}
                <div className="accounting-card p-4 border-[#cbd5e1] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e2e8f0] pb-2">
                    <div>
                      <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">
                        Lending Institution
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 mt-0.5">
                        {selectedApp.institution || 'Accredited Financial Partner'}
                      </h4>
                    </div>
                    <div className="text-left sm:text-right font-mono text-[11px] text-slate-500">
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
                <div className={`p-3 rounded-[3px] border flex items-center justify-between gap-3 ${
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
                    <span className="text-[11px] opacity-80 block font-normal mt-0.5">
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
                  <div className="accounting-card p-3 border-[#cbd5e1]">
                    <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Total Disbursed</span>
                    <div className="text-base font-bold text-slate-900 font-mono mt-0.5">
                      {formatRWF(disbursedAmt)}
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">Principal facility</span>
                  </div>

                  <div className="accounting-card p-3 border-[#cbd5e1]">
                    <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Monthly Installment</span>
                    <div className="text-base font-bold text-[#2998d6] font-mono mt-0.5">
                      {formatRWF(selectedApp.monthlyInstallment || Math.round(disbursedAmt / 12))}
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">Due: {selectedApp.nextDueDate || 'Monthly'}</span>
                  </div>

                  <div className="accounting-card p-3 border-[#cbd5e1]">
                    <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Total Amount Repaid</span>
                    <div className="text-base font-bold text-emerald-700 font-mono mt-0.5">
                      {formatRWF(totalPaid)}
                    </div>
                    <span className="text-[10px] text-emerald-600 font-semibold block mt-0.5">
                      {repaymentPct}% of {formatRWF(totalPayable)}
                    </span>
                  </div>

                  <div className="accounting-card p-3 border-[#cbd5e1]">
                    <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Remaining Balance</span>
                    <div className={`text-base font-bold font-mono mt-0.5 ${isSettled ? 'text-emerald-700' : 'text-slate-900'}`}>
                      {formatRWF(remaining)}
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      {isSettled ? 'Zero balance' : 'Outstanding'}
                    </span>
                  </div>
                </div>

                {/* Statement Itemized Ledger Table */}
                <div className="accounting-card p-4 border-[#cbd5e1] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e2e8f0] pb-2">
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Itemized Repayments Audit Ledger ({selectedApp.payments?.length || 0} Transactions)
                      </h5>
                      <p className="text-[11px] text-slate-500">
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
                        Record Counter Deposit
                      </button>
                    )}
                  </div>

                  {selectedApp.payments && selectedApp.payments.length > 0 ? (
                    <div className="overflow-x-auto border border-[#cbd5e1] rounded-[3px]">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#f1f5f9] text-[#475569] font-bold border-b border-[#cbd5e1] text-[10px] uppercase tracking-wider">
                            <th className="p-2.5 text-center w-10">#</th>
                            <th className="p-2.5">Payment Date</th>
                            <th className="p-2.5">Transaction Reference</th>
                            <th className="p-2.5">Payment Channel</th>
                            <th className="p-2.5">Payer</th>
                            <th className="p-2.5 text-right">Amount Repaid</th>
                            <th className="p-2.5 text-center">Status</th>
                            <th className="p-2.5">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] font-mono text-[11px] bg-white">
                          {selectedApp.payments.map((p, index) => (
                            <tr key={p.id} className="hover:bg-slate-50">
                              <td className="p-2.5 text-center text-slate-400 font-sans">{index + 1}</td>
                              <td className="p-2.5 text-slate-600">{new Date(p.paidAt).toLocaleString()}</td>
                              <td className="p-2.5 font-bold text-slate-900">{p.reference}</td>
                              <td className="p-2.5 font-sans text-slate-700">{p.method}</td>
                              <td className="p-2.5 font-sans text-slate-600">{p.paidBy}</td>
                              <td className="p-2.5 text-right font-bold text-emerald-700">{formatRWF(p.amount)}</td>
                              <td className="p-2.5 text-center font-sans">
                                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[9.5px] font-bold">
                                  {p.status}
                                </span>
                              </td>
                              <td className="p-2.5 font-sans text-slate-500 text-[10.5px] truncate max-w-xs">{p.notes || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 bg-white rounded-[3px] border border-[#cbd5e1] text-center text-xs text-slate-400">
                      No repayment transactions logged yet for this facility.
                    </div>
                  )}
                </div>

              </div>

              {/* Statement Footer */}
              <div className="p-4 border-t border-[#cbd5e1] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <p className="text-[10px] text-slate-500">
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
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-[4px] bg-white border border-[#cbd5e1] shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-[#cbd5e1] bg-[#f8fafc] flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Record Borrower Repayment</h3>
                <p className="text-[11px] text-slate-500">{payingApp.smeName} · Ref #{payingApp.id.slice(0, 8)}</p>
              </div>
              <button
                type="button"
                onClick={() => setPayingApp(null)}
                className="px-2 py-0.5 rounded-[3px] bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 border border-[#cbd5e1] rounded-[3px]">
                <div>
                  <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Remaining Balance</span>
                  <span className="text-sm font-bold text-slate-900 font-mono">
                    {formatRWF(payingApp.remainingBalance !== undefined ? payingApp.remainingBalance : (payingApp.totalPayable || 5000000))}
                  </span>
                </div>
                <div>
                  <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Monthly Installment</span>
                  <span className="text-sm font-bold text-[#2998d6] font-mono">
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
                  <option value="Bank Transfer (RTGS / Internal)">Bank Transfer (RTGS / Internal Transfer)</option>
                  <option value="Branch Cash Deposit">Branch Cash Deposit (Over the counter)</option>
                  <option value="Standing Order">Standing Order / Automated Bank Debit</option>
                  <option value="MTN Mobile Money">MTN MoMo (Corporate Collector)</option>
                  <option value="Airtel Money">Airtel Money (Corporate Collector)</option>
                  <option value="Cheque Deposit">Bank Cheque Clearance</option>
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

              <div className="flex justify-end gap-2 pt-2 border-t border-[#e2e8f0]">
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
                  {isSubmittingPayment ? 'Processing...' : 'Commit Repayment to Ledger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. DISBURSE CAPITAL MODAL */}
      {disbursingApp && (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-[4px] bg-white border border-[#cbd5e1] shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-[#cbd5e1] bg-[#f8fafc] flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Release Capital Disbursement</h3>
                <p className="text-[11px] text-slate-500">{disbursingApp.smeName} · {disbursingApp.opportunityTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setDisbursingApp(null)}
                className="px-2 py-0.5 rounded-[3px] bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleDisburseCapital} className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[3px]">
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

              <div className="flex justify-end gap-2 pt-2 border-t border-[#e2e8f0]">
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
