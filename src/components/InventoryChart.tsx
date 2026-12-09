import { useState } from 'react';
import { CategoryStockSummary, DailyMovementPoint } from '../types/inventory';
import { formatCurrency, formatNumber } from '../utils/formatters';

interface InventoryChartProps {
  dailyMovements: DailyMovementPoint[];
  categorySummaries: CategoryStockSummary[];
}

export function InventoryChart({
  dailyMovements,
  categorySummaries,
}: InventoryChartProps) {
  const [chartTab, setChartTab] = useState<'flow' | 'categories'>('flow');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const maxFlowValue = Math.max(
    10,
    ...dailyMovements.flatMap((d) => [d.stockIn, d.stockOut])
  );

  const maxCategoryUnits = Math.max(
    10,
    ...categorySummaries.map((c) => c.totalUnits)
  );

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Inventory Overview
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {chartTab === 'flow'
              ? '7-day unit comparison between incoming stock and counter issues'
              : 'Available stock distribution and reorder health across stationery categories'}
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setChartTab('flow')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              chartTab === 'flow'
                ? 'bg-white text-[#0F2140] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Stock Flow (7 Days)
          </button>
          <button
            type="button"
            onClick={() => setChartTab('categories')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              chartTab === 'categories'
                ? 'bg-white text-[#0F2140] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Category Stock
          </button>
        </div>
      </div>

      {chartTab === 'flow' ? (
        <div className="pt-5">
          {/* Legend */}
          <div className="flex items-center justify-end gap-5 text-xs text-slate-600 mb-4">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-[#0F2140] inline-block" />
              <span>Stock IN (Units)</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-[#64748B] inline-block" />
              <span>Stock OUT (Units)</span>
            </span>
          </div>

          {/* Grouped Vertical Bar Chart */}
          <div className="relative h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2 border-b border-slate-200">
            {/* Horizontal Reference Lines */}
            <div className="absolute inset-x-0 top-6 bottom-2 flex flex-col justify-between pointer-events-none">
              {[1, 0.75, 0.5, 0.25, 0].map((ratio) => (
                <div
                  key={ratio}
                  className="w-full border-t border-dashed border-slate-100 flex items-center"
                >
                  <span className="text-[10px] font-mono tabular-nums text-slate-400 -mt-3.5 bg-white pr-1.5">
                    {Math.round(maxFlowValue * ratio)}
                  </span>
                </div>
              ))}
            </div>

            {dailyMovements.map((point) => {
              const inHeightPct = Math.round((point.stockIn / maxFlowValue) * 100);
              const outHeightPct = Math.round((point.stockOut / maxFlowValue) * 100);
              const isHovered = hoveredDay === point.dateKey;

              return (
                <div
                  key={point.dateKey}
                  onMouseEnter={() => setHoveredDay(point.dateKey)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="relative z-10 flex-1 h-full flex flex-col justify-end items-center group"
                >
                  {/* Hover Tooltip */}
                  {isHovered && (
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-20 bg-[#0F2140] text-white text-[11px] rounded-md px-2.5 py-1.5 shadow-md whitespace-nowrap pointer-events-none">
                      <p className="font-semibold text-slate-100">{point.label}</p>
                      <p className="font-mono tabular-nums text-emerald-300">
                        IN: +{point.stockIn}
                      </p>
                      <p className="font-mono tabular-nums text-slate-300">
                        OUT: -{point.stockOut}
                      </p>
                    </div>
                  )}

                  <div className="w-full max-w-[54px] h-full flex items-end justify-center gap-1.5 px-1">
                    <div
                      className="flex-1 bg-[#0F2140] group-hover:bg-[#1E3A8A] rounded-t-sm transition-all duration-200 min-h-[3px]"
                      style={{
                        height:
                          point.stockIn > 0 ? `${Math.max(inHeightPct, 6)}%` : '3px',
                        opacity: point.stockIn > 0 ? 1 : 0.18,
                      }}
                      title={`${point.label} Stock IN: ${point.stockIn}`}
                    />
                    <div
                      className="flex-1 bg-[#64748B] group-hover:bg-[#475569] rounded-t-sm transition-all duration-200 min-h-[3px]"
                      style={{
                        height:
                          point.stockOut > 0 ? `${Math.max(outHeightPct, 6)}%` : '3px',
                        opacity: point.stockOut > 0 ? 1 : 0.18,
                      }}
                      title={`${point.label} Stock OUT: ${point.stockOut}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* X-axis Labels */}
          <div className="flex items-center justify-between gap-2 sm:gap-4 pt-2.5">
            {dailyMovements.map((point) => (
              <div key={point.dateKey} className="flex-1 text-center">
                <span className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
                  {point.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="pt-4 space-y-3.5">
          {categorySummaries.map((cat) => {
            const widthPct = Math.max(
              4,
              Math.round((cat.totalUnits / maxCategoryUnits) * 100)
            );
            return (
              <div key={cat.category} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium text-slate-800 truncate">
                      {cat.category}
                    </span>
                    <span className="text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500 tabular-nums whitespace-nowrap">
                      {cat.productCount} items
                    </span>
                    {cat.lowStockCount > 0 && (
                      <>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-amber-700 font-medium tabular-nums whitespace-nowrap">
                          {cat.lowStockCount} low stock
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums text-slate-700">
                    <span className="font-semibold">
                      {formatNumber(cat.totalUnits)} units
                    </span>
                    <span className="text-slate-400 hidden sm:inline">/</span>
                    <span className="text-slate-500 hidden sm:inline">
                      {formatCurrency(cat.inventoryValue)}
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className={`h-full rounded-sm transition-all duration-300 ${
                      cat.lowStockCount > 0 ? 'bg-[#1D4ED8]' : 'bg-[#0F2140]'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
