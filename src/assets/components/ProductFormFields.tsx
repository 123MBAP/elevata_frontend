import { AlertCircle } from 'lucide-react';
import type { MeasurementUnit } from '../../lib/mockData';
import { toNumberOrEmpty, type ProductFormSetters, type ProductFormValues } from '../../lib/productForm';
import { CATEGORY_OPTIONS, UNIT_OPTIONS } from '../../lib/productOptions';

interface ProductFormFieldsProps {
  values: ProductFormValues;
  setters: ProductFormSetters;
  /** Cost per unit of the opening stock. */
  cost: { value: number | ''; onChange: (v: number | '') => void; locked?: boolean };
  /** The unit stays fixed once the product has purchases or sales. */
  unitLocked?: boolean;
  error: string | null;
  autoFocusName?: boolean;
}

/** Product and Stock sections, shared by the Add product and Edit product pages. */
export default function ProductFormFields({ values: v, setters: s, cost, unitLocked, error, autoFocusName }: ProductFormFieldsProps) {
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
              disabled={unitLocked}
              required
            >
              {!UNIT_OPTIONS.some((u) => u.value === v.unit) && <option value={v.unit}>{v.unit}</option>}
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
              Opening stock ({v.unit}) <span className="text-danger">*</span>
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
            <label className="accounting-label">
              Purchase cost per {v.unit} (RWF) {Number(v.stockQuantity) > 0 && <span className="text-danger">*</span>}
            </label>
            <input
              type="number"
              step="any"
              min="0"
              value={cost.value}
              disabled={cost.locked}
              onChange={(e) => cost.onChange(toNumberOrEmpty(e.target.value))}
              placeholder="e.g. 3000"
              className="font-mono"
              required={Number(v.stockQuantity) > 0}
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
