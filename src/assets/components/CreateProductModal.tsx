import React, { useState } from 'react';
import { PackagePlus } from 'lucide-react';
import ProductFormModal from './ProductFormModal';
import { MeasurementUnit } from '../../lib/mockData';

interface CreateProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (productData: {
    name: string;
    description?: string;
    unit: string;
    unitPrice: number;
    costPrice?: number;
    stockQuantity: number;
    reorderLevel?: number;
    category?: string;
  }) => Promise<void> | void;
}

export const UNIT_OPTIONS: { value: MeasurementUnit; label: string; desc: string }[] = [
  { value: 'kgs', label: 'Kilograms (kgs)', desc: 'Weight (solids, produce, grain)' },
  { value: 'meters', label: 'Meters (m)', desc: 'Length (fabric, timber, pipes)' },
  { value: 'm²', label: 'Square Meters (m²)', desc: 'Area (tiles, roofing, glass)' },
  { value: 'l', label: 'Liters (L)', desc: 'Volume (milk, oil, liquids)' },
  { value: 'dozen', label: 'Dozen (12 pcs)', desc: 'Count batches (eggs, bakery)' },
  { value: 'pcs', label: 'Pieces (pcs)', desc: 'Individual units & items' },
  { value: 'box', label: 'Boxes (bx)', desc: 'Standard boxed cartons' },
  { value: 'bag', label: 'Bags / Sacks (bg)', desc: 'Packaged sacks (e.g. 25kg/50kg)' },
  { value: 'tons', label: 'Metric Tons (t)', desc: 'Bulk commercial freight' },
  { value: 'packs', label: 'Packs (pk)', desc: 'Retail packets / bundles' },
  { value: 'pairs', label: 'Pairs (pr)', desc: 'Footwear, garments, gloves' },
];

export const CATEGORY_OPTIONS = [
  'General Merchandise',
  'Food & Groceries',
  'Agriculture & Produce',
  'Building & Hardware',
  'Textiles & Garments',
  'Beverages & Liquids',
  'Automotive & Spares',
  'Electronics & Tools',
  'Chemicals & Cleaning'
];

export default function CreateProductModal({ isOpen, onClose, onSubmit }: CreateProductModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState<MeasurementUnit>('kgs');
  const [unitPrice, setUnitPrice] = useState<number | ''>('');
  const [costPrice, setCostPrice] = useState<number | ''>('');
  const [stockQuantity, setStockQuantity] = useState<number | ''>('');
  const [reorderLevel, setReorderLevel] = useState<number | ''>(10);
  const [category, setCategory] = useState('General Merchandise');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Product name is required.');
      return;
    }

    if (unitPrice === '' || Number(unitPrice) < 0) {
      setError('Please provide a valid price per unit.');
      return;
    }

    if (stockQuantity === '' || Number(stockQuantity) < 0) {
      setError('Please provide a valid initial quantity.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onSubmit({
        name: name.trim(),
        description: description.trim() || undefined,
        unit,
        unitPrice: Number(unitPrice),
        costPrice: costPrice !== '' ? Number(costPrice) : undefined,
        stockQuantity: Number(stockQuantity),
        reorderLevel: reorderLevel !== '' ? Number(reorderLevel) : 5,
        category
      });

      // Reset form on success
      setName('');
      setDescription('');
      setUnit('kgs');
      setUnitPrice('');
      setCostPrice('');
      setStockQuantity('');
      setReorderLevel(10);
      setCategory('General Merchandise');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create product. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ProductFormModal
      title="New master product"
      subtitle="Add a product with its unit, price and opening stock"
      icon={PackagePlus}
      stockLabel="Opening stock"
      valuationLabel="Opening inventory value"
      submitLabel="Create product"
      savingLabel="Saving…"
      values={{ name, description, unit, unitPrice, costPrice, stockQuantity, reorderLevel, category }}
      setters={{ setName, setDescription, setUnit, setUnitPrice, setCostPrice, setStockQuantity, setReorderLevel, setCategory }}
      unitOptions={UNIT_OPTIONS}
      categoryOptions={CATEGORY_OPTIONS}
      error={error}
      isSubmitting={isSubmitting}
      autoFocusName
      onClose={onClose}
      onSubmit={handleSubmit}
    />
  );
}
