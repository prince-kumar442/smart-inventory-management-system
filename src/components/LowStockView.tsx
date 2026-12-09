import {
  AlertTriangle,
  ArrowDownLeft,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Product } from '../types/inventory';
import { formatCurrency, formatNumber } from '../utils/formatters';

interface LowStockViewProps {
  lowStockProducts: Product[];
  onRestockProduct: (product: Product, suggestedQty: number) => void;
}

export function LowStockView({
  lowStockProducts,
  onRestockProduct,
}: LowStockViewProps) {
  const outOfStockCount = lowStockProducts.filter(
    (p) => p.availableQuantity === 0
  ).length;
  const belowReorderCount = lowStockProducts.length - outOfStockCount;

  const totalDeficitUnits = lowStockProducts.reduce(
    (sum, p) => sum + Math.max(0, p.reorderLevel - p.availableQuantity),
    0
  );

  const estimatedRestockCost = lowStockProducts.reduce((sum, p) => {
    const suggested = Math.max(
      p.reorderLevel * 2 - p.availableQuantity,
      p.reorderLevel - p.availableQuantity
    );
    return sum + suggested * p.purchasePrice;
  }, 0);

  return (
    <div className="space-y-5">
      {/* Alert Triage Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className={`rounded-xl border p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
            outOfStockCount > 0
              ? 'bg-red-50/70 border-red-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <p className="text-xs font-medium text-slate-600">
            Critical Out of Stock
          </p>
          <p
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              outOfStockCount > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {formatNumber(outOfStockCount)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Products with zero available units
          </p>
        </div>

        <div
          className={`rounded-xl border p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
            belowReorderCount > 0
              ? 'bg-amber-50/70 border-amber-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <p className="text-xs font-medium text-slate-600">
            Below Reorder Level
          </p>
          <p
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              belowReorderCount > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {formatNumber(belowReorderCount)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Products needing restock soon
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-600">
            Shortfall / Est. Replenishment
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F2140]">
            {formatNumber(totalDeficitUnits)} units
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            Target restock budget: {formatCurrency(estimatedRestockCost)}
          </p>
        </div>
      </div>

      {/* Low Stock Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Low Stock &amp; Reorder Alerts
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All stationery items currently at or below their minimum reorder threshold
            </p>
          </div>
          <span className="text-xs font-medium text-slate-600 font-mono tabular-nums">
            {lowStockProducts.length} active alert
            {lowStockProducts.length === 1 ? '' : 's'}
          </span>
        </div>

        {lowStockProducts.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              Zero Low Stock Alerts
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Every product in the campus stationery store is stocked above its reorder level.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5 whitespace-nowrap">Severity</th>
                  <th className="py-3 px-4 whitespace-nowrap">Product Name</th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Available Qty
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Reorder Level
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Shortfall
                  </th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">
                    Quick Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {lowStockProducts.map((item) => {
                  const isOut = item.availableQuantity === 0;
                  const deficit = Math.max(
                    0,
                    item.reorderLevel - item.availableQuantity
                  );
                  const suggestedOrder = Math.max(
                    1,
                    item.reorderLevel * 2 - item.availableQuantity,
                    deficit
                  );

                  return (
                    <tr
                      key={item.id}
                      className={
                        isOut
                          ? 'bg-red-50/60 hover:bg-red-50 transition-colors'
                          : 'bg-amber-50/50 hover:bg-amber-50/80 transition-colors'
                      }
                    >
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
                            <XCircle className="w-4 h-4 shrink-0" />
                            <span>Critical · Out of Stock</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
                            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                            <span>Warning · Below Reorder</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <p className="text-xs font-mono text-slate-500">
                          {item.productId} · {item.sku}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                          isOut ? 'text-red-700' : 'text-amber-800'
                        }`}
                      >
                        {formatNumber(item.availableQuantity)} {item.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatNumber(item.reorderLevel)} {item.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-red-700 whitespace-nowrap">
                        -{formatNumber(deficit)} {item.unit}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onRestockProduct(item, suggestedOrder)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F2140] hover:bg-[#19335E] rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                          <span>Restock (+{suggestedOrder})</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
