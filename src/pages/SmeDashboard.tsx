import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import ThreeDotsLoader from '../assets/components/ui/ThreeDotsLoader';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LabelList,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Info,
  DollarSign,
  Activity,
  Warehouse,
  BadgeAlert,
  ArrowRight,
  RefreshCw,
  Plus,
  CalendarDays,
  Search,
  Package,
  X,
  ShoppingBag,
  Truck,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle,
  FileText,
  Briefcase,
  CreditCard,
  Sparkles
} from 'lucide-react';
import { StatusBadge } from '../assets/components/ui';
import { colors } from '../lib/tokens';
import BackToQuickActions from '../assets/components/BackToQuickActions';

export type SmeDashboardTab = 'executive' | 'cashflow' | 'inventory' | 'financing' | 'radar';

const formatCompactRWF = (value: number): string => {
  if (value === 0) return '0 FRW';
  const abs = Math.abs(value);
  if (abs >= 1000000) {
    const val = value / 1000000;
    return `${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)}M FRW`;
  }
  if (abs >= 1000) {
    return `${Math.round(value / 1000)}k FRW`;
  }
  return `${Math.round(value)} FRW`;
};

export default function SmeDashboard() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAskingCopilot, setIsAskingCopilot] = useState(false);

  const { activeSme, products, opportunities, refreshBusinessData } = useApp();

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshBusinessData();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleAskCopilot = () => {
    setIsAskingCopilot(true);
    setTimeout(() => {
      navigate('/ai-bot');
    }, 450);
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      navigate('/admin/users', { replace: true });
    } else if (user?.role === 'FINANCIAL_INSTITUTION') {
      navigate('/banker', { replace: true });
    }
  }, [user, navigate]);

  const [activeTab, setActiveTab] = useState<SmeDashboardTab>('executive');
  const [inventorySearch, setInventorySearch] = useState('');

  // Monthly figures come from the business's own ledger (sales, purchases, cash in/out).
  const monthlyData = activeSme.monthlyData || [];
  const hasMonthlyData = monthlyData.length > 0;

  // Inventory items
  const inventoryList = useMemo(() => {
    if (products && products.length > 0) {
      return products.map(p => ({
        id: p.id,
        name: p.name,
        stockLevel: p.stockQuantity,
        unit: p.unit || 'pcs',
        status: p.status || (p.stockQuantity <= 0 ? 'Out of Stock' : p.stockQuantity <= (p.reorderLevel || 0) ? 'Low Stock' : 'In Stock'),
        reorderPoint: p.reorderLevel || 0,
        unitPrice: p.unitPrice,
        costPrice: p.costPrice || p.unitPrice,
        category: p.category || 'General'
      }));
    }
    return activeSme.inventoryItems || [];
  }, [products, activeSme.inventoryItems]);

  const filteredInventory = useMemo(() => {
    if (!inventorySearch.trim()) return inventoryList;
    const q = inventorySearch.toLowerCase();
    return inventoryList.filter(i =>
      i.name.toLowerCase().includes(q) ||
      (i.category && i.category.toLowerCase().includes(q))
    );
  }, [inventoryList, inventorySearch]);

  const totalInventoryValue = useMemo(() => {
    return inventoryList.reduce((sum, item) => sum + (Number(item.costPrice || item.unitPrice || 0) * Number(item.stockLevel || 0)), 0);
  }, [inventoryList]);

  const lowStockCount = useMemo(() => {
    return inventoryList.filter(i => i.status === 'Low Stock' || i.status === 'Out of Stock').length;
  }, [inventoryList]);

  // Calculate totals
  const currentMonth = monthlyData[monthlyData.length - 1] || { revenue: 0, expenses: 0, inflow: 0, outflow: 0 };
  const previousMonth = monthlyData[monthlyData.length - 2] || { revenue: 0, expenses: 0, inflow: 0, outflow: 0 };
  const revenueGrowth = previousMonth.revenue > 0 ? Math.round(((currentMonth.revenue - previousMonth.revenue) / previousMonth.revenue) * 100) : 0;
  const netMonthlyProfit = currentMonth.revenue - currentMonth.expenses;
  const netMargin = currentMonth.revenue > 0 ? Math.round((netMonthlyProfit / currentMonth.revenue) * 100) : 0;

  const tabsConfig = [
    { id: 'executive' as SmeDashboardTab, label: 'Executive Cockpit', icon: <Activity className="w-4 h-4" />, count: activeSme.healthScore, color: 'text-emerald-600' },
    { id: 'cashflow' as SmeDashboardTab, label: 'Cashflow & Runway', icon: <TrendingUp className="w-4 h-4" />, count: monthlyData.length, color: 'text-brand' },
    { id: 'inventory' as SmeDashboardTab, label: 'Stock & Catalog Health', icon: <Warehouse className="w-4 h-4" />, count: inventoryList.length, color: 'text-teal-600' },
    { id: 'financing' as SmeDashboardTab, label: 'Financing Capacity', icon: <Briefcase className="w-4 h-4" />, count: opportunities.length, color: 'text-purple-600' },
    { id: 'radar' as SmeDashboardTab, label: 'Risk Surveillance', icon: <AlertTriangle className="w-4 h-4" />, count: activeSme.riskAlerts?.length || 0, color: 'text-amber-600' }
  ];

  if (isAuthLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 bg-white border border-slate-300 rounded-xl m-6">
        <ThreeDotsLoader
          size="lg"
          text="Syncing SME Financial Operations & Runway Intelligence..."
          textPosition="bottom"
        />
      </div>
    );
  }

  const healthTone = activeSme.healthScore >= 80 ? 'text-success' : activeSme.healthScore >= 60 ? 'text-warning' : 'text-danger';

  return (
    <div className="space-y-5 pb-12">
      {/* ===== Title bar + quick actions ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong xl:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <Activity className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">Business dashboard</h1>
            <p className="truncate text-sm text-white/80">
              {activeSme.name}{activeSme.businessType ? ` · ${activeSme.businessType}` : ''}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-3 bg-brand-strong sm:grid-cols-5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="cell-btn cell-btn-white border-l border-t border-white/40 sm:border-t-0 disabled:opacity-60"
          >
            <RefreshCw className={isRefreshing ? 'animate-spin' : ''} /> Refresh
          </button>
          <button type="button" onClick={() => navigate('/activities?tab=sales')} className="cell-btn cell-btn-success border-l border-t border-white/40 sm:border-t-0">
            <ShoppingBag /> New sale
          </button>
          <button type="button" onClick={() => navigate('/activities?tab=purchases')} className="cell-btn cell-btn-warning border-l border-t border-white/40 sm:border-t-0">
            <Truck /> Restock
          </button>
          <button type="button" onClick={() => navigate('/reports')} className="cell-btn cell-btn-primary border-l border-t border-white/40 sm:border-t-0">
            <FileText /> Reports
          </button>
          <button type="button" onClick={() => navigate('/repayments')} className="cell-btn cell-btn-dark border-l border-t border-white/40 sm:border-t-0">
            <CreditCard /> Loans
          </button>
        </div>
      </div>

      {/* ===== KPIs ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>This month</h2>
          <small>{hasMonthlyData ? `${currentMonth.month} · compared with the previous month` : 'No transactions recorded yet'}</small>
        </div>
        <div className="cell-stats">
          <div>
            <div className="stat-head"><DollarSign className="h-4 w-4" /> Revenue</div>
            <div className="stat-value !text-lg text-success xl:!text-2xl 2xl:!text-3xl">{formatRWF(currentMonth.revenue)}</div>
            <div className="stat-hint">
              <span className={`font-semibold ${revenueGrowth >= 0 ? 'text-success' : 'text-danger'}`}>
                {revenueGrowth >= 0 ? `+${revenueGrowth}%` : `${revenueGrowth}%`}
              </span>{' '}
              vs previous month
            </div>
          </div>
          <div>
            <div className="stat-head"><CreditCard className="h-4 w-4" /> Cash available</div>
            <div className="stat-value !text-lg text-brand xl:!text-2xl 2xl:!text-3xl">{formatRWF(activeSme.currentBalance)}</div>
            <div className="stat-hint">Bank and mobile money</div>
          </div>
          <div>
            <div className="stat-head"><ShieldCheck className="h-4 w-4" /> Health score</div>
            <div className={`stat-value ${healthTone}`}>{activeSme.healthScore}/100</div>
            <div className="stat-hint">Borrowing room {formatRWF(activeSme.borrowingCapacity)}</div>
          </div>
          <div>
            <div className="stat-head"><Warehouse className="h-4 w-4" /> Stock value</div>
            <div className="stat-value !text-lg xl:!text-2xl 2xl:!text-3xl">{formatRWF(totalInventoryValue)}</div>
            <div className="stat-hint">
              {inventoryList.length} items
              {lowStockCount > 0 && <span className="font-semibold text-warning"> · {lowStockCount} low</span>}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-slate-300 text-sm sm:grid-cols-4">
          {[
            { k: 'Expenses', v: formatRWF(currentMonth.expenses) },
            { k: 'Net profit', v: formatRWF(netMonthlyProfit), tone: netMonthlyProfit >= 0 ? 'text-success' : 'text-danger' },
            { k: 'Net margin', v: `${netMargin}%`, tone: netMargin >= 0 ? 'text-success' : 'text-danger' },
            { k: 'Cash in / out', v: `${formatCompactRWF(currentMonth.inflow)} / ${formatCompactRWF(currentMonth.outflow)}` },
          ].map((row) => (
            <div key={row.k} className="flex items-center justify-between gap-2 border-r border-slate-300 px-4 py-2.5 last:border-r-0">
              <span className="font-medium text-slate-600">{row.k}</span>
              <span className={`font-mono font-semibold ${row.tone || 'text-ink'}`}>{row.v}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ===== Performance chart ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2 className="flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Monthly performance (FRW)</h2>
          <small>Revenue · expenses · cash in</small>
        </div>
        {!hasMonthlyData ? (
          <div className="flex h-72 flex-col items-center justify-center gap-3 p-6 text-center text-sm text-slate-500">
            <p>No monthly figures yet. Record sales, purchases and expenses in Business Activities and they will appear here.</p>
            <button type="button" onClick={() => navigate('/activities?tab=sales')} className="cell-btn cell-btn-primary cell-btn-sm">
              <ShoppingBag /> Record a sale
            </button>
          </div>
        ) : (
        <div className="h-72 w-full p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.line} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: colors.axis }} axisLine={{ stroke: colors.line }} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: colors.axis }}
                axisLine={{ stroke: colors.line }}
                tickLine={false}
                tickFormatter={(val: number) => (val >= 1000000 ? `${(val / 1000000).toFixed(1)}M` : val >= 1000 ? `${Math.round(val / 1000)}K` : String(val))}
              />
              <Tooltip formatter={(val: any) => formatRWF(Number(val))} contentStyle={{ borderRadius: 0, border: `1px solid ${colors.line}`, fontSize: 12 }} />
              <Legend />
              <Bar dataKey="revenue" name="Revenue" fill={colors.brand} />
              <Bar dataKey="expenses" name="Expenses" fill={colors.muted} />
              <Bar dataKey="inflow" name="Cash in" fill={colors.success} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        )}
      </section>

      {/* ===== Stock + risk ===== */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="cell-panel xl:col-span-2">
          <div className="cell-title">
            <h2 className="flex items-center gap-2"><Package className="h-4 w-4" /> Stock levels</h2>
            <button type="button" onClick={() => navigate('/activities?tab=purchases')} className="cell-btn cell-btn-warning cell-btn-sm">
              <Plus /> Restock
            </button>
          </div>
          <div className="cell-toolbar">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search stock items…"
                value={inventorySearch}
                onChange={(e) => setInventorySearch(e.target.value)}
                className="w-full pl-9 pr-3"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="cell-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="text-right">In stock</th>
                  <th className="text-right">Unit price</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {isRefreshing ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center">
                      <ThreeDotsLoader size="md" text="Refreshing stock…" textPosition="bottom" centered />
                    </td>
                  </tr>
                ) : filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No stock items yet. Add products from Business Activities.
                    </td>
                  </tr>
                ) : (
                  filteredInventory.slice(0, 8).map((item) => (
                    <tr key={item.id}>
                      <td className="font-semibold">{item.name}</td>
                      <td className="text-slate-600">{item.category || 'General'}</td>
                      <td className="whitespace-nowrap text-right font-mono font-semibold">{item.stockLevel} {item.unit}</td>
                      <td className="whitespace-nowrap text-right font-mono">{formatRWF(item.unitPrice || 0)}</td>
                      <td>
                        <StatusBadge
                          label={item.status || 'In Stock'}
                          tone={item.status === 'Low Stock' ? 'warning' : item.status === 'Out of Stock' ? 'danger' : 'success'}
                          size="sm"
                          icon={null}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="cell-panel flex flex-col">
          <div className="cell-title">
            <h2 className="flex items-center gap-2"><BadgeAlert className="h-4 w-4" /> Warnings & readiness</h2>
          </div>
          <div className="flex-1">
            {(activeSme.riskAlerts || []).length > 0 ? (
              activeSme.riskAlerts.slice(0, 4).map((alert, idx) => {
                const tone =
                  alert.type === 'danger'
                    ? 'border-l-danger bg-danger-soft text-danger-ink'
                    : alert.type === 'warning'
                    ? 'border-l-warning bg-warning-soft text-warning-ink'
                    : 'border-l-info bg-info-soft text-info-ink';
                return (
                  <div key={alert.id || idx} className={`border-b border-l-4 border-slate-200 px-4 py-3 text-sm ${tone}`}>
                    <div className="mb-0.5 flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      {alert.type === 'danger' ? 'High risk' : alert.type === 'warning' ? 'Warning' : 'Insight'}
                    </div>
                    <p className="leading-relaxed">{alert.text}</p>
                  </div>
                );
              })
            ) : hasMonthlyData ? (
              <div className="flex items-center gap-2 border-l-4 border-l-success bg-success-soft px-4 py-3 text-sm font-medium text-success-ink">
                <CheckCircle className="h-4 w-4 shrink-0" />
                No warnings from your recorded figures.
              </div>
            ) : (
              <p className="px-4 py-3 text-sm text-slate-500">Warnings appear once you record transactions.</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleAskCopilot}
            disabled={isAskingCopilot}
            className="cell-btn cell-btn-primary w-full border-t border-slate-400 disabled:opacity-60"
          >
            <Sparkles /> {isAskingCopilot ? 'Opening Copilot…' : 'Ask Elevata Copilot'}
          </button>
        </section>
      </div>
    </div>
  );
}
