'use client';
import { getAuthToken, setAuthToken } from '@/lib/auth-storage';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import EmptyState from '@/components/shared/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { toast } from 'sonner';
import {
  LayoutDashboard,
  Users,
  Store,
  ShoppingBag,
  Package,
  ChevronRight,
  ChevronLeft,
  Menu,
  X,
  DollarSign,
  TrendingUp,
  Shield,
  CheckCircle,
  XCircle,
  Loader2,
  BarChart3,
  Activity,
  Eye,
  Star,
  Tag,
  Pencil,
  Bell,
  AlertTriangle,
  UserCheck,
  Trash2,
  Power,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

// ============================================
// TYPES
// ============================================
type AdminTab = 'overview' | 'users' | 'sellers' | 'orders' | 'products' | 'notifications';

interface AdminStats {
  totalUsers: number;
  totalSellers: number;
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  pendingSellers: number;
  ordersByStatus: Record<string, number>;
  recentOrders: AdminOrder[];
  recentUsers: AdminUser[];
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  user?: { id: string; name: string; email: string };
  items?: { id: string; productName: string; quantity: number; totalPrice: number }[];
  payment?: { status: string; method: string };
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  image?: string;
  isActive: boolean;
  createdAt: string;
  _count?: { orders: number; reviews: number; seller: number };
}

interface AdminSeller {
  id: string;
  shopName: string;
  shopSlug: string;
  shopLogo?: string;
  shopDescription?: string;
  commission: number;
  isApproved: boolean;
  isFeatured: boolean;
  rating: number;
  totalSales: number;
  createdAt: string;
  user?: { id: string; name: string; email: string; image?: string; isActive: boolean };
  _count?: { products: number };
}

interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  images: string;
  isActive: boolean;
  rating: number;
  reviewCount: number;
  createdAt: string;
  category?: { id: string; name: string; slug: string };
  seller?: { id: string; shopName: string };
}

// ============================================
// HELPERS
// ============================================
function formatCurrency(amount: number, lang: 'fr' | 'en') {
  const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
}

function formatDate(dateStr: string, lang: 'fr' | 'en') {
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
  return new Date(dateStr).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getStatusColor(status: string) {
  switch (status) {
    case 'PENDING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'CONFIRMED': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'PROCESSING': return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'SHIPPED': return 'bg-teal-100 text-teal-800 border-teal-200';
    case 'DELIVERED': return 'bg-green-100 text-green-800 border-green-200';
    case 'CANCELLED': return 'bg-red-100 text-red-800 border-red-200';
    case 'REFUNDED': return 'bg-orange-100 text-orange-800 border-orange-200';
    default: return 'bg-gray-100 text-slate-800 border-gray-200';
  }
}

function getRoleColor(role: string) {
  switch (role) {
    case 'ADMIN': return 'bg-red-100 text-red-800 border-red-200';
    case 'SELLER': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'CLIENT': return 'bg-blue-100 text-blue-700 border-blue-200';
    default: return 'bg-gray-100 text-slate-800 border-gray-200';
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

const PIE_COLORS = ['#059669', '#0d9488', '#8b5cf6', '#f59e0b', '#ef4444', '#6b7280', '#f97316'];

// ============================================
// NAV ITEM
// ============================================
function NavItem({
  icon,
  label,
  active,
  onClick,
  badge,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
        active
          ? 'bg-blue-50 text-blue-700 border border-blue-200'
          : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
      }`}
    >
      {icon}
      <span>{label}</span>
      {badge != null && badge > 0 && (
        <Badge className="ml-auto bg-blue-100 text-blue-700 border-blue-200 text-xs px-1.5">{badge}</Badge>
      )}
      {active && !badge && <ChevronRight className="ml-auto size-4" />}
    </button>
  );
}

// ============================================
// STAT CARD
// ============================================
function StatCard({
  icon,
  label,
  value,
  subtitle,
  color = 'blue',
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subtitle?: string;
  color?: string;
}) {
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    teal: 'bg-teal-50 text-teal-600',
    purple: 'bg-purple-50 text-purple-600',
    orange: 'bg-orange-50 text-orange-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-center gap-4">
          <div className={`p-2.5 rounded-xl ${colorMap[color] || colorMap.blue}`}>
            {icon}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground truncate">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================
export default function AdminDashboard() {
  const { navigate, language, user, notifications, loadNotifications } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Data states
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [sellers, setSellers] = useState<AdminSeller[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [userActionLoading, setUserActionLoading] = useState<string | null>(null);

  // Confirm dialog state for deactivate/delete actions on users & sellers
  type ConfirmActionType = 'deactivate-user' | 'delete-user' | 'deactivate-seller' | 'delete-seller';
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    type: ConfirmActionType | null;
    targetId: string;
    targetName: string;
  }>({ open: false, type: null, targetId: '', targetName: '' });

  // Product detail dialog
  const [productDetailDialogOpen, setProductDetailDialogOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<AdminProduct | null>(null);
  const [detailImageIndex, setDetailImageIndex] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Helper to get auth headers
  const getAuthHeaders = useCallback((contentType = false) => {
    const token = getAuthToken();
    const headers: Record<string, string> = {};
    if (token) headers['x-auth-token'] = token;
    if (contentType) headers['Content-Type'] = 'application/json';
    return headers;
  }, []);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/stats', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) setStats(data.data);
    } catch { /* silent */ }
  }, [getAuthHeaders]);

  // Fetch users
  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/users', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) setUsers(data.data?.users || []);
    } catch { /* silent */ }
  }, [getAuthHeaders]);

  // Fetch sellers
  const fetchSellers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/sellers', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) setSellers(data.data || []);
    } catch { /* silent */ }
  }, [getAuthHeaders]);

  // Fetch orders
  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/orders', {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) setOrders(data.data?.orders || []);
    } catch { /* silent */ }
  }, [getAuthHeaders]);

  // Fetch all products
  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/products?limit=50&includeInactive=true', { credentials: 'include', headers: authHeaders });
      const data = await res.json();
      if (data.success) setProducts(data.data?.products || data.data || []);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      const authHeaders = getAuthHeaders();
      const [statsRes, usersRes, sellersRes, ordersRes, productsRes] = await Promise.all([
        fetch('/api/admin/stats', { credentials: 'include', headers: authHeaders }),
        fetch('/api/admin/users', { credentials: 'include', headers: authHeaders }),
        fetch('/api/admin/sellers', { credentials: 'include', headers: authHeaders }),
        fetch('/api/admin/orders', { credentials: 'include', headers: authHeaders }),
        fetch('/api/products?limit=50&includeInactive=true', { credentials: 'include', headers: authHeaders }),
      ]);
      if (cancelled) return;
      try {
        const statsData = await statsRes.json();
        if (statsData.success) setStats(statsData.data);
      } catch { /* silent */ }
      try {
        const usersData = await usersRes.json();
        if (usersData.success) setUsers(usersData.data?.users || []);
      } catch { /* silent */ }
      try {
        const sellersData = await sellersRes.json();
        if (sellersData.success) setSellers(sellersData.data || []);
      } catch { /* silent */ }
      try {
        const ordersData = await ordersRes.json();
        if (ordersData.success) setOrders(ordersData.data?.orders || []);
      } catch { /* silent */ }
      try {
        const productsData = await productsRes.json();
        if (productsData.success) setProducts(productsData.data?.products || productsData.data || []);
      } catch { /* silent */ }
      setLoading(false);
    }
    loadAll();
    return () => { cancelled = true; };
  }, [getAuthHeaders]);

  // Seller approval
  const approveSeller = async (sellerId: string, approved: boolean) => {
    setActionLoading(sellerId);
    try {
      const res = await fetch(`/api/admin/sellers/${sellerId}/approve`, {
        method: 'PUT',
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify({ approved }),
      });
      if (res.ok) {
        fetchSellers();
        fetchStats();
        toast.success(approved ? t('toast.sellerApproved', language) : t('toast.sellerRejected', language));
      } else {
        toast.error(t('common.error', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
    setActionLoading(null);
  };

  // Order status update
  const updateOrderStatus = async (orderId: string, status: string) => {
    setActionLoading(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        fetchOrders();
        fetchStats();
        toast.success(t('toast.statusUpdated', language));
      } else {
        toast.error(t('common.error', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
    setActionLoading(null);
  };

  // ============================================
  // USER/SELLER ACTIVATE/DEACTIVATE/DELETE
  // ============================================
  const toggleUserActive = async (userId: string, currentActive: boolean) => {
    setUserActionLoading(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify({ isActive: !currentActive }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        fetchUsers();
        fetchStats();
        toast.success(
          !currentActive
            ? (language === 'fr' ? 'Utilisateur activé' : 'User activated')
            : (language === 'fr' ? 'Utilisateur désactivé' : 'User deactivated')
        );
      } else {
        toast.error(data?.error || data?.message || t('common.error', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
    setUserActionLoading(null);
  };

  const deleteUser = async (userId: string) => {
    setUserActionLoading(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        fetchUsers();
        fetchStats();
        toast.success(language === 'fr' ? 'Utilisateur supprimé' : 'User deleted');
      } else {
        toast.error(data?.error || data?.message || t('common.error', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
    setUserActionLoading(null);
  };

  const toggleSellerActive = async (sellerId: string, currentActive: boolean) => {
    setUserActionLoading(sellerId);
    try {
      const res = await fetch(`/api/admin/sellers/${sellerId}`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify({ isActive: !currentActive }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        fetchSellers();
        fetchStats();
        toast.success(
          !currentActive
            ? (language === 'fr' ? 'Boutique activée' : 'Seller activated')
            : (language === 'fr' ? 'Boutique désactivée' : 'Seller deactivated')
        );
      } else {
        toast.error(data?.error || data?.message || t('common.error', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
    setUserActionLoading(null);
  };

  const deleteSeller = async (sellerId: string) => {
    setUserActionLoading(sellerId);
    try {
      const res = await fetch(`/api/admin/sellers/${sellerId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        fetchSellers();
        fetchStats();
        toast.success(language === 'fr' ? 'Boutique supprimée (le compte utilisateur redevient client)' : 'Seller deleted (user account is now a client)');
      } else {
        toast.error(data?.error || data?.message || t('common.error', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
    setUserActionLoading(null);
  };

  // Dispatch the right action when the confirm dialog is confirmed
  const handleConfirmAction = () => {
    const { type, targetId } = confirmDialog;
    if (!type || !targetId) return;
    switch (type) {
      case 'deactivate-user': {
        const u = users.find((x) => x.id === targetId);
        if (u) toggleUserActive(targetId, u.isActive);
        break;
      }
      case 'delete-user':
        deleteUser(targetId);
        break;
      case 'deactivate-seller': {
        const s = sellers.find((x) => x.id === targetId);
        if (s) toggleSellerActive(targetId, !!s.user?.isActive);
        break;
      }
      case 'delete-seller':
        deleteSeller(targetId);
        break;
    }
  };

  // Compute ConfirmDialog text based on current type & language
  const confirmDialogConfig = (() => {
    const isFR = language === 'fr';
    const name = confirmDialog.targetName;
    switch (confirmDialog.type) {
      case 'deactivate-user':
        return {
          title: isFR ? 'Désactiver l\'utilisateur' : 'Deactivate user',
          message: isFR
            ? `Êtes-vous sûr de vouloir désactiver ${name} ? Il ne pourra plus se connecter.`
            : `Are you sure you want to deactivate ${name}? They will no longer be able to log in.`,
          confirmLabel: isFR ? 'Désactiver' : 'Deactivate',
          cancelLabel: isFR ? 'Annuler' : 'Cancel',
          variant: 'warning' as const,
        };
      case 'delete-user':
        return {
          title: isFR ? 'Supprimer l\'utilisateur' : 'Delete user',
          message: isFR
            ? `Êtes-vous sûr de vouloir supprimer ${name} ? Cette action est irréversible.`
            : `Are you sure you want to delete ${name}? This action is irreversible.`,
          confirmLabel: isFR ? 'Supprimer' : 'Delete',
          cancelLabel: isFR ? 'Annuler' : 'Cancel',
          variant: 'danger' as const,
        };
      case 'deactivate-seller':
        return {
          title: isFR ? 'Désactiver la boutique' : 'Deactivate seller',
          message: isFR
            ? `Êtes-vous sûr de vouloir désactiver la boutique « ${name} » ? Le vendeur ne pourra plus se connecter.`
            : `Are you sure you want to deactivate the shop "${name}"? The seller will no longer be able to log in.`,
          confirmLabel: isFR ? 'Désactiver' : 'Deactivate',
          cancelLabel: isFR ? 'Annuler' : 'Cancel',
          variant: 'warning' as const,
        };
      case 'delete-seller':
        return {
          title: isFR ? 'Supprimer la boutique' : 'Delete seller',
          message: isFR
            ? `Êtes-vous sûr de vouloir supprimer la boutique « ${name} » ? Le compte utilisateur redeviendra client. Cette action est irréversible.`
            : `Are you sure you want to delete the shop "${name}"? The user account will become a client. This action is irreversible.`,
          confirmLabel: isFR ? 'Supprimer' : 'Delete',
          cancelLabel: isFR ? 'Annuler' : 'Cancel',
          variant: 'danger' as const,
        };
      default:
        return {
          title: '',
          message: '',
          confirmLabel: '',
          cancelLabel: '',
          variant: 'danger' as const,
        };
    }
  })();

  // Chart data for orders by status — translate status names
  const ordersByStatusData = stats?.ordersByStatus
    ? Object.entries(stats.ordersByStatus).map(([status, count]) => ({
        name: t(`status.${status}`, language),
        value: count as number,
      }))
    : [];

  // Revenue bar chart data from recent orders (by date)
  const revenueByDateData = (() => {
    if (!orders.length) return [];
    const grouped: Record<string, number> = {};
    orders.forEach((order) => {
      const date = formatDate(order.createdAt, language);
      grouped[date] = (grouped[date] || 0) + order.totalAmount;
    });
    return Object.entries(grouped)
      .map(([date, revenue]) => ({ date, revenue }))
      .slice(-10);
  })();

  // Currency formatter bound to current language
  const fc = (amount: number) => formatCurrency(amount, language);
  // Date formatter bound to current language
  const fd = (dateStr: string) => formatDate(dateStr, language);

  // Nav items
  const navItems: { key: AdminTab; icon: React.ReactNode; label: string; badge?: number }[] = [
    { key: 'overview', icon: <LayoutDashboard className="size-4" />, label: t('admin.overview', language) },
    { key: 'users', icon: <Users className="size-4" />, label: t('admin.users', language), badge: stats?.totalUsers },
    { key: 'sellers', icon: <Store className="size-4" />, label: t('admin.sellers', language), badge: stats?.pendingSellers },
    { key: 'orders', icon: <ShoppingBag className="size-4" />, label: t('admin.orders', language), badge: stats?.totalOrders },
    { key: 'products', icon: <Package className="size-4" />, label: t('admin.products', language), badge: stats?.totalProducts },
    { key: 'notifications', icon: <Bell className="size-4" />, label: t('notif.title', language) },
  ];

  // ============================================
  // RENDER CONTENT
  // ============================================
  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-32">
          <Loader2 className="size-8 animate-spin text-blue-600" />
        </div>
      );
    }

    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'users':
        return renderUsers();
      case 'sellers':
        return renderSellers();
      case 'orders':
        return renderOrders();
      case 'products':
        return renderProducts();
      case 'notifications':
        return renderNotifications();
    }
  };

  // ============================================
  // OVERVIEW
  // ============================================
  const renderOverview = () => (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">
          <Shield className="size-7 inline-block text-blue-600 mr-2 -mt-1" />
          {t('admin.dashboard', language)}
        </h2>
        <p className="text-muted-foreground mt-1">{t('admin.platformOverview', language)}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={<Users className="size-5" />} label={t('admin.totalUsers', language)} value={stats?.totalUsers || 0} color="blue" />
        <StatCard icon={<Store className="size-5" />} label={t('admin.totalSellers', language)} value={stats?.totalSellers || 0} subtitle={`${stats?.pendingSellers || 0} ${t('admin.pendingCount', language)}`} color="teal" />
        <StatCard icon={<Package className="size-5" />} label={t('admin.totalProducts', language)} value={stats?.totalProducts || 0} color="purple" />
        <StatCard icon={<ShoppingBag className="size-5" />} label={t('admin.totalOrders', language)} value={stats?.totalOrders || 0} color="orange" />
        <StatCard icon={<DollarSign className="size-5" />} label={t('admin.totalRevenue', language)} value={fc(stats?.totalRevenue || 0)} color="green" />
        <StatCard icon={<TrendingUp className="size-5" />} label={t('admin.commissionEarned', language)} value={fc((stats?.totalRevenue || 0) * 0.1)} subtitle={t('admin.averageCommission', language)} color="yellow" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="size-5 text-blue-600" /> {t('admin.revenueRecent', language)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {revenueByDateData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground">{t('admin.noDataAvailable', language)}</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueByDateData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => language === 'fr' ? `${v} Ar` : `${v} MGA`} />
                    <Tooltip formatter={(value: number) => fc(value)} />
                    <Bar dataKey="revenue" fill="#059669" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Orders by Status Pie */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="size-5 text-blue-600" /> {t('admin.ordersByStatus', language)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {ordersByStatusData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground">{t('admin.noDataAvailable', language)}</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={ordersByStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {ordersByStatusData.map((_entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{t('admin.recentOrders', language)}</CardTitle>
              <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700" onClick={() => setActiveTab('orders')}>
                {t('home.viewAll', language)} <ChevronRight className="size-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!stats?.recentOrders?.length ? (
              <p className="text-muted-foreground text-sm text-center py-8">{t('admin.noOrdersYet', language)}</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {stats.recentOrders.slice(0, 5).map((order) => (
                  <div key={order.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                      <ShoppingBag className="size-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{order.user?.name || t('admin.unknown', language)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">{fc(order.totalAmount)}</p>
                      <Badge className={`${getStatusColor(order.status)} border text-xs`}>{t(`status.${order.status}`, language)}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Users */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{t('admin.recentUsers', language)}</CardTitle>
              <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700" onClick={() => setActiveTab('users')}>
                {t('home.viewAll', language)} <ChevronRight className="size-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!stats?.recentUsers?.length ? (
              <p className="text-muted-foreground text-sm text-center py-8">{t('admin.noUsersYet', language)}</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {stats.recentUsers.map((u) => (
                  <div key={u.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="size-9 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 font-semibold text-sm">
                      {u.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{u.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge className={`${getRoleColor(u.role)} border text-xs`}>{u.role}</Badge>
                      <span className="text-xs text-muted-foreground">{fd(u.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // ============================================
  // USERS
  // ============================================
  const renderUsers = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t('admin.users', language)}</h2>
        <p className="text-muted-foreground">{users.length} {t('admin.registeredUsers', language)}</p>
      </div>

      {users.length === 0 ? (
        <EmptyState icon={<Users className="size-16" strokeWidth={1} />} title={t('admin.noUsersFound', language)} description={t('admin.usersAppearHere', language)} />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('admin.name', language)}</TableHead>
                    <TableHead>{t('admin.email', language)}</TableHead>
                    <TableHead>{t('admin.role', language)}</TableHead>
                    <TableHead>{t('admin.status', language)}</TableHead>
                    <TableHead>{t('admin.joined', language)}</TableHead>
                    <TableHead>{t('admin.orders', language)}</TableHead>
                    <TableHead className="text-right">{language === 'fr' ? 'Actions' : 'Actions'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 font-semibold text-sm shrink-0">
                            {u.name?.charAt(0)?.toUpperCase() || 'U'}
                          </div>
                          <span className="font-medium text-sm">{u.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">{u.email}</TableCell>
                      <TableCell>
                        <Badge className={`${getRoleColor(u.role)} border text-xs`}>{u.role}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={`${u.isActive ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-red-100 text-red-700 border-red-200'} border text-xs`}>
                          {u.isActive ? t('common.active', language) : t('common.inactive', language)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">{fd(u.createdAt)}</TableCell>
                      <TableCell className="text-sm">{u._count?.orders || 0}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 justify-end">
                          {u.isActive ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 border-red-200 hover:bg-red-50 h-8 px-2"
                              disabled={userActionLoading === u.id || u.id === user?.id}
                              onClick={() => setConfirmDialog({ open: true, type: 'deactivate-user', targetId: u.id, targetName: u.name })}
                              title={u.id === user?.id ? (language === 'fr' ? 'Vous ne pouvez pas vous désactiver' : 'You cannot deactivate yourself') : (language === 'fr' ? 'Désactiver' : 'Deactivate')}
                            >
                              {userActionLoading === u.id ? <Loader2 className="size-4 animate-spin" /> : <Power className="size-4" />}
                              <span className="hidden md:inline ml-1">{language === 'fr' ? 'Désactiver' : 'Deactivate'}</span>
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              className="bg-blue-600 hover:bg-blue-700 text-white h-8 px-2"
                              disabled={userActionLoading === u.id || u.id === user?.id}
                              onClick={() => toggleUserActive(u.id, false)}
                              title={language === 'fr' ? 'Activer' : 'Activate'}
                            >
                              {userActionLoading === u.id ? <Loader2 className="size-4 animate-spin" /> : <UserCheck className="size-4" />}
                              <span className="hidden md:inline ml-1">{language === 'fr' ? 'Activer' : 'Activate'}</span>
                            </Button>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-red-600 hover:bg-red-50 h-8 w-8"
                            disabled={userActionLoading === u.id || u.id === user?.id}
                            onClick={() => setConfirmDialog({ open: true, type: 'delete-user', targetId: u.id, targetName: u.name })}
                            title={u.id === user?.id ? (language === 'fr' ? 'Vous ne pouvez pas vous supprimer' : 'You cannot delete yourself') : (language === 'fr' ? 'Supprimer' : 'Delete')}
                          >
                            {userActionLoading === u.id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  // ============================================
  // SELLERS
  // ============================================
  const renderSellers = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t('admin.sellers', language)}</h2>
        <p className="text-muted-foreground">{sellers.length} {t('admin.registeredSellers', language)}</p>
      </div>

      {sellers.length === 0 ? (
        <EmptyState icon={<Store className="size-16" strokeWidth={1} />} title={t('admin.noSellersFound', language)} description={t('admin.sellersAppearHere', language)} />
      ) : (
        <div className="space-y-4">
          {sellers.map((seller) => (
            <Card key={seller.id} className={`overflow-hidden ${!seller.isApproved ? 'border-yellow-200' : ''}`}>
              <CardContent className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Shop Info */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="size-12 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                      {seller.shopLogo ? (
                        <img src={seller.shopLogo} alt={seller.shopName} className="size-10 rounded-lg object-cover" />
                      ) : (
                        <Store className="size-6 text-blue-600" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold truncate">{seller.shopName}</p>
                        {seller.isFeatured && (
                          <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 text-xs">{t('admin.featured', language)}</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {t('admin.owner', language)}: {seller.user?.name || t('admin.unknown', language)} ({seller.user?.email || '—'})
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                        <span>{t('admin.products', language)}: {seller._count?.products || 0}</span>
                        <span>{t('admin.rating', language)}: ★ {seller.rating?.toFixed(1)}</span>
                        <span>{t('seller.sales', language)}: {seller.totalSales}</span>
                        <span>{t('admin.commissionEarned', language).split(' ')[0]}: {seller.commission}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Status & Actions */}
                  <div className="flex items-center gap-3 shrink-0 flex-wrap">
                    <Badge className={`${seller.isApproved ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-yellow-100 text-yellow-700 border-yellow-200'} border text-xs`}>
                      {seller.isApproved ? t('common.approved', language) : t('common.pending', language)}
                    </Badge>

                    {!seller.isApproved && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                          disabled={actionLoading === seller.id}
                          onClick={() => approveSeller(seller.id, true)}
                        >
                          {actionLoading === seller.id ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle className="size-4 mr-1" />}
                          {t('admin.approve', language)}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-200 hover:bg-red-50"
                          disabled={actionLoading === seller.id}
                          onClick={() => approveSeller(seller.id, false)}
                        >
                          <XCircle className="size-4 mr-1" />
                          {t('admin.reject', language)}
                        </Button>
                      </div>
                    )}

                    {seller.isApproved && seller.user && !seller.user.isActive && (
                      <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">{t('admin.userInactive', language)}</Badge>
                    )}

                    {/* Activate / Deactivate + Delete — shown for ALL sellers */}
                    <div className="flex items-center gap-2 ml-auto sm:ml-0">
                      {seller.user?.isActive ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-200 hover:bg-red-50 h-8"
                          disabled={userActionLoading === seller.id || seller.user?.id === user?.id}
                          onClick={() => setConfirmDialog({ open: true, type: 'deactivate-seller', targetId: seller.id, targetName: seller.shopName })}
                          title={seller.user?.id === user?.id ? (language === 'fr' ? 'Vous ne pouvez pas vous désactiver' : 'You cannot deactivate yourself') : (language === 'fr' ? 'Désactiver la boutique' : 'Deactivate seller')}
                        >
                          {userActionLoading === seller.id ? <Loader2 className="size-4 animate-spin" /> : <Power className="size-4" />}
                          <span className="ml-1">{language === 'fr' ? 'Désactiver' : 'Deactivate'}</span>
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white h-8"
                          disabled={userActionLoading === seller.id || seller.user?.id === user?.id}
                          onClick={() => toggleSellerActive(seller.id, false)}
                          title={language === 'fr' ? 'Activer la boutique' : 'Activate seller'}
                        >
                          {userActionLoading === seller.id ? <Loader2 className="size-4 animate-spin" /> : <UserCheck className="size-4" />}
                          <span className="ml-1">{language === 'fr' ? 'Activer' : 'Activate'}</span>
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50 h-8 w-8"
                        disabled={userActionLoading === seller.id || seller.user?.id === user?.id}
                        onClick={() => setConfirmDialog({ open: true, type: 'delete-seller', targetId: seller.id, targetName: seller.shopName })}
                        title={seller.user?.id === user?.id ? (language === 'fr' ? 'Vous ne pouvez pas vous supprimer' : 'You cannot delete yourself') : (language === 'fr' ? 'Supprimer la boutique' : 'Delete seller')}
                      >
                        {userActionLoading === seller.id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  // ============================================
  // ORDERS
  // ============================================
  const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'];

  const renderOrders = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t('admin.allOrders', language)}</h2>
        <p className="text-muted-foreground">{orders.length} {t('admin.ordersTotal', language)}</p>
      </div>

      {orders.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="size-16" strokeWidth={1} />} title={t('admin.noOrdersFound', language)} description={t('admin.ordersAppearHere', language)} />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('admin.order', language)}</TableHead>
                    <TableHead>{t('admin.customer', language)}</TableHead>
                    <TableHead>{t('admin.items', language)}</TableHead>
                    <TableHead>{t('admin.total', language)}</TableHead>
                    <TableHead>{t('admin.payment', language)}</TableHead>
                    <TableHead>{t('admin.status', language)}</TableHead>
                    <TableHead>{t('admin.update', language)}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm text-blue-700">{order.orderNumber}</p>
                          <p className="text-xs text-muted-foreground">{fd(order.createdAt)}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">{order.user?.name || t('admin.unknown', language)}</p>
                        <p className="text-xs text-muted-foreground">{order.user?.email || '—'}</p>
                      </TableCell>
                      <TableCell className="text-sm">{order.items?.length || 0}</TableCell>
                      <TableCell className="font-medium text-sm">{fc(order.totalAmount)}</TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(order.payment?.status || 'PENDING')} border text-xs`}>
                          {t(`status.${order.payment?.status || 'PENDING'}`, language)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(order.status)} border text-xs`}>
                          {t(`status.${order.status}`, language)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={order.status}
                          onValueChange={(value) => updateOrderStatus(order.id, value)}
                          disabled={actionLoading === order.id}
                        >
                          <SelectTrigger className="w-36 h-8 text-xs">
                            {actionLoading === order.id ? <Loader2 className="size-4 animate-spin" /> : <SelectValue />}
                          </SelectTrigger>
                          <SelectContent>
                            {ORDER_STATUSES.map((s) => (
                              <SelectItem key={s} value={s}>{t(`status.${s}`, language)}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  // ============================================
  // NOTIFICATIONS
  // ============================================
  const renderNotifications = () => {
    const { unreadCount: storeUnreadCount, markNotificationRead, markAllNotificationsRead, loadNotifications: refreshNotifs } = useStore.getState();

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
              className="text-blue-600 border-blue-200 hover:bg-blue-50"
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
                  case 'ORDER': return <Package className="size-5 text-blue-600" />;
                  case 'SUCCESS': return <CheckCircle className="size-5 text-green-600" />;
                  case 'WARNING': return <AlertTriangle className="size-5 text-yellow-600" />;
                  case 'ERROR': return <XCircle className="size-5 text-red-600" />;
                  case 'PROMO': return <Tag className="size-5 text-purple-600" />;
                  default: return <Bell className="size-5 text-slate-600" />;
                }
              })();

              return (
                <Card
                  key={notification.id}
                  className={`cursor-pointer hover:shadow-md transition-all ${
                    !notification.isRead ? 'border-blue-200 bg-blue-50/30' : ''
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
                            <div className="size-2 rounded-full bg-blue-500 shrink-0" />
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
  // PRODUCTS
  // ============================================
  const renderProducts = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t('admin.allProducts', language)}</h2>
        <p className="text-muted-foreground">{products.length} {t('admin.productsListed', language)}</p>
      </div>

      {products.length === 0 ? (
        <EmptyState icon={<Package className="size-16" strokeWidth={1} />} title={t('admin.noProductsFound', language)} description={t('admin.productsAppearHere', language)} />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('admin.product', language)}</TableHead>
                    <TableHead>{t('admin.seller', language)}</TableHead>
                    <TableHead>{t('admin.category', language)}</TableHead>
                    <TableHead>{t('admin.price', language)}</TableHead>
                    <TableHead>{t('admin.rating', language)}</TableHead>
                    <TableHead>{t('admin.status', language)}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => {
                    const imgs = parseImages(product.images);
                    return (
                      <TableRow key={product.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setViewingProduct(product); setDetailImageIndex(0); setProductDetailDialogOpen(true); }}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0">
                              {imgs[0] ? <img src={imgs[0]} alt={product.name} className="w-full h-full object-cover" /> : (
                                <div className="w-full h-full flex items-center justify-center"><Package className="size-4 text-muted-foreground" /></div>
                              )}
                            </div>
                            <span className="font-medium text-sm truncate max-w-[200px]">{product.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">{product.seller?.shopName || '—'}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">{product.category?.name || '—'}</TableCell>
                        <TableCell>
                          <span className="font-medium text-sm">{fc(product.price)}</span>
                          {product.comparePrice && product.comparePrice > product.price && (
                            <span className="text-xs text-muted-foreground line-through ml-1">{fc(product.comparePrice)}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          <span className="text-yellow-500">★</span> {product.rating?.toFixed(1) || '0.0'}
                          <span className="text-xs text-muted-foreground ml-1">({product.reviewCount})</span>
                        </TableCell>
                        <TableCell>
                          <Badge className={`${product.isActive ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-gray-100 text-slate-600 border-gray-200'} border text-xs`}>
                            {product.isActive ? t('common.active', language) : t('common.inactive', language)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Product Detail Dialog */}
      <Dialog open={productDetailDialogOpen} onOpenChange={setProductDetailDialogOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="size-5 text-blue-600" />
              {t('common.view', language)} — {viewingProduct?.name}
            </DialogTitle>
          </DialogHeader>
          {viewingProduct && (() => {
            const imgs = parseImages(viewingProduct.images);
            return (
              <div className="space-y-6 py-2">
                {/* Image Gallery */}
                {imgs.length > 0 && (
                  <div className="space-y-2">
                    <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-muted">
                      <img src={imgs[detailImageIndex]} alt={viewingProduct.name} className="w-full h-full object-cover" />
                      {imgs.length > 1 && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute left-2 top-1/2 -translate-y-1/2 size-8 rounded-full bg-black/40 text-white hover:bg-black/60"
                            onClick={() => setDetailImageIndex(i => (i - 1 + imgs.length) % imgs.length)}
                          >
                            <ChevronLeft className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute right-2 top-1/2 -translate-y-1/2 size-8 rounded-full bg-black/40 text-white hover:bg-black/60"
                            onClick={() => setDetailImageIndex(i => (i + 1) % imgs.length)}
                          >
                            <ChevronRight className="size-4" />
                          </Button>
                        </>
                      )}
                    </div>
                    {imgs.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {imgs.map((img, idx) => (
                          <button
                            key={idx}
                            onClick={() => setDetailImageIndex(idx)}
                            className={`w-16 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-colors ${idx === detailImageIndex ? 'border-blue-500' : 'border-transparent'}`}
                          >
                            <img src={img} alt={`${viewingProduct.name} ${idx + 1}`} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Product Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="sm:col-span-2">
                    <h3 className="text-xl font-bold">{viewingProduct.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 font-mono">/{viewingProduct.slug}</p>
                  </div>

                  {/* Price */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{t('admin.price', language)}</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-blue-700">{fc(viewingProduct.price)}</span>
                      {viewingProduct.comparePrice && viewingProduct.comparePrice > viewingProduct.price && (
                        <span className="text-sm text-muted-foreground line-through">{fc(viewingProduct.comparePrice)}</span>
                      )}
                    </div>
                    {viewingProduct.comparePrice && viewingProduct.comparePrice > viewingProduct.price && (
                      <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">
                        -{Math.round((1 - viewingProduct.price / viewingProduct.comparePrice) * 100)}%
                      </Badge>
                    )}
                  </div>

                  {/* Category */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{t('admin.category', language)}</p>
                    <p className="font-medium">{viewingProduct.category?.name || '—'}</p>
                  </div>

                  {/* Seller */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{t('admin.seller', language)}</p>
                    <div className="flex items-center gap-2">
                      <Store className="size-4 text-blue-600" />
                      <span className="font-medium">{viewingProduct.seller?.shopName || '—'}</span>
                    </div>
                  </div>

                  {/* Rating */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{t('admin.rating', language)}</p>
                    <div className="flex items-center gap-1">
                      <Star className="size-5 text-yellow-500 fill-yellow-500" />
                      <span className="font-bold">{viewingProduct.rating?.toFixed(1) || '0.0'}</span>
                      <span className="text-sm text-muted-foreground">({viewingProduct.reviewCount} {language === 'fr' ? 'avis' : 'reviews'})</span>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{t('admin.status', language)}</p>
                    <Badge className={`${viewingProduct.isActive ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-gray-100 text-slate-600 border-gray-200'} border`}>
                      {viewingProduct.isActive ? t('common.active', language) : t('common.inactive', language)}
                    </Badge>
                  </div>

                  {/* Created */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{language === 'fr' ? 'Date de création' : 'Created'}</p>
                    <p className="font-medium text-sm">{fd(viewingProduct.createdAt)}</p>
                  </div>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="flex min-h-[calc(100vh-200px)]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-background border-r transform transition-transform duration-200 lg:transform-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="p-6 border-b">
            <div className="flex items-center justify-between lg:justify-start">
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-xl bg-blue-50 flex items-center justify-center">
                  <Shield className="size-6 text-blue-600" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold">{t('admin.panel', language)}</p>
                  <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-xs">ADMIN</Badge>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(false)}>
                <X className="size-5" />
              </Button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => (
              <NavItem
                key={item.key}
                icon={item.icon}
                label={item.label}
                active={activeTab === item.key}
                onClick={() => { setActiveTab(item.key); setSidebarOpen(false); }}
                badge={item.badge}
              />
            ))}
          </nav>

          {/* Sidebar Footer */}
          <div className="p-4 border-t">
            <Button variant="outline" className="w-full text-red-600 border-red-200 hover:bg-red-50" onClick={() => navigate('home')}>
              {t('admin.backToStore', language)}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center gap-3 p-4 border-b bg-background sticky top-0 z-30">
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
            <Menu className="size-5" />
          </Button>
          <h1 className="font-semibold">{t('admin.dashboard', language)}</h1>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-8 max-w-6xl">
          {renderContent()}
        </div>
      </main>

      {/* Confirm dialog for deactivate / delete actions */}
      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog((prev) => ({ ...prev, open }))}
        title={confirmDialogConfig.title}
        message={confirmDialogConfig.message}
        confirmLabel={confirmDialogConfig.confirmLabel}
        cancelLabel={confirmDialogConfig.cancelLabel}
        variant={confirmDialogConfig.variant}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
