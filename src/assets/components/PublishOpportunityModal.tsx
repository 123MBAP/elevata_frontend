import React, { useState, useRef } from 'react';
import {
  X,
  ChevronRight,
  Landmark,
  Gift,
  Smartphone,
  TrendingUp,
  Layers,
  ShieldCheck,
  FileText,
  Coins,
  Sliders,
  CheckCircle,
 
  Check,
  Wand2,
  Bold,
  Italic,
  Heading3,
  List,
  Quote,
  Sparkles
} from 'lucide-react';
import logo from '../images/elevata_logo.png';
import FormattedText from './ui/FormattedText';

export type OpportunityType = 'loan' | 'grant' | 'fintech' | 'equity' | 'agricultural_loan' | 'guarantee';

interface PublishOpportunityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublish: (oppData: any) => void;
  availableCategories: { id: string; businessType: string }[];
  simulatedCandidates: {
    name: string;
    sector: string;
    matchPercent: number;
    status: string;
    checks: { label: string; pass: boolean }[];
    missing: string[];
    readiness: string;
    action: string;
  }[];
  formatRWF: (amount: number) => string;
}

export default function PublishOpportunityModal({
  isOpen,
  onClose,
  onPublish,
  availableCategories,
  simulatedCandidates,
  formatRWF
}: PublishOpportunityModalProps) {
  // Modal View: 'choose_type' | 'full_form'
  const [modalView, setModalView] = useState<'choose_type' | 'full_form'>('choose_type');

  // Selected Type & Category
  const [oppType, setOppType] = useState<OpportunityType>('loan');
  const [oppCategory, setOppCategory] = useState('Loan');

  // Section 1: Basic Info
  const [oppName, setOppName] = useState('');
  const [oppProvider, setOppProvider] = useState('Elevata Underwriting Corp');
  const [oppStage, setOppStage] = useState('Growth');
  const [oppDeadline, setOppDeadline] = useState('2026-10-31');
  const [oppSectors, setOppSectors] = useState<string[]>(['Agriculture', 'Retail Shop']);
  const [oppDesc, setOppDesc] = useState('');
  const [descViewMode, setDescViewMode] = useState<'write' | 'preview'>('write');
  const descRef = useRef<HTMLTextAreaElement>(null);

  // Section 2: Product Specific Details
  // Debt / Loan
  const [loanType, setLoanType] = useState('Working Capital');
  const [loanPurpose, setLoanPurpose] = useState('Working Capital & Inventory Growth');
  const [loanMinAmt, setLoanMinAmt] = useState('1000000');
  const [loanMaxAmt, setLoanMaxAmt] = useState('25000000');
  const [loanRate, setLoanRate] = useState('8.5');
  const [loanTerm, setLoanTerm] = useState('24');
  const [loanGrace, setLoanGrace] = useState('3');
  const [loanCollateralReq, setLoanCollateralReq] = useState(false);
  const [loanCollateralType, setLoanCollateralType] = useState('Asset Registration');

  // Grant
  const [grantAmt, setGrantAmt] = useState('15000000');
  const [grantDuration, setGrantDuration] = useState('12');
  const [grantImpact, setGrantImpact] = useState('Employment Creation & Green Technology');
  const [grantCoFundingReq, setGrantCoFundingReq] = useState(false);
  const [grantCoFundingPct, setGrantCoFundingPct] = useState('20');

  // Fintech
  const [fintechType, setFintechType] = useState('POS Payments');
  const [fintechFee, setFintechFee] = useState('15000');
  const [fintechTxFee, setFintechTxFee] = useState('1.5%');

  // Equity
  const [equityStake, setEquityStake] = useState('15%');
  const [equityValuation, setEquityValuation] = useState('100,000,000');

  // Section 3: Financial Rules & Eligibility
  const [finMinMonthlyRev, setFinMinMonthlyRev] = useState(2000000);
  const [finMinAnnualRev, setFinMinAnnualRev] = useState(24000000);
  const [eligMinAge, setEligMinAge] = useState(1);
  const [finMinReadiness, setFinMinReadiness] = useState(65);
  const [finMinHealth, setFinMinHealth] = useState(60);
  const [eligSoleProp, setEligSoleProp] = useState(true);
  const [eligCompany, setEligCompany] = useState(true);
  const [eligCooperative, setEligCooperative] = useState(true);
  const [eligStartup, setEligStartup] = useState(true);

  // Section 4: Required Documents Dossier
  const [docRequirements, setDocRequirements] = useState<Record<string, 'Required' | 'Optional' | 'N/A'>>({
    'Business Registration Certificate': 'Required',
    'National ID': 'Required',
    'Tax Clearance': 'Required',
    'Bank Statements': 'Required',
    'Financial Statements': 'Optional',
    'Business Plan': 'Optional',
    'Cash Flow Projection': 'Optional',
    'Collateral Documents': 'N/A'
  });

  // Section 5: Application Method
  const [appMethod, setAppMethod] = useState('Apply directly through Elevata');
  const [readinessMinRecords, setReadinessMinRecords] = useState('6 months');

  // Rich description helpers
  const insertFormatting = (prefix: string, suffix: string = '', defaultText: string = '') => {
    if (!descRef.current) {
      setOppDesc(prev => (prev ? prev + '\n' : '') + prefix + defaultText + suffix);
      return;
    }
    const textarea = descRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = oppDesc.substring(start, end) || defaultText;
    const replacement = prefix + selected + suffix;
    const newText = oppDesc.substring(0, start) + replacement + oppDesc.substring(end);
    setOppDesc(newText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 15);
  };

  const insertTemplate = () => {
    const template = `## Program Overview\nComprehensive financing facility designed to provide accessible growth capital to qualifying enterprises across priority sectors.\n\n### Key Highlights & Terms\n• Subsidized fixed annual interest rate with transparent fee structure\n• Expedited underwriting approval decision within 48 to 72 business hours\n• Dedicated credit advisory and capacity building support\n\n### Targeted Use of Funds\n1. Working capital & inventory expansion\n2. Equipment acquisition & technology upgrades\n3. Market distribution and scaling operations\n\n> Note: All eligible SMEs must maintain active digital bookkeeping records on Elevata.`;
    setOppDesc(template);
  };

  // Submit Handler
  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    let fundingVal = 'Flexible';
    if (oppType === 'loan' || oppType === 'agricultural_loan' || oppType === 'guarantee') {
      fundingVal = formatRWF(parseInt(loanMaxAmt) || 0);
    } else if (oppType === 'grant') {
      fundingVal = formatRWF(parseInt(grantAmt) || 0);
    } else if (oppType === 'equity') {
      fundingVal = formatRWF(parseInt(loanMaxAmt) || 0);
    }

    const docsList = Object.keys(docRequirements).filter(doc => docRequirements[doc] === 'Required');
    const finalTitle = oppName.trim() || `${oppCategory} Opportunity`;
    const finalInstitution = oppProvider.trim() || 'Elevata Underwriting Corp';
    const finalDeadline = oppDeadline || '2026-10-31';
    const finalSectors = oppSectors && oppSectors.length > 0 ? oppSectors : ['All Sectors'];

    onPublish({
      title: finalTitle,
      institution: finalInstitution,
      category: oppCategory,
      description: oppDesc || `${oppCategory} opportunity targeting growing local enterprises.`,
      benefits:
        oppType === 'loan' || oppType === 'agricultural_loan'
          ? `${loanRate || '8.5'}% Annual Interest, ${loanTerm || '24'} months term, grace period of ${loanGrace || '3'} months.`
          : oppType === 'grant'
          ? `100% equity-free funding. Expected impact: ${grantImpact}`
          : 'Automated terms, digital disbursement, and capacity scaling benefits.',
      deadline: finalDeadline,
      maxFunding: fundingVal,
      sectors: finalSectors,
      minAge: eligMinAge,
      minRevenue: finMinAnnualRev,
      minHealthScore: finMinHealth,
      minReadinessScore: finMinReadiness,
      registrationRequired: eligSoleProp || eligCompany,
      taxCompliance: true,
      collateralRequired: loanCollateralReq,
      requiredDocs: docsList,
      minMonthlyRevenue: finMinMonthlyRev,
      loanRate: parseFloat(loanRate) || 8.5,
      loanTerm: parseInt(loanTerm) || 24,
      loanGrace: parseInt(loanGrace) || 3,
      appMethod: appMethod
    });

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      
      {/* ==================================================================== */}
      {/* VIEW 1: SELECT OPPORTUNITY TYPE CARD POPUP */}
      {/* ==================================================================== */}
      {modalView === 'choose_type' ? (
        <div className="w-full max-w-2xl rounded-xl bg-white border border-line shadow-modal overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col">
          {/* Header */}
          <div className="px-6 py-5 border-b border-line bg-white flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img src={logo} alt="Elevata" className="h-8 w-8 object-contain" />
              <div>
                <h3 className="text-base font-bold text-ink font-heading">
                  Select Opportunity Type
                </h3>
                <p className="text-xs text-body mt-0.5 font-sans">
                  Choose the classification of financial facility or support program you wish to deploy.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-body hover:text-ink hover:bg-surface rounded-full transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Type Cards Grid */}
          <div className="p-6 bg-white space-y-4 max-h-[70vh] overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                {
                  type: 'loan' as OpportunityType,
                  category: 'Loan',
                  title: 'Loan & Credit Facility',
                  badge: 'Debt Financing',
                  badgeColor: 'bg-brand/10 text-brand border-brand/20',
                  icon: <Landmark className="w-5 h-5 text-brand" />,
                  desc: 'Working capital, inventory financing, term loans, and credit lines with custom interest & grace periods.'
                },
                {
                  type: 'grant' as OpportunityType,
                  category: 'Grant',
                  title: 'Grant & Non-Dilutive Subsidy',
                  badge: '100% Equity Free',
                  badgeColor: 'bg-success/10 text-success border-success/20',
                  icon: <Gift className="w-5 h-5 text-success" />,
                  desc: 'Donor-funded subsidies, development grants, matching capital, and innovation prize programs.'
                },
                {
                  type: 'fintech' as OpportunityType,
                  category: 'Fintech Product',
                  title: 'Fintech & Digital Rails',
                  badge: 'Merchant Solutions',
                  badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                  icon: <Smartphone className="w-5 h-5 text-indigo-600" />,
                  desc: 'POS terminals, merchant wallets, payment gateways, and automated revenue collection systems.'
                },
                {
                  type: 'equity' as OpportunityType,
                  category: 'Investment',
                  title: 'Equity & Venture Capital',
                  badge: 'Growth Capital',
                  badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
                  icon: <TrendingUp className="w-5 h-5 text-purple-600" />,
                  desc: 'Direct equity investments, convertible debt notes, syndicate co-investments, and angel capital.'
                },
                {
                  type: 'agricultural_loan' as OpportunityType,
                  category: 'Loan',
                  title: 'Agri & Value-Chain Facility',
                  badge: 'Seasonal / Crop',
                  badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                  icon: <Layers className="w-5 h-5 text-emerald-700" />,
                  desc: 'Seasonal crop financing, warehouse receipt credit, input vouchers, and contract off-taker facilities.'
                },
                {
                  type: 'guarantee' as OpportunityType,
                  category: 'Guarantee',
                  title: 'Credit Guarantee & Insurance',
                  badge: 'Risk Mitigation',
                  badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
                  icon: <ShieldCheck className="w-5 h-5 text-amber-700" />,
                  desc: 'Partial credit risk guarantees, trade insurance, collateral support, and export protection.'
                }
              ].map((item) => (
                <div
                  key={item.type}
                  onClick={() => {
                    setOppType(item.type);
                    setOppCategory(item.category);
                    setModalView('full_form');
                  }}
                  className="group p-4 rounded-xl border border-line hover:border-brand bg-white hover:bg-surface/50 transition-all cursor-pointer shadow-card hover:shadow-md flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-lg bg-surface group-hover:bg-white border border-line transition-colors">
                        {item.icon}
                      </div>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${item.badgeColor}`}>
                        {item.badge}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-ink group-hover:text-brand transition-colors font-heading">
                        {item.title}
                      </h4>
                      <p className="text-xs text-body mt-1 leading-relaxed font-sans line-clamp-2">
                        {item.desc}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-line flex items-center justify-between text-xs font-semibold text-brand">
                    <span>Configure this form</span>
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-surface border-t border-line flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 items-center justify-center rounded-full border border-slate-400 bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        
        /* ==================================================================== */
        /* VIEW 2: UNIFIED FULL FORM (SINGLE SCROLLABLE PAGE WITH CLEAR SECTIONS) */
        /* ==================================================================== */
        <div className="w-full max-w-4xl rounded-xl bg-white border border-line shadow-modal overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
          
          {/* Modal Header */}
          <div className="px-6 py-4 border-b border-line bg-white flex justify-between items-center shrink-0">
            <div className="flex items-center gap-3">
              <img src={logo} alt="Elevata" className="h-8 w-8 object-contain" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[1.25rem] font-bold tracking-tight text-brand">
                    Elevata
                  </span>
                  <span className="text-slate-300 text-sm">|</span>
                  <h3 className="text-sm font-bold text-ink">
                    Publish {oppCategory} Opportunity
                  </h3>
                  <span className="bg-brand/10 text-brand text-xs font-bold px-2.5 py-0.5 rounded-full border border-brand/20">
                    {oppType.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-body mt-0.5 font-sans">
                  Configure basic info, product terms, financial rules, and documents on this single publisher form.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalView('choose_type')}
                className="text-xs font-semibold text-brand hover:underline px-3 py-1 rounded-full bg-brand/5 border border-brand/20 transition-colors"
              >
                Change Type
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-body hover:text-ink hover:bg-surface rounded-full transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Section Quick Jump Anchor Bar */}
          <div className="px-6 py-2.5 bg-surface border-b border-line flex items-center gap-2 overflow-x-auto text-xs font-semibold select-none whitespace-nowrap scrollbar-thin shrink-0">
            <span className="text-slate-500 uppercase text-xs tracking-wider pr-1">Form Sections:</span>
            {[
              { id: 'sec-basic', label: '1. Basic Info', icon: <FileText className="w-3.5 h-3.5" /> },
              { id: 'sec-product', label: '2. Product Details', icon: <Coins className="w-3.5 h-3.5" /> },
              { id: 'sec-financial', label: '3. Financial & Eligibility Rules', icon: <Sliders className="w-3.5 h-3.5" /> },
              { id: 'sec-docs', label: '4. Required Documents', icon: <CheckCircle className="w-3.5 h-3.5" /> },
              { id: 'sec-matching', label: '5. Application & Matching', icon: <Sparkles className="w-3.5 h-3.5" /> }
            ].map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  document.getElementById(sec.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-slate-100 text-ink border border-line transition-colors shadow-sm hover:text-brand"
              >
                {sec.icon}
                <span>{sec.label}</span>
              </button>
            ))}
          </div>

          {/* Scrollable Form Body with All Unified Sections */}
          <div className="p-6 overflow-y-auto flex-1 text-xs space-y-8 bg-white scroll-smooth">

            {/* ======================================================== */}
            {/* SECTION 1: BASIC INFORMATION */}
            {/* ======================================================== */}
            <div id="sec-basic" className="space-y-4 pt-1">
              <div className="flex items-center justify-between border-b border-line pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-brand text-white flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <h4 className="text-sm font-bold text-ink font-heading">
                    Basic Information
                  </h4>
                </div>
                <span className="text-xs text-body">Title, provider, category &amp; description</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">
                    Opportunity Title <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rwanda Agribusiness Working Capital Facility"
                    value={oppName}
                    onChange={e => setOppName(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">
                    Host / Providing Institution <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bank of Kigali / Elevata Capital"
                    value={oppProvider}
                    onChange={e => setOppProvider(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">Category</label>
                  <select
                    value={oppCategory}
                    onChange={e => setOppCategory(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                  >
                    <option value="Loan">Loan &amp; Debt</option>
                    <option value="Grant">Grant &amp; Subsidy</option>
                    <option value="Fintech Product">Fintech &amp; Payments</option>
                    <option value="Investment">Equity &amp; Investment</option>
                    <option value="Guarantee">Guarantee &amp; Insurance</option>
                    <option value="Training">Training &amp; Advisory</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">Business Stage</label>
                  <select
                    value={oppStage}
                    onChange={e => setOppStage(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                  >
                    <option value="Early Stage">Early Stage (0-2 yrs)</option>
                    <option value="Growth">Growth (2-5 yrs)</option>
                    <option value="Mature">Mature / Established (5+ yrs)</option>
                    <option value="All Stages">All Stages</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">Application Deadline</label>
                  <input
                    type="date"
                    value={oppDeadline}
                    onChange={e => setOppDeadline(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                  />
                </div>
              </div>

              {/* Target Sectors Multi-Select */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink">
                  Target Industry Sectors (Select all that apply)
                </label>
                <div className="flex flex-wrap gap-1.5 p-3 rounded-lg border border-line bg-surface/40">
                  {availableCategories.slice(0, 12).map(cat => {
                    const isSelected = oppSectors.includes(cat.businessType);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setOppSectors(oppSectors.filter(s => s !== cat.businessType));
                          } else {
                            setOppSectors([...oppSectors, cat.businessType]);
                          }
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all border ${
                          isSelected
                            ? 'bg-brand text-white border-brand shadow-sm'
                            : 'bg-white text-body border-slate-300 hover:border-slate-400 hover:text-ink'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 inline mr-1 stroke-[3]" />}
                        {cat.businessType}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Markdown Description with Toolbar */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-medium text-ink">
                    Opportunity Description &amp; Highlights (Markdown Supported)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={insertTemplate}
                      className="flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                    >
                      <Wand2 className="w-3 h-3" />
                      Insert Template
                    </button>
                    <div className="flex rounded border border-line overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setDescViewMode('write')}
                        className={`px-2.5 py-0.5 text-xs font-semibold ${
                          descViewMode === 'write' ? 'bg-brand text-white' : 'bg-white text-body'
                        }`}
                      >
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setDescViewMode('preview')}
                        className={`px-2.5 py-0.5 text-xs font-semibold ${
                          descViewMode === 'preview' ? 'bg-brand text-white' : 'bg-white text-body'
                        }`}
                      >
                        Preview
                      </button>
                    </div>
                  </div>
                </div>

                {descViewMode === 'write' ? (
                  <div className="space-y-1.5">
                    {/* Editor Formatting Toolbar */}
                    <div className="flex items-center gap-1 p-1.5 bg-surface border border-slate-400/40 rounded-t-lg text-body">
                      <button
                        type="button"
                        onClick={() => insertFormatting('**', '**', 'bold text')}
                        className="p-1 hover:bg-white hover:text-ink rounded transition"
                        title="Bold"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('*', '*', 'italic text')}
                        className="p-1 hover:bg-white hover:text-ink rounded transition"
                        title="Italic"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('### ', '\n', 'Heading')}
                        className="p-1 hover:bg-white hover:text-ink rounded transition"
                        title="Heading"
                      >
                        <Heading3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('• ', '\n', 'List item')}
                        className="p-1 hover:bg-white hover:text-ink rounded transition"
                        title="Bullet List"
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('> ', '\n', 'Important note')}
                        className="p-1 hover:bg-white hover:text-ink rounded transition"
                        title="Quote"
                      >
                        <Quote className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      ref={descRef}
                      placeholder="Describe the opportunity purpose, terms, benefits, and required qualification profile..."
                      rows={5}
                      value={oppDesc}
                      onChange={e => setOppDesc(e.target.value)}
                      className="w-full rounded-b-lg border border-t-0 border-slate-400 bg-white p-3 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand leading-relaxed font-sans"
                    />
                  </div>
                ) : (
                  <div className="min-h-[120px] rounded-lg border border-line bg-surface/30 p-3.5 text-xs text-ink">
                    <FormattedText text={oppDesc || '_No description provided yet._'} />
                  </div>
                )}
              </div>
            </div>

            {/* ======================================================== */}
            {/* SECTION 2: PRODUCT & FACILITY DETAILS */}
            {/* ======================================================== */}
            <div id="sec-product" className="space-y-4 pt-2">
              <div className="flex items-center justify-between border-b border-line pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-brand text-white flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <h4 className="text-sm font-bold text-ink font-heading">
                    Product Details ({oppType === 'grant' ? 'Grant Parameters' : oppType === 'fintech' ? 'Fintech Parameters' : 'Credit & Facility Parameters'})
                  </h4>
                </div>
                <span className="text-xs text-body">Funding amounts, rates, tenor &amp; collateral</span>
              </div>

              {/* DEBT / LOAN / AGRI LOAN SPECIFIC FIELDS */}
              {(oppType === 'loan' || oppType === 'agricultural_loan' || oppType === 'guarantee') && (
                <div className="space-y-4 p-4 rounded-lg border border-line bg-surface/30">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Loan Facility Sub-Type</label>
                      <select
                        value={loanType}
                        onChange={e => setLoanType(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                      >
                        <option value="Working Capital">Working Capital Credit Line</option>
                        <option value="Asset & Equipment Financing">Asset &amp; Equipment Financing</option>
                        <option value="Invoice Discounting">Invoice Discounting &amp; Factoring</option>
                        <option value="Agricultural Seasonal Loan">Agricultural Seasonal Loan</option>
                        <option value="Term Loan">Medium-to-Long Term Loan</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Targeted Loan Purpose</label>
                      <input
                        type="text"
                        placeholder="e.g. Inventory replenishment & scaling"
                        value={loanPurpose}
                        onChange={e => setLoanPurpose(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Minimum Amount (RWF)</label>
                      <input
                        type="number"
                        value={loanMinAmt}
                        onChange={e => setLoanMinAmt(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                      />
                      <span className="text-xs text-body mt-0.5 block font-mono">{formatRWF(parseInt(loanMinAmt) || 0)}</span>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Maximum Amount (RWF)</label>
                      <input
                        type="number"
                        value={loanMaxAmt}
                        onChange={e => setLoanMaxAmt(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                      />
                      <span className="text-xs text-body mt-0.5 block font-mono">{formatRWF(parseInt(loanMaxAmt) || 0)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Annual Interest Rate (%)</label>
                      <input
                        type="text"
                        placeholder="e.g. 8.5"
                        value={loanRate}
                        onChange={e => setLoanRate(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Tenure / Duration (Months)</label>
                      <input
                        type="number"
                        placeholder="e.g. 24"
                        value={loanTerm}
                        onChange={e => setLoanTerm(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Grace Period (Months)</label>
                      <input
                        type="number"
                        placeholder="e.g. 3"
                        value={loanGrace}
                        onChange={e => setLoanGrace(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="loanCollateralReq"
                        checked={loanCollateralReq}
                        onChange={e => setLoanCollateralReq(e.target.checked)}
                        className="w-4 h-4 rounded text-brand focus:ring-brand"
                      />
                      <label htmlFor="loanCollateralReq" className="text-xs font-semibold text-ink cursor-pointer">
                        Collateral Security Required for this Facility
                      </label>
                    </div>

                    {loanCollateralReq && (
                      <div className="w-full sm:w-auto flex items-center gap-2">
                        <span className="text-xs text-body">Type:</span>
                        <select
                          value={loanCollateralType}
                          onChange={e => setLoanCollateralType(e.target.value)}
                          className="h-9 rounded-lg border border-slate-400 bg-white px-2.5 text-xs text-ink outline-none"
                        >
                          <option value="Asset Registration">Movable Asset / Equipment</option>
                          <option value="Real Estate Land Title">Real Estate / Land Title</option>
                          <option value="Personal Guarantee">Director Personal Guarantee</option>
                          <option value="Receivables Pledge">Receivables / Contract Pledge</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* GRANT SPECIFIC FIELDS */}
              {oppType === 'grant' && (
                <div className="space-y-4 p-4 rounded-lg border border-line bg-surface/30">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Total Grant Funding (RWF)</label>
                      <input
                        type="number"
                        value={grantAmt}
                        onChange={e => setGrantAmt(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none"
                      />
                      <span className="text-xs text-body mt-0.5 block font-mono">{formatRWF(parseInt(grantAmt) || 0)}</span>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Grant Execution Duration (Months)</label>
                      <input
                        type="number"
                        value={grantDuration}
                        onChange={e => setGrantDuration(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-ink">Targeted Impact Theme</label>
                    <input
                      type="text"
                      placeholder="e.g. Women-led enterprise, Youth digital transformation, Green agro-processing"
                      value={grantImpact}
                      onChange={e => setGrantImpact(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <input
                      type="checkbox"
                      id="grantCoFundingReq"
                      checked={grantCoFundingReq}
                      onChange={e => setGrantCoFundingReq(e.target.checked)}
                      className="w-4 h-4 rounded text-brand"
                    />
                    <label htmlFor="grantCoFundingReq" className="text-xs font-semibold text-ink cursor-pointer">
                      Applicant Matching Co-Funding Required ({grantCoFundingPct}%)
                    </label>
                  </div>
                </div>
              )}

              {/* FINTECH SPECIFIC FIELDS */}
              {oppType === 'fintech' && (
                <div className="space-y-4 p-4 rounded-lg border border-line bg-surface/30">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Fintech Tool Type</label>
                      <select
                        value={fintechType}
                        onChange={e => setFintechType(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none"
                      >
                        <option value="POS Payments">Smart POS Terminal</option>
                        <option value="Merchant Wallet">Merchant Digital Wallet</option>
                        <option value="Payment Gateway">E-Commerce Gateway</option>
                        <option value="Payroll Solution">Digital Payroll Rails</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Setup / Hardware Fee (RWF)</label>
                      <input
                        type="number"
                        value={fintechFee}
                        onChange={e => setFintechFee(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Transaction Fee (%)</label>
                      <input
                        type="text"
                        value={fintechTxFee}
                        onChange={e => setFintechTxFee(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* EQUITY SPECIFIC FIELDS */}
              {oppType === 'equity' && (
                <div className="space-y-4 p-4 rounded-lg border border-line bg-surface/30">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Investment Ticket Size (RWF)</label>
                      <input
                        type="number"
                        value={loanMaxAmt}
                        onChange={e => setLoanMaxAmt(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-ink">Target Equity Stake (%)</label>
                      <input
                        type="text"
                        placeholder="e.g. 10 - 20%"
                        value={equityStake}
                        onChange={e => setEquityStake(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ======================================================== */}
            {/* SECTION 3: FINANCIAL RULES & ELIGIBILITY */}
            {/* ======================================================== */}
            <div id="sec-financial" className="space-y-4 pt-2">
              <div className="flex items-center justify-between border-b border-line pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-brand text-white flex items-center justify-center font-bold text-xs">
                    3
                  </div>
                  <h4 className="text-sm font-bold text-ink font-heading">
                    Financial Rules &amp; SME Eligibility
                  </h4>
                </div>
                <span className="text-xs text-body">Turnover limits, readiness scores &amp; legal forms</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">
                    Minimum Monthly Revenue (RWF)
                  </label>
                  <input
                    type="number"
                    value={finMinMonthlyRev}
                    onChange={e => setFinMinMonthlyRev(parseInt(e.target.value) || 0)}
                    className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                  />
                  <span className="text-xs text-body mt-0.5 block font-mono">{formatRWF(finMinMonthlyRev)} / month</span>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">
                    Minimum Annual Revenue (RWF)
                  </label>
                  <input
                    type="number"
                    value={finMinAnnualRev}
                    onChange={e => setFinMinAnnualRev(parseInt(e.target.value) || 0)}
                    className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-mono text-ink outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                  />
                  <span className="text-xs text-body mt-0.5 block font-mono">{formatRWF(finMinAnnualRev)} / year</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">Min Business Age</label>
                  <select
                    value={eligMinAge}
                    onChange={e => setEligMinAge(parseInt(e.target.value))}
                    className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none transition-colors focus:border-brand"
                  >
                    <option value={0}>No minimum age</option>
                    <option value={1}>At least 1 year in operation</option>
                    <option value={2}>At least 2 years in operation</option>
                    <option value={3}>At least 3 years in operation</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-sm font-medium text-ink">Min SME Readiness</label>
                    <span className="text-xs font-bold text-brand font-mono">{finMinReadiness}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={90}
                    value={finMinReadiness}
                    onChange={e => setFinMinReadiness(parseInt(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-sm font-medium text-ink">Min Financial Health</label>
                    <span className="text-xs font-bold text-success font-mono">{finMinHealth}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={90}
                    value={finMinHealth}
                    onChange={e => setFinMinHealth(parseInt(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-success"
                  />
                </div>
              </div>

              {/* Legal Entity Checkboxes */}
              <div>
                <label className="mb-2 block text-sm font-medium text-ink">
                  Eligible Business Registration Types
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-lg border border-line bg-surface/30">
                  {[
                    { label: 'Sole Proprietorship', checked: eligSoleProp, set: setEligSoleProp },
                    { label: 'Limited Company (Ltd)', checked: eligCompany, set: setEligCompany },
                    { label: 'Cooperative (Coop)', checked: eligCooperative, set: setEligCooperative },
                    { label: 'Early-stage Startup', checked: eligStartup, set: setEligStartup }
                  ].map((item, idx) => (
                    <label key={idx} className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={e => item.set(e.target.checked)}
                        className="w-4 h-4 rounded text-brand focus:ring-brand"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* ======================================================== */}
            {/* SECTION 4: REQUIRED DOCUMENTATION DOSSIER */}
            {/* ======================================================== */}
            <div id="sec-docs" className="space-y-4 pt-2">
              <div className="flex items-center justify-between border-b border-line pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-brand text-white flex items-center justify-center font-bold text-xs">
                    4
                  </div>
                  <h4 className="text-sm font-bold text-ink font-heading">
                    Required Documentation Dossier
                  </h4>
                </div>
                <span className="text-xs text-body">Set compliance status for mandatory attachments</span>
              </div>

              <div className="border border-line rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface border-b border-line text-body font-bold">
                    <tr>
                      <th className="p-3">Document Title</th>
                      <th className="p-3 text-right">Requirement Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {Object.keys(docRequirements).map((doc) => (
                      <tr key={doc} className="hover:bg-surface/30 transition-colors">
                        <td className="p-3 text-ink font-medium flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-body" />
                          {doc}
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex rounded-full p-0.5 bg-surface border border-line">
                            {(['Required', 'Optional', 'N/A'] as const).map((status) => (
                              <button
                                key={status}
                                type="button"
                                onClick={() => {
                                  setDocRequirements(prev => ({ ...prev, [doc]: status }));
                                }}
                                className={`px-3 py-1 text-xs font-bold rounded-full transition-all ${
                                  docRequirements[doc] === status
                                    ? status === 'Required'
                                      ? 'bg-success text-white shadow-sm'
                                      : status === 'Optional'
                                      ? 'bg-brand text-white shadow-sm'
                                      : 'bg-slate-500 text-white shadow-sm'
                                    : 'text-body hover:text-ink'
                                }`}
                              >
                                {status}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* SECTION 5: APPLICATION & AI MATCHING SIMULATION */}
            {/* ======================================================== */}
            <div id="sec-matching" className="space-y-4 pt-2">
              <div className="flex items-center justify-between border-b border-line pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-brand text-white flex items-center justify-center font-bold text-xs">
                    5
                  </div>
                  <h4 className="text-sm font-bold text-ink font-heading">
                    Application Method &amp; AI Live Matching Preview
                  </h4>
                </div>
                <span className="text-xs text-body">Intelligent verification simulation</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">Application Intake Channel</label>
                  <select
                    value={appMethod}
                    onChange={e => setAppMethod(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none"
                  >
                    <option value="Apply directly through Elevata">Apply directly through Elevata (Instant AI scoring)</option>
                    <option value="External Provider Portal">External Bank / Underwriting Portal</option>
                    <option value="In-Person Branch Submission">In-Person Physical Branch Walk-in</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-ink">Bookkeeping History Benchmark</label>
                  <select
                    value={readinessMinRecords}
                    onChange={e => setReadinessMinRecords(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm text-ink outline-none"
                  >
                    <option value="3 months">At least 3 months digital records</option>
                    <option value="6 months">At least 6 months digital records</option>
                    <option value="12 months">12+ months audited history</option>
                  </select>
                </div>
              </div>

              {/* Live Simulated Candidate Preview */}
              <div className="p-4 rounded-lg border border-brand/30 bg-brand/5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-brand" />
                    <h5 className="text-xs font-bold text-ink uppercase tracking-wider font-heading">
                      Live AI Candidate Match Simulation
                    </h5>
                  </div>
                  <span className="text-xs font-bold text-success bg-white px-2 py-0.5 rounded-full border border-success/30">
                    {simulatedCandidates.filter(c => c.matchPercent >= 70).length} High-Fit SMEs in Database
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {simulatedCandidates.map((c, i) => (
                    <div key={i} className="p-3 bg-white border border-line rounded-lg shadow-sm space-y-1.5">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-ink truncate block text-xs">{c.name}</span>
                        <span className={`text-xs font-mono font-bold px-1.5 py-0.2 rounded ${
                          c.matchPercent >= 80 ? 'bg-success/10 text-success' : c.matchPercent >= 60 ? 'bg-amber-100 text-amber-800' : 'bg-danger-soft text-danger-ink'
                        }`}>
                          {c.matchPercent}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-body">
                        <span>{c.sector}</span>
                        <span className="font-medium text-ink">{c.readiness}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* Sticky Footer with Cancel & Publish Actions */}
          <div className="px-6 py-4 bg-surface border-t border-line flex justify-between items-center shrink-0">
            <button
              type="button"
              onClick={() => setModalView('choose_type')}
              className="flex h-10 items-center justify-center rounded-full border border-slate-400 bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface"
            >
              Back to Type Selection
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 items-center justify-center rounded-full px-5 text-sm font-semibold text-body hover:text-ink transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => handleSubmit()}
                className="flex h-10 items-center justify-center rounded-full bg-brand px-7 text-sm font-bold text-white transition-colors hover:bg-brand-hover shadow-sm border-none"
              >
                Publish Opportunity
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
