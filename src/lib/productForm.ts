import type { MeasurementUnit } from './mockData';

export interface ProductFormValues {
  name: string;
  description: string;
  unit: MeasurementUnit;
  stockQuantity: number | '';
  reorderLevel: number | '';
  category: string;
}

export type ProductFormSetters = {
  [K in keyof ProductFormValues as `set${Capitalize<K & string>}`]: (v: ProductFormValues[K]) => void;
};

export const toNumberOrEmpty = (v: string): number | '' => (v === '' ? '' : Number(v));
