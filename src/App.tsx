import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, Menu, Plus, UserCircle2 } from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardView } from './components/DashboardView';
import { LowStockView } from './components/LowStockView';
import { MovementHistoryView } from './components/MovementHistoryView';
import { ProductModal } from './components/ProductModal';
import { ProductsView } from './components/ProductsView';
import { Sidebar } from './components/Sidebar';
import { StockMovementView } from './components/StockMovementView';
import { ToastContainer } from './components/ToastContainer';
import { exportToCsv, inventoryApi } from './services/inventoryService';
import {
  DashboardPayload,
  MovementType,
  NavSection,
  Product,
  ProductFormData,
  StaffUser,
  StockMovement,
  StockMovementInput,
  ToastMessage,
  ToastVariant,
} from './types/inventory';

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Real-time overview of campus stationery stock and movements',
  },
  products: {
    title: 'Products',
    subtitle: 'Manage stationery items, SKUs, pricing, and reorder thresholds',
  },
  'stock-movement': {
    title: 'Stock Movement',
    subtitle: 'Record Stock IN receipts and Stock OUT issues with negative-stock protection',
  },
  'low-stock': {
    title: 'Low Stock Alerts',
    subtitle: 'Products at or below reorder level requiring restock',
  },
  history: {
    title: 'Movement History',
    subtitle: 'Complete audit trail of all incoming and outgoing stock transactions',
  },
};

const EMPTY_DASHBOARD: DashboardPayload = {
  stats: {
    totalProducts: 0,
    totalStockQuantity: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    totalStockIn: 0,
    totalStockOut: 0,
    totalInventoryValue: 0,
  },
  dailyMovements: [],
  categorySummaries: [],
  lowStockProducts: [],
  recentMovements: [],
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardPayload>(EMPTY_DASHBOARD);
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);

  // Staff account / session state (token held strictly in memory)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null);
  const [hasUsers, setHasUsers] = useState<boolean>(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  // Product modal state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Delete & reset confirmation modal states
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  // Stock Movement pre-fill state when launched from quick actions / restock buttons
  const [movementPrefill, setMovementPrefill] = useState<{
    productDocId?: string;
    type: MovementType;
    quantity?: number;
  }>({ type: 'IN' });

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (variant: ToastVariant, title: string, description: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, variant, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshInventoryData = useCallback(async () => {
    const [dashData, productList, movementList] = await Promise.all([
      inventoryApi.fetchDashboard(),
      inventoryApi.fetchProducts(),
      inventoryApi.fetchMovements(),
    ]);
    setDashboard(dashData);
    setProducts(productList);
    setMovements(movementList);
    setLoadError(null);
  }, []);

  // Load SQLite database data & auth status on mount
  useEffect(() => {
    let active = true;
    Promise.all([refreshInventoryData(), inventoryApi.fetchAuthStatus()])
      .then(([, authStatus]) => {
        if (!active) return;
        setHasUsers(authStatus.hasUsers);
        setCurrentUser(authStatus.currentUser);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to connect to the Flask inventory server.';
        setLoadError(msg);
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshInventoryData]);

  // Product CRUD Handlers
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (product: Product) => {
    setEditingProduct(product);
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (
    formData: ProductFormData,
    editingId?: string
  ) => {
    try {
      if (editingId) {
        const updated = await inventoryApi.updateProduct(editingId, formData);
        await refreshInventoryData();
        setIsProductModalOpen(false);
        setEditingProduct(null);
        pushToast(
          'success',
          'Product Updated',
          `"${updated.name}" (${updated.productId}) has been updated in SQLite.`
        );
      } else {
        const created = await inventoryApi.createProduct(formData);
        await refreshInventoryData();
        setIsProductModalOpen(false);
        pushToast(
          'success',
          'Product Added',
          `"${created.name}" (${created.productId}) was saved to the database.`
        );
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to save product.';
      pushToast('error', 'Save Failed', message);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!productToDelete) return;
    const target = productToDelete;
    try {
      await inventoryApi.deleteProduct(target.id);
      await refreshInventoryData();
      pushToast(
        'info',
        'Product Deleted',
        `"${target.name}" (${target.productId}) has been removed.`
      );
      setProductToDelete(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to delete product.';
      pushToast('error', 'Delete Failed', message);
    }
  };

  // Stock Movement Handler
  const handleSubmitMovement = async (
    input: StockMovementInput
  ): Promise<boolean> => {
    try {
      const { movement, product } = await inventoryApi.recordMovement(input);
      await refreshInventoryData();

      pushToast(
        'success',
        input.type === 'IN' ? 'Stock IN Recorded' : 'Stock OUT Recorded',
        `${movement.transactionId}: ${
          input.type === 'IN' ? '+' : '-'
        }${movement.quantity} units of "${movement.productName}". New balance: ${
          movement.resultingStock
        }.`
      );

      if (product && product.availableQuantity <= product.reorderLevel) {
        pushToast(
          'warning',
          'Low Stock Triggered',
          `"${product.name}" is now at ${product.availableQuantity} ${product.unit} (reorder level: ${product.reorderLevel}).`
        );
      }

      return true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to record stock movement.';
      pushToast('error', 'Movement Rejected', message);
      return false;
    }
  };

  const handleQuickStockMovement = (
    type: MovementType,
    productDocId?: string,
    suggestedQty?: number
  ) => {
    setMovementPrefill({
      type,
      productDocId: productDocId || products[0]?.id,
      quantity: suggestedQty,
    });
    setActiveSection('stock-movement');
  };

  const handleExportProductsCsv = () => {
    exportToCsv(
      `gla-stationery-inventory-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Product ID',
        'Product Name',
        'SKU',
        'Category',
        'Purchase Price (INR)',
        'Selling Price (INR)',
        'Available Quantity',
        'Unit',
        'Reorder Level',
        'Status',
      ],
      products.map((p) => [
        p.productId,
        p.name,
        p.sku,
        p.category,
        p.purchasePrice,
        p.sellingPrice,
        p.availableQuantity,
        p.unit,
        p.reorderLevel,
        p.availableQuantity === 0
          ? 'Out of Stock'
          : p.availableQuantity <= p.reorderLevel
            ? 'Low Stock'
            : 'In Stock',
      ])
    );
    pushToast(
      'success',
      'Export Ready',
      `Exported ${products.length} products to CSV.`
    );
  };

  const handleConfirmResetSampleData = async () => {
    try {
      await inventoryApi.resetDemoData();
      await refreshInventoryData();
      setIsResetModalOpen(false);
      pushToast(
        'info',
        'Sample Data Restored',
        'SQLite inventory catalog and movement history have been restored to default sample records.'
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to restore sample data.';
      pushToast('error', 'Reset Failed', message);
    }
  };

  const currentMeta = SECTION_META[activeSection];

  return (
    <div className="min-h-screen flex bg-[#F4F6F9] text-[#0F172A]">
      {/* Collapsible Sidebar Navigation */}
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        lowStockCount={dashboard.stats.lowStockCount}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onRequestResetData={() => setIsResetModalOpen(true)}
      />

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="truncate">Smart Inventory Management System</span>
                <span aria-hidden="true">/</span>
                <span className="font-medium text-[#0F2140] whitespace-nowrap">
                  {currentMeta.title}
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          {/* Primary Header Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsAccountModalOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <UserCircle2 className="w-3.5 h-3.5 text-[#0F2140]" />
              <span>{currentUser ? currentUser.name : 'Staff Account'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickStockMovement('IN')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Stock Movement</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddProduct}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2140] hover:bg-[#19335E] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          <div className="mb-5">
            <p className="text-sm text-slate-600">{currentMeta.subtitle}</p>
          </div>

          {isLoading ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse"
                  />
                ))}
              </div>
              <div className="h-72 rounded-xl bg-white border border-slate-200 animate-pulse" />
            </div>
          ) : loadError ? (
            <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
              <h2 className="text-base font-semibold text-red-700">
                Database Connection Error
              </h2>
              <p className="mt-1 text-sm text-slate-600">{loadError}</p>
              <button
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  refreshInventoryData()
                    .then(() => setIsLoading(false))
                    .catch((e) => {
                      setLoadError(e instanceof Error ? e.message : 'Retry failed');
                      setIsLoading(false);
                    });
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0F2140] hover:bg-[#19335E] rounded-lg transition-colors"
              >
                Retry Connection
              </button>
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && (
                <DashboardView
                  stats={dashboard.stats}
                  dailyMovements={dashboard.dailyMovements}
                  categorySummaries={dashboard.categorySummaries}
                  lowStockProducts={dashboard.lowStockProducts}
                  recentMovements={dashboard.recentMovements}
                  onNavigate={setActiveSection}
                  onQuickAddProduct={handleOpenAddProduct}
                  onQuickStockMovement={(type, productDocId) =>
                    handleQuickStockMovement(type, productDocId)
                  }
                  onExportProductsCsv={handleExportProductsCsv}
                />
              )}

              {activeSection === 'products' && (
                <ProductsView
                  products={products}
                  onAddProduct={handleOpenAddProduct}
                  onEditProduct={handleOpenEditProduct}
                  onDeleteProduct={(product) => setProductToDelete(product)}
                  onRestockProduct={(product) =>
                    handleQuickStockMovement('IN', product.id)
                  }
                  onExportCsv={handleExportProductsCsv}
                />
              )}

              {activeSection === 'stock-movement' && (
                <StockMovementView
                  products={products}
                  initialProductDocId={movementPrefill.productDocId}
                  initialMovementType={movementPrefill.type}
                  initialQuantity={movementPrefill.quantity}
                  onSubmitMovement={handleSubmitMovement}
                />
              )}

              {activeSection === 'low-stock' && (
                <LowStockView
                  lowStockProducts={dashboard.lowStockProducts}
                  onRestockProduct={(product, suggestedQty) =>
                    handleQuickStockMovement('IN', product.id, suggestedQty)
                  }
                />
              )}

              {activeSection === 'history' && (
                <MovementHistoryView
                  movements={movements}
                  products={products}
                  onRecordNewMovement={() => handleQuickStockMovement('IN')}
                />
              )}
            </>
          )}
        </main>

        {/* Quiet Institutional Footer */}
        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-3.5 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>
            Smart Inventory Management System · Campus Stationery Store Operations
          </span>
          <span>
            Department of Computer Engineering and Applications · GLA University
          </span>
        </footer>
      </div>

      {/* Modals & Notifications */}
      <ProductModal
        isOpen={isProductModalOpen}
        editingProduct={editingProduct}
        existingProducts={products}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveProduct}
      />

      <AccountModal
        isOpen={isAccountModalOpen}
        hasUsers={hasUsers}
        currentUser={currentUser}
        authToken={authToken}
        onClose={() => setIsAccountModalOpen(false)}
        onAuthSuccess={(user, token, message) => {
          setCurrentUser(user);
          setAuthToken(token);
          setHasUsers(true);
          pushToast('success', 'Staff Account Updated', message);
        }}
        onLogout={() => {
          setCurrentUser(null);
          setAuthToken(null);
          pushToast('info', 'Signed Out', 'You have signed out of your staff session.');
        }}
        onError={(title, msg) => pushToast('error', title, msg)}
      />

      <ConfirmModal
        isOpen={Boolean(productToDelete)}
        title="Delete Product"
        description={
          productToDelete
            ? `Are you sure you want to delete "${productToDelete.name}" (${productToDelete.productId})? Existing movement history records will remain in SQLite for audit traceability, but the product will be removed from your active catalog.`
            : ''
        }
        confirmLabel="Delete Product"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmDeleteProduct}
        onCancel={() => setProductToDelete(null)}
      />

      <ConfirmModal
        isOpen={isResetModalOpen}
        title="Reset Sample Inventory Data"
        description="This will restore the default campus stationery sample catalog (15 products) and sample movement history in the SQLite database. Any custom edits will be replaced."
        confirmLabel="Restore Sample Data"
        cancelLabel="Cancel"
        variant="primary"
        onConfirm={handleConfirmResetSampleData}
        onCancel={() => setIsResetModalOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
