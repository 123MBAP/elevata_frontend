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
import { Button } from './ui/button';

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
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-modal">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Layers className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-lg font-semibold text-ink">What would you like to publish?</h3>
              <p className="truncate text-sm text-slate-500">Pick the type of program — you'll fill in the details next.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-surface hover:text-ink"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Type cards */}
        <div className="flex-1 overflow-y-auto bg-surface p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {opportunityTypes.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => onSelectType(item.type, item.category)}
                  className="group flex items-start gap-4 rounded-xl border border-line bg-white p-4 text-left shadow-card transition hover:border-brand hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
                >
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-base font-semibold text-ink group-hover:text-brand">{item.title}</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand" />
                    </span>
                    <span className="mt-0.5 block text-xs font-medium text-slate-500">{item.badge}</span>
                    <span className="mt-2 block text-sm leading-relaxed text-body">{item.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end border-t border-line bg-white px-6 py-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
