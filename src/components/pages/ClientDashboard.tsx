'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import EmptyState from '@/components/shared/EmptyState';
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
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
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

// ============================================
// TYPES
// ============================================
type ClientTab = 'overview' | 'orders' | 'wishlist' | 'addresses' | 'profile';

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

// ============================================
// SIDEBAR NAV ITEM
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
export default function ClientDashboard() {
  const { user, navigate } = useStore();
  const [activeTab, setActiveTab] = useState<ClientTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

  // Fetch data
  const fetchOrders = useCallback(async () => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/orders', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success) setOrders(data.data || []);
    } catch { /* silent */ }
  }, []);

  const fetchWishlist = useCallback(async () => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/wishlist', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success && data.data?.items) {
        setWishlist(data.data.items);
      }
    } catch { /* silent */ }
  }, []);

  const fetchAddresses = useCallback(async () => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch('/api/addresses', {
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      const data = await res.json();
      if (data.success) setAddresses(data.data || []);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      const token = localStorage.getItem('marketzone_auth_token');
      const authHeaders = (token ? { 'x-auth-token': token } : {}) as Record<string, string>;
      const [ordersRes, wishlistRes, addressesRes] = await Promise.all([
        fetch('/api/orders', { credentials: 'include', headers: authHeaders }),
        fetch('/api/wishlist', { credentials: 'include', headers: authHeaders }),
        fetch('/api/addresses', { credentials: 'include', headers: authHeaders }),
      ]);
      if (cancelled) return;
      try {
        const ordersData = await ordersRes.json();
        if (ordersData.success) setOrders(ordersData.data || []);
      } catch { /* silent */ }
      try {
        const wishlistData = await wishlistRes.json();
        if (wishlistData.success && wishlistData.data?.items) setWishlist(wishlistData.data.items);
      } catch { /* silent */ }
      try {
        const addressesData = await addressesRes.json();
        if (addressesData.success) setAddresses(addressesData.data || []);
      } catch { /* silent */ }
      setLoading(false);
    }
    loadAll();
    return () => { cancelled = true; };
  }, []);

  // Address handlers
  const openAddAddress = () => {
    setEditingAddress(null);
    setAddressForm({ label: '', firstName: '', lastName: '', phone: '', street: '', city: '', state: '', zipCode: '', country: 'France', isDefault: false });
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
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch(url, {
        method,
        headers,
        credentials: 'include',
        body: JSON.stringify(addressForm),
      });
      const data = await res.json();
      if (data.success) {
        setAddressDialogOpen(false);
        fetchAddresses();
      }
    } catch { /* silent */ }
    setSavingAddress(false);
  };

  const deleteAddress = async (id: string) => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const res = await fetch(`/api/addresses/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
      });
      if (res.ok) fetchAddresses();
    } catch { /* silent */ }
  };

  const removeWishlistItem = async (productId: string) => {
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/wishlist/remove', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ productId }),
      });
      if (res.ok) fetchWishlist();
    } catch { /* silent */ }
  };

  // Stats
  const totalOrders = orders.length;
  const pendingOrders = orders.filter(o => o.status === 'PENDING' || o.status === 'CONFIRMED' || o.status === 'PROCESSING').length;
  const wishlistCount = wishlist.length;
  const totalSpent = orders.filter(o => o.status !== 'CANCELLED').reduce((sum, o) => sum + o.totalAmount, 0);
  const recentOrders = orders.slice(0, 5);

  // Navigation items
  const navItems: { key: ClientTab; icon: React.ReactNode; label: string }[] = [
    { key: 'overview', icon: <LayoutDashboard className="size-4" />, label: 'Overview' },
    { key: 'orders', icon: <Package className="size-4" />, label: 'My Orders' },
    { key: 'wishlist', icon: <Heart className="size-4" />, label: 'Wishlist' },
    { key: 'addresses', icon: <MapPin className="size-4" />, label: 'Addresses' },
    { key: 'profile', icon: <User className="size-4" />, label: 'Profile' },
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
      case 'orders':
        return renderOrders();
      case 'wishlist':
        return renderWishlist();
      case 'addresses':
        return renderAddresses();
      case 'profile':
        return renderProfile();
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
          Welcome back, <span className="text-emerald-600">{user?.name || 'User'}</span>! 👋
        </h2>
        <p className="text-muted-foreground mt-1">Here&apos;s what&apos;s happening with your account.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Package className="size-5" />} label="Total Orders" value={totalOrders} color="emerald" />
        <StatCard icon={<Clock className="size-5" />} label="Pending Orders" value={pendingOrders} color="yellow" />
        <StatCard icon={<Heart className="size-5" />} label="Wishlist Items" value={wishlistCount} color="purple" />
        <StatCard icon={<DollarSign className="size-5" />} label="Total Spent" value={formatCurrency(totalSpent)} color="blue" />
      </div>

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
            <EmptyState icon={<Package className="size-12" strokeWidth={1} />} title="No orders yet" description="Start shopping to see your orders here." actionLabel="Browse Products" onAction={() => navigate('home')} />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.map((order) => (
                    <TableRow key={order.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setActiveTab('orders'); setExpandedOrder(order.id); }}>
                      <TableCell className="font-medium text-emerald-700">{order.orderNumber}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                      <TableCell>{order.items?.length || 0}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(order.totalAmount)}</TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(order.status)} border text-xs`}>
                          {order.status}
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
          { label: 'My Orders', icon: <Package className="size-5" />, desc: 'Track and manage orders', tab: 'orders' as ClientTab },
          { label: 'Wishlist', icon: <Heart className="size-5" />, desc: `${wishlistCount} saved items`, tab: 'wishlist' as ClientTab },
          { label: 'Addresses', icon: <MapPin className="size-5" />, desc: `${addresses.length} saved addresses`, tab: 'addresses' as ClientTab },
        ].map((item) => (
          <Card
            key={item.label}
            className="cursor-pointer hover:shadow-md hover:border-emerald-200 transition-all"
            onClick={() => setActiveTab(item.tab)}
          >
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
                {item.icon}
              </div>
              <div>
                <p className="font-semibold">{item.label}</p>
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
  // MY ORDERS
  // ============================================
  const renderOrders = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">My Orders</h2>
          <p className="text-muted-foreground">{orders.length} orders placed</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={<Package className="size-16" strokeWidth={1} />}
          title="No orders yet"
          description="When you place orders, they will appear here."
          actionLabel="Start Shopping"
          onAction={() => navigate('home')}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} className="overflow-hidden">
              {/* Order Header */}
              <div
                className="flex items-center justify-between p-4 bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
              >
                <div className="flex items-center gap-4">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                    <Package className="size-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-emerald-700">{order.orderNumber}</p>
                    <p className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Badge className={`${getStatusColor(order.status)} border text-xs`}>
                    {order.status}
                  </Badge>
                  <span className="font-semibold">{formatCurrency(order.totalAmount)}</span>
                  <ChevronRight className={`size-4 text-muted-foreground transition-transform ${expandedOrder === order.id ? 'rotate-90' : ''}`} />
                </div>
              </div>

              {/* Expanded Detail */}
              {expandedOrder === order.id && (
                <CardContent className="p-4 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Subtotal</p>
                      <p className="font-medium">{formatCurrency(order.subtotal)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Shipping</p>
                      <p className="font-medium">{formatCurrency(order.shippingCost)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Tax</p>
                      <p className="font-medium">{formatCurrency(order.taxAmount)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Total</p>
                      <p className="font-bold text-emerald-700">{formatCurrency(order.totalAmount)}</p>
                    </div>
                  </div>

                  {order.discountAmount > 0 && (
                    <div className="text-sm bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg inline-flex items-center gap-2">
                      <CheckCircle className="size-4" />
                      Discount applied: -{formatCurrency(order.discountAmount)}
                      {order.coupon && <span className="font-mono text-xs">({order.coupon.code})</span>}
                    </div>
                  )}

                  <Separator />

                  {/* Order Items */}
                  <div className="space-y-3">
                    <p className="text-sm font-semibold">Items ({order.items?.length || 0})</p>
                    {order.items?.map((item) => {
                      const imgs = item.product ? parseImages(item.product.images) : [];
                      return (
                        <div key={item.id} className="flex items-center gap-3 text-sm">
                          <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden shrink-0">
                            {imgs[0] ? (
                              <img src={imgs[0]} alt={item.productName} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package className="size-5 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{item.productName}</p>
                            {item.variantName && <p className="text-muted-foreground text-xs">{item.variantName}</p>}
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
                      <MapPin className="size-4 text-emerald-600" /> Shipping Address
                    </p>
                    <p className="text-muted-foreground">
                      {(() => {
                        try { return Object.values(JSON.parse(order.shippingAddress)).join(', '); }
                        catch { return order.shippingAddress; }
                      })()}
                    </p>
                  </div>

                  {/* Payment */}
                  {order.payment && (
                    <div className="text-sm">
                      <p className="font-semibold mb-1">Payment</p>
                      <div className="flex items-center gap-2">
                        <Badge className={`${getStatusColor(order.payment.status)} border text-xs`}>
                          {order.payment.status}
                        </Badge>
                        <span className="text-muted-foreground">{order.payment.method}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                      onClick={() => navigate('order-detail', { id: order.id })}
                    >
                      <Eye className="size-4 mr-1" /> View Full Details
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
  // WISHLIST
  // ============================================
  const renderWishlist = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">My Wishlist</h2>
        <p className="text-muted-foreground">{wishlist.length} items saved</p>
      </div>

      {wishlist.length === 0 ? (
        <EmptyState
          icon={<Heart className="size-16" strokeWidth={1} />}
          title="Your wishlist is empty"
          description="Save items you love to find them later."
          actionLabel="Browse Products"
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
                <div className="relative aspect-square bg-muted overflow-hidden cursor-pointer" onClick={() => navigate('product', { id: product.id, slug: product.slug })}>
                  {imgs[0] ? (
                    <img src={imgs[0]} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ShoppingBag className="size-12 text-muted-foreground/30" />
                    </div>
                  )}
                  {!product.isActive && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <Badge variant="destructive">Unavailable</Badge>
                    </div>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 bg-white/80 hover:bg-white rounded-full size-8"
                    onClick={(e) => { e.stopPropagation(); removeWishlistItem(product.id); }}
                  >
                    <Heart className="size-4 fill-red-500 text-red-500" />
                  </Button>
                </div>

                {/* Info */}
                <CardContent className="p-4">
                  <h3
                    className="font-semibold text-sm line-clamp-2 cursor-pointer hover:text-emerald-600 transition-colors"
                    onClick={() => navigate('product', { id: product.id, slug: product.slug })}
                  >
                    {product.name}
                  </h3>
                  {product.seller && (
                    <p className="text-xs text-muted-foreground mt-0.5">{product.seller.shopName}</p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="font-bold text-emerald-700">{formatCurrency(product.price)}</span>
                    {product.comparePrice && product.comparePrice > product.price && (
                      <span className="text-sm text-muted-foreground line-through">{formatCurrency(product.comparePrice)}</span>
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
                      onClick={() => navigate('product', { id: product.id, slug: product.slug })}
                    >
                      View Product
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
  // ADDRESSES
  // ============================================
  const renderAddresses = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">My Addresses</h2>
          <p className="text-muted-foreground">{addresses.length} saved addresses</p>
        </div>
        <Button className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={openAddAddress}>
          <Plus className="size-4 mr-2" /> Add Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="size-16" strokeWidth={1} />}
          title="No addresses saved"
          description="Add a shipping address for faster checkout."
          actionLabel="Add Address"
          onAction={openAddAddress}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <Card key={addr.id} className={`relative ${addr.isDefault ? 'border-emerald-300 ring-1 ring-emerald-200' : ''}`}>
              {addr.isDefault && (
                <div className="absolute top-3 right-3">
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-xs">Default</Badge>
                </div>
              )}
              <CardContent className="p-5">
                {addr.label && (
                  <p className="font-semibold text-emerald-700 mb-1">{addr.label}</p>
                )}
                <p className="font-medium">{addr.firstName} {addr.lastName}</p>
                <p className="text-sm text-muted-foreground mt-1">{addr.street}</p>
                <p className="text-sm text-muted-foreground">{addr.city}{addr.state ? `, ${addr.state}` : ''} {addr.zipCode}</p>
                <p className="text-sm text-muted-foreground">{addr.country}</p>
                {addr.phone && (
                  <p className="text-sm text-muted-foreground mt-1">📞 {addr.phone}</p>
                )}
                <div className="flex gap-2 mt-4">
                  <Button variant="outline" size="sm" onClick={() => openEditAddress(addr)}>
                    <Pencil className="size-3 mr-1" /> Edit
                  </Button>
                  {!addr.isDefault && (
                    <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => deleteAddress(addr.id)}>
                      <Trash2 className="size-3 mr-1" /> Delete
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
            <DialogTitle>{editingAddress ? 'Edit Address' : 'Add New Address'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Label (e.g. Home, Office)</Label>
              <Input value={addressForm.label} onChange={(e) => setAddressForm(f => ({ ...f, label: e.target.value }))} placeholder="Home" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>First Name *</Label>
                <Input value={addressForm.firstName} onChange={(e) => setAddressForm(f => ({ ...f, firstName: e.target.value }))} />
              </div>
              <div>
                <Label>Last Name *</Label>
                <Input value={addressForm.lastName} onChange={(e) => setAddressForm(f => ({ ...f, lastName: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Phone</Label>
              <Input value={addressForm.phone} onChange={(e) => setAddressForm(f => ({ ...f, phone: e.target.value }))} placeholder="+33 6 12 34 56 78" />
            </div>
            <div>
              <Label>Street Address *</Label>
              <Input value={addressForm.street} onChange={(e) => setAddressForm(f => ({ ...f, street: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>City *</Label>
                <Input value={addressForm.city} onChange={(e) => setAddressForm(f => ({ ...f, city: e.target.value }))} />
              </div>
              <div>
                <Label>State</Label>
                <Input value={addressForm.state} onChange={(e) => setAddressForm(f => ({ ...f, state: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Zip Code *</Label>
                <Input value={addressForm.zipCode} onChange={(e) => setAddressForm(f => ({ ...f, zipCode: e.target.value }))} />
              </div>
              <div>
                <Label>Country</Label>
                <Select value={addressForm.country} onValueChange={(v) => setAddressForm(f => ({ ...f, country: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="France">France</SelectItem>
                    <SelectItem value="United States">United States</SelectItem>
                    <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                    <SelectItem value="Germany">Germany</SelectItem>
                    <SelectItem value="Spain">Spain</SelectItem>
                    <SelectItem value="Italy">Italy</SelectItem>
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
                onChange={(e) => setAddressForm(f => ({ ...f, isDefault: e.target.checked }))}
                className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              <Label htmlFor="isDefault" className="cursor-pointer">Set as default address</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddressDialogOpen(false)}>Cancel</Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={saveAddress} disabled={savingAddress}>
              {savingAddress ? <Loader2 className="size-4 mr-2 animate-spin" /> : null}
              {editingAddress ? 'Save Changes' : 'Add Address'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  // ============================================
  // PROFILE
  // ============================================
  const renderProfile = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">My Profile</h2>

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
          </CardContent>
        </Card>

        {/* Profile Details */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Full Name</Label>
                <Input value={user?.name || ''} disabled className="bg-muted" />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={user?.email || ''} disabled className="bg-muted" />
              </div>
              <div>
                <Label>Role</Label>
                <Input value={user?.role || 'CLIENT'} disabled className="bg-muted" />
              </div>
              <div>
                <Label>Account Status</Label>
                <Input value={user?.isActive ? 'Active' : 'Inactive'} disabled className="bg-muted" />
              </div>
            </div>

            <Separator className="my-6" />

            <CardTitle className="text-base">Change Password</CardTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Current Password</Label>
                <Input type="password" placeholder="Enter current password" />
              </div>
              <div />
              <div>
                <Label>New Password</Label>
                <Input type="password" placeholder="Enter new password" />
              </div>
              <div>
                <Label>Confirm New Password</Label>
                <Input type="password" placeholder="Confirm new password" />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">Update Password</Button>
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
                <Avatar className="size-12">
                  {user?.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                  <AvatarFallback className="bg-emerald-100 text-emerald-700 font-bold">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="font-semibold truncate">{user?.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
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
            <Button
              variant="outline"
              className="w-full text-red-600 border-red-200 hover:bg-red-50"
              onClick={() => navigate('home')}
            >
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
          <h1 className="font-semibold">Dashboard</h1>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-8 max-w-6xl">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
