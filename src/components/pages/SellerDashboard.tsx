'use client';
import { getAuthToken, setAuthToken } from '@/lib/auth-storage';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import EmptyState from '@/components/shared/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { toast } from 'sonner';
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
  Star,
  ChevronLeft,
  Info,
  Percent,
  Calendar,
  ToggleLeft,
  ToggleRight,
  Bell,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ImagePlus,
  Upload,
  Link,
  ArrowUp,
  ArrowDown,
  PackageCheck,
  Send,
  MapPin,
  Truck,
  Search,
  User,
  Phone,
  Mail,
  Check,
  Camera,
  KeyRound,
  ChevronUp,
  ChevronDown,
  Filter,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

// ============================================
// TYPES
// ============================================
type SellerTab = 'overview' | 'products' | 'orders' | 'promotions' | 'coupons' | 'settings' | 'notifications';

interface SellerInfo {
  id: string;
  shopName: string;
  description?: string;
  logo?: string;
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
  description?: string;
  shortDesc?: string;
  price: number;
  comparePrice?: number;
  images: string;
  isActive: boolean;
  isFeatured: boolean;
  isDigital: boolean;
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
    user?: { id: string; name: string; email: string; phone?: string | null };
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

interface SellerCoupon {
  id: string;
  code: string;
  description?: string;
  type: string; // PERCENTAGE, FIXED_AMOUNT, FREE_SHIPPING
  value: number;
  minPurchase: number;
  maxDiscount?: number | null;
  maxUses?: number | null;
  usedCount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  scope: string;
}

interface NewsletterStats {
  totalSubscribers: number;
  activeSubscribers: number;
  recentSubscribers: number;
}

interface SellerPromotion {
  id: string;
  name: string;
  description?: string;
  type: string; // PERCENTAGE, FIXED_AMOUNT, FREE_SHIPPING
  value: number;
  minPurchase: number;
  maxDiscount?: number | null;
  startDate: string;
  endDate: string;
  isActive: boolean;
  scope: string; // GLOBAL, CATEGORY, PRODUCT, SELLER
  categoryId?: string | null;
  category?: { id: string; name: string; slug: string } | null;
  products?: { id: string; name: string; slug: string }[];
  seller?: { id: string; shopName: string; shopSlug: string } | null;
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
    case 'CONFIRMED': return 'bg-teal-100 text-teal-800 border-teal-200';
    case 'PROCESSING': return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'SHIPPED': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'DELIVERED': return 'bg-green-100 text-green-800 border-green-200';
    case 'CANCELLED': return 'bg-red-100 text-red-800 border-red-200';
    case 'REFUNDED': return 'bg-orange-100 text-orange-800 border-orange-200';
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
          ? 'bg-blue-50 text-blue-700 border border-blue-200'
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
export default function SellerDashboard() {
  const { user, navigate, language, notifications, loadNotifications, setAuth } = useStore();
  const [activeTab, setActiveTab] = useState<SellerTab>('overview');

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
    images: [] as string[],
    tags: '',
    sku: '',
    stock: '0',
    lowStockThreshold: '5',
    isFeatured: false,
    isDigital: false,
    isActive: true,
  });

  // Image upload states
  const [uploadingImages, setUploadingImages] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stock edit dialog
  const [stockDialogOpen, setStockDialogOpen] = useState(false);
  const [stockEditProduct, setStockEditProduct] = useState<SellerProduct | null>(null);
  const [stockEditValue, setStockEditValue] = useState('0');
  const [stockEditThreshold, setStockEditThreshold] = useState('5');
  const [stockEditSaving, setStockEditSaving] = useState(false);

  // Delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<SellerProduct | null>(null);

  // Product detail dialog
  const [productDetailDialogOpen, setProductDetailDialogOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<SellerProduct | null>(null);
  const [detailImageIndex, setDetailImageIndex] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Promotions
  const [promotions, setPromotions] = useState<SellerPromotion[]>([]);
  const [promotionDialogOpen, setPromotionDialogOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<SellerPromotion | null>(null);
  const [savingPromotion, setSavingPromotion] = useState(false);
  const [deletingPromotionId, setDeletingPromotionId] = useState<string | null>(null);
  const [promoDeleteDialogOpen, setPromoDeleteDialogOpen] = useState(false);
  const [promotionForm, setPromotionForm] = useState({
    name: '',
    description: '',
    type: 'PERCENTAGE',
    value: '',
    minPurchase: '',
    maxDiscount: '',
    startDate: '',
    endDate: '',
    scope: 'GLOBAL',
    categoryId: '',
    productIds: [] as string[],
    isActive: true,
  });

  // Coupons
  const [coupons, setCoupons] = useState<SellerCoupon[]>([]);
  const [couponDialogOpen, setCouponDialogOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<SellerCoupon | null>(null);
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    type: 'PERCENTAGE',
    value: '',
    minPurchase: '',
    maxDiscount: '',
    maxUses: '',
    startDate: '',
    endDate: '',
    isActive: true,
  });

  // Send coupon to client
  const [sendCouponDialogOpen, setSendCouponDialogOpen] = useState(false);
  const [sendCouponTarget, setSendCouponTarget] = useState<{ id: string; code: string } | null>(null);
  const [sendCouponForm, setSendCouponForm] = useState({
    userId: '',
    motif: '',
    customMotif: '',
    message: '',
  });
  const [isSendingCoupon, setIsSendingCoupon] = useState(false);

  // Client selector (searchable) for send-coupon dialog
  type SelectableClient = {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    image: string | null;
    isActive: boolean;
    createdAt: string;
    isBuyer: boolean;
    ordersCount: number;
    totalSpent: number;
    lastOrderAt: string | null;
  };
  const [clientSearchQuery, setClientSearchQuery] = useState('');
  const [clientOnlyBuyers, setClientOnlyBuyers] = useState(false);
  const [clientSearchResults, setClientSearchResults] = useState<SelectableClient[]>([]);
  const [isSearchingClients, setIsSearchingClients] = useState(false);
  const [selectedClient, setSelectedClient] = useState<SelectableClient | null>(null);
  const clientSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchClients = useCallback(async (query: string, onlyBuyers: boolean) => {
    setIsSearchingClients(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['x-auth-token'] = token;
      const params = new URLSearchParams();
      params.set('limit', '20');
      if (query.trim()) params.set('search', query.trim());
      if (onlyBuyers) params.set('onlyBuyers', 'true');
      const res = await fetch(`/api/seller/clients?${params.toString()}`, { headers, credentials: 'include' });
      const data = await res.json();
      if (res.ok && data.success) {
        setClientSearchResults(data.data?.clients || []);
      } else {
        setClientSearchResults([]);
      }
    } catch {
      setClientSearchResults([]);
    } finally {
      setIsSearchingClients(false);
    }
  }, []);

  const handleClientSearchChange = useCallback((value: string) => {
    setClientSearchQuery(value);
    if (clientSearchTimerRef.current) clearTimeout(clientSearchTimerRef.current);
    clientSearchTimerRef.current = setTimeout(() => {
      fetchClients(value, clientOnlyBuyers);
    }, 300);
  }, [clientOnlyBuyers, fetchClients]);

  // Newsletter & Promo Broadcast
  const [newsletterStats, setNewsletterStats] = useState<NewsletterStats | null>(null);
  const [promoBroadcastForm, setPromoBroadcastForm] = useState({
    couponId: '',
    targetAudience: 'ALL_SUBSCRIBERS',
    customMessage: '',
  });
  const [sendingPromo, setSendingPromo] = useState(false);

  // New Category Dialog
  const [newCategoryDialogOpen, setNewCategoryDialogOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [savingNewCategory, setSavingNewCategory] = useState(false);

  // Delivery Settings
  const [deliverySettings, setDeliverySettings] = useState({
    shopStreet: '',
    shopCity: '',
    shopProvince: '',
    shopZipCode: '',
    shopCountry: 'Madagascar',
    deliveryPriceCity: 15000,
    deliveryPriceProvince: 30000,
    freeDeliveryThreshold: 250000,
  });
  const [savingDeliverySettings, setSavingDeliverySettings] = useState(false);
  const [deliverySettingsLoaded, setDeliverySettingsLoaded] = useState(false);

  // Shop info form (editable shop name/description/logo/banner)
  const [shopInfoForm, setShopInfoForm] = useState({
    shopName: '',
    shopDescription: '',
    shopLogo: '',
    shopBanner: '',
  });
  const [savingShopInfo, setSavingShopInfo] = useState(false);
  const [uploadingShopLogo, setUploadingShopLogo] = useState(false);
  const [uploadingShopBanner, setUploadingShopBanner] = useState(false);
  const shopLogoInputRef = useRef<HTMLInputElement>(null);
  const shopBannerInputRef = useRef<HTMLInputElement>(null);

  // Personal account form (name + email + phone)
  const [profileForm, setProfileForm] = useState({
    name: (user as any)?.name || '',
    email: (user as any)?.email || '',
  });
  const [phoneValue, setPhoneValue] = useState((user as any)?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password change form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  // Avatar upload
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Product filters
  const [productFilters, setProductFilters] = useState({
    search: '',
    categoryId: '',
    stockFilter: '',
    isActive: '',
    dateFrom: '',
    dateTo: '',
    minPrice: '',
    maxPrice: '',
    sort: 'createdAt',
    order: 'desc',
  });
  const [isProductFilterOpen, setIsProductFilterOpen] = useState(false);
  const productSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Order filters
  const [orderFilters, setOrderFilters] = useState({
    search: '',
    status: '',
    dateFrom: '',
    dateTo: '',
    sort: 'createdAt',
    order: 'desc',
  });
  const [isOrderFilterOpen, setIsOrderFilterOpen] = useState(false);
  const orderSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Shorthand
  const fmt = (amount: number) => formatCurrency(amount, language);
  const fmtDate = (dateStr: string) => formatDate(dateStr, language);
  const tr = (key: string) => t(key, language);

  // Sync profile form when store `user` reference changes
  // (uses the "adjust state during render" pattern to avoid set-state-in-effect lint error)
  const prevUserRef = useRef(user);
  if (user !== prevUserRef.current) {
    prevUserRef.current = user;
    setProfileForm({ name: (user as any)?.name || '', email: (user as any)?.email || '' });
    setPhoneValue((user as any)?.phone || '');
  }

  // Sync shop info form when `seller` reference changes (shopBanner preserved via functional update)
  const prevSellerRef = useRef(seller);
  if (seller !== prevSellerRef.current) {
    prevSellerRef.current = seller;
    setShopInfoForm((f) => ({
      ...f,
      shopName: seller?.shopName || '',
      shopDescription: seller?.description || '',
      shopLogo: seller?.logo || '',
    }));
  }

  // Handle create new category
  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error(language === 'fr' ? 'Nom de catégorie requis' : 'Category name is required');
      return;
    }
    setSavingNewCategory(true);
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCategoryName.trim(), description: newCategoryDesc.trim() || undefined }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        const newCat = data.data;
        setCategories(prev => [...prev, { id: newCat.id, name: newCat.name, slug: newCat.slug }]);
        setProductForm(f => ({ ...f, categoryId: newCat.id }));
        setNewCategoryName('');
        setNewCategoryDesc('');
        setNewCategoryDialogOpen(false);
        toast.success(language === 'fr' ? 'Catégorie créée avec succès' : 'Category created successfully');
      } else {
        toast.error(data.error || (language === 'fr' ? 'Erreur lors de la création' : 'Error creating category'));
      }
    } catch {
      toast.error(language === 'fr' ? 'Erreur réseau' : 'Network error');
    } finally {
      setSavingNewCategory(false);
    }
  };

  // Fetch delivery settings
  const fetchDeliverySettings = useCallback(async () => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/seller/settings', { credentials: 'include', headers });
      const data = await res.json();
      if (data.success && data.data) {
        setDeliverySettings({
          shopStreet: data.data.shopStreet || '',
          shopCity: data.data.shopCity || '',
          shopProvince: data.data.shopProvince || '',
          shopZipCode: data.data.shopZipCode || '',
          shopCountry: data.data.shopCountry || 'Madagascar',
          deliveryPriceCity: data.data.deliveryPriceCity ?? 15000,
          deliveryPriceProvince: data.data.deliveryPriceProvince ?? 30000,
          freeDeliveryThreshold: data.data.freeDeliveryThreshold ?? 250000,
        });
        setShopInfoForm({
          shopName: data.data.shopName || '',
          shopDescription: data.data.shopDescription || '',
          shopLogo: data.data.shopLogo || '',
          shopBanner: data.data.shopBanner || '',
        });
        setDeliverySettingsLoaded(true);
      }
    } catch { /* silent */ }
  }, []);

  // Save delivery settings
  const handleSaveDeliverySettings = async () => {
    setSavingDeliverySettings(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/seller/settings', {
        method: 'PUT',
        credentials: 'include',
        headers,
        body: JSON.stringify(deliverySettings),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(language === 'fr' ? 'Paramètres de livraison enregistrés' : 'Delivery settings saved');
      } else {
        toast.error(data.error || (language === 'fr' ? 'Erreur lors de la sauvegarde' : 'Error saving settings'));
      }
    } catch {
      toast.error(language === 'fr' ? 'Erreur réseau' : 'Network error');
    } finally {
      setSavingDeliverySettings(false);
    }
  };

  // ============================================
  // SHOP INFO + PROFILE + PASSWORD HANDLERS
  // ============================================

  // Save editable shop info (name/description/logo/banner)
  const handleSaveShopInfo = async () => {
    if (!shopInfoForm.shopName.trim()) {
      toast.error(language === 'fr' ? 'Le nom de la boutique est requis' : 'Shop name is required');
      return;
    }
    setSavingShopInfo(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/seller/settings', {
        method: 'PUT',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          shopName: shopInfoForm.shopName.trim(),
          shopDescription: shopInfoForm.shopDescription,
          shopLogo: shopInfoForm.shopLogo,
          shopBanner: shopInfoForm.shopBanner,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(language === 'fr' ? 'Informations boutique enregistrées' : 'Shop info saved');
        // Update local seller state so the sidebar / shop card reflect the new shopName & logo
        if (seller) {
          setSeller({
            ...seller,
            shopName: shopInfoForm.shopName.trim(),
            description: shopInfoForm.shopDescription,
            logo: shopInfoForm.shopLogo,
          });
        }
      } else if (res.status === 409) {
        toast.error(language === 'fr' ? 'Ce nom de boutique est déjà utilisé' : 'Shop name already taken');
      } else {
        toast.error(data.error || (language === 'fr' ? 'Erreur lors de la sauvegarde' : 'Error saving shop info'));
      }
    } catch {
      toast.error(language === 'fr' ? 'Erreur réseau' : 'Network error');
    } finally {
      setSavingShopInfo(false);
    }
  };

  // Upload a shop image (logo or banner) — fills the corresponding shopInfoForm field
  const handleShopImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'shopLogo' | 'shopBanner',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const token = getAuthToken();
    if (field === 'shopLogo') setUploadingShopLogo(true);
    else setUploadingShopBanner(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await fetch('/api/upload?type=shop', {
        method: 'POST',
        headers: token ? { 'x-auth-token': token } : {},
        credentials: 'include',
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadData.success || !uploadData.data?.url) {
        toast.error(uploadData.error || (language === 'fr' ? "Erreur d'envoi" : 'Upload failed'));
        return;
      }
      setShopInfoForm((f) => ({ ...f, [field]: uploadData.data.url }));
      toast.success(
        language === 'fr'
          ? 'Image téléchargée. Cliquez sur Enregistrer pour confirmer.'
          : 'Image uploaded. Click Save to confirm.',
      );
    } catch {
      toast.error(language === 'fr' ? 'Erreur réseau' : 'Network error');
    } finally {
      if (field === 'shopLogo') setUploadingShopLogo(false);
      else setUploadingShopBanner(false);
    }
  };

  // Save personal profile (name + email + phone)
  const handleSaveProfile = async () => {
    if (!profileForm.name.trim()) {
      toast.error(language === 'fr' ? 'Le nom est requis' : 'Name is required');
      return;
    }
    if (!profileForm.email.trim()) {
      toast.error(language === 'fr' ? "L'email est requis" : 'Email is required');
      return;
    }
    setSavingProfile(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          name: profileForm.name.trim(),
          email: profileForm.email.trim(),
          phone: phoneValue,
        }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setAuth(data.data, undefined);
        toast.success(language === 'fr' ? 'Profil mis à jour' : 'Profile updated');
      } else if (res.status === 409) {
        toast.error(language === 'fr' ? 'Email déjà utilisé' : 'Email already in use');
      } else {
        toast.error(data.error || (language === 'fr' ? 'Erreur' : 'Error'));
      }
    } catch {
      toast.error(language === 'fr' ? 'Erreur réseau' : 'Network error');
    } finally {
      setSavingProfile(false);
    }
  };

  // Update password
  const handleUpdatePassword = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      toast.error(language === 'fr' ? 'Veuillez remplir tous les champs' : 'Please fill in all fields');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error(
        language === 'fr'
          ? 'Le mot de passe doit contenir au moins 6 caractères'
          : 'Password must be at least 6 characters',
      );
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error(language === 'fr' ? 'Les mots de passe ne correspondent pas' : 'Passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/user/password', {
        method: 'PUT',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        toast.success(language === 'fr' ? 'Mot de passe mis à jour' : 'Password updated');
      } else {
        toast.error(data.error || (language === 'fr' ? 'Erreur' : 'Error'));
      }
    } catch {
      toast.error(language === 'fr' ? 'Erreur réseau' : 'Network error');
    } finally {
      setSavingPassword(false);
    }
  };

  // Upload avatar (seller personal photo)
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const token = getAuthToken();
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await fetch('/api/upload?type=avatar', {
        method: 'POST',
        headers: token ? { 'x-auth-token': token } : {},
        credentials: 'include',
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadData.success || !uploadData.data?.url) {
        toast.error(uploadData.error || (language === 'fr' ? "Erreur d'envoi" : 'Upload failed'));
        setUploadingAvatar(false);
        return;
      }
      const imageUrl = uploadData.data.url;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const profileRes = await fetch('/api/user/profile', {
        method: 'PUT',
        credentials: 'include',
        headers,
        body: JSON.stringify({ image: imageUrl }),
      });
      const profileData = await profileRes.json();
      if (profileData.success && profileData.data) {
        setAuth(profileData.data, undefined);
        toast.success(language === 'fr' ? 'Photo mise à jour' : 'Avatar updated');
      } else {
        toast.error(profileData.error || (language === 'fr' ? 'Erreur' : 'Error'));
      }
    } catch {
      toast.error(language === 'fr' ? 'Erreur réseau' : 'Network error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Fetch dashboard data
  const fetchDashboard = useCallback(async () => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/seller/dashboard', {
        credentials: 'include',
        headers,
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

  // Fetch products (with optional filters)
  const fetchProducts = useCallback(async (filters: typeof productFilters = productFilters) => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['x-auth-token'] = token;
      const params = new URLSearchParams();
      if (filters.search.trim()) params.set('search', filters.search.trim());
      if (filters.categoryId) params.set('categoryId', filters.categoryId);
      if (filters.stockFilter) params.set('stockFilter', filters.stockFilter);
      if (filters.isActive) params.set('isActive', filters.isActive);
      if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.set('dateTo', filters.dateTo);
      if (filters.minPrice) params.set('minPrice', filters.minPrice);
      if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
      if (filters.sort) params.set('sort', filters.sort);
      if (filters.order) params.set('order', filters.order);
      const qs = params.toString();
      const url = qs ? `/api/seller/products?${qs}` : '/api/seller/products';
      const res = await fetch(url, { credentials: 'include', headers });
      const data = await res.json();
      if (data.success && data.data) {
        setProducts(data.data.products || []);
        if (data.data.seller) setSeller(data.data.seller);
      }
    } catch { /* silent */ }
  }, [productFilters]);

  // Fetch seller orders (with optional filters)
  const fetchSellerOrders = useCallback(async (filters: typeof orderFilters = orderFilters) => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['x-auth-token'] = token;
      const params = new URLSearchParams();
      if (filters.search.trim()) params.set('search', filters.search.trim());
      if (filters.status) params.set('status', filters.status);
      if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.set('dateTo', filters.dateTo);
      if (filters.sort) params.set('sort', filters.sort);
      if (filters.order) params.set('order', filters.order);
      const qs = params.toString();
      const url = qs ? `/api/seller/orders?${qs}` : '/api/seller/orders';
      const res = await fetch(url, { credentials: 'include', headers });
      const data = await res.json();
      if (data.success) {
        setSellerOrders(data.data || []);
      }
    } catch { /* silent */ }
  }, [orderFilters]);

  // ============================================
  // PRODUCT FILTER HANDLERS
  // ============================================
  const handleProductSearchChange = useCallback((value: string) => {
    setProductFilters((prev) => ({ ...prev, search: value }));
    if (productSearchTimerRef.current) clearTimeout(productSearchTimerRef.current);
    const next = { ...productFilters, search: value };
    productSearchTimerRef.current = setTimeout(() => {
      fetchProducts(next);
    }, 300);
  }, [productFilters, fetchProducts]);

  const handleProductFilterChange = useCallback((key: keyof typeof productFilters, value: string) => {
    const next = { ...productFilters, [key]: value };
    setProductFilters(next);
    fetchProducts(next);
  }, [productFilters, fetchProducts]);

  const handleProductSortChange = useCallback((combined: string) => {
    const [sort, order] = combined.split('-');
    const next = { ...productFilters, sort, order };
    setProductFilters(next);
    fetchProducts(next);
  }, [productFilters, fetchProducts]);

  const clearProductFilters = useCallback(() => {
    const reset = {
      search: '', categoryId: '', stockFilter: '', isActive: '',
      dateFrom: '', dateTo: '', minPrice: '', maxPrice: '',
      sort: 'createdAt', order: 'desc',
    };
    setProductFilters(reset);
    fetchProducts(reset);
  }, [fetchProducts]);

  // ============================================
  // ORDER FILTER HANDLERS
  // ============================================
  const handleOrderSearchChange = useCallback((value: string) => {
    setOrderFilters((prev) => ({ ...prev, search: value }));
    if (orderSearchTimerRef.current) clearTimeout(orderSearchTimerRef.current);
    const next = { ...orderFilters, search: value };
    orderSearchTimerRef.current = setTimeout(() => {
      fetchSellerOrders(next);
    }, 300);
  }, [orderFilters, fetchSellerOrders]);

  const handleOrderFilterChange = useCallback((key: keyof typeof orderFilters, value: string) => {
    const next = { ...orderFilters, [key]: value };
    setOrderFilters(next);
    fetchSellerOrders(next);
  }, [orderFilters, fetchSellerOrders]);

  const handleOrderSortChange = useCallback((combined: string) => {
    const [sort, order] = combined.split('-');
    const next = { ...orderFilters, sort, order };
    setOrderFilters(next);
    fetchSellerOrders(next);
  }, [orderFilters, fetchSellerOrders]);

  const clearOrderFilters = useCallback(() => {
    const reset = {
      search: '', status: '', dateFrom: '', dateTo: '',
      sort: 'createdAt', order: 'desc',
    };
    setOrderFilters(reset);
    fetchSellerOrders(reset);
  }, [fetchSellerOrders]);

  // Cleanup debounce timers on unmount
  useEffect(() => {
    return () => {
      if (productSearchTimerRef.current) clearTimeout(productSearchTimerRef.current);
      if (orderSearchTimerRef.current) clearTimeout(orderSearchTimerRef.current);
    };
  }, []);

  // Active filter counts (derived)
  const activeProductFilterCount =
    (productFilters.search ? 1 : 0) +
    (productFilters.categoryId ? 1 : 0) +
    (productFilters.stockFilter ? 1 : 0) +
    (productFilters.isActive ? 1 : 0) +
    (productFilters.dateFrom ? 1 : 0) +
    (productFilters.dateTo ? 1 : 0) +
    (productFilters.minPrice ? 1 : 0) +
    (productFilters.maxPrice ? 1 : 0) +
    (productFilters.sort !== 'createdAt' || productFilters.order !== 'desc' ? 1 : 0);

  const activeOrderFilterCount =
    (orderFilters.search ? 1 : 0) +
    (orderFilters.status ? 1 : 0) +
    (orderFilters.dateFrom ? 1 : 0) +
    (orderFilters.dateTo ? 1 : 0) +
    (orderFilters.sort !== 'createdAt' || orderFilters.order !== 'desc' ? 1 : 0);

  // Fetch promotions
  const fetchPromotions = useCallback(async () => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/promotions', {
        credentials: 'include',
        headers,
      });
      const data = await res.json();
      if (data.success && data.data) {
        setPromotions(data.data.promotions || []);
      }
    } catch { /* silent */ }
  }, []);

  // Fetch coupons
  const fetchCoupons = useCallback(async () => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/seller/coupons', {
        credentials: 'include',
        headers,
      });
      const data = await res.json();
      if (data.success && data.data) {
        setCoupons(data.data || []);
      }
    } catch { /* silent */ }
  }, []);

  // Fetch newsletter stats
  const fetchNewsletterStats = useCallback(async () => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/newsletter/stats', {
        credentials: 'include',
        headers,
      });
      const data = await res.json();
      if (data.success && data.data) {
        setNewsletterStats(data.data);
      }
    } catch { /* silent */ }
  }, []);

  // Initial data load
  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      const token = getAuthToken();
      const authHeaders: Record<string, string> = {};
      if (token) authHeaders['x-auth-token'] = token;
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
      // Fetch promotions after initial load
      try {
        const promoHeaders: Record<string, string> = {};
        if (authHeaders['x-auth-token']) promoHeaders['x-auth-token'] = authHeaders['x-auth-token'];
        const promoRes = await fetch('/api/promotions', { credentials: 'include', headers: promoHeaders });
        const promoData = await promoRes.json();
        if (promoData.success && promoData.data) {
          setPromotions(promoData.data.promotions || []);
        }
      } catch { /* silent */ }
      // Fetch coupons after initial load
      try {
        const couponHeaders: Record<string, string> = {};
        if (authHeaders['x-auth-token']) couponHeaders['x-auth-token'] = authHeaders['x-auth-token'];
        const couponRes = await fetch('/api/seller/coupons', { credentials: 'include', headers: couponHeaders });
        const couponData = await couponRes.json();
        if (couponData.success && couponData.data) {
          setCoupons(couponData.data || []);
        }
      } catch { /* silent */ }
      // Fetch newsletter stats after initial load
      try {
        const nlHeaders: Record<string, string> = {};
        if (authHeaders['x-auth-token']) nlHeaders['x-auth-token'] = authHeaders['x-auth-token'];
        const nlRes = await fetch('/api/newsletter/stats', { credentials: 'include', headers: nlHeaders });
        const nlData = await nlRes.json();
        if (nlData.success && nlData.data) {
          setNewsletterStats(nlData.data);
        }
      } catch { /* silent */ }
      // Fetch delivery settings
      try {
        const settingsHeaders: Record<string, string> = {};
        if (authHeaders['x-auth-token']) settingsHeaders['x-auth-token'] = authHeaders['x-auth-token'];
        const settingsRes = await fetch('/api/seller/settings', { credentials: 'include', headers: settingsHeaders });
        const settingsData = await settingsRes.json();
        if (settingsData.success && settingsData.data) {
          setDeliverySettings({
            shopStreet: settingsData.data.shopStreet || '',
            shopCity: settingsData.data.shopCity || '',
            shopProvince: settingsData.data.shopProvince || '',
            shopZipCode: settingsData.data.shopZipCode || '',
            shopCountry: settingsData.data.shopCountry || 'Madagascar',
            deliveryPriceCity: settingsData.data.deliveryPriceCity ?? 15000,
            deliveryPriceProvince: settingsData.data.deliveryPriceProvince ?? 30000,
            freeDeliveryThreshold: settingsData.data.freeDeliveryThreshold ?? 250000,
          });
          setShopInfoForm({
            shopName: settingsData.data.shopName || '',
            shopDescription: settingsData.data.shopDescription || '',
            shopLogo: settingsData.data.shopLogo || '',
            shopBanner: settingsData.data.shopBanner || '',
          });
          setDeliverySettingsLoaded(true);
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
      categoryId: '', brandId: '', images: [], tags: '', sku: '',
      stock: '0', lowStockThreshold: '5',
      isFeatured: false, isDigital: false, isActive: true,
    });
    setImageUrlInput('');
    setProductDialogOpen(true);
  };

  const openEditProduct = (product: SellerProduct) => {
    setEditingProduct(product);
    const imgs = parseImages(product.images);
    const tagsArr = parseTags(product.tags);
    const stock = product.inventory?.[0]?.quantity ?? 0;
    const threshold = product.inventory?.[0]?.lowStockThreshold ?? 5;
    setProductForm({
      name: product.name,
      description: product.description || '',
      shortDesc: product.shortDesc || '',
      price: String(product.price),
      comparePrice: product.comparePrice ? String(product.comparePrice) : '',
      categoryId: product.category?.id || '',
      brandId: '',
      images: imgs,
      tags: tagsArr.join(', '),
      sku: product.sku || '',
      stock: String(stock),
      lowStockThreshold: String(threshold),
      isFeatured: product.isFeatured,
      isDigital: product.isDigital,
      isActive: product.isActive,
    });
    setImageUrlInput('');
    setProductDialogOpen(true);
  };

  // Image upload handler
  const handleImageUpload = async (files: FileList) => {
    if (!files || files.length === 0) return;
    setUploadingImages(true);
    const token = getAuthToken();
    const newUrls: string[] = [];
    let errorCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const formData = new FormData();
      formData.append('file', file);

      try {
        const headers: Record<string, string> = {};
        if (token) headers['x-auth-token'] = token;
        const res = await fetch('/api/upload?type=product', {
          method: 'POST',
          headers,
          body: formData,
        });
        // Safely parse JSON - handle non-JSON responses (e.g. 404 HTML)
        let data: any;
        try {
          data = await res.json();
        } catch (parseErr) {
          errorCount++;
          console.error('Upload returned non-JSON for', file.name, 'status:', res.status);
          continue;
        }
        if (res.ok && data.success && data.data?.url) {
          newUrls.push(data.data.url);
        } else {
          errorCount++;
          console.error('Upload failed for', file.name, data.error || res.statusText);
        }
      } catch (err) {
        errorCount++;
        console.error('Upload error for', file.name, err);
      }
    }

    if (newUrls.length > 0) {
      setProductForm(f => ({ ...f, images: [...f.images, ...newUrls] }));
      toast.success(
        language === 'fr'
          ? `${newUrls.length} image(s) ajoutée(s)`
          : `${newUrls.length} image(s) added`
      );
    }
    if (errorCount > 0) {
      toast.error(
        language === 'fr'
          ? `${errorCount} image(s) non envoyée(s). Vérifiez le format (JPG, PNG, WebP, GIF) et la taille (< 5Mo)`
          : `${errorCount} image(s) failed to upload. Check format (JPG, PNG, WebP, GIF) and size (< 5MB)`
      );
    }
    setUploadingImages(false);
  };

  const addImageByUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    setProductForm(f => ({ ...f, images: [...f.images, url] }));
    setImageUrlInput('');
  };

  const removeImage = (index: number) => {
    setProductForm(f => ({
      ...f,
      images: f.images.filter((_, i) => i !== index),
    }));
  };

  const moveImage = (index: number, direction: 'up' | 'down') => {
    const newImages = [...productForm.images];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newImages.length) return;
    [newImages[index], newImages[targetIndex]] = [newImages[targetIndex], newImages[index]];
    setProductForm(f => ({ ...f, images: newImages }));
  };

  const saveProduct = async () => {
    setSavingProduct(true);
    try {
      const tagsArr = productForm.tags.split(',').map(s => s.trim()).filter(Boolean);

      const payload = {
        name: productForm.name,
        description: productForm.description,
        shortDesc: productForm.shortDesc || undefined,
        price: productForm.price,
        comparePrice: productForm.comparePrice || undefined,
        categoryId: productForm.categoryId,
        brandId: productForm.brandId || undefined,
        images: productForm.images,
        tags: tagsArr,
        sku: productForm.sku || undefined,
        stock: parseInt(productForm.stock, 10) || 0,
        lowStockThreshold: parseInt(productForm.lowStockThreshold, 10) || 5,
        isFeatured: productForm.isFeatured,
        isDigital: productForm.isDigital,
        isActive: productForm.isActive,
      };

      const url = editingProduct ? `/api/seller/products/${editingProduct.id}` : '/api/seller/products';
      const method = editingProduct ? 'PUT' : 'POST';
      const token = getAuthToken();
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
        toast.success(editingProduct ? t('toast.productUpdated', language) : t('toast.productCreated', language));
      } else {
        toast.error(data.error || t('common.error', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
    setSavingProduct(false);
  };

  const toggleProductStatus = async (product: SellerProduct) => {
    try {
      const token = getAuthToken();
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

  // Open stock edit dialog for a product
  const openStockEdit = (product: SellerProduct) => {
    const currentStock = product.inventory?.[0]?.quantity ?? 0;
    const currentThreshold = product.inventory?.[0]?.lowStockThreshold ?? 5;
    setStockEditProduct(product);
    setStockEditValue(String(currentStock));
    setStockEditThreshold(String(currentThreshold));
    setStockDialogOpen(true);
  };

  // Save stock update via inventory API
  const saveStockEdit = async () => {
    if (!stockEditProduct) return;
    setStockEditSaving(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/inventory', {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          productId: stockEditProduct.id,
          quantity: parseInt(stockEditValue, 10) || 0,
          lowStockThreshold: parseInt(stockEditThreshold, 10) || 5,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(language === 'fr' ? 'Stock mis à jour' : 'Stock updated');
        setStockDialogOpen(false);
        fetchProducts();
      } else {
        toast.error(data.error || t('common.error', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
    setStockEditSaving(false);
  };

  const deleteProduct = async () => {
    if (!deletingProduct) return;
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch(`/api/seller/products/${deletingProduct.id}`, {
        method: 'DELETE',
        headers,
        credentials: 'include',
      });
      if (res.ok) {
        fetchProducts();
        fetchDashboard();
        toast.success(t('toast.productDeleted', language));
      } else {
        toast.error(t('common.error', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
    setDeleteDialogOpen(false);
    setDeletingProduct(null);
  };

  // Order status update
  const updateOrderItemStatus = async (orderId: string, status: string) => {
    try {
      const token = getAuthToken();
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
        toast.success(t('toast.statusUpdated', language));
      } else {
        toast.error(t('common.error', language));
      }
    } catch {
      toast.error(t('auth.networkError', language));
    }
  };

  // Revenue chart data from top products
  const revenueChartData = topProducts.map((p) => ({
    name: p.name.length > 15 ? p.name.substring(0, 15) + '...' : p.name,
    revenue: p.totalRevenue || 0,
    quantity: p.totalQuantity || 0,
  }));

  // Nav items
  const navItems: { key: SellerTab; icon: React.ReactNode; label: string }[] = [
    { key: 'overview', icon: <LayoutDashboard className="size-4" />, label: tr('seller.overview') },
    { key: 'products', icon: <Package className="size-4" />, label: tr('seller.products') },
    { key: 'orders', icon: <ShoppingBag className="size-4" />, label: tr('seller.orders') },
    { key: 'promotions', icon: <Percent className="size-4" />, label: tr('seller.promotions') },
    { key: 'coupons', icon: <Tag className="size-4" />, label: tr('seller.coupons') },
    { key: 'settings', icon: <Settings className="size-4" />, label: tr('seller.settings') },
    { key: 'notifications', icon: <Bell className="size-4" />, label: tr('notif.title') },
  ];

  // Status options for dropdown
  const statusOptions = [
    { value: 'PENDING', label: tr('status.PENDING') },
    { value: 'CONFIRMED', label: tr('status.CONFIRMED') },
    { value: 'PROCESSING', label: tr('status.PROCESSING') },
    { value: 'SHIPPED', label: tr('status.SHIPPED') },
    { value: 'DELIVERED', label: tr('status.DELIVERED') },
    { value: 'CANCELLED', label: tr('status.CANCELLED') },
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
      case 'products':
        return renderProducts();
      case 'orders':
        return renderOrders();
      case 'promotions':
        return renderPromotions();
      case 'coupons':
        return renderCoupons();
      case 'settings':
        return renderSettings();
      case 'notifications':
        return renderNotifications();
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
          {tr('seller.welcome')}, <span className="text-blue-600">{seller?.shopName || tr('seller.yourShop')}</span> !
        </h2>
        <p className="text-muted-foreground mt-1">{tr('seller.overviewDesc')}</p>
        {seller && !seller.isApproved && (
          <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800 flex items-center gap-2">
            <Clock className="size-4" /> {tr('seller.pendingApprovalMsg')}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<DollarSign className="size-5" />}
          label={tr('seller.totalRevenue')}
          value={fmt(stats?.totalRevenue || 0)}
          color="blue"
        />
        <StatCard
          icon={<ShoppingBag className="size-5" />}
          label={tr('seller.totalOrders')}
          value={stats?.totalOrders || 0}
          color="teal"
        />
        <StatCard
          icon={<Package className="size-5" />}
          label={tr('seller.totalProducts')}
          value={stats?.totalProducts || 0}
          subtitle={`${stats?.activeProducts || 0} ${tr('seller.activeCount')}`}
          color="purple"
        />
        <StatCard
          icon={<Clock className="size-5" />}
          label={tr('seller.pendingOrders')}
          value={stats?.pendingOrders || 0}
          color="orange"
        />
      </div>

      {/* Revenue Chart */}
      {revenueChartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="size-5 text-blue-600" /> {tr('seller.revenueByProduct')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueChartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => language === 'fr' ? `${v} Ar` : `${v} MGA`} />
                  <Tooltip formatter={(value: number) => fmt(value)} />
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
            <CardTitle className="text-lg">{tr('seller.recentOrders')}</CardTitle>
            <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700" onClick={() => setActiveTab('orders')}>
              {tr('seller.viewAll')} <ChevronRight className="size-4 ml-1" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="size-12" strokeWidth={1} />}
              title={tr('seller.noOrders')}
              description={tr('seller.noOrdersDesc')}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{tr('seller.product')}</TableHead>
                    <TableHead>{tr('seller.customer')}</TableHead>
                    <TableHead>{tr('seller.qty')}</TableHead>
                    <TableHead>{tr('seller.total')}</TableHead>
                    <TableHead>{tr('seller.status')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium max-w-[200px] truncate">{item.productName}</TableCell>
                      <TableCell className="text-muted-foreground">{item.order?.user?.name || '—'}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell className="font-medium">{fmt(item.totalPrice)}</TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(item.status)} border text-xs`}>
                          {tr(`status.${item.status}`)}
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

      {/* Top Products */}
      {topProducts.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="size-5 text-blue-600" /> {tr('seller.topProducts')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topProducts.map((product, idx) => {
                const imgs = parseImages(product.images);
                return (
                  <div key={product.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <span className="text-sm font-bold text-blue-600 w-6 text-center">#{idx + 1}</span>
                    <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0">
                      {imgs[0] ? (
                        <img src={imgs[0]} alt={product.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="size-4 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{product.totalQuantity || 0} {tr('seller.sold')}</p>
                    </div>
                    <span className="font-semibold text-sm text-blue-700">{fmt(product.totalRevenue || 0)}</span>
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
          <h2 className="text-2xl font-bold">{tr('seller.products')}</h2>
          <p className="text-muted-foreground">{products.length} {tr('seller.productsListed')}</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={openAddProduct}>
          <Plus className="size-4 mr-2" /> {tr('seller.addProduct')}
        </Button>
      </div>

      {/* Product Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsProductFilterOpen((o) => !o)}
              className="gap-2"
            >
              <Filter className="size-4" />
              <span>{language === 'fr' ? 'Filtres' : 'Filters'}</span>
              {activeProductFilterCount > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                  {activeProductFilterCount}
                </Badge>
              )}
              {isProductFilterOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </Button>
            <span className="text-sm text-muted-foreground ml-auto">
              {products.length} {language === 'fr' ? 'produits trouvés' : 'products found'}
            </span>
            {activeProductFilterCount > 0 && (
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="gap-1 text-blue-700 border-blue-200 bg-blue-50">
                  {activeProductFilterCount} {language === 'fr' ? 'filtres actifs' : 'active filters'}
                </Badge>
                <Button variant="ghost" size="sm" onClick={clearProductFilters} className="h-8 text-xs gap-1">
                  <X className="size-3.5" />
                  {language === 'fr' ? 'Effacer' : 'Clear'}
                </Button>
              </div>
            )}
          </div>

          {isProductFilterOpen && (
            <div className="space-y-4 pt-4 mt-4 border-t">
              {/* Search */}
              <div className="relative">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <Input
                  value={productFilters.search}
                  onChange={(e) => handleProductSearchChange(e.target.value)}
                  placeholder={language === 'fr' ? 'Rechercher un produit...' : 'Search products...'}
                  className="pl-9"
                />
              </div>

              {/* Filter grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Category */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Catégorie' : 'Category'}
                  </Label>
                  <Select
                    value={productFilters.categoryId || '_all'}
                    onValueChange={(v) => handleProductFilterChange('categoryId', v === '_all' ? '' : v)}
                  >
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_all">
                        {language === 'fr' ? 'Toutes les catégories' : 'All categories'}
                      </SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Stock filter */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Stock' : 'Stock'}
                  </Label>
                  <Select
                    value={productFilters.stockFilter || '_all'}
                    onValueChange={(v) => handleProductFilterChange('stockFilter', v === '_all' ? '' : v)}
                  >
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_all">{language === 'fr' ? 'Tous les stocks' : 'All stock'}</SelectItem>
                      <SelectItem value="in_stock">{language === 'fr' ? 'En stock' : 'In stock'}</SelectItem>
                      <SelectItem value="low_stock">{language === 'fr' ? 'Stock bas' : 'Low stock'}</SelectItem>
                      <SelectItem value="out_of_stock">{language === 'fr' ? 'Rupture de stock' : 'Out of stock'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Status */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Statut' : 'Status'}
                  </Label>
                  <Select
                    value={productFilters.isActive || '_all'}
                    onValueChange={(v) => handleProductFilterChange('isActive', v === '_all' ? '' : v)}
                  >
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_all">{language === 'fr' ? 'Tous' : 'All'}</SelectItem>
                      <SelectItem value="true">{language === 'fr' ? 'Actifs' : 'Active'}</SelectItem>
                      <SelectItem value="false">{language === 'fr' ? 'Inactifs' : 'Inactive'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Date from */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Date depuis' : 'Date from'}
                  </Label>
                  <Input
                    type="date"
                    value={productFilters.dateFrom}
                    onChange={(e) => handleProductFilterChange('dateFrom', e.target.value)}
                  />
                </div>

                {/* Date to */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? "Date jusqu'à" : 'Date to'}
                  </Label>
                  <Input
                    type="date"
                    value={productFilters.dateTo}
                    onChange={(e) => handleProductFilterChange('dateTo', e.target.value)}
                  />
                </div>

                {/* Sort */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Trier par' : 'Sort by'}
                  </Label>
                  <Select
                    value={`${productFilters.sort}-${productFilters.order}`}
                    onValueChange={handleProductSortChange}
                  >
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="createdAt-desc">{language === 'fr' ? 'Plus récents' : 'Newest'}</SelectItem>
                      <SelectItem value="createdAt-asc">{language === 'fr' ? 'Plus anciens' : 'Oldest'}</SelectItem>
                      <SelectItem value="price-asc">{language === 'fr' ? 'Prix croissant' : 'Price low-high'}</SelectItem>
                      <SelectItem value="price-desc">{language === 'fr' ? 'Prix décroissant' : 'Price high-low'}</SelectItem>
                      <SelectItem value="name-asc">{language === 'fr' ? 'Nom A-Z' : 'Name A-Z'}</SelectItem>
                      <SelectItem value="salesCount-desc">{language === 'fr' ? 'Meilleures ventes' : 'Best sellers'}</SelectItem>
                      <SelectItem value="stock-asc">{language === 'fr' ? 'Stock croissant' : 'Stock low-high'}</SelectItem>
                      <SelectItem value="stock-desc">{language === 'fr' ? 'Stock décroissant' : 'Stock high-low'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Price range + Clear */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Prix min' : 'Min price'}
                  </Label>
                  <div className="relative">
                    <Input
                      type="number"
                      min="0"
                      value={productFilters.minPrice}
                      onChange={(e) => handleProductFilterChange('minPrice', e.target.value)}
                      placeholder="0"
                      className="pr-10"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">Ar</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Prix max' : 'Max price'}
                  </Label>
                  <div className="relative">
                    <Input
                      type="number"
                      min="0"
                      value={productFilters.maxPrice}
                      onChange={(e) => handleProductFilterChange('maxPrice', e.target.value)}
                      placeholder="0"
                      className="pr-10"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">Ar</span>
                  </div>
                </div>
                <div className="lg:col-span-2 flex justify-end">
                  <Button variant="outline" size="sm" onClick={clearProductFilters} className="gap-1">
                    <X className="size-4" />
                    {language === 'fr' ? 'Effacer les filtres' : 'Clear filters'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {products.length === 0 ? (
        <EmptyState
          icon={<Package className="size-16" strokeWidth={1} />}
          title={tr('seller.noProducts')}
          description={tr('seller.noProductsDesc')}
          actionLabel={tr('seller.addProduct')}
          onAction={openAddProduct}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{tr('seller.product')}</TableHead>
                    <TableHead>{tr('seller.category')}</TableHead>
                    <TableHead>{tr('seller.price')}</TableHead>
                    <TableHead>{tr('seller.stock')}</TableHead>
                    <TableHead>{tr('seller.status')}</TableHead>
                    <TableHead className="text-right">{tr('seller.actions')}</TableHead>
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
                              {imgs[0] ? (
                                <img src={imgs[0]} alt={product.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Package className="size-4 text-muted-foreground" />
                                </div>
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
                            <span className="font-medium">{fmt(product.price)}</span>
                            {product.comparePrice && product.comparePrice > product.price && (
                              <span className="text-xs text-muted-foreground line-through ml-1">{fmt(product.comparePrice)}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <button
                            onClick={() => openStockEdit(product)}
                            className="group/badge inline-flex items-center gap-1"
                            title={language === 'fr' ? 'Cliquer pour modifier le stock' : 'Click to edit stock'}
                          >
                            <Badge variant={stock <= 5 ? 'destructive' : 'secondary'} className="text-xs group-hover/badge:ring-2 group-hover/badge:ring-blue-400 transition-all cursor-pointer">
                              {stock}
                            </Badge>
                            <Pencil className="size-3 text-muted-foreground opacity-0 group-hover/badge:opacity-100 transition-opacity" />
                          </button>
                        </TableCell>
                        <TableCell>
                          <Badge className={`${product.isActive ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-gray-100 text-slate-600 border-gray-200'} border text-xs`}>
                            {product.isActive ? tr('common.active') : tr('common.inactive')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" className="size-8" onClick={() => { setViewingProduct(product); setDetailImageIndex(0); setProductDetailDialogOpen(true); }} title={tr('common.view')}>
                              <Eye className="size-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="size-8" onClick={() => openEditProduct(product)} title={tr('common.edit')}>
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              onClick={() => {
                                if (product.isActive) {
                                  setDeletingProduct(product);
                                  setDeleteDialogOpen(true);
                                } else {
                                  toggleProductStatus(product);
                                }
                              }}
                              title={product.isActive ? tr('common.delete') : tr('seller.activeLabel')}
                            >
                              {product.isActive ? <Trash2 className="size-4 text-red-500" /> : <Plus className="size-4 text-blue-500" />}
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
            <DialogTitle>{editingProduct ? tr('seller.editProduct') : tr('seller.addNewProduct')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label>{tr('seller.productName')} *</Label>
                <Input value={productForm.name} onChange={(e) => setProductForm(f => ({ ...f, name: e.target.value }))} placeholder={tr('seller.productName')} />
              </div>
              <div className="sm:col-span-2">
                <Label>{tr('product.description')} *</Label>
                <Textarea value={productForm.description} onChange={(e) => setProductForm(f => ({ ...f, description: e.target.value }))} placeholder={tr('seller.productDescription')} rows={3} />
              </div>
              <div className="sm:col-span-2">
                <Label>{tr('seller.shortDescription')}</Label>
                <Input value={productForm.shortDesc} onChange={(e) => setProductForm(f => ({ ...f, shortDesc: e.target.value }))} placeholder={tr('seller.briefSummary')} />
              </div>
              <div>
                <Label>{tr('seller.price')} *</Label>
                <Input type="number" step="0.01" value={productForm.price} onChange={(e) => setProductForm(f => ({ ...f, price: e.target.value }))} placeholder="0.00" />
              </div>
              <div>
                <Label>{tr('seller.comparePrice')}</Label>
                <Input type="number" step="0.01" value={productForm.comparePrice} onChange={(e) => setProductForm(f => ({ ...f, comparePrice: e.target.value }))} placeholder="0.00" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label>{tr('seller.category')} *</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-2"
                    onClick={() => setNewCategoryDialogOpen(true)}
                  >
                    <Plus className="size-3.5" />
                    {language === 'fr' ? 'Nouvelle catégorie' : 'New Category'}
                  </Button>
                </div>
                <Select value={productForm.categoryId} onValueChange={(v) => setProductForm(f => ({ ...f, categoryId: v }))}>
                  <SelectTrigger><SelectValue placeholder={tr('seller.selectCategory')} /></SelectTrigger>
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
              <div>
                <Label className="flex items-center gap-1.5">
                  <PackageCheck className="size-4" />
                  {language === 'fr' ? 'Stock initial' : 'Initial Stock'}
                </Label>
                <Input type="number" min="0" value={productForm.stock} onChange={(e) => setProductForm(f => ({ ...f, stock: e.target.value }))} placeholder="0" />
              </div>
              <div>
                <Label>{language === 'fr' ? 'Seuil alerte stock bas' : 'Low Stock Threshold'}</Label>
                <Input type="number" min="0" value={productForm.lowStockThreshold} onChange={(e) => setProductForm(f => ({ ...f, lowStockThreshold: e.target.value }))} placeholder="5" />
                <p className="text-xs text-muted-foreground mt-1">
                  {language === 'fr' ? 'Alerte quand le stock est en dessous de cette valeur' : 'Alert when stock falls below this value'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <Label className="flex items-center gap-2 mb-2"><ImageIcon className="size-4" /> {language === 'fr' ? 'Images du produit' : 'Product Images'} *</Label>
                {/* Image Preview Grid */}
                <div className="flex flex-wrap gap-3 mb-3">
                  {productForm.images.map((imgUrl, idx) => (
                    <div key={idx} className="relative group aspect-square w-24 h-24 rounded-lg overflow-hidden border border-border bg-muted">
                      <img src={imgUrl} alt={`Product image ${idx + 1}`} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors" />
                      <div className="absolute top-1 right-1 flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="size-5 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                      <div className="absolute bottom-1 left-1 right-1 flex items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => moveImage(idx, 'up')}
                          disabled={idx === 0}
                          className="size-5 rounded bg-black/50 text-white flex items-center justify-center hover:bg-black/70 disabled:opacity-30 transition-colors"
                        >
                          <ArrowUp className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(idx, 'down')}
                          disabled={idx === productForm.images.length - 1}
                          className="size-5 rounded bg-black/50 text-white flex items-center justify-center hover:bg-black/70 disabled:opacity-30 transition-colors"
                        >
                          <ArrowDown className="size-3" />
                        </button>
                      </div>
                      <div className="absolute top-1 left-1 bg-black/50 text-white text-[10px] px-1 rounded">
                        {idx + 1}
                      </div>
                    </div>
                  ))}
                  {/* Add Image Button - uses ref to trigger hidden file input */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImages}
                    className="aspect-square w-24 h-24 rounded-lg border-2 border-dashed border-muted-foreground/30 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/20 flex flex-col items-center justify-center cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploadingImages ? (
                      <Loader2 className="size-6 text-blue-600 animate-spin" />
                    ) : (
                      <ImagePlus className="size-6 text-muted-foreground" />
                    )}
                    <span className="text-[10px] text-muted-foreground mt-1">
                      {uploadingImages
                        ? (language === 'fr' ? 'Envoi...' : 'Uploading...')
                        : (language === 'fr' ? 'Ajouter' : 'Add Image')}
                    </span>
                  </button>
                  {/* Hidden file input - triggered by ref */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        handleImageUpload(e.target.files);
                      }
                      // Reset the input so the same file can be re-selected
                      e.target.value = '';
                    }}
                    disabled={uploadingImages}
                  />
                </div>
                {/* Upload from PC button + URL Input */}
                <div className="space-y-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full border-dashed border-blue-300 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/20"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImages}
                  >
                    {uploadingImages ? (
                      <Loader2 className="size-4 mr-2 animate-spin" />
                    ) : (
                      <Upload className="size-4 mr-2" />
                    )}
                    {uploadingImages
                      ? (language === 'fr' ? 'Envoi en cours...' : 'Uploading...')
                      : (language === 'fr' ? 'Sélectionner des images depuis le PC' : 'Select images from PC')}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Ou ajouter par URL :' : 'Or add by URL:'}
                  </p>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        value={imageUrlInput}
                        onChange={(e) => setImageUrlInput(e.target.value)}
                        placeholder="https://example.com/image.jpg"
                        className="pl-8"
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addImageByUrl(); } }}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addImageByUrl}
                      disabled={!imageUrlInput.trim()}
                      className="shrink-0"
                    >
                      {language === 'fr' ? 'Ajouter' : 'Add'}
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {language === 'fr'
                    ? 'Formats : JPG, PNG, WebP, GIF (max 5Mo par image)'
                    : 'Formats: JPG, PNG, WebP, GIF (max 5MB per image)'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <Label className="flex items-center gap-2"><Tag className="size-4" /> {tr('seller.tagsLabel')}</Label>
                <Input value={productForm.tags} onChange={(e) => setProductForm(f => ({ ...f, tags: e.target.value }))} placeholder="electronics, gadget, wireless" />
              </div>
              <div className="flex items-center gap-6 sm:col-span-2 flex-wrap">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={productForm.isFeatured} onChange={(e) => setProductForm(f => ({ ...f, isFeatured: e.target.checked }))} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                  <span className="text-sm">{tr('seller.featured')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={productForm.isDigital} onChange={(e) => setProductForm(f => ({ ...f, isDigital: e.target.checked }))} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                  <span className="text-sm">{tr('seller.digitalProduct')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={productForm.isActive} onChange={(e) => setProductForm(f => ({ ...f, isActive: e.target.checked }))} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                  <span className="text-sm">{tr('seller.activeLabel')}</span>
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProductDialogOpen(false)}>{tr('common.cancel')}</Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={saveProduct} disabled={savingProduct}>
              {savingProduct ? <Loader2 className="size-4 mr-2 animate-spin" /> : null}
              {editingProduct ? tr('seller.saveChanges') : tr('seller.addProduct')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Product Detail Dialog */}
      <Dialog open={productDetailDialogOpen} onOpenChange={setProductDetailDialogOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="size-5 text-blue-600" />
              {tr('common.view')} — {viewingProduct?.name}
            </DialogTitle>
          </DialogHeader>
          {viewingProduct && (() => {
            const imgs = parseImages(viewingProduct.images);
            const tagsArr = parseTags(viewingProduct.tags);
            const stock = viewingProduct.inventory?.[0]?.quantity ?? 0;
            const salesCount = viewingProduct._count?.orderItems ?? 0;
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
                  {/* Name & Description */}
                  <div className="sm:col-span-2">
                    <h3 className="text-xl font-bold">{viewingProduct.name}</h3>
                    {viewingProduct.shortDesc && (
                      <p className="text-muted-foreground mt-1">{viewingProduct.shortDesc}</p>
                    )}
                  </div>

                  {/* Price */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{tr('seller.price')}</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-blue-700">{fmt(viewingProduct.price)}</span>
                      {viewingProduct.comparePrice && viewingProduct.comparePrice > viewingProduct.price && (
                        <span className="text-sm text-muted-foreground line-through">{fmt(viewingProduct.comparePrice)}</span>
                      )}
                    </div>
                    {viewingProduct.comparePrice && viewingProduct.comparePrice > viewingProduct.price && (
                      <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">
                        -{Math.round((1 - viewingProduct.price / viewingProduct.comparePrice) * 100)}%
                      </Badge>
                    )}
                  </div>

                  {/* Category & SKU */}
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">{tr('seller.category')}</p>
                      <p className="font-medium">{viewingProduct.category?.name || '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">SKU</p>
                      <p className="font-medium font-mono text-sm">{viewingProduct.sku || '—'}</p>
                    </div>
                  </div>

                  {/* Stock */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{tr('seller.stock')}</p>
                    <Badge variant={stock <= 5 ? 'destructive' : 'secondary'} className="text-sm px-3 py-1">
                      {stock} {language === 'fr' ? 'en stock' : 'in stock'}
                    </Badge>
                  </div>

                  {/* Rating */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{tr('admin.rating', language)}</p>
                    <div className="flex items-center gap-1">
                      <Star className="size-5 text-yellow-500 fill-yellow-500" />
                      <span className="font-bold">{viewingProduct.rating?.toFixed(1) || '0.0'}</span>
                      <span className="text-sm text-muted-foreground">({viewingProduct.reviewCount} {language === 'fr' ? 'avis' : 'reviews'})</span>
                    </div>
                  </div>

                  {/* Sales count */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{language === 'fr' ? 'Ventes' : 'Sales'}</p>
                    <p className="font-medium">{salesCount}</p>
                  </div>

                  {/* Status */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{tr('seller.status')}</p>
                    <Badge className={`${viewingProduct.isActive ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-gray-100 text-slate-600 border-gray-200'} border`}>
                      {viewingProduct.isActive ? tr('common.active') : tr('common.inactive')}
                    </Badge>
                  </div>

                  {/* Flags */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{language === 'fr' ? 'Options' : 'Options'}</p>
                    <div className="flex flex-wrap gap-2">
                      {viewingProduct.isFeatured && (
                        <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 text-xs">{tr('seller.featured')}</Badge>
                      )}
                      {viewingProduct.isDigital && (
                        <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-xs">{tr('seller.digitalProduct')}</Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Tags */}
                {tagsArr.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground flex items-center gap-1"><Tag className="size-3.5" /> {tr('seller.tagsLabel')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {tagsArr.map((tag, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Variants */}
                {viewingProduct.variants && viewingProduct.variants.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">{language === 'fr' ? 'Variantes' : 'Variants'}</p>
                    <div className="flex flex-wrap gap-2">
                      {viewingProduct.variants.map((variant) => (
                        <Badge key={variant.id} className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                          {variant.name} — {fmt(variant.price)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Description */}
                {viewingProduct.description && (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">{tr('product.description')}</p>
                    <div className="text-sm leading-relaxed bg-muted/50 rounded-lg p-4 whitespace-pre-wrap">{viewingProduct.description}</div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3 pt-2">
                  <Button
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => {
                      setProductDetailDialogOpen(false);
                      openEditProduct(viewingProduct);
                    }}
                  >
                    <Pencil className="size-4 mr-2" />
                    {tr('common.edit')}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      toggleProductStatus(viewingProduct);
                      setProductDetailDialogOpen(false);
                    }}
                  >
                    {viewingProduct.isActive ? tr('common.inactive') : tr('common.active')}
                  </Button>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Stock Edit Dialog */}
      <Dialog open={stockDialogOpen} onOpenChange={setStockDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PackageCheck className="size-5 text-blue-600" />
              {language === 'fr' ? 'Modifier le stock' : 'Edit Stock'} — {stockEditProduct?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="flex items-center gap-1.5 mb-1.5">
                <PackageCheck className="size-4" />
                {language === 'fr' ? 'Quantité en stock' : 'Stock Quantity'}
              </Label>
              <Input
                type="number"
                min="0"
                value={stockEditValue}
                onChange={(e) => setStockEditValue(e.target.value)}
                placeholder="0"
                className="text-lg font-semibold"
              />
            </div>
            <div>
              <Label className="mb-1.5 block">
                {language === 'fr' ? 'Seuil d\'alerte (stock bas)' : 'Low Stock Alert Threshold'}
              </Label>
              <Input
                type="number"
                min="0"
                value={stockEditThreshold}
                onChange={(e) => setStockEditThreshold(e.target.value)}
                placeholder="5"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {language === 'fr'
                  ? 'Une alerte s\'affichera quand le stock sera en dessous de cette valeur'
                  : 'An alert will show when stock falls below this value'}
              </p>
            </div>
            {stockEditProduct && (() => {
              const currentStock = parseInt(stockEditValue, 10) || 0;
              const threshold = parseInt(stockEditThreshold, 10) || 5;
              if (currentStock === 0) {
                return (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800">
                    <AlertTriangle className="size-5 text-red-500 shrink-0" />
                    <p className="text-sm text-red-700 dark:text-red-400">
                      {language === 'fr' ? 'Stock épuisé — ce produit ne pourra pas être commandé' : 'Out of stock — this product cannot be ordered'}
                    </p>
                  </div>
                );
              } else if (currentStock <= threshold) {
                return (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                    <AlertTriangle className="size-5 text-amber-500 shrink-0" />
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                      {language === 'fr' ? 'Stock bas — pensez à réapprovisionner' : 'Low stock — consider restocking'}
                    </p>
                  </div>
                );
              }
              return (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                  <CheckCircle className="size-5 text-blue-500 shrink-0" />
                  <p className="text-sm text-blue-700 dark:text-blue-400">
                    {language === 'fr' ? 'Stock suffisant' : 'Stock sufficient'}
                  </p>
                </div>
              );
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStockDialogOpen(false)}>{tr('common.cancel')}</Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={saveStockEdit} disabled={stockEditSaving}>
              {stockEditSaving ? <Loader2 className="size-4 mr-2 animate-spin" /> : null}
              {language === 'fr' ? 'Enregistrer' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tr('common.delete')}</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            {language === 'fr'
              ? `Voulez-vous vraiment désactiver "${deletingProduct?.name || ''}" ?`
              : `Are you sure you want to deactivate "${deletingProduct?.name || ''}"?`
            }
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>{tr('common.cancel')}</Button>
            <Button variant="destructive" onClick={deleteProduct}>{tr('common.confirm')}</Button>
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
        <h2 className="text-2xl font-bold">{tr('seller.orders')}</h2>
        <p className="text-muted-foreground">{sellerOrders.length} {tr('seller.orderItems')}</p>
      </div>

      {/* Order Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsOrderFilterOpen((o) => !o)}
              className="gap-2"
            >
              <Filter className="size-4" />
              <span>{language === 'fr' ? 'Filtres' : 'Filters'}</span>
              {activeOrderFilterCount > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                  {activeOrderFilterCount}
                </Badge>
              )}
              {isOrderFilterOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </Button>
            <span className="text-sm text-muted-foreground ml-auto">
              {sellerOrders.length} {language === 'fr' ? 'commandes trouvées' : 'orders found'}
            </span>
            {activeOrderFilterCount > 0 && (
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="gap-1 text-blue-700 border-blue-200 bg-blue-50">
                  {activeOrderFilterCount} {language === 'fr' ? 'filtres actifs' : 'active filters'}
                </Badge>
                <Button variant="ghost" size="sm" onClick={clearOrderFilters} className="h-8 text-xs gap-1">
                  <X className="size-3.5" />
                  {language === 'fr' ? 'Effacer' : 'Clear'}
                </Button>
              </div>
            )}
          </div>

          {isOrderFilterOpen && (
            <div className="space-y-4 pt-4 mt-4 border-t">
              {/* Search */}
              <div className="relative">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <Input
                  value={orderFilters.search}
                  onChange={(e) => handleOrderSearchChange(e.target.value)}
                  placeholder={language === 'fr' ? 'Rechercher par client, numéro, téléphone...' : 'Search by client, number, phone...'}
                  className="pl-9"
                />
              </div>

              {/* Filter grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Status */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Statut' : 'Status'}
                  </Label>
                  <Select
                    value={orderFilters.status || '_all'}
                    onValueChange={(v) => handleOrderFilterChange('status', v === '_all' ? '' : v)}
                  >
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_all">{language === 'fr' ? 'Tous les statuts' : 'All statuses'}</SelectItem>
                      <SelectItem value="PENDING">{tr('status.PENDING')}</SelectItem>
                      <SelectItem value="CONFIRMED">{tr('status.CONFIRMED')}</SelectItem>
                      <SelectItem value="PROCESSING">{tr('status.PROCESSING')}</SelectItem>
                      <SelectItem value="SHIPPED">{tr('status.SHIPPED')}</SelectItem>
                      <SelectItem value="DELIVERED">{tr('status.DELIVERED')}</SelectItem>
                      <SelectItem value="CANCELLED">{tr('status.CANCELLED')}</SelectItem>
                      <SelectItem value="REFUNDED">{language === 'fr' ? 'Remboursée' : 'Refunded'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Date from */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Date depuis' : 'Date from'}
                  </Label>
                  <Input
                    type="date"
                    value={orderFilters.dateFrom}
                    onChange={(e) => handleOrderFilterChange('dateFrom', e.target.value)}
                  />
                </div>

                {/* Date to */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? "Date jusqu'à" : 'Date to'}
                  </Label>
                  <Input
                    type="date"
                    value={orderFilters.dateTo}
                    onChange={(e) => handleOrderFilterChange('dateTo', e.target.value)}
                  />
                </div>

                {/* Sort */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {language === 'fr' ? 'Trier par' : 'Sort by'}
                  </Label>
                  <Select
                    value={`${orderFilters.sort}-${orderFilters.order}`}
                    onValueChange={handleOrderSortChange}
                  >
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="createdAt-desc">{language === 'fr' ? 'Plus récents' : 'Newest'}</SelectItem>
                      <SelectItem value="createdAt-asc">{language === 'fr' ? 'Plus anciens' : 'Oldest'}</SelectItem>
                      <SelectItem value="totalPrice-asc">{language === 'fr' ? 'Montant croissant' : 'Amount low-high'}</SelectItem>
                      <SelectItem value="totalPrice-desc">{language === 'fr' ? 'Montant décroissant' : 'Amount high-low'}</SelectItem>
                      <SelectItem value="quantity-asc">{language === 'fr' ? 'Quantité croissante' : 'Qty low-high'}</SelectItem>
                      <SelectItem value="quantity-desc">{language === 'fr' ? 'Quantité décroissante' : 'Qty high-low'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end">
                <Button variant="outline" size="sm" onClick={clearOrderFilters} className="gap-1">
                  <X className="size-4" />
                  {language === 'fr' ? 'Effacer les filtres' : 'Clear filters'}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {sellerOrders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="size-16" strokeWidth={1} />}
          title={tr('seller.noOrders')}
          description={tr('seller.noOrdersDesc')}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{tr('seller.order')}</TableHead>
                    <TableHead>{tr('seller.product')}</TableHead>
                    <TableHead>{tr('seller.customer')}</TableHead>
                    <TableHead>{language === 'fr' ? 'Téléphone' : 'Phone'}</TableHead>
                    <TableHead>{tr('seller.qty')}</TableHead>
                    <TableHead>{tr('seller.total')}</TableHead>
                    <TableHead>{tr('seller.orderStatus')}</TableHead>
                    <TableHead>{tr('seller.itemStatus')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sellerOrders.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm text-blue-700">{item.order?.orderNumber || '—'}</p>
                          <p className="text-xs text-muted-foreground">{fmtDate(item.createdAt)}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-sm truncate max-w-[180px]">{item.productName}</p>
                        {item.variantName && <p className="text-xs text-muted-foreground">{item.variantName}</p>}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">{item.order?.user?.name || '—'}</TableCell>
                      <TableCell className="text-muted-foreground text-sm whitespace-nowrap">{item.order?.user?.phone || '—'}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell className="font-medium">{fmt(item.totalPrice)}</TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(item.order?.status || 'PENDING')} border text-xs`}>
                          {tr(`status.${item.order?.status || 'PENDING'}`)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={item.status}
                          onValueChange={(value) => {
                            if (item.order?.id) updateOrderItemStatus(item.order.id, value);
                          }}
                        >
                          <SelectTrigger className="w-36 h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {statusOptions.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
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
  // PROMOTIONS
  // ============================================
  const renderPromotions = () => {
    const openAddPromotion = () => {
      setEditingPromotion(null);
      setPromotionForm({
        name: '', description: '', type: 'PERCENTAGE', value: '',
        minPurchase: '', maxDiscount: '', startDate: '', endDate: '',
        scope: 'GLOBAL', categoryId: '', productIds: [], isActive: true,
      });
      setPromotionDialogOpen(true);
    };

    const openEditPromotion = (promo: SellerPromotion) => {
      setEditingPromotion(promo);
      setPromotionForm({
        name: promo.name,
        description: promo.description || '',
        type: promo.type,
        value: String(promo.value),
        minPurchase: promo.minPurchase ? String(promo.minPurchase) : '',
        maxDiscount: promo.maxDiscount ? String(promo.maxDiscount) : '',
        startDate: promo.startDate ? promo.startDate.substring(0, 10) : '',
        endDate: promo.endDate ? promo.endDate.substring(0, 10) : '',
        scope: promo.scope,
        categoryId: promo.categoryId || '',
        productIds: promo.products?.map((p) => p.id) || [],
        isActive: promo.isActive,
      });
      setPromotionDialogOpen(true);
    };

    const savePromotion = async () => {
      setSavingPromotion(true);
      try {
        const payload: Record<string, unknown> = {
          name: promotionForm.name,
          description: promotionForm.description || undefined,
          type: promotionForm.type,
          value: promotionForm.type === 'FREE_SHIPPING' ? 0 : promotionForm.value,
          minPurchase: promotionForm.minPurchase || 0,
          maxDiscount: promotionForm.maxDiscount || undefined,
          startDate: promotionForm.startDate,
          endDate: promotionForm.endDate,
          scope: promotionForm.scope,
          categoryId: promotionForm.scope === 'CATEGORY' ? promotionForm.categoryId || undefined : undefined,
          productIds: promotionForm.scope === 'PRODUCT' ? promotionForm.productIds : undefined,
          isActive: promotionForm.isActive,
        };

        const url = editingPromotion ? `/api/promotions/${editingPromotion.id}` : '/api/promotions';
        const method = editingPromotion ? 'PUT' : 'POST';
        const token = getAuthToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers['x-auth-token'] = token;
        const res = await fetch(url, { method, headers, credentials: 'include', body: JSON.stringify(payload) });
        const data = await res.json();
        if (data.success) {
          setPromotionDialogOpen(false);
          fetchPromotions();
        }
      } catch { /* silent */ }
      setSavingPromotion(false);
    };

    const togglePromotionActive = async (promo: SellerPromotion) => {
      try {
        const token = getAuthToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers['x-auth-token'] = token;
        const res = await fetch(`/api/promotions/${promo.id}`, {
          method: 'PUT', headers, credentials: 'include',
          body: JSON.stringify({ isActive: !promo.isActive }),
        });
        if (res.ok) fetchPromotions();
      } catch { /* silent */ }
    };

    const deletePromotion = async () => {
      if (!deletingPromotionId) return;
      try {
        const token = getAuthToken();
        const headers: Record<string, string> = {};
        if (token) headers['x-auth-token'] = token;
        const res = await fetch(`/api/promotions/${deletingPromotionId}`, {
          method: 'DELETE', headers, credentials: 'include',
        });
        if (res.ok) fetchPromotions();
      } catch { /* silent */ }
      setPromoDeleteDialogOpen(false);
      setDeletingPromotionId(null);
    };

    const getPromoTypeLabel = (type: string) => tr(`promo.type.${type}`) || type;
    const getPromoScopeLabel = (scope: string) => tr(`promo.scope.${scope}`) || scope;

    const getPromoValueDisplay = (promo: SellerPromotion) => {
      if (promo.type === 'PERCENTAGE') return `${promo.value}%`;
      if (promo.type === 'FIXED_AMOUNT') return fmt(promo.value);
      if (promo.type === 'FREE_SHIPPING') return tr('promo.freeShipping');
      return String(promo.value);
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">{tr('seller.promotions')}</h2>
            <p className="text-muted-foreground">{promotions.length} {tr('seller.promotionsListed')}</p>
          </div>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={openAddPromotion}>
            <Plus className="size-4 mr-2" /> {tr('seller.addPromotion')}
          </Button>
        </div>

        {promotions.length === 0 ? (
          <EmptyState
            icon={<Percent className="size-16" strokeWidth={1} />}
            title={tr('seller.noPromotions')}
            description={tr('seller.noPromotionsDesc')}
            actionLabel={tr('seller.addPromotion')}
            onAction={openAddPromotion}
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{tr('seller.promotionName')}</TableHead>
                      <TableHead>{tr('seller.promotionType')}</TableHead>
                      <TableHead>{tr('seller.promotionValue')}</TableHead>
                      <TableHead>{tr('seller.promotionScope')}</TableHead>
                      <TableHead>{tr('seller.promotionStartDate')} / {tr('seller.promotionEndDate')}</TableHead>
                      <TableHead>{tr('seller.status')}</TableHead>
                      <TableHead className="text-right">{tr('seller.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {promotions.map((promo) => {
                      const now = new Date();
                      const start = new Date(promo.startDate);
                      const end = new Date(promo.endDate);
                      const isCurrentlyRunning = promo.isActive && start <= now && end >= now;
                      const isExpired = end < now;
                      return (
                        <TableRow key={promo.id}>
                          <TableCell>
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate max-w-[180px]">{promo.name}</p>
                              {promo.description && (
                                <p className="text-xs text-muted-foreground truncate max-w-[180px]">{promo.description}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-xs">
                              {getPromoTypeLabel(promo.type)}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-semibold text-blue-700">
                            {getPromoValueDisplay(promo)}
                          </TableCell>
                          <TableCell>
                            <div>
                              <Badge variant="outline" className="text-xs">
                                {getPromoScopeLabel(promo.scope)}
                              </Badge>
                              {promo.scope === 'CATEGORY' && promo.category && (
                                <p className="text-xs text-muted-foreground mt-0.5">{promo.category.name}</p>
                              )}
                              {promo.scope === 'PRODUCT' && promo.products && promo.products.length > 0 && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {promo.products.length} {language === 'fr' ? 'produit(s)' : 'product(s)'}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-xs space-y-0.5">
                              <div className="flex items-center gap-1">
                                <Calendar className="size-3 text-blue-500" />
                                <span>{fmtDate(promo.startDate)}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Calendar className="size-3 text-red-400" />
                                <span>{fmtDate(promo.endDate)}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={`border text-xs ${
                              isCurrentlyRunning ? 'bg-blue-100 text-blue-700 border-blue-200' :
                              isExpired ? 'bg-gray-100 text-slate-500 border-gray-200' :
                              !promo.isActive ? 'bg-gray-100 text-slate-600 border-gray-200' :
                              'bg-yellow-100 text-yellow-700 border-yellow-200'
                            }`}>
                              {isCurrentlyRunning ? tr('common.active') :
                               isExpired ? (language === 'fr' ? 'Expirée' : 'Expired') :
                               !promo.isActive ? tr('common.inactive') :
                               (language === 'fr' ? 'Planifiée' : 'Scheduled')}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost" size="icon" className="size-8"
                                onClick={() => togglePromotionActive(promo)}
                                title={promo.isActive ? tr('common.inactive') : tr('common.active')}
                              >
                                {promo.isActive ? (
                                  <ToggleRight className="size-4 text-blue-500" />
                                ) : (
                                  <ToggleLeft className="size-4 text-muted-foreground" />
                                )}
                              </Button>
                              <Button variant="ghost" size="icon" className="size-8" onClick={() => openEditPromotion(promo)} title={tr('common.edit')}>
                                <Pencil className="size-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="size-8"
                                onClick={() => { setDeletingPromotionId(promo.id); setPromoDeleteDialogOpen(true); }}
                                title={tr('common.delete')}
                              >
                                <Trash2 className="size-4 text-red-500" />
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

        {/* Promotion Form Dialog */}
        <Dialog open={promotionDialogOpen} onOpenChange={setPromotionDialogOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Percent className="size-5 text-blue-600" />
                {editingPromotion ? tr('seller.editPromotion') : tr('seller.addPromotion')}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Label>{tr('seller.promotionName')} *</Label>
                  <Input value={promotionForm.name} onChange={(e) => setPromotionForm(f => ({ ...f, name: e.target.value }))} placeholder={tr('seller.promotionName')} />
                </div>
                <div className="sm:col-span-2">
                  <Label>{tr('seller.promotionDescription')}</Label>
                  <Textarea value={promotionForm.description} onChange={(e) => setPromotionForm(f => ({ ...f, description: e.target.value }))} placeholder={tr('seller.promotionDescription')} rows={2} />
                </div>
                <div>
                  <Label>{tr('seller.promotionType')} *</Label>
                  <Select value={promotionForm.type} onValueChange={(v) => {
                    if (v === 'FREE_SHIPPING') {
                      setPromotionForm(f => ({ ...f, type: v, value: '0' }));
                    } else {
                      setPromotionForm(f => ({ ...f, type: v }));
                    }
                  }}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PERCENTAGE">{tr('promo.type.PERCENTAGE')}</SelectItem>
                      <SelectItem value="FIXED_AMOUNT">{tr('promo.type.FIXED_AMOUNT')}</SelectItem>
                      <SelectItem value="FREE_SHIPPING">{tr('promo.type.FREE_SHIPPING')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>{tr('seller.promotionValue')} {promotionForm.type !== 'FREE_SHIPPING' ? '*' : ''}</Label>
                  {promotionForm.type === 'FREE_SHIPPING' ? (
                    <Input
                      type="text"
                      value={language === 'fr' ? 'Livraison gratuite' : 'Free shipping'}
                      disabled
                      className="bg-muted"
                    />
                  ) : (
                    <Input
                      type="number" step="0.01" min="0"
                      value={promotionForm.value}
                      onChange={(e) => setPromotionForm(f => ({ ...f, value: e.target.value }))}
                      placeholder={promotionForm.type === 'PERCENTAGE' ? '0-100' : '0.00'}
                    />
                  )}
                </div>
                <div>
                  <Label>{tr('seller.promotionScope')} *</Label>
                  <Select value={promotionForm.scope} onValueChange={(v) => setPromotionForm(f => ({ ...f, scope: v, categoryId: v !== 'CATEGORY' ? '' : f.categoryId, productIds: v !== 'PRODUCT' ? [] : f.productIds }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GLOBAL">{tr('promo.scope.GLOBAL')}</SelectItem>
                      <SelectItem value="SELLER">{tr('promo.scope.SELLER')}</SelectItem>
                      <SelectItem value="CATEGORY">{tr('promo.scope.CATEGORY')}</SelectItem>
                      <SelectItem value="PRODUCT">{tr('promo.scope.PRODUCT')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {promotionForm.scope === 'CATEGORY' && (
                  <div>
                    <Label>{tr('seller.promotionCategory')} *</Label>
                    <Select value={promotionForm.categoryId} onValueChange={(v) => setPromotionForm(f => ({ ...f, categoryId: v }))}>
                      <SelectTrigger><SelectValue placeholder={tr('seller.selectCategory')} /></SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {promotionForm.scope === 'PRODUCT' && (
                  <div className="sm:col-span-2">
                    <Label>{language === 'fr' ? 'Produits associés' : 'Linked Products'} *</Label>
                    <div className="border rounded-lg p-3 max-h-48 overflow-y-auto space-y-2 bg-muted/30">
                      {products.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{language === 'fr' ? 'Aucun produit disponible' : 'No products available'}</p>
                      ) : (
                        products.map((product) => (
                          <label key={product.id} className="flex items-center gap-2 cursor-pointer py-1 px-2 rounded hover:bg-muted/60">
                            <input
                              type="checkbox"
                              checked={promotionForm.productIds.includes(product.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setPromotionForm(f => ({ ...f, productIds: [...f.productIds, product.id] }));
                                } else {
                                  setPromotionForm(f => ({ ...f, productIds: f.productIds.filter(id => id !== product.id) }));
                                }
                              }}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm truncate">{product.name}</span>
                            <span className="text-xs text-muted-foreground ml-auto">{fmt(product.price)}</span>
                          </label>
                        ))
                      )}
                    </div>
                    {promotionForm.productIds.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {promotionForm.productIds.length} {language === 'fr' ? 'produit(s) sélectionné(s)' : 'product(s) selected'}
                      </p>
                    )}
                  </div>
                )}
                <div>
                  <Label>{tr('seller.promotionMinPurchase')}</Label>
                  <Input type="number" step="0.01" min="0" value={promotionForm.minPurchase} onChange={(e) => setPromotionForm(f => ({ ...f, minPurchase: e.target.value }))} placeholder="0.00" />
                </div>
                <div>
                  <Label>{tr('seller.promotionMaxDiscount')}</Label>
                  <Input type="number" step="0.01" min="0" value={promotionForm.maxDiscount} onChange={(e) => setPromotionForm(f => ({ ...f, maxDiscount: e.target.value }))} placeholder="0.00" />
                </div>
                <div>
                  <Label>{tr('seller.promotionStartDate')} *</Label>
                  <Input type="date" value={promotionForm.startDate} onChange={(e) => setPromotionForm(f => ({ ...f, startDate: e.target.value }))} />
                </div>
                <div>
                  <Label>{tr('seller.promotionEndDate')} *</Label>
                  <Input type="date" value={promotionForm.endDate} onChange={(e) => setPromotionForm(f => ({ ...f, endDate: e.target.value }))} />
                </div>
                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={promotionForm.isActive} onChange={(e) => setPromotionForm(f => ({ ...f, isActive: e.target.checked }))} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm">{tr('seller.activeLabel')}</span>
                  </label>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPromotionDialogOpen(false)}>{tr('common.cancel')}</Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={savePromotion} disabled={savingPromotion}>
                {savingPromotion ? <Loader2 className="size-4 mr-2 animate-spin" /> : null}
                {editingPromotion ? tr('seller.saveChanges') : tr('seller.addPromotion')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Promotion Delete Confirmation Dialog */}
        <Dialog open={promoDeleteDialogOpen} onOpenChange={setPromoDeleteDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Trash2 className="size-5 text-red-500" />
                {tr('common.delete')}
              </DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground text-sm">
              {language === 'fr' ? 'Êtes-vous sûr de vouloir supprimer cette promotion ? Cette action est irréversible.' : 'Are you sure you want to delete this promotion? This action cannot be undone.'}
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPromoDeleteDialogOpen(false)}>{tr('common.cancel')}</Button>
              <Button variant="destructive" onClick={deletePromotion}>{tr('common.delete')}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  };

  // ============================================
  // COUPONS
  // ============================================
  const renderCoupons = () => {
    const openAddCoupon = () => {
      setEditingCoupon(null);
      setCouponForm({
        code: '', description: '', type: 'PERCENTAGE', value: '',
        minPurchase: '', maxDiscount: '', maxUses: '',
        startDate: '', endDate: '', isActive: true,
      });
      setCouponDialogOpen(true);
    };

    const openEditCoupon = (coupon: SellerCoupon) => {
      setEditingCoupon(coupon);
      setCouponForm({
        code: coupon.code,
        description: coupon.description || '',
        type: coupon.type,
        value: String(coupon.value),
        minPurchase: coupon.minPurchase ? String(coupon.minPurchase) : '',
        maxDiscount: coupon.maxDiscount ? String(coupon.maxDiscount) : '',
        maxUses: coupon.maxUses ? String(coupon.maxUses) : '',
        startDate: coupon.startDate ? coupon.startDate.substring(0, 10) : '',
        endDate: coupon.endDate ? coupon.endDate.substring(0, 10) : '',
        isActive: coupon.isActive,
      });
      setCouponDialogOpen(true);
    };

    const saveCoupon = async () => {
      setSavingCoupon(true);
      try {
        const payload: Record<string, unknown> = {
          code: couponForm.code.trim().toUpperCase(),
          description: couponForm.description || undefined,
          type: couponForm.type,
          value: couponForm.type === 'FREE_SHIPPING' ? 0 : couponForm.value,
          minPurchase: couponForm.minPurchase || 0,
          maxDiscount: couponForm.maxDiscount || undefined,
          maxUses: couponForm.maxUses || undefined,
          startDate: couponForm.startDate,
          endDate: couponForm.endDate,
          isActive: couponForm.isActive,
        };

        const url = editingCoupon ? `/api/seller/coupons/${editingCoupon.id}` : '/api/seller/coupons';
        const method = editingCoupon ? 'PUT' : 'POST';
        const token = getAuthToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers['x-auth-token'] = token;
        const res = await fetch(url, { method, headers, credentials: 'include', body: JSON.stringify(payload) });
        const data = await res.json();
        if (data.success) {
          setCouponDialogOpen(false);
          fetchCoupons();
          toast.success(editingCoupon ? tr('seller.couponUpdated') : tr('seller.couponCreated'));
        } else {
          toast.error(data.error || tr('common.error'));
        }
      } catch {
        toast.error(tr('auth.networkError'));
      }
      setSavingCoupon(false);
    };

    const deleteCoupon = async (coupon: SellerCoupon) => {
      try {
        const token = getAuthToken();
        const headers: Record<string, string> = {};
        if (token) headers['x-auth-token'] = token;
        const res = await fetch(`/api/seller/coupons/${coupon.id}`, {
          method: 'DELETE', headers, credentials: 'include',
        });
        const data = await res.json();
        if (data.success) {
          if (data.data?.deactivated) {
            toast.error(tr('seller.couponDeleteUsed'));
          } else {
            toast.success(tr('seller.couponDeleted'));
          }
          fetchCoupons();
        } else {
          toast.error(data.error || tr('common.error'));
        }
      } catch {
        toast.error(tr('auth.networkError'));
      }
    };

    const toggleCouponActive = async (coupon: SellerCoupon) => {
      try {
        const token = getAuthToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers['x-auth-token'] = token;
        const res = await fetch(`/api/seller/coupons/${coupon.id}`, {
          method: 'PUT', headers, credentials: 'include',
          body: JSON.stringify({ isActive: !coupon.isActive }),
        });
        if (res.ok) fetchCoupons();
      } catch { /* silent */ }
    };

    const getCouponValueDisplay = (coupon: SellerCoupon) => {
      if (coupon.type === 'PERCENTAGE') return `${coupon.value}%`;
      if (coupon.type === 'FIXED_AMOUNT') return fmt(coupon.value);
      if (coupon.type === 'FREE_SHIPPING') return tr('promo.type.FREE_SHIPPING');
      return String(coupon.value);
    };

    const sendPromoBroadcast = async () => {
      if (!promoBroadcastForm.couponId) {
        toast.error(tr('seller.selectCoupon'));
        return;
      }
      setSendingPromo(true);
      try {
        const token = getAuthToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers['x-auth-token'] = token;
        const res = await fetch('/api/newsletter/send-promo', {
          method: 'POST', headers, credentials: 'include',
          body: JSON.stringify(promoBroadcastForm),
        });
        const data = await res.json();
        if (data.success) {
          const count = data.data?.sentCount || 0;
          toast.success(tr('seller.promoSent').replace('{count}', String(count)));
          setPromoBroadcastForm(f => ({ ...f, couponId: '', customMessage: '' }));
        } else {
          toast.error(data.error || tr('common.error'));
        }
      } catch {
        toast.error(tr('auth.networkError'));
      }
      setSendingPromo(false);
    };

    const audienceOptions = [
      { value: 'ALL_SUBSCRIBERS', label: tr('seller.audience.ALL_SUBSCRIBERS') },
      { value: 'TOP_BUYERS', label: tr('seller.audience.TOP_BUYERS') },
      { value: 'RECENT_SUBSCRIBERS', label: tr('seller.audience.RECENT_SUBSCRIBERS') },
      { value: 'INACTIVE_BUYERS', label: tr('seller.audience.INACTIVE_BUYERS') },
    ];

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">{tr('seller.coupons')}</h2>
            <p className="text-muted-foreground">{coupons.length} {tr('seller.couponsListed')}</p>
          </div>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={openAddCoupon}>
            <Plus className="size-4 mr-2" /> {tr('seller.addCoupon')}
          </Button>
        </div>

        {/* Coupon Table */}
        {coupons.length === 0 ? (
          <EmptyState
            icon={<Tag className="size-16" strokeWidth={1} />}
            title={tr('seller.noCoupons')}
            description={tr('seller.noCouponsDesc')}
            actionLabel={tr('seller.addCoupon')}
            onAction={openAddCoupon}
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{tr('seller.couponCode')}</TableHead>
                      <TableHead>{tr('seller.couponType')}</TableHead>
                      <TableHead>{tr('seller.couponValue')}</TableHead>
                      <TableHead>{tr('seller.couponMinPurchase')}</TableHead>
                      <TableHead>{tr('seller.couponUsage')}</TableHead>
                      <TableHead>{tr('seller.couponDates')}</TableHead>
                      <TableHead>{tr('seller.couponStatus')}</TableHead>
                      <TableHead className="text-right">{tr('seller.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {coupons.map((coupon) => {
                      const now = new Date();
                      const start = new Date(coupon.startDate);
                      const end = new Date(coupon.endDate);
                      const isCurrentlyRunning = coupon.isActive && start <= now && end >= now;
                      const isExpired = end < now;
                      return (
                        <TableRow key={coupon.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Tag className="size-3.5 text-blue-600" />
                              <span className="font-mono font-semibold text-sm">{coupon.code}</span>
                            </div>
                            {coupon.description && (
                              <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[160px]">{coupon.description}</p>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-xs">
                              {tr(`promo.type.${coupon.type}`) || coupon.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-semibold text-blue-700">
                            {getCouponValueDisplay(coupon)}
                          </TableCell>
                          <TableCell className="text-sm">
                            {coupon.minPurchase > 0 ? fmt(coupon.minPurchase) : '—'}
                          </TableCell>
                          <TableCell className="text-sm">
                            <span className="font-medium">{coupon.usedCount}</span>
                            <span className="text-muted-foreground"> / {coupon.maxUses || '∞'}</span>
                          </TableCell>
                          <TableCell>
                            <div className="text-xs space-y-0.5">
                              <div className="flex items-center gap-1">
                                <Calendar className="size-3 text-blue-500" />
                                <span>{fmtDate(coupon.startDate)}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Calendar className="size-3 text-red-400" />
                                <span>{fmtDate(coupon.endDate)}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={`border text-xs ${
                              isCurrentlyRunning ? 'bg-blue-100 text-blue-700 border-blue-200' :
                              isExpired ? 'bg-gray-100 text-slate-500 border-gray-200' :
                              !coupon.isActive ? 'bg-gray-100 text-slate-600 border-gray-200' :
                              'bg-yellow-100 text-yellow-700 border-yellow-200'
                            }`}>
                              {isCurrentlyRunning ? tr('common.active') :
                               isExpired ? (language === 'fr' ? 'Expiré' : 'Expired') :
                               !coupon.isActive ? tr('common.inactive') :
                               (language === 'fr' ? 'Planifié' : 'Scheduled')}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost" size="icon" className="size-8"
                                onClick={() => toggleCouponActive(coupon)}
                                title={coupon.isActive ? tr('common.inactive') : tr('common.active')}
                              >
                                {coupon.isActive ? (
                                  <ToggleRight className="size-4 text-blue-500" />
                                ) : (
                                  <ToggleLeft className="size-4 text-muted-foreground" />
                                )}
                              </Button>
                              <Button variant="ghost" size="icon" className="size-8" onClick={() => {
                                setSendCouponTarget({ id: coupon.id, code: coupon.code });
                                setSendCouponForm({ userId: '', motif: '', customMotif: '', message: '' });
                                setClientSearchQuery('');
                                setClientOnlyBuyers(false);
                                setSelectedClient(null);
                                setClientSearchResults([]);
                                setSendCouponDialogOpen(true);
                                // Load initial client list (most recent clients / buyers)
                                setTimeout(() => fetchClients('', false), 50);
                              }} title={language === 'fr' ? 'Envoyer à un client' : 'Send to client'}>
                                <Send className="size-4 text-purple-500" />
                              </Button>
                              <Button variant="ghost" size="icon" className="size-8" onClick={() => openEditCoupon(coupon)} title={tr('common.edit')}>
                                <Pencil className="size-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="size-8"
                                onClick={() => deleteCoupon(coupon)}
                                title={tr('common.delete')}
                              >
                                <Trash2 className="size-4 text-red-500" />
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

        {/* Coupon Form Dialog */}
        <Dialog open={couponDialogOpen} onOpenChange={setCouponDialogOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Tag className="size-5 text-blue-600" />
                {editingCoupon ? tr('seller.editCoupon') : tr('seller.addCoupon')}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>{tr('seller.couponCode')} *</Label>
                  <Input
                    value={couponForm.code}
                    onChange={(e) => setCouponForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                    placeholder={tr('seller.couponCodePlaceholder')}
                    disabled={!!editingCoupon}
                    className={editingCoupon ? 'bg-muted' : ''}
                  />
                  {editingCoupon && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {language === 'fr' ? 'Le code ne peut pas être modifié' : 'Code cannot be changed'}
                    </p>
                  )}
                </div>
                <div>
                  <Label>{tr('seller.couponType')} *</Label>
                  <Select value={couponForm.type} onValueChange={(v) => {
                    if (v === 'FREE_SHIPPING') {
                      setCouponForm(f => ({ ...f, type: v, value: '0' }));
                    } else {
                      setCouponForm(f => ({ ...f, type: v }));
                    }
                  }}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PERCENTAGE">{tr('promo.type.PERCENTAGE')}</SelectItem>
                      <SelectItem value="FIXED_AMOUNT">{tr('promo.type.FIXED_AMOUNT')}</SelectItem>
                      <SelectItem value="FREE_SHIPPING">{tr('promo.type.FREE_SHIPPING')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <Label>{tr('seller.couponDescription')}</Label>
                  <Textarea
                    value={couponForm.description}
                    onChange={(e) => setCouponForm(f => ({ ...f, description: e.target.value }))}
                    placeholder={tr('seller.couponDescription')}
                    rows={2}
                  />
                </div>
                {couponForm.type !== 'FREE_SHIPPING' && (
                  <div>
                    <Label>{tr('seller.couponValue')} *</Label>
                    <Input
                      type="number" step="0.01" min="0"
                      value={couponForm.value}
                      onChange={(e) => setCouponForm(f => ({ ...f, value: e.target.value }))}
                      placeholder={couponForm.type === 'PERCENTAGE' ? '0-100' : '0.00'}
                    />
                  </div>
                )}
                {couponForm.type === 'FREE_SHIPPING' && (
                  <div>
                    <Label>{tr('seller.couponValue')}</Label>
                    <Input
                      type="text"
                      value={language === 'fr' ? 'Livraison gratuite' : 'Free shipping'}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                )}
                <div>
                  <Label>{tr('seller.couponMinPurchase')}</Label>
                  <Input
                    type="number" step="0.01" min="0"
                    value={couponForm.minPurchase}
                    onChange={(e) => setCouponForm(f => ({ ...f, minPurchase: e.target.value }))}
                    placeholder="0.00"
                  />
                </div>
                {couponForm.type === 'PERCENTAGE' && (
                  <div>
                    <Label>{tr('seller.couponMaxDiscount')}</Label>
                    <Input
                      type="number" step="0.01" min="0"
                      value={couponForm.maxDiscount}
                      onChange={(e) => setCouponForm(f => ({ ...f, maxDiscount: e.target.value }))}
                      placeholder="0.00"
                    />
                  </div>
                )}
                <div>
                  <Label>{tr('seller.couponMaxUses')}</Label>
                  <Input
                    type="number" min="1"
                    value={couponForm.maxUses}
                    onChange={(e) => setCouponForm(f => ({ ...f, maxUses: e.target.value }))}
                    placeholder={language === 'fr' ? 'Illimité' : 'Unlimited'}
                  />
                </div>
                <div>
                  <Label>{tr('seller.couponStartDate')} *</Label>
                  <Input type="date" value={couponForm.startDate} onChange={(e) => setCouponForm(f => ({ ...f, startDate: e.target.value }))} />
                </div>
                <div>
                  <Label>{tr('seller.couponEndDate')} *</Label>
                  <Input type="date" value={couponForm.endDate} onChange={(e) => setCouponForm(f => ({ ...f, endDate: e.target.value }))} />
                </div>
                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={couponForm.isActive} onChange={(e) => setCouponForm(f => ({ ...f, isActive: e.target.checked }))} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm">{tr('seller.activeLabel')}</span>
                  </label>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCouponDialogOpen(false)}>{tr('common.cancel')}</Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={saveCoupon} disabled={savingCoupon}>
                {savingCoupon ? <Loader2 className="size-4 mr-2 animate-spin" /> : null}
                {editingCoupon ? tr('seller.saveChanges') : tr('seller.addCoupon')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Send Coupon to Client Dialog */}
        <Dialog open={sendCouponDialogOpen} onOpenChange={setSendCouponDialogOpen}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Send className="size-5 text-purple-600" />
                {language === 'fr' ? 'Envoyer à un client' : 'Send to client'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              {sendCouponTarget && (
                <div className="p-3 bg-muted/50 rounded-lg flex items-center gap-2">
                  <Tag className="size-4 text-blue-600" />
                  <span className="text-sm text-muted-foreground">
                    {language === 'fr' ? 'Code promo :' : 'Coupon code:'}
                  </span>
                  <span className="font-mono font-semibold text-sm">{sendCouponTarget.code}</span>
                </div>
              )}

              {/* Selected client info card */}
              {selectedClient ? (
                <div className="p-4 rounded-lg border-2 border-blue-500 bg-blue-50/50 dark:bg-blue-950/20">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="size-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold shrink-0">
                        {selectedClient.name?.charAt(0)?.toUpperCase() || <User className="size-5" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold truncate">{selectedClient.name}</p>
                          {selectedClient.isBuyer && (
                            <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200">
                              <ShoppingBag className="size-3 mr-1" />
                              {language === 'fr' ? 'Client acheteur' : 'Buyer'}
                            </Badge>
                          )}
                          {!selectedClient.isActive && (
                            <Badge variant="outline" className="text-muted-foreground">
                              {language === 'fr' ? 'Inactif' : 'Inactive'}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <Mail className="size-3 shrink-0" />
                            <span className="truncate">{selectedClient.email}</span>
                          </div>
                          {selectedClient.phone && (
                            <div className="flex items-center gap-1.5">
                              <Phone className="size-3 shrink-0" />
                              <span>{selectedClient.phone}</span>
                            </div>
                          )}
                          {selectedClient.isBuyer && (
                            <div className="flex items-center gap-1.5">
                              <ShoppingBag className="size-3 shrink-0" />
                              <span>
                                {selectedClient.ordersCount} {language === 'fr' ? 'commande(s)' : 'order(s)'}
                                {' · '}
                                {fmt(selectedClient.totalSpent)}
                                {selectedClient.lastOrderAt && (
                                  <> {' · '}{language === 'fr' ? 'Dernière :' : 'Last:'} {fmtDate(selectedClient.lastOrderAt)}</>
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-muted-foreground shrink-0"
                      onClick={() => {
                        setSelectedClient(null);
                        setSendCouponForm(f => ({ ...f, userId: '' }));
                      }}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>{language === 'fr' ? 'Sélectionner un client' : 'Select a client'} *</Label>
                    <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="size-3.5 accent-blue-600"
                        checked={clientOnlyBuyers}
                        onChange={(e) => {
                          setClientOnlyBuyers(e.target.checked);
                          fetchClients(clientSearchQuery, e.target.checked);
                        }}
                      />
                      {language === 'fr' ? 'Clients acheteurs uniquement' : 'Buyers only'}
                    </label>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      value={clientSearchQuery}
                      onChange={(e) => handleClientSearchChange(e.target.value)}
                      placeholder={language === 'fr' ? 'Rechercher par nom, email ou téléphone...' : 'Search by name, email or phone...'}
                      className="pl-9"
                    />
                    {isSearchingClients && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 size-4 animate-spin text-muted-foreground" />
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto rounded-lg border border-border bg-background">
                    {clientSearchResults.length === 0 ? (
                      <div className="p-6 text-center text-sm text-muted-foreground">
                        {isSearchingClients
                          ? (language === 'fr' ? 'Recherche...' : 'Searching...')
                          : (language === 'fr' ? 'Aucun client trouvé.' : 'No clients found.')}
                      </div>
                    ) : (
                      <ul className="divide-y divide-border">
                        {clientSearchResults.map((client) => (
                          <li key={client.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedClient(client);
                                setSendCouponForm(f => ({ ...f, userId: client.id }));
                              }}
                              className="w-full text-left p-3 hover:bg-muted/60 transition-colors flex items-start gap-3"
                            >
                              <div className="size-9 rounded-full bg-muted text-foreground flex items-center justify-center font-medium text-sm shrink-0">
                                {client.name?.charAt(0)?.toUpperCase() || <User className="size-4" />}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-medium text-sm truncate">{client.name}</span>
                                  {client.isBuyer && (
                                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200 py-0 px-1.5 text-[10px]">
                                      <ShoppingBag className="size-2.5 mr-0.5" />
                                      {client.ordersCount}
                                    </Badge>
                                  )}
                                  {!client.isActive && (
                                    <Badge variant="outline" className="py-0 px-1.5 text-[10px] text-muted-foreground">
                                      {language === 'fr' ? 'Inactif' : 'Inactive'}
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-xs text-muted-foreground truncate flex items-center gap-1">
                                  <Mail className="size-3 shrink-0" />
                                  {client.email}
                                </div>
                                {client.phone && (
                                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Phone className="size-3 shrink-0" />
                                    {client.phone}
                                  </div>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground text-right shrink-0">
                                {client.isBuyer ? (
                                  <>
                                    <div className="font-medium text-blue-600">{fmt(client.totalSpent)}</div>
                                    <div>{language === 'fr' ? 'dépensés' : 'spent'}</div>
                                  </>
                                ) : (
                                  <div className="italic">{language === 'fr' ? 'Nouveau' : 'New'}</div>
                                )}
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {language === 'fr'
                      ? 'Astuce : les clients ayant déjà commandé chez vous apparaissent en premier.'
                      : 'Tip: clients who already ordered from you appear first.'}
                  </p>
                </div>
              )}

              <div>
                <Label>{language === 'fr' ? 'Motif' : 'Reason'} *</Label>
                <Select value={sendCouponForm.motif} onValueChange={(v) => setSendCouponForm(f => ({ ...f, motif: v, customMotif: v !== 'CUSTOM' ? '' : f.customMotif }))}>
                  <SelectTrigger>
                    <SelectValue placeholder={language === 'fr' ? 'Sélectionnez un motif' : 'Select a reason'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WELCOME">{language === 'fr' ? 'Bienvenue' : 'Welcome'}</SelectItem>
                    <SelectItem value="LOYALTY">{language === 'fr' ? 'Fidélité' : 'Loyalty'}</SelectItem>
                    <SelectItem value="BIRTHDAY">{language === 'fr' ? 'Anniversaire' : 'Birthday'}</SelectItem>
                    <SelectItem value="SPECIAL_OFFER">{language === 'fr' ? 'Offre spéciale' : 'Special Offer'}</SelectItem>
                    <SelectItem value="RE_ENGAGEMENT">{language === 'fr' ? 'Réengagement' : 'Re-engagement'}</SelectItem>
                    <SelectItem value="CUSTOM">{language === 'fr' ? 'Personnalisé' : 'Custom'}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {sendCouponForm.motif === 'CUSTOM' && (
                <div>
                  <Label>{language === 'fr' ? 'Motif personnalisé' : 'Custom reason'} *</Label>
                  <Input
                    value={sendCouponForm.customMotif}
                    onChange={(e) => setSendCouponForm(f => ({ ...f, customMotif: e.target.value }))}
                    placeholder={language === 'fr' ? 'Entrez le motif personnalisé' : 'Enter custom reason'}
                  />
                </div>
              )}
              <div>
                <Label>{language === 'fr' ? 'Message personnel' : 'Personal message'}</Label>
                <Textarea
                  value={sendCouponForm.message}
                  onChange={(e) => setSendCouponForm(f => ({ ...f, message: e.target.value }))}
                  placeholder={language === 'fr' ? 'Ajoutez un message personnel (optionnel)' : 'Add a personal message (optional)'}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSendCouponDialogOpen(false)}>{tr('common.cancel')}</Button>
              <Button
                className="bg-purple-600 hover:bg-purple-700 text-white"
                disabled={isSendingCoupon || !selectedClient || !sendCouponForm.motif || (sendCouponForm.motif === 'CUSTOM' && !sendCouponForm.customMotif)}
                onClick={async () => {
                  if (!selectedClient) return;
                  setIsSendingCoupon(true);
                  try {
                    const token = getAuthToken();
                    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
                    if (token) headers['x-auth-token'] = token;
                    const res = await fetch('/api/coupon-messages', {
                      method: 'POST',
                      headers,
                      credentials: 'include',
                      body: JSON.stringify({
                        userId: selectedClient.id,
                        couponId: sendCouponTarget?.id,
                        couponCode: sendCouponTarget?.code,
                        motif: sendCouponForm.motif,
                        customMotif: sendCouponForm.motif === 'CUSTOM' ? sendCouponForm.customMotif : undefined,
                        message: sendCouponForm.message || undefined,
                      }),
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success) {
                      throw new Error(data.error || 'Failed to send coupon');
                    }
                    toast.success(language === 'fr' ? `Code promo envoyé à ${selectedClient.name} !` : `Coupon sent to ${selectedClient.name}!`);
                    setSendCouponDialogOpen(false);
                    setSendCouponTarget(null);
                    setSendCouponForm({ userId: '', motif: '', customMotif: '', message: '' });
                    setSelectedClient(null);
                    setClientSearchQuery('');
                    setClientSearchResults([]);
                  } catch (err: unknown) {
                    const errorMsg = err instanceof Error ? err.message : (language === 'fr' ? 'Erreur lors de l\'envoi' : 'Failed to send');
                    toast.error(errorMsg);
                  } finally {
                    setIsSendingCoupon(false);
                  }
                }}
              >
                {isSendingCoupon ? <Loader2 className="size-4 mr-2 animate-spin" /> : <Send className="size-4 mr-2" />}
                {language === 'fr' ? 'Envoyer' : 'Send'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Promo Broadcast Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Bell className="size-5 text-purple-600" />
              {tr('seller.sendPromoCodes')}
            </CardTitle>
            <p className="text-sm text-muted-foreground">{tr('seller.sendPromoCodesDesc')}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Newsletter Stats */}
            {newsletterStats && (
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600">{newsletterStats.totalSubscribers}</p>
                  <p className="text-xs text-muted-foreground">{tr('seller.totalSubscribers')}</p>
                </div>
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-2xl font-bold text-teal-600">{newsletterStats.activeSubscribers}</p>
                  <p className="text-xs text-muted-foreground">{tr('seller.activeSubscribers')}</p>
                </div>
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-2xl font-bold text-purple-600">{newsletterStats.recentSubscribers}</p>
                  <p className="text-xs text-muted-foreground">{tr('seller.recentSubscribers')}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>{tr('seller.selectCoupon')} *</Label>
                <Select value={promoBroadcastForm.couponId} onValueChange={(v) => setPromoBroadcastForm(f => ({ ...f, couponId: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder={tr('seller.selectCoupon')} />
                  </SelectTrigger>
                  <SelectContent>
                    {coupons.filter(c => c.isActive).map((coupon) => (
                      <SelectItem key={coupon.id} value={coupon.id}>
                        <span className="font-mono">{coupon.code}</span>
                        <span className="text-muted-foreground ml-2">({getCouponValueDisplay(coupon)})</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{tr('seller.targetAudience')} *</Label>
                <Select value={promoBroadcastForm.targetAudience} onValueChange={(v) => setPromoBroadcastForm(f => ({ ...f, targetAudience: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {audienceOptions.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label>{tr('seller.customMessage')}</Label>
                <Textarea
                  value={promoBroadcastForm.customMessage}
                  onChange={(e) => setPromoBroadcastForm(f => ({ ...f, customMessage: e.target.value }))}
                  placeholder={tr('seller.customMessagePlaceholder')}
                  rows={3}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                className="bg-purple-600 hover:bg-purple-700 text-white"
                onClick={sendPromoBroadcast}
                disabled={sendingPromo || !promoBroadcastForm.couponId}
              >
                {sendingPromo ? <Loader2 className="size-4 mr-2 animate-spin" /> : <Send className="size-4 mr-2" />}
                {sendingPromo ? tr('seller.sending') : tr('seller.sendBtn')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // ============================================
  // NOTIFICATIONS
  // ============================================
  const renderNotifications = () => {
    const { unreadCount: storeUnreadCount, markNotificationRead, markAllNotificationsRead, loadNotifications: refreshNotifs } = useStore.getState();

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">{tr('notif.title')}</h2>
            <p className="text-muted-foreground">
              {storeUnreadCount} {tr('notif.unread')}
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
              {tr('notif.markAllRead')}
            </Button>
          )}
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="size-16" strokeWidth={1} />}
            title={tr('notif.noNotifications')}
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
  // SETTINGS
  // ============================================
  const renderSettings = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">{tr('seller.shopSettings')}</h2>

      {/* ============================================ */}
      {/* PERSONAL ACCOUNT (name/email/phone/avatar + password change) */}
      {/* ============================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Avatar card */}
        <Card className="lg:col-span-1">
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="relative mb-4">
              <Avatar className="size-24">
                {user?.image ? <AvatarImage src={user.image} alt={user?.name || 'avatar'} /> : null}
                <AvatarFallback className="bg-blue-100 text-blue-700 text-2xl font-bold">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploadingAvatar}
                aria-label={language === 'fr' ? 'Changer la photo' : 'Change photo'}
                className="absolute bottom-0 right-0 size-7 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-md border-2 border-background disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {uploadingAvatar ? <Loader2 className="size-3.5 animate-spin" /> : <Camera className="size-3.5" />}
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
              />
            </div>
            <h3 className="text-lg font-bold">{user?.name || '—'}</h3>
            <p className="text-sm text-muted-foreground truncate w-full">{user?.email}</p>
            {user?.phone ? (
              <p className="text-sm text-muted-foreground truncate w-full">{user.phone}</p>
            ) : null}
            <Badge className="mt-2 bg-blue-100 text-blue-700 border-blue-200 border">
              {user?.role || 'SELLER'}
            </Badge>
            <div className="w-full mt-4">
              <Badge
                className={`w-full justify-center ${user?.isActive ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-red-50 text-red-700 border-red-200'} border`}
              >
                {user?.isActive
                  ? (language === 'fr' ? 'Actif' : 'Active')
                  : (language === 'fr' ? 'Inactif' : 'Inactive')}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Account details + password change card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="size-5 text-blue-600" />
              {language === 'fr' ? 'Compte personnel' : 'Personal Account'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="flex items-center gap-1">
                  <User className="size-3" />
                  {language === 'fr' ? 'Nom complet' : 'Full name'}
                </Label>
                <Input
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder={language === 'fr' ? 'Votre nom complet' : 'Your full name'}
                />
              </div>
              <div>
                <Label className="flex items-center gap-1">
                  <Mail className="size-3" />
                  {language === 'fr' ? 'E-mail' : 'Email'}
                </Label>
                <Input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder={language === 'fr' ? 'vous@exemple.com' : 'you@example.com'}
                />
              </div>
              <div className="sm:col-span-2">
                <Label className="flex items-center gap-1">
                  <Phone className="size-3" />
                  {language === 'fr' ? 'Téléphone' : 'Phone'}
                </Label>
                <Input
                  value={phoneValue}
                  onChange={(e) => setPhoneValue(e.target.value)}
                  placeholder="+261 34 12 345 67"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                onClick={handleSaveProfile}
                disabled={savingProfile}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {savingProfile ? <Loader2 className="size-4 animate-spin mr-2" /> : <Check className="size-4 mr-2" />}
                {language === 'fr' ? 'Enregistrer le profil' : 'Save profile'}
              </Button>
            </div>

            <Separator className="my-6" />

            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="size-4 text-blue-600" />
              {language === 'fr' ? 'Changer le mot de passe' : 'Change Password'}
            </CardTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label>{language === 'fr' ? 'Mot de passe actuel' : 'Current password'}</Label>
                <Input
                  type="password"
                  placeholder={language === 'fr' ? '••••••••' : '••••••••'}
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))}
                />
              </div>
              <div>
                <Label>{language === 'fr' ? 'Nouveau mot de passe' : 'New password'}</Label>
                <Input
                  type="password"
                  placeholder={language === 'fr' ? 'Au moins 6 caractères' : 'At least 6 characters'}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))}
                />
              </div>
              <div>
                <Label>{language === 'fr' ? 'Confirmer le mot de passe' : 'Confirm new password'}</Label>
                <Input
                  type="password"
                  placeholder={language === 'fr' ? '••••••••' : '••••••••'}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button
                onClick={handleUpdatePassword}
                disabled={savingPassword}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {savingPassword ? <Loader2 className="size-4 animate-spin mr-2" /> : <KeyRound className="size-4 mr-2" />}
                {language === 'fr' ? 'Mettre à jour le mot de passe' : 'Update password'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Shop Info */}
        <Card className="lg:col-span-1">
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="size-20 rounded-xl bg-blue-50 flex items-center justify-center mb-4 overflow-hidden">
              {seller?.logo ? (
                <img src={seller.logo} alt={seller.shopName} className="w-full h-full object-cover" />
              ) : (
                <Store className="size-10 text-blue-600" />
              )}
            </div>
            <h3 className="text-lg font-bold">{seller?.shopName || tr('seller.yourShop')}</h3>
            <div className="flex items-center gap-1 mt-1">
              <span className="text-yellow-500">&#9733;</span>
              <span className="text-sm text-muted-foreground">{seller?.rating?.toFixed(1) || '0.0'}</span>
              <span className="text-xs text-muted-foreground">&#8226; {seller?.totalSales || 0} {tr('seller.sales')}</span>
            </div>
            <Badge className={`mt-2 ${seller?.isApproved ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-yellow-100 text-yellow-700 border-yellow-200'} border`}>
              {seller?.isApproved ? tr('seller.approved') : tr('seller.pendingApproval')}
            </Badge>
          </CardContent>
        </Card>

        {/* Settings Form (editable shop name/description/logo/banner) */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="size-5 text-blue-600" />
              {tr('seller.shopDetails')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>{tr('seller.shopName')}</Label>
                <Input
                  value={shopInfoForm.shopName}
                  onChange={(e) => setShopInfoForm((f) => ({ ...f, shopName: e.target.value }))}
                  placeholder={language === 'fr' ? 'Nom de la boutique' : 'Shop name'}
                />
              </div>
              <div>
                <Label>{tr('seller.ownerEmail')}</Label>
                <Input value={user?.email || ''} disabled className="bg-muted" />
                <p className="text-xs text-muted-foreground mt-1">
                  {language === 'fr'
                    ? "Modifiable dans la section Compte personnel ci-dessus"
                    : 'Editable in the Personal Account section above'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <Label>{tr('seller.shopDescriptionLabel')}</Label>
                <Textarea
                  value={shopInfoForm.shopDescription}
                  onChange={(e) => setShopInfoForm((f) => ({ ...f, shopDescription: e.target.value }))}
                  rows={3}
                  placeholder={language === 'fr' ? 'Décrivez votre boutique...' : 'Describe your shop...'}
                />
              </div>
              <div className="sm:col-span-2">
                <Label>{tr('seller.shopLogoUrl')}</Label>
                <div className="flex gap-2">
                  <Input
                    value={shopInfoForm.shopLogo}
                    onChange={(e) => setShopInfoForm((f) => ({ ...f, shopLogo: e.target.value }))}
                    placeholder={language === 'fr' ? 'https://...' : 'https://...'}
                    className="flex-1"
                  />
                  <input
                    ref={shopLogoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleShopImageUpload(e, 'shopLogo')}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-blue-200 text-blue-700 hover:bg-blue-50 shrink-0"
                    disabled={uploadingShopLogo}
                    onClick={() => shopLogoInputRef.current?.click()}
                  >
                    {uploadingShopLogo ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
                    <span className="ml-1 hidden sm:inline">{language === 'fr' ? 'Téléverser' : 'Upload'}</span>
                  </Button>
                </div>
              </div>
              <div className="sm:col-span-2">
                <Label>{tr('seller.shopBannerUrl')}</Label>
                <div className="flex gap-2">
                  <Input
                    value={shopInfoForm.shopBanner}
                    onChange={(e) => setShopInfoForm((f) => ({ ...f, shopBanner: e.target.value }))}
                    placeholder={language === 'fr' ? 'https://...' : 'https://...'}
                    className="flex-1"
                  />
                  <input
                    ref={shopBannerInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleShopImageUpload(e, 'shopBanner')}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-blue-200 text-blue-700 hover:bg-blue-50 shrink-0"
                    disabled={uploadingShopBanner}
                    onClick={() => shopBannerInputRef.current?.click()}
                  >
                    {uploadingShopBanner ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
                    <span className="ml-1 hidden sm:inline">{language === 'fr' ? 'Téléverser' : 'Upload'}</span>
                  </Button>
                </div>
                {/* Banner preview */}
                {shopInfoForm.shopBanner ? (
                  <div className="mt-2 rounded-lg overflow-hidden border border-blue-100 max-h-32">
                    <img src={shopInfoForm.shopBanner} alt="banner preview" className="w-full h-full object-cover" />
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                onClick={handleSaveShopInfo}
                disabled={savingShopInfo}
                className="bg-blue-600 hover:bg-blue-700 text-white min-w-[180px]"
              >
                {savingShopInfo ? <Loader2 className="size-4 animate-spin mr-2" /> : <Store className="size-4 mr-2" />}
                {language === 'fr' ? 'Enregistrer la boutique' : 'Save shop info'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Shop Address & Delivery Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="size-5 text-blue-600" />
            {language === 'fr' ? 'Adresse du boutique & Livraison' : 'Shop Address & Delivery'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Shop Address Section */}
          <div>
            <h3 className="text-base font-semibold mb-3 flex items-center gap-2">
              <Store className="size-4 text-blue-600" />
              {language === 'fr' ? 'Adresse du boutique' : 'Shop Address'}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {language === 'fr'
                ? "L'adresse de votre boutique détermine le mode de livraison (en ville ou en province) pour vos clients."
                : "Your shop address determines the delivery mode (city or province) for your customers."}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label>{language === 'fr' ? 'Rue / Adresse' : 'Street / Address'}</Label>
                <Input
                  value={deliverySettings.shopStreet}
                  onChange={(e) => setDeliverySettings(s => ({ ...s, shopStreet: e.target.value }))}
                  placeholder={language === 'fr' ? 'Ex: Lot 123 Analakely' : 'e.g. Lot 123 Analakely'}
                />
              </div>
              <div>
                <Label>{language === 'fr' ? 'Ville *' : 'City *'}</Label>
                <Input
                  value={deliverySettings.shopCity}
                  onChange={(e) => setDeliverySettings(s => ({ ...s, shopCity: e.target.value }))}
                  placeholder={language === 'fr' ? 'Ex: Antananarivo' : 'e.g. Antananarivo'}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {language === 'fr'
                    ? 'Les clients dans la même ville paieront le tarif "en ville"'
                    : 'Customers in the same city will pay the "city" rate'}
                </p>
              </div>
              <div>
                <Label>{language === 'fr' ? 'Province / Région' : 'Province / Region'}</Label>
                <Input
                  value={deliverySettings.shopProvince}
                  onChange={(e) => setDeliverySettings(s => ({ ...s, shopProvince: e.target.value }))}
                  placeholder={language === 'fr' ? 'Ex: Analamanga' : 'e.g. Analamanga'}
                />
              </div>
              <div>
                <Label>{language === 'fr' ? 'Code postal' : 'Zip code'}</Label>
                <Input
                  value={deliverySettings.shopZipCode}
                  onChange={(e) => setDeliverySettings(s => ({ ...s, shopZipCode: e.target.value }))}
                  placeholder={language === 'fr' ? 'Ex: 101' : 'e.g. 101'}
                />
              </div>
              <div>
                <Label>{language === 'fr' ? 'Pays' : 'Country'}</Label>
                <Input
                  value={deliverySettings.shopCountry}
                  onChange={(e) => setDeliverySettings(s => ({ ...s, shopCountry: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Delivery Pricing Section */}
          <div>
            <h3 className="text-base font-semibold mb-3 flex items-center gap-2">
              <Truck className="size-4 text-blue-600" />
              {language === 'fr' ? 'Tarifs de livraison' : 'Delivery Pricing'}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {language === 'fr'
                ? 'Définissez les prix de livraison en fonction de la zone de destination du client.'
                : 'Set delivery prices based on the customer\'s destination zone.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="flex items-center gap-1">
                  <PackageCheck className="size-3.5 text-blue-600" />
                  {language === 'fr' ? 'Livraison en ville (Ar)' : 'City delivery (Ar)'}
                </Label>
                <Input
                  type="number"
                  value={deliverySettings.deliveryPriceCity}
                  onChange={(e) => setDeliverySettings(s => ({ ...s, deliveryPriceCity: parseFloat(e.target.value) || 0 }))}
                  min={0}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {language === 'fr'
                    ? 'Même ville que votre boutique'
                    : 'Same city as your shop'}
                </p>
              </div>
              <div>
                <Label className="flex items-center gap-1">
                  <Truck className="size-3.5 text-orange-600" />
                  {language === 'fr' ? 'Livraison en province (Ar)' : 'Province delivery (Ar)'}
                </Label>
                <Input
                  type="number"
                  value={deliverySettings.deliveryPriceProvince}
                  onChange={(e) => setDeliverySettings(s => ({ ...s, deliveryPriceProvince: parseFloat(e.target.value) || 0 }))}
                  min={0}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {language === 'fr'
                    ? 'Hors de votre ville (province)'
                    : 'Outside your city (province)'}
                </p>
              </div>
              <div>
                <Label className="flex items-center gap-1">
                  <DollarSign className="size-3.5 text-green-600" />
                  {language === 'fr' ? 'Livraison gratuite dès (Ar)' : 'Free delivery from (Ar)'}
                </Label>
                <Input
                  type="number"
                  value={deliverySettings.freeDeliveryThreshold}
                  onChange={(e) => setDeliverySettings(s => ({ ...s, freeDeliveryThreshold: parseFloat(e.target.value) || 0 }))}
                  min={0}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {language === 'fr'
                    ? `Livraison gratuite si le total dépasse ce montant`
                    : 'Free delivery if total exceeds this amount'}
                </p>
              </div>
            </div>

            {/* Preview */}
            <div className="mt-4 p-4 bg-blue-50/50 rounded-lg border border-blue-100">
              <p className="text-sm font-medium text-blue-800 mb-2">
                {language === 'fr' ? 'Aperçu des tarifs :' : 'Pricing preview:'}
              </p>
              <div className="space-y-1 text-sm text-blue-700">
                <p>• {language === 'fr' ? 'En ville' : 'City'}: <span className="font-semibold">{fmt(deliverySettings.deliveryPriceCity)}</span></p>
                <p>• {language === 'fr' ? 'En province' : 'Province'}: <span className="font-semibold">{fmt(deliverySettings.deliveryPriceProvince)}</span></p>
                <p>• {language === 'fr' ? 'Gratuit dès' : 'Free from'}: <span className="font-semibold">{fmt(deliverySettings.freeDeliveryThreshold)}</span></p>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleSaveDeliverySettings}
              disabled={savingDeliverySettings}
              className="bg-blue-600 hover:bg-blue-700 text-white min-w-[180px]"
            >
              {savingDeliverySettings ? (
                <Loader2 className="size-4 animate-spin mr-2" />
              ) : (
                <PackageCheck className="size-4 mr-2" />
              )}
              {language === 'fr' ? 'Enregistrer les paramètres' : 'Save settings'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // ============================================
  // MAIN RENDER
  // ============================================
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-background border-r transform transition-transform duration-200 lg:relative lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="p-4 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Store className="size-5 text-blue-600" />
                <span className="font-semibold text-blue-700">{seller?.shopName || tr('seller.dashboard')}</span>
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
              {tr('seller.backToStore')}
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center gap-3 p-4 border-b bg-background sticky top-0 z-30">
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
            <Menu className="size-5" />
          </Button>
          <h1 className="font-semibold">{tr('seller.dashboard')}</h1>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-8 max-w-6xl">
          {renderContent()}
        </div>
      </main>

      {/* New Category Dialog */}
      <Dialog open={newCategoryDialogOpen} onOpenChange={setNewCategoryDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="size-5 text-blue-600" />
              {language === 'fr' ? 'Nouvelle catégorie' : 'New Category'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{language === 'fr' ? 'Nom de la catégorie' : 'Category Name'} *</Label>
              <Input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder={language === 'fr' ? 'Ex: Électronique, Mode...' : 'e.g. Electronics, Fashion...'}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newCategoryName.trim()) handleCreateCategory();
                }}
              />
            </div>
            <div className="space-y-2">
              <Label>{language === 'fr' ? 'Description (optionnel)' : 'Description (optional)'}</Label>
              <Textarea
                value={newCategoryDesc}
                onChange={(e) => setNewCategoryDesc(e.target.value)}
                placeholder={language === 'fr' ? 'Description courte de la catégorie...' : 'Short description of the category...'}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setNewCategoryDialogOpen(false)}>
              {language === 'fr' ? 'Annuler' : 'Cancel'}
            </Button>
            <Button
              onClick={handleCreateCategory}
              disabled={savingNewCategory || !newCategoryName.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {savingNewCategory ? (
                <Loader2 className="size-4 animate-spin mr-2" />
              ) : (
                <Plus className="size-4 mr-2" />
              )}
              {language === 'fr' ? 'Créer' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
