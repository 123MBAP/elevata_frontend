export interface MonthlyFinancial {
  month: string;
  revenue: number;
  expenses: number;
  inflow: number;
  outflow: number;
}

export type MeasurementUnit = 'kgs' | 'meters' | 'm²' | 'l' | 'dozen' | 'pcs' | 'box' | 'bag' | 'tons' | 'packs' | 'pairs';

export interface ProductItem {
  id: string;
  name: string;
  description?: string;
  unit: string;
  unitPrice: number;
  costPrice?: number;
  stockQuantity: number;
  reorderLevel?: number;
  category?: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Overstock';
  createdAt?: string;
}

/** Changes allowed on a product. Purchased quantities and costs are never edited. */
export interface ProductUpdate extends Partial<Pick<ProductItem, 'name' | 'description' | 'unit' | 'category' | 'reorderLevel'>> {
  /** Corrects the stock entered when the product was created. */
  opening?: { quantity?: number; cost?: number };
  /** Adds a bring-in cost (transport, customs...) to the units left from a purchase. */
  addedCost?: { amount: number; purchaseId?: string };
}

/** A product as opened for editing. */
export interface EditableProduct extends ProductItem {
  opening: { quantity: number; sold: number; cost: number; costLocked: boolean };
  hasHistory: boolean;
}

export interface InventoryItem {
  id: string;
  name: string;
  stockLevel: number;
  unit?: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Overstock';
  daysRemaining: number;
  reorderPoint: number;
  unitPrice: number;
  costPrice?: number;
  category?: string;
  supplier?: string;
  description?: string;
}

export interface LoanDetails {
  status: 'Active' | 'None' | 'Pending';
  outstandingAmount: number;
  monthlyInstallment: number;
  interestRate: number;
  repaymentPeriodMonths: number;
  purpose?: string;
}

export interface SaleItemSnapshot {
  id?: string;
  productId?: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  total: number;
  /** e.g. { lineType: 'labour' } on a job card. */
  details?: { lineType?: 'labour' | 'part' | 'other' } | null;
  /** What the units sold cost (oldest stock first), saved with the sale; empty when unknown. */
  costTotal?: number | null;
}

export interface Sale {
  id: string | number;
  product: string;
  unit?: string;
  quantity: number;
  price: number;
  total: number;
  date: string;
  customer: string;
  status: 'Completed' | 'Processing' | 'Cancelled' | 'Pending' | 'Partial';
  items?: SaleItemSnapshot[];
  notes?: string;
  customerContact?: string;
  invoiceNumber?: string;
  paymentMethod?: string;
  /** Revenue-model details (project & stage, rental period, job card…); see lib/saleModels.ts. */
  details?: import('./saleModels').SaleDetails | null;
}

export interface Expense {
  id: string | number;
  description: string;
  category: string;
  amount: number;
  date: string;
}

export interface PurchaseItemSnapshot {
  id?: string;
  productId?: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface PurchaseTransaction {
  id: string | number;
  supplier: string;
  invoiceRef?: string;
  paymentMethod?: string;
  totalAmount: number;
  date: string;
  status: 'Completed' | 'Pending' | 'Partial';
  items?: PurchaseItemSnapshot[];
  notes?: string;
  /** Linked client project / milestone (Projects). */
  projectId?: string;
  milestoneId?: string;
}

export interface CashInTransaction {
  id: string | number;
  amount: number;
  source: string;
  reason: string;
  category?: string;
  paymentMethod: string;
  date: string;
  notes?: string;
  status?: string;
  metadata?: Record<string, any>;
  /** Client project this payment is for (Projects). */
  projectId?: string;
}

export interface CashOutTransaction {
  id: string | number;
  amount: number;
  category: string;
  description: string;
  paymentMethod: string;
  date: string;
  notes?: string;
  status?: string;
  metadata?: Record<string, any>;
  /** Linked client project / milestone (Projects). */
  projectId?: string;
  milestoneId?: string;
}

export interface OtherActivity {
  id: string | number;
  title: string;
  description?: string;
  date: string;
  status?: 'Planned' | 'In Progress' | 'Completed' | 'On Hold';
  moneyInvolved: boolean;
  amount?: number;
  paymentStatus?: 'Completed' | 'Pending' | 'Partial' | 'N/A';
  category?: string;
}

export interface SmeProfile {
  id: string;
  name: string;
  sector: 'Retail' | 'Agriculture' | 'Logistics' | 'Technology';
  /** Exact business category name (drives the category template). */
  businessType?: string;
  /** Sub-type key within the sector group, e.g. "car_rental" (narrows the template). */
  businessSubType?: string | null;
  /** Self-declared operational profile (staff, balance sheet, sectorDetails...). */
  operational?: Record<string, unknown>;
  ownerName: string;
  email: string;
  healthScore: number;
  healthTrend: 'up' | 'down' | 'stable';
  healthTrendPercent: number;
  currentBalance: number;
  borrowingCapacity: number;
  riskRating: 'Low' | 'Medium' | 'High';
  inventoryItems: InventoryItem[];
  loanDetails: LoanDetails;
  riskAlerts: { id: string; type: 'warning' | 'info' | 'danger'; text: string }[];
  monthlyData: MonthlyFinancial[];
  sales: Sale[];
  expenses: Expense[];
  purchases?: PurchaseTransaction[];
  cashIns?: CashInTransaction[];
  cashOuts?: CashOutTransaction[];
  otherActivities?: OtherActivity[];
  age: number;
}

export const formatRWF = (value: number): string => {
  return new Intl.NumberFormat('en-RW', {
    style: 'currency',
    currency: 'RWF',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value).replace('RWF', 'FRW'); // Standard local symbol representation
};
