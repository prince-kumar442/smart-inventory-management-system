import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpDown,
  CheckCircle2,
  Download,
  Edit3,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  Product,
  ProductCategory,
} from '../types/inventory';
import { formatCurrency, formatNumber } from '../utils/formatters';

interface ProductsViewProps {
  products: Product[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onRestockProduct: (product: Product) => void;
  onExportCsv: () => void;
}

type StockStatusFilter = 'all' | 'healthy' | 'low' | 'out';
type SortField = 'name' | 'availableQuantity' | 'sellingPrice' | 'productId';

export function ProductsView({
  products,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onRestockProduct,
  onExportCsv,
}: ProductsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>('all');
  const [sortField, setSortField] = useState<SortField>('productId');
  const [sortAsc, setSortAsc] = useState(true);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return products
      .filter((product) => {
        if (categoryFilter !== 'all' && product.category !== categoryFilter) {
          return false;
        }
        if (
          statusFilter === 'healthy' &&
          product.availableQuantity <= product.reorderLevel
        ) {
          return false;
        }
        if (
          statusFilter === 'low' &&
          (product.availableQuantity > product.reorderLevel ||
            product.availableQuantity === 0)
        ) {
          return false;
        }
        if (statusFilter === 'out' && product.availableQuantity !== 0) {
          return false;
        }
        if (q) {
          return (
            product.name.toLowerCase().includes(q) ||
            product.productId.toLowerCase().includes(q) ||
            product.sku.toLowerCase().includes(q) ||
            product.category.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        let comparison = 0;
        if (sortField === 'availableQuantity') {
          comparison = a.availableQuantity - b.availableQuantity;
        } else if (sortField === 'sellingPrice') {
          comparison = a.sellingPrice - b.sellingPrice;
        } else if (sortField === 'name') {
          comparison = a.name.localeCompare(b.name);
        } else {
          comparison = a.productId.localeCompare(b.productId);
        }
        return sortAsc ? comparison : -comparison;
      });
  }, [products, searchQuery, categoryFilter, statusFilter, sortField, sortAsc]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar & Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by product name, Product ID, or SKU..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
            />
          </div>

          {/* Filter & Action Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'all' | ProductCategory)
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0F2140] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'healthy', label: 'In Stock' },
                  { id: 'low', label: 'Low Stock' },
                  { id: 'out', label: 'Out of Stock' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#0F2140] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>

            <button
              type="button"
              onClick={onAddProduct}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2140] hover:bg-[#19335E] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
          <span>
            Showing{' '}
            <strong className="font-mono tabular-nums text-slate-800">
              {filteredProducts.length}
            </strong>{' '}
            of{' '}
            <strong className="font-mono tabular-nums text-slate-800">
              {products.length}
            </strong>{' '}
            products
          </span>
          {(searchQuery || categoryFilter !== 'all' || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
              className="text-xs font-medium text-[#0F2140] hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {/* Products Data Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-10 text-center">
            <PackagePlus className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No matching products found
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Adjust your search terms or category filters, or add a new stationery product to the store catalog.
            </p>
            <button
              type="button"
              onClick={onAddProduct}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2140] hover:bg-[#19335E] rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('productId')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Product ID</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Product Name</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">SKU</th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Purchase Price
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('sellingPrice')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                    >
                      <span>Selling Price</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('availableQuantity')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                    >
                      <span>Available Qty</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Reorder Level
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">Stock Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((product) => {
                  const isOut = product.availableQuantity === 0;
                  const isLow =
                    product.availableQuantity > 0 &&
                    product.availableQuantity <= product.reorderLevel;

                  return (
                    <tr
                      key={product.id}
                      className={`transition-colors ${
                        isOut
                          ? 'bg-red-50/40 hover:bg-red-50/70'
                          : isLow
                            ? 'bg-amber-50/35 hover:bg-amber-50/60'
                            : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0F2140] whitespace-nowrap">
                        {product.productId}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900 min-w-[200px]">
                          {product.name}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {product.sku}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {product.category}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {formatCurrency(product.purchasePrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(product.sellingPrice)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          isOut
                            ? 'text-red-700'
                            : isLow
                              ? 'text-amber-700'
                              : 'text-slate-900'
                        }`}
                      >
                        {formatNumber(product.availableQuantity)}{' '}
                        <span className="text-[11px] font-sans font-normal text-slate-500">
                          {product.unit}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {formatNumber(product.reorderLevel)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Out of Stock</span>
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>Low Stock</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>In Stock</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onRestockProduct(product)}
                            title="Record Stock IN"
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors"
                          >
                            <ArrowDownLeft className="w-3 h-3" />
                            <span>IN</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditProduct(product)}
                            title="Edit product"
                            className="p-1.5 text-slate-600 hover:text-[#0F2140] hover:bg-slate-100 rounded transition-colors"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(product)}
                            title="Delete product"
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
