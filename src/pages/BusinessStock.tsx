import { useMemo } from 'react';
import { Warehouse } from 'lucide-react';
import { useApp } from '../context/AppContext';
import BackToQuickActions from '../assets/components/BackToQuickActions';

const normalize = (name?: string) => (name || '').trim().toLowerCase();
const formatQty = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** Every created product with the quantity purchased so far and the quantity now in stock. */
export default function BusinessStock() {
  const { activeSme, products } = useApp();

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
        inStock: Number(p.stockQuantity) || 0
      };
    });
  }, [products, activeSme.purchases]);

  return (
    <div className="pb-12">
      <section className="cell-panel">
        <div className="flex items-center gap-3 bg-brand-strong px-5 py-4 text-white">
          <BackToQuickActions />
          <Warehouse className="h-6 w-6 shrink-0" />
          <h1 className="text-xl font-bold !text-white">Business stock</h1>
        </div>
        <div className="overflow-x-auto">
          <table className="cell-table">
            <thead>
              <tr>
                <th>Product</th>
                <th className="!text-right">Purchased</th>
                <th className="!text-right">In stock</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-muted">No products yet.</td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="font-semibold">{row.name}</td>
                    <td className="whitespace-nowrap text-right font-mono">{formatQty(row.purchased)} {row.unit}</td>
                    <td className="whitespace-nowrap text-right font-mono font-semibold">{formatQty(row.inStock)} {row.unit}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
