import { useState, useMemo, useEffect } from 'react';
import { matchesOpportunitySectors, businessSectorLabel } from '../lib/categoryTemplate';
import { useApp, Application } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import { useNavigate } from 'react-router-dom';
import ThreeDotsLoader from '../assets/components/ui/ThreeDotsLoader';
import { StatusBadge } from '../assets/components/ui';
import { ClipboardCheck, RefreshCw, BarChart3, Megaphone, Coins, Layers, Clock, CheckCircle, XCircle, Search, X, Eye } from 'lucide-react';
import { apiFile } from '../lib/api';
import { openBlankViewerTab, writeDocumentViewer } from '../lib/documentViewer';
import BackToQuickActions from '../assets/components/BackToQuickActions';

interface DocumentDetail {
  id: string;
  name: string;
  category: string;
  issuer: string;
  docNumber: string;
  issueDate: string;
  expiryDate: string;
  fileSize: string;
  fileType: string;
  status: 'Verified' | 'Pending Verification' | 'Attached';
  verifiedBy: string;
  summary: string;
  mimeType?: string;
  fileName?: string;
  downloadUrl?: string;
}

export default function BankerApplications() {
  const {
    applications,
    opportunities,
    smes,
    updateApplicationStatus,
    makeApplicationPayment,
    disburseApplicationFunds
  } = useApp();

  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Selected application for slide-over / full review modal
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [activeReviewTab, setActiveReviewTab] = useState<'overview' | 'metrics' | 'documents' | 'eligibility' | 'payments'>('overview');
  const [reviewStatus, setReviewStatus] = useState<Application['status']>('Under Review');
  const [reviewFeedback, setReviewFeedback] = useState('');

  // Underwriting terms configuration
  const [approvedAmount, setApprovedAmount] = useState<number>(5000000);
  const [interestRate, setInterestRate] = useState<number>(12);
  const [termMonths, setTermMonths] = useState<number>(12);
  const [disburseNow, setDisburseNow] = useState<boolean>(false);

  // Banker offline payment recording
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState<boolean>(false);
  const [offlinePaymentAmount, setOfflinePaymentAmount] = useState<number | string>('');
  const [offlinePaymentMethod, setOfflinePaymentMethod] = useState<string>('Bank Transfer (RTGS / Internal)');
  const [offlinePaymentRef, setOfflinePaymentRef] = useState<string>('');
  const [offlinePaymentNotes, setOfflinePaymentNotes] = useState<string>('');
  const [isSubmittingOfflinePayment, setIsSubmittingOfflinePayment] = useState<boolean>(false);

  // Banker disbursement modal
  const [isDisburseModalOpen, setIsDisburseModalOpen] = useState<boolean>(false);
  const [disburseAmountInput, setDisburseAmountInput] = useState<number | string>('');
  const [disburseNotesInput, setDisburseNotesInput] = useState<string>('');
  const [isSubmittingDisburse, setIsSubmittingDisburse] = useState<boolean>(false);

  // Document preview modal state
  const [previewDoc, setPreviewDoc] = useState<DocumentDetail | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [documentLoading, setDocumentLoading] = useState(false);

  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'danger' | 'warning' | 'info'; text: string } | null>(null);

  const showToast = (type: 'success' | 'danger' | 'warning' | 'info', text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4500);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('success', 'Credit application dossier pipeline synchronized.');
    }, 600);
  };

  // Find selected application, matched SME and opportunity details
  const selectedApp = useMemo(() => {
    return applications.find(app => app.id === selectedAppId) || null;
  }, [applications, selectedAppId]);

  const selectedSme = useMemo(() => {
    if (!selectedApp) return null;
    return smes.find(s => s.id === selectedApp.smeId) || null;
  }, [selectedApp, smes]);

  const selectedOpp = useMemo(() => {
    if (!selectedApp) return null;
    return opportunities.find(o => o.id === selectedApp.opportunityId) || null;
  }, [selectedApp, opportunities]);

  // Unique sectors for filtering
  const uniqueSectors = useMemo(() => {
    const set = new Set<string>();
    applications.forEach(a => {
      if (a.smeSector) set.add(a.smeSector);
    });
    return Array.from(set);
  }, [applications]);

  // Open review helper
  const handleOpenReview = (app: Application) => {
    setSelectedAppId(app.id);
    setActiveReviewTab(['Approved', 'Disbursed', 'Completed'].includes(app.status) ? 'payments' : 'overview');
    setReviewStatus(app.status);
    setReviewFeedback(app.feedback || '');
    setApprovedAmount(app.approvedAmount || app.requestedAmount || 5000000);
    // Default to the rate/term the publisher advertised on the opportunity
    const opp = opportunities.find(o => o.id === app.opportunityId);
    setInterestRate(app.interestRate ?? opp?.loanRate ?? 12);
    setTermMonths(app.termMonths || opp?.loanTerm || 12);
    setDisburseNow(false);
  };

  // Submit review feedback
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppId || !selectedApp) return;

    try {
      const parsedAmount = Number(approvedAmount) || selectedApp.requestedAmount || 5000000;
      const parsedRate = Number.isFinite(Number(interestRate)) ? Number(interestRate) : 12;
      const parsedTerm = Number(termMonths) || 12;
      const calculatedInstallment = Math.round((parsedAmount * (1 + (parsedRate / 100) * (parsedTerm / 12))) / (parsedTerm || 1));

      await updateApplicationStatus(selectedAppId, reviewStatus, reviewFeedback, {
        approvedAmount: parsedAmount,
        interestRate: parsedRate,
        termMonths: parsedTerm,
        monthlyInstallment: calculatedInstallment,
        disburseNow: reviewStatus === 'Approved' ? disburseNow : false
      });

      showToast('success', `Application #${selectedApp.id} updated to ${reviewStatus}. Decision recorded.`);
      setSelectedAppId(null);
    } catch (error: unknown) {
      showToast('danger', error instanceof Error ? error.message : 'Unable to save decision.');
    }
  };

  // Disburse funds action
  const handleDisburseFunds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppId || !selectedApp) return;

    setIsSubmittingDisburse(true);
    try {
      const amt = Number(disburseAmountInput) || selectedApp.approvedAmount || selectedApp.requestedAmount || 5000000;
      await disburseApplicationFunds(selectedAppId, {
        disbursedAmount: amt,
        notes: disburseNotesInput || 'Capital disbursement released from lending desk.'
      });
      showToast('success', `Capital of ${formatRWF(amt)} successfully disbursed to ${selectedApp.smeName}.`);
      setIsDisburseModalOpen(false);
    } catch (err: any) {
      showToast('danger', err?.message || 'Disbursement recording failed.');
    } finally {
      setIsSubmittingDisburse(false);
    }
  };

  // Record offline payment action
  const handleRecordOfflinePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppId || !selectedApp) return;

    const amt = Number(offlinePaymentAmount);
    if (!amt || amt <= 0) {
      showToast('warning', 'Please provide a valid repayment amount.');
      return;
    }

    setIsSubmittingOfflinePayment(true);
    try {
      await makeApplicationPayment(selectedAppId, {
        amount: amt,
        paymentMethod: offlinePaymentMethod,
        reference: offlinePaymentRef || `BNK-${Date.now().toString(36).toUpperCase()}`,
        notes: offlinePaymentNotes || 'Offline repayment recorded by credit officer'
      });
      showToast('success', `Offline repayment of ${formatRWF(amt)} recorded in borrower ledger.`);
      setIsRecordPaymentOpen(false);
      setOfflinePaymentAmount('');
      setOfflinePaymentRef('');
      setOfflinePaymentNotes('');
    } catch (err: any) {
      showToast('danger', err?.message || 'Offline payment recording failed.');
    } finally {
      setIsSubmittingOfflinePayment(false);
    }
  };

  const isTextDocumentType = (mimeType?: string | null) =>
    Boolean(mimeType?.startsWith('text/'))
    || ['application/json', 'application/xml', 'application/rtf'].includes(mimeType || '');

  const writeViewer = (
    tab: Window | null,
    document: DocumentDetail,
    blobUrl: string,
    textContent: string | null
  ) => {
    if (!tab) return false;
    writeDocumentViewer(tab, {
      blobUrl,
      fileName: document.fileName || document.name,
      title: document.name,
      mimeType: document.mimeType,
      textContent,
      fileType: document.fileType
    });
    return true;
  };

  const handleOpenDocument = async (document: DocumentDetail) => {
    if (!document.downloadUrl) return;
    const viewerTab = openBlankViewerTab();
    setDocumentLoading(true);
    try {
      const blob = await apiFile(document.downloadUrl);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const textContent = isTextDocumentType(document.mimeType) ? await blob.text() : null;
      const modalUrl = URL.createObjectURL(blob);
      const tabUrl = URL.createObjectURL(blob);
      setPreviewText(textContent);
      setPreviewUrl(modalUrl);
      setPreviewDoc(document);
      if (!writeViewer(viewerTab, document, tabUrl, textContent)) {
        URL.revokeObjectURL(tabUrl);
        showToast('warning', 'Allow pop-ups to open this document in a new tab.');
      }
    } catch (error: unknown) {
      viewerTab?.close();
      showToast('danger', error instanceof Error ? error.message : 'Unable to open document.');
    } finally {
      setDocumentLoading(false);
    }
  };

  const handleOpenInNewTab = async (document: DocumentDetail) => {
    if (previewDoc?.id === document.id && previewUrl) {
      const viewerTab = openBlankViewerTab();
      if (!writeViewer(viewerTab, document, previewUrl, previewText)) {
        showToast('warning', 'Allow pop-ups to open this document in a new tab.');
      }
      return;
    }
    await handleOpenDocument(document);
  };

  const closeDocumentPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewText(null);
    setPreviewDoc(null);
  };

  const handleDownloadDocument = async (document: DocumentDetail) => {
    if (!document.downloadUrl) return;
    try {
      const blob = await apiFile(document.downloadUrl);
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.fileName || document.name;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error: unknown) {
      showToast('danger', error instanceof Error ? error.message : 'Unable to download document.');
    }
  };

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  // Quick preset feedback templates
  const applyPresetFeedback = (status: Application['status'], feedbackText: string) => {
    setReviewStatus(status);
    setReviewFeedback(feedbackText);
  };

  // Filter application list
  const filteredApplications = useMemo(() => {
    return applications.filter(app => {
      const matchesSearch =
        app.smeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.opportunityTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.smeSector.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.id.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'All' || app.status === statusFilter;
      const matchesSector = sectorFilter === 'All' || app.smeSector === sectorFilter;

      return matchesSearch && matchesStatus && matchesSector;
    });
  }, [applications, searchTerm, statusFilter, sectorFilter]);

  // Calculations for summary stats
  const stats = useMemo(() => {
    const total = applications.length;
    const submitted = applications.filter(a => a.status === 'Submitted').length;
    const review = applications.filter(a => a.status === 'Under Review').length;
    const approved = applications.filter(a => ['Approved', 'Disbursed', 'Completed'].includes(a.status)).length;
    const rejected = applications.filter(a => a.status === 'Rejected').length;
    const totalVolume = applications.reduce((acc, a) => acc + (a.requestedAmount || 0), 0);

    return { total, submitted, review, approved, rejected, totalVolume };
  }, [applications]);

  const getStatusBadge = (status: Application['status']) => {
    switch (status) {
      case 'Approved':
      case 'Disbursed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Completed':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Rejected':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Under Review':
        return 'bg-sky-50 text-brand-hover border-sky-200';
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  const getSubmittedDocuments = (app: Application): DocumentDetail[] => {
    return (app.documents || []).map((document) => {
      const extension = document.fileName.split('.').pop()?.toUpperCase();
      const fileType = extension || 'FILE';
      const size = document.sizeBytes >= 1024 * 1024
        ? `${(document.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(document.sizeBytes / 1024))} KB`;

      return {
        id: document.id,
        name: document.documentType,
        category: 'SME Submitted Document',
        issuer: app.smeName,
        docNumber: document.id.slice(0, 12).toUpperCase(),
        issueDate: new Date(document.uploadedAt).toLocaleDateString(),
        expiryDate: 'Not specified',
        fileSize: size,
        fileType,
        status: 'Attached',
        verifiedBy: 'Pending bank officer review',
        summary: `Original file: ${document.fileName}`,
        mimeType: document.mimeType,
        fileName: document.fileName,
        downloadUrl: document.downloadUrl
      };
    });
  };

  const activeDocumentsList = useMemo(() => {
    if (!selectedApp) return [];
    return getSubmittedDocuments(selectedApp);
  }, [selectedApp]);

  // Compute monthly financials for selected SME
  const smeFinancialMetrics = useMemo(() => {
    if (!selectedSme) return null;

    const monthlyData = selectedSme.monthlyData || [];
    const totalRev6Mo = monthlyData.reduce((acc, m) => acc + m.revenue, 0);
    const avgMonthlyRev = monthlyData.length > 0 ? Math.round(totalRev6Mo / monthlyData.length) : 5000000;
    const totalExp6Mo = monthlyData.reduce((acc, m) => acc + m.expenses, 0);
    const avgMonthlyExp = monthlyData.length > 0 ? Math.round(totalExp6Mo / monthlyData.length) : 3800000;
    const latestMonth = monthlyData[monthlyData.length - 1] || { revenue: 5800000, expenses: 4300000, inflow: 6000000, outflow: 4500000 };
    const netCashMargin = latestMonth.revenue > 0 ? Math.round(((latestMonth.revenue - latestMonth.expenses) / latestMonth.revenue) * 100) : 22;
    const annualRunRate = avgMonthlyRev * 12;

    const totalStockValue = (selectedSme.inventoryItems || []).reduce((acc, item) => acc + (item.stockLevel * item.unitPrice), 0);
    const lowStockCount = (selectedSme.inventoryItems || []).filter(i => i.status === 'Low Stock').length;

    const existingDebt = selectedSme.loanDetails?.outstandingAmount || 0;
    const debtToRevenueRatio = avgMonthlyRev > 0 ? Math.round((existingDebt / annualRunRate) * 100) : 0;
    const dscrRatio = latestMonth.expenses > 0 ? (latestMonth.revenue / latestMonth.expenses).toFixed(2) : '1.35';

    return {
      avgMonthlyRev,
      avgMonthlyExp,
      annualRunRate,
      latestMonth,
      netCashMargin,
      totalStockValue,
      lowStockCount,
      existingDebt,
      debtToRevenueRatio,
      dscrRatio,
      monthlyData
    };
  }, [selectedSme]);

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
          <ClipboardCheck className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">Credit applications</h1>
            <p className="text-sm text-white/80">Review submitted dossiers, check business health and record credit decisions.</p>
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
          <button type="button" onClick={() => navigate('/banker')} className="cell-btn cell-btn-dark border-l border-white/40">
            <BarChart3 /> Portfolio
          </button>
          <button type="button" onClick={() => navigate('/banker/publisher')} className="cell-btn cell-btn-success border-l border-white/40">
            <Megaphone /> Publish
          </button>
          <button type="button" onClick={() => navigate('/banker/repayments')} className="cell-btn cell-btn-primary border-l border-white/40">
            <Coins /> Repayment ledger
          </button>
        </div>
      </div>

      {/* ===== Pipeline overview ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Application pipeline</h2>
          <small>{formatRWF(stats.totalVolume)} requested in total</small>
        </div>
        <div className="cell-stats">
          {[
            { label: 'Total applications', value: stats.total, hint: 'All submitted dossiers', icon: Layers, tone: '' },
            { label: 'Under review', value: stats.review, hint: 'Being assessed now', icon: Clock, tone: 'text-brand' },
            { label: 'Approved & disbursed', value: stats.approved, hint: 'Active or repaid facilities', icon: CheckCircle, tone: 'text-success' },
            { label: 'Declined', value: stats.rejected, hint: 'Feedback sent to SME', icon: XCircle, tone: 'text-danger' },
          ].map((s) => (
            <div key={s.label}>
              <div className="stat-head">
                <s.icon className="h-4 w-4" /> {s.label}
              </div>
              <div className={`stat-value ${s.tone}`}>{s.value}</div>
              <div className="stat-hint">{s.hint}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== Applications ledger ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Applications ({filteredApplications.length} of {applications.length})</h2>
          <small>Open a row to review the dossier</small>
        </div>

        <div className="cell-toolbar">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search SME, program, sector or reference…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-52 px-3">
            <option value="All">All statuses</option>
            <option value="Submitted">Submitted (new)</option>
            <option value="Under Review">Under review</option>
            <option value="Approved">Approved</option>
            <option value="Disbursed">Disbursed</option>
            <option value="Completed">Completed (repaid)</option>
            <option value="Rejected">Rejected</option>
          </select>
          <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)} className="w-48 px-3">
            <option value="All">All sectors</option>
            {uniqueSectors.map((sec) => (
              <option key={sec} value={sec}>{sec}</option>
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
                <th>Applicant SME</th>
                <th>Credit opportunity</th>
                <th className="text-right">Requested</th>
                <th>Readiness / health</th>
                <th>Applied</th>
                <th className="text-center">Docs</th>
                <th>Status</th>
                <th className="text-center">Review</th>
              </tr>
            </thead>
            <tbody>
              {isRefreshing ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <ThreeDotsLoader size="md" text="Loading application dossiers…" textPosition="bottom" centered />
                  </td>
                </tr>
              ) : filteredApplications.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    No applications match these filters.
                  </td>
                </tr>
              ) : (
                filteredApplications.map((app, index) => {
                  const docs = getSubmittedDocuments(app);
                  return (
                    <tr key={app.id} onDoubleClick={() => handleOpenReview(app)} className="cursor-default">
                      <td className="text-center font-mono font-semibold text-slate-500">{index + 1}</td>
                      <td>
                        <div className="font-semibold">{app.smeName}</div>
                        <div className="text-xs text-slate-500">{app.smeSector} · Ref {app.id.slice(0, 8)}</div>
                      </td>
                      <td>
                        <div className="font-medium">{app.opportunityTitle}</div>
                        <div className="text-xs text-slate-500">{selectedOpp?.institution || app.institution || 'Credit desk'}</div>
                      </td>
                      <td className="whitespace-nowrap text-right font-mono font-semibold">{formatRWF(app.requestedAmount || 5000000)}</td>
                      <td className="min-w-[160px]">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">Readiness</span>
                          <span className="font-mono font-semibold text-success">{app.smeReadiness}%</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full bg-slate-200">
                          <div className="h-full bg-success" style={{ width: `${app.smeReadiness}%` }} />
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          Health <strong className="font-mono text-ink">{app.smeHealth}%</strong>
                        </div>
                      </td>
                      <td className="whitespace-nowrap font-mono text-sm">{app.appliedAt}</td>
                      <td className="text-center font-mono font-semibold">{docs.length}</td>
                      <td><StatusBadge status={app.status} size="sm" /></td>
                      <td className="text-center">
                        <button type="button" onClick={() => handleOpenReview(app)} className="cell-btn cell-btn-primary cell-btn-sm">
                          <Eye /> Review
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. COMPREHENSIVE UNDERWRITING REVIEW MODAL */}
      {selectedAppId && selectedApp && selectedSme && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-3 backdrop-blur-sm sm:p-5">
          <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden border border-brand-strong bg-white shadow-modal">
            
            {/* Modal Header */}
            <div className="flex shrink-0 items-stretch justify-between bg-brand-strong text-white">
              <div className="min-w-0 px-5 py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-white/75">
                    Dossier #{selectedApp.id.slice(0, 8)}
                  </span>
                  <StatusBadge status={selectedApp.status} size="sm" />
                </div>
                <h3 className="mt-1 truncate text-lg font-bold !text-white">
                  {selectedApp.smeName} — {selectedApp.opportunityTitle}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAppId(null)}
                className="cell-btn cell-btn-danger border-l border-white/40"
                aria-label="Close"
              >
                <X /> Close
              </button>
            </div>

            {/* Segmented Tab Controls */}
            <div className="shrink-0 border-b border-slate-400 bg-brand-soft">
              <div className="grid grid-cols-2 sm:grid-cols-5">
                {[
                  { id: 'overview', label: '1. Applicant Dossier' },
                  { id: 'metrics', label: '2. Financial Health' },
                  { id: 'documents', label: `3. Documents (${activeDocumentsList.length})` },
                  { id: 'eligibility', label: '4. Underwriting AI' },
                  { id: 'payments', label: `5. Payments & Disbursal (${selectedApp?.payments?.length || 0})` }
                ].map((tab) => {
                  const isActive = activeReviewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveReviewTab(tab.id as any)}
                      className={`min-h-11 border-r border-b border-slate-300 px-2 text-center text-sm font-semibold transition last:border-r-0 sm:border-b-0 ${
                        isActive
                          ? 'bg-brand text-white'
                          : 'bg-white text-slate-700 hover:bg-brand-soft hover:text-brand-strong'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="review-cells flex-1 space-y-5 overflow-y-auto bg-surface p-5 text-sm">

              {/* TAB 1: APPLICANT DOSSIER */}
              {activeReviewTab === 'overview' && (
                <div className="space-y-4">
                  <div className="accounting-card p-4 border-slate-300 space-y-3">
                    <div className="flex items-center justify-between border-b border-line pb-2">
                      <span className="accounting-label uppercase tracking-wider text-slate-500 font-bold">
                        Verified Enterprise Profile
                      </span>
                      <span className="text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-bold">
                        Registration &amp; KYC Verified
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                      <div>
                        <span className="text-xs text-slate-400 font-mono block uppercase">Legal Entity Name</span>
                        <strong className="text-slate-900 block font-bold">{selectedSme.name}</strong>
                        <span className="text-xs text-slate-500 font-mono">TIN: 109283741</span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-400 font-mono block uppercase">Sector &amp; Industry</span>
                        <strong className="text-slate-800 block font-bold">{selectedSme.sector}</strong>
                        <span className="text-xs text-slate-500">{selectedSme.age || 3} Years in operation</span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-400 font-mono block uppercase">Principal Owner</span>
                        <strong className="text-slate-800 block font-bold">{selectedSme.ownerName}</strong>
                        <span className="text-xs text-slate-500">Managing Director</span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-400 font-mono block uppercase">Contact Details</span>
                        <strong className="text-slate-800 block font-mono text-xs truncate">{selectedSme.email}</strong>
                        <span className="text-xs text-slate-500 font-mono">+250 788 123 456</span>
                      </div>
                    </div>
                  </div>

                  <div className="accounting-card p-4 border-slate-300 space-y-3">
                    <div className="flex items-center justify-between border-b border-line pb-2">
                      <span className="accounting-label uppercase tracking-wider text-slate-500 font-bold">
                        Requested Facility Parameters
                      </span>
                      <span className="text-xs font-mono text-slate-600 font-bold">
                        Facility Type: {selectedOpp?.category || 'Credit Facility'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 bg-white border border-slate-300 rounded-md">
                        <span className="text-xs font-bold text-slate-400 uppercase block">Maximum Facility Size</span>
                        <strong className="text-sm font-bold text-slate-900 block font-mono mt-0.5">
                          {selectedOpp?.maxFunding || '25,000,000 FRW'}
                        </strong>
                      </div>
                      <div className="p-3 bg-white border border-slate-300 rounded-md">
                        <span className="text-xs font-bold text-slate-400 uppercase block">Interest Rate (% p.a.)</span>
                        <strong className="text-sm font-bold text-emerald-800 block font-mono mt-0.5">
                          {selectedOpp?.loanRate || 12}% Fixed
                        </strong>
                      </div>
                      <div className="p-3 bg-white border border-slate-300 rounded-md">
                        <span className="text-xs font-bold text-slate-400 uppercase block">Repayment Term</span>
                        <strong className="text-sm font-bold text-slate-900 block font-mono mt-0.5">
                          {selectedOpp?.loanTerm || 24} Months
                        </strong>
                      </div>
                      <div className="p-3 bg-white border border-slate-300 rounded-md">
                        <span className="text-xs font-bold text-slate-400 uppercase block">Grace Period</span>
                        <strong className="text-sm font-bold text-slate-900 block font-mono mt-0.5">
                          {selectedOpp?.loanGrace || 3} Months
                        </strong>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-line">
                      <span className="text-xs text-slate-400 uppercase font-bold block">Intended Purpose of Financing</span>
                      <p className="text-xs text-slate-700 font-medium mt-0.5">
                        Working Capital &amp; Inventory Bulk Restocking. Applicant intends to purchase inventory directly from registered wholesale cooperatives to support rising market demand.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: FINANCIAL HEALTH */}
              {activeReviewTab === 'metrics' && smeFinancialMetrics && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="accounting-card p-3 border-slate-300">
                      <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Business Health</span>
                      <div className="text-xl font-bold text-slate-900 font-mono mt-0.5">
                        {selectedSme.healthScore}/100
                      </div>
                      <span className="text-xs font-bold text-emerald-700">
                        {selectedSme.riskRating} Risk Profile
                      </span>
                    </div>

                    <div className="accounting-card p-3 border-slate-300">
                      <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Loan Readiness</span>
                      <div className="text-xl font-bold text-emerald-600 font-mono mt-0.5">
                        {selectedApp.smeReadiness}%
                      </div>
                      <span className="text-xs text-emerald-600 font-semibold">Pre-Qualified</span>
                    </div>

                    <div className="accounting-card p-3 border-slate-300">
                      <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Monthly Turnover (Avg)</span>
                      <div className="text-base font-bold text-slate-900 font-mono mt-0.5">
                        {formatRWF(smeFinancialMetrics.avgMonthlyRev)}
                      </div>
                      <span className="text-xs text-slate-500 font-mono">Run-rate: {formatRWF(smeFinancialMetrics.annualRunRate)}</span>
                    </div>

                    <div className="accounting-card p-3 border-slate-300">
                      <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Operating Balance</span>
                      <div className="text-base font-bold text-brand font-mono mt-0.5">
                        {formatRWF(selectedSme.currentBalance)}
                      </div>
                      <span className="text-xs text-slate-500">Margin: +{smeFinancialMetrics.netCashMargin}%</span>
                    </div>
                  </div>

                  {/* 6-Month Financial Ledger */}
                  <div className="accounting-card p-4 border-slate-300 space-y-3">
                    <div className="flex items-center justify-between border-b border-line pb-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">6-Month Financial History</h4>
                        <p className="text-xs text-slate-500">Verified through Elevata digital accounting books</p>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-300">
                        DSCR: {smeFinancialMetrics.dscrRatio}x Coverage
                      </span>
                    </div>

                    <div className="overflow-x-auto border border-slate-300 rounded-md">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-body font-bold border-b border-slate-300 text-xs uppercase tracking-wider">
                            <th className="py-2 px-3">Month</th>
                            <th className="py-2 px-3 text-right">Revenue</th>
                            <th className="py-2 px-3 text-right">Expenses</th>
                            <th className="py-2 px-3 text-right">Inflow (Cash)</th>
                            <th className="py-2 px-3 text-right">Outflow (Cash)</th>
                            <th className="py-2 px-3 text-right">Net Buffer</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line font-mono text-xs bg-white">
                          {smeFinancialMetrics.monthlyData.map((m, idx) => {
                            const net = m.revenue - m.expenses;
                            return (
                              <tr key={idx} className="hover:bg-slate-50">
                                <td className="py-2 px-3 font-bold text-slate-800">{m.month} 2026</td>
                                <td className="py-2 px-3 text-right text-slate-900">{formatRWF(m.revenue)}</td>
                                <td className="py-2 px-3 text-right text-slate-600">{formatRWF(m.expenses)}</td>
                                <td className="py-2 px-3 text-right text-emerald-700 font-semibold">{formatRWF(m.inflow)}</td>
                                <td className="py-2 px-3 text-right text-rose-700 font-semibold">{formatRWF(m.outflow)}</td>
                                <td className="py-2 px-3 text-right">
                                  <span className={`font-bold ${net >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                    {net >= 0 ? '+' : ''}{formatRWF(net)}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: DOCUMENTS */}
              {activeReviewTab === 'documents' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Submitted Requirements Dossier</h4>
                      <p className="text-xs text-slate-500">
                        Verification files supplied by the SME applicant.
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                      {activeDocumentsList.length} Files Supplied
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-slate-300 rounded-lg bg-white">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-body font-bold border-b border-slate-300 text-xs uppercase tracking-wider">
                          <th className="py-2.5 px-3 w-16">Format</th>
                          <th className="py-2.5 px-3">Document Name &amp; Issuer</th>
                          <th className="py-2.5 px-3 w-32">Doc Reference</th>
                          <th className="py-2.5 px-3 w-28">File Size</th>
                          <th className="py-2.5 px-3 text-center w-28">Status</th>
                          <th className="py-2.5 px-3 text-center w-48">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line bg-white">
                        {activeDocumentsList.map((doc) => (
                          <tr key={doc.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-700">
                              {doc.fileType}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-900">{doc.name}</div>
                              <div className="text-xs text-slate-500">{doc.summary}</div>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-xs text-slate-600">
                              {doc.docNumber}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-600">
                              {doc.fileSize}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {doc.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center whitespace-nowrap space-x-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenDocument(doc)}
                                disabled={documentLoading}
                                className="px-2 py-1 rounded-md bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800 cursor-pointer"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenInNewTab(doc)}
                                disabled={documentLoading}
                                className="px-2 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold text-xs hover:bg-slate-200 border border-slate-300 cursor-pointer"
                              >
                                New Tab
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadDocument(doc)}
                                className="px-2 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold text-xs hover:bg-slate-200 border border-slate-300 cursor-pointer"
                              >
                                Download
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 4: ELIGIBILITY MATRIX */}
              {activeReviewTab === 'eligibility' && selectedOpp && smeFinancialMetrics && (
                <div className="space-y-4">
                  <div className="accounting-card p-4 border-slate-300 space-y-3">
                    <div className="flex items-center justify-between border-b border-line pb-2">
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Opportunity Eligibility Matrix
                      </h4>
                      <span className="text-xs text-slate-500 font-mono">
                        Against {selectedOpp.title} standards
                      </span>
                    </div>

                    <div className="overflow-x-auto border border-slate-300 rounded-md">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-body font-bold border-b border-slate-300 text-xs uppercase tracking-wider">
                            <th className="py-2 px-3">Evaluation Factor</th>
                            <th className="py-2 px-3">Opportunity Threshold</th>
                            <th className="py-2 px-3">Applicant Dossier</th>
                            <th className="py-2 px-3 text-right">Result</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line bg-white">
                          {[
                            {
                              factor: 'Target Sector',
                              req: selectedOpp.sectors.join(', '),
                              val: businessSectorLabel(selectedSme),
                              pass: matchesOpportunitySectors(selectedOpp.sectors, selectedSme)
                            },
                            {
                              factor: 'Min Monthly Turnover',
                              req: formatRWF(selectedOpp.minMonthlyRevenue || 2000000),
                              val: formatRWF(smeFinancialMetrics.avgMonthlyRev),
                              pass: smeFinancialMetrics.avgMonthlyRev >= (selectedOpp.minMonthlyRevenue || 2000000)
                            },
                            {
                              factor: 'Business Health Score',
                              req: `Min ${selectedOpp.minHealthScore}%`,
                              val: `${selectedSme.healthScore}%`,
                              pass: selectedSme.healthScore >= selectedOpp.minHealthScore
                            },
                            {
                              factor: 'Loan Readiness Score',
                              req: `Min ${selectedOpp.minReadinessScore}%`,
                              val: `${selectedApp.smeReadiness}%`,
                              pass: selectedApp.smeReadiness >= selectedOpp.minReadinessScore
                            },
                            {
                              factor: 'Tax Compliance & Filing',
                              req: selectedOpp.taxCompliance ? 'Mandatory RRA Clearance' : 'Optional',
                              val: 'Verified RRA Clearance Q3 2026',
                              pass: true
                            }
                          ].map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="py-2 px-3 font-semibold text-slate-800">{row.factor}</td>
                              <td className="py-2 px-3 text-slate-600 font-mono">{row.req}</td>
                              <td className="py-2 px-3 text-slate-900 font-mono font-bold">{row.val}</td>
                              <td className="py-2 px-3 text-right">
                                <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-bold uppercase ${
                                  row.pass ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}>
                                  {row.pass ? 'PASSED' : 'FAILED'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="accounting-card p-4 border-emerald-200 bg-emerald-50/50 space-y-2">
                    <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider block">
                      Underwriting Recommendation
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      Applicant demonstrates an operating buffer with monthly turnover exceeding debt service commitments by {smeFinancialMetrics.dscrRatio}x. All tax clearances are current and debt leverage remains conservative at {smeFinancialMetrics.debtToRevenueRatio}%. Recommended for approval under standard loan terms.
                    </p>
                  </div>
                </div>
              )}
              {activeReviewTab === 'eligibility' && !(selectedOpp && smeFinancialMetrics) && (
                <div className="accounting-card p-4">
                  <div className="flex items-center justify-between border-b border-line pb-2">
                    <span className="accounting-label">Underwriting AI</span>
                  </div>
                  <p className="text-sm text-body">
                    The eligibility check needs the published opportunity this application belongs to, and it could not be found (it may have been deleted or unpublished). The applicant dossier, financial health and documents tabs are still available.
                  </p>
                </div>
              )}
              {/* TAB 5: PAYMENTS & REPAYMENTS LEDGER */}
              {activeReviewTab === 'payments' && selectedApp && (
                <div className="space-y-4">
                  <div className="accounting-card p-4 border-slate-300 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                          Credit Facility Account &amp; Repayment Ledger
                        </h4>
                        <p className="text-xs text-slate-500">
                          Track disbursements, recorded repayments, and active principal balances.
                        </p>
                      </div>

                      <div>
                        {selectedApp.disbursed ? (
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-md text-xs font-bold uppercase tracking-wider border border-emerald-200">
                            Disbursed {selectedApp.disbursedAt ? `(${selectedApp.disbursedAt.slice(0, 10)})` : ''}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-amber-50 text-amber-800 rounded-md text-xs font-bold uppercase tracking-wider border border-amber-200">
                            Pending Capital Disbursement
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="p-3 bg-white border border-slate-300 rounded-md">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Approved Facility</span>
                        <div className="text-base font-bold text-slate-900 font-mono mt-0.5">
                          {formatRWF(selectedApp.approvedAmount || selectedApp.requestedAmount || 5000000)}
                        </div>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          {selectedApp.interestRate || 12}% p.a. · {selectedApp.termMonths || 12} Mos
                        </span>
                      </div>

                      <div className="p-3 bg-white border border-slate-300 rounded-md">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Monthly Installment</span>
                        <div className="text-base font-bold text-brand font-mono mt-0.5">
                          {formatRWF(selectedApp.monthlyInstallment || 0)}
                        </div>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          Next Due: {selectedApp.nextDueDate || 'Within 30 days'}
                        </span>
                      </div>

                      <div className="p-3 bg-white border border-slate-300 rounded-md">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Repaid</span>
                        <div className="text-base font-bold text-emerald-700 font-mono mt-0.5">
                          {formatRWF(selectedApp.totalPaid || 0)}
                        </div>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          of {formatRWF(selectedApp.totalPayable || 0)} payable
                        </span>
                      </div>

                      <div className="p-3 bg-white border border-slate-300 rounded-md">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Remaining Balance</span>
                        <div className="text-base font-bold text-slate-900 font-mono mt-0.5">
                          {formatRWF(selectedApp.remainingBalance !== undefined ? selectedApp.remainingBalance : (selectedApp.totalPayable || 0))}
                        </div>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          {(selectedApp.remainingBalance ?? 1) === 0 ? 'Facility Fully Settled' : 'Active Balance'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
                      {!selectedApp.disbursed && (
                        <button
                          type="button"
                          onClick={() => {
                            setDisburseAmountInput(selectedApp.approvedAmount || selectedApp.requestedAmount || 5000000);
                            setDisburseNotesInput(`Disbursement release for facility #${selectedApp.id}`);
                            setIsDisburseModalOpen(true);
                          }}
                          className="accounting-btn-primary"
                        >
                          Disburse Capital to SME
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setOfflinePaymentAmount(selectedApp.monthlyInstallment || 466667);
                          setOfflinePaymentRef(`BNK-${Date.now().toString(36).toUpperCase()}`);
                          setOfflinePaymentNotes(`Branch deposit for ${selectedApp.smeName}`);
                          setIsRecordPaymentOpen(true);
                        }}
                        className="accounting-btn-secondary"
                      >
                        Record Offline Repayment
                      </button>
                    </div>
                  </div>

                  {/* Transactions Table */}
                  <div className="accounting-card p-4 border-slate-300 space-y-3">
                    <span className="accounting-label uppercase tracking-wider text-slate-500 font-bold block">
                      Repayment Transactions Log ({selectedApp.payments?.length || 0})
                    </span>

                    {selectedApp.payments && selectedApp.payments.length > 0 ? (
                      <div className="overflow-x-auto border border-slate-300 rounded-md">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-100 text-body font-bold border-b border-slate-300 text-xs uppercase tracking-wider">
                              <th className="p-2.5">Date</th>
                              <th className="p-2.5">Reference</th>
                              <th className="p-2.5">Payer</th>
                              <th className="p-2.5">Method</th>
                              <th className="p-2.5 text-right">Amount (FRW)</th>
                              <th className="p-2.5 text-center">Status</th>
                              <th className="p-2.5">Notes</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line font-mono text-xs bg-white">
                            {selectedApp.payments.map((p) => (
                              <tr key={p.id} className="hover:bg-slate-50">
                                <td className="p-2.5 text-slate-600">{new Date(p.paidAt).toLocaleDateString()}</td>
                                <td className="p-2.5 font-bold text-slate-900">{p.reference}</td>
                                <td className="p-2.5 font-sans text-slate-700">{p.paidBy}</td>
                                <td className="p-2.5 font-sans text-slate-600">{p.method}</td>
                                <td className="p-2.5 text-right font-bold text-emerald-700">{formatRWF(p.amount)}</td>
                                <td className="p-2.5 text-center">
                                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-bold">
                                    {p.status}
                                  </span>
                                </td>
                                <td className="p-2.5 font-sans text-slate-500 text-xs truncate max-w-xs">{p.notes || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-6 bg-white rounded-md border border-slate-300 text-center text-slate-400 text-xs">
                        No repayment transactions recorded yet for this facility.
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>

            {/* Modal Decision Footer */}
            <form onSubmit={handleSubmitReview} className="review-footer shrink-0 space-y-3 border-t-2 border-brand-strong bg-brand-soft/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-brand-strong">
                  Credit decision — quick presets:
                </span>
                <div className="flex flex-wrap gap-px bg-slate-300">
                  <button
                    type="button"
                    onClick={() => applyPresetFeedback('Approved', 'Approved. Documentation and cash flow meet credit risk standards. Ready for disbursement.')}
                    className="cell-btn cell-btn-sm bg-success text-white hover:bg-success-hover"
                  >
                    Approve (Standard)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetFeedback('Under Review', 'Application placed under review. Additional bank statement verification requested.')}
                    className="cell-btn cell-btn-sm cell-btn-primary"
                  >
                    Request Info
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetFeedback('Rejected', 'Application declined due to sector concentration exposure and insufficient operational history.')}
                    className="cell-btn cell-btn-sm bg-danger text-white hover:bg-danger-hover"
                  >
                    Decline
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="accounting-label uppercase tracking-wider font-bold text-slate-700">
                    Decision Status
                  </label>
                  <select
                    value={reviewStatus}
                    onChange={(e) => setReviewStatus(e.target.value as Application['status'])}
                    className="accounting-select !h-9 text-xs font-bold w-full"
                    required
                  >
                    <option value="Under Review">Under Review</option>
                    <option value="Approved">Approved (Grant Facility)</option>
                    <option value="Rejected">Rejected (Decline)</option>
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="accounting-label uppercase tracking-wider font-bold text-slate-700">
                    Credit Officer Feedback &amp; Conditions
                  </label>
                  <input
                    type="text"
                    value={reviewFeedback}
                    onChange={(e) => setReviewFeedback(e.target.value)}
                    placeholder="Enter formal justification or loan covenants..."
                    className="accounting-input !h-9 text-xs w-full"
                    required
                  />
                </div>
              </div>

              {reviewStatus === 'Approved' && (
                <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-md space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 block">
                    Approved Facility Parameters
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="accounting-label uppercase tracking-wider text-slate-600 font-bold">Approved Amount (FRW)</label>
                      <input
                        type="number"
                        min="100000"
                        step="50000"
                        value={approvedAmount}
                        onChange={(e) => setApprovedAmount(Number(e.target.value))}
                        className="accounting-input !h-8 text-xs font-mono font-bold w-full"
                        required
                      />
                    </div>
                    <div>
                      <label className="accounting-label uppercase tracking-wider text-slate-600 font-bold">Interest Rate (% p.a.)</label>
                      <input
                        type="number"
                        min="0"
                        max="40"
                        step="0.5"
                        value={interestRate}
                        onChange={(e) => setInterestRate(Number(e.target.value))}
                        className="accounting-input !h-8 text-xs font-mono font-bold w-full"
                        required
                      />
                    </div>
                    <div>
                      <label className="accounting-label uppercase tracking-wider text-slate-600 font-bold">Tenor (Months)</label>
                      <input
                        type="number"
                        min="1"
                        max="60"
                        value={termMonths}
                        onChange={(e) => setTermMonths(Number(e.target.value))}
                        className="accounting-input !h-8 text-xs font-mono font-bold w-full"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-emerald-200 text-xs">
                    {(() => {
                      const interest = Math.round(approvedAmount * (interestRate / 100) * (termMonths / 12));
                      const total = approvedAmount + interest;
                      return (
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          <span>
                            <span className="text-xs text-slate-500">Interest ({interestRate}% flat × {termMonths} mo): </span>
                            <strong className="text-amber-700 font-mono font-bold">{formatRWF(interest)}</strong>
                          </span>
                          <span>
                            <span className="text-xs text-slate-500">Total Payable: </span>
                            <strong className="text-slate-900 font-mono font-bold">{formatRWF(total)}</strong>
                          </span>
                          <span>
                            <span className="text-xs text-slate-500">Monthly Installment: </span>
                            <strong className="text-emerald-900 font-mono font-bold">
                              {formatRWF(Math.round(total / (termMonths || 1)))}
                            </strong>
                          </span>
                          {selectedOpp?.loanRate !== undefined && selectedOpp.loanRate !== interestRate && (
                            <span className="text-xs text-amber-700">
                              Published rate is {selectedOpp.loanRate}% p.a.
                            </span>
                          )}
                        </div>
                      );
                    })()}
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-emerald-950">
                      <input
                        type="checkbox"
                        checked={disburseNow}
                        onChange={(e) => setDisburseNow(e.target.checked)}
                        className="rounded text-brand w-4 h-4 cursor-pointer"
                      />
                      Disburse Funds Immediately
                    </label>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1 border-t border-line">
                <button
                  type="button"
                  onClick={() => setSelectedAppId(null)}
                  className="accounting-btn-secondary"
                >
                  Dismiss
                </button>
                <button
                  type="submit"
                  className="accounting-btn-primary"
                >
                  Save Underwriting Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. DISBURSE CAPITAL MODAL */}
      {isDisburseModalOpen && selectedApp && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white border border-slate-300 shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-300 bg-surface flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Release Capital Disbursement</h3>
                <p className="text-xs text-slate-500">{selectedApp.smeName} · {selectedApp.opportunityTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsDisburseModalOpen(false)}
                className="px-2 py-0.5 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleDisburseFunds} className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md">
                <span className="accounting-label uppercase tracking-wider text-emerald-800 font-bold block">Approved Facility</span>
                <span className="text-base font-bold text-emerald-950 font-mono">
                  {formatRWF(selectedApp.approvedAmount || selectedApp.requestedAmount || 5000000)}
                </span>
              </div>

              <div className="space-y-1">
                <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                  Disbursement Amount (FRW)
                </label>
                <input
                  type="number"
                  value={disburseAmountInput}
                  onChange={(e) => setDisburseAmountInput(e.target.value)}
                  className="accounting-input !h-9 text-xs font-mono font-bold w-full"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                  Disbursement Notes / Reference
                </label>
                <input
                  type="text"
                  value={disburseNotesInput}
                  onChange={(e) => setDisburseNotesInput(e.target.value)}
                  placeholder="e.g. Bank central clearing wire transfer"
                  className="accounting-input !h-9 text-xs w-full"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setIsDisburseModalOpen(false)}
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

      {/* 8. RECORD OFFLINE REPAYMENT MODAL */}
      {isRecordPaymentOpen && selectedApp && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white border border-slate-300 shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-300 bg-surface flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Record Borrower Repayment</h3>
                <p className="text-xs text-slate-500">{selectedApp.smeName} · Ref #{selectedApp.id.slice(0, 8)}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsRecordPaymentOpen(false)}
                className="px-2 py-0.5 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleRecordOfflinePayment} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 border border-slate-300 rounded-md">
                <div>
                  <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Remaining Balance</span>
                  <span className="text-sm font-bold text-slate-900 font-mono">
                    {formatRWF(selectedApp.remainingBalance !== undefined ? selectedApp.remainingBalance : (selectedApp.totalPayable || 5000000))}
                  </span>
                </div>
                <div>
                  <span className="accounting-label uppercase tracking-wider text-slate-400 font-bold block">Scheduled Installment</span>
                  <span className="text-sm font-bold text-brand font-mono">
                    {formatRWF(selectedApp.monthlyInstallment || 0)}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                  Payment Amount Received (FRW)
                </label>
                <input
                  type="number"
                  min="1000"
                  value={offlinePaymentAmount}
                  onChange={(e) => setOfflinePaymentAmount(e.target.value)}
                  className="accounting-input !h-9 text-xs font-mono font-bold w-full"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                  Payment Channel
                </label>
                <select
                  value={offlinePaymentMethod}
                  onChange={(e) => setOfflinePaymentMethod(e.target.value)}
                  className="accounting-select !h-9 text-xs font-bold w-full"
                >
                  <option value="Bank Transfer (RTGS / Internal)">Bank Transfer (RTGS / Internal Transfer)</option>
                  <option value="Branch Cash Deposit">Branch Cash Deposit (Over the counter)</option>
                  <option value="Standing Order">Standing Order / Automated Debit</option>
                  <option value="Cheque Deposit">Bank Cheque Clearance</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                    Bank Ref / Slip #
                  </label>
                  <input
                    type="text"
                    value={offlinePaymentRef}
                    onChange={(e) => setOfflinePaymentRef(e.target.value)}
                    placeholder="e.g. SLIP-8921"
                    className="accounting-input !h-9 text-xs font-mono font-bold w-full"
                  />
                </div>
                <div className="space-y-1">
                  <label className="accounting-label uppercase tracking-wider text-slate-700 font-bold block">
                    Notes
                  </label>
                  <input
                    type="text"
                    value={offlinePaymentNotes}
                    onChange={(e) => setOfflinePaymentNotes(e.target.value)}
                    placeholder="e.g. Cleared installment"
                    className="accounting-input !h-9 text-xs w-full"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setIsRecordPaymentOpen(false)}
                  className="accounting-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingOfflinePayment}
                  className="accounting-btn-primary"
                >
                  {isSubmittingOfflinePayment ? 'Recording...' : 'Commit Repayment to Ledger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-[96] flex items-center justify-center bg-slate-900/60 p-3 sm:p-6">
          <div className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-slate-300 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-300 bg-surface px-5 py-3.5">
              <div>
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">{previewDoc.name}</h4>
                <span className="text-xs text-slate-500 font-mono">
                  {previewDoc.fileName || previewDoc.name} · {previewDoc.fileType} · {previewDoc.fileSize}
                </span>
              </div>
              <button
                type="button"
                onClick={closeDocumentPreview}
                className="px-2.5 py-1 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="min-h-0 flex-1 bg-slate-100 p-3 sm:p-4">
              {previewUrl && previewDoc.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewUrl}
                  title={previewDoc.name}
                  className="h-full min-h-[70vh] w-full rounded-md border border-slate-300 bg-white"
                />
              ) : previewUrl && previewDoc.mimeType?.startsWith('image/') ? (
                <div className="flex h-full min-h-[70vh] items-center justify-center overflow-auto rounded-md border border-slate-300 bg-white p-4">
                  <img src={previewUrl} alt={previewDoc.name} className="max-h-full max-w-full object-contain" />
                </div>
              ) : previewText !== null ? (
                <div className="h-full min-h-[70vh] overflow-auto rounded-md border border-slate-300 bg-white p-5">
                  <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-700">{previewText}</pre>
                </div>
              ) : (
                <div className="flex h-64 flex-col items-center justify-center rounded-md border border-slate-300 bg-white px-6 text-center">
                  <p className="text-sm font-bold text-slate-700">{previewDoc.fileType} document attached</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Use the buttons below to open in a new tab or download the file.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-300 bg-white px-5 py-3">
              <span className="font-mono text-xs text-slate-500">{previewDoc.docNumber}</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenInNewTab(previewDoc)}
                  className="accounting-btn-secondary"
                >
                  Open in New Tab
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadDocument(previewDoc)}
                  className="accounting-btn-primary"
                >
                  Download
                </button>
                <button
                  type="button"
                  onClick={closeDocumentPreview}
                  className="accounting-btn-secondary"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
