import type {
  AdminDashboardSummary,
  BusinessSettings,
  Category,
  CateringEnquiry,
  CateringQuotation,
  ContactMessage,
  DeliveryZone,
  EnquiryStatus,
  Order,
  OrderStatus,
  Product,
  ProductAddon,
  Testimonial,
} from '../types/domain';
import { useAdminAuthStore } from '../features/auth/useAdminAuthStore';

async function request<T>(url: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (auth) {
    const token = useAdminAuthStore.getState().token;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth) {
      useAdminAuthStore.getState().clearToken();
    }
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const koraApi = {
  // Public
  getMenu: () =>
    request<{ categories: Category[]; products: Product[]; addons: ProductAddon[] }>('/api/menu'),

  getProductBySlug: (slug: string) =>
    request<{ product: Product }>(`/api/menu/${encodeURIComponent(slug)}`),

  getSettings: () =>
    request<{
      settings: BusinessSettings;
      deliveryZones: DeliveryZone[];
      testimonials: Testimonial[];
    }>('/api/settings'),

  createOrder: (payload: unknown) =>
    request<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  simulatePayment: (payload: {
    orderReference: string;
    customerPhone: string;
    outcome: 'success' | 'failed';
  }) =>
    request<{ order: Order }>('/api/payments/simulate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  lookupOrder: (payload: { reference: string; phone: string }) =>
    request<{ order: Order }>('/api/orders/lookup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitCateringEnquiry: (payload: unknown) =>
    request<{ enquiry: CateringEnquiry }>('/api/catering/enquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitContactMessage: (payload: unknown) =>
    request<{ message: ContactMessage }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin Auth
  getAdminAuthStatus: () =>
    request<{
      needsInitialSetup: boolean;
      envPasscodeActive: boolean;
      hasRecoveryCode: boolean;
      supabaseConfigured: boolean;
    }>('/api/admin/auth/status'),

  claimAdminPasscode: (passcode: string, recoveryPasscode?: string) =>
    request<{ token: string; role: string; recoveryPasscode: string }>('/api/admin/auth/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode, recoveryPasscode }),
    }),

  loginAdmin: (passcode: string) =>
    request<{ token: string; role: string }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  recoverAdminAccess: (recoveryPasscode: string, newPasscode: string) =>
    request<{ token: string; role: string; recoveryPasscode: string }>(
      '/api/admin/auth/recover',
      {
        method: 'POST',
        body: JSON.stringify({ recoveryPasscode, newPasscode }),
      }
    ),

  updateAdminSecurity: (payload: {
    currentPasscode: string;
    newPasscode?: string;
    customRecoveryPasscode?: string;
    regenerateRecovery?: boolean;
  }) =>
    request<{ updated: boolean; recoveryPasscode: string | null }>(
      '/api/admin/auth/security',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    ),

  // Admin Operations
  getAdminOverview: () =>
    request<{ summary: AdminDashboardSummary }>('/api/admin/overview', {}, true),

  getAdminOrders: (params?: { status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ orders: Order[] }>(`/api/admin/orders${query}`, {}, true);
  },

  updateOrderStatus: (orderId: string, orderStatus: OrderStatus, operationalNotes?: string | null) =>
    request<{ order: Order }>(
      `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ orderStatus, operationalNotes }),
      },
      true
    ),

  recordAdminPaymentAction: (orderId: string, action: 'mark_paid' | 'mark_refunded', note?: string) =>
    request<{ order: Order }>(
      `/api/admin/orders/${encodeURIComponent(orderId)}/payment`,
      {
        method: 'POST',
        body: JSON.stringify({ action, note }),
      },
      true
    ),

  createProduct: (payload: unknown) =>
    request<{ product: Product }>(
      '/api/admin/products',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),

  updateProduct: (productId: string, payload: unknown) =>
    request<{ product: Product }>(
      `/api/admin/products/${encodeURIComponent(productId)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),

  deleteProduct: (productId: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/products/${encodeURIComponent(productId)}`,
      { method: 'DELETE' },
      true
    ),

  uploadImage: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return request<{ url: string }>('/api/admin/upload', { method: 'POST', body: form }, true);
  },

  getAdminCatering: () =>
    request<{ enquiries: CateringEnquiry[] }>('/api/admin/catering', {}, true),

  updateCateringEnquiry: (
    enquiryId: string,
    payload: { enquiryStatus?: EnquiryStatus; internalNotes?: string | null }
  ) =>
    request<{ enquiry: CateringEnquiry }>(
      `/api/admin/catering/${encodeURIComponent(enquiryId)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      true
    ),

  upsertCateringQuotation: (
    enquiryId: string,
    payload: {
      quotationDescription: string;
      serviceChargeKobo: number;
      validUntil: string;
      quotationStatus: CateringQuotation['quotation_status'];
      items: { itemName: string; quantity: number; unitPriceKobo: number }[];
    }
  ) =>
    request<{ enquiry: CateringEnquiry }>(
      `/api/admin/catering/${encodeURIComponent(enquiryId)}/quotation`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),

  getAdminSettings: () =>
    request<{
      settings: BusinessSettings;
      deliveryZones: DeliveryZone[];
      categories: Category[];
      testimonials: Testimonial[];
      contactMessages: ContactMessage[];
    }>('/api/admin/settings', {}, true),

  updateBusinessSettings: (payload: unknown) =>
    request<{ settings: BusinessSettings }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),

  upsertDeliveryZone: (zoneId: string | null, payload: unknown) =>
    request<{ zone: DeliveryZone }>(
      zoneId ? `/api/admin/delivery-zones/${encodeURIComponent(zoneId)}` : '/api/admin/delivery-zones',
      { method: zoneId ? 'PUT' : 'POST', body: JSON.stringify(payload) },
      true
    ),
};
