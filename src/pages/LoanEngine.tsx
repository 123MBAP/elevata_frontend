import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { formatRWF } from '../lib/mockData';
import { Card, CardContent } from '../assets/components/ui/card';
import { Button } from '../assets/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine
} from 'recharts';
import {
  BrainCircuit,
  ArrowRight,
  BadgePercent,
  Sparkles,
  PieChart as PieIcon,
  ShieldAlert,
  Clock,
  Calendar,
  Lock,
  Unlock,
  Info,
  Database,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Check, Star,
} from 'lucide-react';
import { colors, chartSeries } from '../lib/tokens';

interface LoanRecommendation {
  amount: number;
  term: number;
  purpose: string;
  confidence: number;
  reason: string;
  impact: string;
}

interface FinancialInstitution {
  name: string;
  interestRate: number;
  maxTerm: number;
  minAmount: number;
  maxAmount: number;
  rating: number;
  approvalTime: string;
  specialFeatures: string[];
}

interface RepaymentSchedule {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  remainingBalance: number;
}

export default function LoanEngine() {
  const { user } = useAuth();
  const { activeSme } = useApp();

  // Sandbox simulation preview mode & notice
  const [allowSandboxPreview, setAllowSandboxPreview] = useState(false);
  const [lockedAttemptNotice, setLockedAttemptNotice] = useState(false);

  // Retrieve user registered date & compute platform tenure (operational patterns timeline)
  const registrationDate = useMemo(() => {
    if (user?.createdAt) return new Date(user.createdAt);
    if (user?.business && (user.business as any).createdAt) return new Date((user.business as any).createdAt);
    const stored = localStorage.getItem('elevata_user_registered_at');
    if (stored) return new Date(stored);
    // Fallback: recent registration timestamp (August 20, 2026) to reflect newly joined business
    return new Date('2026-08-20T08:00:00.000Z');
  }, [user]);

  const tenureMetrics = useMemo(() => {
    const now = new Date();
    const diffMs = Math.max(0, now.getTime() - registrationDate.getTime());
    const activeDays = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    const requiredDays = 90; // 3 months required
    const isUnderThreeMonths = activeDays < requiredDays;
    const remainingDays = Math.max(0, requiredDays - activeDays);
    const progressPercent = Math.min(100, Math.round((activeDays / requiredDays) * 100));

    const formattedRegDate = registrationDate.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });

    return {
      registrationDate,
      formattedRegDate,
      activeDays,
      requiredDays,
      isUnderThreeMonths,
      remainingDays,
      progressPercent
    };
  }, [registrationDate]);

  // Selected option & calculations states
  const [selectedLoan, setSelectedLoan] = useState<LoanRecommendation | null>(null);
  const [repaymentSchedule, setRepaymentSchedule] = useState<RepaymentSchedule[]>([]);
  const [institutions, setInstitutions] = useState<FinancialInstitution[]>([]);
  const [showDetails, setShowDetails] = useState(false);

  // Custom simulation inputs
  const [customAmount, setCustomAmount] = useState<number>(3000000);
  const [customTerm, setCustomTerm] = useState<number>(24);

  const handleSimulateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (customAmount <= 0) return;

    if (tenureMetrics.isUnderThreeMonths && !allowSandboxPreview) {
      setLockedAttemptNotice(true);
      return;
    }

    setLockedAttemptNotice(false);
    const customLoan: LoanRecommendation = {
      amount: customAmount,
      term: customTerm,
      purpose: 'Custom Simulated Loan Facility',
      confidence: Math.round(activeSme.healthScore * 0.95 > 98 ? 98 : activeSme.healthScore * 0.95),
      reason: `Simulated custom pricing structure for requested principal amount of ${formatRWF(customAmount)} amortized over ${customTerm} monthly installments.`,
      impact: `Yields quick liquid working buffer of ${formatRWF(customAmount)} to satisfy custom operational demands.`
    };
    calculateLoanPlan(customLoan);
  };

  // Map active SME details to loan calculations
  const creditScore = useMemo(() => {
    return Math.round(550 + (activeSme.healthScore / 100) * 280); // Maps 0-100 to 550-830
  }, [activeSme.healthScore]);

  const latestMonthlyData = useMemo(() => {
    if (activeSme.monthlyData && activeSme.monthlyData.length > 0) {
      return activeSme.monthlyData[activeSme.monthlyData.length - 1];
    }
    return { revenue: 5000000, expenses: 3500000 };
  }, [activeSme.monthlyData]);

  const monthlyRevenue = latestMonthlyData.revenue;
  const monthlyExpenses = latestMonthlyData.expenses;
  const disposableIncome = Math.max(0, monthlyRevenue - monthlyExpenses);
  const existingDebt = activeSme.loanDetails?.outstandingAmount || 0;

  // Score calculations
  const affordabilityScore = Math.max(
    0,
    Math.min(100, Math.round((disposableIncome / Math.max(1, monthlyRevenue)) * 100))
  );

  const riskScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        100 -
          ((creditScore - 300) / (850 - 300)) * 100 -
          Math.min(30, (existingDebt / Math.max(1, monthlyRevenue)) * 10)
      )
    )
  );

  // Financial institutions list in FRW
  const financialInstitutions: FinancialInstitution[] = [
    {
      name: 'AgriBusiness Bank',
      interestRate: 7.5,
      maxTerm: 60,
      minAmount: 2000000,
      maxAmount: 50000000,
      rating: 4.8,
      approvalTime: '2-3 days',
      specialFeatures: ['Agricultural focus', 'Grace periods', 'Seasonal payment plans']
    },
    {
      name: 'Kigali Commerce Lender',
      interestRate: 9.2,
      maxTerm: 36,
      minAmount: 1000000,
      maxAmount: 25000000,
      rating: 4.5,
      approvalTime: '1-2 days',
      specialFeatures: ['Fast approval', 'No land collateral needed', 'Flexible terms']
    },
    {
      name: 'Community Development Fund',
      interestRate: 6.8,
      maxTerm: 84,
      minAmount: 5000000,
      maxAmount: 100000000,
      rating: 4.7,
      approvalTime: '5-7 days',
      specialFeatures: ['Lower rates', 'Business mentoring', 'Networking opportunities']
    }
  ];

  // Dynamic AI Loan Recommendations scaled in FRW
  const loanRecommendations: LoanRecommendation[] = useMemo(() => {
    return [
      {
        amount: Math.round(monthlyRevenue * 3.5),
        term: 36,
        purpose: 'Equipment Modernization',
        confidence: Math.round(activeSme.healthScore * 1.05 > 98 ? 98 : activeSme.healthScore * 1.05),
        reason: `Your ${activeSme.sector.toLowerCase()} operation shows consistent growth trend. Modernizing machinery can increase overall throughput by 30%.`,
        impact: 'Expected to grow monthly turnover by 18% and optimize manual labor costs.'
      },
      {
        amount: Math.round(monthlyRevenue * 2.0),
        term: 24,
        purpose: 'Inventory & Supplies Stocking',
        confidence: Math.round(activeSme.healthScore * 1.1 > 99 ? 99 : activeSme.healthScore * 1.1),
        reason: `Avoid stockouts during peak seasons. Scaling your raw materials repository handles spikes in demand.`,
        impact: 'Will allow you to capture seasonal demands and lock wholesale supply discounts.'
      },
      {
        amount: Math.round(monthlyRevenue * 1.2),
        term: 12,
        purpose: 'Working Capital Buffer',
        confidence: 95,
        reason: 'Maintains healthy cash flow buffer for utilities and maintenance during low production periods.',
        impact: 'Smooths operational cash reserves, preserving liquidity levels.'
      }
    ];
  }, [monthlyRevenue, activeSme]);

  // Generate repayment schedule
  const calculateLoanPlan = (loan: LoanRecommendation) => {
    if (tenureMetrics.isUnderThreeMonths && !allowSandboxPreview) {
      setLockedAttemptNotice(true);
      return;
    }
    setLockedAttemptNotice(false);

    const P = loan.amount;
    const r = 8.5 / 100 / 12; // 8.5% average APR
    const n = loan.term;

    const monthlyPayment = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

    const schedule: RepaymentSchedule[] = [];
    let balance = P;

    for (let month = 1; month <= n; month++) {
      const interestPayment = balance * r;
      const principalPayment = monthlyPayment - interestPayment;
      balance -= principalPayment;

      schedule.push({
        month,
        payment: monthlyPayment,
        principal: principalPayment,
        interest: interestPayment,
        remainingBalance: balance > 0 ? balance : 0
      });
    }

    const suitableInstitutions = financialInstitutions.filter(
      inst => P >= inst.minAmount && P <= inst.maxAmount && loan.term <= inst.maxTerm
    );

    setSelectedLoan(loan);
    setRepaymentSchedule(schedule);
    setInstitutions(suitableInstitutions);
    setShowDetails(true);
  };

  // Chart data from SME profile
  const financialHealthData = useMemo(() => {
    return activeSme.monthlyData.map(d => ({
      month: d.month,
      revenue: d.revenue,
      expenses: d.expenses
    }));
  }, [activeSme.monthlyData]);

  const loanUsageData = [
    { name: 'Equipment', value: 45 },
    { name: 'Inventory', value: 25 },
    { name: 'Operating Cost', value: 20 },
    { name: 'Marketing', value: 10 }
  ];

  const PIE_COLORS = [colors.success, colors.brand, colors.warning, colors.axis];

  // Project impact data for the next (term + 12) months
  const projectedImpactData = useMemo(() => {
    if (!selectedLoan || repaymentSchedule.length === 0) return [];

    const monthlyInst = repaymentSchedule[0]?.payment || 0;
    const baseRevenue = monthlyRevenue;
    const baseExpenses = monthlyExpenses;
    const totalMonths = selectedLoan.term + 12;
    const data = [];

    // Month 0
    data.push({
      month: 'Month 0',
      revenue: Math.round(baseRevenue),
      expenses: Math.round(baseExpenses),
      netCashflow: Math.round(baseRevenue - baseExpenses),
      phase: 'Before Loan'
    });

    for (let m = 1; m <= totalMonths; m++) {
      const isRepaying = m <= selectedLoan.term;
      
      // Growth factor reaches +18% during repayment, peaks at +25% post-repayment
      const growthFactor = isRepaying
        ? 1 + (m / selectedLoan.term) * 0.18
        : 1.25;

      const projectedRev = baseRevenue * growthFactor;
      const projectedExp = isRepaying
        ? baseExpenses + monthlyInst
        : baseExpenses;

      data.push({
        month: `Month ${m}`,
        revenue: Math.round(projectedRev),
        expenses: Math.round(projectedExp),
        netCashflow: Math.round(projectedRev - projectedExp),
        phase: isRepaying ? 'Repayment Phase' : 'Post-Repayment'
      });
    }

    return data;
  }, [selectedLoan, repaymentSchedule, monthlyRevenue, monthlyExpenses]);

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-ink text-white p-3 border border-slate-700 rounded-lg shadow-lg text-xs font-mono">
          <p className="font-bold text-slate-350 border-b border-slate-700 pb-1 mb-1.5">{label}</p>
          <p className="text-emerald-400 font-medium">Revenue: {formatRWF(payload[0].value)}</p>
          <p className="text-rose-400 font-medium">Expenses: {formatRWF(payload[1].value)}</p>
        </div>
      );
    }
    return null;
  };

  const CustomProjectionTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const phase = payload[0].payload.phase;
      return (
        <div className="bg-ink text-white p-3 border border-slate-700 rounded-lg shadow-lg text-xs font-mono">
          <p className="font-bold text-slate-350 border-b border-slate-700 pb-1 mb-1.5">{label}</p>
          <p className="text-xs text-amber-400 font-bold mb-1 uppercase tracking-wider">{phase}</p>
          <p className="text-emerald-400 font-medium">Revenue: {formatRWF(payload[0].value)}</p>
          <p className="text-rose-400 font-medium">Expenses: {formatRWF(payload[1].value)}</p>
          <p className="text-brand-line font-bold border-t border-slate-700 pt-1 mt-1">
            Net Surplus: {formatRWF(payload[2].value)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 font-heading">Financing Advisory Workspace</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluate credit eligibility and simulated repayment timelines for <span className="text-emerald-600 font-bold">{activeSme.name}</span>.
          </p>
        </div>

        {/* Dynamic Credit Metrics */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex items-center gap-3">
            <div className="w-1.5 h-10 bg-emerald-500 rounded-full"></div>
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Affordability Index</span>
              <span className="text-sm font-bold text-slate-800 font-mono">{affordabilityScore}%</span>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex items-center gap-3">
            <div className="w-1.5 h-10 bg-rose-500 rounded-full"></div>
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Risk Projection</span>
              <span className="text-sm font-bold text-slate-800 font-mono">{riskScore}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3-MONTH OPERATIONAL TENURE FLAG ALERT BANNER */}
      {tenureMetrics.isUnderThreeMonths && (
        <div className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-rose-500/5 border-2 border-amber-500/30 rounded-2xl p-5 shadow-sm space-y-4">
          {/* Top Bar with Badge and Status */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200/60">
            <div className="flex items-start sm:items-center gap-3">
              <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-sm shrink-0 mt-0.5 sm:mt-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold uppercase tracking-wider rounded-md">
                    Operational Pattern Requirement
                  </span>
                  <span className="text-xs text-amber-800 font-bold font-mono">
                    {tenureMetrics.activeDays} / {tenureMetrics.requiredDays} Days Logged
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 font-heading mt-1">
                  Minimum 3-Month Operational History Required for AI Loan Underwriting
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-bold text-amber-900 bg-amber-100/90 px-3 py-1.5 rounded-lg border border-amber-300 flex items-center gap-1.5 font-mono shadow-sm">
                <Clock className="w-3.5 h-3.5 text-amber-700" />
                {tenureMetrics.remainingDays} Days to Live Simulation
              </span>
            </div>
          </div>

          {/* Explanatory Refined Message */}
          <div className="text-xs text-slate-700 leading-relaxed font-sans space-y-2">
            <p>
              Elevata's AI Underwriting Engine simulates loan facilities, affordability ceilings, and repayment schedules based on <strong>verified operational transaction patterns</strong>. Because your business registered on <strong>{tenureMetrics.formattedRegDate}</strong> ({tenureMetrics.activeDays} days active on platform), the system is actively collecting and analyzing your business cash flow velocity, sales seasonality, and inventory turnover before opening live credit underwriting.
            </p>
          </div>

          {/* Maturation Progress Bar & Key Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 bg-white/85 border border-amber-200/80 rounded-xl space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-xs uppercase tracking-wider font-bold text-slate-500">Registered Date</span>
              </div>
              <strong className="text-slate-900 block text-xs font-mono font-bold">
                {tenureMetrics.formattedRegDate}
              </strong>
            </div>

            <div className="p-3 bg-white/85 border border-amber-200/80 rounded-xl space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-xs uppercase tracking-wider font-bold text-slate-500">System Activity</span>
              </div>
              <strong className="text-slate-900 block text-xs font-mono font-bold">
                {tenureMetrics.activeDays} Days Active
              </strong>
            </div>

            <div className="p-3 bg-white/85 border border-amber-200/80 rounded-xl space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Database className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-xs uppercase tracking-wider font-bold text-slate-500">Required Milestone</span>
              </div>
              <strong className="text-slate-900 block text-xs font-mono font-bold">
                90 Days (3 Months)
              </strong>
            </div>

            <div className="p-3 bg-white/85 border border-amber-200/80 rounded-xl space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span className="uppercase tracking-wider">Pattern Maturity</span>
                <span className="text-amber-800 font-mono font-bold">{tenureMetrics.progressPercent}%</span>
              </div>
              <div className="w-full bg-amber-100 h-2 rounded-full overflow-hidden mt-1">
                <div
                  className="bg-gradient-to-r from-amber-500 to-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${tenureMetrics.progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Actionable Recommendations to build data & Sandbox Preview option */}
          <div className="p-3.5 bg-amber-50/70 border border-amber-200/90 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-amber-950">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="text-xs leading-snug">
                <strong>How to unlock underwriting:</strong> Continue recording daily POS sales, inventory receipts, and expense invoices to feed the credit assessment algorithm.
              </span>
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none bg-white px-3 py-1.5 rounded-lg border border-amber-300 text-amber-900 text-xs font-bold shrink-0 hover:bg-amber-50 transition shadow-sm">
              <input
                type="checkbox"
                checked={allowSandboxPreview}
                onChange={(e) => {
                  setAllowSandboxPreview(e.target.checked);
                  setLockedAttemptNotice(false);
                }}
                className="rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span className="inline-flex items-center gap-1">{allowSandboxPreview && <Check className="size-3.5" aria-hidden />}{allowSandboxPreview ? 'Sandbox Demo Mode Active' : 'Enable Sandbox Simulation Preview'}</span>
            </label>
          </div>

          {/* Inline Locked Attempt Warning */}
          {lockedAttemptNotice && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  <strong>Simulation Locked:</strong> Real credit underwriting requires 3 months (90 days) of operational pattern data. Enable <em>"Sandbox Simulation Preview"</em> above to test simulations with demo parameters.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAllowSandboxPreview(true)}
                className="px-2.5 py-1 bg-rose-600 text-white rounded-md text-xs font-bold hover:bg-rose-700 transition shrink-0 ml-2"
              >
                Enable Sandbox Mode
              </button>
            </div>
          )}
        </div>
      )}

      {/* Business Financial Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-150 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-emerald-600 animate-pulse" />
                <h3 className="text-sm font-bold text-slate-800 font-heading">Underwriting Parameters Overview</h3>
              </div>
              <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-100 uppercase">
                {activeSme.sector} Sector
              </span>
            </div>

            <CardContent className="p-5 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Credit score</span>
                  <span className="text-sm font-bold text-slate-800 mt-1 block font-mono">{creditScore}</span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Monthly Turnover</span>
                  <span className="text-sm font-bold text-emerald-600 mt-1 block font-mono truncate" title={formatRWF(monthlyRevenue)}>
                    {formatRWF(monthlyRevenue)}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Monthly Expenses</span>
                  <span className="text-sm font-bold text-rose-600 mt-1 block font-mono truncate" title={formatRWF(monthlyExpenses)}>
                    {formatRWF(monthlyExpenses)}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Outstanding Debt</span>
                  <span className="text-sm font-bold text-slate-800 mt-1 block font-mono truncate" title={formatRWF(existingDebt)}>
                    {formatRWF(existingDebt)}
                  </span>
                </div>
              </div>

              {/* Financial Trends Graph */}
              <div>
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-3">Six-Month Financial Trends</span>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={financialHealthData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={colors.line} />
                      <XAxis dataKey="month" stroke={colors.muted} className="text-xs font-mono" />
                      <YAxis stroke={colors.muted} className="text-xs font-mono" />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 11, fontFamily: 'monospace' }} />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke={colors.success}
                        name="Revenue"
                        strokeWidth={3}
                        dot={{ fill: colors.success, r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="expenses"
                        stroke={colors.danger}
                        name="Expenses"
                        strokeWidth={3}
                        dot={{ fill: colors.danger, r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Interactive Custom Simulator Widget Card */}
          <Card className="bg-white border-2 border-emerald-500/20 shadow-md rounded-2xl overflow-hidden text-slate-800 mt-6">
            <div className="p-5 border-b border-emerald-100 bg-emerald-50/40 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block">Interactive simulation</span>
                  <h3 className="text-sm font-bold text-slate-800 font-heading">Custom Loan Calculator</h3>
                </div>
              </div>

              {tenureMetrics.isUnderThreeMonths && (
                <span className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 border ${
                  allowSandboxPreview
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}>
                  {allowSandboxPreview ? (
                    <>
                      <Unlock className="w-3 h-3 text-emerald-600" />
                      <span>Sandbox Preview Active</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3 text-amber-600" />
                      <span>Live Underwriting Locked</span>
                    </>
                  )}
                </span>
              )}
            </div>

            <CardContent className="p-6">
              <form onSubmit={handleSimulateCustom} className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center text-xs">
                
                {/* Column 1: Amount (Span 5) */}
                <div className="md:col-span-5 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Amount to Borrow (FRW)
                  </label>
                  <input
                    type="number"
                    min="500000"
                    step="100000"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none text-slate-850 font-mono font-bold"
                    required
                  />
                  <span className="text-xs text-slate-500 font-mono block">
                    Simulating: <strong className="text-emerald-600 font-bold">{formatRWF(customAmount)}</strong>
                  </span>
                </div>

                {/* Column 2: Duration (Span 4) */}
                <div className="md:col-span-4 space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider text-slate-500">
                    <span>Repayment Term</span>
                    <span className="text-emerald-600 font-mono font-bold">{customTerm} Months</span>
                  </div>
                  <input
                    type="range"
                    min="6"
                    max="60"
                    step="6"
                    value={customTerm}
                    onChange={(e) => setCustomTerm(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                  <div className="flex justify-between text-xs text-slate-400 font-mono">
                    <span>6m</span>
                    <span>30m</span>
                    <span>60m</span>
                  </div>
                </div>

                {/* Column 3: Simulate Button (Span 3) */}
                <div className="md:col-span-3 pt-2 md:pt-4">
                  <Button
                    type="submit"
                    className={`w-full font-bold text-xs h-10 uppercase tracking-wider rounded-xl transition duration-200 border-none flex items-center justify-center gap-1.5 ${
                      tenureMetrics.isUnderThreeMonths && !allowSandboxPreview
                        ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-modal'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-modal'
                    }`}
                  >
                    {tenureMetrics.isUnderThreeMonths && !allowSandboxPreview ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked (3m Req)</span>
                      </>
                    ) : (
                      <span>{allowSandboxPreview ? 'Simulate (Sandbox)' : 'Simulate Plan'}</span>
                    )}
                  </Button>
                </div>

              </form>
            </CardContent>
          </Card>
        </div>

        {/* AI Recommendations Column */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4.5 h-4.5 text-emerald-500 animate-pulse" />
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest">AI Matched Suggestions</h4>
            </div>
            {tenureMetrics.isUnderThreeMonths && (
              <span className="text-xs text-amber-700 font-bold font-mono bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                {allowSandboxPreview ? 'Sandbox Active' : 'Maturing Data'}
              </span>
            )}
          </div>

          {loanRecommendations.map((loan, idx) => (
            <Card
              key={idx}
              className={`bg-white border hover:shadow transition duration-200 cursor-pointer overflow-hidden relative ${
                selectedLoan?.purpose === loan.purpose
                  ? 'border-emerald-500 ring-1 ring-emerald-500/10 bg-emerald-50/5'
                  : 'border-slate-200'
              }`}
              onClick={() => calculateLoanPlan(loan)}
            >
              <CardContent className="p-4 space-y-3.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded uppercase">
                    Option {idx + 1}
                  </span>
                  <span className="text-xs font-bold text-emerald-600 font-mono">
                    {loan.confidence}% Match
                  </span>
                </div>

                <div>
                  <span className="text-base font-bold text-slate-900 block font-mono">{formatRWF(loan.amount)}</span>
                  <span className="text-xs text-slate-500 font-semibold">{loan.term} Months · {loan.purpose}</span>
                </div>

                <p className="text-xs leading-relaxed text-slate-600 font-medium">
                  {loan.reason}
                </p>

                <div className="flex items-center justify-between text-xs font-bold pt-2 border-t border-slate-50">
                  {tenureMetrics.isUnderThreeMonths && !allowSandboxPreview ? (
                    <span className="text-amber-700 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-amber-600" />
                      <span>Unlocks after 90 days pattern</span>
                    </span>
                  ) : (
                    <span className="text-emerald-600">Analyze Loan Terms</span>
                  )}
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Loan Analysis Details Panel */}
      <AnimatePresence mode="wait">
        {showDetails && selectedLoan && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Overview & Allocation */}
            <Card className="bg-white border border-slate-200 shadow-lg overflow-hidden">
              <div className="p-5 border-b border-slate-150 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 font-heading">Advisory Simulation: {selectedLoan.purpose}</h3>
                      {tenureMetrics.isUnderThreeMonths && allowSandboxPreview && (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold uppercase rounded-md">
                          Sandbox Preview
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">Custom analysis computed at 8.5% p.a. average APR</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetails(false)}
                  className="text-slate-400 hover:text-slate-700 text-xs font-bold font-mono"
                >
                  Close Plan
                </button>
              </div>

              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl">
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Simulated Principal</span>
                    <span className="text-base font-mono font-bold text-slate-900 mt-1 block">{formatRWF(selectedLoan.amount)}</span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl">
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Term Duration</span>
                    <span className="text-base font-mono font-bold text-slate-900 mt-1 block">{selectedLoan.term} Months</span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl">
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Projected Impact</span>
                    <span className="text-xs font-bold text-emerald-600 mt-1 block leading-relaxed">{selectedLoan.impact}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Allocation Pie Chart */}
                  <div className="space-y-3">
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block flex items-center gap-1">
                      <PieIcon className="w-3.5 h-3.5 text-slate-400" />
                      Recommended Allocation Breakdown
                    </span>
                    <div className="h-60 flex items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={loanUsageData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={70}
                            paddingAngle={4}
                            dataKey="value"
                            label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
                            style={{ fontSize: 9, fontWeight: 'bold' }}
                          >
                            {loanUsageData.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => [`${value}%`, 'Allocation']} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Repayment Stats */}
                  <div className="space-y-3">
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block flex items-center gap-1">
                      <BadgePercent className="w-4 h-4 text-slate-400" />
                      Repayment Calculation Summary
                    </span>
                    <div className="space-y-3 pt-2">
                      <div className="flex justify-between items-center p-3 bg-slate-50 border border-slate-200/50 rounded-xl text-xs">
                        <span className="text-slate-500 font-medium">Monthly Installment:</span>
                        <span className="font-bold text-slate-900 font-mono">
                          {formatRWF(repaymentSchedule[0]?.payment || 0)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-slate-50 border border-slate-200/50 rounded-xl text-xs">
                        <span className="text-slate-500 font-medium">Cumulative Interest:</span>
                        <span className="font-bold text-rose-600 font-mono">
                          {formatRWF(repaymentSchedule.reduce((acc, curr) => acc + curr.interest, 0))}
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-slate-50 border border-slate-200/50 rounded-xl text-xs">
                        <span className="text-slate-500 font-medium">Aggregate Repayment:</span>
                        <span className="font-bold text-slate-900 font-mono">
                          {formatRWF(repaymentSchedule.reduce((acc, curr) => acc + curr.payment, 0))}
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-slate-50 border border-slate-200/50 rounded-xl text-xs">
                        <span className="text-slate-500 font-medium">Debt Service Coverage Ratio:</span>
                        <span className="font-bold text-emerald-600 font-mono">
                          {((repaymentSchedule[0]?.payment / disposableIncome) * 100).toFixed(1)}% of disposable income
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Projected Business Impact Chart */}
            <Card className="bg-white border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-150 bg-slate-50 flex justify-between items-center">
                <div>
                  <h3 className="text-xs font-bold text-slate-850 uppercase tracking-wider block">Projected Business Cash Flow Impact</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Visualizing monthly revenue, expenses, and net cashflow during repayment vs. post-repayment</p>
                </div>
              </div>
              <CardContent className="p-6">
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={projectedImpactData} margin={{ top: 15, right: 30, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={colors.line} />
                      <XAxis dataKey="month" stroke={colors.muted} className="text-xs font-mono" />
                      <YAxis stroke={colors.muted} className="text-xs font-mono" />
                      <Tooltip content={<CustomProjectionTooltip />} />
                      <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 11, fontFamily: 'monospace' }} />
                      
                      {/* Repayment Threshold */}
                      <ReferenceLine
                        x={`Month ${selectedLoan.term}`}
                        stroke={colors.warning}
                        strokeDasharray="4 4"
                        label={{
                          value: 'Loan Repaid',
                          fill: colors.warning,
                          position: 'top',
                          fontSize: 10,
                          fontWeight: 'bold'
                        }}
                      />

                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke={colors.success}
                        name="Projected Revenue"
                        strokeWidth={3}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="expenses"
                        stroke={colors.danger}
                        name="Projected Expenses (incl. Repayment)"
                        strokeWidth={3}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="netCashflow"
                        stroke={chartSeries[3]}
                        name="Net Monthly Surplus"
                        strokeWidth={4}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Phase Description Legend */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200/50">
                  <div className="space-y-1">
                    <span className="font-bold text-amber-600 block text-xs uppercase">Repayment Phase (Months 1 - {selectedLoan.term})</span>
                    <p className="text-slate-600 leading-relaxed font-sans">
                      Business turnover expands from capital investment, while monthly expenses include the installment of <strong className="text-slate-850">{formatRWF(repaymentSchedule[0]?.payment || 0)}</strong>.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="font-bold text-emerald-600 block text-xs uppercase">Post-Repayment (Months {selectedLoan.term + 1}+)</span>
                    <p className="text-slate-600 leading-relaxed font-sans">
                      Debt obligations cease, dropping monthly overhead back to normal. Modernization benefits sustain higher sales baseline, resulting in a net monthly cash surplus boost.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Repayment Schedule Ledger Table */}
            <Card className="bg-white border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-150 flex justify-between items-center bg-slate-50">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">Repayment Schedule (First 12 Months)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 border-b border-slate-150 font-bold uppercase">
                      <th className="py-3 px-6 font-semibold">Month</th>
                      <th className="py-3 px-6 font-semibold">Scheduled Payment</th>
                      <th className="py-3 px-6 font-semibold">Principal Repaid</th>
                      <th className="py-3 px-6 font-semibold">Interest Component</th>
                      <th className="py-3 px-6 font-semibold">Remaining Principal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 font-mono">
                    {repaymentSchedule.slice(0, 12).map((payment) => (
                      <tr key={payment.month} className="hover:bg-slate-50/50 transition">
                        <td className="py-3 px-6 font-bold text-slate-800">Month {payment.month}</td>
                        <td className="py-3 px-6 text-slate-700 font-bold">{formatRWF(payment.payment)}</td>
                        <td className="py-3 px-6 text-emerald-600 font-semibold">+{formatRWF(payment.principal)}</td>
                        <td className="py-3 px-6 text-rose-500">-{formatRWF(payment.interest)}</td>
                        <td className="py-3 px-6 text-slate-600">{formatRWF(payment.remainingBalance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Recommended Lenders */}
            {institutions.length > 0 && (
              <Card className="bg-white border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-150 bg-slate-50">
                  <h3 className="text-xs font-bold text-slate-850 uppercase tracking-wider">Matching Credit Institutions</h3>
                </div>
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {institutions.map((inst, index) => (
                      <div
                        key={index}
                        className="border border-slate-200 rounded-xl p-5 hover:shadow-md transition duration-200 flex flex-col justify-between"
                      >
                        <div className="space-y-3">
                          <div className="flex justify-between items-start">
                            <h4 className="font-bold text-xs text-slate-900 uppercase">{inst.name}</h4>
                            <span className="bg-amber-50 text-amber-600 border border-amber-100 text-xs px-2 py-0.5 rounded font-bold">
                              <Star className="mr-1 inline size-3 fill-current align-[-2px]" aria-hidden />{inst.rating}
                            </span>
                          </div>

                          <div className="space-y-2 text-xs pt-1 font-mono">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Interest APR:</span>
                              <span className="font-bold text-slate-850">{inst.interestRate}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Turnaround:</span>
                              <span className="font-bold text-slate-850">{inst.approvalTime}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Max Term:</span>
                              <span className="font-bold text-slate-850">{inst.maxTerm} Months</span>
                            </div>
                          </div>

                          <div className="border-t border-slate-100 pt-3">
                            <span className="text-xs text-slate-400 uppercase tracking-widest block font-bold mb-1.5">Special Features</span>
                            <ul className="text-xs text-slate-600 space-y-1 font-medium">
                              {inst.specialFeatures.map((feat, i) => (
                                <li key={i} className="flex items-center gap-1.5">
                                  <Check className="size-3 shrink-0 text-emerald-500" aria-hidden />
                                  {feat}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <button className="w-full mt-5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-855 text-white py-2 rounded-lg text-xs font-bold transition shadow-sm">
                          Apply with {inst.name.split(' ')[0]}
                        </button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}