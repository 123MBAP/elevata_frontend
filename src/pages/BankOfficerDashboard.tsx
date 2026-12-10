import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, CreditCard, FileSearch, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThreeDotsLoader from '../assets/components/ui/ThreeDotsLoader';
import MatchingInProgress from '../assets/components/MatchingInProgress';
import BackToQuickActions from '../assets/components/BackToQuickActions';

export default function BankOfficerDashboard() {
  const { isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();

  if (isAuthLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 bg-white border border-slate-300 rounded-xl m-6">
        <ThreeDotsLoader
          size="lg"
          text="Loading Institutional Portfolio & SME Risk Intelligence..."
          textPosition="bottom"
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-12">
      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong xl:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <Building2 className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">Credit institution panel</h1>
            <p className="text-sm text-white/80">Borrower risk scoring, lending capacity and underwriting actions.</p>
          </div>
        </div>
        <div className="grid grid-cols-3 bg-brand-strong sm:flex">
          <button type="button" onClick={() => navigate('/banker/publisher')} className="cell-btn cell-btn-success border-l border-white/40">
            <Zap /> Publish
          </button>
          <button type="button" onClick={() => navigate('/banker/repayments')} className="cell-btn cell-btn-dark border-l border-white/40">
            <CreditCard /> Loans & repayments
          </button>
          <button type="button" onClick={() => navigate('/banker/applications')} className="cell-btn cell-btn-primary border-l border-white/40">
            <FileSearch /> Applications
          </button>
        </div>
      </div>

      {/* ===== Matched SMEs ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Matched SMEs</h2>
        </div>
        <MatchingInProgress text="Elevata is analysing SME records and performance to find businesses that match your published loan products. Matched businesses, their risk scores and lending capacity will appear here." />
      </section>

      {/* ===== Publish prompt ===== */}
      <section className="cell-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-body">
          Publish your loan products with their terms and eligibility requirements so Elevata can match them with SMEs that qualify.
        </p>
        <button
          type="button"
          onClick={() => navigate('/banker/publisher', { state: { startLoan: true } })}
          className="cell-btn cell-btn-primary shrink-0"
        >
          Publish loan products <ArrowRight />
        </button>
      </section>
    </div>
  );
}
