import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  History,
  Search,
} from 'lucide-react';
import { MovementType, Product, StockMovement } from '../types/inventory';
import { formatDateTime, formatNumber, getDateKey } from '../utils/formatters';
import { exportToCsv } from '../services/inventoryService';

interface MovementHistoryViewProps {
  movements: StockMovement[];
  products: Product[];
  onRecordNewMovement: () => void;
}

export function MovementHistoryView({
  movements,
  products,
  onRecordNewMovement,
}: MovementHistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | MovementType>('ALL');
  const [productFilter, setProductFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  const filteredMovements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return movements.filter((mov) => {
      if (typeFilter !== 'ALL' && mov.type !== typeFilter) {
        return false;
      }
      if (productFilter !== 'ALL' && mov.productDocId !== productFilter) {
        return false;
      }
      const movDateKey = getDateKey(mov.dateTime);
      if (dateFrom && movDateKey < dateFrom) {
        return false;
      }
      if (dateTo && movDateKey > dateTo) {
        return false;
      }
      if (q) {
        return (
          mov.transactionId.toLowerCase().includes(q) ||
          mov.productName.toLowerCase().includes(q) ||
          mov.productId.toLowerCase().includes(q) ||
          mov.sku.toLowerCase().includes(q) ||
          mov.referenceNumber.toLowerCase().includes(q) ||
          (mov.notes && mov.notes.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [movements, searchQuery, typeFilter, productFilter, dateFrom, dateTo]);

  const handleExportHistory = () => {
    exportToCsv(
      `gla-stock-movements-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Transaction ID',
        'Product ID',
        'Product Name',
        'SKU',
        'Movement Type',
        'Quantity',
        'Previous Stock',
        'Resulting Stock',
        'Reference Number',
        'Date & Time',
        'Notes',
      ],
      filteredMovements.map((m) => [
        m.transactionId,
        m.productId,
        m.productName,
        m.sku,
        m.type === 'IN' ? 'Stock IN' : 'Stock OUT',
        m.quantity,
        m.previousStock,
        m.resultingStock,
        m.referenceNumber,
        formatDateTime(m.dateTime),
        m.notes || '',
      ])
    );
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    typeFilter !== 'ALL' ||
    productFilter !== 'ALL' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  return (
    <div className="space-y-5">
      {/* Search & Filters Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Transaction ID, Product Name, or Reference No..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Movement Type Segmented Control */}
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'ALL', label: 'All Types' },
                  { id: 'IN', label: 'Stock IN' },
                  { id: 'OUT', label: 'Stock OUT' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    typeFilter === tab.id
                      ? 'bg-white text-[#0F2140] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Product Filter */}
            <select
              aria-label="Filter by product"
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              className="max-w-[210px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0F2140] focus:outline-none"
            >
              <option value="ALL">All Products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            {/* Date Filters */}
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                aria-label="From date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-700 focus:border-[#0F2140] focus:outline-none"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                aria-label="To date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-700 focus:border-[#0F2140] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleExportHistory}
              disabled={filteredMovements.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
          <span>
            Showing{' '}
            <strong className="font-mono tabular-nums text-slate-800">
              {filteredMovements.length}
            </strong>{' '}
            of{' '}
            <strong className="font-mono tabular-nums text-slate-800">
              {movements.length}
            </strong>{' '}
            transactions
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('ALL');
                setProductFilter('ALL');
                setDateFrom('');
                setDateTo('');
              }}
              className="text-xs font-medium text-[#0F2140] hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {/* Movement History Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        {filteredMovements.length === 0 ? (
          <div className="p-10 text-center">
            <History className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No movement transactions match your filters
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Clear active search filters or record a new Stock IN or Stock OUT entry.
            </p>
            <button
              type="button"
              onClick={onRecordNewMovement}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0F2140] hover:bg-[#19335E] rounded-lg transition-colors"
            >
              Record Stock Movement
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5 whitespace-nowrap">Transaction ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Product Name</th>
                  <th className="py-3 px-4 whitespace-nowrap">Movement Type</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Quantity</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Balance After
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">Reference Number</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">
                    Date and Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredMovements.map((mov) => (
                  <tr
                    key={mov.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0F2140] whitespace-nowrap">
                      {mov.transactionId}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">
                        {mov.productName}
                      </p>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono">
                          {mov.productId} · {mov.sku}
                        </span>
                        {mov.notes ? ` · ${mov.notes}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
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
                      className={`py-3.5 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        mov.type === 'IN' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {mov.type === 'IN'
                        ? `+${formatNumber(mov.quantity)}`
                        : `-${formatNumber(mov.quantity)}`}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {formatNumber(mov.resultingStock)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {mov.referenceNumber}
                    </td>
                    <td className="py-3.5 px-5 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(mov.dateTime)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
