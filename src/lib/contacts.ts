/**
 * Customer and supplier directory built from past records.
 *
 * There is no separate contacts table: every sale already stores the
 * customer's name and phone (and TIN, segment and location inside its notes),
 * and every purchase stores the supplier's name, TIN and phone in its notes.
 * These helpers collect them so a form can search by phone, TIN or name and
 * auto-fill instead of retyping.
 */
import type { SmeProfile } from './mockData';

export interface Contact {
  key: string;
  name: string;
  phone?: string;
  tin?: string;
  segment?: string;
  location?: string;
  /** Number of records with this contact. */
  uses: number;
  lastDate?: string;
}

/** Reads "Key: value | Key: value" notes written by the activity forms. */
export const parseNoteFields = (notes?: string) => {
  const out: Record<string, string> = {};
  (notes || '').split('|').forEach((part) => {
    const m = /^\s*([A-Za-z ]+):\s*(.+?)\s*$/.exec(part);
    if (m) out[m[1].trim().toLowerCase()] = m[2];
  });
  return out;
};

export const digitsOnly = (value?: string) => (value || '').replace(/\D/g, '');

/** Last 9 digits, so "+250 788 123 456" and "0788123456" match. */
const phoneKey = (value?: string) => digitsOnly(value).slice(-9);

const time = (d?: string) => {
  const t = d ? new Date(d).getTime() : 0;
  return Number.isNaN(t) ? 0 : t;
};

const addContact = (map: Map<string, Contact>, raw: Omit<Contact, 'key' | 'uses'>) => {
  const name = raw.name.trim();
  if (!name || /^walk-?in/i.test(name)) return;
  const tin = digitsOnly(raw.tin) ? raw.tin!.trim() : undefined;
  const phone = phoneKey(raw.phone) ? raw.phone!.trim() : undefined;
  const key = (tin && `tin:${digitsOnly(tin)}`) || (phone && `tel:${phoneKey(phone)}`) || `name:${name.toLowerCase()}`;
  const existing = map.get(key);
  if (!existing) {
    map.set(key, { ...raw, name, tin, phone, key, uses: 1 });
    return;
  }
  const newer = time(raw.lastDate) >= time(existing.lastDate);
  map.set(key, {
    key,
    name: newer ? name : existing.name,
    phone: (newer ? phone : existing.phone) || existing.phone || phone,
    tin: existing.tin || tin,
    segment: (newer ? raw.segment : existing.segment) || existing.segment || raw.segment,
    location: (newer ? raw.location : existing.location) || existing.location || raw.location,
    uses: existing.uses + 1,
    lastDate: newer ? raw.lastDate : existing.lastDate
  });
};

export const customerDirectory = (sme: SmeProfile): Contact[] => {
  const map = new Map<string, Contact>();
  (sme.sales || []).forEach((sale) => {
    const f = parseNoteFields(sale.notes);
    addContact(map, {
      name: sale.customer || '',
      phone: sale.customerContact,
      tin: f.tin,
      segment: f.segment,
      location: f.location,
      lastDate: sale.date
    });
  });
  return Array.from(map.values()).sort((a, b) => b.uses - a.uses);
};

export const supplierDirectory = (sme: SmeProfile): Contact[] => {
  const map = new Map<string, Contact>();
  (sme.purchases || []).forEach((purchase) => {
    const f = parseNoteFields(purchase.notes);
    addContact(map, {
      name: purchase.supplier || '',
      phone: f.contact,
      tin: f.tin,
      lastDate: purchase.date
    });
  });
  return Array.from(map.values()).sort((a, b) => b.uses - a.uses);
};

/** Matches by phone or TIN digits (3+ digits) or by part of the name. */
export const searchContacts = (list: Contact[], query: string, limit = 6): Contact[] => {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const qDigits = digitsOnly(q);
  return list
    .filter((c) => {
      if (qDigits.length >= 3 && (digitsOnly(c.phone).includes(qDigits) || digitsOnly(c.tin).includes(qDigits))) return true;
      return c.name.toLowerCase().includes(q);
    })
    .slice(0, limit);
};
