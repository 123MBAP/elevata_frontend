import type { Application, ApplicationPayment } from '../context/AppContext';

/** Methods a borrower can report a repayment with (no payment API yet: money moves outside Elevata). */
export const REPAYMENT_METHODS = [
  { id: 'MTN Mobile Money', label: 'MTN MoMo', kind: 'mobile' },
  { id: 'Airtel Money', label: 'Airtel Money', kind: 'mobile' },
  { id: 'Bank Transfer', label: 'Bank transfer', kind: 'bank' },
  { id: 'Bank Deposit', label: 'Deposit at a bank branch', kind: 'bank' },
] as const;

export const RWANDA_BANKS = [
  'Bank of Kigali',
  'I&M Bank Rwanda',
  'Equity Bank Rwanda',
  'Access Bank Rwanda',
  'Ecobank Rwanda',
  'BPR Bank Rwanda',
  'KCB Bank Rwanda',
  'NCBA Bank Rwanda',
  'GT Bank Rwanda',
  'Urwego Bank',
  'Other',
];

export const isMobileMethod = (method: string) => method === 'MTN Mobile Money' || method === 'Airtel Money';
export const isBankMethod = (method: string) => ['Bank Transfer', 'Bank Deposit', 'Cheque', 'Standing Order'].includes(method);

/** Submitted by the borrower and not yet confirmed or rejected by the lender. */
export const isPendingPayment = (p: ApplicationPayment) => p.status === 'Pending Approval';

export const pendingPayments = (app: Application) => (app.payments || []).filter(isPendingPayment);

export const pendingTotal = (app: Application) =>
  pendingPayments(app).reduce((sum, p) => sum + Number(p.amount || 0), 0);

/** Older records have no status: they were completed when recorded. */
export const paymentStatusOf = (p: ApplicationPayment) => p.status || 'Completed';
