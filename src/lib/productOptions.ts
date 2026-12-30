import type { MeasurementUnit } from './mockData';

export const UNIT_OPTIONS: { value: MeasurementUnit; label: string; desc: string }[] = [
  { value: 'kgs', label: 'Kilograms (kgs)', desc: 'Weight (solids, produce, grain)' },
  { value: 'meters', label: 'Meters (m)', desc: 'Length (fabric, timber, pipes)' },
  { value: 'm²', label: 'Square Meters (m²)', desc: 'Area (tiles, roofing, glass)' },
  { value: 'l', label: 'Liters (L)', desc: 'Volume (milk, oil, liquids)' },
  { value: 'dozen', label: 'Dozen (12 pcs)', desc: 'Count batches (eggs, bakery)' },
  { value: 'pcs', label: 'Pieces (pcs)', desc: 'Individual units & items' },
  { value: 'box', label: 'Boxes (bx)', desc: 'Standard boxed cartons' },
  { value: 'bag', label: 'Bags / Sacks (bg)', desc: 'Packaged sacks (e.g. 25kg/50kg)' },
  { value: 'tons', label: 'Metric Tons (t)', desc: 'Bulk commercial freight' },
  { value: 'packs', label: 'Packs (pk)', desc: 'Retail packets / bundles' },
  { value: 'pairs', label: 'Pairs (pr)', desc: 'Footwear, garments, gloves' },
];

/** Three stock types: bought to resell, used in production, or produced to sell. */
export const CATEGORY_OPTIONS = ['Goods for Resale', 'Raw Materials', 'Finished Products'];
export const DEFAULT_CATEGORY = CATEGORY_OPTIONS[0];
