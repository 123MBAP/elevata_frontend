import { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import { useNavigate } from 'react-router-dom';
import ThreeDotsLoader from '../assets/components/ui/ThreeDotsLoader';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  Legend
} from 'recharts';
import {
  Building2,
  Users,
  DollarSign,
  AlertTriangle,
  Zap,
  Search,
  Eye,
  XCircle,
  FileSearch,
  Check,
  Shield,
  Briefcase,
  TrendingUp,
  Activity,
  CheckCircle,
  Clock,
  Filter,
  ArrowRight,
  Phone,
  Mail,
  CreditCard,
  RefreshCw
} from 'lucide-react';
import { StatusBadge } from '../assets/components/ui';
import { colors } from '../lib/tokens';

export type BankerTab = 'portfolio' | 'pipeline' | 'monitoring' | 'sectoral';

export default function BankOfficerDashboard() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const {
    smes,
    selectedSmeId,
    setSelectedSmeId
  } = useApp();

  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<BankerTab>('portfolio');
  const [searchTerm, setSearchTerm] = useState('');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRequestingAudit, setIsRequestingAudit] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'danger' | 'warning' | 'info'; text: string } | null>(null);

  const showToast = (type: 'success' | 'danger' | 'warning' | 'info', text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4500);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('success', 'Portfolio data and borrower risk scores refreshed.');
    }, 700);
  };

  const portfolioStats = useMemo(() => {
    const totalSMEs = smes.length;
    const totalOutstandingLoans = smes.reduce((acc, curr) => acc + (curr.loanDetails?.outstandingAmount || 0), 0);
    const totalBorrowingCapacity = smes.reduce((acc, curr) => acc + (curr.borrowingCapacity || 0), 0);
    const highRiskSMEs = smes.filter(sme => sme.healthScore < 60).length;
    const loanReadySMEs = smes.filter(sme => sme.healthScore >= 80).length;
    const mediumRiskSMEs = smes.filter(sme => sme.healthScore >= 60 && sme.healthScore < 80).length;
    return { totalSMEs, totalOutstandingLoans, totalBorrowingCapacity, highRiskSMEs, loanReadySMEs, mediumRiskSMEs };
  }, [smes]);

  const filteredSmes = useMemo(() => {
    return smes.filter(sme => {
      const matchesSearch =
        sme.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sme.sector.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (sme.ownerName && sme.ownerName.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesSector = sectorFilter === 'all' || sme.sector === sectorFilter;

      let matchesRisk = true;
      if (riskFilter === 'high') matchesRisk = sme.healthScore < 60;
      else if (riskFilter === 'medium') matchesRisk = sme.healthScore >= 60 && sme.healthScore < 80;
      else if (riskFilter === 'loan_ready') matchesRisk = sme.healthScore >= 80;

      return matchesSearch && matchesSector && matchesRisk;
    });
  }, [smes, searchTerm, sectorFilter, riskFilter]);

  const highlightedSme = useMemo(() =>
    smes.find(sme => sme.id === selectedSmeId) || smes[0] || null,
    [smes, selectedSmeId]);

  const sectorChartData = useMemo(() => {
    const sectorMap = new Map<string, { name: string; count: number; totalCapacity: number; avgHealth: number; totalScore: number }>();
    smes.forEach(sme => {
      const s = sme.sector || 'General';
      if (!sectorMap.has(s)) {
        sectorMap.set(s, { name: s, count: 0, totalCapacity: 0, avgHealth: 0, totalScore: 0 });
      }
      const entry = sectorMap.get(s)!;
      entry.count += 1;
      entry.totalCapacity += (sme.borrowingCapacity || 0);
      entry.totalScore += sme.healthScore;
      entry.avgHealth = Math.round(entry.totalScore / entry.count);
    });
    return Array.from(sectorMap.values());
  }, [smes]);

  const handleApplications = () => navigate('/banker/applications');
  const handleAudit = () => {
    setIsRequestingAudit(true);
    setTimeout(() => {
      setIsRequestingAudit(false);
      showToast('info', `Field-audit assignment requested for ${highlightedSme?.name || 'SME'}. Inspection task logged.`);
    }, 900);
  };
  const handleMonitor = () => navigate('/banker/monitoring');

  const scoreColor = (s: number) =>
    s >= 80 ? colors.success : s >= 60 ? colors.warning : colors.danger;

  const scoreBg = (s: number) =>
    s >= 80
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : s >= 60
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-danger-soft text-danger-ink border-danger-line';

  const toastStyles: Record<string, string> = {
    success: 'bg-brand text-white',
    danger:  'bg-danger text-white',
    warning: 'bg-warning text-white',
    info:    'bg-brand text-white',
  };

  const tabsConfig = [
    { id: 'portfolio' as BankerTab, label: 'Active SME Portfolio', icon: <Users className="w-4 h-4" />, count: smes.length, color: 'text-emerald-600' },
    { id: 'pipeline' as BankerTab, label: 'Credit Capacity Pipeline', icon: <Briefcase className="w-4 h-4" />, count: portfolioStats.loanReadySMEs, color: 'text-brand' },
    { id: 'monitoring' as BankerTab, label: 'Risk Surveillance & Alerts', icon: <AlertTriangle className="w-4 h-4" />, count: portfolioStats.highRiskSMEs, color: 'text-amber-600' },
    { id: 'sectoral' as BankerTab, label: 'Sectoral Intelligence', icon: <Building2 className="w-4 h-4" />, count: sectorChartData.length, color: 'text-purple-600' }
  ];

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
      {/* Toast */}
      {toastMessage && (
        <div className={`fixed right-5 top-5 z-[90] flex items-center gap-2.5 px-4 py-3 text-sm font-medium shadow-modal ${toastStyles[toastMessage.type]}`}>
          {toastMessage.type === 'success' && <Check className="h-4 w-4 shrink-0" />}
          {toastMessage.type === 'danger' && <XCircle className="h-4 w-4 shrink-0" />}
          {toastMessage.type === 'warning' && <AlertTriangle className="h-4 w-4 shrink-0" />}
          {toastMessage.type === 'info' && <Eye className="h-4 w-4 shrink-0" />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong xl:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <Building2 className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">Credit institution panel</h1>
            <p className="text-sm text-white/80">Borrower risk scoring, lending capacity and underwriting actions.</p>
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
          <button type="button" onClick={() => navigate('/banker/publisher')} className="cell-btn cell-btn-success border-l border-white/40">
            <Zap /> Publish
          </button>
          <button type="button" onClick={() => navigate('/banker/repayments')} className="cell-btn cell-btn-dark border-l border-white/40">
            <CreditCard /> Loans & repayments
          </button>
          <button type="button" onClick={handleApplications} className="cell-btn cell-btn-primary border-l border-white/40">
            <FileSearch /> Applications
          </button>
        </div>
      </div>

      {/* ===== Portfolio overview ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Portfolio overview</h2>
          <small>{portfolioStats.totalSMEs} monitored SMEs</small>
        </div>
        <div className="cell-stats">
          <div>
            <div className="stat-head"><Users className="h-4 w-4" /> Monitored SMEs</div>
            <div className="stat-value">{portfolioStats.totalSMEs}</div>
            <div className="stat-hint"><span className="font-semibold text-success">{portfolioStats.loanReadySMEs} loan ready</span></div>
          </div>
          <div>
            <div className="stat-head"><DollarSign className="h-4 w-4" /> Loan exposure</div>
            <div className="stat-value !text-lg text-brand xl:!text-2xl 2xl:!text-3xl">{formatRWF(portfolioStats.totalOutstandingLoans)}</div>
            <div className="stat-hint">Outstanding credit</div>
          </div>
          <div>
            <div className="stat-head"><TrendingUp className="h-4 w-4" /> Borrowing capacity</div>
            <div className="stat-value !text-lg text-success xl:!text-2xl 2xl:!text-3xl">{formatRWF(portfolioStats.totalBorrowingCapacity)}</div>
            <div className="stat-hint">Pre-qualified lending room</div>
          </div>
          <div>
            <div className="stat-head"><AlertTriangle className="h-4 w-4" /> High-risk watchlist</div>
            <div className={`stat-value ${portfolioStats.highRiskSMEs > 0 ? 'text-danger' : ''}`}>{portfolioStats.highRiskSMEs}</div>
            <div className="stat-hint">{portfolioStats.highRiskSMEs > 0 ? 'Needs an underwriting audit' : 'All within safe limits'}</div>
          </div>
        </div>
      </section>

      {/* ===== Risk ledger + decision hub ===== */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="cell-panel xl:col-span-2">
          <div className="cell-title">
            <h2>Borrower risk scoring ({filteredSmes.length})</h2>
            <small>Click a row to inspect</small>
          </div>

          <div className="cell-toolbar">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search SME, sector or owner…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3"
              />
            </div>
            <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)} className="w-44 px-3">
              <option value="all">All sectors</option>
              {sectorChartData.map((s) => (
                <option key={s.name} value={s.name}>{s.name}</option>
              ))}
            </select>
            <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)} className="w-44 px-3">
              <option value="all">All risk levels</option>
              <option value="loan_ready">Loan ready (80+)</option>
              <option value="medium">Medium risk (60–79)</option>
              <option value="high">High risk (&lt;60)</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="cell-table">
              <thead>
                <tr>
                  <th>SME</th>
                  <th>Health score</th>
                  <th>Credit rating</th>
                  <th className="text-right">Borrowing capacity</th>
                  <th className="text-center">Inspect</th>
                </tr>
              </thead>
              <tbody>
                {isRefreshing ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center">
                      <ThreeDotsLoader size="md" text="Refreshing risk scores…" textPosition="bottom" centered />
                    </td>
                  </tr>
                ) : filteredSmes.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">No SMEs match these filters.</td>
                  </tr>
                ) : (
                  filteredSmes.map((sme) => {
                    const isSelected = highlightedSme?.id === sme.id;
                    return (
                      <tr key={sme.id} onClick={() => setSelectedSmeId(sme.id)} className={`cursor-pointer ${isSelected ? 'is-selected' : ''}`}>
                        <td>
                          <div className="font-semibold">{sme.name}</div>
                          <div className="text-xs text-slate-500">{sme.sector} · {sme.ownerName || 'Business owner'}</div>
                        </td>
                        <td className="min-w-[140px]">
                          <div className="flex items-center gap-2">
                            <span className="w-14 font-mono font-semibold" style={{ color: scoreColor(sme.healthScore) }}>{sme.healthScore}/100</span>
                            <div className="h-2 flex-1 bg-slate-200">
                              <div className="h-full" style={{ width: `${sme.healthScore}%`, backgroundColor: scoreColor(sme.healthScore) }} />
                            </div>
                          </div>
                        </td>
                        <td>
                          <StatusBadge
                            label={sme.healthScore >= 80 ? 'Pre-approved' : sme.healthScore >= 60 ? 'Medium risk' : 'High risk'}
                            tone={sme.healthScore >= 80 ? 'success' : sme.healthScore >= 60 ? 'warning' : 'danger'}
                            size="sm"
                            icon={null}
                          />
                        </td>
                        <td className="whitespace-nowrap text-right font-mono font-semibold">{formatRWF(sme.borrowingCapacity || 0)}</td>
                        <td className="text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSmeId(sme.id);
                            }}
                            className={`cell-btn cell-btn-sm ${isSelected ? 'cell-btn-success' : 'cell-btn-primary'}`}
                          >
                            <Eye /> {isSelected ? 'Selected' : 'Inspect'}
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

        {/* Decision hub */}
        <section className="cell-panel flex flex-col">
          <div className="cell-title">
            <h2>Underwriting & decision hub</h2>
          </div>
          {highlightedSme ? (
            <>
              <div className="border-b border-slate-300 bg-brand-soft px-4 py-3">
                <div className="truncate text-base font-bold text-brand-strong">{highlightedSme.name}</div>
                <div className="text-sm text-body">
                  {highlightedSme.sector} · Health{' '}
                  <strong className="font-mono" style={{ color: scoreColor(highlightedSme.healthScore) }}>{highlightedSme.healthScore}/100</strong>
                </div>
              </div>
              <dl className="cell-kv border-b border-slate-400">
                <div><dt>Borrowing capacity</dt><dd className="font-mono text-success">{formatRWF(highlightedSme.borrowingCapacity)}</dd></div>
                <div><dt>Operating balance</dt><dd className="font-mono">{formatRWF(highlightedSme.currentBalance)}</dd></div>
                <div><dt>Active debt</dt><dd className="font-mono text-danger">{formatRWF(highlightedSme.loanDetails?.outstandingAmount || 0)}</dd></div>
                <div><dt>Contact</dt><dd className="truncate">{highlightedSme.email || 'Registered contact'}</dd></div>
              </dl>
              <div className="mt-auto grid">
                <button type="button" onClick={handleApplications} className="cell-btn cell-btn-primary border-b border-white/40">
                  <Check /> Review financing applications
                </button>
                <button type="button" onClick={handleMonitor} className="cell-btn cell-btn-primary !shadow-none border-b border-slate-300">
                  <Eye /> Monitor financial health
                </button>
                <button
                  type="button"
                  onClick={handleAudit}
                  disabled={isRequestingAudit}
                  className="cell-btn cell-btn-warning !shadow-none disabled:opacity-60"
                >
                  <FileSearch /> {isRequestingAudit ? 'Requesting audit…' : 'Request verification audit'}
                </button>
              </div>
            </>
          ) : (
            <p className="p-6 text-center text-sm text-slate-500">Select an SME in the table to see its risk metrics and actions.</p>
          )}
        </section>
      </div>

      {/* ===== Sector chart ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Sector credit capacity & average health</h2>
          <small>{sectorChartData.length} sectors</small>
        </div>
        <div className="h-64 w-full p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sectorChartData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.line} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: colors.axis }} axisLine={{ stroke: colors.line }} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fontSize: 11, fill: colors.axis }} axisLine={{ stroke: colors.line }} tickLine={false} tickFormatter={(val: number) => (val >= 1000000 ? `${(val / 1000000).toFixed(1)}M` : val >= 1000 ? `${Math.round(val / 1000)}K` : String(val))} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: colors.axis }} axisLine={{ stroke: colors.line }} tickLine={false} domain={[0, 100]} />
              <Tooltip
                formatter={(value: any, name: string) => [
                  name === 'totalCapacity' ? formatRWF(Number(value)) : `${value}/100`,
                  name === 'totalCapacity' ? 'Total borrowing capacity' : 'Average health score'
                ]}
                contentStyle={{ borderRadius: 0, border: `1px solid ${colors.line}`, fontSize: 12 }}
              />
              <Legend />
              <Bar yAxisId="left" dataKey="totalCapacity" name="Total borrowing capacity (FRW)" fill={colors.brand} />
              <Bar yAxisId="right" dataKey="avgHealth" name="Avg health score" fill={colors.success} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
