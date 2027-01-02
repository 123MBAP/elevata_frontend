import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { EditableProduct, MeasurementUnit } from '../lib/mockData';
import { DEFAULT_CATEGORY } from '../lib/productOptions';
import ProductFormFields from '../assets/components/ProductFormFields';

const messageOf = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

/** Loads the product, then opens its form. */
export default function EditProduct() {
  const { productId = '' } = useParams();
  const [product, setProduct] = useState<EditableProduct | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest(`/inventory/products/${productId}`)
      .then((res) => {
        if (!res?.data?.product?.opening) throw new Error('This product could not be opened.');
        if (active) setProduct(res.data.product);
      })
      .catch((err) => active && setError(messageOf(err, 'This product could not be opened.')));
    return () => {
      active = false;
    };
  }, [productId]);

  return (
    <div className="cell-panel">
      <div className="bg-brand-strong px-5 py-4">
        <h1 className="text-lg font-bold !text-white sm:text-xl">Edit product</h1>
      </div>
      {product ? (
        <EditProductForm key={product.id} product={product} />
      ) : (
        <p role={error ? 'alert' : 'status'} className={`p-5 text-sm sm:p-7 ${error ? 'text-danger-ink' : 'text-muted'}`}>{error || 'Loading...'}</p>
      )}
    </div>
  );
}

/** Only what was entered when the product was created can change; purchased quantities and costs cannot. */
function EditProductForm({ product }: { product: EditableProduct }) {
  const { updateProduct } = useApp();
  const navigate = useNavigate();
  const { opening } = product;
  const [name, setName] = useState(product.name);
  const [description, setDescription] = useState(product.description || '');
  const [unit, setUnit] = useState(product.unit as MeasurementUnit);
  const [stockQuantity, setStockQuantity] = useState<number | ''>(opening.quantity);
  const [costPrice, setCostPrice] = useState<number | ''>(opening.cost || '');
  const [reorderLevel, setReorderLevel] = useState<number | ''>(product.reorderLevel ?? '');
  const [category, setCategory] = useState(product.category || DEFAULT_CATEGORY);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError('Product name is required.');
    if (stockQuantity === '' || stockQuantity < 0) return setError('Please provide a valid quantity.');
    if (stockQuantity < opening.sold) {
      return setError(`${opening.sold} ${product.unit} of this stock are already sold, so the quantity cannot be less than ${opening.sold}.`);
    }

    const changed = {
      ...(stockQuantity !== opening.quantity && { quantity: stockQuantity }),
      ...(!opening.costLocked && Number(costPrice) !== opening.cost && { cost: Number(costPrice) })
    };
    try {
      setIsSubmitting(true);
      await updateProduct(product.id, {
        name: name.trim(),
        description: description.trim(),
        category,
        ...(unit !== product.unit && { unit }),
        ...(reorderLevel !== '' && { reorderLevel }),
        ...(Object.keys(changed).length > 0 && { opening: changed })
      });
      navigate('/stock');
    } catch (err) {
      setError(messageOf(err, 'The product could not be saved. Please try again.'));
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-7">
      <ProductFormFields
        values={{ name, description, unit, stockQuantity, reorderLevel, category }}
        setters={{ setName, setDescription, setUnit, setStockQuantity, setReorderLevel, setCategory }}
        cost={{ value: costPrice, onChange: setCostPrice, locked: opening.costLocked }}
        unitLocked={product.hasHistory}
        error={error}
      />
      <div className="flex justify-end">
        <button type="submit" disabled={isSubmitting} className="accounting-btn-primary">
          <Check className="h-4 w-4" />
          <span>{isSubmitting ? 'Saving...' : 'Save'}</span>
        </button>
      </div>
    </form>
  );
}
