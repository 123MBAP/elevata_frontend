import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  AlertTriangle,
  ShieldAlert,
  Search,
  Eye,
  TrendingUp,
  TrendingDown,
  Activity,
  DollarSign,
  ChevronRight,
  X
} from 'lucide-react';
import { StatusBadge } from '../assets/components/ui';
import { colors } from '../lib/tokens';

export default function SmeMonitoring() {
  const { smes, setSelectedSmeId } = useApp();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');

  // Stats calculation
  const stats = useMemo(() => {
    const total = smes.length;
    const avgHealth = total > 0 ? Math.round(smes.reduce((acc, s) => acc + s.healthScore, 0) / total) : 0;
    const activeLoans = smes.filter(s => s.loanDetails.status === 'Active').length;
    const criticalRisks = smes.filter(s => s.healthScore < 60 || s.riskRating === 'High').length;
    
    return { total, avgHealth, activeLoans, criticalRisks };
  }, [smes]);

  // Filtering
  const filteredSmes = useMemo(() => {
    return smes.filter(sme => {
      const matchesSearch = 
        sme.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sme.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sme.sector.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesSector = sectorFilter === 'All' || sme.sector === sectorFilter;
      const matchesRisk = riskFilter === 'All' || sme.riskRating === riskFilter;

      return matchesSearch && matchesSector && matchesRisk;
    });
  }, [smes, searchTerm, sectorFilter, riskFilter]);

  const scoreColor = (s: number) =>
    s >= 80 ? colors.success : s >= 60 ? colors.warning : colors.danger;

  const sectors = useMemo(() => Array.from(new Set(smes.map((s) => s.sector).filter(Boolean))).sort(), [smes]);

  const riskTone = (r: 'Low' | 'Medium' | 'High') => (r === 'Low' ? 'success' : r === 'Medium' ? 'warning' : 'danger') as 'success' | 'warning' | 'danger';

  const handleInspect = (id: string) => {
    setSelectedSmeId(id);
    navigate('/');
  };

  const handleControlPanel = (id: string) => {
    setSelectedSmeId(id);
    navigate('/banker');
  };

  return (
    <div className="space-y-5 pb-12">
      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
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

      {/* ===== Overview ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Portfolio health</h2>
          <small>{new Date().toLocaleDateString()}</small>
        </div>
        <div className="cell-stats">
          <div>
            <div className="stat-head"><Users className="h-4 w-4" /> Monitored SMEs</div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-hint">Accounts under watch</div>
          </div>
          <div>
            <div className="stat-head"><Activity className="h-4 w-4" /> Avg health score</div>
            <div className={`stat-value ${stats.avgHealth >= 80 ? 'text-success' : stats.avgHealth >= 60 ? 'text-warning' : 'text-danger'}`}>{stats.avgHealth}%</div>
            <div className="stat-hint">Across all accounts</div>
          </div>
          <div>
            <div className="stat-head"><DollarSign className="h-4 w-4" /> Active loans</div>
            <div className="stat-value text-brand">{stats.activeLoans}</div>
            <div className="stat-hint">Outstanding credit lines</div>
          </div>
          <div>
            <div className="stat-head"><ShieldAlert className="h-4 w-4" /> Critical risks</div>
            <div className={`stat-value ${stats.criticalRisks > 0 ? 'text-danger' : ''}`}>{stats.criticalRisks}</div>
            <div className="stat-hint">Health below 60% or high risk</div>
          </div>
        </div>
      </section>

      {/* ===== Matrix ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Monitored accounts ({filteredSmes.length} of {smes.length})</h2>
          <small>Eye = SME dashboard · Arrow = credit panel</small>
        </div>

        <div className="cell-toolbar">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search SME, owner or sector…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3"
            />
          </div>
          <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)} className="w-48 px-3">
            <option value="All">All sectors</option>
            {sectors.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)} className="w-44 px-3">
            <option value="All">All risk levels</option>
            <option value="Low">Low risk</option>
            <option value="Medium">Medium risk</option>
            <option value="High">High risk</option>
          </select>
          {(searchTerm || sectorFilter !== 'All' || riskFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSectorFilter('All');
                setRiskFilter('All');
              }}
              className="cell-btn bg-white text-danger hover:bg-danger-soft"
            >
              <X /> Clear
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="cell-table min-w-[1000px]">
            <thead>
              <tr>
                <th>SME</th>
                <th>Owner</th>
                <th>Health</th>
                <th className="text-center">Risk</th>
                <th className="text-right">Balance / capacity</th>
                <th>Loan</th>
                <th>Warnings</th>
                <th className="text-center">Open</th>
              </tr>
            </thead>
            <tbody>
              {filteredSmes.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">No SME accounts match these filters.</td>
                </tr>
              )}
              {filteredSmes.map((sme) => (
                <tr key={sme.id}>
                  <td>
                    <div className="font-semibold">{sme.name}</div>
                    <div className="text-xs text-slate-500">{sme.sector}</div>
                  </td>
                  <td>
                    <div className="font-medium">{sme.ownerName}</div>
                    <div className="text-xs text-slate-500">{sme.email}</div>
                  </td>
                  <td className="min-w-[150px]">
                    <div className="flex items-center gap-2">
                      {sme.healthTrend === 'up' ? (
                        <TrendingUp className="h-4 w-4 text-success" />
                      ) : sme.healthTrend === 'down' ? (
                        <TrendingDown className="h-4 w-4 text-danger" />
                      ) : (
                        <Activity className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="w-10 font-mono font-semibold">{sme.healthScore}%</span>
                      <div className="h-2 flex-1 bg-slate-200">
                        <div className="h-full" style={{ width: `${sme.healthScore}%`, backgroundColor: scoreColor(sme.healthScore) }} />
                      </div>
                    </div>
                    <div className={`mt-1 text-xs font-semibold ${sme.healthTrend === 'up' ? 'text-success' : sme.healthTrend === 'down' ? 'text-danger' : 'text-slate-500'}`}>
                      {sme.healthTrend === 'up' ? '+' : ''}{sme.healthTrendPercent}% this month
                    </div>
                  </td>
                  <td className="text-center">
                    <StatusBadge label={sme.riskRating} tone={riskTone(sme.riskRating)} size="sm" icon={null} />
                  </td>
                  <td className="whitespace-nowrap text-right font-mono">
                    <div className="font-semibold">{formatRWF(sme.currentBalance)}</div>
                    <div className="text-xs text-slate-500">cap {formatRWF(sme.borrowingCapacity)}</div>
                  </td>
                  <td className="whitespace-nowrap">
                    {sme.loanDetails.status === 'Active' ? (
                      <div className="font-mono">
                        <div className="font-semibold text-warning">Active debt</div>
                        <div className="text-xs text-slate-500">
                          {formatRWF(sme.loanDetails.outstandingAmount)} · {formatRWF(sme.loanDetails.monthlyInstallment)}/mo
                        </div>
                      </div>
                    ) : sme.loanDetails.status === 'Pending' ? (
                      <StatusBadge status="pending" label="Pending approval" size="sm" />
                    ) : (
                      <span className="text-slate-500">No debt</span>
                    )}
                  </td>
                  <td className="max-w-[220px]">
                    {sme.riskAlerts.length > 0 ? (
                      <>
                        <div className="flex items-center gap-1 text-xs font-semibold text-warning">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {sme.riskAlerts.length} warning{sme.riskAlerts.length > 1 ? 's' : ''}
                        </div>
                        <p className="truncate text-xs text-slate-600" title={sme.riskAlerts[0].text}>{sme.riskAlerts[0].text}</p>
                      </>
                    ) : (
                      <span className="text-sm font-medium text-success">Clear</span>
                    )}
                  </td>
                  <td className="text-center">
                    <div className="inline-flex">
                      <button
                        type="button"
                        onClick={() => handleInspect(sme.id)}
                        title="Open SME dashboard"
                        aria-label="Open SME dashboard"
                        className="cell-btn cell-btn-primary cell-btn-sm"
                      >
                        <Eye />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleControlPanel(sme.id)}
                        title="Open credit panel"
                        aria-label="Open credit panel"
                        className="cell-btn cell-btn-primary cell-btn-sm"
                      >
                        <ChevronRight />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
