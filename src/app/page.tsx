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

function PageRouter() {
  const { currentPage } = useStore();

  switch (currentPage) {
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
      return <ClientDashboard />;
    case 'order-detail':
      return <OrderDetailPage />;
    case 'seller-register':
      return <AuthPage />;
    default:
      return <HomePage />;
  }
}

export default function Home() {
  const { checkAuth, loadCart, loadNotifications } = useStore();

  useEffect(() => {
    const init = async () => {
      await checkAuth();
      await loadCart();
      loadNotifications();
    };
    init();
  }, [checkAuth, loadCart, loadNotifications]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <CartDrawer />
      <main className="flex-1">
        <PageRouter />
      </main>
      <Footer />
    </div>
  );
}
