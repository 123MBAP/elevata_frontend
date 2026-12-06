import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { RevenueModel } from '../../lib/categoryTemplate';
import { assetFieldLabel, saleModelConfig, visibleFields } from '../../lib/saleModels';

interface SaleModelFieldsProps {
  model?: RevenueModel | null;
  subType?: string | null;
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  /** Extra rows under the fields (calculated hints and quick actions). */
  footer?: ReactNode;
  /** Registered assets (Business Profile → Machinery & Equipment) a sale can be linked to. */
  assets?: { id: string; name: string }[];
  /** Earlier values offered while typing, by field key (e.g. existing project names). */
  suggestions?: Record<string, string[]>;
}

/**
 * The details block of a sale that depends on how the business earns money
 * (project & stage, rental period, job card, trip, exchange, commission).
 * Renders nothing for models that need no extra details.
 */
export default function SaleModelFields({ model, subType, values, onChange, footer, assets = [], suggestions = {} }: SaleModelFieldsProps) {
  const config = saleModelConfig(model);
  const assetLabel = assetFieldLabel(model, subType);
  // With a register, the vehicle is picked from it instead of typed.
  const fields = visibleFields(model, subType).filter((f) => !(assets.length > 0 && assetLabel && f.key === 'vehicleRef'));
  if (!config || fields.length === 0) return null;

  const pickAsset = (id: string) => {
    onChange('assetId', id);
    onChange('assetName', assets.find((a) => a.id === id)?.name || '');
  };

  return (
    <div className="ebm-form" data-title={config.title}>
      {assetLabel && assets.length > 0 && (
        <div>
          <label className="accounting-label" htmlFor="sale-detail-asset">
            {assetLabel}
          </label>
          <select id="sale-detail-asset" value={values.assetId || ''} onChange={(e) => pickAsset(e.target.value)} className="accounting-select w-full">
            <option value="">— Not linked to an asset —</option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {assetLabel && assets.length === 0 && (
        <p className="border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-xs text-slate-500">
          Add your vehicles, machines or properties under{' '}
          <Link to="/profile" className="font-semibold text-info hover:underline">
            Business Profile → Machinery & Equipment
          </Link>{' '}
          to see what each one earns and costs.
        </p>
      )}
      {fields.map((f) => (
        <div key={f.key} className="contents">
          <div>
            <label className="accounting-label" htmlFor={`sale-detail-${f.key}`} title={f.help}>
              {f.label} {f.required && <span className="text-rose-600">*</span>}
            </label>
            {f.type === 'select' ? (
              <select
                id={`sale-detail-${f.key}`}
                value={values[f.key] || ''}
                onChange={(e) => onChange(f.key, e.target.value)}
                required={f.required}
                className="accounting-select w-full"
              >
                {!f.required && <option value="">—</option>}
                {(f.options || []).map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`sale-detail-${f.key}`}
                type={f.type}
                inputMode={f.type === 'number' ? 'decimal' : undefined}
                min={f.type === 'number' ? 0 : undefined}
                step={f.type === 'number' ? 'any' : undefined}
                value={values[f.key] || ''}
                onChange={(e) => onChange(f.key, e.target.value)}
                placeholder={f.placeholder}
                required={f.required}
                list={suggestions[f.key]?.length ? `sale-detail-${f.key}-options` : undefined}
                className="accounting-input w-full"
              />
            )}
            {suggestions[f.key]?.length ? (
              <datalist id={`sale-detail-${f.key}-options`}>
                {suggestions[f.key].map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
            ) : null}
          </div>
          {f.help && <p className="border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-xs text-slate-500">{f.help}</p>}
        </div>
      ))}
      {footer}
    </div>
  );
}
