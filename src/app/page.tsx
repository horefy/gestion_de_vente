'use client';

import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/store/useStore';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CartDrawer from '@/components/layout/CartDrawer';
import SiteBreadcrumb from '@/components/layout/Breadcrumb';
import HomePage from '@/components/pages/HomePage';
import CategoryPage from '@/components/pages/CategoryPage';
import ProductDetailPage from '@/components/pages/ProductDetailPage';
import SearchPage from '@/components/pages/SearchPage';
import CartPage from '@/components/pages/CartPage';
import CheckoutPage from '@/components/pages/CheckoutPage';
import AuthPage from '@/components/pages/AuthPage';
import ClientDashboard from '@/components/pages/ClientDashboard';
import SellerDashboard from '@/components/pages/SellerDashboard';
import AdminDashboard from '@/components/pages/AdminDashboard';
import { WishlistPage } from '@/components/pages/WishlistPage';
import { OrderDetailPage } from '@/components/pages/OrderDetailPage';
import { ShopPage } from '@/components/pages/ShopPage';
import { ShopsPage } from '@/components/pages/ShopsPage';

// Pages that sellers should not access (they have their own dashboard)
const SELLER_RESTRICTED_PAGES = ['client-dashboard'];
// Pages that admins should not access
const ADMIN_RESTRICTED_PAGES = ['client-dashboard', 'seller-dashboard'];

function PageRouter() {
  const { currentPage, user, navigate } = useStore();
  const role = user?.role || 'CLIENT';

  // Role-based access control
  let effectivePage = currentPage;

  if (role === 'SELLER' && SELLER_RESTRICTED_PAGES.includes(currentPage)) {
    effectivePage = 'seller-dashboard';
  } else if (role === 'ADMIN' && ADMIN_RESTRICTED_PAGES.includes(currentPage)) {
    effectivePage = 'admin-dashboard';
  }

  switch (effectivePage) {
    case 'home':
      return <HomePage />;
    case 'category':
      return <CategoryPage />;
    case 'product':
      return <ProductDetailPage />;
    case 'search':
      return <SearchPage />;
    case 'cart':
      return <CartPage />;
    case 'checkout':
      return <CheckoutPage />;
    case 'auth':
      return <AuthPage />;
    case 'client-dashboard':
      return <ClientDashboard />;
    case 'seller-dashboard':
      return <SellerDashboard />;
    case 'admin-dashboard':
      return <AdminDashboard />;
    case 'wishlist':
      return <WishlistPage />;
    case 'orders':
      return role === 'SELLER' ? <SellerDashboard /> : <ClientDashboard />;
    case 'order-detail':
      return <OrderDetailPage />;
    case 'seller-register':
      return <AuthPage />;
    case 'shop':
      return <ShopPage />;
    case 'shops':
      return <ShopsPage />;
    default:
      return <HomePage />;
  }
}

export default function Home() {
  const { checkAuth, loadCart, loadNotifications, user, isLoadingAuth, _hydrateLanguage, _hydrateRecentlyViewed } = useStore();
  const role = user?.role || 'CLIENT';
  const isSellerOrAdmin = role === 'SELLER' || role === 'ADMIN';
  const initialized = useRef(false);
  const [authResolved, setAuthResolved] = useState(false);

  useEffect(() => {
    // Prevent double initialization in dev mode
    if (initialized.current) return;
    initialized.current = true;

    const init = async () => {
      // Hydrate language and recently viewed from localStorage (after mount to avoid hydration mismatch)
      _hydrateLanguage();
      _hydrateRecentlyViewed();
      await checkAuth();
      // Load cart for all users after auth is resolved
      await loadCart();
      loadNotifications();
      setAuthResolved(true);
    };
    init();
  }, []);

  // Reload cart when user changes (login/logout)
  const userId = user?.id;
  const prevUserId = useRef<string | undefined>(undefined);
  useEffect(() => {
    // Only reload cart when userId changes AFTER initial auth resolution
    // (skip the first change which is from null -> actual id during checkAuth)
    if (prevUserId.current !== undefined && userId !== prevUserId.current && userId) {
      loadCart();
    }
    prevUserId.current = userId;
  }, [userId, loadCart]);

  // Show loading skeleton while checking auth state to prevent flash of logged-out UI
  if (isLoadingAuth && !authResolved) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <header className="sticky top-0 z-40 w-full bg-white shadow-sm">
          <div className="border-b">
            <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
              <div className="flex items-center gap-2">
                <div className="size-8 bg-blue-100 rounded animate-pulse" />
                <div className="h-6 w-28 bg-muted animate-pulse rounded" />
              </div>
              <div className="flex items-center gap-4">
                <div className="h-10 w-64 bg-muted animate-pulse rounded-lg hidden md:block" />
                <div className="h-8 w-8 bg-muted animate-pulse rounded-full" />
                <div className="h-8 w-8 bg-muted animate-pulse rounded-full" />
                <div className="h-8 w-20 bg-muted animate-pulse rounded" />
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
            <div className="h-8 w-48 bg-muted animate-pulse rounded" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1,2,3,4].map(i => (
                <div key={i} className="aspect-square bg-muted animate-pulse rounded-xl" />
              ))}
            </div>
            <div className="h-8 w-36 bg-muted animate-pulse rounded" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1,2,3,4].map(i => (
                <div key={i} className="aspect-square bg-muted animate-pulse rounded-xl" />
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      {/* Cart drawer only for clients */}
      {!isSellerOrAdmin && <CartDrawer />}
      <main className="flex-1" id="main-content" role="main">
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <SiteBreadcrumb />
        </div>
        <PageRouter />
      </main>
      {/* Full footer only for clients - simplified footer for seller/admin */}
      {isSellerOrAdmin ? (
        <footer className="border-t bg-slate-900 text-slate-400 py-4 px-6 text-center text-sm">
          <span className="text-blue-400 font-semibold">MarketZone</span>{' '}
          {role === 'SELLER' ? 'Espace Vendeur' : 'Espace Admin'} • © {new Date().getFullYear()}
        </footer>
      ) : (
        <Footer />
      )}
    </div>
  );
}
