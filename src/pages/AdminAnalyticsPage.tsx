import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Activity,
  Building2,
  Landmark,
  Target,
  FileText,
  RefreshCw,
  Search,
  Medal,
  Banknote,
  NotebookPen,
  AlertCircle,
  TrendingUp
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../lib/api';
import { StatusBadge } from '../assets/components/ui';
import BackToQuickActions from '../assets/components/BackToQuickActions';

interface SmeRow {
  rank: number;
  businessId: string;
  businessName: string;
  ownerName: string;
  businessType: string;
  district: string;
  isApproved: boolean;
  sales: number;
  ledgerEntries: number;
  stockIntakes: number;
  products: number;
  projects: number;
  applications: number;
  activeDays: number;
  totalRecords: number;
  salesValue: number;
  lastActivityAt: string | null;
  score: number;
  tier: 'Champion' | 'Active' | 'Occasional' | 'Dormant';
}

interface FiRow {
  rank: number;
  userId: string;
  institutionName: string;
  category: string;
  opportunitiesPublished: number;
  activeOpportunities: number;
  opportunityViews: number;
  applicationsReceived: number;
  decided: number;
  approved: number;
  rejected: number;
  pending: number;
  amountRequested: number;
  amountApproved: number;
  approvalRate: number;
  responseRate: number;
  avgDecisionDays: number | null;
  score: number;
}

interface OpportunityRow {
  id: string;
  title: string;
  institution: string;
  category: string;
  status: string;
  views: number;
  saved: number;
  applications: number;
  createdAt: string;
}

interface ApplicationRow {
  id: string;
  businessName: string;
  opportunityTitle: string;
  category: string | null;
  institution: string | null;
  status: string;
  requestedAmount: number;
  submittedAt: string;
}

interface AnalyticsData {
  period: { days: number; since: string | null };
  overview: {
    totalSmes: number;
    totalInstitutions: number;
    activeSmes: number;
    dormantSmes: number;
    recordsCreated: number;
    salesRecorded: number;
    opportunitiesCreated: number;
    applicationsSubmitted: number;
    amountRequested: number;
    amountApproved: number;
  };
  smeRanking: SmeRow[];
  fiRanking: FiRow[];
  opportunities: { byCategory: Record<string, number>; list: OpportunityRow[] };
  applications: { byStatus: Record<string, number>; list: ApplicationRow[] };
  trend: { date: string; records: number; applications: number; opportunities: number }[];
  weights: Record<string, number>;
}

type TabId = 'smes' | 'institutions' | 'opportunities' | 'applications';

const PERIODS = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
  { days: 365, label: 'Last 12 months' },
  { days: 0, label: 'All time' }
];

const TIER_TONE = {
  Champion: 'success',
  Active: 'brand',
  Occasional: 'warning',
  Dormant: 'neutral'
} as const;

const money = (n: number) => `RWF ${Math.round(n || 0).toLocaleString()}`;
const shortDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) : 'Never';

function RankCell({ rank }: { rank: number }) {
  const medal = rank === 1 ? 'text-amber-500' : rank === 2 ? 'text-slate-400' : rank === 3 ? 'text-orange-700' : '';
  return (
    <span className="inline-flex items-center gap-1.5 font-mono font-semibold">
      {medal ? <Medal className={`h-4 w-4 ${medal}`} /> : <span className="inline-block w-4" />}
      {rank}
    </span>
  );
}

function EmptyRow({ cols, text }: { cols: number; text: string }) {
  return (
    <tr>
      <td colSpan={cols} className="py-10 text-center text-sm font-semibold text-slate-500">
        {text}
      </td>
    </tr>
  );
}

export default function AdminAnalyticsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('smes');
  const [search, setSearch] = useState('');

  const load = async (period = days) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest(`/admin/analytics?days=${period}`);
      if (res?.success) setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const q = search.trim().toLowerCase();
  const matches = (...fields: (string | null | undefined)[]) =>
    !q || fields.some((f) => (f || '').toLowerCase().includes(q));

  const smes = useMemo(
    () => (data?.smeRanking || []).filter((r) => matches(r.businessName, r.ownerName, r.businessType, r.district, r.tier)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, q]
  );
  const fis = useMemo(
    () => (data?.fiRanking || []).filter((r) => matches(r.institutionName, r.category)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, q]
  );
  const opps = useMemo(
    () => (data?.opportunities.list || []).filter((r) => matches(r.title, r.institution, r.category, r.status)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, q]
  );
  const apps = useMemo(
    () =>
      (data?.applications.list || []).filter((r) =>
        matches(r.businessName, r.opportunityTitle, r.institution, r.status, r.category)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, q]
  );

  const ov = data?.overview;
  const periodLabel = PERIODS.find((p) => p.days === days)?.label || '';

  const tabs: { id: TabId; label: string; icon: ReactNode }[] = [
    { id: 'smes', label: `SME usage ranking (${data?.smeRanking.length ?? 0})`, icon: <Building2 /> },
    { id: 'institutions', label: `Financial institutions (${data?.fiRanking.length ?? 0})`, icon: <Landmark /> },
    { id: 'opportunities', label: `Opportunities created (${data?.opportunities.list.length ?? 0})`, icon: <Target /> },
    { id: 'applications', label: `Loans applied (${data?.applications.list.length ?? 0})`, icon: <FileText /> }
  ];

  return (
    <div className="space-y-5 pb-12">
      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <Activity className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">System usage & rankings</h1>
            <p className="text-sm text-white/80">
              How SMEs use Elevata, opportunities created, loans applied and how financial institutions perform.
            </p>
          </div>
        </div>
        <div className="flex items-stretch bg-brand-strong">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="border-0 border-l border-white/40 bg-white px-3 text-sm font-semibold text-brand-strong"
            aria-label="Period"
          >
            {PERIODS.map((p) => (
              <option key={p.days} value={p.days}>
                {p.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => load()}
            disabled={loading}
            className="cell-btn cell-btn-white flex-1 border-l border-white/40 disabled:opacity-60"
          >
            <RefreshCw className={loading ? 'animate-spin' : ''} /> {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="cell-panel flex items-center gap-2 !border-danger bg-danger-soft px-4 py-3 text-sm font-semibold text-danger-ink">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      {/* ===== Overview ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Platform overview</h2>
          <small>{periodLabel}</small>
        </div>
        <div className="cell-stats">
          <div>
            <div className="stat-head"><Building2 className="h-4 w-4" /> Active SMEs</div>
            <div className="stat-value text-brand">{ov ? ov.activeSmes : '–'}</div>
            <div className="stat-hint">{ov ? `of ${ov.totalSmes} registered · ${ov.dormantSmes} dormant` : ' '}</div>
          </div>
          <div>
            <div className="stat-head"><NotebookPen className="h-4 w-4" /> Business records</div>
            <div className="stat-value">{ov ? ov.recordsCreated : '–'}</div>
            <div className="stat-hint">{ov ? `${ov.salesRecorded} sales recorded` : ' '}</div>
          </div>
          <div>
            <div className="stat-head"><Target className="h-4 w-4" /> Opportunities</div>
            <div className="stat-value">{ov ? ov.opportunitiesCreated : '–'}</div>
            <div className="stat-hint">Created in period</div>
          </div>
          <div>
            <div className="stat-head"><FileText className="h-4 w-4" /> Loans applied</div>
            <div className="stat-value">{ov ? ov.applicationsSubmitted : '–'}</div>
            <div className="stat-hint">{ov ? `${ov.totalInstitutions} institutions on platform` : ' '}</div>
          </div>
        </div>
        <div className="cell-stats cell-stats-compact lg:!grid-cols-2">
          <div>
            <div className="stat-head"><Banknote className="h-4 w-4" /> Amount requested</div>
            <div className="stat-value">{ov ? money(ov.amountRequested) : '–'}</div>
          </div>
          <div>
            <div className="stat-head"><Banknote className="h-4 w-4" /> Amount approved</div>
            <div className="stat-value text-success">{ov ? money(ov.amountApproved) : '–'}</div>
          </div>
        </div>
      </section>

      {/* ===== Activity trend ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Daily activity</h2>
          <small>Records, opportunities and applications per day</small>
        </div>
        <div className="h-64 p-3">
          {data && data.trend.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => d.slice(5)} minTickGap={16} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="records" name="Business records" stackId="a" fill="#2998d6" />
                <Bar dataKey="opportunities" name="Opportunities" stackId="a" fill="#d97706" />
                <Bar dataKey="applications" name="Loan applications" stackId="a" fill="#059669" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm font-semibold text-slate-500">
              {loading ? 'Loading…' : 'No activity in this period'}
            </div>
          )}
        </div>
      </section>

      {/* ===== Detail tabs ===== */}
      <section className="cell-panel">
        <div className="cell-tabs" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="cell-toolbar">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, sector, district, institution or status…"
              className="w-full pl-9"
            />
          </div>
        </div>

        {tab === 'smes' && (
          <>
            <div className="cell-body border-b border-slate-200 text-sm text-slate-600">
              <TrendingUp className="mr-1 inline h-4 w-4 text-brand" />
              Score = sales x{data?.weights.sales ?? 3} + ledger entries x{data?.weights.ledgerEntries ?? 2} + stock
              intakes x{data?.weights.stockIntakes ?? 2} + products x{data?.weights.products ?? 1} + projects x
              {data?.weights.projects ?? 3} + loan applications x{data?.weights.applications ?? 5} + active days x
              {data?.weights.activeDays ?? 4}.
            </div>
            <div className="overflow-x-auto">
              <table className="cell-table min-w-[1100px]">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Business</th>
                    <th>Sector / district</th>
                    <th className="text-right">Sales</th>
                    <th className="text-right">Ledger</th>
                    <th className="text-right">Stock in</th>
                    <th className="text-right">Products</th>
                    <th className="text-right">Projects</th>
                    <th className="text-right">Loans</th>
                    <th className="text-right">Active days</th>
                    <th className="text-right">Sales value</th>
                    <th>Last activity</th>
                    <th className="text-right">Score</th>
                    <th>Level</th>
                  </tr>
                </thead>
                <tbody>
                  {smes.length === 0 ? (
                    <EmptyRow cols={14} text={loading ? 'Loading…' : 'No SMEs match'} />
                  ) : (
                    smes.map((r) => (
                      <tr key={r.businessId}>
                        <td><RankCell rank={r.rank} /></td>
                        <td>
                          <div className="font-semibold">{r.businessName}</div>
                          <div className="text-xs text-slate-500">{r.ownerName}</div>
                        </td>
                        <td>
                          <div>{r.businessType}</div>
                          <div className="text-xs text-slate-500">{r.district}</div>
                        </td>
                        <td className="text-right font-mono">{r.sales}</td>
                        <td className="text-right font-mono">{r.ledgerEntries}</td>
                        <td className="text-right font-mono">{r.stockIntakes}</td>
                        <td className="text-right font-mono">{r.products}</td>
                        <td className="text-right font-mono">{r.projects}</td>
                        <td className="text-right font-mono">{r.applications}</td>
                        <td className="text-right font-mono">{r.activeDays}</td>
                        <td className="whitespace-nowrap text-right font-mono">{money(r.salesValue)}</td>
                        <td className="whitespace-nowrap">{shortDate(r.lastActivityAt)}</td>
                        <td className="text-right font-mono font-bold text-brand-strong">{r.score}</td>
                        <td><StatusBadge status={r.tier} tone={TIER_TONE[r.tier]} icon={null} size="sm" /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'institutions' && (
          <>
            <div className="cell-body border-b border-slate-200 text-sm text-slate-600">
              <TrendingUp className="mr-1 inline h-4 w-4 text-brand" />
              Ranked on opportunities published, applications received, loans approved, share of applications decided
              (response rate) and approval rate.
            </div>
            <div className="overflow-x-auto">
              <table className="cell-table min-w-[1100px]">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Institution</th>
                    <th className="text-right">Opportunities</th>
                    <th className="text-right">Views</th>
                    <th className="text-right">Applications</th>
                    <th className="text-right">Approved</th>
                    <th className="text-right">Rejected</th>
                    <th className="text-right">Pending</th>
                    <th className="text-right">Response rate</th>
                    <th className="text-right">Approval rate</th>
                    <th className="text-right">Avg. decision</th>
                    <th className="text-right">Amount approved</th>
                    <th className="text-right">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {fis.length === 0 ? (
                    <EmptyRow cols={13} text={loading ? 'Loading…' : 'No institutions match'} />
                  ) : (
                    fis.map((r) => (
                      <tr key={r.userId}>
                        <td><RankCell rank={r.rank} /></td>
                        <td>
                          <div className="font-semibold">{r.institutionName}</div>
                          <div className="text-xs text-slate-500">{r.category}</div>
                        </td>
                        <td className="text-right font-mono">
                          {r.opportunitiesPublished}
                          <span className="text-xs text-slate-500"> ({r.activeOpportunities} active)</span>
                        </td>
                        <td className="text-right font-mono">{r.opportunityViews}</td>
                        <td className="text-right font-mono">{r.applicationsReceived}</td>
                        <td className="text-right font-mono text-success">{r.approved}</td>
                        <td className="text-right font-mono text-danger">{r.rejected}</td>
                        <td className="text-right font-mono text-warning">{r.pending}</td>
                        <td className="text-right font-mono">{r.responseRate}%</td>
                        <td className="text-right font-mono">{r.approvalRate}%</td>
                        <td className="whitespace-nowrap text-right font-mono">
                          {r.avgDecisionDays === null ? '–' : `${r.avgDecisionDays} d`}
                        </td>
                        <td className="whitespace-nowrap text-right font-mono">{money(r.amountApproved)}</td>
                        <td className="text-right font-mono font-bold text-brand-strong">{r.score}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'opportunities' && (
          <>
            {data && Object.keys(data.opportunities.byCategory).length > 0 && (
              <div className="flex flex-wrap gap-2 border-b border-slate-200 px-4 py-3">
                {Object.entries(data.opportunities.byCategory).map(([cat, n]) => (
                  <span key={cat} className="cell-chip">
                    {cat}: {n}
                  </span>
                ))}
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="cell-table min-w-[900px]">
                <thead>
                  <tr>
                    <th>Opportunity</th>
                    <th>Institution</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th className="text-right">Views</th>
                    <th className="text-right">Saved</th>
                    <th className="text-right">Applications</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {opps.length === 0 ? (
                    <EmptyRow cols={8} text={loading ? 'Loading…' : 'No opportunities created in this period'} />
                  ) : (
                    opps.map((r) => (
                      <tr key={r.id}>
                        <td className="font-semibold">{r.title}</td>
                        <td>{r.institution}</td>
                        <td>{r.category}</td>
                        <td><StatusBadge status={r.status} size="sm" /></td>
                        <td className="text-right font-mono">{r.views}</td>
                        <td className="text-right font-mono">{r.saved}</td>
                        <td className="text-right font-mono">{r.applications}</td>
                        <td className="whitespace-nowrap">{shortDate(r.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'applications' && (
          <>
            {data && Object.keys(data.applications.byStatus).length > 0 && (
              <div className="flex flex-wrap gap-2 border-b border-slate-200 px-4 py-3">
                {Object.entries(data.applications.byStatus).map(([status, n]) => (
                  <StatusBadge key={status} status={status} label={`${status}: ${n}`} size="sm" />
                ))}
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="cell-table min-w-[900px]">
                <thead>
                  <tr>
                    <th>Business</th>
                    <th>Opportunity</th>
                    <th>Institution</th>
                    <th className="text-right">Requested</th>
                    <th>Status</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {apps.length === 0 ? (
                    <EmptyRow cols={6} text={loading ? 'Loading…' : 'No loan applications in this period'} />
                  ) : (
                    apps.map((r) => (
                      <tr key={r.id}>
                        <td className="font-semibold">{r.businessName}</td>
                        <td>
                          <div>{r.opportunityTitle}</div>
                          {r.category && <div className="text-xs text-slate-500">{r.category}</div>}
                        </td>
                        <td>{r.institution || '–'}</td>
                        <td className="whitespace-nowrap text-right font-mono">{money(r.requestedAmount)}</td>
                        <td><StatusBadge status={r.status} size="sm" /></td>
                        <td className="whitespace-nowrap">{shortDate(r.submittedAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
