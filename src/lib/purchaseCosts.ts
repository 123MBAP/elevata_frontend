/**
 * Extra costs on a purchase (landed costs).
 *
 * Money spent to get a purchase in — transport, loading, security, customs —
 * that is NOT paid to the supplier. Each is a cash-out with the category
 * below and the purchase id in its metadata, so the purchase can show its
 * true total cost (price + extra costs).
 */
import type { CashOutTransaction, ProductItem, PurchaseTransaction, SmeProfile } from './mockData';

export const PURCHASE_EXTRA_COST = 'Purchase Extra Cost';

export const PURCHASE_COST_TYPES = [
  'Transport / delivery',
  'Loading & offloading',
  'Security / escort',
  'Customs, taxes & clearing',
  'Storage / warehousing',
  'Packaging',
  'Other'
];

export interface PurchaseExtraCosts {
  total: number;
  items: CashOutTransaction[];
}

/** Extra costs grouped by purchase id. */
export const extraCostsByPurchase = (sme: SmeProfile): Map<string, PurchaseExtraCosts> => {
  const map = new Map<string, PurchaseExtraCosts>();
  (sme.cashOuts || [])
    .filter(
      (c) =>
        (c.category || '').toLowerCase() === PURCHASE_EXTRA_COST.toLowerCase() &&
        c.metadata?.purchaseId !== undefined &&
        (c.status || 'Completed').toLowerCase() !== 'cancelled'
    )
    .forEach((c) => {
      const key = String(c.metadata!.purchaseId);
      const entry = map.get(key) || { total: 0, items: [] };
      map.set(key, { total: entry.total + (Number(c.amount) || 0), items: [...entry.items, c] });
    });
  return map;
};

// ---------------------------------------------------------------------------
// Landed cost: add a bring-in cost to the cost price of the goods bought.
// ---------------------------------------------------------------------------

/** Costs of bringing stock in. Security / storage after arrival stay expenses by default. */
export const STOCK_COST_TYPES = new Set(['Transport / delivery', 'Loading & offloading', 'Customs, taxes & clearing', 'Packaging']);

export interface LandedCostLine {
  productId: string;
  name: string;
  /** Part of the cost given to this product (by value of the line). */
  share: number;
  stockOnHand: number;
  currentCost: number;
  newCost: number;
}

export interface LandedCostPlan {
  lines: LandedCostLine[];
  /** Part added to stock cost. */
  capitalized: number;
  /** Part that stays an expense (products no longer in stock or not in the catalogue). */
  expensed: number;
}

/**
 * Spreads `amount` over the purchase lines by value, then raises each
 * product's cost price by its share divided by the units now in stock.
 * Lines whose product has no stock left (already sold) stay as expense.
 */
export const planLandedCost = (purchase: PurchaseTransaction, amount: number, products: ProductItem[]): LandedCostPlan => {
  const items = purchase.items || [];
  const lineValue = (i: (typeof items)[number]) => Number(i.total) || Number(i.unitPrice) * Number(i.quantity) || 0;
  const base = items.reduce((sum, i) => sum + lineValue(i), 0);
  const lines: LandedCostLine[] = [];
  let capitalized = 0;
  items.forEach((item) => {
    const share = base > 0 ? Math.round((amount * lineValue(item)) / base) : 0;
    const product =
      products.find((p) => item.productId && String(p.id) === String(item.productId)) ||
      products.find((p) => p.name.trim().toLowerCase() === (item.productName || '').trim().toLowerCase());
    const stock = Number(product?.stockQuantity || 0);
    if (!product || stock <= 0 || share <= 0) return;
    const currentCost = Number(product.costPrice || 0);
    lines.push({
      productId: String(product.id),
      name: product.name,
      share,
      stockOnHand: stock,
      currentCost,
      newCost: Math.round(currentCost + share / stock)
    });
    capitalized += share;
  });
  return { lines, capitalized, expensed: Math.max(0, amount - capitalized) };
};

// ---------------------------------------------------------------------------
// Unit cost of each item once extra costs are included.
// ---------------------------------------------------------------------------

export interface PurchaseUnitCost {
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  /** Part of the extra costs given to this line (by value). */
  extraShare: number;
  /** (line total + extra share) ÷ quantity */
  landedUnitCost: number;
}

/** Spreads the purchase's extra costs over its lines by value and works out the real cost of one unit. */
export const purchaseUnitCosts = (purchase: PurchaseTransaction, extraTotal: number): PurchaseUnitCost[] => {
  const items = purchase.items || [];
  const value = (i: (typeof items)[number]) => Number(i.total) || Number(i.unitPrice) * Number(i.quantity) || 0;
  const base = items.reduce((sum, i) => sum + value(i), 0);
  return items.map((item) => {
    const lineTotal = value(item);
    const quantity = Number(item.quantity) || 0;
    const extraShare = base > 0 ? (extraTotal * lineTotal) / base : 0;
    return {
      name: item.productName,
      unit: item.unit || 'pcs',
      quantity,
      unitPrice: Number(item.unitPrice) || 0,
      lineTotal,
      extraShare: Math.round(extraShare),
      landedUnitCost: quantity > 0 ? Math.round((lineTotal + extraShare) / quantity) : 0
    };
  });
};
