import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { MovementType, Product, StockMovementInput } from '../types/inventory';
import { formatNumber, getTodayInputDate } from '../utils/formatters';

interface StockMovementViewProps {
  products: Product[];
  initialProductDocId?: string;
  initialMovementType?: MovementType;
  initialQuantity?: number;
  onSubmitMovement: (input: StockMovementInput) => Promise<boolean>;
}

export function StockMovementView({
  products,
  initialProductDocId,
  initialMovementType = 'IN',
  initialQuantity,
  onSubmitMovement,
}: StockMovementViewProps) {
  const [productDocId, setProductDocId] = useState<string>(
    initialProductDocId || products[0]?.id || ''
  );
  const [movementType, setMovementType] = useState<MovementType>(initialMovementType);
  const [quantity, setQuantity] = useState<string>(
    initialQuantity ? String(initialQuantity) : '1'
  );
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayInputDate());
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (initialProductDocId) {
      setProductDocId(initialProductDocId);
    } else if (!productDocId && products[0]) {
      setProductDocId(products[0].id);
    }
  }, [initialProductDocId, products, productDocId]);

  useEffect(() => {
    setMovementType(initialMovementType);
  }, [initialMovementType]);

  useEffect(() => {
    if (initialQuantity && initialQuantity > 0) {
      setQuantity(String(initialQuantity));
    }
  }, [initialQuantity]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === productDocId) || null,
    [products, productDocId]
  );

  const parsedQty = Number.parseInt(quantity, 10);
  const isQtyValid = !Number.isNaN(parsedQty) && parsedQty > 0 && String(parsedQty) === quantity.trim();

  const projectedStock = useMemo(() => {
    if (!selectedProduct || !isQtyValid) return null;
    return movementType === 'IN'
      ? selectedProduct.availableQuantity + parsedQty
      : selectedProduct.availableQuantity - parsedQty;
  }, [selectedProduct, movementType, parsedQty, isQtyValid]);

  const wouldBeNegative =
    projectedStock !== null && projectedStock < 0;

  const generateRefNumber = () => {
    const prefix = movementType === 'IN' ? 'PO-GLA' : 'ISS-CS';
    const randomCode = Math.floor(100 + Math.random() * 900);
    setReferenceNumber(`${prefix}-${randomCode}`);
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!selectedProduct) {
      setFormError('Please select a product from the catalog.');
      return;
    }

    if (!isQtyValid) {
      setFormError('Quantity must be a positive whole number greater than 0.');
      return;
    }

    if (!referenceNumber.trim()) {
      setFormError('Please enter a valid Reference Number (e.g. PO-GLA-910 or POS-8850).');
      return;
    }

    if (!date) {
      setFormError('Please select a valid movement date.');
      return;
    }

    if (movementType === 'OUT' && parsedQty > selectedProduct.availableQuantity) {
      setFormError(
        `Negative inventory prevented: "${selectedProduct.name}" only has ${selectedProduct.availableQuantity} ${selectedProduct.unit} in stock.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await onSubmitMovement({
        productDocId: selectedProduct.id,
        type: movementType,
        quantity: parsedQty,
        referenceNumber: referenceNumber.trim(),
        date,
        notes: notes.trim() || undefined,
      });

      if (success) {
        setQuantity('1');
        setReferenceNumber('');
        setNotes('');
        setFormError('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
      {/* Movement Form (3/5) */}
      <section className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <h2 className="text-base font-semibold text-slate-900">
            Record Stock Movement
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Log incoming vendor deliveries (Stock IN) or campus counter/department issues (Stock OUT)
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          {/* Movement Type Segmented Selector */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Movement Type <span className="text-red-600">*</span>
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setMovementType('IN');
                  setFormError('');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border text-sm font-semibold transition-colors ${
                  movementType === 'IN'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                    : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4" />
                <span>Stock IN (Receive)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMovementType('OUT');
                  setFormError('');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border text-sm font-semibold transition-colors ${
                  movementType === 'OUT'
                    ? 'bg-[#0F2140] border-[#0F2140] text-white shadow-xs'
                    : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Stock OUT (Issue / Sale)</span>
              </button>
            </div>
          </div>

          {/* Select Product */}
          <div>
            <label
              htmlFor="mov-product"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Select Product <span className="text-red-600">*</span>
            </label>
            <select
              id="mov-product"
              value={productDocId}
              onChange={(e) => {
                setProductDocId(e.target.value);
                setFormError('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
            >
              {products.length === 0 && (
                <option value="">No products available</option>
              )}
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.productId}) — Available: {p.availableQuantity} {p.unit}
                </option>
              ))}
            </select>
          </div>

          {/* Quantity & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="mov-qty"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Quantity ({selectedProduct?.unit || 'units'}){' '}
                <span className="text-red-600">*</span>
              </label>
              <input
                id="mov-qty"
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setFormError('');
                }}
                placeholder="Enter quantity"
                className={`w-full rounded-lg border px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20 ${
                  wouldBeNegative
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-[#0F2140]'
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="mov-date"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Movement Date <span className="text-red-600">*</span>
              </label>
              <input
                id="mov-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setFormError('');
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono text-slate-900 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
              />
            </div>
          </div>

          {/* Reference Number */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="mov-ref"
                className="block text-xs font-semibold text-slate-700"
              >
                Reference Number <span className="text-red-600">*</span>
              </label>
              <button
                type="button"
                onClick={generateRefNumber}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F2140] hover:underline"
              >
                <Sparkles className="w-3 h-3" />
                <span>Auto-generate</span>
              </button>
            </div>
            <input
              id="mov-ref"
              type="text"
              value={referenceNumber}
              onChange={(e) => {
                setReferenceNumber(e.target.value);
                setFormError('');
              }}
              placeholder={
                movementType === 'IN'
                  ? 'e.g. PO-GLA-910 (Purchase Order / Invoice)'
                  : 'e.g. ISS-CS-420 or POS-8850 (Issue Slip / Bill)'
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono text-slate-900 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
            />
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="mov-notes"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Remarks / Department Note (Optional)
            </label>
            <input
              id="mov-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Issued to Computer Engineering Lab or Vendor restock"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
            />
          </div>

          {/* Inline Error Banner */}
          {(formError || wouldBeNegative) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">
                {formError ||
                  `Negative inventory blocked: Requested Stock OUT (${parsedQty}) exceeds current available stock (${selectedProduct?.availableQuantity}).`}
              </p>
            </div>
          )}

          {/* Submit */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setQuantity('1');
                setReferenceNumber('');
                setNotes('');
                setDate(getTodayInputDate());
                setFormError('');
              }}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={products.length === 0 || wouldBeNegative || isSubmitting}
              className={`px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                movementType === 'IN'
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-[#0F2140] hover:bg-[#19335E]'
              }`}
            >
              {isSubmitting
                ? 'Recording...'
                : movementType === 'IN'
                  ? 'Confirm Stock IN'
                  : 'Confirm Stock OUT'}
            </button>
          </div>
        </form>
      </section>

      {/* Live Stock Impact Preview Panel (2/5) */}
      <aside className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-6 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Live Stock Impact Preview
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Automatic negative-inventory check before committing transaction
          </p>
        </div>

        {selectedProduct ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-mono text-slate-500">
                {selectedProduct.productId} · {selectedProduct.sku}
              </p>
              <p className="text-sm font-semibold text-slate-900 mt-1">
                {selectedProduct.name}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedProduct.category}
              </p>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              <div className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="text-slate-600">Current Available</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatNumber(selectedProduct.availableQuantity)}{' '}
                  {selectedProduct.unit}
                </span>
              </div>

              <div className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="text-slate-600">Reorder Threshold</span>
                <span className="font-mono tabular-nums text-slate-700">
                  {formatNumber(selectedProduct.reorderLevel)} {selectedProduct.unit}
                </span>
              </div>

              <div className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="text-slate-600">Adjustment</span>
                <span
                  className={`font-mono tabular-nums font-semibold ${
                    movementType === 'IN' ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {isQtyValid
                    ? `${movementType === 'IN' ? '+' : '-'}${parsedQty} ${selectedProduct.unit}`
                    : '—'}
                </span>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 text-sm bg-slate-50">
                <span className="font-semibold text-slate-900">
                  Projected Balance
                </span>
                <span
                  className={`font-mono tabular-nums font-bold text-base ${
                    projectedStock === null
                      ? 'text-slate-400'
                      : projectedStock < 0
                        ? 'text-red-600'
                        : projectedStock <= selectedProduct.reorderLevel
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                  }`}
                >
                  {projectedStock !== null
                    ? `${formatNumber(projectedStock)} ${selectedProduct.unit}`
                    : '—'}
                </span>
              </div>
            </div>

            {/* Projected Status Callout */}
            {projectedStock !== null && (
              <div
                className={`rounded-lg border px-4 py-3 flex items-start gap-2.5 text-xs ${
                  projectedStock < 0
                    ? 'border-red-200 bg-red-50 text-red-800'
                    : projectedStock <= selectedProduct.reorderLevel
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {projectedStock < 0 ? (
                  <>
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>
                      Submission blocked: Store policy prevents stock from falling below 0.
                    </span>
                  </>
                ) : projectedStock <= selectedProduct.reorderLevel ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Resulting stock ({projectedStock}) is at or below the reorder level ({selectedProduct.reorderLevel}) and will trigger a Low Stock Alert.
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      Stock level remains healthy above the configured reorder threshold.
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Add at least one product to record stock movements.
          </p>
        )}
      </aside>
    </div>
  );
}
