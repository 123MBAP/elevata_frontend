import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { iconFor, useBusinessTemplate, type BusinessCategory } from '../../lib/categoryTemplate';

interface CategoryPickerProps {
  categories: BusinessCategory[];
  /** Sector group (Business.businessType). */
  value: string;
  /** Sub-type keys within the group (Business.businessSubTypes). The first one is the main one. */
  subTypes?: string[];
  onChange: (businessType: string, subTypes: string[]) => void;
  loading?: boolean;
  error?: string | null;
}

const matches = (text: string | undefined | null, q: string) => Boolean(text && text.toLowerCase().includes(q));

/**
 * Two-step business picker: first the sector group, then what exactly the business does
 * inside it. The sub-type decides how the business earns money (resell goods, rent out
 * assets, run projects, repair jobs…), which shapes its journals and reports.
 * Styled for the auth screens (login / register).
 */
export default function CategoryPicker({ categories, value, subTypes: chosen = [], onChange, loading, error }: CategoryPickerProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const visible = useMemo(() => {
    if (!q) return categories.map((category) => ({ category, hits: [] as string[] }));
    return categories
      .map((category) => ({
        category,
        hits: (category.template?.subTypes || []).filter((s) => matches(s.label, q)).map((s) => s.label)
      }))
      .filter(({ category, hits }) =>
        hits.length > 0 || [category.businessType, category.description, category.template?.terms?.products].some((field) => matches(field, q))
      );
  }, [categories, q]);

  const selected = categories.find((c) => (c.businessType || '').toLowerCase() === value.toLowerCase());
  const subTypes = selected?.template?.subTypes || [];

  const pickGroup = (category: BusinessCategory) => {
    if (category.businessType === selected?.businessType) return;
    // If the search named exactly one sub-type of this group, pick it too.
    const hit = q ? (category.template?.subTypes || []).filter((s) => matches(s.label, q)) : [];
    onChange(category.businessType || '', hit.length === 1 ? [hit[0].key] : []);
  };

  if (loading) {
    return <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">Loading categories…</div>;
  }
  if (error) {
    return <div className="rounded-md border border-danger-line bg-danger-soft px-3 py-3 text-xs text-danger">{error}</div>;
  }

  return (
    <div className="space-y-2">
      {categories.length > 6 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search, e.g. garage, car rental, forex, farm"
            aria-label="Search business categories"
            className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-brand"
          />
        </div>
      )}

      <div role="radiogroup" aria-label="Business sector" className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
        {visible.length === 0 && (
          <p className="px-1 py-3 text-center text-xs text-slate-500">No category matches “{query}”. Try another word or pick “Other Services”.</p>
        )}
        {visible.map(({ category, hits }) => {
          const Icon = iconFor(category.icon);
          const isSelected = category.businessType === selected?.businessType;
          return (
            <button
              key={category.id || category.businessType}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => pickGroup(category)}
              className={`flex w-full items-start gap-2.5 rounded-md border px-2.5 py-2 text-left transition ${
                isSelected ? 'border-brand bg-sky-50/60 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${isSelected ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'}`}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm font-semibold ${isSelected ? 'text-info' : 'text-slate-800'}`}>{category.businessType}</span>
                <span className="block text-xs leading-snug text-slate-500">{category.description}</span>
                {hits.length > 0 && (
                  <span className="mt-0.5 block text-xs font-medium text-info">Includes: {hits.join(', ')}</span>
                )}
              </span>
              {isSelected && <Check className="mt-1 h-4 w-4 shrink-0 text-info" />}
            </button>
          );
        })}
      </div>

      {selected && subTypes.length > 0 && (
        <div className="space-y-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-2">
          <p className="text-xs font-semibold text-slate-700">What exactly does your business do?</p>
          <div role="group" aria-label="Kind of business" className="space-y-1">
            {subTypes.map((s) => {
              const isOn = chosen.includes(s.key);
              const toggle = () =>
                onChange(selected.businessType || '', isOn ? chosen.filter((k) => k !== s.key) : [...chosen, s.key]);
              return (
                <label
                  key={s.key}
                  className={`relative flex w-full cursor-pointer select-none items-center gap-2.5 border px-2.5 py-2 text-sm transition ${
                    isOn ? 'border-brand bg-sky-50/60 text-ink' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <input type="checkbox" className="peer sr-only" checked={isOn} onChange={toggle} />
                  <span
                    className={`flex size-4 shrink-0 items-center justify-center border transition peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20 ${
                      isOn ? 'border-brand bg-brand text-white' : 'border-slate-400 bg-white'
                    }`}
                  >
                    {isOn && <Check className="size-3 stroke-[3.5]" aria-hidden />}
                  </span>
                  {s.label}
                </label>
              );
            })}
          </div>
        </div>
      )}

      {selected && <SetupPreview businessType={selected.businessType || ''} subType={chosen[0] || null} />}
    </div>
  );
}

/** "Elevata will set up…" summary for the chosen group / sub-type. */
function SetupPreview({ businessType, subType }: { businessType: string; subType: string | null }) {
  const { template } = useBusinessTemplate(businessType, subType);
  return (
    <div className="rounded-md border border-sky-100 bg-sky-50/60 px-3 py-2 text-xs leading-relaxed text-slate-600">
      {template.revenueModelLabel && (
        <span className="mb-0.5 block">
          <span className="font-semibold text-slate-800">How you earn: </span>
          {template.revenueModelLabel}
        </span>
      )}
      <span className="font-semibold text-slate-800">Elevata will set up: </span>
      {[
        `${template.terms.customers.toLowerCase()} & ${template.terms.products.toLowerCase()}`,
        Object.values(template.journals).filter((j) => j.enabled).map((j) => j.label).join(', '),
        template.tracksStock ? 'stock tracking' : 'no stock tracking (services)'
      ].join(' · ')}
      . You can change this later in your business profile.
    </div>
  );
}
