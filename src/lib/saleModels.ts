/**
 * Revenue-model specific sale details.
 *
 * Every sale keeps its normal line items (what was billed). On top of that, a
 * business whose revenue model is not plain trading records the facts that make
 * its sale meaningful: the project and stage for a contractor, the rental period
 * for a car-hire firm, the vehicle and job for a garage, and so on. They are
 * stored as `details` on the sale (and `details.lineType` on each line) and never
 * change the amounts.
 */
import type { RevenueModel } from './categoryTemplate';
import type { Sale } from './mockData';

export type SaleDetailValue = string | number | null | undefined;
export type SaleDetails = { model: RevenueModel } & Record<string, SaleDetailValue>;

export type LineType = 'labour' | 'part' | 'other';
export const LINE_TYPES: { value: LineType; label: string }[] = [
  { value: 'labour', label: 'Labour' },
  { value: 'part', label: 'Part' },
  { value: 'other', label: 'Other' }
];

export interface SaleField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select';
  options?: string[];
  required?: boolean;
  placeholder?: string;
  help?: string;
  /** Different label for some sub-types. */
  labelFor?: Record<string, string>;
  placeholderFor?: Record<string, string>;
  /** Only shown for these sub-types. */
  onlyFor?: string[];
  /** Required only for these sub-types. */
  requiredFor?: string[];
  defaultValue?: string;
}

export interface SaleModelConfig {
  /** Title of the details block. */
  title: string;
  fields: SaleField[];
  /** Label for the existing location field. */
  locationLabel: string;
  /** Line-item table column labels. */
  columns: { item: string; quantity: string; price: string };
  /** The sale is earned by one registered asset (vehicle, machine, property), picked from the register. */
  asset?: { label: string; labelFor?: Record<string, string> };
}

const DEFAULT_COLUMNS = { item: 'Product / Item from Master Catalog', quantity: 'Quantity', price: 'Unit Price (FRW)' };

export const SALE_MODEL_CONFIG: Partial<Record<RevenueModel, SaleModelConfig>> = {
  project: {
    title: 'Project & stage billed',
    locationLabel: 'Site location',
    columns: { item: 'Work item / BOQ line', quantity: 'Quantity', price: 'Rate (FRW)' },
    fields: [
      {
        key: 'projectName',
        label: 'Project / contract',
        type: 'text',
        required: true,
        placeholder: 'e.g. Gacuriro residential house',
        labelFor: { surveying: 'Assignment / plot (UPI)', events: 'Event', media: 'Production / shoot' },
        placeholderFor: { surveying: 'e.g. Plot UPI 1/02/03/04/1234 boundary survey', events: 'e.g. Wedding at Kigali Serena, 12 Dec' }
      },
      {
        key: 'stage',
        label: 'What this invoice is for',
        type: 'select',
        required: true,
        options: ['Advance payment', 'Stage / interim payment', 'Final payment', 'Full contract (one invoice)', 'Variation / extra work', 'Retention release'],
        defaultValue: 'Full contract (one invoice)'
      },
      { key: 'percentComplete', label: 'Work done so far (%)', type: 'number', placeholder: '0–100' },
      { key: 'contractValue', label: 'Total contract value (FRW)', type: 'number' },
      {
        key: 'retention',
        label: 'Retention kept by client (FRW)',
        type: 'number',
        help: 'Part of this invoice the client holds back until handover. Record the invoice on credit, then collect it through Cash In when released.',
        onlyFor: ['building', 'civil_works', 'finishing', 'design', 'property_development']
      }
    ]
  },
  rental: {
    title: 'Rental period',
    locationLabel: 'Where the asset is used',
    asset: {
      label: 'Asset rented',
      labelFor: { car_rental: 'Vehicle rented', machinery_hire: 'Machine hired', property_rental: 'Property / unit', storage: 'Store / space' }
    },
    columns: { item: 'Rental item', quantity: 'Quantity (days, months…)', price: 'Rate (FRW)' },
    fields: [
      { key: 'startDate', label: 'Rented from', type: 'date', required: true, labelFor: { property_rental: 'Rent period from' } },
      { key: 'endDate', label: 'Returned / rented until', type: 'date', required: true, labelFor: { property_rental: 'Rent period to' } },
      {
        key: 'deposit',
        label: 'Security deposit held (FRW)',
        type: 'number',
        help: 'For reference only: a refundable deposit is not added to this rental’s revenue.'
      },
      { key: 'mileageOut', label: 'Odometer out (km)', type: 'number', onlyFor: ['car_rental', 'machinery_hire'], labelFor: { machinery_hire: 'Hour meter out' } },
      { key: 'mileageIn', label: 'Odometer in (km)', type: 'number', onlyFor: ['car_rental', 'machinery_hire'], labelFor: { machinery_hire: 'Hour meter in' } },
      { key: 'condition', label: 'Condition on return', type: 'text', placeholder: 'e.g. Good, scratch on rear door', onlyFor: ['car_rental', 'machinery_hire', 'event_equipment', 'tools_hire'] }
    ]
  },
  job_card: {
    title: 'Job card',
    locationLabel: 'Job location',
    columns: { item: 'Labour or part', quantity: 'Quantity / hours', price: 'Price (FRW)' },
    fields: [
      {
        key: 'assetRef',
        label: 'Vehicle, machine or site',
        type: 'text',
        requiredFor: ['garage', 'electronics_repair'],
        placeholder: 'e.g. Generator CAT 50kVA, serial 1234',
        labelFor: { garage: 'Vehicle plate number', electronics_repair: 'Device (brand, model, serial / IMEI)' },
        placeholderFor: { garage: 'e.g. RAD 123 A', electronics_repair: 'e.g. Samsung A14, IMEI 3567…' }
      },
      { key: 'odometer', label: 'Odometer (km)', type: 'number', onlyFor: ['garage'] },
      { key: 'workDone', label: 'Fault reported / work done', type: 'text', placeholder: 'e.g. Replaced brake pads, engine service' },
      { key: 'technician', label: 'Technician / mechanic', type: 'text' },
      {
        key: 'jobStatus',
        label: 'Job status',
        type: 'select',
        options: ['Completed', 'In progress', 'Awaiting parts', 'Warranty / return job'],
        defaultValue: 'Completed'
      }
    ]
  },
  trips: {
    title: 'Trip details',
    locationLabel: 'Area / route',
    asset: { label: 'Vehicle used' },
    columns: { item: 'Trip / service', quantity: 'Quantity (trips, km, tons…)', price: 'Rate (FRW)' },
    fields: [
      { key: 'origin', label: 'From', type: 'text', placeholder: 'e.g. Kigali' },
      { key: 'destination', label: 'To', type: 'text', placeholder: 'e.g. Rubavu' },
      { key: 'vehicleRef', label: 'Vehicle plate', type: 'text', placeholder: 'e.g. RAE 456 B' },
      { key: 'driver', label: 'Driver', type: 'text' },
      { key: 'distanceKm', label: 'Distance (km)', type: 'number' },
      { key: 'load', label: 'Load carried', type: 'text', placeholder: 'e.g. 20 t cement', onlyFor: ['trucking', 'courier'] }
    ]
  },
  exchange: {
    title: 'Exchange details',
    locationLabel: 'Branch',
    columns: { item: 'Currency', quantity: 'Amount (foreign)', price: 'Rate (FRW per unit)' },
    fields: [
      { key: 'clientId', label: 'Client ID / passport number', type: 'text', help: 'Kept with the transaction for BNR records.' },
      {
        key: 'purpose',
        label: 'Purpose',
        type: 'select',
        options: ['Travel', 'Trade / import', 'School fees', 'Medical', 'Family support', 'Other'],
        defaultValue: 'Travel'
      }
    ]
  },
  commission: {
    title: 'Deal & commission',
    locationLabel: 'Location',
    columns: { item: 'Commission / fee', quantity: 'Quantity', price: 'Amount (FRW)' },
    fields: [
      {
        key: 'dealRef',
        label: 'Deal / transaction',
        type: 'text',
        required: true,
        placeholder: 'e.g. Sale of house in Kibagabaga',
        labelFor: { momo_agent: 'Period / commission statement', insurance_agent: 'Policy' },
        placeholderFor: { momo_agent: 'e.g. MoMo commission, November', insurance_agent: 'e.g. Motor policy RAD 123 A' }
      },
      { key: 'dealValue', label: 'Deal value (FRW)', type: 'number', labelFor: { momo_agent: 'Transaction volume (FRW)', insurance_agent: 'Premium (FRW)' } },
      { key: 'commissionRate', label: 'Commission rate (%)', type: 'number' }
    ]
  }
};

export const saleModelConfig = (model?: RevenueModel | null) => (model ? SALE_MODEL_CONFIG[model] : undefined);

export const saleColumns = (model?: RevenueModel | null, productWord = 'Product') =>
  saleModelConfig(model)?.columns || { ...DEFAULT_COLUMNS, item: `${productWord} / Item from Master Catalog` };

/** Fields that apply to this sub-type, with sub-type labels applied. */
export const visibleFields = (model: RevenueModel | null | undefined, subType?: string | null): SaleField[] =>
  (saleModelConfig(model)?.fields || [])
    .filter((f) => !f.onlyFor || (subType ? f.onlyFor.includes(subType) : false))
    .map((f) => ({
      ...f,
      label: (subType && f.labelFor?.[subType]) || f.label,
      placeholder: (subType && f.placeholderFor?.[subType]) || f.placeholder,
      required: Boolean(f.required || (subType && f.requiredFor?.includes(subType)))
    }));

/** Empty details for a model, with select defaults filled in. */
export const emptySaleDetails = (model: RevenueModel | null | undefined, subType?: string | null): Record<string, string> =>
  Object.fromEntries(visibleFields(model, subType).map((f) => [f.key, f.defaultValue || '']));

/** Label for the asset picker of a model / sub-type, or null when the model has none. */
export const assetFieldLabel = (model?: RevenueModel | null, subType?: string | null) => {
  const asset = saleModelConfig(model)?.asset;
  if (!asset) return null;
  return (subType && asset.labelFor?.[subType]) || asset.label;
};

/** Whole days between two input dates (at least 1 when both are set). */
export const rentalDays = (start?: SaleDetailValue, end?: SaleDetailValue) => {
  if (!start || !end) return 0;
  const a = new Date(String(start));
  const b = new Date(String(end));
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) || b < a) return 0;
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / 86_400_000));
};

/** Returns a readable problem with the details, or null when they can be saved. */
export const validateSaleDetails = (
  model: RevenueModel | null | undefined,
  subType: string | null | undefined,
  values: Record<string, string>
): string | null => {
  for (const f of visibleFields(model, subType)) {
    const raw = (values[f.key] || '').trim();
    if (f.required && !raw) return `Please fill in “${f.label}”.`;
    if (raw && f.type === 'number' && (!Number.isFinite(Number(raw)) || Number(raw) < 0)) return `“${f.label}” must be a positive number.`;
  }
  if (model === 'project' && values.percentComplete && Number(values.percentComplete) > 100) return 'Work done cannot be more than 100%.';
  if (model === 'rental' && values.startDate && values.endDate && rentalDays(values.startDate, values.endDate) === 0) {
    return 'The return date must be on or after the start date.';
  }
  if (model === 'rental' && values.mileageOut && values.mileageIn && Number(values.mileageIn) < Number(values.mileageOut)) {
    return 'Odometer in cannot be lower than odometer out.';
  }
  return null;
};

/** Details ready to send: blanks dropped, numbers converted, model tagged. Undefined when nothing to store. */
export const buildSaleDetails = (
  model: RevenueModel | null | undefined,
  subType: string | null | undefined,
  values: Record<string, string>
): SaleDetails | undefined => {
  const fields = visibleFields(model, subType);
  if (!model || fields.length === 0) return undefined;
  const out: SaleDetails = { model };
  if (subType) out.subType = subType;
  fields.forEach((f) => {
    const raw = (values[f.key] || '').trim();
    if (!raw) return;
    out[f.key] = f.type === 'number' ? Number(raw) : raw;
  });
  if (model === 'rental') {
    const days = rentalDays(out.startDate, out.endDate);
    if (days) out.days = days;
  }
  if (assetFieldLabel(model, subType) && values.assetId) {
    out.assetId = values.assetId;
    if (values.assetName) out.assetName = values.assetName;
  }
  return out;
};

const fmt = (n: SaleDetailValue) => Number(n || 0).toLocaleString();

/** One-line description of a sale for ledgers and lists, based on its details. */
export const saleHeadline = (sale: Pick<Sale, 'product' | 'details' | 'items'>): string => {
  const d = sale.details;
  const fallback = sale.product || 'Sale';
  if (!d) return fallback;
  switch (d.model) {
    case 'project':
      return [d.projectName, d.stage].filter(Boolean).join(' — ') || fallback;
    case 'rental':
      return `${d.assetName || fallback}${d.days ? ` · ${d.days} day${Number(d.days) === 1 ? '' : 's'}` : ''}`;
    case 'job_card':
      return [d.workType, d.assetRef, d.workDone].filter(Boolean).join(' — ') || fallback;
    case 'trips':
      return d.origin || d.destination
        ? `${d.origin || '?'} → ${d.destination || '?'}${d.assetName ? ` · ${d.assetName}` : ''}`
        : String(d.assetName || fallback);
    case 'exchange': {
      const first = sale.items?.[0];
      return first ? `${first.unit} ${fmt(first.quantity)} sold @ ${fmt(first.unitPrice)}` : fallback;
    }
    case 'commission':
      return String(d.dealRef || fallback);
    default:
      return fallback;
  }
};

/** Short "label: value" pairs for showing a sale's details. */
export const saleDetailPairs = (details?: SaleDetails | null): { label: string; value: string }[] => {
  if (!details) return [];
  const fields = visibleFields(details.model, typeof details.subType === 'string' ? details.subType : null);
  const pairs = fields
    .filter((f) => details[f.key] !== undefined && details[f.key] !== null && details[f.key] !== '')
    .map((f) => ({ label: f.label, value: f.type === 'number' ? fmt(details[f.key]) : String(details[f.key]) }));
  if (details.days) pairs.push({ label: 'Days', value: String(details.days) });
  // Simple job form (repair, maintenance, installation): fields outside the job card config.
  if (details.model === 'job_card') {
    if (details.workType) pairs.unshift({ label: 'Work type', value: String(details.workType) });
    if (details.labour) pairs.push({ label: 'Labour', value: String(details.labour) });
    if (details.transactionRef) pairs.push({ label: 'Transaction ref', value: String(details.transactionRef) });
  }
  if (details.assetName) pairs.unshift({ label: assetFieldLabel(details.model, typeof details.subType === 'string' ? details.subType : null) || 'Asset', value: String(details.assetName) });
  return pairs;
};
