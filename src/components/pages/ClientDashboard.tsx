'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import EmptyState from '@/components/shared/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import InvoiceDownload from '@/components/shared/InvoiceDownload';
import { toast } from 'sonner';
import {
  LayoutDashboard,
  Package,
  Heart,
  MapPin,
  User,
  ChevronRight,
  Menu,
  X,
  ShoppingBag,
  Clock,
  DollarSign,
  Eye,
  Plus,
  Pencil,
  Trash2,
  CheckCircle,
  Loader2,
  LogOut,
  Bell,
  AlertTriangle,
  XCircle,
  Tag,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ============================================
// TYPES
// ============================================
type ClientTab = 'overview' | 'orders' | 'wishlist' | 'addresses' | 'profile' | 'notifications';

interface OrderItem {
  id: string;
  productName: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  status: string;
  product?: { id: string; name: string; slug: string; images: string };
  variant?: { id: string; name: string; attributes: string };
  seller?: { id: string; shopName: string; shopLogo?: string };
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  shippingAddress: string;
  createdAt: string;
  items: OrderItem[];
  payment?: { id: string; status: string; method: string };
  coupon?: { id: string; code: string; type: string; value: number };
}

interface WishlistProduct {
  id: string;
  productId: string;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    comparePrice?: number;
    images: string;
    rating: number;
    reviewCount: number;
    isActive: boolean;
    seller?: { id: string; shopName: string };
    category?: { id: string; name: string };
    variants?: { id: string; name: string; price: number }[];
    reviews?: { rating: number }[];
  };
}

interface Address {
  id: string;
  label?: string;
  firstName: string;
  lastName: string;
  phone?: string;
  street: string;
  city: string;
  state?: string;
  zipCode: string;
  country: string;
  isDefault: boolean;
}

// ============================================
// AUTH HELPER
// ============================================
function getAuthHeaders(contentType = false): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('marketzone_auth_token') : null;
  const headers: Record<string, string> = {};
  if (contentType) headers['Content-Type'] = 'application/json';
  if (token) headers['x-auth-token'] = token;
  return headers;
}

// ============================================
// MAIN COMPONENT
// ============================================
export default function ClientDashboard() {
  const { user, navigate, language, logout, notifications, loadNotifications } = useStore();
  const [activeTab, setActiveTab] = useState<ClientTab>('overview');

  // Data states
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishlist, setWishlist] = useState<WishlistProduct[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  // Address form
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addressForm, setAddressForm] = useState({
    label: '',
    firstName: '',
    lastName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'France',
    isDefault: false,
  });
  const [savingAddress, setSavingAddress] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; addressId: string }>({ open: false, addressId: '' });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Password form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // ============================================
  // LOCALIZED HELPERS
  // ============================================
  const formatCurrency = useCallback(
    (amount: number) => {
      const formatted = new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount);
      return language === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
    },
    [language]
  );

  const formatDate = useCallback(
    (dateStr: string) =>
      new Date(dateStr).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    [language]
  );

  function getStatusColor(status: string) {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'CONFIRMED':
        return 'bg-teal-100 text-teal-800 border-teal-200';
      case 'PROCESSING':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'SHIPPED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'DELIVERED':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'REFUNDED':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  }

  function parseImages(images: string): string[] {
    try {
      const parsed = JSON.parse(images);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  // ============================================
  // FETCH DATA
  // ============================================
  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) setOrders(data.data || []);
    } catch {
      /* silent */
    }
  }, []);

  const fetchWishlist = useCallback(async () => {
    try {
      const res = await fetch('/api/wishlist', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success && data.data?.items) {
        setWishlist(data.data.items);
      }
    } catch {
      /* silent */
    }
  }, []);

  const fetchAddresses = useCallback(async () => {
    try {
      const res = await fetch('/api/addresses', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) setAddresses(data.data || []);
    } catch {
      /* silent */
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      const headers = getAuthHeaders();
      const [ordersRes, wishlistRes, addressesRes] = await Promise.all([
        fetch('/api/orders', { credentials: 'include', headers }),
        fetch('/api/wishlist', { credentials: 'include', headers }),
        fetch('/api/addresses', { credentials: 'include', headers }),
      ]);
      if (cancelled) return;
      try {
        const ordersData = await ordersRes.json();
        if (ordersData.success) setOrders(ordersData.data || []);
      } catch {
        /* silent */
      }
      try {
        const wishlistData = await wishlistRes.json();
        if (wishlistData.success && wishlistData.data?.items) setWishlist(wishlistData.data.items);
      } catch {
        /* silent */
      }
      try {
        const addressesData = await addressesRes.json();
        if (addressesData.success) setAddresses(addressesData.data || []);
      } catch {
        /* silent */
      }
      setLoading(false);
    }
    loadAll();
    return () => {
      cancelled = true;
    };
  }, []);

  // ============================================
  // ADDRESS HANDLERS
  // ============================================
  const openAddAddress = () => {
    setEditingAddress(null);
    setAddressForm({
      label: '',
      firstName: '',
      lastName: '',
      phone: '',
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'France',
      isDefault: false,
    });
    setAddressDialogOpen(true);
  };

  const openEditAddress = (addr: Address) => {
    setEditingAddress(addr);
    setAddressForm({
      label: addr.label || '',
      firstName: addr.firstName,
      lastName: addr.lastName,
      phone: addr.phone || '',
      street: addr.street,
      city: addr.city,
      state: addr.state || '',
      zipCode: addr.zipCode,
      country: addr.country,
      isDefault: addr.isDefault,
    });
    setAddressDialogOpen(true);
  };

  const saveAddress = async () => {
    setSavingAddress(true);
    try {
      const url = editingAddress ? `/api/addresses/${editingAddress.id}` : '/api/addresses';
      const method = editingAddress ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify(addressForm),
      });
      const data = await res.json();
      if (data.success) {
        setAddressDialogOpen(false);
        fetchAddresses();
      }
    } catch {
      /* silent */
    }
    setSavingAddress(false);
  };

  const deleteAddress = async (id: string) => {
    try {
      const res = await fetch(`/api/addresses/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        fetchAddresses();
        toast.success(t('toast.addressDeleted', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
  };

  // ============================================
  // WISHLIST HANDLERS
  // ============================================
  const removeWishlistItem = async (productId: string) => {
    try {
      const res = await fetch('/api/wishlist/remove', {
        method: 'DELETE',
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify({ productId }),
      });
      if (res.ok) {
        fetchWishlist();
        toast.success(t('toast.wishlistRemoved', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
  };

  // ============================================
  // STATS
  // ============================================
  const totalOrders = orders.length;
  const pendingOrders = orders.filter(
    (o) => o.status === 'PENDING' || o.status === 'CONFIRMED' || o.status === 'PROCESSING'
  ).length;
  const wishlistCount = wishlist.length;
  const totalSpent = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const recentOrders = orders.slice(0, 5);

  // ============================================
  // NAVIGATION ITEMS (localized)
  // ============================================
  const navItems: { key: ClientTab; icon: React.ReactNode; labelKey: string }[] = [
    { key: 'overview', icon: <LayoutDashboard className="size-4" />, labelKey: 'client.overview' },
    { key: 'orders', icon: <Package className="size-4" />, labelKey: 'client.myOrders' },
    { key: 'wishlist', icon: <Heart className="size-4" />, labelKey: 'client.wishlist' },
    { key: 'addresses', icon: <MapPin className="size-4" />, labelKey: 'client.addresses' },
    { key: 'profile', icon: <User className="size-4" />, labelKey: 'client.profile' },
    { key: 'notifications', icon: <Bell className="size-4" />, labelKey: 'notif.title' },
  ];

  // ============================================
  // STAT CARD COMPONENT
  // ============================================
  const StatCard = ({
    icon,
    label,
    value,
    color = 'emerald',
  }: {
    icon: React.ReactNode;
    label: string;
    value: string | number;
    color?: string;
  }) => {
    const colorMap: Record<string, string> = {
      emerald: 'bg-emerald-50 text-emerald-600',
      yellow: 'bg-yellow-50 text-yellow-600',
      purple: 'bg-purple-50 text-purple-600',
      orange: 'bg-orange-50 text-orange-600',
      green: 'bg-green-50 text-green-600',
    };
    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <div className={`p-2.5 rounded-xl ${colorMap[color] || colorMap.emerald}`}>
              {icon}
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground truncate">{label}</p>
              <p className="text-2xl font-bold">{value}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  // ============================================
  // NOTIFICATIONS TAB
  // ============================================
  const renderNotifications = () => {
    const { notifications: storeNotifs, unreadCount: storeUnreadCount, markNotificationRead, markAllNotificationsRead, loadNotifications: refreshNotifs } = useStore.getState();

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">{t('notif.title', language)}</h2>
            <p className="text-muted-foreground">
              {storeUnreadCount} {t('notif.unread', language)}
            </p>
          </div>
          {storeUnreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"
              onClick={() => markAllNotificationsRead()}
            >
              <CheckCircle className="size-4 mr-1" />
              {t('notif.markAllRead', language)}
            </Button>
          )}
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="size-16" strokeWidth={1} />}
            title={t('notif.noNotifications', language)}
            description=""
          />
        ) : (
          <div className="space-y-3 max-h-[calc(100vh-350px)] overflow-y-auto pr-1">
            {notifications.map((notification) => {
              const notifIcon = (() => {
                switch (notification.type) {
                  case 'ORDER': return <Package className="size-5 text-emerald-600" />;
                  case 'SUCCESS': return <CheckCircle className="size-5 text-green-600" />;
                  case 'WARNING': return <AlertTriangle className="size-5 text-yellow-600" />;
                  case 'ERROR': return <XCircle className="size-5 text-red-600" />;
                  case 'PROMO': return <Tag className="size-5 text-purple-600" />;
                  default: return <Bell className="size-5 text-gray-600" />;
                }
              })();

              return (
                <Card
                  key={notification.id}
                  className={`cursor-pointer hover:shadow-md transition-all ${
                    !notification.isRead ? 'border-emerald-200 bg-emerald-50/30' : ''
                  }`}
                  onClick={async () => {
                    if (!notification.isRead) {
                      await markNotificationRead(notification.id);
                      refreshNotifs();
                    }
                  }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`shrink-0 mt-0.5 ${!notification.isRead ? '' : 'opacity-50'}`}>
                        {notifIcon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`text-sm ${!notification.isRead ? 'font-semibold' : 'font-medium text-muted-foreground'}`}>
                            {notification.title}
                          </p>
                          {!notification.isRead && (
                            <div className="size-2 rounded-full bg-emerald-500 shrink-0" />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {notification.message}
                        </p>
                        <p className="text-xs text-muted-foreground/70 mt-2">
                          {new Date(notification.createdAt).toLocaleDateString(
                            language === 'fr' ? 'fr-FR' : 'en-US',
                            { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }
                          )}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // ============================================
  // RENDER CONTENT
  // ============================================
  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-32">
          <Loader2 className="size-8 animate-spin text-emerald-600" />
        </div>
      );
    }

    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'orders':
        return renderOrders();
      case 'wishlist':
        return renderWishlist();
      case 'addresses':
        return renderAddresses();
      case 'profile':
        return renderProfile();
      case 'notifications':
        return renderNotifications();
    }
  };

  // ============================================
  // OVERVIEW TAB
  // ============================================
  const renderOverview = () => (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold">
          {t('client.welcomeBack', language)},{' '}
          <span className="text-emerald-600">{user?.name || 'User'}</span> !
        </h2>
        <p className="text-muted-foreground mt-1">{t('client.accountSummary', language)}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Package className="size-5" />}
          label={t('client.totalOrders', language)}
          value={totalOrders}
          color="emerald"
        />
        <StatCard
          icon={<Clock className="size-5" />}
          label={t('client.pendingOrders', language)}
          value={pendingOrders}
          color="yellow"
        />
        <StatCard
          icon={<Heart className="size-5" />}
          label={t('client.wishlistItems', language)}
          value={wishlistCount}
          color="purple"
        />
        <StatCard
          icon={<DollarSign className="size-5" />}
          label={t('client.totalSpent', language)}
          value={formatCurrency(totalSpent)}
          color="orange"
        />
      </div>

      {/* Recent Orders */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">{t('client.recentOrders', language)}</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              className="text-emerald-600 hover:text-emerald-700"
              onClick={() => setActiveTab('orders')}
            >
              {t('client.viewAll', language)} <ChevronRight className="size-4 ml-1" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <EmptyState
              icon={<Package className="size-12" strokeWidth={1} />}
              title={t('client.noOrders', language)}
              description={t('client.noOrdersDesc', language)}
              actionLabel={t('client.browseProducts', language)}
              onAction={() => navigate('home')}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('client.orderNumber', language)}</TableHead>
                    <TableHead>{t('client.date', language)}</TableHead>
                    <TableHead>{t('client.items', language)}</TableHead>
                    <TableHead>{t('client.totalAmount', language)}</TableHead>
                    <TableHead>{t('client.status', language)}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.map((order) => (
                    <TableRow
                      key={order.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => {
                        setActiveTab('orders');
                        setExpandedOrder(order.id);
                      }}
                    >
                      <TableCell className="font-medium text-emerald-700">
                        {order.orderNumber}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(order.createdAt)}
                      </TableCell>
                      <TableCell>{order.items?.length || 0}</TableCell>
                      <TableCell className="font-medium">
                        {formatCurrency(order.totalAmount)}
                      </TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(order.status)} border text-xs`}>
                          {t(`status.${order.status}`, language)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            labelKey: 'client.myOrders',
            icon: <Package className="size-5" />,
            desc: t('client.trackAndManage', language),
            tab: 'orders' as ClientTab,
          },
          {
            labelKey: 'client.wishlist',
            icon: <Heart className="size-5" />,
            desc: `${wishlistCount} ${t('client.itemsSaved', language)}`,
            tab: 'wishlist' as ClientTab,
          },
          {
            labelKey: 'client.addresses',
            icon: <MapPin className="size-5" />,
            desc: `${addresses.length} ${t('client.savedAddresses', language)}`,
            tab: 'addresses' as ClientTab,
          },
        ].map((item) => (
          <Card
            key={item.labelKey}
            className="cursor-pointer hover:shadow-md hover:border-emerald-200 transition-all"
            onClick={() => setActiveTab(item.tab)}
          >
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">{item.icon}</div>
              <div>
                <p className="font-semibold">{t(item.labelKey, language)}</p>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
              <ChevronRight className="size-4 text-muted-foreground ml-auto" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  // ============================================
  // ORDERS TAB
  // ============================================
  const renderOrders = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{t('client.myOrders', language)}</h2>
          <p className="text-muted-foreground">
            {orders.length} {t('client.ordersPlaced', language)}
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={<Package className="size-16" strokeWidth={1} />}
          title={t('client.noOrders', language)}
          description={t('client.noOrdersDesc', language)}
          actionLabel={t('client.startShopping', language)}
          onAction={() => navigate('home')}
        />
      ) : (
        <div className="space-y-4 max-h-[calc(100vh-350px)] overflow-y-auto pr-1">
          {orders.map((order) => (
            <Card key={order.id} className="overflow-hidden">
              {/* Order Header */}
              <div
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors gap-2"
                onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
              >
                <div className="flex items-center gap-4">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                    <Package className="size-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-emerald-700">{order.orderNumber}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Badge className={`${getStatusColor(order.status)} border text-xs`}>
                    {t(`status.${order.status}`, language)}
                  </Badge>
                  <span className="font-semibold">{formatCurrency(order.totalAmount)}</span>
                  <ChevronRight
                    className={`size-4 text-muted-foreground transition-transform ${expandedOrder === order.id ? 'rotate-90' : ''}`}
                  />
                </div>
              </div>

              {/* Expanded Detail */}
              {expandedOrder === order.id && (
                <CardContent className="p-4 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">{t('client.subtotal', language)}</p>
                      <p className="font-medium">{formatCurrency(order.subtotal)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t('client.shippingCost', language)}</p>
                      <p className="font-medium">{formatCurrency(order.shippingCost)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t('client.taxAmount', language)}</p>
                      <p className="font-medium">{formatCurrency(order.taxAmount)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t('client.totalAmount', language)}</p>
                      <p className="font-bold text-emerald-700">
                        {formatCurrency(order.totalAmount)}
                      </p>
                    </div>
                  </div>

                  {order.discountAmount > 0 && (
                    <div className="text-sm bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg inline-flex items-center gap-2">
                      <CheckCircle className="size-4" />
                      {t('client.discountApplied', language)}: -{formatCurrency(order.discountAmount)}
                      {order.coupon && (
                        <span className="font-mono text-xs">({order.coupon.code})</span>
                      )}
                    </div>
                  )}

                  <Separator />

                  {/* Order Items */}
                  <div className="space-y-3">
                    <p className="text-sm font-semibold">
                      {t('client.orderItems', language)} ({order.items?.length || 0})
                    </p>
                    {order.items?.map((item) => {
                      const imgs = item.product ? parseImages(item.product.images) : [];
                      return (
                        <div key={item.id} className="flex items-center gap-3 text-sm">
                          <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden shrink-0">
                            {imgs[0] ? (
                              <img
                                src={imgs[0]}
                                alt={item.productName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package className="size-5 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{item.productName}</p>
                            {item.variantName && (
                              <p className="text-muted-foreground text-xs">{item.variantName}</p>
                            )}
                            {item.seller && (
                              <p className="text-muted-foreground text-xs">
                                {item.seller.shopName}
                              </p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-medium">{formatCurrency(item.unitPrice)}</p>
                            <p className="text-muted-foreground text-xs">x{item.quantity}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Shipping Address */}
                  <Separator />
                  <div className="text-sm">
                    <p className="font-semibold mb-1 flex items-center gap-2">
                      <MapPin className="size-4 text-emerald-600" />{' '}
                      {t('client.shippingAddress', language)}
                    </p>
                    <p className="text-muted-foreground">
                      {(() => {
                        try {
                          return Object.values(JSON.parse(order.shippingAddress)).join(', ');
                        } catch {
                          return order.shippingAddress;
                        }
                      })()}
                    </p>
                  </div>

                  {/* Payment */}
                  {order.payment && (
                    <div className="text-sm">
                      <p className="font-semibold mb-1">{t('client.payment', language)}</p>
                      <div className="flex items-center gap-2">
                        <Badge
                          className={`${getStatusColor(order.payment.status)} border text-xs`}
                        >
                          {t(`status.${order.payment.status}`, language)}
                        </Badge>
                        <span className="text-muted-foreground">{order.payment.method}</span>
                      </div>
                    </div>
                  )}

                  {order.coupon && (
                    <div className="text-sm">
                      <p className="font-semibold mb-1">
                        {t('cart.couponCode', language)}
                      </p>
                      <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">
                        {order.coupon.code}
                      </Badge>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <InvoiceDownload
                      order={{
                        orderNumber: order.orderNumber,
                        date: order.createdAt,
                        customerName: user?.name || '',
                        items: order.items.map(item => ({
                          name: item.productName,
                          variantName: item.variantName,
                          quantity: item.quantity,
                          unitPrice: item.unitPrice,
                          totalPrice: item.totalPrice,
                        })),
                        subtotal: order.subtotal,
                        shippingCost: order.shippingCost,
                        taxAmount: order.taxAmount,
                        discountAmount: order.discountAmount,
                        totalAmount: order.totalAmount,
                        paymentMethod: order.payment ? order.payment.method : '',
                        shippingAddress: order.shippingAddress,
                      }}
                      language={language}
                      size="sm"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                      onClick={() => navigate('order-detail', { id: order.id })}
                    >
                      <Eye className="size-4 mr-1" /> {t('client.viewFullDetails', language)}
                    </Button>
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  // ============================================
  // WISHLIST TAB
  // ============================================
  const renderWishlist = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t('client.wishlist', language)}</h2>
        <p className="text-muted-foreground">
          {wishlist.length} {t('client.itemsSaved', language)}
        </p>
      </div>

      {wishlist.length === 0 ? (
        <EmptyState
          icon={<Heart className="size-16" strokeWidth={1} />}
          title={t('client.noWishlist', language)}
          description={t('client.saveItems', language)}
          actionLabel={t('client.browseProducts', language)}
          onAction={() => navigate('home')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {wishlist.map((item) => {
            const product = item.product;
            const imgs = parseImages(product.images);
            const avgRating = product.reviews?.length
              ? product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length
              : product.rating;

            return (
              <Card key={item.id} className="overflow-hidden group hover:shadow-lg transition-all">
                {/* Image */}
                <div
                  className="relative aspect-square bg-muted overflow-hidden cursor-pointer"
                  onClick={() =>
                    navigate('product', { id: product.id, slug: product.slug })
                  }
                >
                  {imgs[0] ? (
                    <img
                      src={imgs[0]}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ShoppingBag className="size-12 text-muted-foreground/30" />
                    </div>
                  )}
                  {!product.isActive && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <Badge variant="destructive">{t('client.unavailable', language)}</Badge>
                    </div>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 bg-white/80 hover:bg-white rounded-full size-8"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeWishlistItem(product.id);
                    }}
                  >
                    <Heart className="size-4 fill-red-500 text-red-500" />
                  </Button>
                </div>

                {/* Info */}
                <CardContent className="p-4">
                  <h3
                    className="font-semibold text-sm line-clamp-2 cursor-pointer hover:text-emerald-600 transition-colors"
                    onClick={() =>
                      navigate('product', { id: product.id, slug: product.slug })
                    }
                  >
                    {product.name}
                  </h3>
                  {product.seller && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {product.seller.shopName}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="font-bold text-emerald-700">
                      {formatCurrency(product.price)}
                    </span>
                    {product.comparePrice && product.comparePrice > product.price && (
                      <span className="text-sm text-muted-foreground line-through">
                        {formatCurrency(product.comparePrice)}
                      </span>
                    )}
                  </div>
                  {avgRating > 0 && (
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      ★ {avgRating.toFixed(1)} ({product.reviewCount})
                    </div>
                  )}
                  <div className="flex gap-2 mt-3">
                    <Button
                      size="sm"
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() =>
                        navigate('product', { id: product.id, slug: product.slug })
                      }
                    >
                      {t('client.viewProduct', language)}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-600 border-red-200 hover:bg-red-50"
                      onClick={() => removeWishlistItem(product.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );

  // ============================================
  // ADDRESSES TAB
  // ============================================
  const renderAddresses = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{t('client.addresses', language)}</h2>
          <p className="text-muted-foreground">
            {addresses.length} {t('client.savedAddresses', language)}
          </p>
        </div>
        <Button className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={openAddAddress}>
          <Plus className="size-4 mr-2" /> {t('client.addAddress', language)}
        </Button>
      </div>

      {addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="size-16" strokeWidth={1} />}
          title={t('client.noAddresses', language)}
          description={t('client.addAddressForCheckout', language)}
          actionLabel={t('client.addAddress', language)}
          onAction={openAddAddress}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <Card
              key={addr.id}
              className={`relative ${addr.isDefault ? 'border-emerald-300 ring-1 ring-emerald-200' : ''}`}
            >
              {addr.isDefault && (
                <div className="absolute top-3 right-3">
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-xs">
                    {t('client.defaultAddress', language)}
                  </Badge>
                </div>
              )}
              <CardContent className="p-5">
                {addr.label && (
                  <p className="font-semibold text-emerald-700 mb-1">{addr.label}</p>
                )}
                <p className="font-medium">
                  {addr.firstName} {addr.lastName}
                </p>
                <p className="text-sm text-muted-foreground mt-1">{addr.street}</p>
                <p className="text-sm text-muted-foreground">
                  {addr.city}
                  {addr.state ? `, ${addr.state}` : ''} {addr.zipCode}
                </p>
                <p className="text-sm text-muted-foreground">{addr.country}</p>
                {addr.phone && (
                  <p className="text-sm text-muted-foreground mt-1">{addr.phone}</p>
                )}
                <div className="flex gap-2 mt-4">
                  <Button variant="outline" size="sm" onClick={() => openEditAddress(addr)}>
                    <Pencil className="size-3 mr-1" /> {t('client.editAddress', language)}
                  </Button>
                  {!addr.isDefault && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-600 border-red-200 hover:bg-red-50"
                      onClick={() => setDeleteConfirm({ open: true, addressId: addr.id })}
                    >
                      <Trash2 className="size-3 mr-1" /> {t('client.deleteAddress', language)}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Address Form Dialog */}
      <Dialog open={addressDialogOpen} onOpenChange={setAddressDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAddress
                ? t('client.editAddressTitle', language)
                : t('client.addNewAddress', language)}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>{t('client.labelField', language)}</Label>
              <Input
                value={addressForm.label}
                onChange={(e) => setAddressForm((f) => ({ ...f, label: e.target.value }))}
                placeholder="Maison"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t('client.firstNameField', language)} *</Label>
                <Input
                  value={addressForm.firstName}
                  onChange={(e) => setAddressForm((f) => ({ ...f, firstName: e.target.value }))}
                />
              </div>
              <div>
                <Label>{t('client.lastNameField', language)} *</Label>
                <Input
                  value={addressForm.lastName}
                  onChange={(e) => setAddressForm((f) => ({ ...f, lastName: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <Label>{t('client.phoneField', language)}</Label>
              <Input
                value={addressForm.phone}
                onChange={(e) => setAddressForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+33 6 12 34 56 78"
              />
            </div>
            <div>
              <Label>{t('client.streetField', language)} *</Label>
              <Input
                value={addressForm.street}
                onChange={(e) => setAddressForm((f) => ({ ...f, street: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t('client.cityField', language)} *</Label>
                <Input
                  value={addressForm.city}
                  onChange={(e) => setAddressForm((f) => ({ ...f, city: e.target.value }))}
                />
              </div>
              <div>
                <Label>{t('client.stateField', language)}</Label>
                <Input
                  value={addressForm.state}
                  onChange={(e) => setAddressForm((f) => ({ ...f, state: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t('client.zipCodeField', language)} *</Label>
                <Input
                  value={addressForm.zipCode}
                  onChange={(e) => setAddressForm((f) => ({ ...f, zipCode: e.target.value }))}
                />
              </div>
              <div>
                <Label>{t('client.countryField', language)}</Label>
                <Select
                  value={addressForm.country}
                  onValueChange={(v) => setAddressForm((f) => ({ ...f, country: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="France">France</SelectItem>
                    <SelectItem value="United States">United States</SelectItem>
                    <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                    <SelectItem value="Germany">Allemagne</SelectItem>
                    <SelectItem value="Spain">Espagne</SelectItem>
                    <SelectItem value="Italy">Italie</SelectItem>
                    <SelectItem value="Canada">Canada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isDefault"
                checked={addressForm.isDefault}
                onChange={(e) => setAddressForm((f) => ({ ...f, isDefault: e.target.checked }))}
                className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              <Label htmlFor="isDefault" className="cursor-pointer">
                {t('client.setDefault', language)}
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddressDialogOpen(false)}>
              {t('common.cancel', language)}
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={saveAddress}
              disabled={savingAddress}
            >
              {savingAddress ? <Loader2 className="size-4 mr-2 animate-spin" /> : null}
              {editingAddress
                ? t('client.saveChanges', language)
                : t('client.addAddress', language)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  // ============================================
  // PROFILE TAB
  // ============================================
  const renderProfile = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">{t('client.myProfile', language)}</h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <Card className="lg:col-span-1">
          <CardContent className="p-6 flex flex-col items-center text-center">
            <Avatar className="size-24 mb-4">
              {user?.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
              <AvatarFallback className="bg-emerald-100 text-emerald-700 text-2xl font-bold">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <h3 className="text-lg font-bold">{user?.name}</h3>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            <Badge className="mt-2 bg-emerald-100 text-emerald-700 border-emerald-200">
              {user?.role || 'CLIENT'}
            </Badge>
            <div className="w-full mt-4 space-y-2">
              <Badge
                className={`w-full justify-center ${user?.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}
              >
                {user?.isActive ? t('common.active', language) : t('common.inactive', language)}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Profile Details */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('client.accountDetails', language)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>{t('client.fullNameField', language)}</Label>
                <Input value={user?.name || ''} disabled className="bg-muted" />
              </div>
              <div>
                <Label>{t('client.emailField', language)}</Label>
                <Input value={user?.email || ''} disabled className="bg-muted" />
              </div>
              <div>
                <Label>{t('client.roleField', language)}</Label>
                <Input value={user?.role || 'CLIENT'} disabled className="bg-muted" />
              </div>
              <div>
                <Label>{t('client.accountStatusField', language)}</Label>
                <Input
                  value={user?.isActive ? t('common.active', language) : t('common.inactive', language)}
                  disabled
                  className="bg-muted"
                />
              </div>
            </div>

            <Separator className="my-6" />

            <CardTitle className="text-base">{t('client.changePassword', language)}</CardTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>{t('client.currentPassword', language)}</Label>
                <Input
                  type="password"
                  placeholder={t('client.passwordPlaceholder', language)}
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))
                  }
                />
              </div>
              <div />
              <div>
                <Label>{t('client.newPassword', language)}</Label>
                <Input
                  type="password"
                  placeholder={t('client.passwordPlaceholder', language)}
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))
                  }
                />
              </div>
              <div>
                <Label>{t('client.confirmNewPassword', language)}</Label>
                <Input
                  type="password"
                  placeholder={t('client.confirmPasswordPlaceholder', language)}
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
                {t('client.updatePassword', language)}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // ============================================
  // MAIN LAYOUT
  // ============================================
  return (
    <div className="flex min-h-[calc(100vh-200px)]">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-background border-r transform transition-transform duration-200 lg:transform-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* User Info */}
          <div className="p-4 border-b">
            <div className="flex items-center gap-3">
              <Avatar className="size-10">
                {user?.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                <AvatarFallback className="bg-emerald-100 text-emerald-700 text-sm font-bold">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{user?.name}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex-1 p-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => {
                  setActiveTab(item.key);
                  setSidebarOpen(false);
                }}
                className={`flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === item.key
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                }`}
              >
                {item.icon}
                <span>{t(item.labelKey, language)}</span>
                {activeTab === item.key && <ChevronRight className="ml-auto size-4" />}
              </button>
            ))}
          </div>

          {/* Logout */}
          <div className="p-3 border-t">
            <Button
              variant="ghost"
              className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={logout}
            >
              <LogOut className="size-4 mr-3" />
              {t('nav.signOut', language)}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Mobile Header */}
        <div className="flex items-center gap-3 p-4 border-b lg:hidden">
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
            <Menu className="size-5" />
          </Button>
          <h1 className="font-semibold">{t('client.dashboard', language)}</h1>
        </div>

        <div className="p-4 lg:p-6">{renderContent()}</div>
      </main>

      {/* Delete Address Confirmation Dialog */}
      <ConfirmDialog
        open={deleteConfirm.open}
        onOpenChange={(open) => setDeleteConfirm((prev) => ({ ...prev, open }))}
        title={t('confirm.deleteAddress', language)}
        message={t('confirm.deleteAddressMsg', language)}
        confirmLabel={t('client.deleteAddress', language)}
        cancelLabel={t('common.cancel', language)}
        onConfirm={() => deleteAddress(deleteConfirm.addressId)}
        variant="danger"
      />
    </div>
  );
}
