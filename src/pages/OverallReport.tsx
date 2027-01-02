import { useMemo, useState } from 'react';
import { AlertCircle, BarChart3, Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import { isCancelled, toLocalInputDate } from '../lib/ledgerClassification';
import { useProjects } from '../lib/projectsApi';
import { formatQuantity, reportYears, type OverallRow } from '../lib/reportPeriod';
import BackToQuickActions from '../assets/components/BackToQuickActions';

const startOf = (year: number, month: number | 'all') => toLocalInputDate(new Date(year, month === 'all' ? 0 : month, 1));
const endOf = (year: number, month: number | 'all') => toLocalInputDate(new Date(year, month === 'all' ? 12 : month + 1, 0));
const total = <T,>(list: T[], pick: (item: T) => unknown) => list.reduce((sum, item) => sum + (Number(pick(item)) || 0), 0);

/** One table: the quantity and amount of every activity in the chosen dates. */
export default function OverallReport() {
  const { activeSme, products } = useApp();
  const { projects, loading, error: projectsError } = useProjects();
  const [range, setRange] = useState(() => {
    const year = new Date().getFullYear();
    return { from: startOf(year, 'all'), to: endOf(year, 'all') };
  });
  const [pdfError, setPdfError] = useState('');
  const { from, to } = range;

  // The dates are the filter; year and month only show which full year or month they match.
  const years = reportYears();
  const matched = useMemo((): { year: string; month: number | 'all' } => {
    if (!from && !to) return { year: 'all', month: 'all' };
    const year = Number(from.slice(0, 4));
    if (!reportYears().includes(year)) return { year: 'custom', month: 'all' };
    if (from === startOf(year, 'all') && to === endOf(year, 'all')) return { year: String(year), month: 'all' };
    const month = Number(from.slice(5, 7)) - 1;
    if (from === startOf(year, month) && to === endOf(year, month)) return { year: String(year), month };
    return { year: 'custom', month: 'all' };
  }, [from, to]);
  const hasYear = matched.year !== 'all' && matched.year !== 'custom';

  const rows = useMemo<OverallRow[]>(() => {
    const inRange = (value?: string) => {
      if (!from && !to) return true;
      const date = value ? new Date(value) : null;
      if (!date || Number.isNaN(date.getTime())) return false;
      const day = toLocalInputDate(date);
      return (!from || day >= from) && (!to || day <= to);
    };
    const sales = (activeSme.sales || []).filter((s) => !isCancelled(s.status) && inRange(s.date));
    const purchases = (activeSme.purchases || []).filter((p) => !isCancelled(p.status) && inRange(p.date));
    const cashIn = (activeSme.cashIns || []).filter((c) => inRange(c.date));
    const cashOut = [...(activeSme.cashOuts || []), ...(activeSme.expenses || [])].filter((c) => inRange(c.date));
    const clientProjects = projects.filter((p) => !isCancelled(p.status) && inRange(p.startDate));
    const internal = (activeSme.otherActivities || []).filter((a) => !isCancelled(a.status) && inRange(a.date));
    return [
      {
        key: 'stock',
        label: 'Stock (now)',
        quantity: total(products, (p) => p.stockQuantity),
        unit: 'item',
        amount: total(products, (p) => (Number(p.stockQuantity) || 0) * (Number(p.costPrice) || 0))
      },
      {
        key: 'sales',
        label: 'Sales',
        quantity: total(sales, (s) => (s.items?.length ? total(s.items, (i) => i.quantity) : s.quantity)),
        unit: 'item',
        amount: total(sales, (s) => s.total)
      },
      {
        key: 'purchases',
        label: 'Purchases',
        quantity: total(purchases, (p) => total(p.items || [], (i) => i.quantity)),
        unit: 'item',
        amount: total(purchases, (p) => p.totalAmount)
      },
      { key: 'cash_in', label: 'Cash in', quantity: cashIn.length, unit: 'record', amount: total(cashIn, (c) => c.amount) },
      { key: 'cash_out', label: 'Expenses & cash out', quantity: cashOut.length, unit: 'record', amount: total(cashOut, (c) => c.amount) },
      {
        key: 'projects',
        label: 'Client projects',
        quantity: clientProjects.length,
        unit: 'project',
        amount: total(clientProjects, (p) => p.contractValue)
      },
      { key: 'internal', label: 'Internal projects', quantity: internal.length, unit: 'project', amount: total(internal, (a) => a.amount) }
    ];
  }, [activeSme, products, projects, from, to]);

  const wrongOrder = Boolean(from && to && from > to);
  const error = wrongOrder ? 'The "From" date is after the "To" date.' : projectsError ? 'Client projects could not be loaded.' : pdfError;
  const pending = (key: string) => key === 'projects' && (loading || Boolean(projectsError));

  const downloadPdf = async () => {
    setPdfError('');
    try {
      const { downloadOverallReport } = await import('../lib/overallReport');
      downloadOverallReport({ businessName: activeSme.name, businessType: activeSme.businessType, from, to, rows });
    } catch (err) {
      console.error('Could not create the PDF:', err);
      setPdfError('Could not create the PDF. Please try again.');
    }
  };

  return (
    <div className="pb-12">
      <section className="cell-panel">
        <div className="flex items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <BarChart3 className="h-6 w-6 shrink-0" />
          <h1 className="text-xl font-bold !text-white">Overall report</h1>
        </div>

        <div className="cell-toolbar">
          <select
            value={matched.year}
            onChange={(e) => {
              if (e.target.value === 'all') return setRange({ from: '', to: '' });
              const year = Number(e.target.value);
              setRange({ from: startOf(year, matched.month), to: endOf(year, matched.month) });
            }}
            aria-label="Year"
            className="w-1/2 px-3 sm:w-36"
          >
            <option value="all">All years</option>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
            {matched.year === 'custom' && <option value="custom" disabled>Chosen dates</option>}
          </select>
          <select
            value={matched.month}
            onChange={(e) => {
              const month = e.target.value === 'all' ? 'all' : Number(e.target.value);
              setRange({ from: startOf(Number(matched.year), month), to: endOf(Number(matched.year), month) });
            }}
            disabled={!hasYear}
            aria-label="Month"
            className="w-1/2 px-3 disabled:text-slate-400 sm:w-40"
          >
            <option value="all">All months</option>
            {Array.from({ length: 12 }, (_, m) => (
              <option key={m} value={m}>{new Date(2026, m, 1).toLocaleDateString('en-US', { month: 'long' })}</option>
            ))}
          </select>
          <label className="flex w-full items-center bg-white pl-3 text-sm font-semibold text-slate-500 sm:w-auto">
            <span className="w-12 shrink-0">From</span>
            <input type="date" value={from} max={to || undefined} onChange={(e) => setRange({ from: e.target.value, to })} className="flex-1 px-2 sm:w-40" />
          </label>
          <label className="flex w-full items-center bg-white pl-3 text-sm font-semibold text-slate-500 sm:w-auto">
            <span className="w-12 shrink-0 sm:w-8">To</span>
            <input type="date" value={to} min={from || undefined} onChange={(e) => setRange({ from, to: e.target.value })} className="flex-1 px-2 sm:w-40" />
          </label>
          <button
            type="button"
            onClick={downloadPdf}
            disabled={wrongOrder || loading || Boolean(projectsError)}
            className="cell-btn cell-btn-primary w-full whitespace-nowrap disabled:opacity-60 sm:w-auto"
          >
            <Download /> Download PDF
          </button>
        </div>

        {error && (
          <div role="alert" className="m-4 flex items-center gap-2 rounded-lg border border-danger-line bg-danger-soft p-3 text-sm text-danger-ink">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <table className="cell-table">
          <thead>
            <tr>
              <th>Activity</th>
              <th className="!text-right">Quantity</th>
              <th className="!text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td className="font-semibold">{row.label}</td>
                <td className="text-right font-mono">{pending(row.key) ? '—' : formatQuantity(row)}</td>
                <td className="text-right font-mono font-semibold">{pending(row.key) ? '—' : formatRWF(row.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
