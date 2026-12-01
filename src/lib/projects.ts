/**
 * Project profitability for contract businesses (construction, surveying,
 * design, events, media…).
 *
 * A project is identified by its name:
 *  - invoices carry it in `sale.details.projectName` (sales form);
 *  - materials purchases carry it as a "Project: <name>" segment in their notes
 *    (purchases have no metadata column; same convention as "Payment: X");
 *  - other costs (site labour, equipment hire, transport…) carry it in
 *    cash-out `metadata.projectName`.
 *
 * Figures are lifetime-to-date: a project's profit only makes sense over the
 * whole job, not one month of it.
 */
import { parseNoteFields } from './contacts';
import type { SmeProfile } from './mockData';
import { safeDate } from './ledger';
import { isCancelled } from './ledgerClassification';
import { creditSaleBalances } from './receivables';

export interface ProjectSummary {
  name: string;
  invoiced: number;
  invoices: number;
  /** Still owed by the client on this project's invoices. */
  outstanding: number;
  /** Part of what is owed that the client holds back as retention. */
  retentionHeld: number;
  materials: number;
  otherCosts: number;
  profit: number;
  /** profit ÷ invoiced, as a whole percent (null with nothing invoiced). */
  margin: number | null;
  contractValue: number;
  /** invoiced ÷ contract value, 0–100+ (null without a contract value). */
  billedPct: number | null;
  /** Latest "% of work done" recorded on an invoice. */
  percentComplete: number | null;
  lastStage?: string;
  lastActivity?: Date;
  saleIds: string[];
  purchaseIds: string[];
  cashOutIds: string[];
}

/** Project names are free text; trim and drop "|" so they survive the notes format. */
export const cleanProjectName = (name: string) => name.replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const key = (name: string) => cleanProjectName(name).toLowerCase();

/** Every project name used so far, most recent first (for pickers). */
export const knownProjects = (sme: SmeProfile): string[] => {
  const seen = new Map<string, { name: string; at: number }>();
  const add = (raw: unknown, date: string) => {
    if (typeof raw !== 'string' || !raw.trim()) return;
    const name = cleanProjectName(raw);
    const at = safeDate(date).getTime();
    const prev = seen.get(key(name));
    if (!prev || at > prev.at) seen.set(key(name), { name: prev?.name || name, at });
  };
  (sme.sales || []).forEach((s) => add(s.details?.projectName, s.date));
  (sme.purchases || []).forEach((p) => add(parseNoteFields(p.notes).project, p.date));
  (sme.cashOuts || []).forEach((c) => add(c.metadata?.projectName, c.date));
  return Array.from(seen.values())
    .sort((a, b) => b.at - a.at)
    .map((p) => p.name);
};

export const projectReport = (sme: SmeProfile): ProjectSummary[] => {
  const credit = creditSaleBalances(sme);
  const map = new Map<string, ProjectSummary & { lastInvoiceAt: number }>();
  const get = (raw: string) => {
    const name = cleanProjectName(raw);
    const k = key(name);
    if (!map.has(k)) {
      map.set(k, {
        name,
        invoiced: 0,
        invoices: 0,
        outstanding: 0,
        retentionHeld: 0,
        materials: 0,
        otherCosts: 0,
        profit: 0,
        margin: null,
        contractValue: 0,
        billedPct: null,
        percentComplete: null,
        saleIds: [],
        purchaseIds: [],
        cashOutIds: [],
        lastInvoiceAt: 0
      });
    }
    return map.get(k)!;
  };
  const touch = (p: ProjectSummary, date: Date) => {
    if (!p.lastActivity || date > p.lastActivity) p.lastActivity = date;
  };

  (sme.sales || []).forEach((sale) => {
    const d = sale.details;
    if (!d || typeof d.projectName !== 'string' || !d.projectName.trim() || isCancelled(sale.status)) return;
    const p = get(d.projectName);
    const date = safeDate(sale.date);
    const total = Number(sale.total) || 0;
    p.invoiced += total;
    p.invoices += 1;
    p.saleIds.push(String(sale.id));
    const owed = credit.get(String(sale.id))?.outstanding || 0;
    p.outstanding += owed;
    p.retentionHeld += Math.min(owed, Number(d.retention || 0));
    p.contractValue = Math.max(p.contractValue, Number(d.contractValue || 0));
    if (date.getTime() >= p.lastInvoiceAt) {
      p.lastInvoiceAt = date.getTime();
      if (d.stage) p.lastStage = String(d.stage);
      if (d.percentComplete !== undefined && d.percentComplete !== null && d.percentComplete !== '') p.percentComplete = Number(d.percentComplete);
    }
    touch(p, date);
  });

  (sme.purchases || []).forEach((purchase) => {
    const name = parseNoteFields(purchase.notes).project;
    if (!name || isCancelled(purchase.status)) return;
    const p = get(name);
    p.materials += Number(purchase.totalAmount) || 0;
    p.purchaseIds.push(String(purchase.id));
    touch(p, safeDate(purchase.date));
  });

  (sme.cashOuts || []).forEach((c) => {
    const name = c.metadata?.projectName;
    if (typeof name !== 'string' || !name.trim() || isCancelled(c.status)) return;
    const p = get(name);
    p.otherCosts += Number(c.amount) || 0;
    p.cashOutIds.push(String(c.id));
    touch(p, safeDate(c.date));
  });

  return Array.from(map.values())
    .map(({ lastInvoiceAt: _unused, ...p }) => {
      void _unused;
      const profit = p.invoiced - p.materials - p.otherCosts;
      return {
        ...p,
        profit,
        margin: p.invoiced > 0 ? Math.round((profit / p.invoiced) * 100) : null,
        billedPct: p.contractValue > 0 ? Math.round((p.invoiced / p.contractValue) * 100) : null
      };
    })
    .sort((a, b) => (b.lastActivity?.getTime() || 0) - (a.lastActivity?.getTime() || 0));
};
