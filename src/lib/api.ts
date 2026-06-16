import { getAuthToken, setAuthToken } from '@/lib/auth-storage';
// API helper for frontend - centralized fetch wrapper
// Routes all API calls to the Django backend on port 3030 via Caddy gateway

const DJANGO_PORT = '3030';
const API_BASE = '/api';

interface FetchOptions extends RequestInit {
  body?: any;
}

/**
 * Build URL with XTransformPort for Caddy gateway routing.
 * Appends XTransformPort=3030 to route requests to the Django backend.
 */
function buildApiUrl(endpoint: string): string {
  const separator = endpoint.includes('?') ? '&' : '?';
  return `${API_BASE}${endpoint}${separator}XTransformPort=${DJANGO_PORT}`;
}

export async function apiFetch<T = any>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<{ success: boolean; data?: T; error?: string }> {
  const { body, ...rest } = options;

  // Get auth token from localStorage to pass as header
  const token = typeof window !== 'undefined' ? getAuthToken() : null;

  const config: RequestInit = {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-auth-token': token } : {}),
      ...rest.headers,
    },
    credentials: 'include',
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  try {
    const res = await fetch(buildApiUrl(endpoint), config);
    const data = await res.json();
    return data;
  } catch (error) {
    console.error('API Error:', error);
    return { success: false, error: 'Network error' };
  }
}

export const api = {
  // Auth
  register: (data: any) => apiFetch('/auth/register', { method: 'POST', body: data }),
  login: (data: any) => apiFetch('/auth/login', { method: 'POST', body: data }),
  me: () => apiFetch('/auth/me', { method: 'GET' }),
  logout: () => apiFetch('/auth/logout', { method: 'POST' }),

  // Products
  getProducts: (params?: string) => apiFetch(`/products${params ? `?${params}` : ''}`),
  getProduct: (id: string) => apiFetch(`/products/${id}`),
  getFeatured: () => apiFetch('/products/featured'),
  searchProducts: (q: string) => apiFetch(`/products/search?q=${encodeURIComponent(q)}`),

  // Categories
  getCategories: () => apiFetch('/categories'),
  getCategory: (id: string) => apiFetch(`/categories/${id}`),

  // Cart
  getCart: () => apiFetch('/cart'),
  addToCart: (data: any) => apiFetch('/cart/add', { method: 'POST', body: data }),
  updateCartItem: (data: any) => apiFetch('/cart/update', { method: 'PUT', body: data }),
  removeCartItem: (data: any) => apiFetch('/cart/remove', { method: 'DELETE', body: data }),

  // Orders
  getOrders: () => apiFetch('/orders'),
  getOrder: (id: string) => apiFetch(`/orders/${id}`),
  createOrder: (data: any) => apiFetch('/orders', { method: 'POST', body: data }),
  updateOrderStatus: (id: string, data: any) => apiFetch(`/orders/${id}/status`, { method: 'PUT', body: data }),

  // Wishlist
  getWishlist: () => apiFetch('/wishlist'),
  addToWishlist: (productId: string) => apiFetch('/wishlist/add', { method: 'POST', body: { productId } }),
  removeFromWishlist: (productId: string) => apiFetch('/wishlist/remove', { method: 'DELETE', body: { productId } }),

  // Reviews
  getReviews: (productId: string) => apiFetch(`/reviews?productId=${productId}`),
  createReview: (data: any) => apiFetch('/reviews', { method: 'POST', body: data }),

  // Addresses
  getAddresses: () => apiFetch('/addresses'),
  createAddress: (data: any) => apiFetch('/addresses', { method: 'POST', body: data }),
  updateAddress: (id: string, data: any) => apiFetch(`/addresses/${id}`, { method: 'PUT', body: data }),
  deleteAddress: (id: string) => apiFetch(`/addresses/${id}`, { method: 'DELETE' }),

  // Seller
  registerSeller: (data: any) => apiFetch('/seller/register', { method: 'POST', body: data }),
  getSellerProducts: () => apiFetch('/seller/products'),
  createSellerProduct: (data: any) => apiFetch('/seller/products', { method: 'POST', body: data }),
  updateSellerProduct: (id: string, data: any) => apiFetch(`/seller/products/${id}`, { method: 'PUT', body: data }),
  getSellerOrders: () => apiFetch('/seller/orders'),
  getSellerDashboard: () => apiFetch('/seller/dashboard'),

  // Admin
  getAdminStats: () => apiFetch('/admin/stats'),
  getAdminSellers: () => apiFetch('/admin/sellers'),
  approveSeller: (id: string, data: any) => apiFetch(`/admin/sellers/${id}/approve`, { method: 'PUT', body: data }),
  getAdminOrders: () => apiFetch('/admin/orders'),
  getAdminUsers: () => apiFetch('/admin/users'),

  // Coupons
  validateCoupon: (data: any) => apiFetch('/coupons/validate', { method: 'POST', body: data }),

  // Notifications
  getNotifications: () => apiFetch('/notifications'),
  markNotificationRead: (id: string) => apiFetch(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllNotificationsRead: () => apiFetch('/notifications/read-all', { method: 'POST' }),

  // Shipping
  getShippingMethods: () => apiFetch('/shipping/methods'),

  // Promotions
  getActivePromotions: (limit?: number) => apiFetch(`/promotions/active${limit ? `?limit=${limit}` : ''}`),
};
