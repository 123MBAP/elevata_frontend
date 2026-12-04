/**
 * Asset performance: what each registered machine, vehicle or property earns
 * and costs.
 *
 * Links (all optional, made when recording activities):
 *  - a sale stores the asset that earned it in `details.assetId`
 *    (rental and trip businesses pick it on the sales form);
 *  - a maintenance cash-out stores `metadata.equipmentId` (see maintenance.ts);
 *  - any other running cost (fuel, insurance, tyres…) stores `metadata.assetId`.
 */
import type { SmeProfile } from './mockData';
import { safeDate } from './ledger';
import { isCancelled } from './ledgerClassification';
import { registeredEquipment, type RegisteredEquipment } from './maintenance';

/** Revenue models whose sales are earned by a specific asset. */
export const ASSET_EARNING_MODELS = new Set(['rental', 'trips']);

export interface AssetPerformance {
  asset: RegisteredEquipment;
  revenue: number;
  /** Number of linked sales (rentals / trips). */
  jobs: number;
  /** Days the asset was in use within the period. */
  daysUsed: number;
  /** daysUsed ÷ days in the period, 0–100. */
  utilisation: number;
  maintenanceCost: number;
  runningCost: number;
  /** revenue − maintenance − running costs. */
  net: number;
  lastUsed?: Date;
  saleIds: string[];
  cashOutIds: string[];
}

export interface AssetPerformanceReport {
  assets: AssetPerformance[];
  periodDays: number;
  totals: { revenue: number; maintenanceCost: number; runningCost: number; net: number };
  /** Revenue in the period from sales not linked to any asset. */
  unlinkedRevenue: number;
}

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayKey = (d: Date) => startOfDay(d).toISOString().slice(0, 10);

/** Days of [start, end) that fall inside [from, to] (inclusive calendar days). */
const overlapDays = (start: Date, end: Date, from: Date, to: Date) => {
  const a = Math.max(startOfDay(start).getTime(), startOfDay(from).getTime());
  const b = Math.min(startOfDay(end).getTime(), startOfDay(to).getTime() + DAY);
  return Math.max(0, Math.round((b - a) / DAY));
};

const notCancelled = (status?: string) => !isCancelled(status);

export const assetPerformance = (sme: SmeProfile, from: Date, to: Date): AssetPerformanceReport => {
  const assets = registeredEquipment(sme);
  const periodDays = Math.max(1, Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY) + 1);
  const inPeriod = (d: Date) => d >= startOfDay(from) && d <= new Date(startOfDay(to).getTime() + DAY - 1);

  const byId = new Map<string, AssetPerformance & { usedDays: Set<string>; rentalDays: number }>();
  assets.forEach((asset) =>
    byId.set(asset.id, {
      asset,
      revenue: 0,
      jobs: 0,
      daysUsed: 0,
      utilisation: 0,
      maintenanceCost: 0,
      runningCost: 0,
      net: 0,
      saleIds: [],
      cashOutIds: [],
      usedDays: new Set(),
      rentalDays: 0
    })
  );

  let unlinkedRevenue = 0;
  (sme.sales || []).forEach((sale) => {
    if (!notCancelled(sale.status)) return;
    const details = sale.details;
    const start = details?.startDate ? safeDate(String(details.startDate)) : null;
    const end = details?.endDate ? safeDate(String(details.endDate)) : null;
    const saleDate = safeDate(sale.date);
    const assetId = details?.assetId ? String(details.assetId) : '';
    const entry = assetId ? byId.get(assetId) : undefined;
    // Revenue follows the sale date (same as Profit & Loss); days in use follow the
    // rental period, so a rental spanning two months counts its days in each.
    const rentalOverlap = start && end ? overlapDays(start, end, from, to) : 0;
    const soldInPeriod = inPeriod(saleDate);
    if (!soldInPeriod && rentalOverlap === 0) return;
    if (!entry) {
      if (soldInPeriod) unlinkedRevenue += Number(sale.total) || 0;
      return;
    }
    if (soldInPeriod) {
      entry.revenue += Number(sale.total) || 0;
      entry.jobs += 1;
      entry.saleIds.push(String(sale.id));
    }
    if (start && end) entry.rentalDays += rentalOverlap;
    else entry.usedDays.add(dayKey(saleDate));
    const used = start && end ? (end < to ? end : to) : saleDate;
    if (!entry.lastUsed || used > entry.lastUsed) entry.lastUsed = used;
  });

  (sme.cashOuts || []).forEach((c) => {
    if (!notCancelled(c.status)) return;
    if (!inPeriod(safeDate(c.date))) return;
    const maintId = c.metadata?.equipmentId ? String(c.metadata.equipmentId) : '';
    const runId = c.metadata?.assetId ? String(c.metadata.assetId) : '';
    const amount = Number(c.amount) || 0;
    const maint = maintId ? byId.get(maintId) : undefined;
    const run = runId ? byId.get(runId) : undefined;
    if (maint) {
      maint.maintenanceCost += amount;
      maint.cashOutIds.push(String(c.id));
    } else if (run) {
      run.runningCost += amount;
      run.cashOutIds.push(String(c.id));
    }
  });

  const list: AssetPerformance[] = Array.from(byId.values()).map(({ usedDays, rentalDays, ...a }) => {
    const daysUsed = Math.min(periodDays, rentalDays + usedDays.size);
    return {
      ...a,
      daysUsed,
      utilisation: Math.round((daysUsed / periodDays) * 100),
      net: a.revenue - a.maintenanceCost - a.runningCost
    };
  });
  list.sort((a, b) => b.net - a.net);

  const totals = list.reduce(
    (t, a) => ({
      revenue: t.revenue + a.revenue,
      maintenanceCost: t.maintenanceCost + a.maintenanceCost,
      runningCost: t.runningCost + a.runningCost,
      net: t.net + a.net
    }),
    { revenue: 0, maintenanceCost: 0, runningCost: 0, net: 0 }
  );

  return { assets: list, periodDays, totals, unlinkedRevenue };
};
