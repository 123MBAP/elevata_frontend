import { useState, useMemo, useEffect } from 'react';
import { matchesOpportunitySectors, businessSectorLabel } from '../lib/categoryTemplate';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp, Training, Opportunity, Application } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { formatRWF } from '../lib/mockData';
import {
  Sparkles,
  Search,
  CheckCircle,
  Send,
  Video,
  Award,
  Clock,
  FileText,
  Bookmark,
  UploadCloud,
  Sprout,
  Coins,
  Calendar,
  MapPin,
  TrendingUp,
  User,
  X,
  Building2,
  ShieldCheck,
  Trash2,
  AlertCircle,
  Check,
  Loader2,
  Mail,
  Phone,
  Globe,
  Lock,
  FileUp,
  FileSpreadsheet,
  FileCheck,
  FileBadge,
  CheckCircle2,
  ArrowRight,
  List,
  LayoutGrid,
  CreditCard,
  History,
  Target
} from 'lucide-react';
import FormattedText, { stripFormattedText } from '../assets/components/ui/FormattedText';
import VirtualTrainingAttendeeModal from '../assets/components/VirtualTrainingAttendeeModal';
import { colors } from '../lib/tokens';
import { CREDIT_HISTORY_OPTIONS } from '../lib/opportunityOptions';
import BackToQuickActions from '../assets/components/BackToQuickActions';

const getDocIcon = (docName: string, className = "w-4 h-4") => {
  const lower = docName.toLowerCase();
  if (lower.includes('tax') || lower.includes('compliance') || lower.includes('rra')) {
    return <FileCheck className={className} />;
  }
  if (lower.includes('financial') || lower.includes('ledger') || lower.includes('statement') || lower.includes('audit') || lower.includes('cashflow') || lower.includes('bank')) {
    return <FileSpreadsheet className={className} />;
  }
  if (lower.includes('license') || lower.includes('rdb') || lower.includes('registration') || lower.includes('certificate') || lower.includes('id') || lower.includes('profile')) {
    return <FileBadge className={className} />;
  }
  return <FileText className={className} />;
};

export interface ScoredOpportunity extends Opportunity {
  matchPercent: number;
  chance: 'High' | 'Medium' | 'Low';
  reasons: string[];
  missing: string[];
}

interface OpportunityHubProps {
  initialTab?: 'marketplace' | 'readiness' | 'trainings' | 'applications';
}

export default function OpportunityHub({ initialTab }: OpportunityHubProps = {}) {
  const [searchParams] = useSearchParams();
  const queryTab = searchParams.get('tab') as 'marketplace' | 'readiness' | 'trainings' | 'applications' | null;
  const initialResolvedTab = initialTab || (queryTab && ['marketplace', 'readiness', 'trainings', 'applications'].includes(queryTab) ? queryTab : 'marketplace');

  const { user } = useAuth();
  const {
    opportunities,
    applications,
    trainings,
    activeSme,
    applyForOpportunity,
    bookmarkOpportunity,
    bookmarkedOpportunities,
    makeApplicationPayment
  } = useApp();

  // 90-Day evaluation policy calculation for SME account maturity
  const EVALUATION_PERIOD_DAYS = 90;
  const smeSystemDays = useMemo(() => {
    if (user?.createdAt) {
      const createdDate = new Date(user.createdAt);
      if (!isNaN(createdDate.getTime())) {
        const diffMs = Date.now() - createdDate.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        return Math.max(1, diffDays);
      }
    }
    if (typeof activeSme.age === 'number' && activeSme.age > 0) {
      return activeSme.age;
    }
    return 28; // Default initial trial period (under 90 days)
  }, [user?.createdAt, activeSme.age]);

  const isUnder90Days = smeSystemDays < EVALUATION_PERIOD_DAYS;
  const remainingEvaluationDays = Math.max(0, EVALUATION_PERIOD_DAYS - smeSystemDays);
  const evaluationProgressPercent = Math.min(100, Math.round((smeSystemDays / EVALUATION_PERIOD_DAYS) * 100));

  // Tab control inside SME Hub
  const [activeTab, setActiveTab] = useState<'marketplace' | 'readiness' | 'trainings' | 'applications'>(initialResolvedTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (queryTab && ['marketplace', 'readiness', 'trainings', 'applications'].includes(queryTab)) {
      setActiveTab(queryTab);
    }
  }, [initialTab, queryTab]);
  
  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Selected opportunity for details panel
  const [selectedOppId, setSelectedOppId] = useState<string | null>(null);

  // SME Loan Repayment State
  const [payingApp, setPayingApp] = useState<Application | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number | string>('');
  const [paymentPreset, setPaymentPreset] = useState<'installment' | 'full' | 'custom'>('installment');
  const [paymentMethod, setPaymentMethod] = useState<string>('MTN Mobile Money');
  const [paymentPhone, setPaymentPhone] = useState<string>('');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState<boolean>(false);
  const [paymentReceipt, setPaymentReceipt] = useState<any | null>(null);
  const [expandedHistoryAppId, setExpandedHistoryAppId] = useState<string | null>(null);

  // Open repayment modal helper
  const handleOpenPaymentModal = (app: Application) => {
    setPayingApp(app);
    const defaultInstallment = app.monthlyInstallment || 0;
    setPaymentAmount(defaultInstallment > 0 ? defaultInstallment : (app.remainingBalance || 500000));
    setPaymentPreset('installment');
    setPaymentMethod('MTN Mobile Money');
    setPaymentPhone(app.contactPhone || user?.phone || '');
    setPaymentRef(`PAY-${Date.now().toString(36).toUpperCase()}`);
    setPaymentNotes(`Monthly installment repayment for ${app.opportunityTitle}`);
    setPaymentReceipt(null);
  };

  const handleProcessPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingApp) return;

    const numAmount = Number(paymentAmount);
    if (!numAmount || numAmount <= 0) {
      triggerToast('Please specify a valid payment amount greater than zero.');
      return;
    }

    setIsSubmittingPayment(true);
    try {
      const updated = await makeApplicationPayment(payingApp.id, {
        amount: numAmount,
        paymentMethod,
        phoneNumber: paymentPhone,
        reference: paymentRef,
        notes: paymentNotes
      });

      setPaymentReceipt({
        receiptNumber: paymentRef || `REC-${Date.now().toString(36).toUpperCase()}`,
        paidAt: new Date().toLocaleString(),
        amount: numAmount,
        channel: paymentMethod,
        reference: paymentRef,
        opportunityTitle: payingApp.opportunityTitle,
        institution: payingApp.institution || 'Financial Institution',
        remainingBalance: updated.remainingBalance ?? 0,
        monthlyInstallment: updated.monthlyInstallment ?? payingApp.monthlyInstallment
      });
      triggerToast(`Payment of ${formatRWF(numAmount)} confirmed and processed successfully.`);
    } catch (err: any) {
      triggerToast(err?.message || 'Payment execution failed. Please check network/account balance.');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  // AI Assistant Chat state (simulated)
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([
    { sender: 'ai', text: 'Hello! I can answer questions about the selected opportunity, including its deadline and required files.' }
  ]);
  const [isTyping, setIsTyping] = useState(false);

  // Training Center Modal
  const [activeLiveTraining, setActiveLiveTraining] = useState<Training | null>(null);

  // Toast / Status banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Document upload checklist state (interactivity to boost readiness score)
  const [taxClearanceUploaded, setTaxClearanceUploaded] = useState(false);
  const [auditedStatementsUploaded, setAuditedStatementsUploaded] = useState(false);
  const [profileCompleted, setProfileCompleted] = useState(false);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Readiness Calculations
  const calculatedReadiness = useMemo(() => {
    let score = activeSme.healthScore;
    if (taxClearanceUploaded) score += 5;
    if (auditedStatementsUploaded) score += 7;
    if (profileCompleted) score += 6;
    return Math.min(100, score);
  }, [activeSme.healthScore, taxClearanceUploaded, auditedStatementsUploaded, profileCompleted]);

  const calculatedDocScore = useMemo(() => {
    let base = 65;
    if (taxClearanceUploaded) base += 15;
    if (auditedStatementsUploaded) base += 10;
    if (profileCompleted) base += 10;
    return Math.min(100, base);
  }, [taxClearanceUploaded, auditedStatementsUploaded, profileCompleted]);

  // AI Matching for Marketplace List
  const scoredOpportunities = useMemo(() => {
    const list = opportunities.map(opp => {
      let score = 0;
      const reasons: string[] = [];
      const missing: string[] = [];

      // Sector Match
      const sectorMatch = matchesOpportunitySectors(opp.sectors, activeSme);
      if (sectorMatch) {
        score += 30;
        reasons.push(`Sector matches "${businessSectorLabel(activeSme)}"`);
      } else {
        missing.push(`Targeted sectors are ${opp.sectors.join(', ')}`);
      }

      // Revenue Match
      const monthlyRevenue = activeSme.monthlyData[activeSme.monthlyData.length - 1]?.revenue ?? 0;
      if (monthlyRevenue >= opp.minRevenue) {
        score += 30;
        reasons.push('Monthly turnover satisfies criteria');
      } else {
        missing.push(`Requires min revenue of ${formatRWF(opp.minRevenue)}`);
      }

      // Business Health Score Match
      if (activeSme.healthScore >= opp.minHealthScore) {
        score += 20;
        reasons.push('Business risk score matches target profile');
      } else {
        missing.push(`Requires health score of ${opp.minHealthScore}`);
      }

      // Readiness Score Match
      if (calculatedReadiness >= opp.minReadinessScore) {
        score += 20;
        reasons.push('Loan readiness level matches requirements');
      } else {
        missing.push(`Requires loan readiness score of ${opp.minReadinessScore}%`);
      }

      const matchPercent = Math.min(100, score);
      let chance: 'High' | 'Medium' | 'Low' = 'Low';
      if (matchPercent >= 80) chance = 'High';
      else if (matchPercent >= 60) chance = 'Medium';

      return {
        ...opp,
        matchPercent,
        chance,
        reasons,
        missing
      };
    });

    // When under 90 days, do NOT rank by recommendation match score; keep neutral listing
    if (isUnder90Days) {
      return list;
    }
    return list.sort((a, b) => b.matchPercent - a.matchPercent);
  }, [opportunities, activeSme, calculatedReadiness, isUnder90Days]);

  const recommendedOpp = useMemo(() => {
    return isUnder90Days ? null : scoredOpportunities[0];
  }, [scoredOpportunities, isUnder90Days]);

  const selectedOpp = useMemo(() => {
    return scoredOpportunities.find(o => o.id === selectedOppId) || null;
  }, [scoredOpportunities, selectedOppId]);

  // Quick Apply Modal Form State
  const [applyingOpp, setApplyingOpp] = useState<ScoredOpportunity | null>(null);
  const [applyAmount, setApplyAmount] = useState<string>('5000000');
  const [applyPurpose, setApplyPurpose] = useState<string>('Working Capital & Inventory Purchase');
  const [applyTerm, setApplyTerm] = useState<string>('24');
  const [applyPhone, setApplyPhone] = useState<string>('');
  const [applyEmail, setApplyEmail] = useState<string>(activeSme.email || '');
  const [applyNotes, setApplyNotes] = useState<string>('');
  const [applyAgreed, setApplyAgreed] = useState<boolean>(true);
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, { file: File; fileName: string; fileSize: string; uploadedAt: string }>>({});
  const [isSubmittingApp, setIsSubmittingApp] = useState<boolean>(false);
  const [applyErrors, setApplyErrors] = useState<Record<string, string>>({});

  const handleOpenApplyModal = (opp: ScoredOpportunity) => {
    setApplyingOpp(opp);
    setApplyErrors({});
    if (opp.category === 'Grant') {
      setApplyAmount('10000000');
    } else if (opp.category === 'Loan') {
      setApplyAmount('5000000');
    } else {
      setApplyAmount('2500000');
    }

    setUploadedDocs({});
  };

  const handleFileUpload = (docName: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        setApplyErrors(prev => ({ ...prev, [docName]: 'File must be 10 MB or smaller.' }));
        e.target.value = '';
        return;
      }
      const sizeStr = file.size > 1024 * 1024 
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`;

      setUploadedDocs(prev => ({
        ...prev,
        [docName]: {
          file,
          fileName: file.name,
          fileSize: sizeStr,
          uploadedAt: 'Just now'
        }
      }));

      // Clear error for this doc if it was flagged
      if (applyErrors[docName] || applyErrors.documents) {
        setApplyErrors(prev => {
          const copy = { ...prev };
          delete copy[docName];
          delete copy.documents;
          return copy;
        });
      }
    }
  };

  const handleRemoveUploadedDoc = (docName: string) => {
    setUploadedDocs(prev => {
      const copy = { ...prev };
      delete copy[docName];
      return copy;
    });
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingOpp) return;

    const newErrors: Record<string, string> = {};

    if (!applyAmount || Number(applyAmount) <= 0) {
      newErrors.applyAmount = 'Please enter a valid requested funding amount.';
    }

    if (!applyPhone.trim()) {
      newErrors.applyPhone = 'Contact phone number is required.';
    }

    if (!applyEmail.trim()) {
      newErrors.applyEmail = 'Contact email is required.';
    }

    if (!applyAgreed) {
      newErrors.applyAgreed = 'You must certify the accuracy of provided information.';
    }

    // Validate that required documents have been uploaded
    const missingRequiredDocs = (applyingOpp.requiredDocs || []).filter(doc => !uploadedDocs[doc]);
    if (missingRequiredDocs.length > 0) {
      newErrors.documents = `Please upload all required files (${missingRequiredDocs.join(', ')}).`;
    }

    if (Object.keys(newErrors).length > 0) {
      setApplyErrors(newErrors);
      triggerToast('Please complete all highlighted fields and upload required documents.');
      return;
    }

    setIsSubmittingApp(true);
    try {
      await applyForOpportunity({
        opportunityId: applyingOpp.id,
        requestedAmount: Number(applyAmount),
        purpose: applyPurpose,
        termMonths: Number(applyTerm),
        contactPhone: applyPhone,
        contactEmail: applyEmail,
        notes: applyNotes,
        documents: Object.fromEntries(
          Object.entries(uploadedDocs).map(([documentType, upload]) => [documentType, upload.file])
        )
      });
      setIsSubmittingApp(false);
      const title = applyingOpp.title;
      setApplyingOpp(null);
      triggerToast(`Application submitted successfully for "${title}"!`);
      setActiveTab('applications');
    } catch (error: unknown) {
      setIsSubmittingApp(false);
      const message = error instanceof Error ? error.message : 'Unable to submit the application.';
      setApplyErrors({ submit: message });
      triggerToast(message);
    }
  };

  // Chatbot Q&A simulation
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !selectedOpp) return;

    const userMsg = chatInput;
    setChatHistory(prev => [...prev, { sender: 'user', text: userMsg }]);
    setChatInput('');
    setIsTyping(true);

    setTimeout(() => {
      let response = '';
      const textLower = userMsg.toLowerCase();
      
      if (textLower.includes('rate') || textLower.includes('interest')) {
        response = selectedOpp.loanRate
          ? `The published interest rate is ${selectedOpp.loanRate}% per year${selectedOpp.loanGrace ? ` with a ${selectedOpp.loanGrace}-month grace period` : ''}.`
          : 'The publisher has not specified an interest rate for this opportunity.';
      } else if (textLower.includes('deadline') || textLower.includes('when')) {
        response = `The deadline for this opportunity is ${selectedOpp.deadline}. I recommend submitting your file 3 days prior.`;
      } else if (textLower.includes('document') || textLower.includes('file') || textLower.includes('upload')) {
        response = `You will need: ${selectedOpp.requiredDocs.join(', ')}. Currently, your tax compliance matches!`;
      } else if (textLower.includes('collateral') || textLower.includes('land')) {
        response = selectedOpp.collateralRequired
          ? `Collateral is required${selectedOpp.collateralType ? `: ${selectedOpp.collateralType}` : ''}.`
          : 'The published requirements do not require collateral.';
      } else {
        response = `The maximum published funding is ${selectedOpp.maxFunding}. Your current profile match is ${selectedOpp.matchPercent}%; the publisher makes the final eligibility decision.`;
      }

      setChatHistory(prev => [...prev, { sender: 'ai', text: response }]);
      setIsTyping(false);
    }, 1500);
  };

  // Launch Virtual Training Room
  const startWebinar = (tr: Training) => {
    setActiveLiveTraining(tr);
  };

  const closeWebinar = () => {
    setActiveLiveTraining(null);
  };

  const filteredMarketplace = useMemo(() => {
    return scoredOpportunities.filter(opp => {
      const matchSearch =
        opp.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        opp.institution.toLowerCase().includes(searchTerm.toLowerCase()) ||
        stripFormattedText(opp.description).toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = categoryFilter === 'All' || opp.category === categoryFilter;
      const matchSector =
        sectorFilter === 'All' ||
        opp.sectors.some(s => s.toLowerCase().includes(sectorFilter.toLowerCase()));
      return matchSearch && matchCat && matchSector;
    });
  }, [scoredOpportunities, searchTerm, categoryFilter, sectorFilter]);

  const hubTabs = [
    { id: 'marketplace' as const, label: 'Opportunities', count: opportunities.length, icon: <Coins className="h-4 w-4" /> },
    { id: 'readiness' as const, label: 'My loan readiness', count: `${calculatedReadiness}%`, icon: <TrendingUp className="h-4 w-4" /> },
    { id: 'trainings' as const, label: 'Training', count: trainings.length, icon: <Award className="h-4 w-4" /> },
    { id: 'applications' as const, label: 'My applications', count: applications.length, icon: <FileCheck className="h-4 w-4" /> }
  ];
  const approvedCount = applications.filter((a) => ['Approved', 'Disbursed', 'Completed'].includes(a.status)).length;
  const matchedCount = scoredOpportunities.filter((o) => o.matchPercent >= 60).length;
  const goToCatalog = () => {
    setActiveTab('marketplace');
    document.getElementById('marketplace-list')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed right-5 top-5 z-[90] flex items-center gap-2 border border-success bg-success px-4 py-3 text-sm font-semibold text-white shadow-modal">
          <CheckCircle className="h-4 w-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <Target className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">Opportunity hub</h1>
            <p className="text-sm text-white/80">Loans, grants and programmes from partner banks — matched to your business records.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 bg-brand-strong">
          <button type="button" onClick={() => setActiveTab('readiness')} className="cell-btn cell-btn-dark border-l border-white/40">
            <TrendingUp /> Check readiness
          </button>
          <button type="button" onClick={goToCatalog} className="cell-btn cell-btn-success border-l border-white/40">
            <Search /> Browse opportunities
          </button>
        </div>
      </div>

      {/* ===== Evaluation / matching strip ===== */}
      {isUnder90Days ? (
        <div className="cell-panel flex flex-col items-stretch !border-warning sm:flex-row">
          <div className="flex flex-1 items-center gap-3 bg-warning-soft px-4 py-3 text-sm text-warning-ink">
            <span className="flex size-8 shrink-0 items-center justify-center bg-warning text-white">
              <Clock className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <strong>Evaluation period:</strong> day {smeSystemDays} of {EVALUATION_PERIOD_DAYS}. AI matching unlocks in {remainingEvaluationDays} days —
              you can already apply manually.
              <div className="mt-1.5 h-2 w-full max-w-md bg-white">
                <div className="h-full bg-warning" style={{ width: `${evaluationProgressPercent}%` }} />
              </div>
            </div>
          </div>
          <span className="flex items-center justify-center bg-warning px-4 font-mono text-lg font-bold text-white">{evaluationProgressPercent}%</span>
        </div>
      ) : (
        <div className="cell-panel flex items-stretch !border-success">
          <div className="flex flex-1 items-center gap-3 bg-success-soft px-4 py-3 text-sm text-success-ink">
            <span className="flex size-8 shrink-0 items-center justify-center bg-success text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <span>
              <strong>AI matching is on:</strong> {matchedCount} opportunit{matchedCount === 1 ? 'y matches' : 'ies match'} your business records.
            </span>
          </div>
          <span className="flex items-center justify-center bg-success px-4 font-mono font-bold text-white">Readiness {calculatedReadiness}%</span>
        </div>
      )}

      {/* ===== Overview ===== */}
      <section className="cell-panel">
        <div className="cell-title"><h2>Overview</h2><small>Click a cell to open that list</small></div>
        <div className="cell-stats">
          <div className="cursor-pointer hover:bg-brand-soft" onClick={() => setActiveTab('marketplace')}>
            <div className="stat-head"><Coins className="h-4 w-4" /> Available</div>
            <div className="stat-value">{opportunities.length}</div>
            <div className="stat-hint">Loans, grants &amp; programmes</div>
          </div>
          <div className="cursor-pointer hover:bg-brand-soft" onClick={() => setActiveTab('marketplace')}>
            <div className="stat-head"><Sparkles className="h-4 w-4" /> Matched for you</div>
            <div className={`stat-value ${isUnder90Days ? '!text-2xl' : 'text-success'}`}>{isUnder90Days ? 'Day 90' : matchedCount}</div>
            <div className="stat-hint">{isUnder90Days ? 'Unlocks after evaluation' : '60% or more of criteria met'}</div>
          </div>
          <div className="cursor-pointer hover:bg-brand-soft" onClick={() => setActiveTab('readiness')}>
            <div className="stat-head"><TrendingUp className="h-4 w-4" /> Readiness</div>
            <div className={`stat-value ${calculatedReadiness >= 80 ? 'text-success' : calculatedReadiness >= 60 ? 'text-warning' : 'text-danger'}`}>
              {calculatedReadiness}%
            </div>
            <div className="stat-hint">From your live records</div>
          </div>
          <div className="cursor-pointer hover:bg-brand-soft" onClick={() => setActiveTab('applications')}>
            <div className="stat-head"><FileText className="h-4 w-4" /> Applications</div>
            <div className="stat-value text-brand">{applications.length}</div>
            <div className="stat-hint">{approvedCount} approved</div>
          </div>
        </div>
      </section>

      {/* ===== Recommendation ===== */}
      {isUnder90Days ? (
        <section className="cell-panel !border-warning">
          <div className="cell-title !bg-warning"><h2 className="flex items-center gap-2"><Lock className="h-4 w-4" /> Recommendations unlock on day 90</h2><small>{remainingEvaluationDays} days left</small></div>
          <div className="grid grid-cols-1 lg:grid-cols-3">
            <div className="space-y-2 px-4 py-3 text-sm text-body lg:col-span-2 lg:border-r lg:border-slate-300">
              <p>
                Elevata does not push any product during your first 90 days, so lenders see fair, verified records when they review you.
              </p>
              <p className="font-semibold text-ink">To score well on day 90:</p>
              <ul className="list-disc space-y-0.5 pl-5">
                <li>Record your sales and invoices every day.</li>
                <li>Record expenses, rent, utilities and supplier bills.</li>
                <li>Keep your stock levels up to date.</li>
              </ul>
            </div>
            <div className="flex flex-col justify-between border-t border-slate-300 lg:border-t-0">
              <div className="px-4 py-3">
                <div className="text-xs font-semibold text-slate-500">Open for manual applications</div>
                <div className="font-mono text-2xl font-bold text-ink">{opportunities.length} programmes</div>
              </div>
              <button type="button" onClick={goToCatalog} className="cell-btn cell-btn-dark border-t border-slate-300">
                <Search /> Browse opportunities
              </button>
            </div>
          </div>
        </section>
      ) : recommendedOpp ? (
        <section className="cell-panel !border-success">
          <div className="cell-title !bg-success">
            <h2 className="flex items-center gap-2"><Sparkles className="h-4 w-4" /> Recommended for you</h2>
            <small>{recommendedOpp.matchPercent}% match</small>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3">
            <div className="space-y-2 px-4 py-3 lg:col-span-2 lg:border-r lg:border-slate-300">
              <h3 className="text-lg font-bold text-ink">{recommendedOpp.title}</h3>
              <p className="flex items-center gap-1.5 text-sm text-slate-600">
                <Building2 className="h-4 w-4 text-brand" /> {recommendedOpp.institution} · {recommendedOpp.category}
              </p>
              <p className="line-clamp-2 text-sm text-body">{stripFormattedText(recommendedOpp.description)}</p>
              <div className="border-l-4 border-l-success bg-success-soft px-3 py-2 text-sm text-success-ink">
                <div className="font-semibold">Why you match</div>
                <ul className="list-disc pl-5">
                  <li>Your turnover meets the minimum of {formatRWF(recommendedOpp.minRevenue)}.</li>
                  <li>Your health score ({activeSme.healthScore}) shows a low borrowing risk.</li>
                  <li>Your sector ({activeSme.sector}) is one this programme targets.</li>
                </ul>
              </div>
            </div>
            <div className="flex flex-col justify-between border-t border-slate-300 lg:border-t-0">
              <table className="w-full text-sm">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="bg-surface px-4 py-2 text-xs font-semibold text-slate-500">Max funding</td>
                    <td className="px-4 py-2 text-right font-mono font-bold text-ink">{recommendedOpp.maxFunding}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="bg-surface px-4 py-2 text-xs font-semibold text-slate-500">Deadline</td>
                    <td className="px-4 py-2 text-right font-mono">{recommendedOpp.deadline}</td>
                  </tr>
                </tbody>
              </table>
              <div className="grid grid-cols-2 border-t border-slate-300">
                <button type="button" onClick={() => setSelectedOppId(recommendedOpp.id)} className="cell-btn cell-btn-primary">
                  <FileText /> Details
                </button>
                <button type="button" onClick={() => handleOpenApplyModal(recommendedOpp)} className="cell-btn cell-btn-success border-l border-white/40">
                  <Send /> Apply
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ===== Tabs + content ===== */}
      <section id="marketplace-list" className="cell-panel">
        <div className="no-scrollbar grid grid-flow-col overflow-x-auto border-b border-slate-400">
          {hubTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-12 items-center justify-center gap-2 whitespace-nowrap border-r border-slate-300 px-4 text-sm font-semibold transition last:border-r-0 ${
                  isActive ? 'bg-brand text-white' : 'bg-white text-slate-700 hover:bg-brand-soft hover:text-brand-strong'
                }`}
              >
                <span className={isActive ? 'text-white' : 'text-brand'}>{tab.icon}</span>
                {tab.label}
                <span className={`min-w-[1.5rem] px-1.5 py-0.5 text-center font-mono text-xs font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* ---------- TAB 1: Opportunities ---------- */}
        {activeTab === 'marketplace' && (
          <>
            <div className="cell-toolbar">
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="w-52 px-3" aria-label="Category">
                <option value="All">All categories ({opportunities.length})</option>
                <option value="Loan">Loans &amp; credit</option>
                <option value="Grant">Grants &amp; subsidies</option>
                <option value="Savings Product">Savings products</option>
                <option value="Investment">Investment</option>
              </select>
              <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)} className="w-52 px-3" aria-label="Sector">
                <option value="All">All sectors</option>
                <option value="Agriculture">Agriculture &amp; agri-processing</option>
                <option value="Retail">Retail &amp; wholesale</option>
                <option value="Manufacturing">Manufacturing</option>
                <option value="Technology">Technology &amp; digital</option>
                <option value="Logistics">Logistics &amp; transport</option>
              </select>
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search programme, bank or criteria…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-9"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <button type="button" onClick={() => setViewMode(viewMode === 'grid' ? 'table' : 'grid')} className="cell-btn cell-btn-dark whitespace-nowrap">
                {viewMode === 'grid' ? <><List /> Table view</> : <><LayoutGrid /> Card view</>}
              </button>
            </div>

            {filteredMarketplace.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Coins className="mx-auto h-9 w-9 text-slate-300" />
                <h3 className="mt-2 font-semibold text-slate-700">
                  {opportunities.length === 0 ? 'No opportunities published yet' : 'No opportunities match these filters'}
                </h3>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredMarketplace.map((opp) => {
                  const saved = bookmarkedOpportunities.includes(opp.id);
                  return (
                    <div key={opp.id} className="flex flex-col border border-slate-400 bg-white">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-300 bg-surface px-3 py-2">
                        <span className="bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-strong">{opp.category}</span>
                        <button
                          type="button"
                          onClick={() => {
                            bookmarkOpportunity(opp.id);
                            triggerToast(saved ? 'Removed from saved.' : 'Opportunity saved.');
                          }}
                          className={`p-1 transition hover:text-brand ${saved ? 'text-brand' : 'text-slate-400'}`}
                          title={saved ? 'Remove from saved' : 'Save opportunity'}
                          aria-pressed={saved}
                        >
                          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <div className="flex-1 space-y-1.5 px-4 py-3">
                        <h3 className="line-clamp-2 font-bold leading-snug text-ink">{opp.title}</h3>
                        <p className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                          <Building2 className="h-3.5 w-3.5 text-brand" /> <span className="truncate">{opp.institution}</span>
                        </p>
                        <p className="line-clamp-2 text-sm text-slate-600">{stripFormattedText(opp.description)}</p>
                      </div>

                      <div className="grid grid-cols-3 border-t border-slate-300 text-sm">
                        <div className="border-r border-slate-300 px-3 py-2">
                          <div className="text-xs font-semibold text-slate-500">{isUnder90Days ? 'Status' : 'Match'}</div>
                          <div className="font-mono font-bold text-success">{isUnder90Days ? 'Open' : `${opp.matchPercent}%`}</div>
                        </div>
                        <div className="border-r border-slate-300 px-3 py-2">
                          <div className="text-xs font-semibold text-slate-500">{isUnder90Days ? 'Review' : 'Chance'}</div>
                          <div
                            className={`font-semibold ${
                              isUnder90Days ? 'text-slate-700' : opp.chance === 'High' ? 'text-success' : opp.chance === 'Medium' ? 'text-warning' : 'text-danger'
                            }`}
                          >
                            {isUnder90Days ? 'Direct' : opp.chance}
                          </div>
                        </div>
                        <div className="px-3 py-2">
                          <div className="text-xs font-semibold text-slate-500">Max funding</div>
                          <div className="truncate font-mono font-bold text-ink" title={opp.maxFunding}>{opp.maxFunding}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 border-t border-slate-400">
                        <button type="button" onClick={() => setSelectedOppId(opp.id)} className="cell-btn cell-btn-primary">
                          <FileText /> Details
                        </button>
                        <button type="button" onClick={() => handleOpenApplyModal(opp)} className="cell-btn cell-btn-success border-l border-white/40">
                          <Send /> Apply
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="cell-table min-w-[980px]">
                  <thead>
                    <tr>
                      <th className="w-10 text-center">#</th>
                      <th>Programme</th>
                      <th>Institution</th>
                      <th>Category</th>
                      <th className="text-right">Max funding</th>
                      <th className="text-center">{isUnder90Days ? 'Status' : 'Match'}</th>
                      <th>Deadline</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMarketplace.map((opp, idx) => (
                      <tr key={opp.id}>
                        <td className="text-center font-mono text-slate-500">{idx + 1}</td>
                        <td className="max-w-sm">
                          <div className="font-semibold">{opp.title}</div>
                          <div className="line-clamp-1 text-xs text-slate-500">{stripFormattedText(opp.description)}</div>
                        </td>
                        <td className="whitespace-nowrap">
                          <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5 text-brand" /> {opp.institution}</span>
                        </td>
                        <td><span className="bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-strong">{opp.category}</span></td>
                        <td className="whitespace-nowrap text-right font-mono font-semibold">{opp.maxFunding}</td>
                        <td className="text-center font-mono font-bold text-success">{isUnder90Days ? 'Open' : `${opp.matchPercent}%`}</td>
                        <td className="whitespace-nowrap font-mono text-sm">{opp.deadline}</td>
                        <td className="text-center">
                          <div className="inline-flex">
                            <button type="button" onClick={() => setSelectedOppId(opp.id)} className="cell-btn cell-btn-primary cell-btn-sm">
                              Details
                            </button>
                            <button type="button" onClick={() => handleOpenApplyModal(opp)} className="cell-btn cell-btn-success cell-btn-sm">
                              Apply
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* ---------- TAB 2: Readiness ---------- */}
        {activeTab === 'readiness' && (
          <>
            <div className="cell-title"><h2>My loan readiness</h2><small>Linked to your live business records</small></div>
            <div className="grid grid-cols-2 lg:grid-cols-5">
              {[
                { label: 'Overall readiness', value: calculatedReadiness, sub: 'Borrowing capability' },
                { label: 'Business health', value: activeSme.healthScore, sub: 'Stability' },
                { label: 'Documents', value: calculatedDocScore, sub: 'KYC & licences' },
                { label: 'Tax compliance', value: taxClearanceUploaded ? 100 : 70, sub: 'RRA clearance' },
                { label: 'Financial records', value: 90, sub: 'Digital record keeping' }
              ].map((gauge) => {
                const tone = gauge.value >= 80 ? colors.success : gauge.value >= 60 ? colors.warning : colors.danger;
                return (
                  <div key={gauge.label} className="flex flex-col items-center border-b border-r border-slate-300 px-3 py-4 text-center">
                    <div className="text-sm font-semibold text-slate-600">{gauge.label}</div>
                    <div className="relative my-2 flex items-center justify-center">
                      <svg className="h-16 w-16 -rotate-90">
                        <circle cx="32" cy="32" r="26" stroke={colors.line} strokeWidth="6" fill="transparent" />
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          stroke={tone}
                          strokeWidth="6"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 26}
                          strokeDashoffset={((100 - gauge.value) / 100) * (2 * Math.PI * 26)}
                          className="transition-all duration-500"
                        />
                      </svg>
                      <span className="absolute font-mono text-sm font-bold text-ink">{gauge.value}%</span>
                    </div>
                    <div className="text-xs text-slate-500">{gauge.sub}</div>
                  </div>
                );
              })}
            </div>

            <div className="cell-title"><h2 className="flex items-center gap-2"><Sparkles className="h-4 w-4" /> Actions to raise your score</h2></div>
            <table className="cell-table">
              <tbody>
                {[
                  {
                    id: 'tax',
                    title: 'Upload your RRA tax clearance certificate',
                    desc: 'Raises tax compliance to 100%.',
                    done: taxClearanceUploaded,
                    action: () => {
                      setTaxClearanceUploaded(true);
                      triggerToast('Tax clearance uploaded. Compliance is now 100%.');
                    }
                  },
                  {
                    id: 'audited',
                    title: 'Upload an audited stock / inventory statement',
                    desc: 'Verifies your assets and raises borrowing capacity.',
                    done: auditedStatementsUploaded,
                    action: () => {
                      setAuditedStatementsUploaded(true);
                      triggerToast('Audited statement uploaded. Documents score updated.');
                    }
                  },
                  {
                    id: 'profile',
                    title: 'Complete your business profile',
                    desc: 'Add your location and verify the owner’s registration.',
                    done: profileCompleted,
                    action: () => {
                      setProfileCompleted(true);
                      triggerToast('Business profile completed. Readiness improved.');
                    }
                  }
                ].map((item) => (
                  <tr key={item.id}>
                    <td className="w-10 text-center">
                      {item.done ? <CheckCircle className="mx-auto h-5 w-5 text-success" /> : <Clock className="mx-auto h-5 w-5 text-slate-400" />}
                    </td>
                    <td>
                      <div className={`font-semibold ${item.done ? 'text-slate-400 line-through' : 'text-ink'}`}>{item.title}</div>
                      <div className="text-xs text-slate-500">{item.desc}</div>
                    </td>
                    <td className="w-36 text-right">
                      {item.done ? (
                        <span className="text-sm font-semibold text-success">Done</span>
                      ) : (
                        <button type="button" onClick={item.action} className="cell-btn cell-btn-primary cell-btn-sm">
                          <UploadCloud /> Do it now
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {/* ---------- TAB 3: Training ---------- */}
        {activeTab === 'trainings' && (
          <>
            <div className="cell-title">
              <div>
                <h2>Training from partner banks</h2>
                <p className="text-sm">Live masterclasses with certificates — each one adds +12% to your readiness.</p>
              </div>
              <Link to="/trainings" className="cell-btn cell-btn-white cell-btn-sm">
                <Award /> All training
              </Link>
            </div>
            {trainings.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-slate-500">No training sessions have been scheduled yet.</div>
            ) : (
              <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
                {trainings.map((tr) => {
                  const isLive = tr.status === 'live';
                  const isCompleted = tr.completed || tr.attended;
                  return (
                    <div key={tr.id} className={`flex flex-col border bg-white ${isLive ? 'border-danger border-t-4' : 'border-slate-400'}`}>
                      <div className="flex items-center justify-between gap-2 border-b border-slate-300 bg-surface px-3 py-2">
                        {isLive ? (
                          <span className="flex items-center gap-1 bg-danger px-2 py-0.5 text-xs font-bold text-white">
                            <span className="size-1.5 animate-pulse bg-white" /> Live now
                          </span>
                        ) : isCompleted ? (
                          <span className="flex items-center gap-1 bg-success-soft px-2 py-0.5 text-xs font-bold text-success-ink">
                            <Check className="h-3 w-3" /> Completed
                          </span>
                        ) : (
                          <span className="bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-strong">Scheduled</span>
                        )}
                        {tr.hasCertificate && <span className="text-xs font-bold text-success-ink">+12% readiness</span>}
                      </div>
                      <div className="flex-1 space-y-1.5 px-4 py-3">
                        <h3 className="font-bold leading-snug text-ink">{tr.title}</h3>
                        <p className="line-clamp-2 text-sm text-slate-600">{stripFormattedText(tr.description)}</p>
                        {tr.opportunityTitle && (
                          <p className="flex items-center gap-1 text-xs font-semibold text-brand-strong">
                            <ShieldCheck className="h-3.5 w-3.5" /> Helps you qualify for: {tr.opportunityTitle}
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-2 border-t border-slate-300 text-sm">
                        <div className="border-r border-slate-300 px-3 py-2">
                          <div className="flex items-center gap-1 text-xs font-semibold text-slate-500"><Calendar className="h-3.5 w-3.5" /> When</div>
                          <div className="truncate font-mono font-semibold text-ink">{tr.date} · {tr.time}</div>
                        </div>
                        <div className="px-3 py-2">
                          <div className="flex items-center gap-1 text-xs font-semibold text-slate-500"><User className="h-3.5 w-3.5" /> Speaker</div>
                          <div className="truncate font-semibold text-ink">{tr.speaker}</div>
                        </div>
                      </div>
                      <div className="flex items-stretch justify-between border-t border-slate-400">
                        <span className="flex items-center px-3 text-xs text-slate-500">{tr.participantsCount} enrolled</span>
                        <button
                          type="button"
                          onClick={() => startWebinar(tr)}
                          className={`cell-btn cell-btn-sm ${isLive ? 'cell-btn-danger' : isCompleted ? 'cell-btn-dark' : 'cell-btn-primary'}`}
                        >
                          <Video /> {isLive ? 'Join live room' : isCompleted ? 'Review & certificate' : 'Attend'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ---------- TAB 4: Applications & repayments ---------- */}
        {activeTab === 'applications' && (
          <>
            <div className="cell-title">
              <div>
                <h2>Applications &amp; repayments</h2>
                <p className="text-sm">{applications.length} application{applications.length === 1 ? '' : 's'} · {approvedCount} approved</p>
              </div>
              <Link to="/my-applications" className="cell-btn cell-btn-white cell-btn-sm">
                <FileCheck /> Full list
              </Link>
            </div>

            {applications.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Coins className="mx-auto h-9 w-9 text-slate-300" />
                <h3 className="mt-2 font-semibold text-slate-700">No applications yet</h3>
                <p className="mx-auto max-w-sm text-sm text-slate-500">Browse opportunities published by partner banks and apply in a few minutes.</p>
                <button type="button" onClick={() => setActiveTab('marketplace')} className="mt-4 inline-flex cell-btn cell-btn-primary">
                  <Search /> Browse opportunities
                </button>
              </div>
            ) : (
              <div className="space-y-4 p-4">
                {applications.map((app) => {
                  const isApprovedOrActive = ['Approved', 'Disbursed', 'Completed'].includes(app.status);
                  const isDisbursed = app.disbursed || app.status === 'Disbursed';
                  const isCompleted = app.status === 'Completed' || (app.remainingBalance !== undefined && app.remainingBalance <= 0);
                  const approvedAmt = app.approvedAmount || app.requestedAmount || 5000000;
                  const fallbackTotal = Math.round(approvedAmt * (1 + ((app.interestRate ?? 12) / 100) * ((app.termMonths || 12) / 12)));
                  const totalPayable = app.totalPayable || fallbackTotal;
                  const installment = app.monthlyInstallment || Math.round(totalPayable / (app.termMonths || 12));
                  const totalPaid = app.totalPaid || 0;
                  const remainingBal = app.remainingBalance !== undefined ? app.remainingBalance : Math.max(0, totalPayable - totalPaid);
                  const repaymentPct = totalPayable > 0 ? Math.min(100, Math.round((totalPaid / totalPayable) * 100)) : 0;
                  const isHistoryOpen = expandedHistoryAppId === app.id;
                  const stages = [
                    { label: 'Submitted', hint: app.appliedAt, state: 'done' },
                    { label: 'Under review', hint: app.status === 'Submitted' ? 'Waiting for an officer' : 'Risk assessment', state: app.status === 'Submitted' ? 'current' : 'done' },
                    {
                      label: app.status === 'Rejected' ? 'Declined' : isCompleted ? 'Fully repaid' : 'Decision',
                      hint: isApprovedOrActive ? (isDisbursed ? 'Money released' : 'Approved') : app.status === 'Rejected' ? 'See feedback' : 'Pending',
                      state: isApprovedOrActive ? 'done' : app.status === 'Rejected' ? 'failed' : 'todo'
                    }
                  ];
                  const statusTone = isCompleted || isApprovedOrActive ? 'bg-success' : app.status === 'Rejected' ? 'bg-danger' : app.status === 'Under Review' ? 'bg-warning' : 'bg-slate-500';

                  return (
                    <div key={app.id} className="border border-slate-400 bg-white">
                      <div className="flex flex-col items-stretch border-b border-slate-300 sm:flex-row">
                        <div className="min-w-0 flex-1 bg-surface px-4 py-2.5">
                          <h3 className="truncate font-bold text-ink">{app.opportunityTitle}</h3>
                          <p className="flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5 text-brand" /> {app.institution || 'Partner lender'}</span>
                            <span className="font-mono">#{app.id.slice(0, 8)}</span>
                            <span>Applied {app.appliedAt}</span>
                          </p>
                        </div>
                        <span className={`flex items-center justify-center px-4 py-2 text-xs font-bold uppercase tracking-wider text-white ${statusTone}`}>
                          {isCompleted ? 'Fully repaid' : app.status === 'Disbursed' ? 'Active loan' : app.status === 'Rejected' ? 'Declined' : app.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 border-b border-slate-300">
                        {stages.map((st, i) => (
                          <div
                            key={st.label}
                            className={`flex items-center gap-2.5 border-r border-slate-300 px-3 py-2.5 last:border-r-0 ${
                              st.state === 'done' ? 'bg-success-soft' : st.state === 'current' ? 'bg-warning-soft' : st.state === 'failed' ? 'bg-danger-soft' : 'bg-white'
                            }`}
                          >
                            <span
                              className={`flex size-7 shrink-0 items-center justify-center text-sm font-bold text-white ${
                                st.state === 'done' ? 'bg-success' : st.state === 'current' ? 'bg-warning' : st.state === 'failed' ? 'bg-danger' : 'bg-slate-300'
                              }`}
                            >
                              {st.state === 'done' ? <Check className="size-4" aria-hidden /> : st.state === 'failed' ? <X className="size-4" aria-hidden /> : i + 1}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-ink">{st.label}</span>
                              <span className="block truncate text-xs text-slate-600">{st.hint}</span>
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 border-b border-slate-300 sm:grid-cols-4">
                        {[
                          { k: 'Requested', v: formatRWF(app.requestedAmount || 0), mono: true },
                          { k: 'Term', v: `${app.termMonths || 12} months`, mono: true },
                          { k: 'Contact', v: app.contactPhone || 'Registered phone' },
                          { k: 'Purpose', v: app.purpose || 'Working capital' }
                        ].map((c) => (
                          <div key={c.k} className="border-r border-slate-300 px-3 py-2 last:border-r-0">
                            <div className="text-xs font-semibold text-slate-500">{c.k}</div>
                            <div className={`truncate font-semibold text-ink ${c.mono ? 'font-mono' : ''}`} title={String(c.v)}>{c.v}</div>
                          </div>
                        ))}
                      </div>

                      <div className="border-b border-l-4 border-slate-300 border-l-brand bg-brand-soft/50 px-4 py-2.5 text-sm">
                        <div className="mb-0.5 flex items-center gap-1.5 text-xs font-bold text-brand-strong">
                          <Building2 className="h-3.5 w-3.5" /> Lender feedback
                        </div>
                        <p className="italic text-body">“{app.feedback || 'Your application is with the credit committee.'}”</p>
                      </div>

                      {isApprovedOrActive && (
                        <>
                          <div className="cell-title !bg-success">
                            <h3 className="flex items-center gap-2"><Coins className="h-4 w-4" /> Loan &amp; repayments</h3>
                            <small>{isDisbursed ? `Disbursed${app.disbursedAt ? ` ${app.disbursedAt.slice(0, 10)}` : ''}` : 'Approved — waiting for release'}</small>
                          </div>
                          <div className="cell-stats">
                            <div>
                              <div className="stat-head">Approved</div>
                              <div className="stat-value !text-lg xl:!text-xl">{formatRWF(approvedAmt)}</div>
                              <div className="stat-hint">{app.interestRate || 12}% p.a. · {app.termMonths || 12} months</div>
                            </div>
                            <div>
                              <div className="stat-head">Monthly</div>
                              <div className="stat-value !text-lg text-brand xl:!text-xl">{formatRWF(installment)}</div>
                              <div className="stat-hint">Next due {app.nextDueDate || 'within 30 days'}</div>
                            </div>
                            <div>
                              <div className="stat-head">Repaid</div>
                              <div className="stat-value !text-lg text-success xl:!text-xl">{formatRWF(totalPaid)}</div>
                              <div className="stat-hint">{repaymentPct}% of {formatRWF(totalPayable)}</div>
                            </div>
                            <div>
                              <div className="stat-head">Still owed</div>
                              <div className={`stat-value !text-lg xl:!text-xl ${remainingBal === 0 ? 'text-success' : ''}`}>{formatRWF(remainingBal)}</div>
                              <div className="stat-hint">{remainingBal === 0 ? 'Loan fully settled' : 'Principal + interest'}</div>
                            </div>
                          </div>
                          <div className="h-2 w-full bg-slate-200">
                            <div className="h-full bg-success transition-all" style={{ width: `${repaymentPct}%` }} />
                          </div>
                          <div className="flex flex-wrap items-stretch border-t border-slate-300">
                            {remainingBal > 0 ? (
                              <button type="button" onClick={() => handleOpenPaymentModal(app)} className="cell-btn cell-btn-success">
                                <CreditCard /> Make a payment
                              </button>
                            ) : (
                              <span className="flex items-center gap-1.5 bg-success-soft px-4 text-sm font-semibold text-success-ink">
                                <CheckCircle className="h-4 w-4" /> Fully repaid
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setExpandedHistoryAppId(isHistoryOpen ? null : app.id)}
                              className="cell-btn cell-btn-dark"
                            >
                              <History /> {isHistoryOpen ? 'Hide payments' : `Payments (${app.payments?.length || 0})`}
                            </button>
                            <span className="ml-auto flex items-center px-3 text-xs text-slate-500">MTN MoMo · Airtel · bank · card</span>
                          </div>

                          {isHistoryOpen &&
                            (app.payments && app.payments.length > 0 ? (
                              <div className="overflow-x-auto border-t border-slate-300">
                                <table className="cell-table min-w-[720px]">
                                  <thead>
                                    <tr>
                                      <th>Date</th>
                                      <th>Reference</th>
                                      <th>Method</th>
                                      <th>Paid by</th>
                                      <th className="text-right">Amount</th>
                                      <th>Status</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {app.payments.map((p) => (
                                      <tr key={p.id}>
                                        <td className="whitespace-nowrap font-mono text-sm">{new Date(p.paidAt).toLocaleDateString()}</td>
                                        <td className="font-mono font-semibold">{p.reference}</td>
                                        <td>{p.method}</td>
                                        <td>{p.paidBy}</td>
                                        <td className="whitespace-nowrap text-right font-mono font-semibold text-success">{formatRWF(p.amount)}</td>
                                        <td><span className="bg-success-soft px-2 py-0.5 text-xs font-bold text-success-ink">{p.status}</span></td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <p className="border-t border-slate-300 px-4 py-3 text-sm text-slate-500">
                                No payments yet. Use “Make a payment” to pay your first installment.
                              </p>
                            ))}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {selectedOpp && (() => {
        const activeSmeLocation = 'Not provided';
        const activeSmeAnnualRevenue = activeSme.monthlyData.reduce((sum, item) => sum + item.revenue, 0);
        const activeSmeMonthlyRevenue = activeSme.monthlyData[activeSme.monthlyData.length - 1]?.revenue || 0;
        const minMonthly = selectedOpp.minMonthlyRevenue || Math.round(selectedOpp.minRevenue / 12);

        return (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[80] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <div className="square-cells bg-white border border-brand-strong shadow-modal w-full max-w-5xl h-[650px] max-h-[92vh] overflow-hidden flex flex-col md:flex-row animate-in zoom-in-95 duration-150">
              
              {/* Left Column: Opportunity Core Details & Criteria */}
              <div className="min-w-0 flex-1 p-6 overflow-y-auto space-y-5 border-r border-slate-100">
                
                {/* Header info */}
                <div className="flex justify-between items-start gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap gap-1.5 items-center">
                      <span className="text-xs font-bold bg-header text-white px-2.5 py-0.5 rounded uppercase tracking-wider">
                        {selectedOpp.category}
                      </span>
                      {selectedOpp.category === 'Loan' && (
                        <span className="text-xs font-bold bg-sky-50 text-brand border border-sky-200 px-2.5 py-0.5 rounded uppercase flex items-center gap-1 font-mono">
                          <Coins className="w-3 h-3 text-brand" />
                          Credit Facility
                        </span>
                      )}
                      {selectedOpp.sectors.some((s) => s.toLowerCase().startsWith('agriculture')) && (
                        <span className="text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-0.5 rounded uppercase flex items-center gap-1">
                          <Sprout className="w-3 h-3 text-emerald-600" />
                          Agrisolutions
                        </span>
                      )}
                    </div>
                    
                    <h3 className="text-base font-bold text-slate-900 tracking-tight leading-snug">
                      {selectedOpp.title}
                    </h3>
                    <p className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                      <span>Offered by <strong className="text-slate-800 font-semibold">{selectedOpp.institution}</strong></span>
                      <span>·</span>
                      <span className="font-mono text-slate-600">Deadline: {selectedOpp.deadline}</span>
                    </p>
                  </div>
                  
                  <button
                    onClick={() => setSelectedOppId(null)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition shrink-0 md:hidden"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Verified Institution strip */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold uppercase tracking-widest text-brand flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-brand" />
                        Verified Financial Institution
                      </span>
                      <p className="text-xs font-bold text-slate-900">{selectedOpp.publisher?.institutionName || selectedOpp.institution}</p>
                      {selectedOpp.publisher?.representativeName && (
                        <p className="text-xs text-slate-500">Officer / Desk: {selectedOpp.publisher.representativeName}</p>
                      )}
                    </div>
                    <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold rounded-full uppercase tracking-wider">
                      Active
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-2 pt-2 border-t border-slate-200/60">
                    {selectedOpp.publisher?.phone && (
                      <a href={`tel:${selectedOpp.publisher.phone}`} className="flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-sm">
                        <Phone className="h-3 w-3 text-brand" />
                        {selectedOpp.publisher.phone}
                      </a>
                    )}
                    {selectedOpp.publisher?.email && (
                      <a href={`mailto:${selectedOpp.publisher.email}`} className="flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-sm">
                        <Mail className="h-3 w-3 text-brand" />
                        Email Desk
                      </a>
                    )}
                    {selectedOpp.publisher?.website && (
                      <a href={selectedOpp.publisher.website} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-sm">
                        <Globe className="h-3 w-3 text-brand" />
                        Web Portal
                      </a>
                    )}
                  </div>
                </div>

                {/* Key Financing Terms Breakdown */}
                {selectedOpp.category === 'Loan' && (
                  <div className="bg-slate-50/90 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5 text-brand" />
                        Financing Terms &amp; Cost Structure
                      </span>
                      <span className="text-xs font-mono text-slate-500">Ledger-backed</span>
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="p-2.5 bg-white rounded-lg border border-slate-200 shadow-sm">
                        <span className="text-slate-400 block text-xs uppercase tracking-wider font-semibold">Interest Rate</span>
                        <span className="font-bold text-slate-900 block text-xs mt-0.5">
                          {selectedOpp.loanRate ? `${selectedOpp.loanRate}% p.a.` : 'Standard'}
                        </span>
                      </div>
                      <div className="p-2.5 bg-white rounded-lg border border-slate-200 shadow-sm">
                        <span className="text-slate-400 block text-xs uppercase tracking-wider font-semibold">Repayment Term</span>
                        <span className="font-bold text-slate-900 block text-xs mt-0.5">
                          {selectedOpp.loanTerm ? `${selectedOpp.loanTerm} Months` : 'Negotiable'}
                        </span>
                      </div>
                      <div className="p-2.5 bg-white rounded-lg border border-slate-200 shadow-sm">
                        <span className="text-slate-400 block text-xs uppercase tracking-wider font-semibold">Grace Period</span>
                        <span className="font-bold text-slate-900 block text-xs mt-0.5">
                          {selectedOpp.loanGrace ? `${selectedOpp.loanGrace} Months` : 'None'}
                        </span>
                      </div>
                      <div className="p-2.5 bg-white rounded-lg border border-slate-200 shadow-sm">
                        <span className="text-slate-400 block text-xs uppercase tracking-wider font-semibold">Collateral Type</span>
                        <span className="font-bold text-slate-900 block text-xs mt-0.5 truncate" title={selectedOpp.collateralRequired ? (selectedOpp.collateralType || 'Asset Registration') : 'No Land Collateral'}>
                          {selectedOpp.collateralRequired ? (selectedOpp.collateralType || 'Asset Registration') : 'No Land Collateral'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Scope & Description */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest block font-sans">
                    Overview &amp; Scope
                  </h4>
                  <div className="p-3.5 bg-slate-50/80 border border-slate-200 rounded-xl leading-relaxed">
                    <FormattedText text={selectedOpp.description} />
                  </div>
                </div>

                {/* Benefits */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest block font-sans">
                    Program Benefits &amp; Terms
                  </h4>
                  <div className="p-3.5 bg-slate-50/80 border border-slate-200 rounded-xl leading-relaxed">
                    <FormattedText text={selectedOpp.benefits} />
                  </div>
                </div>

                {/* Published Requirements Summary Cards */}
                <div className="space-y-1.5 pt-2 border-t border-slate-150">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest block font-sans">
                    Published Program Requirements
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-xs uppercase tracking-wider font-bold">Min Turnover</span>
                      </div>
                      <strong className="text-slate-900 block text-xs font-mono font-bold truncate" title={`${formatRWF(minMonthly)}/mo`}>
                        {formatRWF(minMonthly)}/mo
                      </strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Coins className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-xs uppercase tracking-wider font-bold">Max Funding</span>
                      </div>
                      <strong className="text-slate-900 block text-xs font-mono font-bold truncate">
                        {selectedOpp.maxFunding}
                      </strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-xs uppercase tracking-wider font-bold">Operating Age</span>
                      </div>
                      <strong className="text-slate-900 block text-xs font-bold truncate">
                        {selectedOpp.minAge === 0 ? 'Any Age' : `${selectedOpp.minAge}+ Years`}
                      </strong>
                    </div>
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-xs uppercase tracking-wider font-bold">Target Districts</span>
                      </div>
                      <strong className="text-slate-900 block text-xs font-bold truncate" title={selectedOpp.eligLocations?.join(', ') || 'All districts'}>
                        {selectedOpp.eligLocations && selectedOpp.eligLocations.length > 0 ? selectedOpp.eligLocations.join(', ') : 'All districts'}
                      </strong>
                    </div>
                  </div>
                  {(() => {
                    const meta = (selectedOpp.metadata || {}) as { financedAssets?: unknown; creditHistory?: string; creditHistoryNote?: string };
                    const assets = Array.isArray(meta.financedAssets) ? (meta.financedAssets as string[]) : [];
                    const credit = CREDIT_HISTORY_OPTIONS.find((o) => o.value === meta.creditHistory && o.value !== 'not_checked');
                    if (assets.length === 0 && !credit) return null;
                    return (
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {assets.length > 0 && (
                          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                            <dt className="text-xs uppercase tracking-wider font-bold text-slate-400">Assets That Can Be Financed</dt>
                            <dd className="mt-1 text-xs font-bold text-slate-900">{assets.join(', ')}</dd>
                          </div>
                        )}
                        {credit && (
                          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                            <dt className="text-xs uppercase tracking-wider font-bold text-slate-400">Credit History</dt>
                            <dd className="mt-1 text-xs font-bold text-slate-900">
                              {credit.label}
                              {meta.creditHistoryNote ? <span className="block font-normal text-slate-600">{meta.creditHistoryNote}</span> : null}
                            </dd>
                          </div>
                        )}
                      </dl>
                    );
                  })()}
                </div>

                {/* Eligibility Match Table */}
                <div className="space-y-2 pt-2 border-t border-slate-150">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest block font-sans">
                    Business Profile Eligibility Match
                  </h4>
                  <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                    <table className="w-full text-left text-xs font-sans border-collapse bg-white">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-xs tracking-wider">
                          <th className="px-4 py-2.5">Requirement</th>
                          <th className="px-4 py-2.5">Criteria Threshold</th>
                          <th className="px-4 py-2.5">Your Profile</th>
                          <th className="px-4 py-2.5 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {[
                          {
                            name: 'Target Sector',
                            req: selectedOpp.sectors.join(', '),
                            val: businessSectorLabel(activeSme),
                            met: matchesOpportunitySectors(selectedOpp.sectors, activeSme)
                          },
                          {
                            name: 'Min Monthly Turnover',
                            req: formatRWF(minMonthly),
                            val: formatRWF(activeSmeMonthlyRevenue),
                            met: activeSmeMonthlyRevenue >= minMonthly
                          },
                          {
                            name: 'Min Annual Turnover',
                            req: formatRWF(selectedOpp.minRevenue),
                            val: formatRWF(activeSmeAnnualRevenue),
                            met: activeSmeAnnualRevenue >= selectedOpp.minRevenue
                          },
                          {
                            name: 'Business Age',
                            req: selectedOpp.minAge === 0 ? 'Any' : `${selectedOpp.minAge}+ Years`,
                            val: `${activeSme.age} Years`,
                            met: activeSme.age >= selectedOpp.minAge
                          },
                          {
                            name: 'Business Health Score',
                            req: `Min ${selectedOpp.minHealthScore}%`,
                            val: `${activeSme.healthScore}%`,
                            met: activeSme.healthScore >= selectedOpp.minHealthScore
                          },
                          {
                            name: 'Loan Readiness Score',
                            req: `Min ${selectedOpp.minReadinessScore}%`,
                            val: `${calculatedReadiness}%`,
                            met: calculatedReadiness >= selectedOpp.minReadinessScore
                          },
                          {
                            name: 'Geographical Scope',
                            req: selectedOpp.eligLocations && selectedOpp.eligLocations.length > 0 ? selectedOpp.eligLocations.join(', ') : 'All districts',
                            val: activeSmeLocation,
                            met: !selectedOpp.eligLocations || selectedOpp.eligLocations.length === 0
                          }
                        ].map((chk, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/60 transition">
                            <td className="px-4 py-2.5 font-semibold text-slate-800 text-xs">{chk.name}</td>
                            <td className="px-4 py-2.5 text-slate-600 font-mono text-xs">{chk.req}</td>
                            <td className="px-4 py-2.5 text-slate-600 font-mono text-xs">{chk.val}</td>
                            <td className="px-4 py-2.5 text-right">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border uppercase tracking-wider ${
                                chk.met 
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}>
                                {chk.met ? <Check className="w-2.5 h-2.5" /> : <AlertCircle className="w-2.5 h-2.5" />}
                                {chk.met ? 'Met' : 'Not Met'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Required Documentation Checklist */}
                <div className="space-y-2 pt-2 border-t border-slate-150">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest block font-sans">
                    Required Verification Files &amp; Checklist
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {selectedOpp.requiredDocs.map((doc, i) => {
                      const isTax = doc.toLowerCase().includes('tax') || doc.toLowerCase().includes('compliance') || doc.toLowerCase().includes('rra');
                      const isFinancial = doc.toLowerCase().includes('financial') || doc.toLowerCase().includes('ledger') || doc.toLowerCase().includes('statements');
                      const isLicense = doc.toLowerCase().includes('license') || doc.toLowerCase().includes('address') || doc.toLowerCase().includes('profile');
                      
                      let isUploaded = false;
                      let action = null;
                      let label = "";

                      if (isTax) {
                        isUploaded = taxClearanceUploaded;
                        action = () => {
                          setTaxClearanceUploaded(true);
                          triggerToast('Tax Clearance Certificate uploaded. Compliance score increased to 100%!');
                        };
                        label = "Upload Tax Certificate";
                      } else if (isFinancial) {
                        isUploaded = auditedStatementsUploaded;
                        action = () => {
                          setAuditedStatementsUploaded(true);
                          triggerToast('Financial statements uploaded successfully. Documentation score updated.');
                        };
                        label = "Upload Financials";
                      } else if (isLicense) {
                        isUploaded = profileCompleted;
                        action = () => {
                          setProfileCompleted(true);
                          triggerToast('Business profile completed. Readiness index improved.');
                        };
                        label = "Complete License Info";
                      } else {
                        isUploaded = false;
                        action = () => {
                          triggerToast(`"${doc}" uploaded successfully!`);
                        };
                        label = "Upload File";
                      }

                      return (
                        <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center gap-3">
                          <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 truncate max-w-[65%]">
                            <span className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 shrink-0">
                              {getDocIcon(doc, "w-3.5 h-3.5 text-slate-600")}
                            </span>
                            <span title={doc} className="truncate">{doc}</span>
                          </div>
                          {isUploaded ? (
                            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-2 py-1 rounded-lg flex items-center gap-1 uppercase tracking-wider font-sans shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Uploaded
                            </span>
                          ) : (
                            <button
                              onClick={action}
                              className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm transition flex items-center gap-1 shrink-0"
                            >
                              <FileUp className="w-3 h-3 text-slate-300" />
                              {label}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Right Column: AI Assistant Panel & Action Footer */}
              <div className="w-full md:w-[22rem] md:shrink-0 bg-slate-50/70 p-5 flex flex-col justify-between h-full border-t md:border-t-0 md:border-l border-slate-200">
                <div className="flex-1 flex flex-col justify-between h-[88%] overflow-hidden">
                  <div className="pb-3 border-b border-slate-200 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-sky-50 border border-sky-200 rounded-lg">
                        <Sparkles className="w-4 h-4 text-brand" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Elevata AI Advisor</h4>
                        <p className="text-xs text-slate-400 uppercase tracking-wider">Opportunity Copilot</p>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => setSelectedOppId(null)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition hidden md:block"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Chat conversation area */}
                  <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1 text-xs">
                    {chatHistory.map((msg, i) => (
                      <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`p-3 rounded-lg max-w-[88%] leading-relaxed ${
                          msg.sender === 'user'
                            ? 'bg-header text-white font-medium shadow-sm'
                            : 'bg-white border border-slate-200 text-slate-700 shadow-sm'
                        }`}>
                          {msg.text}
                        </div>
                      </div>
                    ))}
                    {isTyping && (
                      <div className="flex justify-start">
                        <div className="p-2.5 bg-white border border-slate-200 rounded-lg text-slate-400 font-sans flex items-center gap-2">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-brand" />
                          <span>AI Assistant is typing...</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Input query box */}
                  <form onSubmit={handleSendMessage} className="flex gap-2 pt-2.5 border-t border-slate-200">
                    <input
                      type="text"
                      placeholder="Ask about collateral, interest rates..."
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      className="accounting-input flex-1 !text-xs"
                    />
                    <button
                      type="submit"
                      className="accounting-btn-primary !h-8 !px-3 !bg-brand hover:!bg-brand-hover flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>

                <div className="pt-3 border-t border-slate-200 mt-3">
                  <button
                    onClick={() => {
                      const oppToApply = selectedOpp;
                      setSelectedOppId(null);
                      if (oppToApply) handleOpenApplyModal(oppToApply);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-brand hover:bg-brand-hover text-white text-xs font-bold rounded shadow-sm transition cursor-pointer"
                  >
                    <span>Proceed to Quick Apply</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* QUICK APPLY & DYNAMIC DOCUMENT UPLOAD MODAL */}
      {applyingOpp && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[80] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="square-cells bg-white border border-brand-strong shadow-modal w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
            
            {/* Header */}
            <div className="px-5 py-4 border-b border-brand-strong bg-brand-strong text-white flex justify-between items-start shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold bg-brand text-white px-2 py-0.5 rounded uppercase tracking-wider font-mono">
                    {applyingOpp.category} Facility Dossier
                  </span>
                  <span className="text-xs text-slate-300 font-mono">
                    Max: {applyingOpp.maxFunding}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white">
                  Apply for {applyingOpp.title}
                </h3>
                <p className="text-xs text-slate-300">
                  Offered by <strong className="text-white font-semibold">{applyingOpp.institution}</strong> · Deadline: <span className="font-mono text-brand-line">{applyingOpp.deadline}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setApplyingOpp(null)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmitApplication} className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
              
              {/* Top Section: Pre-filled Business Profile Dossier */}
              <div className="p-3.5 bg-slate-50/90 border border-slate-200 rounded-lg space-y-2.5">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-200">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    Applicant Business Dossier
                  </span>
                  <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    Verified SME
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-xs uppercase">Business Name</span>
                    <strong className="text-slate-800 font-bold block truncate">{activeSme.name}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-xs uppercase">Sector</span>
                    <strong className="text-slate-800 font-bold block truncate">{activeSme.sector}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-xs uppercase">Health Score</span>
                    <strong className="text-emerald-600 font-bold block font-mono">{activeSme.healthScore}%</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-xs uppercase">Loan Readiness</span>
                    <strong className="text-brand font-bold block font-mono">{calculatedReadiness}%</strong>
                  </div>
                </div>
              </div>

              {/* Funding Request Details */}
              <div className="space-y-3 pt-1">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block border-b pb-1 font-sans">
                  1. Funding &amp; Facility Request
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="accounting-label">
                        Requested Amount (FRW) <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-xs text-slate-400 font-mono">Max: {applyingOpp.maxFunding}</span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        value={applyAmount}
                        onChange={e => {
                          setApplyAmount(e.target.value);
                          if (applyErrors.applyAmount) {
                            setApplyErrors(prev => {
                              const copy = { ...prev };
                              delete copy.applyAmount;
                              return copy;
                            });
                          }
                        }}
                        placeholder="e.g. 5000000"
                        className={`accounting-input w-full font-mono ${
                          applyErrors.applyAmount ? 'border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/20' : ''
                        }`}
                        required
                      />
                    </div>
                    <div className="flex justify-between items-center text-xs text-slate-400 font-mono">
                      <span>Preview:</span>
                      <span className="font-semibold text-slate-700">{formatRWF(Number(applyAmount) || 0)}</span>
                    </div>
                    {applyErrors.applyAmount && (
                      <p className="text-xs font-bold text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" /> {applyErrors.applyAmount}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="accounting-label">
                      Intended Use of Funds <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={applyPurpose}
                      onChange={e => setApplyPurpose(e.target.value)}
                      className="accounting-select w-full"
                    >
                      <option value="Working Capital & Inventory Purchase">Working Capital &amp; Inventory Purchase</option>
                      <option value="Machinery & Equipment Acquisition">Machinery &amp; Equipment Acquisition</option>
                      <option value="Business Operations Expansion">Business Operations Expansion</option>
                      <option value="Agriculture & Supply Chain Financing">Agriculture &amp; Supply Chain Financing</option>
                      <option value="Technology & Digital Upgrade">Technology &amp; Digital Upgrade</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="accounting-label">
                      Repayment / Term
                    </label>
                    <select
                      value={applyTerm}
                      onChange={e => setApplyTerm(e.target.value)}
                      className="accounting-select w-full"
                    >
                      <option value="6">6 Months</option>
                      <option value="12">12 Months (1 Year)</option>
                      <option value="24">24 Months (2 Years)</option>
                      <option value="36">36 Months (3 Years)</option>
                    </select>
                  </div>

                  {applyingOpp?.loanRate !== undefined && Number(applyAmount) > 0 && (() => {
                    // Same flat-interest formula the bank uses at approval
                    const principal = Number(applyAmount);
                    const months = Number(applyTerm) || 12;
                    const rate = applyingOpp.loanRate as number;
                    const interest = Math.round(principal * (rate / 100) * (months / 12));
                    const total = principal + interest;
                    return (
                      <div className="sm:col-span-3 sm:order-last p-3 rounded-lg border border-amber-200 bg-amber-50/60 text-xs space-y-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-amber-800 block">
                          Estimated cost at {rate}% p.a. flat
                        </span>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono">
                          <span><span className="font-sans text-slate-500">Interest:</span> <strong className="text-amber-700">{formatRWF(interest)}</strong></span>
                          <span><span className="font-sans text-slate-500">Total to repay:</span> <strong className="text-slate-900">{formatRWF(total)}</strong></span>
                          <span><span className="font-sans text-slate-500">Monthly:</span> <strong className="text-emerald-700">{formatRWF(Math.round(total / months))}</strong></span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Estimate only — the bank confirms the final rate and amount when approving.
                        </p>
                      </div>
                    );
                  })()}

                  <div className="space-y-1">
                    <label className="accounting-label">
                      Contact Phone <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={applyPhone}
                      onChange={e => setApplyPhone(e.target.value)}
                      className="accounting-input w-full font-mono"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="accounting-label">
                      Official Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={applyEmail}
                      onChange={e => setApplyEmail(e.target.value)}
                      className="accounting-input w-full"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* DYNAMIC DOCUMENT UPLOADS BASED ON OPPORTUNITY REQUIREMENTS */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-b pb-1">
                  <div>
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block font-sans">
                      2. Required Compliance &amp; Verification Documents
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Upload verification files mapped to {applyingOpp.institution}'s underwriting checklist.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full font-bold">
                    {Object.keys(uploadedDocs).length} / {applyingOpp.requiredDocs.length || 1} Attached
                  </span>
                </div>

                {applyErrors.documents && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>{applyErrors.documents}</span>
                  </div>
                )}

                <div className="space-y-2">
                  {applyingOpp.requiredDocs && applyingOpp.requiredDocs.length > 0 ? (
                    applyingOpp.requiredDocs.map((doc, idx) => {
                      const isUploaded = !!uploadedDocs[doc];
                      const uploadedInfo = uploadedDocs[doc];

                      return (
                        <div
                          key={idx}
                          className={`p-3 rounded-lg border transition flex flex-col sm:flex-row justify-between sm:items-center gap-2.5 ${
                            isUploaded ? 'bg-emerald-50/40 border-emerald-200' : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="space-y-1 max-w-sm">
                            <div className="flex items-center gap-2">
                              <span className="p-1 bg-white border border-slate-200 rounded text-slate-600 shrink-0">
                                {getDocIcon(doc, `w-3.5 h-3.5 ${isUploaded ? 'text-emerald-600' : 'text-slate-500'}`)}
                              </span>
                              <strong className="text-xs font-bold text-slate-900">{doc}</strong>
                              <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 uppercase tracking-wider">
                                Required
                              </span>
                            </div>

                            {isUploaded ? (
                              <p className="text-xs text-emerald-700 font-mono pl-6 flex items-center gap-2">
                                <span className="truncate max-w-[200px]">{uploadedInfo.fileName}</span>
                                <span className="text-slate-400">({uploadedInfo.fileSize})</span>
                                <span className="text-slate-400">· {uploadedInfo.uploadedAt}</span>
                              </p>
                            ) : (
                              <>
                                <p className="text-xs text-slate-400 pl-6">
                                  PDF, PNG, JPG, XLSX, DOCX · Max 10 MB
                                </p>
                                {applyErrors[doc] && (
                                  <p className="text-xs font-semibold text-rose-600 pl-6">{applyErrors[doc]}</p>
                                )}
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                            {isUploaded ? (
                              <div className="flex items-center gap-1.5">
                                <span className="px-2 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                                  Attached
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveUploadedDoc(doc)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-white rounded transition cursor-pointer"
                                  title="Remove file"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <label className="accounting-btn-secondary !h-7 !text-xs !px-3 cursor-pointer flex items-center gap-1.5">
                                <FileUp className="w-3.5 h-3.5 text-slate-600" />
                                <span>Attach File</span>
                                <input
                                  type="file"
                                  accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.bmp,.tif,.tiff,.heic,.heif,.csv,.txt,.rtf,.json,.xml,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp3,.wav,.ogg,.mp4,.webm"
                                  onChange={(e) => handleFileUpload(doc, e)}
                                  className="hidden"
                                />
                              </label>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center text-slate-400 text-xs">
                      No additional documents required for this program.
                    </div>
                  )}
                </div>
              </div>

              {/* Cover Note */}
              <div className="space-y-1 pt-1">
                <label className="accounting-label">
                  3. Remarks / Note to Underwriting Officer (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Provide additional context regarding your operational cashflows, upcoming supplier contracts, or specific financing timelines..."
                  value={applyNotes}
                  onChange={e => setApplyNotes(e.target.value)}
                  className="accounting-input w-full leading-relaxed"
                />
              </div>

              {/* Consent and terms checkbox */}
              <div className="pt-2 border-t border-slate-200">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyAgreed}
                    onChange={e => setApplyAgreed(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-brand focus:ring-brand"
                  />
                  <span className="text-xs text-slate-600 leading-snug">
                    I declare that the information and documents uploaded are authentic and accurately represent the current trading records of <strong className="text-slate-900 font-bold">{activeSme.name}</strong> on Elevata.
                  </span>
                </label>
                {applyErrors.applyAgreed && (
                  <p className="text-xs font-bold text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" /> {applyErrors.applyAgreed}
                  </p>
                )}
              </div>

              {/* Footer */}
              {applyErrors.submit && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs font-semibold">
                  {applyErrors.submit}
                </div>
              )}
              <div className="pt-3 border-t border-slate-200 flex justify-between items-center shrink-0">
                <button
                  type="button"
                  onClick={() => setApplyingOpp(null)}
                  className="accounting-btn-secondary !h-9 !px-4"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingApp}
                  className="accounting-btn-primary !h-9 !px-6 !bg-brand hover:!bg-brand-hover flex items-center gap-1.5 shadow-sm"
                >
                  {isSubmittingApp ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Submitting Application...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Application Dossier</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOAN REPAYMENT MODAL */}
      {payingApp && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[80] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="square-cells bg-white border border-brand-strong shadow-modal w-full max-w-xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 bg-success text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-white/10 text-sky-400">
                  <CreditCard className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider">Loan Installment Repayment</h3>
                  <p className="text-xs text-slate-300">
                    {payingApp.opportunityTitle} · {payingApp.institution || 'Financial Partner'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPayingApp(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleProcessPayment} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Summary Strip */}
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Remaining Balance</span>
                  <span className="text-sm font-bold text-slate-900 font-mono">
                    {formatRWF(payingApp.remainingBalance !== undefined ? payingApp.remainingBalance : (payingApp.totalPayable || 5000000))}
                  </span>
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Standard Monthly Due</span>
                  <span className="text-sm font-bold text-brand-hover font-mono">
                    {formatRWF(payingApp.monthlyInstallment || 0)}
                  </span>
                </div>
              </div>

              {/* Amount Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Select Payment Amount <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentPreset('installment');
                      setPaymentAmount(payingApp.monthlyInstallment || 466667);
                    }}
                    className={`p-2.5 rounded-lg border text-left transition ${
                      paymentPreset === 'installment'
                        ? 'border-brand bg-sky-50/70 text-brand-hover font-bold ring-1 ring-brand'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-xs uppercase tracking-wider block opacity-70">Monthly Installment</span>
                    <span className="text-xs font-mono font-bold">{formatRWF(payingApp.monthlyInstallment || 466667)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentPreset('full');
                      setPaymentAmount(payingApp.remainingBalance || 5000000);
                    }}
                    className={`p-2.5 rounded-lg border text-left transition ${
                      paymentPreset === 'full'
                        ? 'border-brand bg-sky-50/70 text-brand-hover font-bold ring-1 ring-brand'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-xs uppercase tracking-wider block opacity-70">Full Settlement</span>
                    <span className="text-xs font-mono font-bold">{formatRWF(payingApp.remainingBalance || 5000000)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentPreset('custom');
                    }}
                    className={`p-2.5 rounded-lg border text-left transition ${
                      paymentPreset === 'custom'
                        ? 'border-brand bg-sky-50/70 text-brand-hover font-bold ring-1 ring-brand'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-xs uppercase tracking-wider block opacity-70">Custom Amount</span>
                    <span className="text-xs font-bold">Specify RWF</span>
                  </button>
                </div>

                <div className="relative mt-1">
                  <input
                    type="number"
                    min="1000"
                    max={payingApp.remainingBalance || 50000000}
                    value={paymentAmount}
                    onChange={(e) => {
                      setPaymentAmount(e.target.value);
                      setPaymentPreset('custom');
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                    placeholder="Enter amount to pay in RWF..."
                    required
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400 font-mono">RWF</span>
                </div>
              </div>

              {/* Payment Channel Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Payment Method / Channel <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'MTN Mobile Money', label: 'MTN MoMo', sub: 'Instant prompt (*182#)' },
                    { id: 'Airtel Money', label: 'Airtel Money', sub: 'Instant USSD push' },
                    { id: 'Bank Transfer (BK / Equity)', label: 'Bank Transfer', sub: 'BK, Equity, I&M' },
                    { id: 'Credit / Debit Card', label: 'Card Payment', sub: 'Visa / Mastercard' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`p-2.5 rounded-lg border text-left transition flex items-center justify-between ${
                        paymentMethod === m.id
                          ? 'border-brand bg-sky-50 text-slate-900 font-bold ring-1 ring-brand'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <span className="text-xs block">{m.label}</span>
                        <span className="text-xs text-slate-500 block font-normal">{m.sub}</span>
                      </div>
                      {paymentMethod === m.id && <CheckCircle className="w-4 h-4 text-brand" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Channel-specific input */}
              {paymentMethod.includes('Money') && (
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Mobile Money Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={paymentPhone}
                    onChange={(e) => setPaymentPhone(e.target.value)}
                    placeholder="e.g. 0788 123 456"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                    required
                  />
                  <p className="text-xs text-slate-500">
                    A push authorization request will be dispatched to this mobile phone number.
                  </p>
                </div>
              )}

              {/* Reference & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Transaction Reference
                  </label>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="Auto-generated"
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-800"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Narration / Note
                  </label>
                  <input
                    type="text"
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    placeholder="e.g. November Installment"
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              {/* Impact Preview */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg flex items-center justify-between text-xs">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 block">Balance After Payment</span>
                  <span className="text-xs font-bold text-emerald-900 font-mono">
                    {formatRWF(Math.max(0, (payingApp.remainingBalance || 5000000) - Number(paymentAmount || 0)))}
                  </span>
                </div>
                <span className="text-xs text-emerald-700 font-semibold bg-white px-2.5 py-1 rounded border border-emerald-200">
                  Instant Ledger Credit
                </span>
              </div>

              {/* Footer Buttons */}
              <div className="pt-2 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayingApp(null)}
                  className="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg font-bold text-xs"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingPayment}
                  className="px-6 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg font-bold text-xs flex items-center gap-2 shadow-sm transition disabled:opacity-50"
                >
                  {isSubmittingPayment ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Authorizing Repayment...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Authorize &amp; Pay {formatRWF(Number(paymentAmount || 0))}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT RECEIPT MODAL */}
      {paymentReceipt && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-[90] flex items-center justify-center p-3 sm:p-5">
          <div className="square-cells bg-white border border-success border-t-4 shadow-modal w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150 p-6 space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
              <CheckCircle className="w-7 h-7" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">Payment Successfully Recorded</h3>
              <p className="text-xs text-slate-500">Official Elevata Loan Repayment Receipt</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Receipt Number</span>
                <span className="font-bold text-slate-900 font-mono">{paymentReceipt.receiptNumber}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Date &amp; Time</span>
                <span className="font-semibold text-slate-700">{paymentReceipt.paidAt}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Payment Channel</span>
                <span className="font-bold text-slate-800">{paymentReceipt.channel}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Amount Paid</span>
                <span className="font-bold text-emerald-700 font-mono text-sm">{formatRWF(paymentReceipt.amount)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-slate-500">Remaining Balance</span>
                <span className="font-bold text-slate-900 font-mono">{formatRWF(paymentReceipt.remainingBalance)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setPaymentReceipt(null);
                setPayingApp(null);
              }}
              className="w-full py-2.5 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-bold transition shadow-sm"
            >
              Done &amp; Return to Applications
            </button>
          </div>
        </div>
      )}

      {/* LIVE VIRTUAL TRAINING ATTENDEE MODAL (SME CLASSROOM) */}
      {activeLiveTraining && (
        <VirtualTrainingAttendeeModal
          training={activeLiveTraining}
          onClose={closeWebinar}
          onCompleted={() => {
            triggerToast('Accredited Certificate generated and logged to your SME profile! (+12% points)');
          }}
        />
      )}
    </div>
  );
}
