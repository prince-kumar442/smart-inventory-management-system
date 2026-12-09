import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  Product,
  ProductCategory,
  ProductFormData,
} from '../types/inventory';
import {
  generateNextProductId,
  validateProductForm,
} from '../services/inventoryService';

interface ProductModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  existingProducts: Product[];
  onClose: () => void;
  onSave: (formData: ProductFormData, editingId?: string) => void;
}

const DEFAULT_UNITS = ['pcs', 'packs', 'reams', 'sets', 'pads', 'units', 'boxes'];

export function ProductModal({
  isOpen,
  editingProduct,
  existingProducts,
  onClose,
  onSave,
}: ProductModalProps) {
  const [formData, setFormData] = useState<ProductFormData>({
    productId: '',
    name: '',
    sku: '',
    category: 'Notebooks & Paper',
    purchasePrice: 0,
    sellingPrice: 0,
    availableQuantity: 0,
    reorderLevel: 10,
    unit: 'pcs',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingProduct) {
      setFormData({
        productId: editingProduct.productId,
        name: editingProduct.name,
        sku: editingProduct.sku,
        category: editingProduct.category,
        purchasePrice: editingProduct.purchasePrice,
        sellingPrice: editingProduct.sellingPrice,
        availableQuantity: editingProduct.availableQuantity,
        reorderLevel: editingProduct.reorderLevel,
        unit: editingProduct.unit,
      });
    } else {
      setFormData({
        productId: generateNextProductId(existingProducts),
        name: '',
        sku: '',
        category: 'Notebooks & Paper',
        purchasePrice: 0,
        sellingPrice: 0,
        availableQuantity: 0,
        reorderLevel: 15,
        unit: 'pcs',
      });
    }
    setErrors({});
  }, [isOpen, editingProduct, existingProducts]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateProductForm(
      formData,
      existingProducts,
      editingProduct?.id
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSave(
      {
        ...formData,
        productId: formData.productId.trim().toUpperCase(),
        name: formData.name.trim(),
        sku: formData.sku.trim().toUpperCase(),
        unit: formData.unit.trim().toLowerCase(),
      },
      editingProduct?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h2
              id="product-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {editingProduct
                ? 'Update product specifications, pricing, and reorder threshold'
                : 'Register a new stationery item in the campus store catalog'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {/* Product Name */}
          <div>
            <label
              htmlFor="prod-name"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Product Name <span className="text-red-600">*</span>
            </label>
            <input
              id="prod-name"
              type="text"
              value={formData.name}
              onChange={(e) => {
                setFormData({ ...formData, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: '' });
              }}
              placeholder="e.g. Classmate Spiral Notebook (240 Pages)"
              className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20 ${
                errors.name
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-slate-300 focus:border-[#0F2140]'
              }`}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600">{errors.name}</p>
            )}
          </div>

          {/* Product ID & SKU */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prod-id"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Product ID <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-id"
                type="text"
                value={formData.productId}
                onChange={(e) => {
                  setFormData({ ...formData, productId: e.target.value });
                  if (errors.productId) setErrors({ ...errors, productId: '' });
                }}
                placeholder="PRD-1016"
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20 ${
                  errors.productId
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#0F2140]'
                }`}
              />
              {errors.productId && (
                <p className="mt-1 text-xs text-red-600">{errors.productId}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="prod-sku"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                SKU Code <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-sku"
                type="text"
                value={formData.sku}
                onChange={(e) => {
                  setFormData({ ...formData, sku: e.target.value });
                  if (errors.sku) setErrors({ ...errors, sku: '' });
                }}
                placeholder="STN-NB-240"
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20 ${
                  errors.sku
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#0F2140]'
                }`}
              />
              {errors.sku && (
                <p className="mt-1 text-xs text-red-600">{errors.sku}</p>
              )}
            </div>
          </div>

          {/* Category & Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prod-category"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Category <span className="text-red-600">*</span>
              </label>
              <select
                id="prod-category"
                value={formData.category}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    category: e.target.value as ProductCategory,
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="prod-unit"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Counting Unit <span className="text-red-600">*</span>
              </label>
              <select
                id="prod-unit"
                value={formData.unit}
                onChange={(e) =>
                  setFormData({ ...formData, unit: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
              >
                {DEFAULT_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Purchase Price & Selling Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prod-purchase-price"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Purchase Price (INR ₹) <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-purchase-price"
                type="number"
                min={0}
                step="0.01"
                value={formData.purchasePrice}
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    purchasePrice: Number(e.target.value),
                  });
                  if (errors.purchasePrice)
                    setErrors({ ...errors, purchasePrice: '' });
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20 ${
                  errors.purchasePrice
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#0F2140]'
                }`}
              />
              {errors.purchasePrice && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.purchasePrice}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="prod-selling-price"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Selling Price (INR ₹) <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-selling-price"
                type="number"
                min={0}
                step="0.01"
                value={formData.sellingPrice}
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    sellingPrice: Number(e.target.value),
                  });
                  if (errors.sellingPrice)
                    setErrors({ ...errors, sellingPrice: '' });
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20 ${
                  errors.sellingPrice
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#0F2140]'
                }`}
              />
              {errors.sellingPrice && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.sellingPrice}
                </p>
              )}
            </div>
          </div>

          {/* Available Quantity & Reorder Level */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prod-qty"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Available Quantity <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-qty"
                type="number"
                min={0}
                step={1}
                value={formData.availableQuantity}
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    availableQuantity: Number(e.target.value),
                  });
                  if (errors.availableQuantity)
                    setErrors({ ...errors, availableQuantity: '' });
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20 ${
                  errors.availableQuantity
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#0F2140]'
                }`}
              />
              {errors.availableQuantity && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.availableQuantity}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="prod-reorder"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Reorder Level <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-reorder"
                type="number"
                min={0}
                step={1}
                value={formData.reorderLevel}
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    reorderLevel: Number(e.target.value),
                  });
                  if (errors.reorderLevel)
                    setErrors({ ...errors, reorderLevel: '' });
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20 ${
                  errors.reorderLevel
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#0F2140]'
                }`}
              />
              {errors.reorderLevel && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.reorderLevel}
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0F2140] hover:bg-[#19335E] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {editingProduct ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
