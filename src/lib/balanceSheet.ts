/**
 * Generated balance sheet.
 *
 * The owner no longer types the balance sheet. It is built from what the
 * system already knows:
 *   - activities (sales, purchases, cash in / out)  → cash, receivables, payables, profit
 *   - products / stock                              → inventory
 *   - machinery & equipment (cost, date, service life) → fixed assets after depreciation
 *   - loans from Elevata lenders                    → loan balances and interest paid
 *
 * Equity is assets minus liabilities, split into what we can explain
 * (capital put in, drawings, profit kept) and a balancing line for the
 * opening position and anything not recorded.
 */
import type { Application } from '../context/AppContext';
import type { ProductItem, SmeProfile } from './mockData';
import { buildCostLookup, buildLedger, costOfSales, safeDate, type LedgerRow } from './ledger';

export interface BalanceSheetEquipment {
  id: string;
  name: string;
  category: string;
  /** Purchase cost (FRW). */
  value: number;
  condition?: string;
  /** YYYY-MM-DD the asset was bought / started being used. */
  acquiredOn?: string;
  /** Expected service life in years (straight-line depreciation). */
  usefulLifeYears?: number;
}

/** Suggested service life (years) per equipment category, used to prefill new lines. */
export const DEFAULT_USEFUL_LIFE: Record<string, number> = {
  'Technology & Computers': 3,
  'Storage & Refrigeration': 8,
  'Logistics & Transport': 5,
  'Power & Backup Energy': 8,
  'Manufacturing & Tools': 10,
  'Office Furniture & Fixtures': 8,
  'Agriculture & Processing': 10,
  'Other Assets': 5
};

export const suggestedLife = (category?: string) => DEFAULT_USEFUL_LIFE[category || ''] ?? 5;

const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

export interface EquipmentValuation {
  id: string;
  name: string;
  category: string;
  cost: number;
  acquiredOn?: string;
  usefulLifeYears?: number;
  yearsUsed: number;
  /** Depreciation charged so far. */
  depreciation: number;
  /** Cost minus depreciation. */
  bookValue: number;
  /** Years of service left (0 when fully used). */
  yearsLeft: number | null;
  status: 'In service' | 'Fully depreciated' | 'Written off' | 'Needs service life';
}

export const valueEquipment = (eq: BalanceSheetEquipment, asOf: Date = new Date()): EquipmentValuation => {
  const cost = Math.max(0, Number(eq.value) || 0);
  const life = Number(eq.usefulLifeYears) || 0;
  const acquired = eq.acquiredOn ? safeDate(eq.acquiredOn) : null;
  const yearsUsed = acquired ? Math.max(0, (asOf.getTime() - acquired.getTime()) / YEAR_MS) : 0;
  const base = { id: eq.id, name: eq.name, category: eq.category, cost, acquiredOn: eq.acquiredOn, usefulLifeYears: life || undefined, yearsUsed };

  if ((eq.condition || '').toLowerCase().startsWith('decommission')) {
    return { ...base, depreciation: cost, bookValue: 0, yearsLeft: 0, status: 'Written off' };
  }
  if (!life) {
    return { ...base, depreciation: 0, bookValue: cost, yearsLeft: null, status: 'Needs service life' };
  }
  const depreciation = Math.round(Math.min(cost, (cost * yearsUsed) / life));
  const yearsLeft = Math.max(0, life - yearsUsed);
  return {
    ...base,
    depreciation,
    bookValue: cost - depreciation,
    yearsLeft: Math.round(yearsLeft * 10) / 10,
    status: yearsLeft <= 0 ? 'Fully depreciated' : 'In service'
  };
};

/** Flat interest, charged up front — mirrors the backend application controller. */
export const getLoanTerms = (app: Application) => {
  const principal = app.disbursedAmount || app.approvedAmount || app.requestedAmount || 0;
  const rate = app.interestRate ?? 12;
  const term = app.termMonths || 12;
  const interest =
    app.interestTotal ??
    (app.totalPayable ? Math.max(0, app.totalPayable - (app.approvedAmount || principal)) : Math.round(principal * (rate / 100) * (term / 12)));
  const payable = app.totalPayable || principal + interest;
  return { principal, rate, term, interest, payable };
};

export const isDisbursedLoan = (app: Application) =>
  app.disbursed === true || app.status === 'Disbursed' || app.status === 'Completed' || Number(app.disbursedAmount || 0) > 0;

export interface LoanPosition {
  id: string;
  title: string;
  lender: string;
  principal: number;
  paid: number;
  principalRepaid: number;
  interestPaid: number;
  outstanding: number;
  dueWithin12Months: number;
}

export interface BalanceSheetLine {
  label: string;
  amount: number;
  hint?: string;
}

export interface BalanceSheet {
  asOf: Date;
  assets: { current: BalanceSheetLine[]; nonCurrent: BalanceSheetLine[]; totalCurrent: number; totalNonCurrent: number; total: number };
  liabilities: { current: BalanceSheetLine[]; nonCurrent: BalanceSheetLine[]; totalCurrent: number; totalNonCurrent: number; total: number };
  equity: { lines: BalanceSheetLine[]; total: number };
  equipment: EquipmentValuation[];
  loans: LoanPosition[];
  /** Figures other screens and lenders read (kept in the operational profile). */
  summary: {
    cash: number;
    currentAssets: number;
    fixedAssets: number;
    totalAssets: number;
    shortTermLiabilities: number;
    longTermLiabilities: number;
    totalLiabilities: number;
    ownerCapital: number;
    retainedProfit: number;
  };
  warnings: string[];
}

export interface BalanceSheetInput {
  sme: SmeProfile;
  products?: ProductItem[];
  applications?: Application[];
  equipment: BalanceSheetEquipment[];
  /** Cash the business had before it started recording activities in Elevata. */
  openingCash?: number;
  asOf?: Date;
  /** False for service businesses (purchases are expensed, no stock on the balance sheet). */
  tracksStock?: boolean;
}

const sum = <T,>(list: T[], pick: (item: T) => number) => list.reduce((s, item) => s + (pick(item) || 0), 0);
const byCategory = (rows: LedgerRow[], type: LedgerRow['type'], category: string) =>
  rows.filter((r) => r.type === type && (r.category || '').trim().toLowerCase() === category.toLowerCase());

export const buildBalanceSheet = ({ sme, products, applications = [], equipment, openingCash = 0, asOf = new Date(), tracksStock = true }: BalanceSheetInput): BalanceSheet => {
  const warnings: string[] = [];
  const rows = buildLedger(sme, products, { tracksStock }).filter((r) => r.date.getTime() <= asOf.getTime());

  // ---- Loans from Elevata lenders ----
  const loans: LoanPosition[] = applications.filter(isDisbursedLoan).map((app) => {
    const { principal, payable, term } = getLoanTerms(app);
    const completedPayments = (app.payments || []).filter((p) => p.status === 'Completed' && safeDate(p.paidAt).getTime() <= asOf.getTime());
    const paid = app.payments?.length ? sum(completedPayments, (p) => Number(p.amount)) : Number(app.totalPaid || 0);
    const principalShare = payable > 0 ? principal / payable : 1;
    const principalRepaid = Math.min(principal, Math.round(paid * principalShare));
    const outstanding = Math.max(0, principal - principalRepaid);
    const monthlyPrincipal = term > 0 ? principal / term : principal;
    return {
      id: app.id,
      title: app.opportunityTitle,
      lender: app.institution || 'Partner lender',
      principal,
      paid,
      principalRepaid,
      interestPaid: Math.max(0, paid - principalRepaid),
      outstanding,
      dueWithin12Months: Math.round(Math.min(outstanding, monthlyPrincipal * 12))
    };
  });
  const platformDisbursed = sum(loans, (l) => l.principal);
  const platformPaid = sum(loans, (l) => l.paid);
  const interestPaid = sum(loans, (l) => l.interestPaid);

  // ---- Cash ----
  const recordedCash = sum(rows.filter((r) => r.cashMoved), (r) => (r.direction === 'in' ? r.amount : r.direction === 'out' ? -r.amount : 0));
  const cash = Math.round(Number(openingCash || 0) + recordedCash + platformDisbursed - platformPaid);
  if (cash < 0) warnings.push('Cash is below zero: some money coming in has not been recorded, or the opening cash is missing.');

  // ---- Receivables / payables ----
  const unpaidSales = sum(rows.filter((r) => r.type === 'Sale' && r.direction === 'in' && !r.cashMoved), (r) => r.amount);
  const collected = sum(byCategory(rows, 'Cash In', 'Receivable collected'), (r) => r.amount);
  const receivables = Math.max(0, unpaidSales - collected);

  const unpaidPurchases = sum(rows.filter((r) => r.type === 'Purchase' && r.direction === 'out' && !r.cashMoved), (r) => r.amount);
  const settled = sum(byCategory(rows, 'Cash Out', 'Supplier Settlement'), (r) => r.amount);
  const payables = Math.max(0, unpaidPurchases - settled);

  const customerAdvances = sum(byCategory(rows, 'Cash In', 'Customer advance'), (r) => r.amount);

  // ---- Inventory at cost ----
  const costOf = buildCostLookup(products, sme);
  const stock = products?.length
    ? products.map((p) => ({ qty: Number(p.stockQuantity || 0), cost: costOf(p.id, p.name) }))
    : (sme.inventoryItems || []).map((i) => ({ qty: Number(i.stockLevel || 0), cost: costOf(i.id, i.name) }));
  // Service businesses expense materials when bought, so nothing is carried as stock.
  const inventory = tracksStock ? Math.round(sum(stock, (s) => s.qty * s.cost)) : 0;
  const stockWithoutCost = tracksStock ? stock.filter((s) => s.qty > 0 && !s.cost).length : 0;
  if (stockWithoutCost > 0) warnings.push(`${stockWithoutCost} product(s) in stock have no cost price, so stock is undervalued. Add cost prices in Business Activities.`);

  // ---- Machinery & equipment ----
  const valuations = equipment.filter((e) => Number(e.value) > 0).map((e) => valueEquipment(e, asOf));
  const equipmentCost = sum(valuations, (v) => v.cost);
  const depreciation = sum(valuations, (v) => v.depreciation);
  const missingLife = valuations.filter((v) => v.status === 'Needs service life').length;
  if (missingLife > 0) warnings.push(`${missingLife} equipment item(s) have no service life, so they are not depreciated. Add the expected years of service.`);
  const missingDate = equipment.filter((e) => Number(e.value) > 0 && !e.acquiredOn).length;
  if (missingDate > 0) warnings.push(`${missingDate} equipment item(s) have no purchase date; they are treated as bought today.`);

  // ---- Other (non-Elevata) loans recorded as cash in / out ----
  const otherLoanIn = sum(byCategory(rows, 'Cash In', 'Loan received'), (r) => r.amount);
  const otherLoanOut = sum(byCategory(rows, 'Cash Out', 'Loan Repayment'), (r) => r.amount);
  const otherLoans = Math.max(0, otherLoanIn - otherLoanOut);
  if (otherLoanOut > 0 && loans.length > 0) {
    warnings.push('You have Elevata loans and also "Loan repayment" cash-outs. Payments made in Elevata are already counted — record only repayments to other lenders as cash-outs.');
  }

  const loansCurrent = sum(loans, (l) => l.dueWithin12Months);
  const loansLongTerm = sum(loans, (l) => l.outstanding) - loansCurrent;

  // ---- Profit kept in the business (all time to the date) ----
  const revenue = sum(rows.filter((r) => r.pnl === 'revenue'), (r) => r.amount);
  const cogs = sum(rows, costOfSales);
  const opex = sum(rows.filter((r) => r.pnl === 'opex'), (r) => r.amount);
  const otherIncome = sum(rows.filter((r) => r.pnl === 'other_income'), (r) => r.amount);
  const retainedProfit = Math.round(revenue - cogs - opex + otherIncome - depreciation - interestPaid);

  const capitalIn = sum(byCategory(rows, 'Cash In', 'Owner capital injection'), (r) => r.amount);
  const drawings = sum(byCategory(rows, 'Cash Out', 'Owner Drawing'), (r) => r.amount);

  // ---- Statement ----
  const currentAssets: BalanceSheetLine[] = [
    { label: 'Cash & bank / mobile money', amount: cash, hint: 'Opening cash + money in − money out + loans received − loan payments' },
    { label: 'Money owed by customers', amount: receivables, hint: 'Credit sales not yet collected' },
    { label: 'Stock (at cost)', amount: inventory, hint: 'Units in stock × cost price' }
  ];
  const nonCurrentAssets: BalanceSheetLine[] = [
    { label: 'Machinery & equipment (cost)', amount: equipmentCost },
    { label: 'Less: depreciation to date', amount: -depreciation, hint: 'Cost spread over each item’s service life' }
  ];
  const currentLiabilities: BalanceSheetLine[] = [
    { label: 'Money owed to suppliers', amount: payables, hint: 'Credit purchases not yet paid' },
    { label: 'Customer advances', amount: customerAdvances, hint: 'Paid by customers before delivery' },
    { label: 'Loans — due within 12 months', amount: loansCurrent, hint: 'Principal still owed on Elevata loans' }
  ];
  const nonCurrentLiabilities: BalanceSheetLine[] = [
    { label: 'Loans — due after 12 months', amount: loansLongTerm },
    { label: 'Other loans (recorded in activities)', amount: otherLoans, hint: 'Loan received − loan repayment cash entries' }
  ];

  const totalCurrentAssets = sum(currentAssets, (l) => l.amount);
  const totalNonCurrentAssets = sum(nonCurrentAssets, (l) => l.amount);
  const totalAssets = totalCurrentAssets + totalNonCurrentAssets;
  const totalCurrentLiabilities = sum(currentLiabilities, (l) => l.amount);
  const totalNonCurrentLiabilities = sum(nonCurrentLiabilities, (l) => l.amount);
  const totalLiabilities = totalCurrentLiabilities + totalNonCurrentLiabilities;
  const totalEquity = totalAssets - totalLiabilities;
  const explained = capitalIn - drawings + retainedProfit;

  const equityLines: BalanceSheetLine[] = [
    { label: 'Capital put in by the owner', amount: capitalIn },
    { label: 'Less: owner drawings', amount: -drawings },
    { label: 'Profit kept in the business', amount: retainedProfit, hint: 'All-time profit after depreciation and loan interest' },
    {
      label: 'Opening position & unrecorded items',
      amount: totalEquity - explained,
      hint: 'Balancing line: what the business owned before using Elevata, plus anything not recorded'
    }
  ];

  return {
    asOf,
    assets: { current: currentAssets, nonCurrent: nonCurrentAssets, totalCurrent: totalCurrentAssets, totalNonCurrent: totalNonCurrentAssets, total: totalAssets },
    liabilities: {
      current: currentLiabilities,
      nonCurrent: nonCurrentLiabilities,
      totalCurrent: totalCurrentLiabilities,
      totalNonCurrent: totalNonCurrentLiabilities,
      total: totalLiabilities
    },
    equity: { lines: equityLines, total: totalEquity },
    equipment: valuations,
    loans,
    summary: {
      cash,
      currentAssets: totalCurrentAssets,
      fixedAssets: totalNonCurrentAssets,
      totalAssets,
      shortTermLiabilities: totalCurrentLiabilities,
      longTermLiabilities: totalNonCurrentLiabilities,
      totalLiabilities,
      ownerCapital: totalEquity,
      retainedProfit
    },
    warnings
  };
};
