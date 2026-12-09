import {
  AuthStatusPayload,
  DashboardPayload,
  Product,
  ProductFormData,
  StaffUser,
  StockMovement,
  StockMovementInput,
  UserRole,
} from '../types/inventory';

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  authToken?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const errorMessage =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }

  return data as T;
}

export const inventoryApi = {
  async fetchDashboard(): Promise<DashboardPayload> {
    return apiRequest<DashboardPayload>('/api/dashboard');
  },

  async fetchProducts(params?: {
    search?: string;
    category?: string;
    status?: string;
  }): Promise<Product[]> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.category && params.category !== 'all') query.set('category', params.category);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    const qs = query.toString();
    const res = await apiRequest<{ products: Product[] }>(
      `/api/products${qs ? `?${qs}` : ''}`
    );
    return res.products;
  },

  async fetchLowStockProducts(): Promise<Product[]> {
    const res = await apiRequest<{ products: Product[] }>('/api/products/low-stock');
    return res.products;
  },

  async createProduct(formData: ProductFormData): Promise<Product> {
    const res = await apiRequest<{ product: Product }>('/api/products', {
      method: 'POST',
      body: JSON.stringify(formData),
    });
    return res.product;
  },

  async updateProduct(id: string, formData: ProductFormData): Promise<Product> {
    const res = await apiRequest<{ product: Product }>(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(formData),
    });
    return res.product;
  },

  async deleteProduct(id: string): Promise<void> {
    await apiRequest<{ message: string }>(`/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async recordMovement(
    input: StockMovementInput
  ): Promise<{ movement: StockMovement; product: Product | null }> {
    const endpoint = input.type === 'IN' ? '/api/stock/in' : '/api/stock/out';
    return apiRequest<{ movement: StockMovement; product: Product | null }>(
      endpoint,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  },

  async fetchMovements(params?: {
    search?: string;
    type?: string;
    productId?: string;
    from?: string;
    to?: string;
  }): Promise<StockMovement[]> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.type && params.type !== 'ALL') query.set('type', params.type);
    if (params?.productId && params.productId !== 'ALL') query.set('productId', params.productId);
    if (params?.from) query.set('from', params.from);
    if (params?.to) query.set('to', params.to);
    const qs = query.toString();
    const res = await apiRequest<{ movements: StockMovement[] }>(
      `/api/movements${qs ? `?${qs}` : ''}`
    );
    return res.movements;
  },

  async resetDemoData(): Promise<void> {
    await apiRequest<{ message: string }>('/api/reset-demo', {
      method: 'POST',
    });
  },

  // Staff Accounts / Authentication APIs
  async fetchAuthStatus(authToken?: string | null): Promise<AuthStatusPayload> {
    return apiRequest<AuthStatusPayload>('/api/auth/status', {}, authToken);
  },

  async registerUser(
    payload: { name: string; email: string; password: string; role: UserRole },
    authToken?: string | null
  ): Promise<{ user: StaffUser; token: string }> {
    return apiRequest<{ user: StaffUser; token: string }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      authToken
    );
  },

  async loginUser(payload: {
    email: string;
    password: string;
  }): Promise<{ user: StaffUser; token: string }> {
    return apiRequest<{ user: StaffUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async fetchStaffDirectory(authToken: string): Promise<StaffUser[]> {
    const res = await apiRequest<{ users: StaffUser[] }>(
      '/api/users',
      {},
      authToken
    );
    return res.users;
  },
};

export function generateNextProductId(products: Product[]): string {
  let maxNum = 1000;
  for (const p of products) {
    const match = p.productId.match(/(\d+)$/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `PRD-${maxNum + 1}`;
}

export function validateProductForm(
  data: ProductFormData,
  existingProducts: Product[],
  editingId?: string
): Record<string, string> {
  const errors: Record<string, string> = {};

  const trimmedName = data.name.trim();
  const trimmedProductId = data.productId.trim();
  const trimmedSku = data.sku.trim();
  const trimmedUnit = data.unit.trim();

  if (!trimmedName) {
    errors.name = 'Product name is required.';
  } else if (trimmedName.length < 2) {
    errors.name = 'Product name must be at least 2 characters.';
  }

  if (!trimmedProductId) {
    errors.productId = 'Product ID is required.';
  } else {
    const duplicateId = existingProducts.some(
      (p) =>
        p.id !== editingId &&
        p.productId.trim().toLowerCase() === trimmedProductId.toLowerCase()
    );
    if (duplicateId) {
      errors.productId = `Product ID "${trimmedProductId}" is already assigned.`;
    }
  }

  if (!trimmedSku) {
    errors.sku = 'SKU is required.';
  } else {
    const duplicateSku = existingProducts.some(
      (p) =>
        p.id !== editingId &&
        p.sku.trim().toLowerCase() === trimmedSku.toLowerCase()
    );
    if (duplicateSku) {
      errors.sku = `SKU "${trimmedSku}" already exists in catalog.`;
    }
  }

  if (Number.isNaN(data.purchasePrice) || data.purchasePrice < 0) {
    errors.purchasePrice = 'Purchase price cannot be negative.';
  }

  if (Number.isNaN(data.sellingPrice) || data.sellingPrice < 0) {
    errors.sellingPrice = 'Selling price cannot be negative.';
  }

  if (
    Number.isNaN(data.availableQuantity) ||
    !Number.isInteger(data.availableQuantity) ||
    data.availableQuantity < 0
  ) {
    errors.availableQuantity = 'Available quantity must be a whole number (0 or greater).';
  }

  if (
    Number.isNaN(data.reorderLevel) ||
    !Number.isInteger(data.reorderLevel) ||
    data.reorderLevel < 0
  ) {
    errors.reorderLevel = 'Reorder level must be a whole number (0 or greater).';
  }

  if (!trimmedUnit) {
    errors.unit = 'Unit label is required (e.g. pcs, packs, reams).';
  }

  return errors;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
