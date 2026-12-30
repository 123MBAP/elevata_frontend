import { AlertCircle } from 'lucide-react';
import type { MeasurementUnit } from '../../lib/mockData';
import { toNumberOrEmpty, type ProductFormSetters, type ProductFormValues } from '../../lib/productForm';
import { CATEGORY_OPTIONS, UNIT_OPTIONS } from '../../lib/productOptions';

interface ProductFormFieldsProps {
  stockLabel: string; // "Opening stock" / "Current stock"
  values: Omit<ProductFormValues, 'unitPrice' | 'costPrice'>;
  setters: Omit<ProductFormSetters, 'setUnitPrice' | 'setCostPrice'>;
  error: string | null;
  autoFocusName?: boolean;
}

/** Product and Stock sections, shared by the Add product page and the edit dialog. */
export default function ProductFormFields({ stockLabel, values: v, setters: s, error, autoFocusName }: ProductFormFieldsProps) {
  return (
    <>
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-danger-line bg-danger-soft p-3 text-sm text-danger-ink">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Product */}
        <div className="ebm-form" data-title="Product">
          <div>
            <label className="accounting-label">
              Product name <span className="text-danger">*</span>
            </label>
            <input
              value={v.name}
              onChange={(e) => s.setName(e.target.value)}
              placeholder="e.g. Maize Flour Grade 1"
              required
              autoFocus={autoFocusName}
            />
          </div>
          <div>
            <label className="accounting-label">Category</label>
            <select value={v.category} onChange={(e) => s.setCategory(e.target.value)}>
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
              {v.category && !CATEGORY_OPTIONS.includes(v.category) && (
                <option value={v.category}>{v.category}</option>
              )}
            </select>
          </div>
          <div>
            <label className="accounting-label">
              Unit of measurement <span className="text-danger">*</span>
            </label>
            <select
              value={v.unit}
              onChange={(e) => s.setUnit(e.target.value as MeasurementUnit)}
              required
            >
              {UNIT_OPTIONS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.desc ? `${u.label} — ${u.desc}` : u.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="accounting-label">Description</label>
            <textarea
              value={v.description}
              onChange={(e) => s.setDescription(e.target.value)}
              placeholder="Grade, packaging, supplier or specifications (optional)"
              rows={2}
            />
          </div>
        </div>

        {/* Stock */}
        <div className="ebm-form" data-title="Stock">
          <div>
            <label className="accounting-label">
              {stockLabel} ({v.unit}) <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              step="any"
              min="0"
              value={v.stockQuantity}
              onChange={(e) => s.setStockQuantity(toNumberOrEmpty(e.target.value))}
              placeholder={`e.g. 100`}
              className="font-mono"
              required
            />
          </div>
          <div>
            <label className="accounting-label">Low stock alert ({v.unit})</label>
            <input
              type="number"
              step="any"
              min="0"
              value={v.reorderLevel}
              onChange={(e) => s.setReorderLevel(toNumberOrEmpty(e.target.value))}
              placeholder="e.g. 10"
              className="font-mono"
            />
          </div>
        </div>
    </>
  );
}
