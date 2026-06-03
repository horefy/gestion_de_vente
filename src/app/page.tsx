'use client';

import { useEffect } from 'react';
import { useStore } from '@/store/useStore';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CartDrawer from '@/components/layout/CartDrawer';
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

// Pages that are client-only (store browsing, cart, checkout, wishlist)
const CLIENT_ONLY_PAGES = ['cart', 'checkout', 'wishlist', 'order-detail'];
// Pages that sellers should not access (they have their own dashboard)
const SELLER_RESTRICTED_PAGES = ['client-dashboard'];
// Pages that admins should not access
const ADMIN_RESTRICTED_PAGES = ['client-dashboard', 'seller-dashboard'];

function PageRouter() {
  const { currentPage, user, navigate } = useStore();
  const role = user?.role || 'CLIENT';

  // Role-based access control: redirect users who try to access restricted pages
  // Note: We do this inside the render to avoid infinite loops with useEffect
  let effectivePage = currentPage;

  if (role === 'SELLER' && SELLER_RESTRICTED_PAGES.includes(currentPage)) {
    // Sellers shouldn't access client dashboard
    effectivePage = 'seller-dashboard';
  } else if (role === 'ADMIN' && ADMIN_RESTRICTED_PAGES.includes(currentPage)) {
    // Admins shouldn't access client or seller dashboards directly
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
    default:
      return <HomePage />;
  }
}

export default function Home() {
  const { checkAuth, loadCart, loadNotifications, user } = useStore();
  const role = user?.role || 'CLIENT';
  const isSellerOrAdmin = role === 'SELLER' || role === 'ADMIN';

  useEffect(() => {
    const init = async () => {
      await checkAuth();
      // Only load cart for clients
      if (!isSellerOrAdmin) {
        await loadCart();
      }
      loadNotifications();
    };
    init();
  }, [checkAuth, loadCart, loadNotifications, isSellerOrAdmin]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      {/* Cart drawer only for clients */}
      {!isSellerOrAdmin && <CartDrawer />}
      <main className="flex-1">
        <PageRouter />
      </main>
      {/* Full footer only for clients - simplified footer for seller/admin */}
      {isSellerOrAdmin ? (
        <footer className="border-t bg-gray-900 text-gray-400 py-4 px-6 text-center text-sm">
          <span className="text-emerald-400 font-semibold">MarketZone</span>{' '}
          {role === 'SELLER' ? 'Espace Vendeur' : 'Espace Admin'} • © {new Date().getFullYear()}
        </footer>
      ) : (
        <Footer />
      )}
    </div>
  );
}
