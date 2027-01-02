import { useState, type FormEvent } from 'react';
import { Check, CheckCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MeasurementUnit } from '../lib/mockData';
import { DEFAULT_CATEGORY } from '../lib/productOptions';
import ProductFormFields from '../assets/components/ProductFormFields';

/** Add a product with its opening stock and what that stock cost per unit. Later purchases keep their own cost and the oldest stock is sold first; price is set at each sale. */
export default function AddProduct() {
  const { createProduct } = useApp();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState<MeasurementUnit>('kgs');
  const [stockQuantity, setStockQuantity] = useState<number | ''>('');
  const [costPrice, setCostPrice] = useState<number | ''>('');
  const [reorderLevel, setReorderLevel] = useState<number | ''>(10);
  const [category, setCategory] = useState(DEFAULT_CATEGORY);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreated(null);
    if (!name.trim()) return setError('Product name is required.');
    if (stockQuantity === '' || Number(stockQuantity) < 0) return setError('Please provide a valid initial quantity.');
    if (Number(stockQuantity) > 0 && !(Number(costPrice) > 0)) return setError('Please enter what each unit in stock cost you.');

    try {
      setIsSubmitting(true);
      const product = await createProduct({
        name: name.trim(),
        description: description.trim() || undefined,
        unit,
        stockQuantity: Number(stockQuantity),
        costPrice: Number(costPrice) || 0,
        reorderLevel: reorderLevel !== '' ? Number(reorderLevel) : 5,
        category
      });
      setCreated(product.name);
      setName('');
      setDescription('');
      setUnit('kgs');
      setStockQuantity('');
      setCostPrice('');
      setReorderLevel(10);
      setCategory(DEFAULT_CATEGORY);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Failed to create product. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="cell-panel">
      <div className="bg-brand-strong px-5 py-4">
        <h1 className="text-lg font-bold !text-white sm:text-xl">Add a new product</h1>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-7">
        {created && (
          <div role="status" className="flex items-center gap-2 rounded-lg border border-success-line bg-success-soft p-3 text-sm text-success-ink">
            <CheckCircle className="h-4 w-4 shrink-0" />
            <span>"{created}" was added to your products.</span>
          </div>
        )}
        <ProductFormFields
          values={{ name, description, unit, stockQuantity, reorderLevel, category }}
          setters={{ setName, setDescription, setUnit, setStockQuantity, setReorderLevel, setCategory }}
          cost={{ value: costPrice, onChange: setCostPrice }}
          error={error}
          autoFocusName
        />
        <div className="flex justify-end">
          <button type="submit" disabled={isSubmitting} className="accounting-btn-primary">
            <Check className="h-4 w-4" />
            <span>{isSubmitting ? 'Saving...' : 'Save'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
