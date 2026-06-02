'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import EmptyState from '@/components/shared/EmptyState';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Settings,
  ChevronRight,
  Menu,
  X,
  DollarSign,
  Clock,
  TrendingUp,
  BarChart3,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Loader2,
  Store,
  Image as ImageIcon,
  Tag,
  Layers,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

// ============================================
// TYPES
// ============================================
type SellerTab = 'overview' | 'products' | 'orders' | 'settings';

interface SellerInfo {
  id: string;
  shopName: string;
  rating: number;
  totalSales: number;
  isApproved: boolean;
}

interface SellerStats {
  totalProducts: number;
  activeProducts: number;
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
}

interface RecentOrderItem {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  status: string;
  createdAt: string;
  order?: {
    id: string;
    orderNumber: string;
    user?: { id: string; name: string };
  };
  product?: { id: string; name: string; images: string };
}

interface TopProduct {
  id: string;
  name: string;
  images: string;
  price: number;
  totalQuantity: number | null;
  totalRevenue: number | null;
}

interface SellerProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  images: string;
  isActive: boolean;
  isFeatured: boolean;
  sku: string;
  tags: string;
  rating: number;
  reviewCount: number;
  category?: { id: string; name: string; slug: string };
  _count?: { orderItems: number };
  inventory?: { quantity: number }[];
  variants?: { id: string; name: string; price: number }[];
}

interface SellerOrderItem {
  id: string;
  productName: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  status: string;
  createdAt: string;
  order?: {
    id: string;
    orderNumber: string;
    status: string;
    createdAt: string;
    user?: { id: string; name: string; email: string };
    payment?: { status: string; method: string };
  };
  product?: { id: string; name: string; slug: string; images: string };
  variant?: { id: string; name: string; attributes: string };
}

interface Category {
  id: string;
  name: string;
  slug: string;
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

function parseImages(images: string): string[] {
  try {
    const parsed = JSON.parse(images);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseTags(tags: string): string[] {
  try {
    const parsed = JSON.parse(tags);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// ============================================
// NAV ITEM
// ============================================
function NavItem({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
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
      {active && <ChevronRight className="ml-auto size-4" />}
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
export default function SellerDashboard() {
  const { user, navigate } = useStore();
  const [activeTab, setActiveTab] = useState<SellerTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Data states
  const [seller, setSeller] = useState<SellerInfo | null>(null);
  const [stats, setStats] = useState<SellerStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrderItem[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [sellerOrders, setSellerOrders] = useState<SellerOrderItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Product form
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<SellerProduct | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    shortDesc: '',
    price: '',
    comparePrice: '',
    categoryId: '',
    brandId: '',
    images: '',
    tags: '',
    sku: '',
    isFeatured: false,
    isDigital: false,
    isActive: true,
  });

  // Fetch dashboard data
  const fetchDashboard = useCallback(async () => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/seller/dashboard', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success && data.data) {
        setSeller(data.data.seller);
        setStats(data.data.stats);
        setRecentOrders(data.data.recentOrders || []);
        setTopProducts(data.data.topProducts || []);
      }
    } catch { /* silent */ }
  }, []);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/seller/products', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success && data.data) {
        setProducts(data.data.products || []);
        if (data.data.seller) setSeller(data.data.seller);
      }
    } catch { /* silent */ }
  }, []);

  // Fetch seller orders
  const fetchSellerOrders = useCallback(async () => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/seller/orders', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success) {
        setSellerOrders(data.data || []);
      }
    } catch { /* silent */ }
  }, []);

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch('/api/categories', { credentials: 'include' });
      const data = await res.json();
      if (data.success && data.data) {
        setCategories(data.data.map((c: Category) => ({ id: c.id, name: c.name, slug: c.slug })));
      }
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      const token = localStorage.getItem('marketzone_auth_token');
      const authHeaders = (token ? { 'x-auth-token': token } : {}) as Record<string, string>;
      const [dashboardRes, productsRes, ordersRes, categoriesRes] = await Promise.all([
        fetch('/api/seller/dashboard', { credentials: 'include', headers: authHeaders }),
        fetch('/api/seller/products', { credentials: 'include', headers: authHeaders }),
        fetch('/api/seller/orders', { credentials: 'include', headers: authHeaders }),
        fetch('/api/categories', { credentials: 'include' }),
      ]);
      if (cancelled) return;
      try {
        const dashData = await dashboardRes.json();
        if (dashData.success && dashData.data) {
          setSeller(dashData.data.seller);
          setStats(dashData.data.stats);
          setRecentOrders(dashData.data.recentOrders || []);
          setTopProducts(dashData.data.topProducts || []);
        }
      } catch { /* silent */ }
      try {
        const prodData = await productsRes.json();
        if (prodData.success && prodData.data) {
          setProducts(prodData.data.products || []);
          if (prodData.data.seller) setSeller(prodData.data.seller);
        }
      } catch { /* silent */ }
      try {
        const ordData = await ordersRes.json();
        if (ordData.success) setSellerOrders(ordData.data || []);
      } catch { /* silent */ }
      try {
        const catData = await categoriesRes.json();
        if (catData.success && catData.data) {
          setCategories(catData.data.map((c: Category) => ({ id: c.id, name: c.name, slug: c.slug })));
        }
      } catch { /* silent */ }
      setLoading(false);
    }
    loadAll();
    return () => { cancelled = true; };
  }, []);

  // Product handlers
  const openAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: '', description: '', shortDesc: '', price: '', comparePrice: '',
      categoryId: '', brandId: '', images: '', tags: '', sku: '',
      isFeatured: false, isDigital: false, isActive: true,
    });
    setProductDialogOpen(true);
  };

  const openEditProduct = (product: SellerProduct) => {
    setEditingProduct(product);
    const imgs = parseImages(product.images);
    const tagsArr = parseTags(product.tags);
    setProductForm({
      name: product.name,
      description: product.description || '',
      shortDesc: product.shortDesc || '',
      price: String(product.price),
      comparePrice: product.comparePrice ? String(product.comparePrice) : '',
      categoryId: product.category?.id || '',
      brandId: '',
      images: imgs.join('\n'),
      tags: tagsArr.join(', '),
      sku: product.sku || '',
      isFeatured: product.isFeatured,
      isDigital: product.isDigital,
      isActive: product.isActive,
    });
    setProductDialogOpen(true);
  };

  const saveProduct = async () => {
    setSavingProduct(true);
    try {
      const imageUrls = productForm.images.split('\n').map(s => s.trim()).filter(Boolean);
      const tagsArr = productForm.tags.split(',').map(s => s.trim()).filter(Boolean);

      const payload = {
        name: productForm.name,
        description: productForm.description,
        shortDesc: productForm.shortDesc || undefined,
        price: productForm.price,
        comparePrice: productForm.comparePrice || undefined,
        categoryId: productForm.categoryId,
        brandId: productForm.brandId || undefined,
        images: imageUrls,
        tags: tagsArr,
        sku: productForm.sku || undefined,
        isFeatured: productForm.isFeatured,
        isDigital: productForm.isDigital,
        isActive: productForm.isActive,
      };

      const url = editingProduct ? `/api/seller/products/${editingProduct.id}` : '/api/seller/products';
      const method = editingProduct ? 'PUT' : 'POST';
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch(url, {
        method,
        headers,
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setProductDialogOpen(false);
        fetchProducts();
        fetchDashboard();
      }
    } catch { /* silent */ }
    setSavingProduct(false);
  };

  const toggleProductStatus = async (product: SellerProduct) => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch(`/api/seller/products/${product.id}`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({ isActive: !product.isActive }),
      });
      if (res.ok) fetchProducts();
    } catch { /* silent */ }
  };

  // Order status update
  const updateOrderItemStatus = async (orderId: string, status: string) => {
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
        fetchSellerOrders();
        fetchDashboard();
      }
    } catch { /* silent */ }
  };

  // Revenue chart data from top products
  const revenueChartData = topProducts.map((p) => ({
    name: p.name.length > 15 ? p.name.substring(0, 15) + '...' : p.name,
    revenue: p.totalRevenue || 0,
    quantity: p.totalQuantity || 0,
  }));

  // Nav items
  const navItems: { key: SellerTab; icon: React.ReactNode; label: string }[] = [
    { key: 'overview', icon: <LayoutDashboard className="size-4" />, label: 'Overview' },
    { key: 'products', icon: <Package className="size-4" />, label: 'Products' },
    { key: 'orders', icon: <ShoppingBag className="size-4" />, label: 'Orders' },
    { key: 'settings', icon: <Settings className="size-4" />, label: 'Settings' },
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
      case 'products':
        return renderProducts();
      case 'orders':
        return renderOrders();
      case 'settings':
        return renderSettings();
    }
  };

  // ============================================
  // OVERVIEW
  // ============================================
  const renderOverview = () => (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold">
          Welcome, <span className="text-emerald-600">{seller?.shopName || 'Seller'}</span>! 🏪
        </h2>
        <p className="text-muted-foreground mt-1">Here&apos;s your shop performance overview.</p>
        {seller && !seller.isApproved && (
          <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800 flex items-center gap-2">
            <Clock className="size-4" /> Your seller account is pending approval.
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<DollarSign className="size-5" />} label="Total Revenue" value={formatCurrency(stats?.totalRevenue || 0)} color="emerald" />
        <StatCard icon={<ShoppingBag className="size-5" />} label="Total Orders" value={stats?.totalOrders || 0} color="blue" />
        <StatCard icon={<Package className="size-5" />} label="Total Products" value={stats?.totalProducts || 0} subtitle={`${stats?.activeProducts || 0} active`} color="purple" />
        <StatCard icon={<Clock className="size-5" />} label="Pending Orders" value={stats?.pendingOrders || 0} color="orange" />
      </div>

      {/* Revenue Chart */}
      {revenueChartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="size-5 text-emerald-600" /> Revenue by Product
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueChartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Bar dataKey="revenue" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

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
          {recentOrders.length === 0 ? (
            <EmptyState icon={<ShoppingBag className="size-12" strokeWidth={1} />} title="No orders yet" description="Orders for your products will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium max-w-[200px] truncate">{item.productName}</TableCell>
                      <TableCell className="text-muted-foreground">{item.order?.user?.name || '—'}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(item.totalPrice)}</TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(item.status)} border text-xs`}>{item.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Products */}
      {topProducts.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="size-5 text-emerald-600" /> Top Selling Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topProducts.map((product, idx) => {
                const imgs = parseImages(product.images);
                return (
                  <div key={product.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <span className="text-sm font-bold text-emerald-600 w-6 text-center">#{idx + 1}</span>
                    <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0">
                      {imgs[0] ? <img src={imgs[0]} alt={product.name} className="w-full h-full object-cover" /> : (
                        <div className="w-full h-full flex items-center justify-center"><Package className="size-4 text-muted-foreground" /></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{product.totalQuantity || 0} sold</p>
                    </div>
                    <span className="font-semibold text-sm text-emerald-700">{formatCurrency(product.totalRevenue || 0)}</span>
                  </div>
                );
              })}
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Products</h2>
          <p className="text-muted-foreground">{products.length} products listed</p>
        </div>
        <Button className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={openAddProduct}>
          <Plus className="size-4 mr-2" /> Add Product
        </Button>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={<Package className="size-16" strokeWidth={1} />}
          title="No products yet"
          description="Start adding products to your shop."
          actionLabel="Add Product"
          onAction={openAddProduct}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => {
                    const imgs = parseImages(product.images);
                    const stock = product.inventory?.[0]?.quantity ?? 0;
                    return (
                      <TableRow key={product.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0">
                              {imgs[0] ? <img src={imgs[0]} alt={product.name} className="w-full h-full object-cover" /> : (
                                <div className="w-full h-full flex items-center justify-center"><Package className="size-4 text-muted-foreground" /></div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate max-w-[200px]">{product.name}</p>
                              <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{product.category?.name || '—'}</TableCell>
                        <TableCell>
                          <div>
                            <span className="font-medium">{formatCurrency(product.price)}</span>
                            {product.comparePrice && product.comparePrice > product.price && (
                              <span className="text-xs text-muted-foreground line-through ml-1">{formatCurrency(product.comparePrice)}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={stock <= 5 ? 'destructive' : 'secondary'} className="text-xs">
                            {stock}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={`${product.isActive ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-600 border-gray-200'} border text-xs`}>
                            {product.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" className="size-8" onClick={() => navigate('product', { id: product.id, slug: product.slug })}>
                              <Eye className="size-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="size-8" onClick={() => openEditProduct(product)}>
                              <Pencil className="size-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="size-8 text-red-600" onClick={() => toggleProductStatus(product)}>
                              {product.isActive ? <Trash2 className="size-4" /> : <Plus className="size-4" />}
                            </Button>
                          </div>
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

      {/* Product Form Dialog */}
      <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label>Product Name *</Label>
                <Input value={productForm.name} onChange={(e) => setProductForm(f => ({ ...f, name: e.target.value }))} placeholder="Product name" />
              </div>
              <div className="sm:col-span-2">
                <Label>Description *</Label>
                <Textarea value={productForm.description} onChange={(e) => setProductForm(f => ({ ...f, description: e.target.value }))} placeholder="Product description" rows={3} />
              </div>
              <div className="sm:col-span-2">
                <Label>Short Description</Label>
                <Input value={productForm.shortDesc} onChange={(e) => setProductForm(f => ({ ...f, shortDesc: e.target.value }))} placeholder="Brief product summary" />
              </div>
              <div>
                <Label>Price *</Label>
                <Input type="number" step="0.01" value={productForm.price} onChange={(e) => setProductForm(f => ({ ...f, price: e.target.value }))} placeholder="0.00" />
              </div>
              <div>
                <Label>Compare Price</Label>
                <Input type="number" step="0.01" value={productForm.comparePrice} onChange={(e) => setProductForm(f => ({ ...f, comparePrice: e.target.value }))} placeholder="0.00" />
              </div>
              <div>
                <Label>Category *</Label>
                <Select value={productForm.categoryId} onValueChange={(v) => setProductForm(f => ({ ...f, categoryId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>SKU</Label>
                <Input value={productForm.sku} onChange={(e) => setProductForm(f => ({ ...f, sku: e.target.value }))} placeholder="SKU-XXXX" />
              </div>
              <div className="sm:col-span-2">
                <Label className="flex items-center gap-2"><ImageIcon className="size-4" /> Image URLs (one per line)</Label>
                <Textarea value={productForm.images} onChange={(e) => setProductForm(f => ({ ...f, images: e.target.value }))} placeholder="https://example.com/image1.jpg&#10;https://example.com/image2.jpg" rows={3} />
              </div>
              <div className="sm:col-span-2">
                <Label className="flex items-center gap-2"><Tag className="size-4" /> Tags (comma separated)</Label>
                <Input value={productForm.tags} onChange={(e) => setProductForm(f => ({ ...f, tags: e.target.value }))} placeholder="electronics, gadget, wireless" />
              </div>
              <div className="flex items-center gap-6 sm:col-span-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={productForm.isFeatured} onChange={(e) => setProductForm(f => ({ ...f, isFeatured: e.target.checked }))} className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                  <span className="text-sm">Featured</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={productForm.isDigital} onChange={(e) => setProductForm(f => ({ ...f, isDigital: e.target.checked }))} className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                  <span className="text-sm">Digital Product</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={productForm.isActive} onChange={(e) => setProductForm(f => ({ ...f, isActive: e.target.checked }))} className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                  <span className="text-sm">Active</span>
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProductDialogOpen(false)}>Cancel</Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={saveProduct} disabled={savingProduct}>
              {savingProduct ? <Loader2 className="size-4 mr-2 animate-spin" /> : null}
              {editingProduct ? 'Save Changes' : 'Add Product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  // ============================================
  // ORDERS
  // ============================================
  const renderOrders = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Orders</h2>
        <p className="text-muted-foreground">{sellerOrders.length} order items</p>
      </div>

      {sellerOrders.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="size-16" strokeWidth={1} />} title="No orders yet" description="Orders for your products will appear here." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Order Status</TableHead>
                    <TableHead>Item Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sellerOrders.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm text-emerald-700">{item.order?.orderNumber || '—'}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(item.createdAt)}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-sm truncate max-w-[180px]">{item.productName}</p>
                        {item.variantName && <p className="text-xs text-muted-foreground">{item.variantName}</p>}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">{item.order?.user?.name || '—'}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(item.totalPrice)}</TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(item.order?.status || 'PENDING')} border text-xs`}>
                          {item.order?.status || 'PENDING'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={item.status}
                          onValueChange={(value) => {
                            if (item.order?.id) updateOrderItemStatus(item.order.id, value);
                          }}
                        >
                          <SelectTrigger className="w-32 h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PENDING">Pending</SelectItem>
                            <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                            <SelectItem value="PROCESSING">Processing</SelectItem>
                            <SelectItem value="SHIPPED">Shipped</SelectItem>
                            <SelectItem value="DELIVERED">Delivered</SelectItem>
                            <SelectItem value="CANCELLED">Cancelled</SelectItem>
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
  // SETTINGS
  // ============================================
  const renderSettings = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Shop Settings</h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Shop Info */}
        <Card className="lg:col-span-1">
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="size-20 rounded-xl bg-emerald-50 flex items-center justify-center mb-4">
              {seller?.shopName ? (
                <Store className="size-10 text-emerald-600" />
              ) : (
                <Store className="size-10 text-muted-foreground" />
              )}
            </div>
            <h3 className="text-lg font-bold">{seller?.shopName || 'Your Shop'}</h3>
            <div className="flex items-center gap-1 mt-1">
              <span className="text-yellow-500">★</span>
              <span className="text-sm text-muted-foreground">{seller?.rating?.toFixed(1) || '0.0'}</span>
              <span className="text-xs text-muted-foreground">• {seller?.totalSales || 0} sales</span>
            </div>
            <Badge className={`mt-2 ${seller?.isApproved ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-yellow-100 text-yellow-700 border-yellow-200'} border`}>
              {seller?.isApproved ? 'Approved' : 'Pending Approval'}
            </Badge>
          </CardContent>
        </Card>

        {/* Settings Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Shop Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Shop Name</Label>
                <Input value={seller?.shopName || ''} disabled className="bg-muted" />
              </div>
              <div>
                <Label>Owner Email</Label>
                <Input value={user?.email || ''} disabled className="bg-muted" />
              </div>
              <div className="sm:col-span-2">
                <Label>Shop Description</Label>
                <Textarea placeholder="Describe your shop..." rows={3} />
              </div>
              <div className="sm:col-span-2">
                <Label>Shop Logo URL</Label>
                <Input placeholder="https://example.com/logo.png" />
              </div>
              <div className="sm:col-span-2">
                <Label>Shop Banner URL</Label>
                <Input placeholder="https://example.com/banner.png" />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">Save Settings</Button>
            </div>
          </CardContent>
        </Card>
      </div>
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
                  <Store className="size-6 text-emerald-600" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold truncate">{seller?.shopName || 'My Shop'}</p>
                  <p className="text-xs text-muted-foreground">Seller Dashboard</p>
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
          <h1 className="font-semibold">Seller Dashboard</h1>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-8 max-w-6xl">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
