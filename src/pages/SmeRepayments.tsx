import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coins,
  CreditCard,
  Building2,
  Calendar,
  CheckCircle,
  Clock,
  ArrowRight,
  Printer,
  X,
  FileText,
  Search,
  Smartphone,
  ShieldCheck,
  TrendingDown,
  Info,
  ClipboardCheck
} from 'lucide-react';
import { useApp, Application } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import { Button } from '../assets/components/ui/button';
import { StatusBadge } from '../assets/components/ui';
import { getLoanTerms as sharedLoanTerms } from '../lib/balanceSheet';

// Keeps the old 5M fallback for loans with no amount on record.
const getLoanTerms = (app: Application) => {
  const terms = sharedLoanTerms(app);
  return terms.principal ? terms : sharedLoanTerms({ ...app, requestedAmount: 5000000 });
};

export default function SmeRepayments() {
  const { applications, activeSme, makeApplicationPayment } = useApp();

  // Search and filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSettlement, setFilterSettlement] = useState<'all' | 'active' | 'repaid'>('all');

  // Modals state
  const [statementApp, setStatementApp] = useState<Application | null>(null);
  const [payingApp, setPayingApp] = useState<Application | null>(null);
  const [receiptData, setReceiptData] = useState<{
    app: Application;
    amount: number;
    method: string;
    ref: string;
    timestamp: string;
    newBalance: number;
  } | null>(null);

  // Form states for repayment modal
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('MTN Mobile Money');
  const [phoneNumber, setPhoneNumber] = useState<string>('0788123456');
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  // Bank transfer fields
  const [bankName, setBankName] = useState<string>('');
  const [accountName, setAccountName] = useState<string>('');
  const [accountNumber, setAccountNumber] = useState<string>('');
  // Card fields
  const [cardName, setCardName] = useState<string>('');
  const [cardNumber, setCardNumber] = useState<string>('');
  const [cardExpiry, setCardExpiry] = useState<string>('');
  const [cardCvv, setCardCvv] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Disbursed / Active Credit facilities for this SME
  // Applications that are Approved, Disbursed, or have financial terms
  const disbursedLoans = useMemo(() => {
    return applications.filter((app) => {
      // Must be approved or disbursed
      const isApprovedOrDisbursed =
        app.status === 'Approved' ||
        app.status === 'Disbursed' ||
        app.status === 'Completed' ||
        app.disbursed === true ||
        (app.disbursedAmount && app.disbursedAmount > 0) ||
        (app.approvedAmount && app.approvedAmount > 0);

      if (!isApprovedOrDisbursed) return false;

      // Filter by search term
      const title = app.opportunityTitle?.toLowerCase() || '';
      const bank = app.institution?.toLowerCase() || '';
      const ref = app.id.toLowerCase();
      const term = searchTerm.toLowerCase();

      const matchesSearch = title.includes(term) || bank.includes(term) || ref.includes(term);
      if (!matchesSearch) return false;

      // Filter by settlement status
      const isRepaid =
        app.status === 'Completed' ||
        (app.remainingBalance !== undefined && app.remainingBalance <= 0);

      if (filterSettlement === 'active') return !isRepaid;
      if (filterSettlement === 'repaid') return isRepaid;

      return true;
    });
  }, [applications, searchTerm, filterSettlement]);

  // Aggregate Portfolio Metrics
  const portfolioMetrics = useMemo(() => {
    let totalDisbursed = 0;
    let totalInterest = 0;
    let totalPayable = 0;
    let totalPaid = 0;
    let totalRemaining = 0;
    let fullySettledCount = 0;

    disbursedLoans.forEach((loan) => {
      const { principal, interest, payable } = getLoanTerms(loan);
      const paid = loan.totalPaid || 0;
      const remaining = loan.remainingBalance !== undefined ? loan.remainingBalance : (payable - paid);

      totalDisbursed += principal;
      totalInterest += interest;
      totalPayable += payable;
      totalPaid += paid;
      totalRemaining += Math.max(0, remaining);

      if (remaining <= 0 || loan.status === 'Completed') {
        fullySettledCount += 1;
      }
    });

    // Progress is measured against what is actually owed (principal + interest)
    const repaymentProgress = totalPayable > 0 ? Math.min(100, Math.round((totalPaid / totalPayable) * 100)) : 0;

    return {
      totalDisbursed,
      totalInterest,
      totalPayable,
      totalPaid,
      totalRemaining,
      fullySettledCount,
      totalLoans: disbursedLoans.length,
      repaymentProgress
    };
  }, [disbursedLoans]);

  // Open Repayment Modal with sensible defaults
  const handleOpenPayment = (app: Application) => {
    setPayingApp(app);
    const remaining = app.remainingBalance !== undefined ? app.remainingBalance : (app.totalPayable || 5000000);
    const installment = app.monthlyInstallment || 450000;
    const initialAmount = Math.min(installment, remaining);
    setPaymentAmount(initialAmount.toString());
    setPhoneNumber(app.contactPhone || '0788123456');
    setPaymentNotes(`Installment repayment for ${app.opportunityTitle}`);
  };

  // Submit Repayment
  const handleSubmitRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingApp) return;

    const amountNum = parseFloat(paymentAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert('Please enter a valid repayment amount');
      return;
    }

    setIsSubmitting(true);
    try {
      const currentRemaining = payingApp.remainingBalance !== undefined ? payingApp.remainingBalance : (payingApp.totalPayable || 5000000);
      const newBalance = Math.max(0, currentRemaining - amountNum);
      const generatedRef = `ELEV-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

      // Build the payer identifier and narration for the chosen channel.
      // Full card number and CVV are never stored — only the last 4 digits.
      let payerAccount = phoneNumber;
      let notes = paymentNotes || 'Mobile money repayment';
      if (paymentMethod === 'Bank Transfer (RTGS / Internal)') {
        payerAccount = accountNumber;
        notes = `${paymentNotes || 'Bank transfer repayment'} · ${bankName} · ${accountName}`;
      } else if (paymentMethod === 'Debit / Credit Card') {
        payerAccount = `**** ${cardNumber.replace(/\D/g, '').slice(-4)}`;
        notes = `${paymentNotes || 'Card repayment'} · ${cardName}`;
      }

      await makeApplicationPayment(payingApp.id, {
        amount: amountNum,
        paymentMethod,
        phoneNumber: payerAccount,
        notes,
        reference: generatedRef
      });

      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');

      // Show receipt modal
      setReceiptData({
        app: payingApp,
        amount: amountNum,
        method: paymentMethod,
        ref: generatedRef,
        timestamp: new Date().toISOString(),
        newBalance
      });

      setPayingApp(null);
    } catch (err: any) {
      console.error('Failed to submit repayment:', err);
      alert(err.message || 'Payment submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 pb-16">
      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <Coins className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">My loan repayments</h1>
            <p className="text-sm text-white/80">See what you owe, pay an installment and download statements.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 bg-brand-strong">
          <Link to="/my-applications" className="cell-btn cell-btn-dark border-l border-white/40">
            <ClipboardCheck /> My applications
          </Link>
          <Link to="/opportunity-hub" className="cell-btn cell-btn-success border-l border-white/40">
            <Building2 /> Find more credit
          </Link>
        </div>
      </div>

      {/* ===== Overview ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Debt overview</h2>
          <small>{portfolioMetrics.totalLoans} loan {portfolioMetrics.totalLoans === 1 ? 'facility' : 'facilities'}</small>
        </div>
        <div className="cell-stats">
          <div>
            <div className="stat-head"><Coins className="h-4 w-4" /> Borrowed</div>
            <div className="stat-value !text-lg 2xl:!text-2xl">{formatRWF(portfolioMetrics.totalDisbursed)}</div>
            <div className="stat-hint">Principal received</div>
          </div>
          <div>
            <div className="stat-head"><TrendingDown className="h-4 w-4 rotate-180" /> Interest</div>
            <div className="stat-value !text-lg text-warning 2xl:!text-2xl">+ {formatRWF(portfolioMetrics.totalInterest)}</div>
            <div className="stat-hint">To repay {formatRWF(portfolioMetrics.totalPayable)}</div>
          </div>
          <div>
            <div className="stat-head"><CheckCircle className="h-4 w-4" /> Repaid</div>
            <div className="stat-value !text-lg text-success 2xl:!text-2xl">{formatRWF(portfolioMetrics.totalPaid)}</div>
            <div className="stat-hint">{portfolioMetrics.repaymentProgress}% of total</div>
          </div>
          <div>
            <div className="stat-head"><Clock className="h-4 w-4" /> Still owed</div>
            <div className="stat-value !text-lg text-brand 2xl:!text-2xl">{formatRWF(portfolioMetrics.totalRemaining)}</div>
            <div className="stat-hint">Principal + interest</div>
          </div>
        </div>
        <div className="border-t border-slate-300 px-4 py-3">
          <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
            <span>
              Overall repayment progress · {portfolioMetrics.fullySettledCount} of {portfolioMetrics.totalLoans} loans fully settled
            </span>
            <span className="font-mono">{portfolioMetrics.repaymentProgress}%</span>
          </div>
          <div className="h-2.5 w-full bg-slate-200">
            <div className="h-full bg-success transition-all" style={{ width: `${portfolioMetrics.repaymentProgress}%` }} />
          </div>
        </div>
      </section>

      {/* ===== Loans ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>My loans ({disbursedLoans.length})</h2>
          <small>Pay · statement per row</small>
        </div>

        <div className="grid grid-cols-3 border-b border-slate-400">
          {[
            { id: 'all' as const, label: 'All loans', active: 'bg-brand text-white' },
            { id: 'active' as const, label: 'Still repaying', active: 'bg-warning text-white' },
            { id: 'repaid' as const, label: 'Fully repaid', active: 'bg-success text-white' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterSettlement(tab.id)}
              className={`min-h-11 border-r border-slate-300 text-sm font-semibold transition last:border-r-0 ${
                filterSettlement === tab.id ? tab.active : 'bg-white text-slate-700 hover:bg-brand-soft hover:text-brand-strong'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="cell-toolbar">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search loan name, bank or reference…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="cell-table min-w-[980px]">
            <thead>
              <tr>
                <th>Loan & lender</th>
                <th className="text-right">Borrowed</th>
                <th className="text-right">Monthly due</th>
                <th className="text-right">Repaid</th>
                <th className="text-right">Still owed</th>
                <th>Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {disbursedLoans.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <Coins className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 font-semibold text-slate-600">
                      {searchTerm || filterSettlement !== 'all' ? 'No loans match these filters.' : 'You have no disbursed loans yet.'}
                    </p>
                    {!(searchTerm || filterSettlement !== 'all') && (
                      <p className="text-sm text-slate-500">Once a lender approves and releases funds, the loan appears here.</p>
                    )}
                    <Link to="/my-applications" className="mt-3 inline-flex cell-btn cell-btn-primary cell-btn-sm">
                      View my applications
                    </Link>
                  </td>
                </tr>
              )}
              {disbursedLoans.map((app) => {
                const { principal: disbursedAmount, interest, rate, term, payable: totalPayable } = getLoanTerms(app);
                const paid = app.totalPaid || 0;
                const remaining = app.remainingBalance !== undefined ? app.remainingBalance : Math.max(0, totalPayable - paid);
                const isFullyRepaid = remaining <= 0 || app.status === 'Completed';
                const percentRepaid = totalPayable > 0 ? Math.min(100, Math.round((paid / totalPayable) * 100)) : 0;
                return (
                  <tr key={app.id}>
                    <td>
                      <div className="font-semibold">{app.opportunityTitle}</div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Building2 className="h-3 w-3 text-brand" />
                        {app.institution || 'Commercial bank partner'} · <span className="font-mono">#{app.id.slice(0, 8)}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-right font-mono">
                      <div className="font-semibold">{formatRWF(disbursedAmount)}</div>
                      <div className="text-xs text-warning">+ {formatRWF(interest)} interest</div>
                      <div className="text-xs text-slate-500">{rate}% p.a. · {term}M</div>
                    </td>
                    <td className="whitespace-nowrap text-right font-mono">
                      <div className="font-semibold text-brand">{formatRWF(app.monthlyInstallment || Math.round(totalPayable / (app.termMonths || 12)))}</div>
                      <div className="flex items-center justify-end gap-1 text-xs text-slate-500">
                        <Calendar className="h-3 w-3" /> {app.nextDueDate || 'Monthly'}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-right font-mono">
                      <div className="font-semibold text-success">{formatRWF(paid)}</div>
                      <div className="mt-1 flex items-center justify-end gap-1.5">
                        <div className="h-1.5 w-16 bg-slate-200">
                          <div className="h-full bg-success" style={{ width: `${percentRepaid}%` }} />
                        </div>
                        <span className="text-xs font-semibold text-slate-600">{percentRepaid}%</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-right font-mono">
                      <div className={`font-semibold ${remaining > 0 ? '' : 'text-success'}`}>{formatRWF(remaining)}</div>
                      <div className="text-xs text-slate-500">{remaining > 0 ? `of ${formatRWF(totalPayable)}` : 'Nothing owed'}</div>
                    </td>
                    <td>
                      {isFullyRepaid ? (
                        <StatusBadge status="paid" size="sm" />
                      ) : paid > 0 ? (
                        <StatusBadge status="partial" label={`Partial (${percentRepaid}%)`} size="sm" />
                      ) : (
                        <StatusBadge status="unpaid" size="sm" />
                      )}
                    </td>
                    <td className="text-center">
                      <div className="inline-flex">
                        {!isFullyRepaid && (
                          <button
                            type="button"
                            onClick={() => handleOpenPayment(app)}
                            className="cell-btn cell-btn-sm bg-success text-white hover:bg-success-hover"
                          >
                            <CreditCard /> Pay
                          </button>
                        )}
                        <button type="button" onClick={() => setStatementApp(app)} className="cell-btn cell-btn-primary cell-btn-sm">
                          <FileText /> Statement
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 1. MAKE REPAYMENT MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {payingApp && (() => {
          const remaining = payingApp.remainingBalance !== undefined ? payingApp.remainingBalance : (payingApp.totalPayable || 5000000);
          const installment = payingApp.monthlyInstallment || 450000;
          const amountNum = parseFloat(paymentAmount) || 0;
          const balanceAfter = Math.max(0, remaining - amountNum);
          const exceedsBalance = amountNum > remaining;
          const isMtn = paymentMethod === 'MTN Mobile Money';
          const isAirtel = paymentMethod === 'Airtel Money';
          const isBank = paymentMethod === 'Bank Transfer (RTGS / Internal)';
          const isCard = paymentMethod === 'Debit / Credit Card';
          const inputCls = 'w-full h-12 px-4 rounded-xl border-2 border-slate-200 bg-white text-base text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 transition';
          const labelCls = 'text-sm font-medium text-slate-700';

          const presets = [
            { label: 'This month', hint: '1 installment', value: Math.min(installment, remaining) },
            { label: 'Two months', hint: '2 installments', value: Math.min(installment * 2, remaining) },
            { label: 'Pay it all', hint: 'Clear the loan', value: remaining, highlight: true }
          ];

          const methods = [
            { id: 'MTN Mobile Money', label: 'MTN MoMo', sub: 'Instant', icon: Smartphone, tone: 'bg-amber-100 text-amber-600' },
            { id: 'Airtel Money', label: 'Airtel Money', sub: 'Instant', icon: Smartphone, tone: 'bg-rose-100 text-rose-600' },
            { id: 'Bank Transfer (RTGS / Internal)', label: 'Bank transfer', sub: 'Same day', icon: Building2, tone: 'bg-sky-100 text-sky-600' },
            { id: 'Debit / Credit Card', label: 'Bank card', sub: 'Visa / Mastercard', icon: CreditCard, tone: 'bg-emerald-100 text-emerald-600' }
          ];

          return (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 24, scale: 0.97 }}
                transition={{ type: 'spring', damping: 26, stiffness: 300 }}
                className="w-full max-w-xl rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[94vh] flex flex-col"
              >
                {/* Modal Header */}
                <div className="p-5 border-b border-slate-200 bg-header text-white flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-white/10 text-emerald-400">
                      <Coins className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider">
                        Make Loan Repayment
                      </h3>
                      <p className="text-xs text-slate-300">
                        {payingApp.opportunityTitle} · Ref #{payingApp.id.slice(0, 8)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPayingApp(null)}
                    className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmitRepayment} className="flex flex-col min-h-0 flex-1">
                  <div className="px-7 py-7 space-y-8 overflow-y-auto">
                    {/* Financial Overview Card */}
                    <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                          Remaining Balance
                        </span>
                        <span className="text-sm font-bold text-slate-900 font-mono">
                          {formatRWF(remaining)}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                          Monthly Installment
                        </span>
                        <span className="text-sm font-bold text-brand-hover font-mono">
                          {formatRWF(installment)}
                        </span>
                      </div>
                    </div>

                    {/* Step 1 — Amount */}
                    <section className="space-y-4">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 text-sm font-bold flex items-center justify-center">1</span>
                        <h4 className="text-base font-semibold text-slate-900">How much do you want to pay?</h4>
                      </div>

                      <div className="rounded-2xl border-2 border-slate-200 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-100 transition px-5 py-4 flex items-center gap-3">
                        <span className="text-lg font-semibold text-slate-400">RWF</span>
                        <input
                          type="number"
                          min="1000"
                          inputMode="numeric"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          className="flex-1 min-w-0 bg-transparent text-3xl font-bold font-mono text-slate-900 focus:outline-none"
                          placeholder="0"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        {presets.map((p) => {
                          const selected = amountNum === p.value;
                          return (
                            <button
                              key={p.label}
                              type="button"
                              onClick={() => setPaymentAmount(String(p.value))}
                              className={`rounded-2xl border-2 px-3 py-3.5 text-left transition ${
                                selected
                                  ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                                  : p.highlight
                                    ? 'border-emerald-200 bg-emerald-50/40 hover:border-emerald-400'
                                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              <span className="text-sm font-semibold text-slate-900 block">{p.label}</span>
                              <span className="text-xs text-slate-500 block mt-0.5">{p.hint}</span>
                              <span className="text-xs font-mono font-semibold text-emerald-700 block mt-1.5 truncate">
                                {formatRWF(p.value)}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {exceedsBalance && (
                        <p className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 rounded-xl px-4 py-3">
                          <Info className="w-4 h-4 mt-0.5 shrink-0" />
                          This is more than your remaining balance of {formatRWF(remaining)}.
                        </p>
                      )}
                    </section>

                    {/* Step 2 — Method */}
                    <section className="space-y-4">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 text-sm font-bold flex items-center justify-center">2</span>
                        <h4 className="text-base font-semibold text-slate-900">Choose how to pay</h4>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {methods.map((m) => {
                          const isSelected = paymentMethod === m.id;
                          const Icon = m.icon;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setPaymentMethod(m.id)}
                              className={`relative rounded-2xl border-2 p-4 text-left flex items-center gap-3 transition ${
                                isSelected
                                  ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${m.tone}`}>
                                <Icon className="w-5 h-5" />
                              </span>
                              <span className="min-w-0">
                                <span className="text-sm font-semibold text-slate-900 block">{m.label}</span>
                                <span className="text-xs text-slate-500 block">{m.sub}</span>
                              </span>
                              {isSelected && (
                                <CheckCircle className="w-5 h-5 text-emerald-600 absolute top-3 right-3" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Method-specific fields */}
                      <motion.div
                        key={paymentMethod}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-4"
                      >
                        {(isMtn || isAirtel) && (
                          <label className="block space-y-1.5">
                            <span className={labelCls}>
                              {isMtn ? 'MTN MoMo number' : 'Airtel Money number'}
                            </span>
                            <input
                              type="tel"
                              inputMode="numeric"
                              value={phoneNumber}
                              onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                              placeholder={isMtn ? '078 123 4567' : '073 123 4567'}
                              pattern={isMtn ? '07[89][0-9]{7}' : '07[23][0-9]{7}'}
                              title={isMtn ? 'Enter a 10-digit MTN number starting with 078 or 079' : 'Enter a 10-digit Airtel number starting with 072 or 073'}
                              className={`${inputCls} font-mono`}
                              required
                            />
                            <span className="text-xs text-slate-500 block">
                              You will get a prompt on this phone to approve the payment with your PIN.
                            </span>
                          </label>
                        )}

                        {isBank && (
                          <>
                            <label className="block space-y-1.5">
                              <span className={labelCls}>Bank name</span>
                              <select
                                value={bankName}
                                onChange={(e) => setBankName(e.target.value)}
                                className={inputCls}
                                required
                              >
                                <option value="" disabled>Select your bank</option>
                                {['Bank of Kigali', 'I&M Bank Rwanda', 'Equity Bank Rwanda', 'Access Bank Rwanda', 'Ecobank Rwanda', 'BPR Bank Rwanda', 'KCB Bank Rwanda', 'NCBA Bank Rwanda', 'GT Bank Rwanda', 'Other'].map((b) => (
                                  <option key={b} value={b}>{b}</option>
                                ))}
                              </select>
                            </label>
                            <label className="block space-y-1.5">
                              <span className={labelCls}>Account holder name</span>
                              <input
                                type="text"
                                value={accountName}
                                onChange={(e) => setAccountName(e.target.value)}
                                placeholder="Name on the bank account"
                                className={inputCls}
                                required
                              />
                            </label>
                            <label className="block space-y-1.5">
                              <span className={labelCls}>Account number</span>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={accountNumber}
                                onChange={(e) => setAccountNumber(e.target.value.replace(/[^\d-]/g, ''))}
                                placeholder="Enter your account number"
                                minLength={6}
                                className={`${inputCls} font-mono`}
                                required
                              />
                            </label>
                          </>
                        )}

                        {isCard && (
                          <>
                            <label className="block space-y-1.5">
                              <span className={labelCls}>Name on card</span>
                              <input
                                type="text"
                                autoComplete="cc-name"
                                value={cardName}
                                onChange={(e) => setCardName(e.target.value)}
                                placeholder="As printed on the card"
                                className={inputCls}
                                required
                              />
                            </label>
                            <label className="block space-y-1.5">
                              <span className={labelCls}>Card number</span>
                              <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="cc-number"
                                value={cardNumber}
                                onChange={(e) => {
                                  const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                                  setCardNumber(digits.replace(/(\d{4})(?=\d)/g, '$1 '));
                                }}
                                placeholder="1234 5678 9012 3456"
                                pattern="(\d{4} ){3}\d{4}"
                                title="Enter the 16-digit card number"
                                className={`${inputCls} font-mono tracking-wider`}
                                required
                              />
                            </label>
                            <div className="grid grid-cols-2 gap-4">
                              <label className="block space-y-1.5">
                                <span className={labelCls}>Expiry date</span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="cc-exp"
                                  value={cardExpiry}
                                  onChange={(e) => {
                                    const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                                    setCardExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                                  }}
                                  placeholder="MM/YY"
                                  pattern="(0[1-9]|1[0-2])/\d{2}"
                                  title="Use MM/YY"
                                  className={`${inputCls} font-mono`}
                                  required
                                />
                              </label>
                              <label className="block space-y-1.5">
                                <span className={labelCls}>CVV</span>
                                <input
                                  type="password"
                                  inputMode="numeric"
                                  autoComplete="cc-csc"
                                  value={cardCvv}
                                  onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                  placeholder="3 digits"
                                  pattern="\d{3,4}"
                                  title="3 or 4 digits on the back of the card"
                                  className={`${inputCls} font-mono`}
                                  required
                                />
                              </label>
                            </div>
                          </>
                        )}
                      </motion.div>
                    </section>
                  </div>

                  {/* Summary & action */}
                  <div className="px-7 py-5 border-t border-slate-100 bg-slate-50/80 space-y-4 shrink-0">
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <span className="text-sm text-slate-500 block">You are paying</span>
                        <span className="text-2xl font-bold font-mono text-slate-900">{formatRWF(amountNum)}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm text-slate-500 block">Balance after</span>
                        <span className={`text-base font-semibold font-mono ${balanceAfter === 0 ? 'text-emerald-600' : 'text-slate-700'}`}>
                          {balanceAfter === 0 ? 'Fully repaid 🎉' : formatRWF(balanceAfter)}
                        </span>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting || amountNum <= 0}
                      className="w-full h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-base font-semibold shadow-lg shadow-emerald-600/25 border-none flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        'Processing payment…'
                      ) : (
                        <>
                          Pay {formatRWF(amountNum)}
                          <ArrowRight className="w-5 h-5" />
                        </>
                      )}
                    </Button>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs text-slate-500">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        Secure, encrypted payment
                      </span>
                      <button
                        type="button"
                        onClick={() => setPayingApp(null)}
                        className="text-sm font-medium text-slate-500 hover:text-slate-800 transition"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </form>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 2. REPAYMENT STATEMENT MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {statementApp && (() => {
          const { principal: disbursedAmount, interest, rate, term, payable: totalPayable } = getLoanTerms(statementApp);
          const totalPaid = statementApp.totalPaid || 0;
          const remaining = statementApp.remainingBalance !== undefined ? statementApp.remainingBalance : Math.max(0, totalPayable - totalPaid);
          const isFullyRepaid = remaining <= 0 || statementApp.status === 'Completed';
          const payments = statementApp.payments || [];

          return (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="square-cells flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden border border-brand-strong bg-white shadow-modal"
              >
                {/* Statement Header Controls */}
                <div className="flex shrink-0 items-center justify-between bg-brand-strong p-4 text-white">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-white/10 text-emerald-400">
                      <FileText className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider">
                        Official Loan Repayment Statement
                      </h3>
                      <p className="text-xs text-slate-300">
                        {statementApp.opportunityTitle} · Facility #{statementApp.id}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Statement</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatementApp(null)}
                      className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Printable Statement Canvas */}
                <div className="review-cells space-y-6 overflow-y-auto bg-white p-6 text-sm">
                  {/* Bank & Borrower Dossier Box */}
                  <div className="flex flex-col sm:flex-row justify-between gap-4 pb-4 border-b-2 border-slate-800">
                    <div>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Lending Institution</span>
                      <h4 className="text-base font-bold text-slate-900 mt-0.5">
                        {statementApp.institution || 'Commercial Banking Partner'}
                      </h4>
                      <p className="text-xs text-slate-500">Commercial Credit &amp; Clearing Division</p>
                      <p className="text-xs text-slate-500">Kigali Financial District, Rwanda</p>
                    </div>

                    <div className="sm:text-right">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Borrower Dossier</span>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5">{activeSme.name}</h4>
                      <p className="text-xs text-slate-500">Sector: {activeSme.sector}</p>
                      <p className="text-xs text-slate-500">Statement Date: {new Date().toLocaleDateString()}</p>
                    </div>
                  </div>

                  {/* Repayment Status Ribbon */}
                  <div className={`p-3.5 rounded-xl border flex items-center justify-between ${
                    isFullyRepaid
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-sky-50 border-sky-200 text-sky-900'
                  }`}>
                    <div className="flex items-center gap-2">
                      <span className={`p-1.5 rounded-lg ${isFullyRepaid ? 'bg-emerald-600 text-white' : 'bg-brand text-white'}`}>
                        {isFullyRepaid ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                      </span>
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider block">
                          {isFullyRepaid ? 'Settled in Full (Zero Debt)' : 'Active Good Standing'}
                        </span>
                        <span className="text-xs opacity-80">
                          {isFullyRepaid
                            ? 'All principal and agreed interest obligations have been cleared.'
                            : 'Installments serviced according to registered repayment schedule.'}
                        </span>
                      </div>
                    </div>
                    <span className="text-sm font-bold font-mono">
                      {isFullyRepaid ? '100% Repaid' : `${totalPayable > 0 ? Math.round((totalPaid / totalPayable) * 100) : 0}% Paid`}
                    </span>
                  </div>

                  {/* 4 Financial Tiles */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Disbursed Principal</span>
                      <span className="text-sm font-bold font-mono text-slate-900 block mt-0.5">
                        {formatRWF(disbursedAmount)}
                      </span>
                      <span className="text-xs text-slate-400">{term} Months Term</span>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Monthly Installment</span>
                      <span className="text-sm font-bold font-mono text-brand-hover block mt-0.5">
                        {formatRWF(statementApp.monthlyInstallment || Math.round(totalPayable / term))}
                      </span>
                      <span className="text-xs text-slate-400">Due monthly</span>
                    </div>

                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                      <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">Total Repaid</span>
                      <span className="text-sm font-bold font-mono text-emerald-700 block mt-0.5">
                        {formatRWF(totalPaid)}
                      </span>
                      <span className="text-xs text-emerald-600">{payments.length} Payments recorded</span>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Remaining Balance</span>
                      <span className={`text-sm font-bold font-mono block mt-0.5 ${remaining > 0 ? 'text-slate-900' : 'text-emerald-600'}`}>
                        {formatRWF(remaining)}
                      </span>
                      <span className="text-xs text-slate-400">{remaining > 0 ? 'Current liability' : 'Fully Cleared'}</span>
                    </div>
                  </div>

                  {/* How the amount owed is calculated */}
                  <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/60 space-y-1.5">
                    <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block">
                      How your total is calculated (flat interest)
                    </span>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-slate-800">
                      <span>{formatRWF(disbursedAmount)} <span className="font-sans text-slate-500">principal</span></span>
                      <span className="text-slate-400">+</span>
                      <span className="text-amber-700 font-bold">{formatRWF(interest)} <span className="font-sans font-normal text-slate-500">interest</span></span>
                      <span className="text-slate-400">=</span>
                      <span className="font-bold text-slate-900">{formatRWF(totalPayable)} <span className="font-sans font-normal text-slate-500">to repay</span></span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Interest = principal × {rate}% × ({term} ÷ 12 months). It is charged once on the full amount and spread evenly across {term} installments.
                    </p>
                  </div>

                  {/* Itemized Payments History Table */}
                  <div className="space-y-2">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center justify-between">
                      <span>Itemized Repayments Audit Trail</span>
                      <span className="text-xs text-slate-400 font-normal">
                        Elevata Central Clearing Verification
                      </span>
                    </h5>

                    {payments.length === 0 ? (
                      <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-xl text-slate-500">
                        <Coins className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                        <span className="text-xs font-medium block">No payment records logged yet.</span>
                        <span className="text-xs text-slate-400">Installments will appear here once submitted.</span>
                      </div>
                    ) : (
                      <div className="border border-slate-200 rounded-xl overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                              <th className="p-2.5">Date &amp; Time</th>
                              <th className="p-2.5">Channel / Method</th>
                              <th className="p-2.5">Reference ID</th>
                              <th className="p-2.5 text-right">Amount Paid</th>
                              <th className="p-2.5 text-right">Remaining Principal</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono">
                            {(() => {
                              let runningBalance = totalPayable;
                              return payments.map((p, idx) => {
                                runningBalance = Math.max(0, runningBalance - p.amount);
                                return (
                                  <tr key={p.id || idx} className="hover:bg-slate-50">
                                    <td className="p-2.5 text-slate-700">
                                      {p.paidAt ? new Date(p.paidAt).toLocaleString() : 'Recent'}
                                    </td>
                                    <td className="p-2.5 text-slate-900 font-sans font-semibold">
                                      {p.method}
                                    </td>
                                    <td className="p-2.5 text-slate-500">
                                      {p.reference || `REF-${idx + 1}`}
                                    </td>
                                    <td className="p-2.5 text-right font-bold text-emerald-600">
                                      +{formatRWF(p.amount)}
                                    </td>
                                    <td className="p-2.5 text-right font-bold text-slate-900">
                                      {formatRWF(runningBalance)}
                                    </td>
                                  </tr>
                                );
                              });
                            })()}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="p-4 border-t border-slate-200 bg-white flex justify-between items-center shrink-0">
                  <p className="text-xs text-slate-400">
                    Official financial statement certified by Elevata SME Clearing Engine.
                  </p>
                  <Button
                    type="button"
                    onClick={() => setStatementApp(null)}
                    className="bg-brand hover:bg-brand-hover text-white font-bold text-xs h-9 px-6 border-none"
                  >
                    Close Statement
                  </Button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 3. PAYMENT RECEIPT MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {receiptData && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="square-cells w-full max-w-md space-y-5 overflow-hidden border border-success border-t-4 bg-white p-6 shadow-modal"
            >
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                  <CheckCircle className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Repayment Authorized Successfully
                </h3>
                <p className="text-xs text-slate-500">
                  Your loan payment has been recorded and committed to the bank clearing ledger.
                </p>
              </div>

              {/* Receipt Summary Card */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 font-mono text-xs">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-sans">Payment Ref:</span>
                  <span className="font-bold text-slate-900">{receiptData.ref}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-sans">Facility:</span>
                  <span className="font-sans font-bold text-slate-900 text-right truncate max-w-[180px]">
                    {receiptData.app.opportunityTitle}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-sans">Channel:</span>
                  <span className="font-sans font-bold text-slate-900">{receiptData.method}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-sans">Amount Paid:</span>
                  <span className="text-emerald-600 font-bold text-sm">
                    {formatRWF(receiptData.amount)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-sans">New Balance:</span>
                  <span className="text-slate-900 font-bold">
                    {formatRWF(receiptData.newBalance)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs h-9"
                >
                  <Printer className="w-3.5 h-3.5 mr-1.5" />
                  Print Receipt
                </Button>
                <Button
                  type="button"
                  onClick={() => setReceiptData(null)}
                  className="flex-1 bg-brand hover:bg-brand-hover text-white font-bold text-xs h-9 border-none"
                >
                  Done
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

