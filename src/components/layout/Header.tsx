'use client';

import React, { useState } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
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
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Tag,
} from 'lucide-react';
const navCategoryKeys = [
  { key: 'nav.allCategories', slug: '' },
  { key: 'cat.electronics', slug: 'electronics' },
  { key: 'cat.fashion', slug: 'fashion' },
  { key: 'cat.homeGarden', slug: 'home-garden' },
  { key: 'cat.sports', slug: 'sports' },
  { key: 'cat.books', slug: 'books' },
  { key: 'cat.beauty', slug: 'beauty' },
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
    notifications,
    loadNotifications,
    language,
    setLanguage,
  } = useStore();

  const lang = language;

  const [searchCategory, setSearchCategory] = useState('');
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // Role helpers
  const isSeller = user?.role === 'SELLER';
  const isAdmin = user?.role === 'ADMIN';
  const isClient = !user || user.role === 'CLIENT';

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

  const getLogoNavigateRoute = () => {
    if (isSeller) return 'seller-dashboard';
    if (isAdmin) return 'admin-dashboard';
    return 'home';
  };

  const toggleLanguage = () => {
    setLanguage(lang === 'fr' ? 'en' : 'fr');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-sm" suppressHydrationWarning>
      {/* Top Bar - Hidden on mobile */}
      <div className="hidden md:block bg-gray-900 text-gray-300 text-xs">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-9">
          {isSeller ? (
            <div className="flex items-center gap-2">
              <Store className="size-3.5 text-emerald-400" />
              <span className="text-white font-medium">{t('topbar.sellerSpace', lang)}</span>
            </div>
          ) : isAdmin ? (
            <div className="flex items-center gap-2">
              <Shield className="size-3.5 text-red-400" />
              <span className="text-white font-medium">{t('topbar.adminSpace', lang)}</span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-6">
                <span className="flex items-center gap-1.5">
                  <Truck className="size-3.5 text-emerald-400" />
                  {t('topbar.freeShipping', lang)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="size-3.5 text-emerald-400" />
                  <span className="text-white">{t('topbar.phone', lang)}</span>
                </span>
              </div>
              <div className="flex items-center gap-6">
                <button
                  className="flex items-center gap-1.5 hover:text-white transition-colors"
                  onClick={() => navigate('orders')}
                >
                  <MapPin className="size-3.5" />
                  {t('nav.trackOrder', lang)}
                </button>
                <button
                  onClick={toggleLanguage}
                  className="flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <Globe className="size-3.5" />
                  {lang === 'fr' ? 'Français' : 'English'}
                  <ChevronDown className="size-3" />
                </button>
              </div>
            </>
          )}
          {(isSeller || isAdmin) && (
            <div className="flex items-center gap-6">
              <button
                onClick={toggleLanguage}
                className="flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Globe className="size-3.5" />
                {lang === 'fr' ? 'Français' : 'English'}
                <ChevronDown className="size-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Header */}
      <div className="border-b">
        <div className="max-w-7xl mx-auto px-4">
          {/* Desktop Header */}
          <div className="hidden md:flex items-center gap-6 h-18 py-2">
            {/* Logo */}
            <button
              onClick={() => navigate(getLogoNavigateRoute())}
              className="flex items-center gap-2 shrink-0"
            >
              {isSeller ? (
                <>
                  <Store className="size-8 text-emerald-600" />
                  <span className="text-2xl font-bold">
                    <span className="text-emerald-600">Market</span>
                    <span className="text-gray-900">Zone</span>
                    <span className="text-emerald-600 ml-1">{t('nav.sellerSpace', lang)}</span>
                  </span>
                </>
              ) : isAdmin ? (
                <>
                  <Shield className="size-8 text-red-600" />
                  <span className="text-2xl font-bold">
                    <span className="text-red-600">Market</span>
                    <span className="text-gray-900">Zone</span>
                    <span className="text-red-600 ml-1">{t('nav.adminSpace', lang)}</span>
                  </span>
                </>
              ) : (
                <>
                  <Store className="size-8 text-emerald-600" />
                  <span className="text-2xl font-bold">
                    <span className="text-emerald-600">Market</span>
                    <span className="text-gray-900">Zone</span>
                  </span>
                </>
              )}
            </button>

            {/* Role Badge */}
            {isSeller && (
              <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 shrink-0">
                <Store className="size-3 mr-1" />
                {t('nav.sellerSpace', lang)}
              </Badge>
            )}
            {isAdmin && (
              <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 shrink-0">
                <Shield className="size-3 mr-1" />
                {t('nav.adminSpace', lang)}
              </Badge>
            )}

            {/* Search Bar - Only for clients */}
            {isClient && (
              <form onSubmit={handleSearch} className="flex-1 flex items-center max-w-2xl">
                <div className="relative flex w-full">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="flex items-center gap-1 px-3 h-11 bg-gray-100 border border-r-0 border-gray-300 rounded-l-lg text-sm text-gray-600 hover:bg-gray-200 transition-colors shrink-0"
                      >
                        {searchCategory
                          ? navCategoryKeys.find(c => c.slug === searchCategory)
                            ? t(navCategoryKeys.find(c => c.slug === searchCategory)!.key, lang)
                            : t('nav.all', lang)
                          : t('nav.all', lang)}
                        <ChevronDown className="size-3.5" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-48">
                      {navCategoryKeys.map((cat) => (
                        <DropdownMenuItem
                          key={cat.slug}
                          onClick={() => setSearchCategory(cat.slug)}
                        >
                          {t(cat.key, lang)}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('nav.searchPlaceholder', lang)}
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
            )}

            {/* Spacer for seller/admin to push actions right */}
            {!isClient && <div className="flex-1" />}

            {/* Right Actions */}
            <div className="flex items-center gap-1 shrink-0">
              {/* Language Toggle */}
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleLanguage}
                className="gap-1 px-2 text-xs font-semibold text-gray-500 hover:text-emerald-600"
              >
                <Globe className="size-4" />
                {lang === 'fr' ? 'FR' : 'EN'}
              </Button>

              {/* Seller: Direct dashboard link */}
              {isSeller && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-emerald-700 hover:bg-emerald-50 font-medium"
                  onClick={() => navigate('seller-dashboard')}
                >
                  <LayoutDashboard className="size-4" />
                  <span className="hidden lg:inline">{t('nav.sellerDashboard', lang)}</span>
                </Button>
              )}

              {/* Admin: Direct dashboard link */}
              {isAdmin && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-red-700 hover:bg-red-50 font-medium"
                  onClick={() => navigate('admin-dashboard')}
                >
                  <LayoutDashboard className="size-4" />
                  <span className="hidden lg:inline">{t('nav.adminPanel', lang)}</span>
                </Button>
              )}

              {/* Notifications */}
              {user && (
                <Popover open={notifOpen} onOpenChange={(open) => { setNotifOpen(open); if (open) loadNotifications(); }}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="relative"
                    >
                      <Bell className="size-5 text-gray-600" />
                      {unreadCount > 0 && (
                        <Badge className="absolute -top-0.5 -right-0.5 size-4 p-0 flex items-center justify-center text-[10px] bg-red-500 text-white border-0 animate-pulse">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Badge>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-80 p-0 max-h-96 overflow-y-auto">
                    <div className="flex items-center justify-between px-4 py-3 border-b">
                      <span className="text-sm font-semibold">{t('nav.notifications', lang)}</span>
                      {unreadCount > 0 && (
                        <button
                          className="text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                          onClick={async () => {
                            await useStore.getState().markAllNotificationsRead();
                          }}
                        >
                          {t('notif.markAllRead', lang)}
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-muted-foreground">
                        <Bell className="size-8 mx-auto mb-2 text-muted-foreground/40" />
                        {t('notif.noNotifications', lang)}
                      </div>
                    ) : (
                      <div className="divide-y">
                        {notifications.slice(0, 5).map((notification) => {
                          const notifIcon = (() => {
                            switch (notification.type) {
                              case 'ORDER': return <Package className="size-4 text-emerald-600" />;
                              case 'SUCCESS': return <CheckCircle className="size-4 text-green-600" />;
                              case 'WARNING': return <AlertTriangle className="size-4 text-yellow-600" />;
                              case 'ERROR': return <XCircle className="size-4 text-red-600" />;
                              case 'PROMO': return <Tag className="size-4 text-purple-600" />;
                              default: return <Bell className="size-4 text-gray-600" />;
                            }
                          })();
                          return (
                            <div
                              key={notification.id}
                              className={`flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                                !notification.isRead ? 'bg-emerald-50/50' : ''
                              }`}
                              onClick={async () => {
                                if (!notification.isRead) {
                                  await useStore.getState().markNotificationRead(notification.id);
                                }
                              }}
                            >
                              <div className={`mt-0.5 shrink-0 ${!notification.isRead ? '' : 'opacity-50'}`}>
                                {notifIcon}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className={`text-sm ${!notification.isRead ? 'font-semibold' : 'font-medium text-muted-foreground'} truncate`}>
                                  {notification.title}
                                </p>
                                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                  {notification.message}
                                </p>
                                <p className="text-[10px] text-muted-foreground/70 mt-1">
                                  {new Date(notification.createdAt).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                              </div>
                              {!notification.isRead && (
                                <div className="size-2 rounded-full bg-emerald-500 shrink-0 mt-2" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <div className="border-t">
                      <button
                        className="w-full py-2.5 text-center text-sm text-emerald-600 font-medium hover:bg-emerald-50 transition-colors"
                        onClick={() => { setNotifOpen(false); navigate(getDashboardRoute(), { tab: 'notifications' }); }}
                      >
                        {t('nav.viewAllNotifications', lang)}
                      </button>
                    </div>
                  </PopoverContent>
                </Popover>
              )}

              {/* User Account Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-3 h-auto py-2">
                    <div className={`size-8 rounded-full flex items-center justify-center ${isAdmin ? 'bg-red-100' : 'bg-emerald-100'}`}>
                      {isAdmin ? (
                        <Shield className="size-4 text-red-700" />
                      ) : (
                        <User className="size-4 text-emerald-700" />
                      )}
                    </div>
                    <div className="text-left hidden lg:block">
                      <p className="text-xs text-gray-500 leading-tight">
                        {user ? t('nav.hello', lang) : t('nav.signIn', lang)}
                      </p>
                      <p className="text-sm font-semibold text-gray-800 leading-tight flex items-center gap-0.5">
                        {user ? user.name.split(' ')[0] : t('nav.accountLabel', lang)}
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
                      {isSeller && (
                        <DropdownMenuGroup>
                          <DropdownMenuItem onClick={() => navigate('seller-dashboard')}>
                            <LayoutDashboard className="size-4" />
                            {t('nav.sellerDashboard', lang)}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('seller-dashboard', { tab: 'products' })}>
                            <Package className="size-4" />
                            {t('nav.sellerProducts', lang)}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('seller-dashboard', { tab: 'orders' })}>
                            <Store className="size-4" />
                            {t('nav.sellerOrders', lang)}
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      )}
                      {isAdmin && (
                        <DropdownMenuGroup>
                          <DropdownMenuItem onClick={() => navigate('admin-dashboard')}>
                            <LayoutDashboard className="size-4" />
                            {t('nav.adminPanel', lang)}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('admin-dashboard', { tab: 'users' })}>
                            <User className="size-4" />
                            {t('nav.manageUsers', lang)}
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      )}
                      {isClient && (
                        <DropdownMenuGroup>
                          <DropdownMenuItem onClick={() => navigate(getDashboardRoute())}>
                            <LayoutDashboard className="size-4" />
                            {t('nav.dashboard', lang)}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('orders')}>
                            <Package className="size-4" />
                            {t('nav.myOrders', lang)}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('wishlist')}>
                            <Heart className="size-4" />
                            {t('nav.wishlist', lang)}
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      )}
                      {user.role === 'CLIENT' && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => navigate('seller-register')}>
                            <Store className="size-4" />
                            {t('nav.becomeSeller', lang)}
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => useStore.getState().logout()}
                        variant="destructive"
                      >
                        <LogOut className="size-4" />
                        {t('nav.signOut', lang)}
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <>
                      <DropdownMenuItem onClick={() => navigate('auth')}>
                        <User className="size-4" />
                        {t('nav.signIn', lang)}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate('auth', { mode: 'register' })}>
                        {t('nav.createAccount', lang)}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate('seller-register')}>
                        <Store className="size-4" />
                        {t('nav.sellOnMarket', lang)}
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Wishlist - Only for clients */}
              {isClient && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative"
                  onClick={() => navigate('wishlist')}
                >
                  <Heart className="size-5 text-gray-600" />
                </Button>
              )}

              {/* Cart - Only for clients */}
              {isClient && (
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
                    {t('nav.cart', lang)}
                  </span>
                </Button>
              )}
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
              onClick={() => navigate(getLogoNavigateRoute())}
              className="flex items-center gap-1.5"
            >
              {isSeller ? (
                <>
                  <Store className="size-6 text-emerald-600" />
                  <span className="text-lg font-bold">
                    <span className="text-emerald-600">Market</span>
                    <span className="text-gray-900">Zone</span>
                  </span>
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 text-[10px] px-1.5 py-0">
                    {t('nav.sellerSpace', lang)}
                  </Badge>
                </>
              ) : isAdmin ? (
                <>
                  <Shield className="size-6 text-red-600" />
                  <span className="text-lg font-bold">
                    <span className="text-red-600">Market</span>
                    <span className="text-gray-900">Zone</span>
                  </span>
                  <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 text-[10px] px-1.5 py-0">
                    {t('nav.adminSpace', lang)}
                  </Badge>
                </>
              ) : (
                <>
                  <Store className="size-6 text-emerald-600" />
                  <span className="text-lg font-bold">
                    <span className="text-emerald-600">Market</span>
                    <span className="text-gray-900">Zone</span>
                  </span>
                </>
              )}
            </button>

            <div className="flex items-center gap-1">
              {/* Language toggle for mobile */}
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleLanguage}
                className="px-2 text-xs font-bold text-gray-500 hover:text-emerald-600"
              >
                {lang === 'fr' ? 'FR' : 'EN'}
              </Button>
              {/* Search and Cart only for clients on mobile */}
              {isClient && (
                <>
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
                </>
              )}
              {/* Dashboard quick access for seller/admin on mobile */}
              {isSeller && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-emerald-600"
                  onClick={() => navigate('seller-dashboard')}
                >
                  <LayoutDashboard className="size-5" />
                </Button>
              )}
              {isAdmin && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-600"
                  onClick={() => navigate('admin-dashboard')}
                >
                  <LayoutDashboard className="size-5" />
                </Button>
              )}
            </div>
          </div>

          {/* Mobile Search Bar - Only for clients */}
          {isClient && showMobileSearch && (
            <div className="md:hidden pb-3">
              <form onSubmit={handleSearch} className="flex items-center gap-2">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('nav.searchMobile', lang)}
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

      {/* Navigation Bar - Desktop - Only for clients */}
      {isClient && (
        <nav className="hidden md:block border-b bg-white">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center gap-1 h-10 overflow-x-auto scrollbar-hide">
              {navCategoryKeys.map((cat) => (
                <button
                  key={cat.slug}
                  onClick={() => handleCategoryNav(cat.slug)}
                  className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors whitespace-nowrap"
                >
                  {t(cat.key, lang)}
                </button>
              ))}
              <button
                onClick={() => navigate('search', { q: '', deals: 'true' })}
                className="px-3 py-1.5 text-sm font-bold text-red-600 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap"
              >
                {t('nav.deals', lang)}
              </button>
              <button
                onClick={() => navigate('seller-register')}
                className="px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors whitespace-nowrap ml-auto"
              >
                {t('nav.sellOnMarket', lang)}
              </button>
            </div>
          </div>
        </nav>
      )}

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-14 z-50">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative bg-white w-full max-w-xs h-full overflow-y-auto shadow-xl">
            {/* User Section */}
            <div className={`p-4 ${isAdmin ? 'bg-red-600' : 'bg-emerald-600'} text-white`}>
              {user ? (
                <div>
                  <p className="font-semibold text-lg">{user.name}</p>
                  <p className={`${isAdmin ? 'text-red-100' : 'text-emerald-100'} text-sm`}>{user.email}</p>
                  {isSeller && (
                    <Badge className="mt-1 bg-white/20 text-white border-white/30 hover:bg-white/20">
                      <Store className="size-3 mr-1" />
                      {t('nav.sellerSpace', lang)}
                    </Badge>
                  )}
                  {isAdmin && (
                    <Badge className="mt-1 bg-white/20 text-white border-white/30 hover:bg-white/20">
                      <Shield className="size-3 mr-1" />
                      {t('nav.adminSpace', lang)}
                    </Badge>
                  )}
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
                    {t('nav.signIn', lang)}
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
                    {t('auth.register', lang)}
                  </Button>
                </div>
              )}
            </div>

            {/* Navigation Links */}
            <div className="py-2">
              {/* Seller mobile menu */}
              {isSeller && (
                <>
                  <div className="px-4 py-2">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      {t('nav.sellerSpace', lang)}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      navigate('seller-dashboard');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center gap-2"
                  >
                    <LayoutDashboard className="size-4" />
                    {t('nav.sellerDashboard', lang)}
                  </button>
                  <button
                    onClick={() => {
                      navigate('seller-dashboard', { tab: 'products' });
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center gap-2"
                  >
                    <Package className="size-4" />
                    {t('nav.sellerProducts', lang)}
                  </button>
                  <button
                    onClick={() => {
                      navigate('seller-dashboard', { tab: 'orders' });
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center gap-2"
                  >
                    <Store className="size-4" />
                    {t('nav.sellerOrders', lang)}
                  </button>
                </>
              )}

              {/* Admin mobile menu */}
              {isAdmin && (
                <>
                  <div className="px-4 py-2">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      {t('nav.adminSpace', lang)}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      navigate('admin-dashboard');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-red-50 hover:text-red-700 transition-colors flex items-center gap-2"
                  >
                    <LayoutDashboard className="size-4" />
                    {t('nav.adminPanel', lang)}
                  </button>
                  <button
                    onClick={() => {
                      navigate('admin-dashboard', { tab: 'users' });
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-red-50 hover:text-red-700 transition-colors flex items-center gap-2"
                  >
                    <User className="size-4" />
                    {t('nav.manageUsers', lang)}
                  </button>
                </>
              )}

              {/* Client mobile menu */}
              {isClient && (
                <>
                  <div className="px-4 py-2">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      {t('nav.categories', lang)}
                    </p>
                  </div>
                  {navCategoryKeys.map((cat) => (
                    <button
                      key={cat.slug}
                      onClick={() => handleCategoryNav(cat.slug)}
                      className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                    >
                      {t(cat.key, lang)}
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
                    {t('nav.deals', lang)}
                  </button>

                  {user && (
                    <>
                      <div className="mx-4 my-2 h-px bg-gray-200" />
                      <div className="px-4 py-2">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          {t('nav.account', lang)}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          navigate(getDashboardRoute());
                          setMobileMenuOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                      >
                        {t('nav.dashboard', lang)}
                      </button>
                      <button
                        onClick={() => {
                          navigate('orders');
                          setMobileMenuOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                      >
                        {t('nav.myOrders', lang)}
                      </button>
                      <button
                        onClick={() => {
                          navigate('wishlist');
                          setMobileMenuOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                      >
                        {t('nav.wishlist', lang)}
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
                    {t('nav.sellOnMarket', lang)}
                  </button>
                </>
              )}

              {/* Logout - for all logged in users */}
              {user && (
                <button
                  onClick={() => {
                    useStore.getState().logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  {t('nav.signOut', lang)}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
