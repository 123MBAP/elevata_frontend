/**
 * Equipment maintenance links.
 *
 * A "Machine / equipment maintenance" cash-out stores the machine it was for
 * in its metadata. These helpers read that link back so the equipment list
 * can show each machine's service history.
 */
import type { CashOutTransaction, SmeProfile } from './mockData';

export const MAINTENANCE_CATEGORY = 'Equipment Maintenance';

export interface MaintenanceMeta {
  equipmentId: string;
  equipmentName: string;
  maintenanceWork: string;
  serviceProvider?: string;
  nextServiceDate?: string;
}

export interface MaintenanceRecord extends MaintenanceMeta {
  id: string;
  date: string;
  amount: number;
  paymentMethod: string;
  description: string;
}

export interface RegisteredEquipment {
  id: string;
  name: string;
  category?: string;
}

/** Equipment saved on the business profile (operational.equipments). */
export const registeredEquipment = (sme: SmeProfile): RegisteredEquipment[] => {
  const list = (sme.operational as { equipments?: unknown } | undefined)?.equipments;
  if (!Array.isArray(list)) return [];
  return list
    .filter((e): e is RegisteredEquipment => !!e && typeof e === 'object' && typeof (e as RegisteredEquipment).id === 'string')
    .map((e) => ({ id: e.id, name: e.name || 'Unnamed equipment', category: e.category }));
};

const isMaintenance = (c: CashOutTransaction) =>
  !!c.metadata?.equipmentId && (c.status || 'Completed').toLowerCase() !== 'cancelled';

/** Maintenance payments grouped by equipment id, newest first. */
export const maintenanceByEquipment = (sme: SmeProfile): Map<string, MaintenanceRecord[]> => {
  const map = new Map<string, MaintenanceRecord[]>();
  (sme.cashOuts || []).filter(isMaintenance).forEach((c) => {
    const meta = c.metadata as MaintenanceMeta;
    const record: MaintenanceRecord = {
      id: String(c.id),
      date: c.date,
      amount: Number(c.amount) || 0,
      paymentMethod: c.paymentMethod,
      description: c.description,
      equipmentId: meta.equipmentId,
      equipmentName: meta.equipmentName,
      maintenanceWork: meta.maintenanceWork || c.description,
      serviceProvider: meta.serviceProvider,
      nextServiceDate: meta.nextServiceDate
    };
    map.set(meta.equipmentId, [...(map.get(meta.equipmentId) || []), record]);
  });
  map.forEach((list) => list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
  return map;
};

/** The service date to show: from the latest maintenance entry that set one. */
export const nextServiceDue = (records: MaintenanceRecord[] = []) => records.find((r) => r.nextServiceDate)?.nextServiceDate;
