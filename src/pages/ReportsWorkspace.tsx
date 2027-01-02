import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Download,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  BarChart3,
  ShoppingBag,
  Truck,
  ArrowDownLeft,
  ListChecks,
  Search,
  AlertCircle,
  ArrowDownUp,
  Gauge,
  HardHat
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import * as XLSX from 'xlsx';
import { buildFormalReport, formalDate, money, type ReportTable } from '../lib/formalReport';
import { useApp } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import { toLocalInputDate, type CashFlowClass, type PnlClass } from '../lib/ledgerClassification';
import { buildLedger, costOfSales, safeDate, type LedgerRow, type RowType } from '../lib/ledger';
import { extraCostsByPurchase, purchaseUnitCosts } from '../lib/purchaseCosts';
import { costOfSalesLabel, useBusinessTemplate, type CategoryTemplate } from '../lib/categoryTemplate';
import { colors } from '../lib/tokens';
import { ASSET_EARNING_MODELS, assetPerformance } from '../lib/assets';
import { maintenanceByEquipment, nextServiceDue } from '../lib/maintenance';
import { projectReport } from '../lib/projects';
import { Link } from 'react-router-dom';
import BackToQuickActions from '../assets/components/BackToQuickActions';

type Period = 'day' | 'week' | 'month' | 'quarter' | 'year';
export type ReportTab = 'pnl' | 'cashflow' | 'sales_journal' | 'purchases_cogs' | 'assets' | 'projects' | 'activity_log';
type PaymentFilter = 'all' | 'settled' | 'unsettled';

const TYPE_BADGE: Record<RowType, string> = {
  Sale: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Purchase: 'bg-brand-soft text-brand-strong border-brand-line',
  'Cash In': 'bg-teal-50 text-teal-700 border-teal-200',
  'Cash Out': 'bg-amber-50 text-amber-700 border-amber-200',
  Expense: 'bg-amber-50 text-amber-700 border-amber-200',
  Activity: 'bg-purple-50 text-purple-700 border-purple-200'
};

const PNL_LABEL: Record<PnlClass, string> = {
  revenue: 'Revenue',
  other_income: 'Other income',
  cogs: 'Cost of sales',
  opex: 'Operating expense',
  none: 'Not in P&L'
};

const CASHFLOW_LABEL: Record<CashFlowClass, string> = {
  operating: 'Operating',
  investing: 'Investing',
  financing: 'Financing'
};

const periodStart = (period: Period) => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  if (period === 'week') date.setDate(date.getDate() - 6);
  if (period === 'month') date.setDate(1);
  if (period === 'quarter') date.setMonth(Math.floor(date.getMonth() / 3) * 3, 1);
  if (period === 'year') date.setMonth(0, 1);
  return date;
};

/** Monday of the week containing `date`, as YYYY-MM-DD. */
const weekKey = (date: Date) => {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
};

type Totals = {
  revenue: number;
  cogs: number;
  grossProfit: number;
  opex: number;
  netProfit: number;
  receivables: number;
  salesCount: number;
};

const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : null);
const perUnit = (amount: number, units: number) => (units > 0 ? formatRWF(Math.round(amount / units)) : null);

/** Registered-asset figures for the period (from lib/assets.ts). */
type AssetStats = { count: number; avgUtilisation: number | null };

/** Computes the template's KPI list for the selected period. Missing inputs show a hint instead of a number. */
const computeHighlights = (template: CategoryTemplate, t: Totals, operational: Record<string, unknown>, assets: AssetStats, cosLabel: string) => {
  const details = (operational.sectorDetails || {}) as Record<string, unknown>;
  const employees = Number(operational.totalEmployees || 0) || Number(operational.fullTimeEmployees || 0) + Number(operational.partTimeEmployees || 0);
  return template.kpis.map((kpi) => {
    let value: string | null = null;
    let hint: string | undefined;
    switch (kpi.formula) {
      case 'gross_margin':
        value = pct(t.grossProfit, t.revenue);
        break;
      case 'net_margin':
        value = pct(t.netProfit, t.revenue);
        break;
      case 'cogs_ratio':
        value = pct(t.cogs, t.revenue);
        hint = `${cosLabel} ÷ revenue`;
        break;
      case 'revenue_per_asset': {
        const units = assets.count || Number(details[kpi.field || ''] || 0);
        value = perUnit(t.revenue, units);
        if (!units) hint = 'Register your assets in Business Profile → Machinery & Equipment';
        else if (assets.count) hint = `${assets.count} registered asset${assets.count === 1 ? '' : 's'}`;
        break;
      }
      case 'asset_utilisation':
        value = assets.avgUtilisation === null ? null : `${assets.avgUtilisation}%`;
        hint = assets.count
          ? 'Average share of days each asset was rented or used'
          : 'Register your assets and link sales to them';
        break;
      case 'expense_ratio':
        value = pct(t.opex, t.revenue);
        break;
      case 'receivables_ratio':
        value = pct(t.receivables, t.revenue);
        hint = t.receivables > 0 ? `${formatRWF(t.receivables)} still to collect` : undefined;
        break;
      case 'average_sale':
        value = t.salesCount > 0 ? formatRWF(Math.round(t.revenue / t.salesCount)) : null;
        break;
      case 'revenue_per_employee':
        value = perUnit(t.revenue, employees);
        if (!employees) hint = 'Add your staff numbers in Business Profile → Workforce';
        break;
      case 'revenue_per_unit': {
        const units = Number(details[kpi.field || ''] || 0);
        value = perUnit(t.revenue, units);
        if (!units) {
          const field = template.profileFields.find((f) => f.key === kpi.field);
          hint = `Add "${field?.label || kpi.field}" in Business Profile`;
        }
        break;
      }
    }
    if (value === null && !hint && t.revenue <= 0) hint = 'No revenue in this period';
    return { key: kpi.key, label: kpi.label, value, hint };
  });
};

const signed = (row: LedgerRow) => (row.direction === 'in' ? row.amount : row.direction === 'out' ? -row.amount : 0);

/** Detailed financial reports (profit, cash flow, journals). Not routed: /reports shows OverallReport. */
export default function ReportsWorkspace() {
  const { activeSme, products } = useApp();
  const { template } = useBusinessTemplate(activeSme.businessType, activeSme.businessSubType);
  const [activeTab, setActiveTab] = useState<ReportTab>('pnl');
  const [period, setPeriod] = useState<Period>('month');
  const [from, setFrom] = useState(toLocalInputDate(periodStart('month')));
  const [to, setTo] = useState(toLocalInputDate(new Date()));
  const [exportOpen, setExportOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | RowType>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all');
  // Entries list order: newest first by default (the ledger is built newest first).
  const [entryOrder, setEntryOrder] = useState<'newest' | 'oldest'>('newest');

  // Unified ledger: every money movement, classified (shared with the balance sheet).
  const ledger = useMemo<LedgerRow[]>(
    () => buildLedger(activeSme, products, { tracksStock: template.tracksStock }),
    [activeSme, products, template.tracksStock]
  );
  const cosLabel = costOfSalesLabel(template);

  const filteredByDate = useMemo(() => {
    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T23:59:59.999`);
    return ledger.filter((row) => row.date >= start && row.date <= end);
  }, [ledger, from, to]);

  // What each registered asset (vehicle, machine, property) earned and cost in the period.
  const assetReport = useMemo(
    () => assetPerformance(activeSme, new Date(`${from}T00:00:00`), new Date(`${to}T23:59:59.999`)),
    [activeSme, from, to]
  );
  const serviceHistory = useMemo(() => maintenanceByEquipment(activeSme), [activeSme]);
  const assetLinkedKeys = useMemo(() => {
    const keys = new Set<string>();
    assetReport.assets.forEach((a) => {
      a.saleIds.forEach((id) => keys.add(`sale-${id}`));
      a.cashOutIds.forEach((id) => {
        keys.add(`cashout-${id}`);
        keys.add(`cashout-${id}-exp`);
      });
    });
    return keys;
  }, [assetReport]);
  const showAssetsTab = assetReport.assets.length > 0 || ASSET_EARNING_MODELS.has(template.revenueModel);

  // Project profitability (lifetime to date, not limited to the period).
  const projects = useMemo(() => projectReport(activeSme), [activeSme]);
  const projectKeys = useMemo(() => {
    const keys = new Set<string>();
    projects.forEach((p) => {
      p.saleIds.forEach((id) => keys.add(`sale-${id}`));
      p.purchaseIds.forEach((id) => keys.add(`purchase-${id}`));
      p.cashOutIds.forEach((id) => {
        keys.add(`cashout-${id}`);
        keys.add(`cashout-${id}-exp`);
      });
    });
    return keys;
  }, [projects]);
  const projectTotals = useMemo(
    () =>
      projects.reduce(
        (t, p) => ({
          invoiced: t.invoiced + p.invoiced,
          materials: t.materials + p.materials,
          otherCosts: t.otherCosts + p.otherCosts,
          profit: t.profit + p.profit,
          outstanding: t.outstanding + p.outstanding,
          retentionHeld: t.retentionHeld + p.retentionHeld
        }),
        { invoiced: 0, materials: 0, otherCosts: 0, profit: 0, outstanding: 0, retentionHeld: 0 }
      ),
    [projects]
  );
  const showProjectsTab = projects.length > 0 || template.revenueModel === 'project';

  const tabRows = (tab: ReportTab, rows: LedgerRow[]) => {
    if (tab === 'pnl') return rows.filter((r) => r.pnl !== 'none' || r.type === 'Sale');
    if (tab === 'cashflow') return rows.filter((r) => r.cashMoved);
    if (tab === 'sales_journal') return rows.filter((r) => r.type === 'Sale');
    if (tab === 'purchases_cogs') return rows.filter((r) => r.type === 'Purchase');
    if (tab === 'assets') return rows.filter((r) => assetLinkedKeys.has(r.key));
    if (tab === 'projects') return rows.filter((r) => projectKeys.has(r.key));
    return rows;
  };

  const tabFiltered = useMemo(() => {
    let rows = tabRows(activeTab, filteredByDate);
    if (typeFilter !== 'all') rows = rows.filter((r) => r.type === typeFilter);
    if (paymentFilter === 'settled') rows = rows.filter((r) => r.cashMoved);
    if (paymentFilter === 'unsettled') rows = rows.filter((r) => !r.cashMoved && r.direction !== 'none' && r.creditState !== 'paid');
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      rows = rows.filter((r) =>
        [r.description, r.counterparty, r.category, r.invoiceRef, r.paymentMethod]
          .some((field) => field && field.toLowerCase().includes(q))
      );
    }
    return entryOrder === 'oldest' ? [...rows].reverse() : rows;
  }, [filteredByDate, activeTab, typeFilter, paymentFilter, searchTerm, entryOrder, assetLinkedKeys, projectKeys]);

  // Financial statements for the selected period.
  const totals = useMemo(() => {
    const rows = filteredByDate;
    const sum = (list: LedgerRow[], pick: (r: LedgerRow) => number = (r) => r.amount) => list.reduce((s, r) => s + pick(r), 0);

    const revenue = sum(rows.filter((r) => r.pnl === 'revenue'));
    const cogs = sum(rows, costOfSales);
    const cogsMissingLines = sum(rows.filter((r) => r.type === 'Sale'), (r) => r.cogsMissingLines);
    const grossProfit = revenue - cogs;
    const opexRows = rows.filter((r) => r.pnl === 'opex');
    const opex = sum(opexRows);
    const opexByCategory = Array.from(
      opexRows.reduce((map, r) => map.set(r.category || 'Other', (map.get(r.category || 'Other') || 0) + r.amount), new Map<string, number>())
    ).sort((a, b) => b[1] - a[1]);
    const otherIncome = sum(rows.filter((r) => r.pnl === 'other_income'));
    const operatingProfit = grossProfit - opex;
    const netProfit = operatingProfit + otherIncome;

    const cashRows = rows.filter((r) => r.cashMoved);
    const flow = (section: CashFlowClass) => {
      const list = cashRows.filter((r) => r.cashFlow === section);
      const inflow = sum(list.filter((r) => r.direction === 'in'));
      const outflow = sum(list.filter((r) => r.direction === 'out'));
      return { inflow, outflow, net: inflow - outflow };
    };
    const operating = flow('operating');
    const investing = flow('investing');
    const financing = flow('financing');

    const receivables = sum(rows.filter((r) => r.type === 'Sale' && r.direction === 'in' && !r.cashMoved));
    const payables = sum(rows.filter((r) => r.type === 'Purchase' && r.direction === 'out' && !r.cashMoved));
    const purchasesTotal = sum(rows.filter((r) => r.type === 'Purchase' && r.direction === 'out'));
    const salesCount = rows.filter((r) => r.type === 'Sale' && r.direction === 'in').length;

    return {
      revenue,
      cogs,
      cogsMissingLines,
      grossProfit,
      grossMargin: revenue > 0 ? Math.round((grossProfit / revenue) * 100) : 0,
      opex,
      opexByCategory,
      otherIncome,
      operatingProfit,
      netProfit,
      netMargin: revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0,
      operating,
      investing,
      financing,
      netCash: operating.net + investing.net + financing.net,
      receivables,
      payables,
      purchasesTotal,
      salesCount
    };
  }, [filteredByDate]);

  const highlights = useMemo(() => {
    const count = assetReport.assets.length;
    const avgUtilisation = count ? Math.round(assetReport.assets.reduce((s, a) => s + a.utilisation, 0) / count) : null;
    return computeHighlights(template, totals, (activeSme.operational || {}) as Record<string, unknown>, { count, avgUtilisation }, cosLabel);
  }, [template, totals, activeSme.operational, assetReport, cosLabel]);

  // Chart: P&L view per bucket (revenue, costs = COGS + opex, profit).
  const chartData = useMemo(() => {
    const buckets = new Map<string, { label: string; Revenue: number; Costs: number; Profit: number }>();
    filteredByDate.slice().reverse().forEach((row) => {
      const revenue = row.pnl === 'revenue' || row.pnl === 'other_income' ? row.amount : 0;
      const costs = costOfSales(row) + (row.pnl === 'opex' ? row.amount : 0);
      if (!revenue && !costs) return;
      let key: string;
      let label: string;
      if (period === 'day' || period === 'week') {
        key = toLocalInputDate(row.date);
        label = row.date.toLocaleDateString([], { day: '2-digit', month: 'short' });
      } else if (period === 'month') {
        const monday = weekKey(row.date);
        key = toLocalInputDate(monday);
        label = `Week of ${monday.toLocaleDateString([], { day: '2-digit', month: 'short' })}`;
      } else {
        key = `${row.date.getFullYear()}-${String(row.date.getMonth() + 1).padStart(2, '0')}`;
        label = row.date.toLocaleDateString([], { month: 'short', year: '2-digit' });
      }
      const bucket = buckets.get(key) || { label, Revenue: 0, Costs: 0, Profit: 0 };
      bucket.Revenue += revenue;
      bucket.Costs += costs;
      bucket.Profit += revenue - costs;
      buckets.set(key, bucket);
    });
    return Array.from(buckets.values());
  }, [filteredByDate, period]);

  const selectPeriod = (next: Period) => {
    setPeriod(next);
    setFrom(toLocalInputDate(periodStart(next)));
    setTo(toLocalInputDate(new Date()));
  };

  const tabsConfig: { id: ReportTab; label: string; icon: React.ReactNode; color: string }[] = [
    { id: 'pnl', label: 'Profit & Loss', icon: <TrendingUp className="w-4 h-4" />, color: 'text-emerald-600' },
    { id: 'cashflow', label: 'Cash Flow', icon: <ArrowDownLeft className="w-4 h-4" />, color: 'text-teal-600' },
    { id: 'sales_journal', label: template.journals.sales.label, icon: <ShoppingBag className="w-4 h-4" />, color: 'text-brand' },
    { id: 'purchases_cogs', label: template.tracksStock ? `${template.journals.purchases.label} & Stock Cost` : template.journals.purchases.label, icon: <Truck className="w-4 h-4" />, color: 'text-amber-600' },
    ...(showAssetsTab
      ? [{ id: 'assets' as const, label: 'Asset Performance', icon: <Gauge className="w-4 h-4" />, color: 'text-sky-700' }]
      : []),
    ...(showProjectsTab
      ? [{ id: 'projects' as const, label: 'Projects', icon: <HardHat className="w-4 h-4" />, color: 'text-orange-700' }]
      : []),
    { id: 'activity_log', label: 'Full Activity Log', icon: <ListChecks className="w-4 h-4" />, color: 'text-purple-600' }
  ];
  const activeTabLabel = tabsConfig.find((t) => t.id === activeTab)?.label || 'Report';

  // Statement lines for the active tab (used on screen and in exports).
  const statementLines = useMemo<{ label: string; amount: number; strong?: boolean; indent?: boolean }[]>(() => {
    if (activeTab === 'pnl') {
      return [
        { label: 'Sales revenue', amount: totals.revenue },
        { label: cosLabel, amount: -totals.cogs },
        { label: 'Gross profit', amount: totals.grossProfit, strong: true },
        ...totals.opexByCategory.map(([label, amount]) => ({ label, amount: -amount, indent: true })),
        { label: 'Total operating expenses', amount: -totals.opex },
        { label: 'Operating profit', amount: totals.operatingProfit, strong: true },
        { label: 'Other income (grants, other)', amount: totals.otherIncome },
        { label: 'Net profit', amount: totals.netProfit, strong: true }
      ];
    }
    if (activeTab === 'cashflow') {
      const section = (name: string, f: { inflow: number; outflow: number; net: number }) => [
        { label: `${name} — money in`, amount: f.inflow, indent: true },
        { label: `${name} — money out`, amount: -f.outflow, indent: true },
        { label: `Net ${name.toLowerCase()} cash`, amount: f.net, strong: true }
      ];
      return [
        ...section('Operating', totals.operating),
        ...section('Investing', totals.investing),
        ...section('Financing', totals.financing),
        { label: 'Net change in cash', amount: totals.netCash, strong: true }
      ];
    }
    if (activeTab === 'sales_journal') {
      return [
        { label: 'Total sales', amount: totals.revenue, strong: true },
        { label: 'Paid', amount: totals.revenue - totals.receivables, indent: true },
        { label: 'Not paid yet (owed by customers)', amount: totals.receivables, indent: true },
        { label: cosLabel, amount: -totals.cogs },
        { label: 'Gross profit', amount: totals.grossProfit, strong: true }
      ];
    }
    if (activeTab === 'purchases_cogs') {
      return [
        { label: template.tracksStock ? 'Stock purchased in period' : 'Materials & supplies bought', amount: totals.purchasesTotal, strong: true },
        { label: 'Paid', amount: totals.purchasesTotal - totals.payables, indent: true },
        { label: 'Not paid yet (owed to suppliers)', amount: totals.payables, indent: true },
        { label: template.tracksStock ? `${cosLabel} (actually sold)` : cosLabel, amount: totals.cogs, strong: true }
      ];
    }
    if (activeTab === 'assets') {
      const t = assetReport.totals;
      return [
        { label: 'Revenue earned by assets', amount: t.revenue, strong: true },
        { label: 'Maintenance', amount: -t.maintenanceCost, indent: true },
        { label: 'Running costs charged to assets', amount: -t.runningCost, indent: true },
        { label: 'Net earned by assets', amount: t.net, strong: true },
        { label: 'Revenue not linked to an asset', amount: assetReport.unlinkedRevenue }
      ];
    }
    if (activeTab === 'projects') {
      const t = projectTotals;
      return [
        { label: 'Invoiced on projects (to date)', amount: t.invoiced, strong: true },
        { label: 'Materials', amount: -t.materials, indent: true },
        { label: 'Labour, hire & other project costs', amount: -t.otherCosts, indent: true },
        { label: 'Project profit', amount: t.profit, strong: true },
        { label: 'Still owed by clients', amount: t.outstanding },
        { label: 'of which retention held by clients', amount: t.retentionHeld, indent: true }
      ];
    }
    return [];
  }, [activeTab, totals, assetReport, cosLabel, template.tracksStock, projectTotals]);

  // Real cost per product: purchase price + its share of extra costs (transport, loading…), for purchases in the period.
  const productCosts = useMemo(() => {
    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T23:59:59.999`);
    const extras = extraCostsByPurchase(activeSme);
    const byName = new Map<string, { name: string; unit: string; qty: number; spend: number; extra: number; purchases: number }>();
    (activeSme.purchases || [])
      .filter((p) => (p.status || '').toLowerCase() !== 'cancelled')
      .filter((p) => {
        const d = safeDate(p.date);
        return d >= start && d <= end;
      })
      .forEach((p) => {
        purchaseUnitCosts(p, extras.get(String(p.id))?.total || 0).forEach((line) => {
          const key = line.name.trim().toLowerCase();
          const cur = byName.get(key) || { name: line.name, unit: line.unit, qty: 0, spend: 0, extra: 0, purchases: 0 };
          byName.set(key, {
            ...cur,
            qty: cur.qty + line.quantity,
            spend: cur.spend + line.lineTotal,
            extra: cur.extra + line.extraShare,
            purchases: cur.purchases + 1
          });
        });
      });
    return Array.from(byName.values())
      .map((r) => {
        const product = (products || []).find((p) => p.name.trim().toLowerCase() === r.name.trim().toLowerCase());
        const total = r.spend + r.extra;
        const realUnit = r.qty > 0 ? Math.round(total / r.qty) : 0;
        const sellPrice = Number(product?.unitPrice || 0);
        const margin = sellPrice > 0 ? sellPrice - realUnit : null;
        return {
          ...r,
          total,
          priceUnit: r.qty > 0 ? Math.round(r.spend / r.qty) : 0,
          realUnit,
          sellPrice,
          margin,
          marginPct: margin !== null && sellPrice > 0 ? Math.round((margin / sellPrice) * 100) : null,
          costOnFile: Number(product?.costPrice || 0),
          inStock: product ? Number(product.stockQuantity || 0) : null
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [activeSme, products, from, to]);
  const productCostTotals = productCosts.reduce(
    (t, r) => ({ spend: t.spend + r.spend, extra: t.extra + r.extra, total: t.total + r.total }),
    { spend: 0, extra: 0, total: 0 }
  );
  const productCostExport = productCosts.map((r) => ({
    Product: r.name,
    Quantity_Bought: r.qty,
    Unit: r.unit,
    Paid_To_Suppliers_RWF: r.spend,
    Extra_Costs_RWF: r.extra,
    Total_Cost_RWF: r.total,
    Purchase_Price_Per_Unit_RWF: r.priceUnit,
    Real_Cost_Per_Unit_RWF: r.realUnit,
    Selling_Price_RWF: r.sellPrice || '',
    Margin_Per_Unit_RWF: r.margin ?? '',
    Margin_Percent: r.marginPct ?? ''
  }));

  const assetExport = assetReport.assets.map((a) => ({
    Asset: a.asset.name,
    Category: a.asset.category || '',
    Jobs: a.jobs,
    Days_Used: a.daysUsed,
    In_Use_Percent: a.utilisation,
    Revenue_RWF: a.revenue,
    Maintenance_RWF: a.maintenanceCost,
    Running_Costs_RWF: a.runningCost,
    Net_RWF: a.net,
    Revenue_Per_Day_Used_RWF: a.daysUsed ? Math.round(a.revenue / a.daysUsed) : '',
    Next_Service_Due: nextServiceDue(serviceHistory.get(a.asset.id)) || ''
  }));

  const projectExport = projects.map((p) => ({
    Project: p.name,
    Invoices: p.invoices,
    Invoiced_RWF: p.invoiced,
    Materials_RWF: p.materials,
    Other_Costs_RWF: p.otherCosts,
    Profit_RWF: p.profit,
    Margin_Percent: p.margin ?? '',
    Owed_By_Client_RWF: p.outstanding,
    Retention_Held_RWF: p.retentionHeld,
    Contract_Value_RWF: p.contractValue || '',
    Billed_Percent: p.billedPct ?? '',
    Work_Done_Percent: p.percentComplete ?? '',
    Last_Stage: p.lastStage || ''
  }));

  const fileBase = `${activeSme.name.replace(/\W+/g, '_')}_${activeTab}_${from}_${to}`;
  const exportRows = tabFiltered.map((row) => ({
    Date: toLocalInputDate(row.date),
    Type: row.type,
    Description: row.description,
    Counterparty: row.counterparty || '',
    Category: row.category || '',
    Reference: row.invoiceRef || '',
    Payment_Method: row.paymentMethod || '',
    Status: row.status,
    PnL_Line: PNL_LABEL[row.pnl],
    Cash_Flow_Section: row.cashMoved ? CASHFLOW_LABEL[row.cashFlow] : 'No cash moved',
    Amount_RWF: signed(row),
    Note: row.note || ''
  }));

  const exportExcel = () => {
    const workbook = XLSX.utils.book_new();
    if (statementLines.length) {
      const sheet = XLSX.utils.json_to_sheet(statementLines.map((l) => ({ Line: l.label, Amount_RWF: l.amount })));
      XLSX.utils.book_append_sheet(workbook, sheet, 'Statement');
    }
    if (activeTab === 'purchases_cogs' && productCostExport.length) {
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(productCostExport), 'Cost per product');
    }
    if (activeTab === 'assets' && assetReport.assets.length) {
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(assetExport), 'Per asset');
    }
    if (activeTab === 'projects' && projects.length) {
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(projectExport), 'Per project');
    }
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(exportRows), 'Entries');
    XLSX.writeFile(workbook, `${fileBase}.xlsx`);
    setExportOpen(false);
  };

  const exportPdf = () => {
    const periodFrom = new Date(`${from}T00:00:00`);
    const periodTo = new Date(`${to}T00:00:00`);
    const periodText = `${formalDate(periodFrom)} to ${formalDate(periodTo)}`;
    const name = activeSme.name;
    const pctOf = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : 'not applicable');

    const titles: Record<ReportTab, string> = {
      pnl: 'Statement of Profit or Loss',
      cashflow: 'Statement of Cash Flows',
      sales_journal: `${activeTabLabel} Report`,
      purchases_cogs: `${activeTabLabel} Report`,
      assets: 'Asset Performance Report',
      projects: 'Project Profitability Report',
      activity_log: 'Activity Log Report'
    };
    const statementTitles: Partial<Record<ReportTab, string>> = {
      pnl: 'Statement of profit or loss',
      cashflow: 'Statement of cash flows',
      sales_journal: 'Summary of sales',
      purchases_cogs: 'Summary of purchases and cost of sales',
      assets: 'Summary of asset performance',
      projects: 'Summary of project profitability'
    };
    const intro: Record<ReportTab, string[]> = {
      pnl: [
        `This report presents the financial performance of ${name} for the period ${periodText}. It sets out the revenue earned, the ${cosLabel.toLowerCase()} and operating expenses incurred, and the resulting profit for the period.`,
        `Revenue for the period amounted to FRW ${money(totals.revenue)}, giving a gross profit of FRW ${money(totals.grossProfit)} (gross margin ${pctOf(totals.grossProfit, totals.revenue)}) and a net profit of FRW ${money(totals.netProfit)} (net margin ${pctOf(totals.netProfit, totals.revenue)}).`
      ],
      cashflow: [
        `This report presents the cash received and paid by ${name} during the period ${periodText}. Cash movements are classified into operating, investing and financing activities. Sales and purchases that have not yet been paid are excluded until the cash moves.`,
        `Net cash from operating activities was FRW ${money(totals.operating.net)}, and the overall net change in cash for the period was FRW ${money(totals.netCash)}.`
      ],
      sales_journal: [
        `This report records the sales made by ${name} during the period ${periodText} and shows how much of the amount invoiced has been collected and how much remains owed by customers.`,
        `${totals.salesCount} sale${totals.salesCount === 1 ? ' was' : 's were'} recorded, with a total value of FRW ${money(totals.revenue)}, of which FRW ${money(totals.receivables)} was still receivable at the date of this report.`
      ],
      purchases_cogs: [
        `This report records the purchases made by ${name} from suppliers during the period ${periodText}, the amounts still owed to suppliers and the ${cosLabel.toLowerCase()} recognised against sales.`,
        `Purchases for the period totalled FRW ${money(totals.purchasesTotal)}, of which FRW ${money(totals.payables)} remained payable. ${cosLabel} for the period amounted to FRW ${money(totals.cogs)}.`
      ],
      assets: [
        `This report presents the revenue earned and the costs incurred by each registered asset of ${name} during the period ${periodText}, together with how often each asset was in use.`,
        `Registered assets earned FRW ${money(assetReport.totals.revenue)} in revenue and a net amount of FRW ${money(assetReport.totals.net)} after maintenance and running costs.`
      ],
      projects: [
        `This report presents the profitability of each project undertaken by ${name}. Project figures are cumulative to the date of this report and are not limited to the selected period.`,
        `Projects have been invoiced FRW ${money(projectTotals.invoiced)} to date, with a combined project profit of FRW ${money(projectTotals.profit)}. Clients still owe FRW ${money(projectTotals.outstanding)}.`
      ],
      activity_log: [
        `This report lists every activity recorded by ${name} during the period ${periodText}, including sales, purchases, expenses, cash received and cash paid, with the classification of each entry in the financial statements.`
      ]
    };

    const schedules: ReportTable[] = [];
    if (activeTab === 'purchases_cogs' && productCosts.length) {
      schedules.push({
        title: 'Cost per product',
        caption: 'Real cost per unit includes each product\'s share of extra purchase costs such as transport and loading.',
        head: ['Product', 'Quantity', 'Paid to suppliers', 'Extra costs', 'Total cost', 'Real cost / unit', 'Selling price', 'Margin / unit'],
        body: productCosts.map((r) => [
          r.name,
          `${r.qty.toLocaleString('en-US')} ${r.unit}`,
          money(r.spend),
          money(r.extra),
          money(r.total),
          money(r.realUnit),
          r.sellPrice ? money(r.sellPrice) : '-',
          r.margin !== null ? `${money(r.margin)} (${r.marginPct}%)` : '-'
        ]),
        numeric: [1, 2, 3, 4, 5, 6, 7],
        widths: { 1: 18, 2: 20, 3: 17, 4: 19, 5: 18, 6: 17, 7: 22 },
        foot: ['Total', '', money(productCostTotals.spend), money(productCostTotals.extra), money(productCostTotals.total), '', '', '']
      });
    }
    if (activeTab === 'assets' && assetReport.assets.length) {
      schedules.push({
        title: 'Performance by asset',
        head: ['Asset', 'Jobs', 'Days used', 'In use', 'Revenue', 'Maintenance', 'Running costs', 'Net'],
        body: assetReport.assets.map((a) => [
          a.asset.name,
          String(a.jobs),
          String(a.daysUsed),
          `${a.utilisation}%`,
          money(a.revenue),
          money(-a.maintenanceCost),
          money(-a.runningCost),
          money(a.net)
        ]),
        numeric: [1, 2, 3, 4, 5, 6, 7],
        widths: { 1: 12, 2: 15, 3: 14, 4: 21, 5: 21, 6: 21, 7: 21 },
        foot: [
          'Total',
          '',
          '',
          '',
          money(assetReport.totals.revenue),
          money(-assetReport.totals.maintenanceCost),
          money(-assetReport.totals.runningCost),
          money(assetReport.totals.net)
        ]
      });
    }
    if (activeTab === 'projects' && projects.length) {
      schedules.push({
        title: 'Profitability by project',
        head: ['Project', 'Invoiced', 'Materials', 'Other costs', 'Profit', 'Margin', 'Owed', 'Retention', 'Billed', 'Work done'],
        body: projects.map((p) => [
          p.name,
          money(p.invoiced),
          money(-p.materials),
          money(-p.otherCosts),
          money(p.profit),
          p.margin === null ? '-' : `${p.margin}%`,
          money(p.outstanding),
          money(p.retentionHeld),
          p.billedPct === null ? '-' : `${p.billedPct}%`,
          p.percentComplete === null ? '-' : `${p.percentComplete}%`
        ]),
        numeric: [1, 2, 3, 4, 5, 6, 7, 8, 9],
        widths: { 1: 17, 2: 16, 3: 16, 4: 16, 5: 12, 6: 16, 7: 16, 8: 12, 9: 13 },
        fontSize: 7.2,
        foot: [
          'Total',
          money(projectTotals.invoiced),
          money(-projectTotals.materials),
          money(-projectTotals.otherCosts),
          money(projectTotals.profit),
          '',
          money(projectTotals.outstanding),
          money(projectTotals.retentionHeld),
          '',
          ''
        ]
      });
    }

    const entriesTotal = tabFiltered.reduce((sum, row) => sum + signed(row), 0);
    const entries: ReportTable = {
      title: activeTab === 'activity_log' ? 'Schedule of activities' : 'Schedule of entries',
      caption: `${tabFiltered.length} entr${tabFiltered.length === 1 ? 'y' : 'ies'}, listed ${entryOrder === 'oldest' ? 'oldest' : 'newest'} first. Money received is shown as a positive amount and money paid in brackets.`,
      head: ['Date', 'Type / P&L line', 'Description', 'Counterparty', 'Ref. / Payment', 'Status', 'Amount (FRW)'],
      body: tabFiltered.map((row) => [
        row.date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        `${row.type}\n${PNL_LABEL[row.pnl]}`,
        row.description,
        row.counterparty || '-',
        [row.invoiceRef, row.paymentMethod].filter(Boolean).join('\n') || '-',
        row.status,
        money(signed(row))
      ]),
      numeric: [6],
      widths: { 0: 21, 1: 27, 3: 22, 4: 22, 5: 18, 6: 22 },
      foot: ['Net total', '', '', '', '', '', money(entriesTotal)],
      emptyText: 'No entries were recorded for this period.'
    };

    const filters = [
      searchTerm.trim() ? `search "${searchTerm.trim()}"` : '',
      typeFilter !== 'all' ? `type ${typeFilter}` : '',
      paymentFilter !== 'all' ? `${paymentFilter} entries only` : ''
    ].filter(Boolean);
    const notes = [
      `Basis of preparation. This report has been prepared from the sales, purchases, expenses and other activities recorded by ${name} on the Elevata platform. It has not been audited or reviewed by an independent accountant.`,
      'Currency and presentation. All amounts are stated in Rwandan Francs (FRW) and rounded to the nearest franc. Amounts shown in brackets are deductions or outflows; a dash indicates a nil amount.',
      activeTab === 'projects'
        ? 'Reporting period. Project figures are cumulative to the date of this report. The schedule of entries covers the selected period only.'
        : `Reporting period. The report covers transactions dated from ${periodText}, both dates inclusive.`,
      ...(totals.cogsMissingLines > 0 && (activeTab === 'pnl' || activeTab === 'sales_journal' || activeTab === 'purchases_cogs')
        ? [`Cost of sales. ${totals.cogsMissingLines} sold item line(s) have no recorded cost price. ${cosLabel} is therefore understated and gross profit overstated by the cost of those items.`]
        : []),
      ...(filters.length ? [`Filters applied. The schedule of entries reflects the filters applied at the time of export: ${filters.join('; ')}.`] : [])
    ];

    const doc = buildFormalReport({
      title: titles[activeTab],
      businessName: name,
      businessType: activeSme.businessType,
      periodFrom,
      periodTo,
      introduction: intro[activeTab],
      statementTitle: statementTitles[activeTab],
      statement: statementLines,
      schedules,
      entries,
      notes
    });
    doc.save(`${fileBase}.pdf`);
    setExportOpen(false);
  };

  const tabCount = (tab: ReportTab) => tabRows(tab, filteredByDate).length;

  return (
    <div className="space-y-5 pb-12">
      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <BarChart3 className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">Financial reports</h1>
            <p className="truncate text-sm text-white/80">
              Profit, cash flow and journals for {activeSme.name} — prepared from your records (not audited).
            </p>
          </div>
        </div>
        <div className="relative flex items-stretch bg-brand-strong">
          <button
            type="button"
            onClick={() => setExportOpen((v) => !v)}
            disabled={!tabFiltered.length && !statementLines.length}
            className="cell-btn cell-btn-warning flex-1 border-l border-white/40 disabled:opacity-60"
          >
            <Download /> Export {activeTabLabel}
          </button>
          {exportOpen && (
            <div className="absolute right-0 top-full z-30 w-52 border border-slate-400 bg-white shadow-modal">
              <button type="button" onClick={exportPdf} className="flex w-full items-center gap-2 border-b border-line px-3 py-2.5 text-sm font-medium text-ink hover:bg-brand-soft">
                <FileText className="h-4 w-4 text-brand" /> Export PDF
              </button>
              <button type="button" onClick={exportExcel} className="flex w-full items-center gap-2 px-3 py-2.5 text-sm font-medium text-ink hover:bg-brand-soft">
                <FileSpreadsheet className="h-4 w-4 text-success" /> Export Excel (.xlsx)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ===== Report tabs + filters ===== */}
      <section className="cell-panel">
        <div className="no-scrollbar grid grid-flow-col overflow-x-auto border-b border-slate-400">
          {tabsConfig.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-12 items-center justify-center gap-2 whitespace-nowrap border-r border-slate-300 px-4 text-sm font-semibold transition last:border-r-0 ${
                  isActive ? 'bg-brand text-white' : 'bg-white text-slate-700 hover:bg-brand-soft hover:text-brand-strong'
                }`}
              >
                <span className={isActive ? 'text-white' : 'text-brand'}>{tab.icon}</span>
                {tab.label}
                <span className={`min-w-[1.5rem] px-1.5 py-0.5 text-center font-mono text-xs font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {tabCount(tab.id)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="cell-toolbar">
          <select value={period} onChange={(e) => selectPeriod(e.target.value as Period)} className="w-48 px-3" aria-label="Reporting period">
            <option value="day">Today</option>
            <option value="week">Last 7 days</option>
            <option value="month">This month to date</option>
            <option value="quarter">This quarter to date</option>
            <option value="year">This year to date</option>
          </select>
          <label className="flex items-center bg-white pl-3 text-xs font-semibold text-slate-500">
            From
            <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="w-40 px-2" />
          </label>
          <label className="flex items-center bg-white pl-3 text-xs font-semibold text-slate-500">
            To
            <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="w-40 px-2" />
          </label>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'all' | RowType)} className="w-44 px-3" aria-label="Entry type">
            <option value="all">All entry types</option>
            <option value="Sale">Sales</option>
            <option value="Purchase">Purchases</option>
            <option value="Cash In">Cash in</option>
            <option value="Cash Out">Cash out</option>
            <option value="Expense">Expenses (older)</option>
            <option value="Activity">Activities</option>
          </select>
          <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)} className="w-48 px-3" aria-label="Payment status">
            <option value="all">Any payment status</option>
            <option value="settled">Paid / cash moved</option>
            <option value="unsettled">Not paid yet</option>
          </select>
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input type="text" placeholder="Search description, party, ref…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-3" />
          </div>
          <button
            type="button"
            onClick={() => setEntryOrder(entryOrder === 'newest' ? 'oldest' : 'newest')}
            className="cell-btn cell-btn-dark whitespace-nowrap"
            aria-label={`Sorted ${entryOrder} first — click to switch`}
            title="Click to switch between newest and oldest first"
          >
            <ArrowDownUp /> {entryOrder === 'newest' ? 'Newest first' : 'Oldest first'}
          </button>
        </div>
        <div className="flex items-center gap-2 border-b border-slate-300 bg-surface px-4 py-2 text-sm text-slate-600">
          <CalendarDays className="h-4 w-4 text-brand" />
          <strong className="font-mono text-ink">{filteredByDate.length}</strong> entries between {from} and {to}
        </div>

        {/* KPIs */}
        <div className="cell-stats">
          <div>
            <div className="stat-head">{template.terms.sales} revenue</div>
            <div className="stat-value !text-lg text-success xl:!text-2xl 2xl:!text-3xl">{formatRWF(totals.revenue)}</div>
            <div className="stat-hint">{totals.salesCount} {template.terms.sales.toLowerCase()} · {formatRWF(totals.receivables)} unpaid</div>
          </div>
          <div>
            <div className="stat-head">Gross profit</div>
            <div className={`stat-value !text-lg xl:!text-2xl 2xl:!text-3xl ${totals.grossProfit >= 0 ? '' : 'text-danger'}`}>{formatRWF(totals.grossProfit)}</div>
            <div className="stat-hint">Margin {totals.grossMargin}% · {cosLabel.toLowerCase()} {formatRWF(totals.cogs)}</div>
          </div>
          <div>
            <div className="stat-head">Net profit</div>
            <div className={`stat-value !text-lg xl:!text-2xl 2xl:!text-3xl ${totals.netProfit >= 0 ? 'text-brand' : 'text-danger'}`}>{formatRWF(totals.netProfit)}</div>
            <div className="stat-hint">Margin {totals.netMargin}% · expenses {formatRWF(totals.opex)}</div>
          </div>
          <div>
            <div className="stat-head">Net change in cash</div>
            <div className={`stat-value !text-lg xl:!text-2xl 2xl:!text-3xl ${totals.netCash >= 0 ? 'text-teal-700' : 'text-danger'}`}>{formatRWF(totals.netCash)}</div>
            <div className="stat-hint">Includes loans & owner money ({formatRWF(totals.financing.net)})</div>
          </div>
        </div>
      </section>

      {/* Highlights from the business category template */}
      {highlights.length > 0 && (
        <section className="cell-panel">
          <div className="cell-title"><h2>Highlights for {activeSme.businessType || 'your business'}</h2></div>
          <div className="grid grid-cols-1 sm:grid-cols-3">
            {highlights.map((h) => (
              <div key={h.key} className="border-b border-r border-slate-300 px-4 py-3 last:border-r-0">
                <div className="text-sm font-semibold text-slate-600">{h.label}</div>
                <div className="mt-1 font-mono text-xl font-bold text-ink">{h.value ?? '—'}</div>
                {h.hint && <div className="mt-0.5 text-xs text-slate-500">{h.hint}</div>}
              </div>
            ))}
          </div>
        </section>
      )}

      {totals.cogsMissingLines > 0 && (
        <div className="flex items-start gap-2 border border-warning-line border-l-4 border-l-warning bg-warning-soft px-4 py-3 text-sm text-warning-ink">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {totals.cogsMissingLines} sold item line(s) have no cost price, so cost of goods is understated and profit overstated.
            Add a cost price to those products to fix this.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Statement */}
        {statementLines.length > 0 && (
          <section className="cell-panel">
            <div className="cell-title"><h2>{activeTabLabel} statement</h2><small>{from} → {to}</small></div>
            <table className="cell-table">
              <tbody>
                {statementLines.map((line, idx) => (
                  <tr key={`${line.label}-${idx}`} className={line.strong ? '!bg-brand-soft' : ''}>
                    <td className={`${line.indent ? 'pl-8 text-slate-600' : ''} ${line.strong ? 'font-bold text-ink' : ''}`}>{line.label}</td>
                    <td className={`w-44 whitespace-nowrap text-right font-mono ${line.strong ? 'font-bold' : ''} ${line.amount < 0 ? 'text-danger' : ''}`}>
                      {line.amount < 0 ? `(${formatRWF(Math.abs(line.amount))})` : formatRWF(line.amount || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {activeTab === 'cashflow' && (
              <p className="border-t border-slate-300 px-4 py-3 text-xs text-slate-600">
                Only money that actually moved is counted. Credit sales and purchases appear when you record the payment.
              </p>
            )}
          </section>
        )}

        {/* Trend chart */}
        {(activeTab === 'pnl' || activeTab === 'sales_journal') && (
          <section className={`cell-panel ${statementLines.length > 0 ? '' : 'xl:col-span-2'}`}>
            <div className="cell-title"><h2 className="flex items-center gap-2"><BarChart3 className="h-4 w-4" /> Revenue, costs and profit</h2><small>{from} → {to}</small></div>
            <div className="h-72 w-full p-4">
              {chartData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.line} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: colors.axis }} axisLine={{ stroke: colors.line }} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 11, fill: colors.axis }}
                      axisLine={{ stroke: colors.line }}
                      tickLine={false}
                      tickFormatter={(value) => (Math.abs(value) >= 1_000_000 ? `${(value / 1_000_000).toFixed(1)}M` : `${Math.round(value / 1000)}K`)}
                    />
                    <Tooltip formatter={(value) => formatRWF(Number(value))} contentStyle={{ borderRadius: 0, border: `1px solid ${colors.line}`, fontSize: 12 }} />
                    <Legend />
                    <Bar dataKey="Revenue" fill={colors.brand} />
                    <Bar dataKey="Costs" fill={colors.muted} />
                    <Bar dataKey="Profit" fill={colors.success} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-500">
                  No sales or expenses in this period. Record them in Business Activities.
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Real cost per product (purchases & stock cost tab) */}
      {activeTab === 'purchases_cogs' && (
        <section className="cell-panel">
          <div className="cell-title">
            <h2>Real cost per product</h2>
            <small>Purchase price + share of extra costs · {from} → {to}</small>
          </div>
          {productCosts.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">No purchases in this period.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="cell-table min-w-[1100px]">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="text-right">Bought</th>
                    <th className="text-right">Paid to suppliers</th>
                    <th className="text-right">Extra costs</th>
                    <th className="text-right">Total cost</th>
                    <th className="text-right">Price / unit</th>
                    <th className="text-right">Real cost / unit</th>
                    <th className="text-right">Selling price</th>
                    <th className="text-right">Margin / unit</th>
                  </tr>
                </thead>
                <tbody>
                  {productCosts.map((r) => (
                    <tr key={r.name}>
                      <td>
                        <div className="font-semibold">{r.name}</div>
                        <div className="text-xs text-slate-500">
                          {r.purchases} purchase{r.purchases === 1 ? '' : 's'}
                          {r.inStock !== null ? ` · ${r.inStock} in stock` : ''}
                          {r.costOnFile > 0 ? ` · cost price on file ${formatRWF(r.costOnFile)}` : ''}
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-right font-mono">{r.qty} {r.unit}</td>
                      <td className="whitespace-nowrap text-right font-mono">{formatRWF(r.spend)}</td>
                      <td className="whitespace-nowrap text-right font-mono text-warning-ink">{r.extra > 0 ? formatRWF(r.extra) : '—'}</td>
                      <td className="whitespace-nowrap text-right font-mono font-semibold">{formatRWF(r.total)}</td>
                      <td className="whitespace-nowrap text-right font-mono text-slate-600">{formatRWF(r.priceUnit)}</td>
                      <td className="whitespace-nowrap text-right font-mono font-bold text-brand-strong">
                        {formatRWF(r.realUnit)}
                        {r.realUnit > r.priceUnit && r.priceUnit > 0 && (
                          <div className="text-xs font-normal text-warning-ink">
                            +{Math.round(((r.realUnit - r.priceUnit) / r.priceUnit) * 100)}% from extra costs
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-right font-mono">{r.sellPrice ? formatRWF(r.sellPrice) : '—'}</td>
                      <td className="whitespace-nowrap text-right font-mono">
                        {r.margin === null ? (
                          <span className="text-slate-400" title="Set a selling price on the product">—</span>
                        ) : (
                          <span className={`font-semibold ${r.margin < 0 ? 'text-danger' : 'text-success'}`}>
                            {formatRWF(r.margin)}
                            <span className="block text-xs font-normal">{r.marginPct}% of price</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  <tr className="!bg-brand-soft font-semibold">
                    <td>Total</td>
                    <td />
                    <td className="text-right font-mono">{formatRWF(productCostTotals.spend)}</td>
                    <td className="text-right font-mono">{formatRWF(productCostTotals.extra)}</td>
                    <td className="text-right font-mono">{formatRWF(productCostTotals.total)}</td>
                    <td colSpan={4} />
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-slate-300 px-4 py-2 text-xs text-slate-600">
            Extra costs are spread over the items of each purchase by value. A negative margin means the product sells for less than it really costs.
          </p>
        </section>
      )}

      {/* Project profitability (projects tab) */}
      {activeTab === 'projects' && (
        <section className="cell-panel">
          <div className="cell-title">
            <h2>Per project</h2>
            <small>All time to date · the period filter applies to the entries below</small>
          </div>
          {projects.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              No projects yet. Give each invoice a project name on the {template.journals.sales.label} form, and tag materials purchases and
              site costs with the same project to see what each job really earns.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="cell-table min-w-[1150px]">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th className="text-right">Invoiced</th>
                    <th className="text-right">Materials</th>
                    <th className="text-right">Other costs</th>
                    <th className="text-right">Profit</th>
                    <th className="text-right">Margin</th>
                    <th className="text-right">Owed by client</th>
                    <th className="text-right">Contract · billed</th>
                    <th className="text-right">Work done</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.name}>
                      <td>
                        <div className="font-semibold">{p.name}</div>
                        <div className="text-xs text-slate-500">
                          {p.invoices} invoice{p.invoices === 1 ? '' : 's'}
                          {p.lastStage ? ` · last: ${p.lastStage}` : ''}
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-right font-mono">{formatRWF(p.invoiced)}</td>
                      <td className="whitespace-nowrap text-right font-mono">{p.materials ? formatRWF(p.materials) : '—'}</td>
                      <td className="whitespace-nowrap text-right font-mono">{p.otherCosts ? formatRWF(p.otherCosts) : '—'}</td>
                      <td className={`whitespace-nowrap text-right font-mono font-bold ${p.profit < 0 ? 'text-danger' : 'text-ink'}`}>{formatRWF(p.profit)}</td>
                      <td className={`text-right font-mono ${p.margin !== null && p.margin < 0 ? 'text-danger' : ''}`}>{p.margin === null ? '—' : `${p.margin}%`}</td>
                      <td className="whitespace-nowrap text-right font-mono">
                        {p.outstanding ? formatRWF(p.outstanding) : '—'}
                        {p.retentionHeld > 0 && <div className="text-xs font-normal text-warning-ink">{formatRWF(p.retentionHeld)} retention</div>}
                      </td>
                      <td className="whitespace-nowrap text-right font-mono">
                        {p.contractValue ? formatRWF(p.contractValue) : '—'}
                        {p.billedPct !== null && (
                          <div className={`text-xs font-normal ${p.billedPct > 100 ? 'text-danger' : 'text-slate-500'}`}>{p.billedPct}% billed</div>
                        )}
                      </td>
                      <td className="text-right font-mono">
                        {p.percentComplete === null ? '—' : `${p.percentComplete}%`}
                        {p.percentComplete !== null && p.billedPct !== null && p.billedPct < p.percentComplete - 10 && (
                          <div className="text-xs font-normal text-warning-ink">billing behind work</div>
                        )}
                      </td>
                    </tr>
                  ))}
                  <tr className="!bg-brand-soft font-semibold">
                    <td>Total</td>
                    <td className="text-right font-mono">{formatRWF(projectTotals.invoiced)}</td>
                    <td className="text-right font-mono">{formatRWF(projectTotals.materials)}</td>
                    <td className="text-right font-mono">{formatRWF(projectTotals.otherCosts)}</td>
                    <td className="text-right font-mono">{formatRWF(projectTotals.profit)}</td>
                    <td />
                    <td className="text-right font-mono">{formatRWF(projectTotals.outstanding)}</td>
                    <td colSpan={2} />
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-slate-300 px-4 py-2 text-xs text-slate-600">
            Profit = invoiced − materials − other project costs. Costs not tagged with a project (rent, office salaries…) stay in the overall
            Profit &amp; Loss, so the sum of project profits is higher than net profit.
          </p>
        </section>
      )}

      {/* Per-asset performance (asset performance tab) */}
      {activeTab === 'assets' && (
        <section className="cell-panel">
          <div className="cell-title">
            <h2>Per asset</h2>
            <small>{assetReport.periodDays} days · {from} → {to}</small>
          </div>
          {assetReport.assets.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              No assets registered yet. Add your vehicles, machines or properties in{' '}
              <Link to="/profile" className="font-semibold text-info hover:underline">Business Profile → Machinery &amp; Equipment</Link>, then pick
              the asset when you record a {template.terms.sale.toLowerCase()} or a running cost.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="cell-table min-w-[1100px]">
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th className="text-right">{template.terms.sales}</th>
                    <th className="text-right">Days used</th>
                    <th className="text-right">In use</th>
                    <th className="text-right">Revenue</th>
                    <th className="text-right">Maintenance</th>
                    <th className="text-right">Running costs</th>
                    <th className="text-right">Net</th>
                    <th className="text-right">Revenue / day used</th>
                    <th>Next service</th>
                  </tr>
                </thead>
                <tbody>
                  {assetReport.assets.map((a) => {
                    const next = nextServiceDue(serviceHistory.get(a.asset.id));
                    const overdue = next ? new Date(`${next}T23:59:59`) < new Date() : false;
                    return (
                      <tr key={a.asset.id}>
                        <td>
                          <div className="font-semibold">{a.asset.name}</div>
                          <div className="text-xs text-slate-500">
                            {a.asset.category || 'Asset'}
                            {a.lastUsed ? ` · last used ${a.lastUsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ' · not used in this period'}
                          </div>
                        </td>
                        <td className="text-right font-mono">{a.jobs}</td>
                        <td className="text-right font-mono">{a.daysUsed}</td>
                        <td className="text-right font-mono">
                          <span className={a.utilisation >= 60 ? 'font-semibold text-success' : a.utilisation < 25 ? 'text-warning-ink' : ''}>
                            {a.utilisation}%
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-right font-mono">{formatRWF(a.revenue)}</td>
                        <td className="whitespace-nowrap text-right font-mono">{a.maintenanceCost ? formatRWF(a.maintenanceCost) : '—'}</td>
                        <td className="whitespace-nowrap text-right font-mono">{a.runningCost ? formatRWF(a.runningCost) : '—'}</td>
                        <td className={`whitespace-nowrap text-right font-mono font-bold ${a.net < 0 ? 'text-danger' : 'text-ink'}`}>{formatRWF(a.net)}</td>
                        <td className="whitespace-nowrap text-right font-mono text-slate-600">{a.daysUsed ? formatRWF(Math.round(a.revenue / a.daysUsed)) : '—'}</td>
                        <td className={`whitespace-nowrap text-xs ${overdue ? 'font-semibold text-danger' : 'text-slate-600'}`}>
                          {next ? `${next}${overdue ? ' (overdue)' : ''}` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="!bg-brand-soft font-semibold">
                    <td>Total</td>
                    <td colSpan={3} />
                    <td className="text-right font-mono">{formatRWF(assetReport.totals.revenue)}</td>
                    <td className="text-right font-mono">{formatRWF(assetReport.totals.maintenanceCost)}</td>
                    <td className="text-right font-mono">{formatRWF(assetReport.totals.runningCost)}</td>
                    <td className="text-right font-mono">{formatRWF(assetReport.totals.net)}</td>
                    <td colSpan={2} />
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-slate-300 px-4 py-2 text-xs text-slate-600">
            &ldquo;In use&rdquo; is days rented or used ÷ days in the period. Link {template.terms.sales.toLowerCase()} to an asset on the sales form, and fuel,
            insurance or repairs with &ldquo;Charge to an asset&rdquo; on Cash Out. Maintenance comes from &ldquo;Equipment Maintenance&rdquo; payments.
          </p>
        </section>
      )}

      {/* Entries */}
      <section className="cell-panel">
        <div className="cell-title"><h2>Entries ({tabFiltered.length})</h2><small>{activeTabLabel}</small></div>
        <div className="overflow-x-auto">
          <table className="cell-table min-w-[980px]">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Description</th>
                <th>Party</th>
                <th>Category</th>
                <th>Payment</th>
                <th>Treated as</th>
                <th className="text-right">Amount (FRW)</th>
              </tr>
            </thead>
            <tbody>
              {tabFiltered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">No entries match the selected filters.</td>
                </tr>
              ) : (
                tabFiltered.map((row) => {
                  const value = signed(row);
                  return (
                    <tr key={row.key} className="align-top">
                      <td className="whitespace-nowrap font-mono text-sm">
                        {row.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="whitespace-nowrap">
                        <span className={`border px-2 py-0.5 text-xs font-semibold ${TYPE_BADGE[row.type]}`}>{row.type}</span>
                      </td>
                      <td className="max-w-xs">
                        <div className="truncate font-semibold">{row.description}</div>
                        {row.invoiceRef && <div className="font-mono text-xs text-slate-500">{row.invoiceRef}</div>}
                      </td>
                      <td className="text-slate-700">{row.counterparty || '—'}</td>
                      <td className="text-slate-700">{row.category || '—'}</td>
                      <td className="whitespace-nowrap">
                        <div className="text-slate-700">{row.paymentMethod || '—'}</div>
                        {row.direction !== 'none' && (
                          <div className={`text-xs font-semibold ${row.cashMoved || row.creditState === 'paid' ? 'text-success' : 'text-warning'}`}>
                            {row.cashMoved
                              ? 'Paid'
                              : row.status === 'Cancelled'
                              ? 'Cancelled'
                              : row.creditState === 'paid'
                              ? 'Paid later'
                              : row.creditState === 'partial'
                              ? 'Partly paid'
                              : 'Not paid yet'}
                          </div>
                        )}
                      </td>
                      <td className="text-slate-700">
                        <div>{PNL_LABEL[row.pnl]}</div>
                        {row.note && <div className="text-xs text-slate-500">{row.note}</div>}
                      </td>
                      <td className="whitespace-nowrap text-right font-mono font-semibold">
                        {row.direction === 'none' ? (
                          <span className="text-slate-400">{row.amount ? formatRWF(row.amount) : '—'}</span>
                        ) : value >= 0 ? (
                          <span className="text-success">+{formatRWF(value)}</span>
                        ) : (
                          <span className="text-danger">-{formatRWF(Math.abs(value))}</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
