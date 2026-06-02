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
  | 'order-detail';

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
    seller: { shopName: string };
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
  isLoadingAuth: boolean;
  setUser: (user: User | null) => void;
  checkAuth: () => Promise<void>;
  logout: () => Promise<void>;

  // Cart
  cartItems: CartItemType[];
  cartCount: number;
  cartTotal: number;
  isLoadingCart: boolean;
  loadCart: () => Promise<void>;
  addToCart: (productId: string, variantId?: string, quantity?: number) => Promise<void>;
  updateCartItem: (cartItemId: string, quantity: number) => Promise<void>;
  removeCartItem: (cartItemId: string) => Promise<void>;
  clearCart: () => void;

  // Notifications
  notifications: NotificationType[];
  unreadCount: number;
  loadNotifications: () => Promise<void>;

  // Search
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  // UI
  isMobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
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
  isLoadingAuth: true,
  setUser: (user) => set({ user }),
  checkAuth: async () => {
    set({ isLoadingAuth: true });
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      const data = await res.json();
      if (data.success && data.data) {
        set({ user: data.data, isLoadingAuth: false });
      } else {
        set({ user: null, isLoadingAuth: false });
      }
    } catch {
      set({ user: null, isLoadingAuth: false });
    }
  },
  logout: async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    set({ user: null, cartItems: [], cartCount: 0, cartTotal: 0 });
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
      const res = await fetch('/api/cart', { credentials: 'include' });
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
    try {
      const res = await fetch('/api/cart/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ productId, variantId, quantity }),
      });
      const data = await res.json();
      if (data.success) {
        await get().loadCart();
      }
    } catch (error) {
      console.error('Add to cart error:', error);
    }
  },
  updateCartItem: async (cartItemId, quantity) => {
    try {
      const res = await fetch('/api/cart/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ cartItemId, quantity }),
      });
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
      const res = await fetch('/api/cart/remove', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ cartItemId }),
      });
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
      const res = await fetch('/api/notifications', { credentials: 'include' });
      const data = await res.json();
      if (data.success && data.data) {
        set({
          notifications: data.data,
          unreadCount: data.data.filter((n: NotificationType) => !n.isRead).length,
        });
      }
    } catch {
      // silent
    }
  },

  // Search
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),

  // UI
  isMobileMenuOpen: false,
  setMobileMenuOpen: (open) => set({ isMobileMenuOpen: open }),
  isCartDrawerOpen: false,
  setCartDrawerOpen: (open) => set({ isCartDrawerOpen: open }),
}));
