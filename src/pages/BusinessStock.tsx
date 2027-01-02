import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Pencil, Trash2, Warehouse } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRWF } from '../lib/mockData';
import BackToQuickActions from '../assets/components/BackToQuickActions';

const normalize = (name?: string) => (name || '').trim().toLowerCase();
const formatQty = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** Every created product with the quantity purchased so far, the quantity now in stock and what that stock cost. */
export default function BusinessStock() {
  const { activeSme, products, deleteProduct } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const ids = new Set(products.map((p) => String(p.id)));
    const byId = new Map<string, number>();
    const byName = new Map<string, number>();
    (activeSme.purchases || []).forEach((purchase) => {
      if (String(purchase.status).toLowerCase() === 'cancelled') return;
      (purchase.items || []).forEach((item) => {
        // Lines without a known product id are matched by name, as in the reports.
        const linked = item.productId && ids.has(String(item.productId));
        const map = linked ? byId : byName;
        const key = linked ? String(item.productId) : normalize(item.productName);
        map.set(key, (map.get(key) || 0) + (Number(item.quantity) || 0));
      });
    });
    return products.map((p) => {
      const nameKey = normalize(p.name);
      const byNameQty = byName.get(nameKey) || 0;
      byName.delete(nameKey); // count once when two products share a name
      return {
        id: p.id,
        name: p.name,
        unit: p.unit || 'pcs',
        purchased: (byId.get(String(p.id)) || 0) + byNameQty,
        inStock: Number(p.stockQuantity) || 0,
        cost: (Number(p.stockQuantity) || 0) * (Number(p.costPrice) || 0),
        costMissing: Number(p.stockQuantity) > 0 && !(Number(p.costPrice) > 0)
      };
    });
  }, [products, activeSme.purchases]);
  const totalCost = rows.reduce((sum, row) => sum + row.cost, 0);

  const handleDelete = async (row: { id: string; name: string; purchased: number }) => {
    setError(null);
    const sold = (activeSme.sales || []).some((sale) =>
      (sale.items || []).some((item) => (item.productId ? String(item.productId) === String(row.id) : normalize(item.productName) === normalize(row.name)))
    );
    if (row.purchased > 0 || sold) return setError(`"${row.name}" cannot be deleted because it has purchases or sales.`);
    if (!window.confirm(`Delete "${row.name}"? This cannot be undone.`)) return;
    try {
      setDeletingId(row.id);
      await deleteProduct(row.id);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'The product could not be deleted.');
    } finally {
      setDeletingId(null);
    }
  };

  const actions = (row: (typeof rows)[number]) => (
    <>
      <Link to={`/stock/${row.id}/edit`} className="accounting-btn-secondary">
        <Pencil className="h-4 w-4" />
        <span>Edit</span>
      </Link>
      <button type="button" onClick={() => handleDelete(row)} disabled={deletingId === row.id} className="accounting-btn-secondary !text-danger">
        <Trash2 className="h-4 w-4" />
        <span>{deletingId === row.id ? 'Deleting...' : 'Delete'}</span>
      </button>
    </>
  );

  return (
    <div className="pb-12">
      <section className="cell-panel">
        <div className="flex items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <Warehouse className="h-6 w-6 shrink-0" />
          <h1 className="text-xl font-bold !text-white">Business stock</h1>
        </div>
        {error && (
          <div role="alert" className="m-4 flex items-center gap-2 rounded-lg border border-danger-line bg-danger-soft p-3 text-sm text-danger-ink">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {/* Phones and small tablets: one block per product, so nothing needs sliding sideways. */}
        <div className="divide-y divide-line lg:hidden">
          {rows.length === 0 && <p className="py-8 text-center text-muted">No products yet.</p>}
          {rows.map((row) => (
            <div key={row.id} className="space-y-3 p-4">
              <h2 className="break-words text-base font-semibold text-ink">{row.name}</h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm [&_dd]:break-words [&_dd]:text-right [&_dd]:font-mono">
                <dt className="text-muted">Purchased</dt>
                <dd>{formatQty(row.purchased)} {row.unit}</dd>
                <dt className="text-muted">In stock</dt>
                <dd className="font-semibold">{formatQty(row.inStock)} {row.unit}</dd>
                <dt className="text-muted">Cost amount</dt>
                <dd>{row.costMissing ? 'No cost' : formatRWF(row.cost)}</dd>
              </dl>
              <div className="grid grid-cols-2 gap-2 [&>*]:justify-center">{actions(row)}</div>
            </div>
          ))}
          {rows.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-x-4 p-4 font-bold">
              <span>Total</span>
              <span className="font-mono">{formatRWF(totalCost)}</span>
            </div>
          )}
        </div>
        <div className="hidden overflow-x-auto lg:block">
          <table className="cell-table">
            <thead>
              <tr>
                <th>Product</th>
                <th className="!text-right">Purchased</th>
                <th className="!text-right">In stock</th>
                <th className="!text-right">Cost amount</th>
                <th className="!text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted">No products yet.</td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="font-semibold">{row.name}</td>
                    <td className="whitespace-nowrap text-right font-mono">{formatQty(row.purchased)} {row.unit}</td>
                    <td className="whitespace-nowrap text-right font-mono font-semibold">{formatQty(row.inStock)} {row.unit}</td>
                    <td className="whitespace-nowrap text-right font-mono">{row.costMissing ? 'No cost' : formatRWF(row.cost)}</td>
                    <td className="whitespace-nowrap text-right">
                      <div className="flex justify-end gap-2">{actions(row)}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan={3} className="font-bold">Total</td>
                  <td className="whitespace-nowrap text-right font-mono font-bold">{formatRWF(totalCost)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>
    </div>
  );
}
