import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Download,
  Package,
  Plus,
} from 'lucide-react';
import {
  CategoryStockSummary,
  DailyMovementPoint,
  InventoryStats,
  NavSection,
  Product,
  StockMovement,
} from '../types/inventory';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/formatters';
import { InventoryChart } from './InventoryChart';

interface DashboardViewProps {
  stats: InventoryStats;
  dailyMovements: DailyMovementPoint[];
  categorySummaries: CategoryStockSummary[];
  lowStockProducts: Product[];
  recentMovements: StockMovement[];
  onNavigate: (section: NavSection) => void;
  onQuickAddProduct: () => void;
  onQuickStockMovement: (type: 'IN' | 'OUT', productDocId?: string) => void;
  onExportProductsCsv: () => void;
}

export function DashboardView({
  stats,
  dailyMovements,
  categorySummaries,
  lowStockProducts,
  recentMovements,
  onNavigate,
  onQuickAddProduct,
  onQuickStockMovement,
  onExportProductsCsv,
}: DashboardViewProps) {
  return (
    <div className="space-y-6">
      {/* Quick Action Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-slate-600">
          <span className="font-semibold text-slate-900">Store Operations</span>
          <span className="mx-2 text-slate-300" aria-hidden="true">
            ·
          </span>
          <span>
            Inventory Valuation:{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {formatCurrency(stats.totalInventoryValue)}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onQuickAddProduct}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2140] hover:bg-[#19335E] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickStockMovement('IN')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>Record Stock IN</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickStockMovement('OUT')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Record Stock OUT</span>
          </button>
          <button
            type="button"
            onClick={onExportProductsCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 5 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="text-left bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 hover:border-[#1E3A8A]/40 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Products</span>
            <Package className="w-4 h-4 text-[#0F2140]" />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatNumber(stats.totalProducts)}
          </p>
          <p className="mt-1 text-xs text-slate-500 group-hover:text-[#0F2140] transition-colors">
            Active stationery SKUs
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="text-left bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 hover:border-[#1E3A8A]/40 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total Stock Quantity
            </span>
            <Boxes className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatNumber(stats.totalStockQuantity)}
          </p>
          <p className="mt-1 text-xs text-slate-500 group-hover:text-[#0F2140] transition-colors">
            Units currently on hand
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('low-stock')}
          className={`text-left rounded-xl border shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 transition-colors ${
            stats.lowStockCount > 0
              ? 'bg-amber-50/50 border-amber-200 hover:border-amber-300'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">
              Low Stock Products
            </span>
            <AlertTriangle
              className={`w-4 h-4 ${
                stats.lowStockCount > 0 ? 'text-amber-600' : 'text-slate-400'
              }`}
            />
          </div>
          <p
            className={`mt-2.5 text-2xl font-bold font-mono tabular-nums ${
              stats.lowStockCount > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {formatNumber(stats.lowStockCount)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {stats.outOfStockCount > 0
              ? `${stats.outOfStockCount} out of stock`
              : 'Below reorder threshold'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="text-left bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 hover:border-emerald-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Stock IN</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            +{formatNumber(stats.totalStockIn)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Units received</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="text-left bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 hover:border-slate-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Stock OUT</span>
            <ArrowUpRight className="w-4 h-4 text-slate-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            -{formatNumber(stats.totalStockOut)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Units issued or sold</p>
        </button>
      </div>

      {/* Middle Row: Chart (2/3) + Low Stock Notifications (1/3) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2">
          <InventoryChart
            dailyMovements={dailyMovements}
            categorySummaries={categorySummaries}
          />
        </div>

        {/* Low Stock Notifications Panel */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Low Stock Alerts
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Items requiring immediate replenishment
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('low-stock')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2140] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm font-medium text-slate-800">
                All stock levels healthy
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Every product is at or above its configured reorder level.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockProducts.slice(0, 5).map((item) => {
                const isOut = item.availableQuantity === 0;
                return (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {item.name}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                        <span
                          className={`font-semibold ${
                            isOut ? 'text-red-600' : 'text-amber-700'
                          }`}
                        >
                          {isOut ? 'Out of Stock' : 'Low Stock'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {item.availableQuantity} / {item.reorderLevel} {item.unit}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickStockMovement('IN', item.id)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-[#0F2140] bg-slate-100 hover:bg-[#0F2140] hover:text-white rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      Restock
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Stock Movements Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent Stock Movements
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest incoming shipments and counter/department issues
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2140] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Full history</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentMovements.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              No stock movements recorded yet
            </p>
            <button
              type="button"
              onClick={() => onQuickStockMovement('IN')}
              className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#0F2140] rounded-lg hover:bg-[#19335E] transition-colors"
            >
              Record First Movement
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-5 whitespace-nowrap">Transaction ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Product</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Type</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Quantity</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Reference No.</th>
                  <th className="py-2.5 px-5 text-right whitespace-nowrap">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentMovements.slice(0, 6).map((mov) => (
                  <tr
                    key={mov.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {mov.transactionId}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 truncate max-w-[260px]">
                        {mov.productName}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {mov.productId} · {mov.sku}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          mov.type === 'IN' ? 'text-emerald-700' : 'text-slate-700'
                        }`}
                      >
                        {mov.type === 'IN' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 text-red-600" />
                        )}
                        <span>{mov.type === 'IN' ? 'Stock IN' : 'Stock OUT'}</span>
                      </span>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        mov.type === 'IN' ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {mov.type === 'IN' ? `+${mov.quantity}` : `-${mov.quantity}`}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {mov.referenceNumber}
                    </td>
                    <td className="py-3 px-5 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(mov.dateTime)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
