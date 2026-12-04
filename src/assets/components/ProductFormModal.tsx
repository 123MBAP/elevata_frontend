import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle, Check } from 'lucide-react';
import { formatRWF, MeasurementUnit } from '../../lib/mockData';

/**
 * Shared EBM-style layout for creating / editing a master product.
 * Light header, titled sections with one field per row, valuation bar,
 * sticky footer. State and submit logic stay in the calling modal.
 */

export interface ProductFormValues {
  name: string;
  description: string;
  unit: MeasurementUnit;
  unitPrice: number | '';
  costPrice: number | '';
  stockQuantity: number | '';
  reorderLevel: number | '';
  category: string;
}

type Setters = {
  [K in keyof ProductFormValues as `set${Capitalize<K & string>}`]: (v: ProductFormValues[K]) => void;
};

interface ProductFormModalProps {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  stockLabel: string;            // "Initial stock" / "Current stock"
  valuationLabel?: string;       // "Updated inventory value" (only shown with pricing)
  /** Show the selling / cost price fields and valuation bar. Off when creating: cost comes from purchases. */
  showPricing?: boolean;
  submitLabel: string;
  savingLabel: string;
  values: ProductFormValues;
  setters: Setters;
  unitOptions: { value: MeasurementUnit; label: string; desc?: string }[];
  categoryOptions: string[];
  error: string | null;
  isSubmitting: boolean;
  autoFocusName?: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const toNumberOrEmpty = (v: string): number | '' => (v === '' ? '' : Number(v));

export default function ProductFormModal({
  title,
  subtitle,
  icon: Icon,
  stockLabel,
  valuationLabel = 'Inventory value',
  showPricing = true,
  submitLabel,
  savingLabel,
  values: v,
  setters: s,
  unitOptions,
  categoryOptions,
  error,
  isSubmitting,
  autoFocusName,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const totalValue = (Number(v.unitPrice) || 0) * (Number(v.stockQuantity) || 0);
  const margin =
    v.costPrice !== '' && Number(v.unitPrice) > 0 ? Number(v.unitPrice) - Number(v.costPrice) : null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 12 }}
          transition={{ duration: 0.18 }}
          className="my-8 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-modal"
        >
          {/* Header — light, one clear title */}
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-5">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-lg font-semibold text-ink">{title}</h3>
                <p className="truncate text-sm text-slate-500">{subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Close"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-surface hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-5 overflow-y-auto bg-surface px-6 py-6">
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
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    {v.category && !categoryOptions.includes(v.category) && (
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
                    {unitOptions.map((u) => (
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

              {showPricing && (<>
              {/* Pricing */}
              <div className="ebm-form" data-title="Pricing (RWF)">
                <div>
                  <label className="accounting-label">
                    Selling price per {v.unit}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={v.unitPrice}
                    onChange={(e) => s.setUnitPrice(toNumberOrEmpty(e.target.value))}
                    placeholder="e.g. 1500 (optional)"
                    className="font-mono"
                  />
                </div>
                <div>
                  <label className="accounting-label">Cost price per {v.unit}</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={v.costPrice}
                    onChange={(e) => s.setCostPrice(toNumberOrEmpty(e.target.value))}
                    placeholder="e.g. 1200 (optional)"
                    className="font-mono"
                  />
                </div>
              </div>

              {/* Valuation */}
              <div className="ebm-totalbar flex items-center justify-between gap-4 !bg-white">
                <div className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {valuationLabel}
                  </span>
                  <span className="text-sm text-body">
                    {v.stockQuantity || 0} {v.unit} × {formatRWF(Number(v.unitPrice) || 0)}
                    {margin !== null && (
                      <span className={margin >= 0 ? 'text-success' : 'text-danger'}>
                        {' '}· margin {formatRWF(margin)} / {v.unit}
                      </span>
                    )}
                  </span>
                </div>
                <span className="shrink-0 font-mono font-bold text-brand-strong">{formatRWF(totalValue)}</span>
              </div>
              </>)}
            </div>

            {/* Footer */}
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-white px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-body transition hover:border-slate-300 hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-hover disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                {isSubmitting ? savingLabel : submitLabel}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
