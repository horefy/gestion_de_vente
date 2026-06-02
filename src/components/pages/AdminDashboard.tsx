'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import EmptyState from '@/components/shared/EmptyState';
import {
  LayoutDashboard,
  Users,
  Store,
  ShoppingBag,
  Package,
  ChevronRight,
  Menu,
  X,
  DollarSign,
  TrendingUp,
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Loader2,
  UserCheck,
  UserX,
  BarChart3,
  Activity,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
type AdminTab = 'overview' | 'users' | 'sellers' | 'orders' | 'products';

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
function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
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
    case 'SHIPPED': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'DELIVERED': return 'bg-green-100 text-green-800 border-green-200';
    case 'CANCELLED': return 'bg-red-100 text-red-800 border-red-200';
    case 'REFUNDED': return 'bg-orange-100 text-orange-800 border-orange-200';
    default: return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

function getRoleColor(role: string) {
  switch (role) {
    case 'ADMIN': return 'bg-red-100 text-red-800 border-red-200';
    case 'SELLER': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'CLIENT': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    default: return 'bg-gray-100 text-gray-800 border-gray-200';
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

const PIE_COLORS = ['#059669', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#6b7280', '#f97316'];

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
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
      }`}
    >
      {icon}
      <span>{label}</span>
      {badge != null && badge > 0 && (
        <Badge className="ml-auto bg-emerald-100 text-emerald-700 border-emerald-200 text-xs px-1.5">{badge}</Badge>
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
  color = 'emerald',
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subtitle?: string;
  color?: string;
}) {
  const colorMap: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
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
          <div className={`p-2.5 rounded-xl ${colorMap[color] || colorMap.emerald}`}>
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
  const { navigate } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Data states
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [sellers, setSellers] = useState<AdminSeller[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/admin/stats', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success) setStats(data.data);
    } catch { /* silent */ }
  }, []);

  // Fetch users
  const fetchUsers = useCallback(async () => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/admin/users', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success) setUsers(data.data?.users || []);
    } catch { /* silent */ }
  }, []);

  // Fetch sellers
  const fetchSellers = useCallback(async () => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/admin/sellers', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success) setSellers(data.data || []);
    } catch { /* silent */ }
  }, []);

  // Fetch orders
  const fetchOrders = useCallback(async () => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/admin/orders', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success) setOrders(data.data?.orders || []);
    } catch { /* silent */ }
  }, []);

  // Fetch all products (reuse the public product API)
  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/products?limit=50', { credentials: 'include' });
      const data = await res.json();
      if (data.success) setProducts(data.data?.products || data.data || []);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      const token = localStorage.getItem('marketzone_auth_token');
      const authHeaders = (token ? { 'x-auth-token': token } : {}) as Record<string, string>;
      const [statsRes, usersRes, sellersRes, ordersRes, productsRes] = await Promise.all([
        fetch('/api/admin/stats', { credentials: 'include', headers: authHeaders }),
        fetch('/api/admin/users', { credentials: 'include', headers: authHeaders }),
        fetch('/api/admin/sellers', { credentials: 'include', headers: authHeaders }),
        fetch('/api/admin/orders', { credentials: 'include', headers: authHeaders }),
        fetch('/api/products?limit=50', { credentials: 'include' }),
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
  }, []);

  // Seller approval
  const approveSeller = async (sellerId: string, approved: boolean) => {
    setActionLoading(sellerId);
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch(`/api/admin/sellers/${sellerId}/approve`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({ approved }),
      });
      if (res.ok) {
        fetchSellers();
        fetchStats();
      }
    } catch { /* silent */ }
    setActionLoading(null);
  };

  // Order status update
  const updateOrderStatus = async (orderId: string, status: string) => {
    setActionLoading(orderId);
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        fetchOrders();
        fetchStats();
      }
    } catch { /* silent */ }
    setActionLoading(null);
  };

  // Chart data for orders by status
  const ordersByStatusData = stats?.ordersByStatus
    ? Object.entries(stats.ordersByStatus).map(([status, count]) => ({
        name: status,
        value: count as number,
      }))
    : [];

  // Revenue bar chart data from recent orders (by date)
  const revenueByDateData = (() => {
    if (!orders.length) return [];
    const grouped: Record<string, number> = {};
    orders.forEach((order) => {
      const date = formatDate(order.createdAt);
      grouped[date] = (grouped[date] || 0) + order.totalAmount;
    });
    return Object.entries(grouped)
      .map(([date, revenue]) => ({ date, revenue }))
      .slice(-10);
  })();

  // Nav items
  const navItems: { key: AdminTab; icon: React.ReactNode; label: string; badge?: number }[] = [
    { key: 'overview', icon: <LayoutDashboard className="size-4" />, label: 'Overview' },
    { key: 'users', icon: <Users className="size-4" />, label: 'Users', badge: stats?.totalUsers },
    { key: 'sellers', icon: <Store className="size-4" />, label: 'Sellers', badge: stats?.pendingSellers },
    { key: 'orders', icon: <ShoppingBag className="size-4" />, label: 'Orders', badge: stats?.totalOrders },
    { key: 'products', icon: <Package className="size-4" />, label: 'Products', badge: stats?.totalProducts },
  ];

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
      case 'users':
        return renderUsers();
      case 'sellers':
        return renderSellers();
      case 'orders':
        return renderOrders();
      case 'products':
        return renderProducts();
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
          <Shield className="size-7 inline-block text-emerald-600 mr-2 -mt-1" />
          Admin Dashboard
        </h2>
        <p className="text-muted-foreground mt-1">Platform overview and management.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={<Users className="size-5" />} label="Total Users" value={stats?.totalUsers || 0} color="emerald" />
        <StatCard icon={<Store className="size-5" />} label="Total Sellers" value={stats?.totalSellers || 0} subtitle={`${stats?.pendingSellers || 0} pending`} color="blue" />
        <StatCard icon={<Package className="size-5" />} label="Total Products" value={stats?.totalProducts || 0} color="purple" />
        <StatCard icon={<ShoppingBag className="size-5" />} label="Total Orders" value={stats?.totalOrders || 0} color="orange" />
        <StatCard icon={<DollarSign className="size-5" />} label="Total Revenue" value={formatCurrency(stats?.totalRevenue || 0)} color="green" />
        <StatCard icon={<TrendingUp className="size-5" />} label="Commission Earned" value={formatCurrency((stats?.totalRevenue || 0) * 0.1)} subtitle="~10% average" color="yellow" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="size-5 text-emerald-600" /> Revenue (Recent Orders)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {revenueByDateData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground">No data available</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueByDateData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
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
              <Activity className="size-5 text-emerald-600" /> Orders by Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {ordersByStatusData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground">No data available</div>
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
              <CardTitle className="text-lg">Recent Orders</CardTitle>
              <Button variant="ghost" size="sm" className="text-emerald-600 hover:text-emerald-700" onClick={() => setActiveTab('orders')}>
                View All <ChevronRight className="size-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {stats?.recentOrders?.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">No orders yet</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {stats?.recentOrders?.slice(0, 5).map((order) => (
                  <div key={order.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                      <ShoppingBag className="size-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{order.user?.name || 'Unknown'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">{formatCurrency(order.totalAmount)}</p>
                      <Badge className={`${getStatusColor(order.status)} border text-xs`}>{order.status}</Badge>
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
              <CardTitle className="text-lg">Recent Users</CardTitle>
              <Button variant="ghost" size="sm" className="text-emerald-600 hover:text-emerald-700" onClick={() => setActiveTab('users')}>
                View All <ChevronRight className="size-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {stats?.recentUsers?.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">No users yet</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {stats?.recentUsers?.map((u) => (
                  <div key={u.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="size-9 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-700 font-semibold text-sm">
                      {u.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{u.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge className={`${getRoleColor(u.role)} border text-xs`}>{u.role}</Badge>
                      <span className="text-xs text-muted-foreground">{formatDate(u.createdAt)}</span>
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
        <h2 className="text-2xl font-bold">Users</h2>
        <p className="text-muted-foreground">{users.length} registered users</p>
      </div>

      {users.length === 0 ? (
        <EmptyState icon={<Users className="size-16" strokeWidth={1} />} title="No users found" description="Users will appear here when they register." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Orders</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-700 font-semibold text-sm shrink-0">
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
                        <Badge className={`${u.isActive ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-red-100 text-red-700 border-red-200'} border text-xs`}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">{formatDate(u.createdAt)}</TableCell>
                      <TableCell className="text-sm">{u._count?.orders || 0}</TableCell>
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
        <h2 className="text-2xl font-bold">Sellers</h2>
        <p className="text-muted-foreground">{sellers.length} registered sellers</p>
      </div>

      {sellers.length === 0 ? (
        <EmptyState icon={<Store className="size-16" strokeWidth={1} />} title="No sellers found" description="Sellers will appear here when they register." />
      ) : (
        <div className="space-y-4">
          {sellers.map((seller) => (
            <Card key={seller.id} className={`overflow-hidden ${!seller.isApproved ? 'border-yellow-200' : ''}`}>
              <CardContent className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Shop Info */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="size-12 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                      {seller.shopLogo ? (
                        <img src={seller.shopLogo} alt={seller.shopName} className="size-10 rounded-lg object-cover" />
                      ) : (
                        <Store className="size-6 text-emerald-600" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold truncate">{seller.shopName}</p>
                        {seller.isFeatured && (
                          <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 text-xs">Featured</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Owner: {seller.user?.name || 'Unknown'} ({seller.user?.email || '—'})
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span>Products: {seller._count?.products || 0}</span>
                        <span>Rating: ★ {seller.rating?.toFixed(1)}</span>
                        <span>Sales: {seller.totalSales}</span>
                        <span>Commission: {seller.commission}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Status & Actions */}
                  <div className="flex items-center gap-3 shrink-0">
                    <Badge className={`${seller.isApproved ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-yellow-100 text-yellow-700 border-yellow-200'} border text-xs`}>
                      {seller.isApproved ? 'Approved' : 'Pending'}
                    </Badge>

                    {!seller.isApproved && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white"
                          disabled={actionLoading === seller.id}
                          onClick={() => approveSeller(seller.id, true)}
                        >
                          {actionLoading === seller.id ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle className="size-4 mr-1" />}
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-200 hover:bg-red-50"
                          disabled={actionLoading === seller.id}
                          onClick={() => approveSeller(seller.id, false)}
                        >
                          <XCircle className="size-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    )}

                    {seller.isApproved && seller.user && !seller.user.isActive && (
                      <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">User Inactive</Badge>
                    )}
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
  const renderOrders = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">All Orders</h2>
        <p className="text-muted-foreground">{orders.length} orders total</p>
      </div>

      {orders.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="size-16" strokeWidth={1} />} title="No orders found" description="Orders will appear here when customers place them." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Update</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm text-emerald-700">{order.orderNumber}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">{order.user?.name || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{order.user?.email || '—'}</p>
                      </TableCell>
                      <TableCell className="text-sm">{order.items?.length || 0}</TableCell>
                      <TableCell className="font-medium text-sm">{formatCurrency(order.totalAmount)}</TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(order.payment?.status || 'PENDING')} border text-xs`}>
                          {order.payment?.status || 'PENDING'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(order.status)} border text-xs`}>
                          {order.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={order.status}
                          onValueChange={(value) => updateOrderStatus(order.id, value)}
                          disabled={actionLoading === order.id}
                        >
                          <SelectTrigger className="w-32 h-8 text-xs">
                            {actionLoading === order.id ? <Loader2 className="size-4 animate-spin" /> : <SelectValue />}
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PENDING">Pending</SelectItem>
                            <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                            <SelectItem value="PROCESSING">Processing</SelectItem>
                            <SelectItem value="SHIPPED">Shipped</SelectItem>
                            <SelectItem value="DELIVERED">Delivered</SelectItem>
                            <SelectItem value="CANCELLED">Cancelled</SelectItem>
                            <SelectItem value="REFUNDED">Refunded</SelectItem>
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
  // PRODUCTS
  // ============================================
  const renderProducts = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">All Products</h2>
        <p className="text-muted-foreground">{products.length} products listed</p>
      </div>

      {products.length === 0 ? (
        <EmptyState icon={<Package className="size-16" strokeWidth={1} />} title="No products found" description="Products will appear here when sellers add them." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Seller</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => {
                    const imgs = parseImages(product.images);
                    return (
                      <TableRow key={product.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate('product', { id: product.id, slug: product.slug })}>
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
                          <span className="font-medium text-sm">{formatCurrency(product.price)}</span>
                          {product.comparePrice && product.comparePrice > product.price && (
                            <span className="text-xs text-muted-foreground line-through ml-1">{formatCurrency(product.comparePrice)}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          <span className="text-yellow-500">★</span> {product.rating?.toFixed(1) || '0.0'}
                          <span className="text-xs text-muted-foreground ml-1">({product.reviewCount})</span>
                        </TableCell>
                        <TableCell>
                          <Badge className={`${product.isActive ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-600 border-gray-200'} border text-xs`}>
                            {product.isActive ? 'Active' : 'Inactive'}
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
                <div className="size-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <Shield className="size-6 text-emerald-600" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold">Admin Panel</p>
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-xs">ADMIN</Badge>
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
              ← Back to Store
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
          <h1 className="font-semibold">Admin Dashboard</h1>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-8 max-w-6xl">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
