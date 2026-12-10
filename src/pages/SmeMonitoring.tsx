import { useNavigate } from 'react-router-dom';
import { Activity, ChevronRight, DollarSign } from 'lucide-react';
import MatchingInProgress from '../assets/components/MatchingInProgress';
import BackToQuickActions from '../assets/components/BackToQuickActions';

export default function SmeMonitoring() {
  const navigate = useNavigate();

  return (
    <div className="space-y-5 pb-12">
      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <Activity className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">SME monitoring matrix</h1>
            <p className="text-sm text-white/80">Watch borrower health, risk level, balances and active warnings in one grid.</p>
          </div>
        </div>
        <div className="flex items-stretch bg-brand-strong">
          <button type="button" onClick={() => navigate('/banker/repayments')} className="cell-btn cell-btn-dark flex-1 border-l border-white/40">
            <DollarSign /> Repayments
          </button>
          <button type="button" onClick={() => navigate('/banker')} className="cell-btn cell-btn-primary flex-1 border-l border-white/40">
            <ChevronRight /> Credit panel
          </button>
        </div>
      </div>

      {/* ===== Monitored accounts ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Monitored accounts</h2>
        </div>
        <MatchingInProgress text="Elevata is analysing SME records and performance to find businesses that match your lending products. Matched businesses will appear here for monitoring." />
      </section>
    </div>
  );
}
