/**
 * Unified activities ledger.
 *
 * Turns every recorded activity (sales, purchases, cash in, cash out, older
 * expenses, milestones) into one list of classified money movements. Used by
 * the financial reports and by the generated balance sheet, so both always
 * read the same numbers.
 */
import type { ProductItem, SmeProfile } from './mockData';
import {
  classifyCashIn,
  classifyCashOut,
  isCancelled,
  isSettled,
  type CashFlowClass,
  type PnlClass
} from './ledgerClassification';
import { creditPurchaseBalances, creditSaleBalances, type CreditState } from './receivables';
import { saleHeadline } from './saleModels';

export type RowType = 'Sale' | 'Purchase' | 'Cash In' | 'Cash Out' | 'Expense' | 'Activity';

export type LedgerRow = {
  key: string;
  date: Date;
  type: RowType;
  description: string;
  counterparty?: string;
  category?: string;
  invoiceRef?: string;
  paymentMethod?: string;
  status: string;
  /** Always positive; direction tells which way it moved. */
  amount: number;
  direction: 'in' | 'out' | 'none';
  pnl: PnlClass;
  cashFlow: CashFlowClass;
  /** True when money actually changed hands (not credit / pending / cancelled). */
  cashMoved: boolean;
  /** Cost of the goods sold on this sale (sales only). */
  cogs: number;
  /** Sale lines whose cost price is unknown. */
  cogsMissingLines: number;
  /** Credit sales only: how far later payments have settled it. */
  creditState?: CreditState;
  note?: string;
};

/**
 * Cost of sales carried by a row: the cost of goods on a sale (stock businesses),
 * or the whole purchase for businesses that do not keep stock (materials and
 * supplies used to deliver a service are a cost as soon as they are bought).
 */
export const costOfSales = (row: Pick<LedgerRow, 'cogs' | 'pnl' | 'amount'>) => row.cogs + (row.pnl === 'cogs' ? row.amount : 0);

export interface LedgerOptions {
  /** False for service businesses: purchases are expensed when bought instead of becoming stock. Default true. */
  tracksStock?: boolean;
}

export const safeDate = (value: string | undefined) => {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date() : date;
};

/** Cost price lookup (by product id, then by name) used for cost of goods sold and stock value. */
export const buildCostLookup = (products: ProductItem[] | undefined, sme: SmeProfile) => {
  const byId = new Map<string, number>();
  const byName = new Map<string, number>();
  (products || []).forEach((p) => {
    const cost = Number(p.costPrice || 0);
    if (cost > 0) {
      byId.set(String(p.id), cost);
      byName.set(p.name.trim().toLowerCase(), cost);
    }
  });
  (sme.inventoryItems || []).forEach((item) => {
    const cost = Number(item.costPrice || 0);
    if (cost > 0 && !byId.has(String(item.id))) byId.set(String(item.id), cost);
    if (cost > 0 && !byName.has(item.name.trim().toLowerCase())) byName.set(item.name.trim().toLowerCase(), cost);
  });
  return (productId?: string, name?: string) =>
    (productId && byId.get(String(productId))) || (name && byName.get(name.trim().toLowerCase())) || 0;
};

/** Every money movement, classified, newest first. */
export const buildLedger = (sme: SmeProfile, products?: ProductItem[], options: LedgerOptions = {}): LedgerRow[] => {
  const noStock = options.tracksStock === false;
  const costLookup = buildCostLookup(products, sme);
  const credit = creditSaleBalances(sme);
  const bills = creditPurchaseBalances(sme);
  const rows: LedgerRow[] = [];

  (sme.sales || []).forEach((sale) => {
    const cancelled = isCancelled(sale.status);
    let cogs = 0;
    let missing = 0;
    const items = sale.items?.length
      ? sale.items
      : [{ productName: sale.product, quantity: sale.quantity, unitPrice: sale.price, unit: sale.unit || 'pcs', total: sale.total }];
    if (!noStock) items.forEach((item) => {
      // Labour on a job card has no stock cost, so it is never "missing" one.
      if ((item as { details?: { lineType?: string } | null }).details?.lineType === 'labour') return;
      const savedCost = Number((item as { costTotal?: number | null }).costTotal || 0);
      if (savedCost > 0) {
        cogs += savedCost;
        return;
      }
      const unitCost = costLookup((item as { productId?: string }).productId, item.productName);
      if (unitCost > 0) cogs += unitCost * Number(item.quantity || 0);
      else missing += 1;
    });
    rows.push({
      key: `sale-${sale.id}`,
      date: safeDate(sale.date),
      type: 'Sale',
      description: saleHeadline(sale),
      counterparty: sale.customer,
      category: sale.status || 'Completed',
      invoiceRef: sale.invoiceNumber,
      paymentMethod: sale.paymentMethod || 'Cash',
      status: sale.status || 'Completed',
      amount: Number(sale.total) || 0,
      direction: cancelled ? 'none' : 'in',
      pnl: cancelled ? 'none' : 'revenue',
      cashFlow: 'operating',
      cashMoved: !cancelled && isSettled(sale.status, sale.paymentMethod),
      cogs: cancelled ? 0 : cogs,
      cogsMissingLines: cancelled ? 0 : missing,
      creditState: credit.get(String(sale.id))?.state,
      note: cancelled
        ? 'Cancelled'
        : credit.get(String(sale.id))?.state === 'paid'
        ? 'Credit sale — paid later in full'
        : credit.get(String(sale.id))?.state === 'partial'
        ? `Credit sale — ${credit.get(String(sale.id))!.outstanding.toLocaleString()} FRW still owed`
        : !isSettled(sale.status, sale.paymentMethod)
        ? 'Not paid yet — owed by customer'
        : undefined
    });
  });

  (sme.purchases || []).forEach((purchase) => {
    const cancelled = isCancelled(purchase.status);
    const first = purchase.items?.[0];
    rows.push({
      key: `purchase-${purchase.id}`,
      date: safeDate(purchase.date),
      type: 'Purchase',
      description: first ? `${first.productName}${purchase.items!.length > 1 ? ` (+${purchase.items!.length - 1} items)` : ''}` : 'Stock purchase',
      counterparty: purchase.supplier,
      category: noStock ? 'Materials & supplies' : 'Stock / inventory',
      invoiceRef: purchase.invoiceRef,
      paymentMethod: purchase.paymentMethod || 'Cash',
      status: purchase.status || 'Completed',
      amount: Number(purchase.totalAmount) || 0,
      direction: cancelled ? 'none' : 'out',
      // Stock bought becomes inventory; it is expensed (as COGS) only when sold.
      // Without stock, materials and supplies are a cost of services right away.
      pnl: cancelled ? 'none' : noStock ? 'cogs' : 'none',
      cashFlow: 'operating',
      cashMoved: !cancelled && isSettled(purchase.status, purchase.paymentMethod),
      cogs: 0,
      cogsMissingLines: 0,
      creditState: bills.get(String(purchase.id))?.state,
      note:
        bills.get(String(purchase.id))?.state === 'paid'
          ? 'Credit purchase — paid later in full'
          : bills.get(String(purchase.id))?.state === 'partial'
          ? `Credit purchase — ${bills.get(String(purchase.id))!.outstanding.toLocaleString()} FRW still owed`
          : !isSettled(purchase.status, purchase.paymentMethod)
          ? 'Not paid yet — owed to supplier'
          : noStock
          ? 'Cost of services (materials & supplies)'
          : 'Added to stock; cost counted when sold'
    });
  });

  (sme.cashIns || []).forEach((cash) => {
    const cls = classifyCashIn(cash.category || cash.reason);
    rows.push({
      key: `cashin-${cash.id}`,
      date: safeDate(cash.date),
      type: 'Cash In',
      description: cash.reason,
      counterparty: cash.source,
      category: cash.category || cash.reason,
      invoiceRef: (cash.metadata?.reference as string) || undefined,
      paymentMethod: cash.paymentMethod || 'Bank Transfer',
      status: cash.status || 'Completed',
      amount: Number(cash.amount) || 0,
      direction: 'in',
      pnl: cls.pnl,
      cashFlow: cls.cashFlow,
      cashMoved: isSettled(cash.status),
      cogs: 0,
      cogsMissingLines: 0,
      note: cash.metadata?.invoiceNumber ? `For sale ${cash.metadata.invoiceNumber}` : cls.note
    });
  });

  (sme.cashOuts || []).forEach((cash) => {
    const cls = classifyCashOut(cash.category);
    const base = {
      date: safeDate(cash.date),
      type: 'Cash Out' as const,
      description: cash.description,
      counterparty: (cash.metadata?.payee as string) || undefined,
      category: cash.category || 'Expense',
      invoiceRef: (cash.metadata?.voucherRef as string) || undefined,
      paymentMethod: cash.paymentMethod || 'Cash',
      status: cash.status || 'Completed',
      direction: 'out' as const,
      cashFlow: cls.cashFlow,
      cashMoved: isSettled(cash.status),
      cogs: 0,
      cogsMissingLines: 0
    };
    const amount = Number(cash.amount) || 0;
    // Landed cost: the part added to stock cost is not an expense now (it becomes cost of goods when sold).
    const capitalized = cash.metadata?.capitalize ? Math.min(amount, Number(cash.metadata.capitalizedAmount) || 0) : 0;
    if (capitalized > 0) {
      rows.push({ ...base, key: `cashout-${cash.id}`, amount: capitalized, pnl: 'none', note: 'Added to stock cost (landed cost)' });
      if (amount - capitalized > 0) {
        rows.push({ ...base, key: `cashout-${cash.id}-exp`, amount: amount - capitalized, pnl: 'opex', note: 'Part for goods already sold — expense' });
      }
      return;
    }
    rows.push({ ...base, key: `cashout-${cash.id}`, amount, pnl: cls.pnl, note: cls.note });
  });

  (sme.expenses || []).forEach((expense) => {
    rows.push({
      key: `expense-${expense.id}`,
      date: safeDate(expense.date),
      type: 'Expense',
      description: expense.description,
      category: expense.category,
      status: 'Completed',
      amount: Number(expense.amount) || 0,
      direction: 'out',
      pnl: 'opex',
      cashFlow: 'operating',
      cashMoved: true,
      cogs: 0,
      cogsMissingLines: 0
    });
  });

  // Milestones are shown in the activity log only; their value is a budget, not a movement of money.
  (sme.otherActivities || []).forEach((act) => {
    rows.push({
      key: `activity-${act.id}`,
      date: safeDate(act.date),
      type: 'Activity',
      description: act.title,
      category: act.category,
      status: act.status || 'Completed',
      amount: Number(act.amount) || 0,
      direction: 'none',
      pnl: 'none',
      cashFlow: 'operating',
      cashMoved: false,
      cogs: 0,
      cogsMissingLines: 0,
      note: act.amount ? 'Budget / contract value — record the actual payment as Cash In or Cash Out' : undefined
    });
  });

  return rows.sort((a, b) => b.date.getTime() - a.date.getTime());
};
