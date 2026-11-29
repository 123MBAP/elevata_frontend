/**
 * Credit sales and the payments that settle them.
 *
 * A credit sale stays as recorded (not paid). Each payment received later is
 * a "Receivable collected" cash-in that stores the sale id in its metadata.
 * The balance still owed is the sale total minus those linked payments, so
 * cash is counted once: when the money actually arrives.
 */
import type { CashInTransaction, Sale, SmeProfile } from './mockData';
import { isCancelled, isSettled } from './ledgerClassification';

export const RECEIVABLE_COLLECTED = 'Receivable collected';

export type CreditState = 'unpaid' | 'partial' | 'paid';

export interface CreditSaleBalance {
  saleId: string;
  sale: Sale;
  total: number;
  collected: number;
  outstanding: number;
  state: CreditState;
  payments: CashInTransaction[];
}

const isCollection = (c: CashInTransaction) =>
  (c.category || c.reason || '').trim().toLowerCase() === RECEIVABLE_COLLECTED.toLowerCase() &&
  (c.status || 'Completed').toLowerCase() !== 'cancelled';

/** Payments linked to a sale, grouped by sale id. */
export const collectionsBySale = (cashIns: CashInTransaction[] = []) => {
  const map = new Map<string, CashInTransaction[]>();
  cashIns.filter(isCollection).forEach((c) => {
    const saleId = c.metadata?.saleId;
    if (saleId === undefined || saleId === null || saleId === '') return;
    const key = String(saleId);
    map.set(key, [...(map.get(key) || []), c]);
  });
  return map;
};

/** Every credit (not-yet-paid) sale with what has been collected on it. */
export const creditSaleBalances = (sme: SmeProfile): Map<string, CreditSaleBalance> => {
  const payments = collectionsBySale(sme.cashIns);
  const result = new Map<string, CreditSaleBalance>();
  (sme.sales || []).forEach((sale) => {
    if (isCancelled(sale.status) || isSettled(sale.status, sale.paymentMethod)) return;
    const saleId = String(sale.id);
    const linked = payments.get(saleId) || [];
    const total = Number(sale.total) || 0;
    const collected = linked.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
    const outstanding = Math.max(0, total - collected);
    result.set(saleId, {
      saleId,
      sale,
      total,
      collected,
      outstanding,
      state: outstanding <= 0 ? 'paid' : collected > 0 ? 'partial' : 'unpaid',
      payments: linked
    });
  });
  return result;
};

export const CREDIT_STATE_LABEL: Record<CreditState, string> = {
  unpaid: 'Not paid yet',
  partial: 'Partly paid',
  paid: 'Paid in full'
};
