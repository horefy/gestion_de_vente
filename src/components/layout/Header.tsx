'use client';

import React, { useState } from 'react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Menu,
  X,
  Store,
  ChevronDown,
  Package,
  LayoutDashboard,
  LogOut,
  Bell,
  Phone,
  Truck,
  Globe,
  MapPin,
} from 'lucide-react';

const navCategories = [
  { label: 'All Categories', slug: '' },
  { label: 'Electronics', slug: 'electronics' },
  { label: 'Fashion', slug: 'fashion' },
  { label: 'Home & Garden', slug: 'home-garden' },
  { label: 'Sports', slug: 'sports' },
  { label: 'Books', slug: 'books' },
  { label: 'Beauty', slug: 'beauty' },
];

export default function Header() {
  const {
    user,
    cartCount,
    navigate,
    searchQuery,
    setSearchQuery,
    setMobileMenuOpen,
    isMobileMenuOpen,
    setCartDrawerOpen,
    unreadCount,
    loadNotifications,
  } = useStore();

  const [searchCategory, setSearchCategory] = useState('');
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate('search', { q: searchQuery.trim(), category: searchCategory || undefined });
    }
  };

  const handleCategoryNav = (slug: string) => {
    if (slug) {
      navigate('category', { slug });
    } else {
      navigate('search', { q: '' });
    }
    setMobileMenuOpen(false);
  };

  const getDashboardRoute = () => {
    if (!user) return 'auth';
    switch (user.role) {
      case 'ADMIN':
        return 'admin-dashboard';
      case 'SELLER':
        return 'seller-dashboard';
      default:
        return 'client-dashboard';
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-sm">
      {/* Top Bar - Hidden on mobile */}
      <div className="hidden md:block bg-gray-900 text-gray-300 text-xs">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-9">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <Truck className="size-3.5 text-emerald-400" />
              Free shipping on orders over $50
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="size-3.5 text-emerald-400" />
              <span className="text-white">1-800-MARKET</span>
            </span>
          </div>
          <div className="flex items-center gap-6">
            <button className="flex items-center gap-1.5 hover:text-white transition-colors">
              <MapPin className="size-3.5" />
              Track Order
            </button>
            <button className="flex items-center gap-1.5 hover:text-white transition-colors">
              <Globe className="size-3.5" />
              English
              <ChevronDown className="size-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="border-b">
        <div className="max-w-7xl mx-auto px-4">
          {/* Desktop Header */}
          <div className="hidden md:flex items-center gap-6 h-18 py-2">
            {/* Logo */}
            <button
              onClick={() => navigate('home')}
              className="flex items-center gap-2 shrink-0"
            >
              <Store className="size-8 text-emerald-600" />
              <span className="text-2xl font-bold">
                <span className="text-emerald-600">Market</span>
                <span className="text-gray-900">Zone</span>
              </span>
            </button>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="flex-1 flex items-center max-w-2xl">
              <div className="relative flex w-full">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-1 px-3 h-11 bg-gray-100 border border-r-0 border-gray-300 rounded-l-lg text-sm text-gray-600 hover:bg-gray-200 transition-colors shrink-0"
                    >
                      {searchCategory || 'All'}
                      <ChevronDown className="size-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    <DropdownMenuItem onClick={() => setSearchCategory('')}>
                      All Categories
                    </DropdownMenuItem>
                    {navCategories.filter(c => c.slug).map((cat) => (
                      <DropdownMenuItem
                        key={cat.slug}
                        onClick={() => setSearchCategory(cat.slug)}
                      >
                        {cat.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search for products, brands and more..."
                  className="h-11 rounded-none border-gray-300 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 text-sm"
                />
                <Button
                  type="submit"
                  className="h-11 px-6 rounded-l-none bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <Search className="size-4" />
                </Button>
              </div>
            </form>

            {/* Right Actions */}
            <div className="flex items-center gap-1 shrink-0">
              {/* Notifications */}
              {user && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="relative"
                      onClick={() => loadNotifications()}
                    >
                      <Bell className="size-5 text-gray-600" />
                      {unreadCount > 0 && (
                        <Badge className="absolute -top-0.5 -right-0.5 size-4 p-0 flex items-center justify-center text-[10px] bg-red-500 text-white border-0">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Badge>
                      )}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-72">
                    <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('client-dashboard', { tab: 'notifications' })}>
                      View all notifications
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {/* User Account Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-3 h-auto py-2">
                    <div className="size-8 rounded-full bg-emerald-100 flex items-center justify-center">
                      <User className="size-4 text-emerald-700" />
                    </div>
                    <div className="text-left hidden lg:block">
                      <p className="text-xs text-gray-500 leading-tight">
                        {user ? 'Hello,' : 'Sign In'}
                      </p>
                      <p className="text-sm font-semibold text-gray-800 leading-tight flex items-center gap-0.5">
                        {user ? user.name.split(' ')[0] : 'Account'}
                        <ChevronDown className="size-3" />
                      </p>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {user ? (
                    <>
                      <DropdownMenuLabel>
                        <div>
                          <p className="font-medium">{user.name}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuGroup>
                        <DropdownMenuItem onClick={() => navigate(getDashboardRoute())}>
                          <LayoutDashboard className="size-4" />
                          Dashboard
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('orders')}>
                          <Package className="size-4" />
                          My Orders
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('wishlist')}>
                          <Heart className="size-4" />
                          Wishlist
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                      {user.role === 'CLIENT' && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => navigate('seller-register')}>
                            <Store className="size-4" />
                            Become a Seller
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => useStore.getState().logout()}
                        variant="destructive"
                      >
                        <LogOut className="size-4" />
                        Sign Out
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <>
                      <DropdownMenuItem onClick={() => navigate('auth')}>
                        <User className="size-4" />
                        Sign In
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate('auth', { mode: 'register' })}>
                        Create Account
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate('seller-register')}>
                        <Store className="size-4" />
                        Sell on MarketZone
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Wishlist */}
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                onClick={() => navigate('wishlist')}
              >
                <Heart className="size-5 text-gray-600" />
              </Button>

              {/* Cart */}
              <Button
                variant="ghost"
                className="gap-2 px-3 h-auto py-2 relative"
                onClick={() => setCartDrawerOpen(true)}
              >
                <div className="relative">
                  <ShoppingCart className="size-5 text-gray-600" />
                  {cartCount > 0 && (
                    <Badge className="absolute -top-2 -right-2.5 size-4 p-0 flex items-center justify-center text-[10px] bg-emerald-600 text-white border-0">
                      {cartCount > 99 ? '99+' : cartCount}
                    </Badge>
                  )}
                </div>
                <span className="hidden lg:inline text-sm font-semibold text-gray-800">
                  Cart
                </span>
              </Button>
            </div>
          </div>

          {/* Mobile Header */}
          <div className="flex md:hidden items-center justify-between h-14">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>

            <button
              onClick={() => navigate('home')}
              className="flex items-center gap-1.5"
            >
              <Store className="size-6 text-emerald-600" />
              <span className="text-lg font-bold">
                <span className="text-emerald-600">Market</span>
                <span className="text-gray-900">Zone</span>
              </span>
            </button>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowMobileSearch(!showMobileSearch)}
              >
                <Search className="size-5 text-gray-600" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                onClick={() => setCartDrawerOpen(true)}
              >
                <ShoppingCart className="size-5 text-gray-600" />
                {cartCount > 0 && (
                  <Badge className="absolute -top-0.5 -right-0.5 size-4 p-0 flex items-center justify-center text-[10px] bg-emerald-600 text-white border-0">
                    {cartCount > 99 ? '99+' : cartCount}
                  </Badge>
                )}
              </Button>
            </div>
          </div>

          {/* Mobile Search Bar */}
          {showMobileSearch && (
            <div className="md:hidden pb-3">
              <form onSubmit={handleSearch} className="flex items-center gap-2">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  className="h-10 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
                />
                <Button
                  type="submit"
                  size="icon"
                  className="shrink-0 bg-emerald-600 hover:bg-emerald-700 h-10"
                >
                  <Search className="size-4" />
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Bar - Desktop */}
      <nav className="hidden md:block border-b bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center gap-1 h-10 overflow-x-auto scrollbar-hide">
            {navCategories.map((cat) => (
              <button
                key={cat.label}
                onClick={() => handleCategoryNav(cat.slug)}
                className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors whitespace-nowrap"
              >
                {cat.label}
              </button>
            ))}
            <button
              onClick={() => navigate('search', { q: '', deals: 'true' })}
              className="px-3 py-1.5 text-sm font-bold text-red-600 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap"
            >
              Deals
            </button>
            <button
              onClick={() => navigate('seller-register')}
              className="px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors whitespace-nowrap ml-auto"
            >
              Sell on MarketZone
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-14 z-50">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative bg-white w-full max-w-xs h-full overflow-y-auto shadow-xl">
            {/* User Section */}
            <div className="p-4 bg-emerald-600 text-white">
              {user ? (
                <div>
                  <p className="font-semibold text-lg">{user.name}</p>
                  <p className="text-emerald-100 text-sm">{user.email}</p>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      navigate('auth');
                      setMobileMenuOpen(false);
                    }}
                  >
                    Sign In
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-white text-white hover:bg-white/10"
                    onClick={() => {
                      navigate('auth', { mode: 'register' });
                      setMobileMenuOpen(false);
                    }}
                  >
                    Register
                  </Button>
                </div>
              )}
            </div>

            {/* Navigation Links */}
            <div className="py-2">
              <div className="px-4 py-2">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Categories
                </p>
              </div>
              {navCategories.map((cat) => (
                <button
                  key={cat.label}
                  onClick={() => handleCategoryNav(cat.slug)}
                  className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                >
                  {cat.label}
                </button>
              ))}

              <div className="mx-4 my-2 h-px bg-gray-200" />

              <button
                onClick={() => {
                  navigate('search', { q: '', deals: 'true' });
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
              >
                Deals
              </button>

              {user && (
                <>
                  <div className="mx-4 my-2 h-px bg-gray-200" />
                  <div className="px-4 py-2">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      My Account
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      navigate(getDashboardRoute());
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                  >
                    Dashboard
                  </button>
                  <button
                    onClick={() => {
                      navigate('orders');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                  >
                    My Orders
                  </button>
                  <button
                    onClick={() => {
                      navigate('wishlist');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                  >
                    Wishlist
                  </button>
                </>
              )}

              <div className="mx-4 my-2 h-px bg-gray-200" />

              <button
                onClick={() => {
                  navigate('seller-register');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-4 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50 transition-colors"
              >
                Sell on MarketZone
              </button>

              {user && (
                <button
                  onClick={() => {
                    useStore.getState().logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  Sign Out
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
