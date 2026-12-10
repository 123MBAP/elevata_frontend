import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle, Edit3, Eye, EyeOff, Layers, Plus, RotateCcw, Save, Search, Trash2, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { StatusBadge } from '../assets/components/ui';
import {
  CATEGORY_ICONS,
  FALLBACK_TEMPLATE,
  iconFor,
  invalidateCategoryCache,
  type BusinessCategory,
  type CategoryTemplate,
  type JournalKey,
  type KpiFormula,
  type RevenueModel
} from '../lib/categoryTemplate';
import BackToQuickActions from '../assets/components/BackToQuickActions';

type Defaults = {
  base: CategoryTemplate;
  byType: Record<string, Partial<CategoryTemplate>>;
  revenueModels?: Record<RevenueModel, { label: string; description: string }>;
};

/** Keys derived by the server when resolving a template; never stored as admin config. */
const DERIVED_KEYS = new Set(['description', 'icon', 'version', 'revenueModelLabel', 'subType', 'subTypes']);

const JOURNAL_KEYS: JournalKey[] = ['sales', 'purchases', 'cash_in', 'cash_out', 'other'];
const TERM_KEYS: (keyof CategoryTemplate['terms'])[] = ['customer', 'customers', 'supplier', 'product', 'products', 'sale', 'sales', 'purchase', 'purchases'];
const KPI_FORMULAS: { value: KpiFormula; label: string }[] = [
  { value: 'gross_margin', label: 'Gross margin %' },
  { value: 'net_margin', label: 'Net margin %' },
  { value: 'cogs_ratio', label: 'Cost of goods ÷ revenue %' },
  { value: 'expense_ratio', label: 'Expenses ÷ revenue %' },
  { value: 'receivables_ratio', label: 'Unpaid sales ÷ revenue %' },
  { value: 'average_sale', label: 'Average sale' },
  { value: 'revenue_per_employee', label: 'Revenue per employee' },
  { value: 'revenue_per_unit', label: 'Revenue per profile field (set field)' },
  { value: 'revenue_per_asset', label: 'Revenue per registered asset (field = fallback count)' },
  { value: 'asset_utilisation', label: 'Assets in use, % of days' }
];

const isPlainObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const mergeTemplate = <T,>(base: T, override: unknown): T => {
  if (!isPlainObject(override)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined || value === null) continue;
    const current = out[key];
    out[key] = isPlainObject(value) && isPlainObject(current) ? mergeTemplate(current, value) : value;
  }
  return out as T;
};

// ---------- line-based editing helpers ----------
const listToText = (list: string[]) => list.join('\n');
const textToList = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean);
const rowsToText = (rows: (string | undefined)[][]) => rows.map((r) => r.filter((c) => c !== undefined && c !== '').join(' | ')).join('\n');
const textToRows = (text: string) => textToList(text).map((line) => line.split('|').map((c) => c.trim()));


interface EditorState {
  id: string | null;
  businessType: string;
  description: string;
  icon: string;
  isActive: boolean;
  sortOrder: number;
  template: CategoryTemplate;
  // raw text for list fields so typing is not reformatted
  unitsText: string;
  expenseText: string;
  milestoneText: string;
  equipmentText: string;
  segmentsText: string;
  fieldsText: string;
  kpisText: string;
}

const toEditor = (cat: BusinessCategory | null, defaultFor: (name: string) => CategoryTemplate): EditorState => {
  const template = cat?.template || defaultFor('');
  return {
    id: cat?.id || null,
    businessType: cat?.businessType || '',
    description: cat?.description || '',
    icon: cat?.icon || 'briefcase',
    isActive: cat ? cat.isActive !== false : true,
    sortOrder: cat?.sortOrder ?? 0,
    template,
    unitsText: listToText(template.units),
    expenseText: listToText(template.expenseCategories),
    milestoneText: listToText(template.milestoneCategories),
    equipmentText: listToText(template.equipmentCategories),
    segmentsText: rowsToText(template.customerSegments.map((s) => [s.value, s.label])),
    fieldsText: rowsToText(template.profileFields.map((f) => [f.key, f.label, f.type, f.unit])),
    kpisText: rowsToText(template.kpis.map((k) => [k.key, k.label, k.formula, k.field]))
  };
};

/** Builds the edited template and reports the first problem found, if any. */
const buildTemplate = (e: EditorState): { template?: CategoryTemplate; error?: string } => {
  const segments = textToRows(e.segmentsText);
  if (segments.some((r) => r.length < 2)) return { error: 'Each customer type needs "value | label".' };
  const fields = textToRows(e.fieldsText);
  if (fields.some((r) => r.length < 3 || !['text', 'number'].includes(r[2]))) return { error: 'Each profile field needs "key | label | text or number | unit (optional)".' };
  const kpis = textToRows(e.kpisText);
  const formulas = KPI_FORMULAS.map((f) => f.value as string);
  if (kpis.some((r) => r.length < 3 || !formulas.includes(r[2]))) return { error: `Each highlight needs "key | label | formula". Formulas: ${formulas.join(', ')}.` };
  if (kpis.some((r) => r[2] === 'revenue_per_unit' && !fields.some((f) => f[0] === r[3]))) {
    return { error: 'A "revenue_per_unit" highlight must name one of the profile field keys as its 4th part.' };
  }
  if (!JOURNAL_KEYS.some((k) => e.template.journals[k].enabled)) return { error: 'Keep at least one journal enabled.' };
  return {
    template: {
      ...e.template,
      units: textToList(e.unitsText),
      expenseCategories: textToList(e.expenseText),
      milestoneCategories: textToList(e.milestoneText),
      equipmentCategories: textToList(e.equipmentText),
      customerSegments: segments.map(([value, label]) => ({ value, label })),
      profileFields: fields.map(([key, label, type, unit]) => ({ key, label, type: type as 'text' | 'number', ...(unit ? { unit } : {}) })),
      kpis: kpis.map(([key, label, formula, field]) => ({ key, label, formula: formula as KpiFormula, ...(field ? { field } : {}) }))
    }
  };
};

/** Only keys that differ from the built-in default are stored, so later default improvements still apply. */
const diffFromDefault = (edited: CategoryTemplate, base: CategoryTemplate) => {
  const out: Record<string, unknown> = {};
  (Object.keys(edited) as (keyof CategoryTemplate)[]).forEach((key) => {
    if (DERIVED_KEYS.has(key)) return;
    if (JSON.stringify(edited[key]) !== JSON.stringify(base[key])) out[key] = edited[key];
  });
  return out;
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [defaults, setDefaults] = useState<Defaults | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deletingCategory, setDeletingCategory] = useState<BusinessCategory | null>(null);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  const defaultFor = useMemo(
    () => (name: string): CategoryTemplate => {
      const base = defaults?.base || FALLBACK_TEMPLATE;
      const key = Object.keys(defaults?.byType || {}).find((k) => k.toLowerCase() === name.trim().toLowerCase());
      return mergeTemplate(base, key ? defaults!.byType[key] : {});
    },
    [defaults]
  );

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/categories/admin');
      setCategories(Array.isArray(res?.data?.categories) ? res.data.categories : []);
      if (res?.data?.defaults) setDefaults(res.data.defaults);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load business categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const afterChange = (message: string) => {
    invalidateCategoryCache();
    setSuccessMessage(message);
    loadCategories();
  };

  const saveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const name = editor.businessType.trim();
    if (!name) {
      setEditorError('Category name is required.');
      return;
    }
    const built = buildTemplate(editor);
    if (built.error || !built.template) {
      setEditorError(built.error || 'Invalid template.');
      return;
    }
    const config = diffFromDefault(built.template, defaultFor(name));
    // Sub-types are not edited on this screen; keep any custom list already stored.
    const storedSubTypes = categories.find((c) => c.id && c.id === editor.id)?.config?.subTypes;
    if (storedSubTypes) config.subTypes = storedSubTypes;
    const body = {
      businessType: name,
      description: editor.description.trim(),
      icon: editor.icon,
      isActive: editor.isActive,
      sortOrder: editor.sortOrder,
      config: Object.keys(config).length ? config : null
    };
    setSaving(true);
    setEditorError(null);
    try {
      await apiRequest(editor.id ? `/categories/admin/${editor.id}` : '/categories/admin', {
        method: editor.id ? 'PUT' : 'POST',
        body: JSON.stringify(body)
      });
      setEditor(null);
      afterChange(editor.id ? `Category '${name}' updated.` : `Category '${name}' created.`);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat: BusinessCategory) => {
    try {
      await apiRequest(`/categories/admin/${cat.id}`, { method: 'PUT', body: JSON.stringify({ isActive: !cat.isActive }) });
      afterChange(cat.isActive ? `'${cat.businessType}' is now hidden from registration.` : `'${cat.businessType}' is offered again.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update category.');
    }
  };

  const handleDeleteCategory = async () => {
    if (!deletingCategory) return;
    setSubmittingDelete(true);
    try {
      await apiRequest(`/categories/admin/${deletingCategory.id}`, { method: 'DELETE' });
      setDeletingCategory(null);
      afterChange(`Category '${deletingCategory.businessType}' deleted.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to delete category.');
    } finally {
      setSubmittingDelete(false);
    }
  };

  const filteredCategories = categories.filter((c) =>
    [c.businessType, c.description].some((v) => (v || '').toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const setTemplate = (patch: Partial<CategoryTemplate>) => editor && setEditor({ ...editor, template: { ...editor.template, ...patch } });

  const offeredCount = categories.filter((c) => c.isActive !== false).length;
  const customisedCount = categories.filter((c) => c.hasCustomConfig).length;

  const openNew = () => {
    setEditorError(null);
    setEditor(toEditor(null, defaultFor));
  };

  return (
    <div className="space-y-5 pb-16">
      {/* ===== Title bar ===== */}
      <div className="cell-panel flex flex-col items-stretch !border-brand-strong sm:flex-row">
        <div className="flex flex-1 items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <Layers className="h-6 w-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold !text-white">Business categories</h1>
            <p className="text-sm text-white/80">Each category is a template: wording, journals, units, expense types, profile fields and report highlights.</p>
          </div>
        </div>
        <div className="flex items-stretch bg-brand-strong">
          <button onClick={openNew} className="cell-btn cell-btn-success flex-1 border-l border-white/40">
            <Plus /> Add category
          </button>
        </div>
      </div>

      {/* Messages */}
      {successMessage && (
        <div className="flex items-center justify-between border border-success-line border-l-4 border-l-success bg-success-soft px-4 py-3 text-sm font-medium text-success-ink">
          <span className="flex items-center gap-2"><CheckCircle className="h-4 w-4" /> {successMessage}</span>
          <button onClick={() => setSuccessMessage(null)} aria-label="Dismiss"><X className="h-4 w-4" /></button>
        </div>
      )}
      {errorMessage && (
        <div className="flex items-center justify-between border border-danger-line border-l-4 border-l-danger bg-danger-soft px-4 py-3 text-sm font-medium text-danger-ink">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {errorMessage}</span>
          <button onClick={() => setErrorMessage(null)} aria-label="Dismiss"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* ===== Overview ===== */}
      <section className="cell-panel">
        <div className="cell-title"><h2>Overview</h2></div>
        <div className="cell-stats">
          <div>
            <div className="stat-head"><Layers className="h-4 w-4" /> Categories</div>
            <div className="stat-value">{categories.length}</div>
            <div className="stat-hint">Defined in total</div>
          </div>
          <div>
            <div className="stat-head"><Eye className="h-4 w-4" /> Offered</div>
            <div className="stat-value text-success">{offeredCount}</div>
            <div className="stat-hint">Visible at registration</div>
          </div>
          <div>
            <div className="stat-head"><EyeOff className="h-4 w-4" /> Hidden</div>
            <div className={`stat-value ${categories.length - offeredCount > 0 ? 'text-warning' : ''}`}>{categories.length - offeredCount}</div>
            <div className="stat-hint">Not offered to new SMEs</div>
          </div>
          <div>
            <div className="stat-head"><Edit3 className="h-4 w-4" /> Customised</div>
            <div className="stat-value text-brand">{customisedCount}</div>
            <div className="stat-hint">Differ from built-in default</div>
          </div>
        </div>
      </section>

      {/* ===== Categories table ===== */}
      <section className="cell-panel">
        <div className="cell-title">
          <h2>Categories ({filteredCategories.length} of {categories.length})</h2>
          <small>Edit · hide / offer · delete per row</small>
        </div>
        <div className="cell-toolbar">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search categories…"
              className="w-full pl-9 pr-3"
            />
          </div>
          <button onClick={openNew} className="cell-btn cell-btn-primary"><Plus /> New</button>
        </div>
        <div className="overflow-x-auto">
          <table className="cell-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Sells</th>
                <th>Template</th>
                <th>Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="py-10 text-center text-slate-500">Loading business categories…</td></tr>
              ) : filteredCategories.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-slate-500">No business categories found.</td></tr>
              ) : (
                filteredCategories.map((cat) => {
                  const Icon = iconFor(cat.icon);
                  return (
                    <tr key={cat.id}>
                      <td>
                        <div className="flex items-start gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center bg-brand-soft text-brand"><Icon className="h-4 w-4" /></span>
                          <div className="min-w-0">
                            <div className="font-semibold">{cat.businessType}</div>
                            <div className="max-w-md text-xs text-slate-500">{cat.description}</div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        <span className="capitalize">{cat.template.sells}</span>
                        {!cat.template.tracksStock && <div className="text-xs text-slate-500">No stock</div>}
                      </td>
                      <td>
                        <StatusBadge label={cat.hasCustomConfig ? 'Customised' : 'Built-in default'} tone={cat.hasCustomConfig ? 'brand' : 'neutral'} size="sm" icon={null} />
                      </td>
                      <td>
                        <StatusBadge label={cat.isActive ? 'Offered' : 'Hidden'} tone={cat.isActive ? 'success' : 'warning'} size="sm" icon={null} />
                      </td>
                      <td className="text-center">
                        <div className="inline-flex">
                          <button
                            onClick={() => {
                              setEditorError(null);
                              setEditor(toEditor(cat, defaultFor));
                            }}
                            className="cell-btn cell-btn-primary cell-btn-sm"
                            title="Edit category and template"
                            aria-label={`Edit ${cat.businessType}`}
                          >
                            <Edit3 /> Edit
                          </button>
                          <button
                            onClick={() => toggleActive(cat)}
                            className="cell-btn cell-btn-dark cell-btn-sm"
                            title={cat.isActive ? 'Hide from registration' : 'Offer again'}
                            aria-label={cat.isActive ? `Hide ${cat.businessType}` : `Offer ${cat.businessType}`}
                          >
                            {cat.isActive ? <EyeOff /> : <Eye />} {cat.isActive ? 'Hide' : 'Offer'}
                          </button>
                          <button
                            onClick={() => setDeletingCategory(cat)}
                            className="cell-btn cell-btn-danger cell-btn-sm"
                            title="Delete category"
                            aria-label={`Delete ${cat.businessType}`}
                          >
                            <Trash2 />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ===== Category + template editor ===== */}
      {editor && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm">
          <form onSubmit={saveEditor} className="my-6 flex w-full max-w-3xl flex-col border border-brand-strong bg-white shadow-modal">
            <div className="flex items-stretch justify-between bg-brand-strong text-white">
              <div className="min-w-0 px-5 py-3.5">
                <h3 className="truncate text-lg font-bold !text-white">
                  {editor.id ? `Edit “${editor.businessType}”` : 'New business category'}
                </h3>
                <p className="text-sm text-white/80">Only values that differ from the built-in default are saved.</p>
              </div>
              <button type="button" onClick={() => setEditor(null)} aria-label="Close" className="cell-btn cell-btn-danger border-l border-white/40">
                <X /> Close
              </button>
            </div>

            <div className="space-y-5 bg-surface p-5">
              {/* Basics */}
              <div className="ebm-form" data-title="Basics">
                <div>
                  <label className="accounting-label">Category name <span className="text-danger">*</span></label>
                  <input required value={editor.businessType} onChange={(e) => setEditor({ ...editor, businessType: e.target.value })} placeholder="e.g. Renewable Energy & Solar" />
                </div>
                <div>
                  <label className="accounting-label">Short description</label>
                  <input value={editor.description} onChange={(e) => setEditor({ ...editor, description: e.target.value })} placeholder="Who this category is for" />
                </div>
                <div>
                  <label className="accounting-label">How the business earns money</label>
                  <select
                    value={editor.template.revenueModel}
                    onChange={(e) => setTemplate({ revenueModel: e.target.value as RevenueModel })}
                  >
                    {Object.entries(defaults?.revenueModels || { [editor.template.revenueModel]: { label: editor.template.revenueModelLabel || editor.template.revenueModel } }).map(
                      ([key, m]) => (
                        <option key={key} value={key}>
                          {m.label}
                        </option>
                      )
                    )}
                  </select>
                  <p className="px-1 pt-1 text-xs text-slate-500">
                    {defaults?.revenueModels?.[editor.template.revenueModel]?.description}
                    {' '}Applied under this category&rsquo;s own settings when saved; sub-types can use a different model.
                  </p>
                </div>
                {editor.template.subTypes?.length > 0 && (
                  <div>
                    <label className="accounting-label">Sub-types offered ({editor.template.subTypes.length})</label>
                    <ul className="flex flex-wrap gap-1.5 px-1 py-1.5">
                      {editor.template.subTypes.map((st) => (
                        <li key={st.key} className="border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700" title={st.revenueModelLabel}>
                          {st.label}
                          {st.revenueModel !== editor.template.revenueModel && <span className="text-slate-400"> · {st.revenueModelLabel}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <label className="accounting-label">What the business sells</label>
                  <select value={editor.template.sells} onChange={(e) => setTemplate({ sells: e.target.value as CategoryTemplate['sells'] })}>
                    <option value="goods">Goods</option>
                    <option value="services">Services</option>
                    <option value="mixed">Goods and services</option>
                  </select>
                </div>
                <div>
                  <label className="accounting-label">Options</label>
                  <div className="flex flex-wrap items-center gap-6 px-4 py-3 text-sm">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={editor.template.tracksStock} onChange={(e) => setTemplate({ tracksStock: e.target.checked })} className="h-4 w-4 accent-brand" />
                      Tracks stock
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={editor.isActive} onChange={(e) => setEditor({ ...editor, isActive: e.target.checked })} className="h-4 w-4 accent-brand" />
                      Offered at registration
                    </label>
                  </div>
                </div>
                <div>
                  <label className="accounting-label">Icon</label>
                  <div className="flex flex-wrap gap-1.5 px-4 py-2.5">
                    {Object.entries(CATEGORY_ICONS).map(([name, IconCmp]) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setEditor({ ...editor, icon: name })}
                        aria-label={`Icon ${name}`}
                        aria-pressed={editor.icon === name}
                        className={`flex size-9 items-center justify-center border ${editor.icon === name ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-500 hover:bg-brand-soft hover:text-brand'}`}
                      >
                        <IconCmp className="h-4 w-4" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Wording */}
              <div className="ebm-form" data-title="Wording (what each word is called)">
                {TERM_KEYS.map((key) => (
                  <div key={key}>
                    <label className="accounting-label">{FALLBACK_TEMPLATE.terms[key]}</label>
                    <input value={editor.template.terms[key]} onChange={(e) => setTemplate({ terms: { ...editor.template.terms, [key]: e.target.value } })} />
                  </div>
                ))}
              </div>

              {/* Journals */}
              <section className="cell-panel">
                <div className="cell-title"><h2>Journals in Business Activities</h2><small>Tick to show</small></div>
                <table className="cell-table">
                  <thead>
                    <tr><th className="w-20 text-center">Show</th><th>Journal</th><th>Label shown to the SME</th></tr>
                  </thead>
                  <tbody>
                    {JOURNAL_KEYS.map((key) => (
                      <tr key={key}>
                        <td className="text-center">
                          <input
                            type="checkbox"
                            aria-label={`Show ${key} journal`}
                            checked={editor.template.journals[key].enabled}
                            onChange={(e) => setTemplate({ journals: { ...editor.template.journals, [key]: { ...editor.template.journals[key], enabled: e.target.checked } } })}
                            className="h-4 w-4 accent-brand"
                          />
                        </td>
                        <td className="font-mono text-sm text-slate-600">{key}</td>
                        <td className="!p-0">
                          <input
                            value={editor.template.journals[key].label}
                            onChange={(e) => setTemplate({ journals: { ...editor.template.journals, [key]: { ...editor.template.journals[key], label: e.target.value } } })}
                            aria-label={`${key} journal label`}
                            className="ui-control h-11 w-full border-0 bg-transparent px-3 text-sm focus:bg-brand-soft focus:outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              {/* Lists */}
              <div className="ebm-form" data-title="Lists (one item per line)">
                {([
                  ['unitsText', 'Units of measure', ''],
                  ['expenseText', 'Extra expense categories', ''],
                  ['milestoneText', 'Milestone suggestions', ''],
                  ['equipmentText', 'Equipment categories', ''],
                  ['segmentsText', 'Customer types — value | label', 'retail | Walk-in customer'],
                  ['fieldsText', 'Profile fields — key | label | text/number | unit', 'landSizeHa | Land under cultivation | number | ha'],
                  ['kpisText', 'Report highlights — key | label | formula | field', 'revenue_per_ha | Revenue per hectare | revenue_per_unit | landSizeHa'],
                ] as const).map(([field, label, placeholder]) => (
                  <div key={field}>
                    <label className="accounting-label">{label}</label>
                    <textarea rows={4} value={editor[field]} onChange={(e) => setEditor({ ...editor, [field]: e.target.value })} placeholder={placeholder} className="font-mono" />
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-600">
                <strong>Formulas:</strong> {KPI_FORMULAS.map((f) => `${f.value} (${f.label})`).join(', ')}.
              </p>

              {editorError && (
                <div role="alert" className="flex items-start gap-2 border border-danger-line border-l-4 border-l-danger bg-danger-soft p-3 text-sm text-danger-ink">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{editorError}</span>
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse items-stretch justify-between border-t border-slate-400 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  const fresh = toEditor(null, defaultFor);
                  const template = defaultFor(editor.businessType);
                  setEditor({ ...fresh, id: editor.id, businessType: editor.businessType, description: editor.description, icon: editor.icon, isActive: editor.isActive, sortOrder: editor.sortOrder, ...toEditorLists(template), template });
                }}
                className="cell-btn bg-white text-slate-600 hover:bg-surface hover:text-ink"
              >
                <RotateCcw /> Reset template to built-in default
              </button>
              <div className="grid grid-cols-2">
                <button type="button" onClick={() => setEditor(null)} className="cell-btn cell-btn-dark !shadow-none border-l border-slate-300">Cancel</button>
                <button type="submit" disabled={saving} className="cell-btn cell-btn-primary disabled:opacity-60">
                  <Save /> {saving ? 'Saving…' : 'Save category'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ===== Delete confirmation ===== */}
      {deletingCategory && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md border border-danger bg-white shadow-modal">
            <div className="flex items-center gap-2 bg-danger px-5 py-3.5 text-white">
              <Trash2 className="h-5 w-5" />
              <h3 className="text-lg font-bold !text-white">Delete category</h3>
            </div>
            <p className="p-5 text-sm leading-relaxed text-body">
              Delete <strong className="text-ink">“{deletingCategory.businessType}”</strong>? This cannot be undone. Businesses already in this
              category keep the name but fall back to the generic template, and are asked to choose a new category at their next login.
              To stop offering it without affecting anyone, use <strong>Hide</strong> instead.
            </p>
            <div className="grid grid-cols-2 border-t border-slate-400">
              <button type="button" onClick={() => setDeletingCategory(null)} className="cell-btn cell-btn-dark !shadow-none border-r border-slate-300">Cancel</button>
              <button type="button" onClick={handleDeleteCategory} disabled={submittingDelete} className="cell-btn bg-danger text-white hover:bg-danger-hover disabled:opacity-60">
                <Trash2 /> {submittingDelete ? 'Deleting…' : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const toEditorLists = (template: CategoryTemplate) => ({
  unitsText: listToText(template.units),
  expenseText: listToText(template.expenseCategories),
  milestoneText: listToText(template.milestoneCategories),
  equipmentText: listToText(template.equipmentCategories),
  segmentsText: rowsToText(template.customerSegments.map((s) => [s.value, s.label])),
  fieldsText: rowsToText(template.profileFields.map((f) => [f.key, f.label, f.type, f.unit])),
  kpisText: rowsToText(template.kpis.map((k) => [k.key, k.label, k.formula, k.field]))
});
