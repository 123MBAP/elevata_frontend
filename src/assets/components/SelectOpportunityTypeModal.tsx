import {
  X,
  ChevronRight,
  Landmark,
  Gift,
  Smartphone,
  TrendingUp,
  Layers,
  ShieldCheck
} from 'lucide-react';

export type OpportunityType = 'loan' | 'grant' | 'fintech' | 'equity' | 'agricultural_loan' | 'guarantee';

interface SelectOpportunityTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectType: (type: OpportunityType, category: string) => void;
}

export default function SelectOpportunityTypeModal({
  isOpen,
  onClose,
  onSelectType
}: SelectOpportunityTypeModalProps) {
  if (!isOpen) return null;

  const opportunityTypes = [
    {
      type: 'loan' as OpportunityType,
      category: 'Loan',
      title: 'Loan & credit facility',
      badge: 'Debt financing',
      tone: 'bg-brand-soft text-brand',
      icon: Landmark,
      desc: 'Working capital, inventory financing, term loans and credit lines with custom interest and grace periods.'
    },
    {
      type: 'grant' as OpportunityType,
      category: 'Grant',
      title: 'Grant & subsidy',
      badge: 'Non-repayable',
      tone: 'bg-success-soft text-success',
      icon: Gift,
      desc: 'Donor-funded subsidies, development grants, matching capital and innovation prize programs.'
    },
    {
      type: 'fintech' as OpportunityType,
      category: 'Fintech Product',
      title: 'Fintech & digital rails',
      badge: 'Merchant solutions',
      tone: 'bg-indigo-50 text-indigo-600',
      icon: Smartphone,
      desc: 'POS terminals, merchant wallets, payment gateways and automated revenue collection.'
    },
    {
      type: 'equity' as OpportunityType,
      category: 'Investment',
      title: 'Equity & venture capital',
      badge: 'Growth capital',
      tone: 'bg-purple-50 text-purple-600',
      icon: TrendingUp,
      desc: 'Direct equity, convertible notes, syndicate co-investments and angel capital.'
    },
    {
      type: 'agricultural_loan' as OpportunityType,
      category: 'Loan',
      title: 'Agri & value-chain facility',
      badge: 'Seasonal / crop',
      tone: 'bg-emerald-50 text-emerald-700',
      icon: Layers,
      desc: 'Seasonal crop financing, warehouse receipt credit, input vouchers and off-taker contracts.'
    },
    {
      type: 'guarantee' as OpportunityType,
      category: 'Guarantee',
      title: 'Credit guarantee & insurance',
      badge: 'Risk mitigation',
      tone: 'bg-warning-soft text-warning',
      icon: ShieldCheck,
      desc: 'Partial credit guarantees, trade insurance, collateral support and export protection.'
    }
  ];

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="select-opp-type-title"
        className="square-cells flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden border border-brand-strong bg-white shadow-modal"
      >
        {/* Title bar */}
        <div className="cell-title shrink-0">
          <div className="flex min-w-0 items-center gap-2.5">
            <Layers className="h-5 w-5 shrink-0" />
            <div className="min-w-0">
              <h3 id="select-opp-type-title" className="truncate">What would you like to publish?</h3>
              <p className="truncate">Pick the type of program. You'll fill in the details next.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="cell-btn cell-btn-light cell-btn-sm" aria-label="Close">
            <X />
          </button>
        </div>

        {/* Type grid: every option is a cell */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 gap-px bg-slate-300 sm:grid-cols-2">
            {opportunityTypes.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => onSelectType(item.type, item.category)}
                  className="group flex flex-col bg-white text-left transition-colors hover:bg-[#eaf5fb] focus:outline-none focus-visible:shadow-[inset_0_0_0_2px_#2998d6]"
                >
                  <span className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
                    <span className={`flex size-9 shrink-0 items-center justify-center ${item.tone}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink group-hover:text-brand-strong">{item.title}</span>
                      <span className="block text-xs font-medium text-slate-600">{item.badge}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand" />
                  </span>
                  <span className="block px-4 py-3 text-sm leading-relaxed text-body">{item.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 justify-end border-t border-slate-400 bg-white">
          <button type="button" onClick={onClose} className="cell-btn cell-btn-white border-l border-slate-300">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
