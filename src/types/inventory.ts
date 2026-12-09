export type NavSection =
  | 'dashboard'
  | 'products'
  | 'stock-movement'
  | 'low-stock'
  | 'history';

export type MovementType = 'IN' | 'OUT';

export type ProductCategory =
  | 'Notebooks & Paper'
  | 'Writing Instruments'
  | 'Engineering & Lab'
  | 'Files & Folders'
  | 'Art & Presentation'
  | 'Desk Supplies';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Notebooks & Paper',
  'Writing Instruments',
  'Engineering & Lab',
  'Files & Folders',
  'Art & Presentation',
  'Desk Supplies',
];

export interface Product {
  id: string;
  productId: string;
  name: string;
  sku: string;
  category: ProductCategory;
  purchasePrice: number;
  sellingPrice: number;
  availableQuantity: number;
  currentQuantity?: number;
  reorderLevel: number;
  unit: string;
  createdDate?: string;
  updatedAt: string;
}

export interface ProductFormData {
  productId: string;
  name: string;
  sku: string;
  category: ProductCategory;
  purchasePrice: number;
  sellingPrice: number;
  availableQuantity: number;
  reorderLevel: number;
  unit: string;
}

export interface StockMovement {
  id: string;
  transactionId: string;
  productDocId: string;
  productId: string;
  productName: string;
  sku: string;
  type: MovementType;
  movementType?: MovementType;
  quantity: number;
  previousStock: number;
  resultingStock: number;
  referenceNumber: string;
  dateTime: string;
  notes?: string | null;
}

export interface StockMovementInput {
  productDocId: string;
  type: MovementType;
  quantity: number;
  referenceNumber: string;
  date: string;
  notes?: string;
}

export interface InventoryStats {
  totalProducts: number;
  totalStockQuantity: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalStockIn: number;
  totalStockOut: number;
  totalInventoryValue: number;
}

export interface DailyMovementPoint {
  dateKey: string;
  label: string;
  stockIn: number;
  stockOut: number;
}

export interface CategoryStockSummary {
  category: ProductCategory;
  productCount: number;
  totalUnits: number;
  lowStockCount: number;
  inventoryValue: number;
}

export interface DashboardPayload {
  stats: InventoryStats;
  dailyMovements: DailyMovementPoint[];
  categorySummaries: CategoryStockSummary[];
  lowStockProducts: Product[];
  recentMovements: StockMovement[];
}

export type UserRole = 'owner' | 'assistant';

export interface StaffUser {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthStatusPayload {
  hasUsers: boolean;
  userCount: number;
  currentUser: StaffUser | null;
}

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  title: string;
  description: string;
}
