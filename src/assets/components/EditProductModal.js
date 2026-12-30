import { jsx as _jsx } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { Edit3 } from 'lucide-react';
import ProductFormModal from './ProductFormModal';
import { UNIT_OPTIONS, CATEGORY_OPTIONS, DEFAULT_CATEGORY } from './CreateProductModal';
export default function EditProductModal({ isOpen, product, onClose, onSubmit }) {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [unit, setUnit] = useState('kgs');
    const [unitPrice, setUnitPrice] = useState('');
    const [costPrice, setCostPrice] = useState('');
    const [stockQuantity, setStockQuantity] = useState('');
    const [reorderLevel, setReorderLevel] = useState(10);
    const [category, setCategory] = useState(DEFAULT_CATEGORY);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (product) {
            setName(product.name || '');
            setDescription(product.description || '');
            setUnit(product.unit || 'kgs');
            setUnitPrice(product.unitPrice ?? '');
            setCostPrice(product.costPrice ?? '');
            setStockQuantity(product.stockQuantity ?? '');
            setReorderLevel(product.reorderLevel ?? 10);
            setCategory(product.category || DEFAULT_CATEGORY);
            setError(null);
        }
    }, [product]);
    if (!isOpen || !product)
        return null;
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        if (!name.trim()) {
            setError('Product name is required.');
            return;
        }
        if (unitPrice !== '' && Number(unitPrice) < 0) {
            setError('Please provide a valid price per unit.');
            return;
        }
        if (stockQuantity === '' || Number(stockQuantity) < 0) {
            setError('Please provide a valid stock quantity.');
            return;
        }
        try {
            setIsSubmitting(true);
            await onSubmit(product.id, {
                name: name.trim(),
                description: description.trim() || undefined,
                unit,
                unitPrice: Number(unitPrice) || 0,
                costPrice: costPrice !== '' ? Number(costPrice) : undefined,
                stockQuantity: Number(stockQuantity),
                reorderLevel: reorderLevel !== '' ? Number(reorderLevel) : 5,
                category
            });
            onClose();
        }
        catch (err) {
            setError(err.message || 'Failed to update product.');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    return (_jsx(ProductFormModal, { title: "Edit product", subtitle: `${product.name} — past sales and purchases keep their original values`, icon: Edit3, stockLabel: "Current stock", valuationLabel: "Updated inventory value", submitLabel: "Save changes", savingLabel: "Saving\u2026", values: { name, description, unit, unitPrice, costPrice, stockQuantity, reorderLevel, category }, setters: { setName, setDescription, setUnit, setUnitPrice, setCostPrice, setStockQuantity, setReorderLevel, setCategory }, unitOptions: UNIT_OPTIONS, categoryOptions: CATEGORY_OPTIONS, error: error, isSubmitting: isSubmitting, onClose: onClose, onSubmit: handleSubmit }));
}
