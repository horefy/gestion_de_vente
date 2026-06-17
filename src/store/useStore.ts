import { create } from 'zustand';

// ============================================
// NAVIGATION TYPES
// ============================================
export type PageName =
  | 'home'
  | 'category'
  | 'product'
  | 'search'
  | 'cart'
  | 'checkout'
  | 'auth'
  | 'client-dashboard'
  | 'seller-dashboard'
  | 'admin-dashboard'
  | 'wishlist'
  | 'seller-register'
  | 'orders'
  | 'order-detail'
  | 'shop'
  | 'shops';

export interface PageParams {
  [key: string]: any;
}

// ============================================
// USER TYPE
// ============================================
export interface User {
  id: string;
  email: string;
  name: string;
  image?: string;
  role: 'CLIENT' | 'SELLER' | 'ADMIN';
  isActive: boolean;
}

// ============================================
// CART ITEM TYPE
// ============================================
export interface CartItemType {
  id: string;
  productId: string;
  variantId?: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    comparePrice?: number;
    images: string;
    seller: {
      id: string;
      shopName: string;
      shopSlug?: string;
      shopLogo?: string | null;
      paymentPhone?: string | null;
      whatsappNumber?: string | null;
      contactPhone?: string | null;
      contactEmail?: string | null;
    };
  };
  variant?: {
    id: string;
    name: string;
    price: number;
    attributes: string;
  };
}

// ============================================
// NOTIFICATION TYPE
// ============================================
export interface NotificationType {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

// ============================================
// LANGUAGE TYPE
// ============================================
export type Language = 'fr' | 'en';

// ============================================
// AUTH TOKEN HELPERS
// ============================================
const AUTH_TOKEN_KEY = 'marketzone_auth_token';
const USER_KEY = 'marketzone_user';
const LANG_KEY = 'marketzone_lang';
const RECENTLY_VIEWED_KEY = 'marketzone_recently_viewed';
const MAX_RECENTLY_VIEWED = 10;

// Use Next.js API routes directly (same origin, no port routing needed)
function apiUrl(path: string): string {
  return `/api${path}`;
}

function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(USER_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function setStoredUser(user: User | null) {
  if (typeof window === 'undefined') return;
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

export function getStoredLang(): Language {
  if (typeof window === 'undefined') return 'fr';
  return (localStorage.getItem(LANG_KEY) as Language) || 'fr';
}

function setStoredLang(lang: Language) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LANG_KEY, lang);
}

// Recently viewed products - stored as array of product IDs (most recent first)
function getStoredRecentlyViewed(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function setStoredRecentlyViewed(ids: string[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(ids));
}

// Helper to get auth headers for fetch calls
export function getAuthHeaders(contentType = false): Record<string, string> {
  const token = getStoredToken();
  const headers: Record<string, string> = {};
  if (contentType) headers['Content-Type'] = 'application/json';
  if (token) headers['x-auth-token'] = token;
  return headers;
}

// ============================================
// STORE
// ============================================
interface AppStore {
  // Navigation
  currentPage: PageName;
  pageParams: PageParams;
  navigate: (page: PageName, params?: PageParams) => void;
  goBack: () => void;
  history: { page: PageName; params: PageParams }[];

  // Auth
  user: User | null;
  authToken: string | null;
  isLoadingAuth: boolean;
  setUser: (user: User | null) => void;
  setAuth: (user: User | null, token?: string | null) => void;
  checkAuth: () => Promise<void>;
  logout: () => Promise<void>;

  // Cart
  cartItems: CartItemType[];
  cartCount: number;
  cartTotal: number;
  isLoadingCart: boolean;
  loadCart: () => Promise<void>;
  addToCart: (productId: string, variantId?: string, quantity?: number) => Promise<boolean>;
  updateCartItem: (cartItemId: string, quantity: number) => Promise<void>;
  removeCartItem: (cartItemId: string) => Promise<void>;
  clearCart: () => void;

  // Notifications
  notifications: NotificationType[];
  unreadCount: number;
  loadNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Search
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  // Language
  language: Language;
  setLanguage: (lang: Language) => void;
  _hydrateLanguage: () => void;

  // UI
  isMobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;

  // Recently Viewed Products (localStorage-backed)
  recentlyViewed: string[];
  addRecentlyViewed: (productId: string) => void;
  clearRecentlyViewed: () => void;
  _hydrateRecentlyViewed: () => void;
}

export const useStore = create<AppStore>((set, get) => ({
  // Navigation
  currentPage: 'home',
  pageParams: {},
  history: [],
  navigate: (page, params = {}) => {
    const state = get();
    set({
      currentPage: page,
      pageParams: params,
      history: [...state.history, { page: state.currentPage, params: state.pageParams }],
    });
    window.scrollTo(0, 0);
  },
  goBack: () => {
    const state = get();
    if (state.history.length > 0) {
      const prev = state.history[state.history.length - 1];
      set({
        currentPage: prev.page,
        pageParams: prev.params,
        history: state.history.slice(0, -1),
      });
    }
  },

  // Auth
  user: null,
  authToken: null,
  isLoadingAuth: true,
  setUser: (user) => {
    setStoredUser(user);
    set({ user });
  },
  setAuth: (user, token) => {
    if (token) {
      setStoredToken(token);
      setStoredUser(user);
      set({ user, authToken: token, isLoadingAuth: false });
    } else if (token === null) {
      // Explicit null = logout
      setStoredToken(null);
      setStoredUser(null);
      set({ user: null, authToken: null, isLoadingAuth: false });
    } else {
      // token is undefined - just update user
      setStoredUser(user);
      set({ user, isLoadingAuth: false });
    }
  },
  checkAuth: async () => {
    set({ isLoadingAuth: true });
    try {
      const token = getStoredToken();
      if (!token) {
        setStoredToken(null);
        setStoredUser(null);
        set({ user: null, authToken: null, isLoadingAuth: false });
        return;
      }

      const headers: Record<string, string> = {};
      headers['x-auth-token'] = token;

      const res = await fetch(apiUrl('/auth/me'), {
        credentials: 'include',
        headers,
      });
      const data = await res.json();
      if (data.success && data.data) {
        setStoredToken(token);
        setStoredUser(data.data);
        set({ user: data.data, authToken: token, isLoadingAuth: false });
      } else {
        // Token is invalid - clear everything
        setStoredToken(null);
        setStoredUser(null);
        set({ user: null, authToken: null, isLoadingAuth: false });
      }
    } catch {
      // On network error, use cached user if available
      const storedUser = getStoredUser();
      const token = getStoredToken();
      if (storedUser && token) {
        set({ user: storedUser, authToken: token, isLoadingAuth: false });
      } else {
        set({ user: null, authToken: null, isLoadingAuth: false });
      }
    }
  },
  logout: async () => {
    const token = getStoredToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['x-auth-token'] = token;
    }
    try {
      await fetch(apiUrl('/auth/logout'), {
        method: 'POST',
        credentials: 'include',
        headers,
      });
    } catch {
      // silent
    }
    setStoredToken(null);
    setStoredUser(null);
    set({ user: null, authToken: null, cartItems: [], cartCount: 0, cartTotal: 0, notifications: [], unreadCount: 0 });
    get().navigate('home');
  },

  // Cart
  cartItems: [],
  cartCount: 0,
  cartTotal: 0,
  isLoadingCart: false,
  loadCart: async () => {
    set({ isLoadingCart: true });
    try {
      const token = getStoredToken();
      if (!token) {
        set({ cartItems: [], cartCount: 0, cartTotal: 0, isLoadingCart: false });
        return;
      }
      const headers: Record<string, string> = {};
      headers['x-auth-token'] = token;

      const res = await fetch(apiUrl('/cart'), {
        credentials: 'include',
        headers,
      });
      if (res.status === 401) {
        // Token invalid - clear auth state
        setStoredToken(null);
        setStoredUser(null);
        set({ user: null, authToken: null, cartItems: [], cartCount: 0, cartTotal: 0, isLoadingCart: false });
        return;
      }
      const data = await res.json();
      if (data.success && data.data) {
        const items = data.data.items || [];
        const count = items.reduce((acc: number, item: CartItemType) => acc + item.quantity, 0);
        const total = items.reduce(
          (acc: number, item: CartItemType) =>
            acc + (item.variant?.price || item.product.price) * item.quantity,
          0
        );
        set({ cartItems: items, cartCount: count, cartTotal: total, isLoadingCart: false });
      } else {
        set({ cartItems: [], cartCount: 0, cartTotal: 0, isLoadingCart: false });
      }
    } catch {
      set({ cartItems: [], cartCount: 0, cartTotal: 0, isLoadingCart: false });
    }
  },
  addToCart: async (productId, variantId, quantity = 1) => {
    // Check token from localStorage (works even before checkAuth completes on page refresh)
    const token = getStoredToken();
    if (!token) {
      get().navigate('auth');
      return false;
    }
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json', 'x-auth-token': token };

      const res = await fetch(apiUrl('/cart/add'), {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ productId, variantId, quantity }),
      });

      if (res.status === 401) {
        // Session expired - clear auth and redirect
        setStoredToken(null);
        setStoredUser(null);
        set({ user: null, authToken: null, cartItems: [], cartCount: 0, cartTotal: 0 });
        get().navigate('auth');
        return false;
      }

      const data = await res.json();
      if (data.success) {
        await get().loadCart();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Add to cart error:', error);
      return false;
    }
  },
  updateCartItem: async (cartItemId, quantity) => {
    try {
      const token = getStoredToken();
      if (!token) return;
      const headers: Record<string, string> = { 'Content-Type': 'application/json', 'x-auth-token': token };

      const res = await fetch(apiUrl('/cart/update'), {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({ cartItemId, quantity }),
      });

      if (res.status === 401) {
        setStoredToken(null);
        setStoredUser(null);
        set({ user: null, authToken: null, cartItems: [], cartCount: 0, cartTotal: 0 });
        get().navigate('auth');
        return;
      }

      const data = await res.json();
      if (data.success) {
        await get().loadCart();
      }
    } catch (error) {
      console.error('Update cart error:', error);
    }
  },
  removeCartItem: async (cartItemId) => {
    try {
      const token = getStoredToken();
      if (!token) return;
      const headers: Record<string, string> = { 'Content-Type': 'application/json', 'x-auth-token': token };

      const res = await fetch(apiUrl(`/cart/remove?cartItemId=${cartItemId}`), {
        method: 'DELETE',
        headers,
        credentials: 'include',
      });

      if (res.status === 401) {
        setStoredToken(null);
        setStoredUser(null);
        set({ user: null, authToken: null, cartItems: [], cartCount: 0, cartTotal: 0 });
        get().navigate('auth');
        return;
      }

      const data = await res.json();
      if (data.success) {
        await get().loadCart();
      }
    } catch (error) {
      console.error('Remove cart error:', error);
    }
  },
  clearCart: () => set({ cartItems: [], cartCount: 0, cartTotal: 0 }),

  // Notifications
  notifications: [],
  unreadCount: 0,
  loadNotifications: async () => {
    try {
      const token = getStoredToken();
      if (!token) return;
      const headers: Record<string, string> = {};
      headers['x-auth-token'] = token;

      const res = await fetch(apiUrl('/notifications'), {
        credentials: 'include',
        headers,
      });
      if (res.status === 401) return;
      const data = await res.json();
      if (data.success && data.data) {
        set({
          notifications: data.data.notifications || [],
          unreadCount: data.data.unreadCount || 0,
        });
      }
    } catch {
      // silent
    }
  },
  markNotificationRead: async (id: string) => {
    try {
      const token = getStoredToken();
      if (!token) return;
      const headers: Record<string, string> = {};
      headers['x-auth-token'] = token;

      const res = await fetch(apiUrl(`/notifications/${id}/read`), {
        method: 'PUT',
        credentials: 'include',
        headers,
      });
      if (res.ok) {
        const state = get();
        set({
          notifications: state.notifications.map(n =>
            n.id === id ? { ...n, isRead: true } : n
          ),
          unreadCount: Math.max(0, state.unreadCount - 1),
        });
      }
    } catch {
      // silent
    }
  },
  markAllNotificationsRead: async () => {
    try {
      const token = getStoredToken();
      if (!token) return;
      const headers: Record<string, string> = {};
      headers['x-auth-token'] = token;

      const res = await fetch(apiUrl('/notifications/read-all'), {
        method: 'POST',
        credentials: 'include',
        headers,
      });
      if (res.ok) {
        const state = get();
        set({
          notifications: state.notifications.map(n => ({ ...n, isRead: true })),
          unreadCount: 0,
        });
      }
    } catch {
      // silent
    }
  },

  // Search
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),

  // Language - always start with 'fr' to avoid hydration mismatch,
  // then sync from localStorage in useEffect after mount
  language: 'fr' as Language,
  setLanguage: (lang) => {
    setStoredLang(lang);
    set({ language: lang });
  },
  _hydrateLanguage: () => {
    const stored = getStoredLang();
    if (stored && stored !== 'fr') {
      set({ language: stored });
    }
  },

  // UI
  isMobileMenuOpen: false,
  setMobileMenuOpen: (open) => set({ isMobileMenuOpen: open }),
  isCartDrawerOpen: false,
  setCartDrawerOpen: (open) => set({ isCartDrawerOpen: open }),

  // Recently Viewed Products
  recentlyViewed: [],
  addRecentlyViewed: (productId) => {
    if (typeof window === 'undefined') return;
    const current = getStoredRecentlyViewed();
    // Remove if already present (to move it to front), then prepend
    const filtered = current.filter(id => id !== productId);
    const updated = [productId, ...filtered].slice(0, MAX_RECENTLY_VIEWED);
    setStoredRecentlyViewed(updated);
    set({ recentlyViewed: updated });
  },
  clearRecentlyViewed: () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(RECENTLY_VIEWED_KEY);
    set({ recentlyViewed: [] });
  },
  _hydrateRecentlyViewed: () => {
    const stored = getStoredRecentlyViewed();
    set({ recentlyViewed: stored });
  },
}));
