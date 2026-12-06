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
  Bell,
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
  AlertTriangle,
  Lock,
  ShieldAlert,
  Info,
  FileUp,
  FileSpreadsheet,
  FileCheck,
  FileBadge,
  CheckCircle2,
  Paperclip,
  HelpCircle,
  Briefcase,
  Layers,
  ArrowRight,
  List,
  LayoutGrid,
  CreditCard,
  Receipt,
  Wallet,
  History,
  MoreHorizontal,
} from 'lucide-react';
import { Card, CardContent } from '../assets/components/ui/card';
import FormattedText from '../assets/components/ui/FormattedText';
import VirtualTrainingAttendeeModal from '../assets/components/VirtualTrainingAttendeeModal';
import { colors } from '../lib/tokens';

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
        opp.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = categoryFilter === 'All' || opp.category === categoryFilter;
      const matchSector =
        sectorFilter === 'All' ||
        opp.sectors.some(s => s.toLowerCase().includes(sectorFilter.toLowerCase()));
      return matchSearch && matchCat && matchSector;
    });
  }, [scoredOpportunities, searchTerm, categoryFilter, sectorFilter]);

  return (
    <div className="space-y-6 font-sans pb-12">
      {/* Toast popup */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-3 bg-header text-white px-5 py-3 rounded-xl shadow-2xl text-xs font-semibold animate-in fade-in slide-in-from-top-4 duration-200 border border-header-line">
          <Sparkles className="w-4.5 h-4.5 text-sky-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. TOP ATTENTION / 90-DAY POLICY ADVISORY BANNER (Matching BusinessActivities style) */}
      {/* ========================================================================= */}
      {isUnder90Days ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-warning px-4 py-2.5 text-white shadow-sm transition-all">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold min-w-0">
            <AlertTriangle className="w-4.5 h-4.5 shrink-0 text-white animate-pulse" />
            <span className="font-bold">Evaluation Window Active:</span>
            <span className="truncate">
              {remainingEvaluationDays} Days remaining until automated AI matching unlocks (Day {smeSystemDays} of 90 completed).
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-white/20 border border-white/30 text-white">
              {evaluationProgressPercent}% Progress
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveTab('marketplace');
                const listElement = document.getElementById('marketplace-list');
                if (listElement) listElement.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-2.5 py-1 rounded-lg bg-white text-slate-900 text-xs font-bold hover:bg-slate-100 transition shadow-sm cursor-pointer"
            >
              Browse Open Catalog
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-lg bg-header border border-header-line px-4 py-2.5 text-white shadow-sm transition-all">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-slate-200 min-w-0">
            <Sparkles className="w-4.5 h-4.5 shrink-0 text-sky-400 animate-pulse" />
            <span className="font-bold text-white">AI Credit Marketplace Active:</span>
            <span className="truncate">
              {scoredOpportunities.filter(o => o.matchPercent >= 60).length} financial facility programs match your trade ledger profile.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-brand text-white">
              Readiness: {calculatedReadiness}%
            </span>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. STATS RIBBON CARDS (Matching Accounting Metrics) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Available Programs */}
        <div
          onClick={() => setActiveTab('marketplace')}
          className={`accounting-card p-4 transition-all cursor-pointer hover:border-brand flex items-center justify-between ${
            activeTab === 'marketplace' ? 'border-brand ring-1 ring-brand shadow-sm' : ''
          }`}
        >
          <div>
            <span className="accounting-label !text-xs uppercase tracking-wider font-semibold">Available Facilities</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-slate-900">{opportunities.length}</span>
              <span className="text-xs text-slate-500 font-medium">Programs</span>
            </div>
            <span className="text-xs text-slate-400 mt-0.5 block">Bank credit &amp; grants</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-sky-50 text-brand flex items-center justify-center font-bold shrink-0 border border-sky-100">
            <Coins className="w-4.5 h-4.5" />
          </div>
        </div>

        {/* AI Matched Programs */}
        <div
          onClick={() => setActiveTab('marketplace')}
          className="accounting-card p-4 transition-all cursor-pointer hover:border-brand flex items-center justify-between"
        >
          <div>
            <span className="accounting-label !text-xs uppercase tracking-wider font-semibold">AI Pre-Qualified</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-emerald-600">
                {isUnder90Days ? 'Baseline' : `${scoredOpportunities.filter(o => o.matchPercent >= 60).length} Matches`}
              </span>
            </div>
            <span className="text-xs text-slate-400 mt-0.5 block">
              {isUnder90Days ? 'Day 90 unlock' : 'Criteria >=60% met'}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shrink-0 border border-emerald-100">
            <Sparkles className="w-4.5 h-4.5" />
          </div>
        </div>

        {/* Readiness Index */}
        <div
          onClick={() => setActiveTab('readiness')}
          className={`accounting-card p-4 transition-all cursor-pointer hover:border-brand flex items-center justify-between ${
            activeTab === 'readiness' ? 'border-brand ring-1 ring-brand shadow-sm' : ''
          }`}
        >
          <div>
            <span className="accounting-label !text-xs uppercase tracking-wider font-semibold">Underwriting Readiness</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-brand">{calculatedReadiness}%</span>
              <span className="text-xs text-slate-500 font-medium">Index</span>
            </div>
            <span className="text-xs text-slate-400 mt-0.5 block">Based on live trade files</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-sky-50 text-brand flex items-center justify-center font-bold shrink-0 border border-sky-100">
            <TrendingUp className="w-4.5 h-4.5" />
          </div>
        </div>

        {/* Submitted Applications */}
        <div
          onClick={() => setActiveTab('applications')}
          className={`accounting-card p-4 transition-all cursor-pointer hover:border-brand flex items-center justify-between ${
            activeTab === 'applications' ? 'border-brand ring-1 ring-brand shadow-sm' : ''
          }`}
        >
          <div>
            <span className="accounting-label !text-xs uppercase tracking-wider font-semibold">Active Applications</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-slate-900">{applications.length}</span>
              <span className="text-xs text-slate-500 font-medium">Files</span>
            </div>
            <span className="text-xs text-slate-400 mt-0.5 block">Under credit desk review</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold shrink-0 border border-slate-200">
            <FileText className="w-4.5 h-4.5" />
          </div>
        </div>
      </div>

      {/* Recommendations Carousel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recommended Card Left 2 Columns */}
        <div className="lg:col-span-2">
          {isUnder90Days ? (
            /* 90-Day Policy: Locked Recommendations Placeholder */
            <div className="p-5 border border-amber-300 rounded-lg bg-amber-50/50 flex flex-col md:flex-row justify-between gap-5 shadow-sm">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold bg-amber-600 text-white px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" />
                    AI Recommendation Locked
                  </span>
                  <span className="text-xs font-bold text-amber-800 font-mono">
                    {remainingEvaluationDays} Days Remaining
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">Personalized Product Recommendations Pending</h3>
                  <p className="text-xs text-slate-500">System Policy: 90-Day Verified Trade Ledger Required</p>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed max-w-lg">
                  Elevata AI does not bias or prioritize specific funding products during your first 90 days. This guarantees financial institutions receive verified, unskewed performance data when reviewing your profile.
                </p>

                <div className="p-3 bg-white border border-amber-200 rounded-lg text-xs text-slate-500 space-y-1.5 max-w-lg shadow-sm">
                  <span className="font-bold text-slate-700 uppercase tracking-wider block text-xs flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-600" />
                    How to ensure high match scores on Day 90
                  </span>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                    <li>Consistently register daily sales transactions and invoices.</li>
                    <li>Record operating expenses, rent, utilities, and supplier purchase bills.</li>
                    <li>Update your product inventory stock levels to verify operational turnover.</li>
                  </ul>
                </div>
              </div>

              <div className="flex flex-row md:flex-col justify-between items-center md:items-end gap-3 shrink-0 self-end md:self-auto pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 md:border-l md:pl-5 border-amber-200">
                <div className="text-left md:text-right font-mono">
                  <span className="text-xs text-slate-400 block uppercase font-semibold">Available Catalog</span>
                  <span className="text-base font-bold text-slate-900 block">{opportunities.length} Programs</span>
                  <span className="text-xs text-amber-800 block mt-1 font-semibold">Manual applications active</span>
                </div>

                <button
                  onClick={() => {
                    setActiveTab('marketplace');
                    const listElement = document.getElementById('marketplace-list');
                    if (listElement) listElement.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-md shadow-sm transition"
                >
                  Browse Catalog
                </button>
              </div>
            </div>
          ) : recommendedOpp ? (
            <div className="p-5 border border-emerald-500 ring-1 ring-emerald-500/10 rounded-lg bg-emerald-50/10 hover:bg-emerald-50/20 transition flex flex-col md:flex-row justify-between gap-5">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold bg-emerald-500 text-white px-2 py-0.5 rounded uppercase tracking-wider">
                    Recommended Today
                  </span>
                  <span className="text-xs font-bold text-emerald-600 font-mono">
                    {recommendedOpp.matchPercent}% AI Match
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">{recommendedOpp.title}</h3>
                  <p className="text-xs text-slate-400">Published by {recommendedOpp.institution} · Category: {recommendedOpp.category}</p>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed max-w-lg">
                  {recommendedOpp.description}
                </p>

                <div className="p-3 bg-white border border-emerald-100 rounded-lg text-xs text-slate-500 space-y-1.5 max-w-lg shadow-sm">
                  <span className="font-bold text-slate-700 uppercase tracking-wider block text-xs flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-500" />
                    Why you match
                  </span>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                    <li>Your monthly turnover meets the eligibility threshold of {formatRWF(recommendedOpp.minRevenue)}.</li>
                    <li>Your business health score ({activeSme.healthScore}) indicates a low borrowing risk rating.</li>
                    <li>Your target sector ({activeSme.sector}) matches this program's criteria.</li>
                  </ul>
                </div>
              </div>

              <div className="flex flex-row md:flex-col justify-between items-center md:items-end gap-3 shrink-0 self-end md:self-auto pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 md:border-l md:pl-5 border-emerald-100">
                <div className="text-left md:text-right font-mono">
                  <span className="text-xs text-slate-400 block uppercase font-semibold">Max Funding</span>
                  <span className="text-base font-bold text-slate-900 block">{recommendedOpp.maxFunding}</span>
                  <span className="text-xs text-slate-400 block mt-1">Deadline: {recommendedOpp.deadline}</span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedOppId(recommendedOpp.id)}
                    className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 rounded-md transition cursor-pointer"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => handleOpenApplyModal(recommendedOpp)}
                    className="px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white text-xs font-bold rounded-md shadow-sm transition cursor-pointer"
                  >
                    Quick Apply
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 border border-dashed rounded-lg text-slate-400 text-xs">
              No recommendations available.
            </div>
          )}
        </div>

        {/* Dynamic Navigation Tabs Menu & Notification Bell */}
        <div className="lg:col-span-1">
          <Card className="bg-white border border-slate-200 rounded-lg shadow-sm h-full flex flex-col justify-between">
            <CardContent className="p-4 flex flex-col justify-between h-full space-y-4">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                    <Bell className="w-3.5 h-3.5 text-slate-400" /> Notifications Feed
                  </span>
                  <span className="bg-rose-50 text-rose-600 font-mono text-xs font-bold px-1.5 py-0.5 rounded border border-rose-100">
                    0 new
                  </span>
                </div>

                <div className="space-y-2.5 pt-3 max-h-48 overflow-y-auto pr-1">
                  <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                    No notifications yet.
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. MAIN OPPORTUNITY BOOKS & MARKETPLACE CARD (Folder Tab Design) */}
      {/* ========================================================================= */}
      <div className="relative">
        {/* EYE-CATCHING FOLDER TABS BAR (Connected to Card Body) */}
        <div className="flex items-end overflow-x-auto scrollbar-none z-10 relative space-x-1 sm:space-x-1.5 -mb-[1px]">
          {[
            { id: 'marketplace', label: 'Opportunity Marketplace', count: opportunities.length, icon: <Coins className="w-4 h-4" />, color: 'text-brand' },
            { id: 'readiness', label: 'My Loan Readiness', count: `${calculatedReadiness}%`, icon: <TrendingUp className="w-4 h-4" />, color: 'text-emerald-600' },
            { id: 'trainings', label: 'Virtual Academy', count: trainings.length, icon: <Award className="w-4 h-4" />, color: 'text-amber-600' },
            { id: 'applications', label: 'My Applications', count: applications.length, icon: <FileCheck className="w-4 h-4" />, color: 'text-purple-600' }
          ].map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`group relative flex items-center gap-2 sm:gap-2.5 px-4 sm:px-6 py-2.5 sm:py-3 rounded-t-lg text-xs sm:text-sm transition-all duration-150 cursor-pointer whitespace-nowrap select-none border-t border-x ${
                  isActive
                    ? 'bg-white text-slate-900 font-bold border-slate-300 border-b-white border-b-2 shadow-sm z-20 -mb-[1px] pt-3 sm:pt-3.5 pb-2.5 sm:pb-3 ring-0'
                    : 'bg-slate-100 hover:bg-slate-100 text-body font-medium border-slate-300 border-b-[#cbd5e1] hover:text-ink'
                }`}
              >
                {/* Active Indicator Accent Top Strip */}
                {isActive && (
                  <span className="absolute top-0 left-0 right-0 h-[3px] bg-brand rounded-t-lg" />
                )}

                <span className={`shrink-0 transition-transform group-hover:scale-110 ${isActive ? tab.color : 'text-slate-400 group-hover:text-slate-600'}`}>
                  {tab.icon}
                </span>

                <span className="tracking-tight">{tab.label}</span>

                {/* Count Badge */}
                <span
                  className={`ml-1 px-2 py-0.5 rounded-full text-xs font-mono font-bold transition-colors ${
                    isActive
                      ? 'bg-brand text-white shadow-sm'
                      : 'bg-slate-300 text-body group-hover:bg-slate-400 group-hover:text-white'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* MAIN WHITE CARD CONTAINER */}
        <div id="marketplace-list" className="accounting-card p-5 sm:p-7 relative z-0 border-slate-300 rounded-t-none space-y-5">
          
          {/* TAB 1: Marketplace */}
          {activeTab === 'marketplace' && (
            <div className="space-y-5">
              {/* Card Header Title & Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-line">
                <div>
                  <h2 className="text-xl sm:text-2xl font-normal text-ink font-heading">
                    Browse Financial Opportunities &amp; Facilities
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isUnder90Days
                      ? `Catalog open for standard manual inspection (${remainingEvaluationDays} days remaining in baseline evaluation window).`
                      : 'Verified pre-qualified grants, commercial credit lines, and working capital facilities.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setViewMode(viewMode === 'grid' ? 'table' : 'grid')}
                    className="accounting-btn-secondary"
                    title="Toggle View Mode"
                  >
                    {viewMode === 'grid' ? (
                      <>
                        <List className="w-3.5 h-3.5" />
                        <span>Table View</span>
                      </>
                    ) : (
                      <>
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>Card Grid</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('readiness')}
                    className="accounting-btn-primary"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Check Readiness</span>
                  </button>
                </div>
              </div>

              {/* Top 3 Solid Cyan Select Dropdowns / Filters Strip (matching BusinessActivities 3 selects) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <label className="accounting-label">Facility Category</label>
                  <select
                    value={categoryFilter}
                    onChange={e => setCategoryFilter(e.target.value)}
                    className="accounting-select w-full"
                  >
                    <option value="All">All Categories ({opportunities.length} Available)</option>
                    <option value="Loan">Credit Loans &amp; Term Facilities</option>
                    <option value="Grant">Direct Grants &amp; Subsidies</option>
                    <option value="Savings Product">Savings &amp; Treasury Products</option>
                    <option value="Investment">Equity &amp; Growth Investment</option>
                  </select>
                </div>

                <div>
                  <label className="accounting-label">Target Industry Sector</label>
                  <select
                    value={sectorFilter}
                    onChange={e => setSectorFilter(e.target.value)}
                    className="accounting-select w-full"
                  >
                    <option value="All">All Industry Sectors</option>
                    <option value="Agriculture">Agriculture &amp; Agri-Processing</option>
                    <option value="Retail">Retail &amp; Wholesale Trade</option>
                    <option value="Manufacturing">Manufacturing &amp; Industry</option>
                    <option value="Technology">Technology &amp; Digital Services</option>
                    <option value="Logistics">Logistics &amp; Transport</option>
                  </select>
                </div>

                <div>
                  <label className="accounting-label">Search Opportunity Catalog</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search program, bank, criteria..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="accounting-input w-full pl-8"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* View Mode 1: Card Grid */}
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredMarketplace.map(opp => (
                    <div
                      key={opp.id}
                      className="accounting-card p-4 transition-all duration-150 flex flex-col justify-between hover:shadow-md hover:border-brand border-slate-300"
                    >
                      <div className="space-y-2.5">
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-lg uppercase tracking-wider font-mono border border-slate-200">
                            {opp.category}
                          </span>
                          
                          <button
                            type="button"
                            onClick={() => {
                              bookmarkOpportunity(opp.id);
                              triggerToast(bookmarkedOpportunities.includes(opp.id) ? 'Removed bookmark.' : 'Opportunity bookmarked!');
                            }}
                            className={`p-1 rounded text-slate-400 hover:text-brand transition cursor-pointer ${
                              bookmarkedOpportunities.includes(opp.id) ? 'text-brand fill-brand' : ''
                            }`}
                            title="Bookmark opportunity"
                          >
                            <Bookmark className="w-4 h-4" />
                          </button>
                        </div>

                        <div>
                          <h4 className="text-sm font-bold text-slate-900 leading-snug line-clamp-1 hover:text-brand transition-colors">
                            {opp.title}
                          </h4>
                          <p className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                            <Building2 className="w-3 h-3 text-brand" />
                            <span className="truncate">{opp.institution}</span>
                          </p>
                        </div>

                        <p className="text-xs text-body line-clamp-2 leading-relaxed">
                          {opp.description}
                        </p>

                        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                          <div className="p-2 bg-surface border border-line rounded-lg">
                            <span className="text-slate-400 block text-xs uppercase tracking-wider font-semibold">
                              {isUnder90Days ? 'Status' : 'AI Match'}
                            </span>
                            {isUnder90Days ? (
                              <span className="font-bold text-emerald-700 font-mono text-xs flex items-center gap-1 mt-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" /> Open Catalog
                              </span>
                            ) : (
                              <span className="font-bold text-emerald-600 font-mono text-xs block mt-0.5">
                                {opp.matchPercent}% Match
                              </span>
                            )}
                          </div>
                          <div className="p-2 bg-surface border border-line rounded-lg">
                            <span className="text-slate-400 block text-xs uppercase tracking-wider font-semibold">
                              {isUnder90Days ? 'Channel' : 'Approval Chance'}
                            </span>
                            {isUnder90Days ? (
                              <span className="font-bold text-slate-700 font-mono text-xs block mt-0.5">Direct Review</span>
                            ) : (
                              <span className={`font-bold font-mono text-xs block mt-0.5 ${
                                opp.chance === 'High' ? 'text-emerald-600' : opp.chance === 'Medium' ? 'text-amber-600' : 'text-rose-600'
                              }`}>{opp.chance} Chance</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-line flex justify-between items-center text-xs">
                        <div>
                          <span className="text-xs text-slate-400 block uppercase font-mono">Max Facility</span>
                          <span className="font-bold text-slate-900 font-mono text-xs">{opp.maxFunding}</span>
                        </div>
                        
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOppId(opp.id)}
                            className="accounting-btn-secondary !h-7 !text-xs !px-2.5"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenApplyModal(opp)}
                            className="accounting-btn-primary !h-7 !text-xs !px-3"
                          >
                            Quick Apply
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredMarketplace.length === 0 && (
                    <div className="md:col-span-2 lg:col-span-3 rounded-lg border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500">
                      {opportunities.length === 0
                        ? 'No opportunities have been published yet.'
                        : 'No opportunities match the current filter criteria.'}
                    </div>
                  )}
                </div>
              ) : (
                /* View Mode 2: Audit Ledger Table (Matching BusinessActivities) */
                <div className="overflow-x-auto border border-slate-300 rounded-lg bg-white">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-body font-bold border-b border-slate-300 text-xs uppercase tracking-wider">
                        <th className="py-2.5 px-3 w-10 text-center">#</th>
                        <th className="py-2.5 px-3 min-w-[220px]">Program Title &amp; Facility</th>
                        <th className="py-2.5 px-3 w-36">Financial Institution</th>
                        <th className="py-2.5 px-3 w-28">Category</th>
                        <th className="py-2.5 px-3 w-32 font-mono text-right">Max Funding</th>
                        <th className="py-2.5 px-3 w-24 text-center">AI Match</th>
                        <th className="py-2.5 px-3 w-28 font-mono">Deadline</th>
                        <th className="py-2.5 px-3 w-36 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line bg-white">
                      {filteredMarketplace.map((opp, idx) => (
                        <tr key={opp.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2.5 px-3 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                          <td className="py-2.5 px-3">
                            <div className="space-y-0.5">
                              <p className="font-bold text-slate-900 leading-tight">{opp.title}</p>
                              <p className="text-xs text-slate-500 line-clamp-1">{opp.description}</p>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-700">
                            <span className="flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-brand" />
                              <span>{opp.institution}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 rounded text-xs font-bold uppercase font-mono">
                              {opp.category}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 text-xs">
                            {opp.maxFunding}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {isUnder90Days ? (
                              <span className="inline-block px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-mono font-bold text-xs">
                                Open
                              </span>
                            ) : (
                              <span className="inline-block px-1.5 py-0.5 bg-sky-50 text-brand border border-sky-200 rounded font-mono font-bold text-xs">
                                {opp.matchPercent}%
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs text-slate-600">
                            {opp.deadline}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedOppId(opp.id)}
                                className="accounting-btn-secondary !h-7 !text-xs !px-2"
                              >
                                Details
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenApplyModal(opp)}
                                className="accounting-btn-primary !h-7 !text-xs !px-2.5"
                              >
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
            </div>
          )}

        {/* TAB 2: My Readiness */}
        {activeTab === 'readiness' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">My Loan Readiness</h3>
                <p className="text-xs text-slate-400 mt-0.5 font-sans">Audit analysis scorecard linked to your active trade transactions.</p>
              </div>
            </div>

            {/* Circular Gauges Row */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Overall Readiness', value: calculatedReadiness, sub: 'Credit capability rating' },
                { label: 'Business Health', value: activeSme.healthScore, sub: 'Stability metric' },
                { label: 'Documentation', value: calculatedDocScore, sub: 'KYC & License checklist' },
                { label: 'Tax Compliance', value: taxClearanceUploaded ? 100 : 70, sub: 'RRA clearance status' },
                { label: 'Financial Records', value: 90, sub: 'Digital transaction logging' }
              ].map((gauge, i) => (
                <Card key={i} className="bg-white border border-slate-200 shadow-sm rounded-lg hover:shadow-md transition">
                  <CardContent className="p-4 flex flex-col items-center text-center space-y-3">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block h-6 overflow-hidden">
                      {gauge.label}
                    </span>

                    {/* Radial SVG Gauge */}
                    <div className="relative flex items-center justify-center shrink-0">
                      <svg className="w-16 h-16 -rotate-90">
                        <circle cx="32" cy="32" r="26" stroke={colors.line} strokeWidth="4.5" fill="transparent" />
                        <circle
                          cx="32" cy="32" r="26"
                          stroke={gauge.value >= 80 ? colors.success : gauge.value >= 60 ? colors.warning : colors.danger}
                          strokeWidth="4.5"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 26}
                          strokeDashoffset={((100 - gauge.value) / 100) * (2 * Math.PI * 26)}
                          strokeLinecap="round"
                          className="transition-all duration-500"
                        />
                      </svg>
                      <span className="absolute text-xs font-bold text-slate-800 font-mono">{gauge.value}%</span>
                    </div>

                    <p className="text-xs text-slate-400 mt-1">{gauge.sub}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* AI Suggestions Checklist */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-4">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4.5 h-4.5 text-brand" />
                AI-Suggested Actions to Increase Score
              </h3>
              
              <div className="space-y-3">
                {[
                  {
                    id: 'tax',
                    title: 'Upload Q3 RRA Tax Clearance Certificate',
                    desc: 'Submit your tax clearance statement to boost your Tax Compliance score to 100% (+30% weight).',
                    uploaded: taxClearanceUploaded,
                    action: () => {
                      setTaxClearanceUploaded(true);
                      triggerToast('Tax Clearance Certificate uploaded. Compliance score increased to 100%!');
                    }
                  },
                  {
                    id: 'audited',
                    title: 'Upload Audited Inventory Ledger Statement',
                    desc: 'Completes verified asset tracking records, improving borrowing capacity index by +15%.',
                    uploaded: auditedStatementsUploaded,
                    action: () => {
                      setAuditedStatementsUploaded(true);
                      triggerToast('Audited financials uploaded successfully. Documentation score updated.');
                    }
                  },
                  {
                    id: 'profile',
                    title: 'Complete Digital Business profile detail',
                    desc: 'Add location references and verify owner registration credentials.',
                    uploaded: profileCompleted,
                    action: () => {
                      setProfileCompleted(true);
                      triggerToast('Business profile completed. Readiness index improved.');
                    }
                  }
                ].map((item) => (
                  <div key={item.id} className="p-3 bg-white border border-slate-200 rounded-lg flex justify-between items-center gap-4 hover:shadow-sm transition">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {item.uploaded ? (
                          <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : (
                          <Clock className="w-4 h-4 text-slate-300 shrink-0" />
                        )}
                        <h4 className={`text-xs font-bold ${item.uploaded ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                          {item.title}
                        </h4>
                      </div>
                      <p className="text-xs text-slate-400 pl-6">{item.desc}</p>
                    </div>

                    {!item.uploaded && (
                      <button
                        onClick={item.action}
                        className="accounting-btn-primary !h-7 !text-xs !px-3 !bg-brand hover:!bg-brand-hover flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        <span>Action</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Trainings */}
        {activeTab === 'trainings' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Virtual Capacity Academy</h3>
                <p className="text-xs text-slate-500 mt-0.5 font-sans">
                  Attend interactive live masterclasses delivered by partner financial institutions and receive accredited certificates (+12% readiness boost).
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-center">
                <Link
                  to="/trainings"
                  className="accounting-btn-primary !h-8 !text-xs !px-4 !bg-brand hover:!bg-brand-hover flex items-center gap-1.5 shadow-sm"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Full Academy Hub</span>
                </Link>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-bold font-mono">
                  Accredited
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {trainings.map(tr => {
                const isLive = tr.status === 'live';
                const isCompleted = tr.completed || tr.attended;

                return (
                  <div key={tr.id} className="accounting-card p-4 flex flex-col justify-between hover:shadow-md transition-all duration-150 space-y-3">
                    <div className="space-y-2.5">
                      <div className="flex justify-between items-start">
                        {isLive ? (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full border bg-danger-soft text-danger border-danger-line flex items-center gap-1 font-mono uppercase tracking-wider animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-danger animate-ping" /> LIVE NOW
                          </span>
                        ) : isCompleted ? (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200 uppercase tracking-wider flex items-center gap-1">
                            <Check className="w-3 h-3" /> Certified
                          </span>
                        ) : (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full border bg-sky-50 text-brand border-sky-100 uppercase tracking-wider">
                            Scheduled
                          </span>
                        )}
                        {tr.hasCertificate && (
                          <span className="flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            <Award className="w-3.5 h-3.5 text-amber-500" />
                            +12% Readiness
                          </span>
                        )}
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 leading-snug">{tr.title}</h4>
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{tr.description}</p>
                      
                      <div className="space-y-1.5 text-xs text-slate-500 font-sans border-t border-slate-100 pt-2.5">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{tr.date} · {tr.time}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{tr.speaker}</span>
                        </div>
                        {tr.opportunityTitle && (
                          <div className="flex items-center gap-1.5 text-xs text-brand font-semibold">
                            <ShieldCheck className="w-3 h-3 text-brand shrink-0" />
                            <span className="truncate">Qualifies for: {tr.opportunityTitle}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-400 font-mono">
                        {tr.participantsCount} enrolled
                      </span>
                      <button
                        type="button"
                        onClick={() => startWebinar(tr)}
                        className={`px-3.5 py-1.5 text-xs font-bold rounded transition flex items-center gap-1.5 cursor-pointer shadow-sm ${
                          isLive
                            ? 'bg-danger hover:bg-danger-hover text-white animate-pulse'
                            : isCompleted
                            ? 'bg-header hover:bg-slate-800 text-slate-200'
                            : 'accounting-btn-primary !h-7 !text-xs !px-3 !bg-brand hover:!bg-brand-hover'
                        }`}
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>{isLive ? 'Join Live Room' : isCompleted ? 'Review & Certificate' : 'Attend Training'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
              {trainings.length === 0 && (
                <div className="md:col-span-2 lg:col-span-3 rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500">
                  No training sessions have been scheduled yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: Applications & Financing Repayments */}
        {activeTab === 'applications' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Coins className="w-4 h-4 text-brand" />
                  Financing Applications &amp; Repayment Workspace
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Track live application statuses across credit desks, view approved terms, and make loan repayments.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                  Total Applications: {applications.length}
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Approved: {applications.filter(a => ['Approved', 'Disbursed', 'Completed'].includes(a.status)).length}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              {applications.map(app => {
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

                return (
                  <div key={app.id} className="accounting-card p-5 space-y-4 border border-slate-200 bg-white shadow-sm rounded-xl">
                    {/* Top Row: Title, Institution, Status Badges */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900 tracking-tight">{app.opportunityTitle}</h4>
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            <Building2 className="w-3 h-3 text-brand" />
                            {app.institution || 'Verified Financial Partner'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 font-mono mt-1">
                          Application Ref: <span className="font-semibold text-slate-600">{app.id}</span> · Submitted on {app.appliedAt}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : app.status === 'Approved' || app.status === 'Disbursed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : app.status === 'Under Review'
                            ? 'bg-sky-50 text-brand-hover border border-sky-200'
                            : app.status === 'Rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}>
                          <span className={`w-2 h-2 rounded-full ${
                            isCompleted ? 'bg-emerald-600' :
                            app.status === 'Approved' || app.status === 'Disbursed' ? 'bg-emerald-500' :
                            app.status === 'Under Review' ? 'bg-brand animate-pulse' :
                            app.status === 'Rejected' ? 'bg-rose-500' : 'bg-slate-400'
                          }`} />
                          {isCompleted ? 'Fully Repaid' : app.status === 'Disbursed' ? 'Active Loan (Disbursed)' : app.status}
                        </span>
                      </div>
                    </div>

                    {/* Step-by-Step Status Tracker Visualizer */}
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/70">
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="flex flex-col items-center">
                          <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-xs mb-1">
                            <Check className="size-3.5" aria-hidden />
                          </div>
                          <span className="font-bold text-slate-800 text-xs">1. Submitted</span>
                          <span className="text-xs text-slate-400 font-mono">{app.appliedAt}</span>
                        </div>

                        <div className="flex flex-col items-center">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs mb-1 ${
                            app.status === 'Submitted'
                              ? 'bg-amber-100 text-amber-700 border border-amber-300'
                              : 'bg-emerald-500 text-white'
                          }`}>
                            {app.status === 'Submitted' ? <MoreHorizontal className="size-3.5" aria-hidden /> : <Check className="size-3.5" aria-hidden />}
                          </div>
                          <span className="font-bold text-slate-800 text-xs">2. Under Review</span>
                          <span className="text-xs text-slate-400">
                            {app.status === 'Submitted' ? 'Awaiting Officer' : 'Risk Assessment'}
                          </span>
                        </div>

                        <div className="flex flex-col items-center">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs mb-1 ${
                            isApprovedOrActive
                              ? 'bg-emerald-500 text-white'
                              : app.status === 'Rejected'
                              ? 'bg-rose-500 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}>
                            {isApprovedOrActive ? <Check className="size-3.5" aria-hidden /> : app.status === 'Rejected' ? <X className="size-3.5" aria-hidden /> : '3'}
                          </div>
                          <span className="font-bold text-slate-800 text-xs">
                            {app.status === 'Rejected' ? 'Declined' : isCompleted ? 'Completed' : '3. Decision & Terms'}
                          </span>
                          <span className="text-xs text-slate-400">
                            {isApprovedOrActive ? (isDisbursed ? 'Capital Released' : 'Approved') : 'Credit Outcome'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Request Summary details */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/60 p-3 rounded-lg border border-slate-200/50 text-xs">
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Requested Amount</span>
                        <span className="font-bold text-slate-800 font-mono text-xs">{formatRWF(app.requestedAmount || 0)}</span>
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Tenor</span>
                        <span className="font-bold text-slate-800 font-mono text-xs">{app.termMonths || 12} Months</span>
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Primary Contact</span>
                        <span className="font-bold text-slate-800 text-xs truncate block">{app.contactPhone || 'Registered phone'}</span>
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Purpose</span>
                        <span className="font-medium text-slate-700 text-xs truncate block">{app.purpose || 'Working capital'}</span>
                      </div>
                    </div>

                    {/* Official Banker Feedback Notes */}
                    <div className="p-3 bg-slate-50/90 rounded-lg text-xs space-y-1.5 border border-slate-200">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-brand" />
                        Official Banker Review Feedback &amp; Next Steps
                      </span>
                      <p className="text-slate-700 font-sans text-xs leading-relaxed italic bg-white p-2.5 rounded border border-slate-200/80">
                        "{app.feedback || 'Application is under credit committee evaluation.'}"
                      </p>
                    </div>

                    {/* APPROVED FINANCING & PAYMENT DASHBOARD */}
                    {isApprovedOrActive && (
                      <div className="p-4 bg-linear-to-r from-emerald-50/80 to-sky-50/60 border border-emerald-200 rounded-xl space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200/60 pb-3">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                              <Coins className="w-4 h-4" />
                            </span>
                            <div>
                              <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                                Active Credit Facility &amp; Payment Schedule
                              </h5>
                              <p className="text-xs text-slate-600">
                                {isDisbursed ? 'Disbursed and active for repayments.' : 'Approved by lender. Ready for installment payments.'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {isDisbursed ? (
                              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded text-xs font-bold uppercase tracking-wider border border-emerald-300 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3 text-emerald-600" /> Disbursed {app.disbursedAt ? `(${app.disbursedAt.slice(0, 10)})` : ''}
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 bg-amber-50 text-amber-800 rounded text-xs font-bold uppercase tracking-wider border border-amber-200">
                                Approved — Pending Capital Release
                              </span>
                            )}
                          </div>
                        </div>

                        {/* 4 Financial Metric Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Approved Facility</span>
                            <div className="text-sm sm:text-base font-bold text-slate-900 font-mono mt-0.5">
                              {formatRWF(approvedAmt)}
                            </div>
                            <span className="text-xs text-slate-500 font-semibold block mt-0.5">
                              Rate: {app.interestRate || 12}% p.a. · {app.termMonths || 12} Mos
                            </span>
                          </div>

                          <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Monthly Installment</span>
                            <div className="text-sm sm:text-base font-bold text-brand-hover font-mono mt-0.5">
                              {formatRWF(installment)}
                            </div>
                            <span className="text-xs text-slate-500 block mt-0.5 font-medium">
                              Next Due: <strong className="text-slate-800">{app.nextDueDate || 'Within 30 days'}</strong>
                            </span>
                          </div>

                          <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Repaid</span>
                            <div className="text-sm sm:text-base font-bold text-emerald-700 font-mono mt-0.5">
                              {formatRWF(totalPaid)}
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1.5 overflow-hidden border border-slate-200">
                              <div className="bg-emerald-500 h-1.5 rounded-full transition-all duration-300" style={{ width: `${repaymentPct}%` }} />
                            </div>
                            <span className="text-xs text-slate-500 font-semibold block mt-0.5">
                              {repaymentPct}% of {formatRWF(totalPayable)}
                            </span>
                          </div>

                          <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Remaining Balance</span>
                            <div className={`text-sm sm:text-base font-bold font-mono mt-0.5 ${remainingBal === 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
                              {formatRWF(remainingBal)}
                            </div>
                            <span className="text-xs font-semibold block mt-0.5 text-slate-500">
                              {remainingBal === 0 ? <span className="inline-flex items-center gap-1"><Check className="size-3.5" aria-hidden />Loan fully settled</span> : 'Principal + Interest balance'}
                            </span>
                          </div>
                        </div>

                        {/* Interactive Repayment Action Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                          <div className="flex items-center gap-2">
                            {remainingBal > 0 ? (
                              <button
                                type="button"
                                onClick={() => handleOpenPaymentModal(app)}
                                className="px-4 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-bold shadow-sm flex items-center gap-2 transition hover:scale-102"
                              >
                                <CreditCard className="w-4 h-4" />
                                Make Payment / Pay Installment
                              </button>
                            ) : (
                              <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-bold bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-300">
                                <CheckCircle className="w-4 h-4 text-emerald-600" />
                                Facility Completely Repaid
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => setExpandedHistoryAppId(isHistoryOpen ? null : app.id)}
                              className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
                            >
                              <History className="w-3.5 h-3.5 text-slate-500" />
                              {isHistoryOpen ? 'Hide Payment History' : `Payment History (${app.payments?.length || 0})`}
                            </button>
                          </div>

                          <span className="text-xs text-slate-500 font-mono">
                            Supports MTN MoMo, Airtel, BK, Equity, Visa/Mastercard
                          </span>
                        </div>

                        {/* Collapsible Payment History Table */}
                        {isHistoryOpen && (
                          <div className="pt-3 border-t border-emerald-200/60 space-y-2">
                            <h6 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Receipt className="w-3.5 h-3.5 text-brand" />
                              Repayment Transaction Ledger
                            </h6>

                            {app.payments && app.payments.length > 0 ? (
                              <div className="overflow-x-auto bg-white rounded-lg border border-slate-200">
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-slate-100/70 border-b border-slate-200 text-xs uppercase font-bold text-slate-600">
                                    <tr>
                                      <th className="p-2.5">Date &amp; Time</th>
                                      <th className="p-2.5">Reference</th>
                                      <th className="p-2.5">Payment Method</th>
                                      <th className="p-2.5">Paid By</th>
                                      <th className="p-2.5 text-right">Amount (RWF)</th>
                                      <th className="p-2.5 text-center">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 font-mono text-xs">
                                    {app.payments.map((p) => (
                                      <tr key={p.id} className="hover:bg-slate-50">
                                        <td className="p-2.5 text-slate-600">{new Date(p.paidAt).toLocaleDateString()}</td>
                                        <td className="p-2.5 font-bold text-slate-800">{p.reference}</td>
                                        <td className="p-2.5 font-sans text-slate-700">{p.method}</td>
                                        <td className="p-2.5 font-sans text-slate-600">{p.paidBy}</td>
                                        <td className="p-2.5 text-right font-bold text-emerald-700">{formatRWF(p.amount)}</td>
                                        <td className="p-2.5 text-center">
                                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-xs font-bold">
                                            {p.status}
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <div className="p-4 bg-white rounded-lg border border-dashed border-slate-300 text-center text-xs text-slate-500">
                                No repayments logged yet. Click "Make Payment" above to pay your first installment.
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {applications.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center text-xs text-slate-500 bg-white space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                    <Coins className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">No Applications Submitted Yet</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                      Browse available opportunities published by accredited banks and financial institutions in the marketplace.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('marketplace')}
                    className="px-4 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-bold transition"
                  >
                    Explore Matched Opportunities
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </div>

      {selectedOpp && (() => {
        const activeSmeLocation = 'Not provided';
        const activeSmeAnnualRevenue = activeSme.monthlyData.reduce((sum, item) => sum + item.revenue, 0);
        const activeSmeMonthlyRevenue = activeSme.monthlyData[activeSme.monthlyData.length - 1]?.revenue || 0;
        const minMonthly = selectedOpp.minMonthlyRevenue || Math.round(selectedOpp.minRevenue / 12);

        return (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-5xl h-[650px] max-h-[92vh] overflow-hidden flex flex-col md:flex-row animate-in zoom-in-95 duration-150">
              
              {/* Left Column: Opportunity Core Details & Criteria */}
              <div className="flex-1 p-6 overflow-y-auto space-y-5 border-r border-slate-100">
                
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
              <div className="w-full md:w-88 bg-slate-50/70 p-5 flex flex-col justify-between h-full border-t md:border-t-0 md:border-l border-slate-200">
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
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white border border-slate-300 rounded-lg shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
            
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-800 bg-header text-white flex justify-between items-start shrink-0">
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
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 bg-linear-to-r from-header to-header-raised text-white flex justify-between items-center shrink-0">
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
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-[60] flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150 p-6 space-y-4">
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
