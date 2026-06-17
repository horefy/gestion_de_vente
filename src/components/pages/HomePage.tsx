'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  ShoppingCart,
  Heart,
  Star,
  TrendingUp,
  Truck,
  ShieldCheck,
  Headphones,
  RotateCcw,
  ArrowRight,
  Sparkles,
  ChevronRight,
  Mail,
  Zap,
  Store,
  Package,
  ShoppingBag,
  ChevronDown,
  ChevronUp,
  Loader2,
  MapPin,
  Phone,
  MessageCircle,
  Clock,
  Flame,
  Trash2,
  Eye,
} from 'lucide-react';
import { ProductGridSkeleton, CategoryCardSkeleton, ProductCardSkeleton } from '@/components/shared/LoadingSkeleton';
import { toast } from 'sonner';

// ============================================
// TYPES
// ============================================
interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  images: string;
  rating: number;
  reviewCount: number;
  seller: { shopName: string };
  category?: { id: string; name: string; slug: string };
  isActive: boolean;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  _count?: { products: number };
}

interface ActivePromotion {
  id: string;
  name: string;
  description?: string;
  type: string;
  value: number;
  scope: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  seller?: { id: string; shopName: string; shopSlug: string } | null;
  category?: { id: string; name: string; slug: string } | null;
}

interface FlashSaleProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number | null;
  images: string;
  discountedPrice: number;
  seller: { shopName: string; shopSlug: string };
}

interface FlashSale {
  id: string;
  name: string;
  description?: string | null;
  type: string;
  value: number;
  startDate: string;
  endDate: string;
  timeLeftSeconds: number;
  discountPercent: number;
  products: FlashSaleProduct[];
}

interface Shop {
  id: string;
  shopName: string;
  shopSlug: string;
  shopDescription?: string;
  shopLogo?: string | null;
  shopBanner?: string | null;
  shopCity?: string | null;
  shopProvince?: string | null;
  shopCountry?: string;
  contactPhone?: string | null;
  contactEmail?: string | null;
  whatsappNumber?: string | null;
  paymentPhone?: string | null;
  rating: number;
  totalSales: number;
  productsCount: number;
  createdAt: string;
}

// ============================================
// CURRENCY FORMATTING
// ============================================
function formatPrice(price: number, lang: string): string {
  const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
  return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
}

// ============================================
// STAR RATING COMPONENT
// ============================================
function StarRating({ rating, count, lang }: { rating: number; count: number; lang: string }) {
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`size-3.5 ${
              star <= Math.round(rating)
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-muted-foreground/30'
            }`}
          />
        ))}
      </div>
      {count > 0 && (
        <span className="text-xs text-muted-foreground ml-0.5">({count})</span>
      )}
    </div>
  );
}

// ============================================
// PRODUCT CARD COMPONENT
// ============================================
function HomeProductCard({
  product,
  lang,
  onAddToCart,
  onAddToWishlist,
}: {
  product: Product;
  lang: string;
  onAddToCart: () => void;
  onAddToWishlist: () => void;
}) {
  const { navigate } = useStore();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);

  const images = JSON.parse(product.images || '[]');
  const img = images[0] || '/placeholder.png';

  const hasDiscount =
    product.comparePrice && product.comparePrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.comparePrice! - product.price) / product.comparePrice!) * 100
      )
    : 0;

  const handleCardClick = () => {
    navigate('product', { id: product.id, slug: product.slug });
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsWishlisted(!isWishlisted);
    onAddToWishlist();
  };

  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart();
  };

  return (
    <div
      onClick={handleCardClick}
      className="group relative rounded-xl border bg-card overflow-hidden transition-all duration-200 hover:shadow-lg hover:shadow-blue-100/50 hover:border-blue-200 cursor-pointer"
    >
      {/* Image Section */}
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={img}
          alt={product.name}
          onLoad={() => setIsImageLoaded(true)}
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-110 ${
            isImageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {!isImageLoaded && (
          <div className="absolute inset-0 bg-muted animate-pulse" />
        )}

        {/* Discount Badge */}
        {hasDiscount && (
          <Badge className="absolute top-2 left-2 bg-blue-600 text-white border-0 text-xs font-semibold shadow-sm">
            {discountPercent}% {t('home.off', lang)}
          </Badge>
        )}

        {/* Quick Actions Overlay */}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-x-2 group-hover:translate-x-0">
          <Button
            size="icon"
            variant="secondary"
            className="size-8 rounded-full shadow-md bg-white/90 hover:bg-white border-0"
            onClick={handleWishlist}
          >
            <Heart
              className={`size-4 transition-colors duration-200 ${
                isWishlisted
                  ? 'fill-red-500 text-red-500'
                  : 'text-muted-foreground'
              }`}
            />
          </Button>
        </div>

        {/* Inactive overlay */}
        {!product.isActive && (
          <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
            <Badge variant="secondary" className="text-xs">
              {t('product.outOfStock', lang)}
            </Badge>
          </div>
        )}
      </div>

      {/* Content Section */}
      <div className="p-3 md:p-4 space-y-2">
        {/* Seller Name */}
        <p className="text-sm text-blue-600 font-semibold truncate">
          <span className="text-blue-500 font-normal text-xs">{t('product.boutique', lang)}:</span>{' '}
          {product.seller.shopName}
        </p>

        {/* Product Name */}
        <h3 className="font-medium text-sm text-foreground line-clamp-2 leading-snug min-h-[2.5rem] group-hover:text-blue-700 transition-colors duration-200">
          {product.name}
        </h3>

        {/* Category Link */}
        {product.category && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate('category', { id: product.category!.id, slug: product.category!.slug });
            }}
            className="text-xs text-muted-foreground hover:text-blue-600 transition-colors truncate block text-left"
          >
            {product.category.name}
          </button>
        )}

        {/* Rating */}
        <StarRating rating={product.rating} count={product.reviewCount} lang={lang} />

        {/* Price */}
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-foreground">
            {formatPrice(product.price, lang)}
          </span>
          {hasDiscount && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(product.comparePrice!, lang)}
            </span>
          )}
        </div>

        {/* Add to Cart Button - 44px minimum touch target */}
        <Button
          onClick={handleAddToCartClick}
          disabled={!product.isActive}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11 text-sm gap-2 mt-1"
          aria-label={`${t('product.addToCart', lang)} - ${product.name}`}
        >
          <ShoppingCart className="size-4" />
          {t('product.addToCart', lang)}
        </Button>
      </div>
    </div>
  );
}

// ============================================
// CATEGORY CARD COMPONENT
// ============================================
function HomeCategoryCard({
  category,
  lang,
}: {
  category: Category;
  lang: string;
}) {
  const { navigate } = useStore();
  const productCount = category._count?.products ?? 0;

  const handleClick = () => {
    navigate('category', { id: category.id, slug: category.slug });
  };

  return (
    <button
      onClick={handleClick}
      className="group relative flex flex-col items-center justify-center rounded-xl border bg-card p-6 transition-all duration-200 hover:scale-[1.03] hover:shadow-lg hover:shadow-blue-100/50 hover:border-blue-200 cursor-pointer text-center w-full aspect-square overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-100/0 group-hover:from-blue-50/80 group-hover:to-blue-100/40 transition-all duration-300" />
      <div className="relative z-10 flex flex-col items-center gap-3">
        {category.image ? (
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden bg-blue-50 flex items-center justify-center ring-2 ring-blue-100 group-hover:ring-blue-200 transition-all duration-200">
            <img
              src={category.image}
              alt={category.name}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-blue-50 flex items-center justify-center ring-2 ring-blue-100 group-hover:ring-blue-200 group-hover:bg-blue-100 transition-all duration-200">
            {category.icon ? (
              <span className="text-2xl md:text-3xl">{category.icon}</span>
            ) : (
              <Package className="size-7 text-blue-600 group-hover:text-blue-700 transition-colors duration-200" />
            )}
          </div>
        )}
        <h3 className="font-semibold text-foreground text-sm md:text-base line-clamp-1 group-hover:text-blue-700 transition-colors duration-200">
          {category.name}
        </h3>
        <span className="text-xs text-muted-foreground">
          {productCount} {productCount <= 1 ? t('home.product', lang) : t('home.products', lang)}
        </span>
      </div>
    </button>
  );
}

// Skeleton components imported from @/components/shared/LoadingSkeleton

// ============================================
// SHOP CARD MINI - Carte boutique pour la home page
// ============================================
function ShopCardMini({ shop, lang }: { shop: Shop; lang: string }) {
  const { navigate } = useStore();

  const handleVisit = () => {
    navigate('shop', { slug: shop.shopSlug });
  };

  return (
    <Card className="group overflow-hidden border-blue-100 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-100/50 transition-all duration-200 cursor-pointer" onClick={handleVisit}>
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-blue-50 to-teal-50">
        {shop.shopBanner || shop.shopLogo ? (
          <img
            src={shop.shopBanner || shop.shopLogo || ''}
            alt={shop.shopName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : null}
        {/* Logo overlay (small circle) */}
        <div className="absolute top-3 left-3 size-12 rounded-full bg-white border-2 border-white shadow-md overflow-hidden flex items-center justify-center">
          {shop.shopLogo ? (
            <img src={shop.shopLogo} alt={shop.shopName} className="w-full h-full object-cover" />
          ) : (
            <Store className="size-6 text-blue-600" />
          )}
        </div>
        {/* Products count badge */}
        <div className="absolute top-3 right-3">
          <Badge className="bg-white/90 text-blue-700 border-0 text-xs font-semibold">
            <Package className="size-3 mr-1" />
            {shop.productsCount}
          </Badge>
        </div>
      </div>

      <CardContent className="p-4 space-y-3">
        <div>
          <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-blue-700 transition-colors">
            {shop.shopName}
          </h3>
          {shop.shopDescription && (
            <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
              {shop.shopDescription}
            </p>
          )}
        </div>

        {/* Location + Rating */}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1 text-muted-foreground">
            {shop.shopCity && (
              <>
                <MapPin className="size-3" />
                <span className="truncate max-w-[100px]">{shop.shopCity}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Star className="size-3 fill-yellow-400 text-yellow-400" />
            <span className="font-medium">{shop.rating?.toFixed(1) || '0.0'}</span>
          </div>
        </div>

        {/* Contact icons */}
        {(shop.contactPhone || shop.contactEmail || shop.whatsappNumber) && (
          <div className="flex items-center gap-1.5 pt-1 border-t">
            {shop.contactPhone && (
              <a
                href={`tel:${shop.contactPhone}`}
                onClick={(e) => e.stopPropagation()}
                className="size-7 rounded-full bg-blue-50 hover:bg-blue-100 flex items-center justify-center transition-colors"
                title={shop.contactPhone}
              >
                <Phone className="size-3.5 text-blue-600" />
              </a>
            )}
            {shop.contactEmail && (
              <a
                href={`mailto:${shop.contactEmail}`}
                onClick={(e) => e.stopPropagation()}
                className="size-7 rounded-full bg-blue-50 hover:bg-blue-100 flex items-center justify-center transition-colors"
                title={shop.contactEmail}
              >
                <Mail className="size-3.5 text-blue-600" />
              </a>
            )}
            {shop.whatsappNumber && (
              <a
                href={`https://wa.me/${shop.whatsappNumber.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="size-7 rounded-full bg-green-50 hover:bg-green-100 flex items-center justify-center transition-colors"
                title={`WhatsApp: ${shop.whatsappNumber}`}
              >
                <MessageCircle className="size-3.5 text-green-600" />
              </a>
            )}
          </div>
        )}

        <Button
          size="sm"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium"
          onClick={(e) => {
            e.stopPropagation();
            handleVisit();
          }}
        >
          <Store className="size-4 mr-1.5" />
          {lang === 'fr' ? 'Visiter' : 'Visit'}
        </Button>
      </CardContent>
    </Card>
  );
}

// ============================================
// FLASH SALE CARD - Carte Vente Flash
// ============================================
function FlashSaleCard({
  product,
  discountPercent,
  lang,
  onAddToCart,
}: {
  product: FlashSaleProduct;
  discountPercent: number;
  lang: string;
  onAddToCart: () => void;
}) {
  const { navigate } = useStore();
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const images = JSON.parse(product.images || '[]');
  const img = images[0] || '/placeholder.png';

  const handleCardClick = () => {
    navigate('product', { id: product.id, slug: product.slug });
  };

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isAdding) return;
    setIsAdding(true);
    try {
      onAddToCart();
    } finally {
      setTimeout(() => setIsAdding(false), 800);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className="group relative w-[200px] sm:w-[220px] shrink-0 rounded-xl overflow-hidden border border-rose-200 bg-card cursor-pointer transition-all duration-200 hover:shadow-lg hover:shadow-rose-100 hover:border-rose-300"
    >
      {/* Image with rose gradient overlay */}
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={img}
          alt={product.name}
          onLoad={() => setIsImageLoaded(true)}
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-110 ${
            isImageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {!isImageLoaded && <div className="absolute inset-0 bg-muted animate-pulse" />}
        {/* Rose gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-rose-600/30 via-transparent to-transparent" />
        {/* Discount badge */}
        <Badge className="absolute top-2 left-2 bg-rose-600 text-white border-0 text-xs font-bold shadow-md">
          -{discountPercent}%
        </Badge>
      </div>

      {/* Content */}
      <div className="p-3 space-y-2">
        <p className="text-[11px] text-blue-600 font-medium truncate">
          {product.seller.shopName}
        </p>
        <h3 className="text-sm font-medium text-foreground line-clamp-1 group-hover:text-rose-700 transition-colors">
          {product.name}
        </h3>

        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-base font-bold text-rose-600">
            {formatPrice(product.discountedPrice, lang)}
          </span>
          {product.comparePrice && product.comparePrice > product.discountedPrice && (
            <span className="text-xs text-muted-foreground line-through">
              {formatPrice(product.comparePrice, lang)}
            </span>
          )}
        </div>

        <Button
          onClick={handleAddToCart}
          disabled={isAdding}
          className="w-full h-9 text-xs gap-1.5 bg-rose-600 hover:bg-rose-700 text-white"
          aria-label={`${lang === 'fr' ? 'Ajouter au panier' : 'Add to cart'} - ${product.name}`}
        >
          {isAdding ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <ShoppingCart className="size-3.5" />
          )}
          {lang === 'fr' ? 'Ajouter au panier' : 'Add to cart'}
        </Button>
      </div>
    </div>
  );
}

// ============================================
// RECENTLY VIEWED CARD - Carte compacte pour produits vus récemment
// ============================================
function RecentlyViewedCard({ product, lang }: { product: Product; lang: string }) {
  const { navigate } = useStore();
  const [isImageLoaded, setIsImageLoaded] = useState(false);

  const images = JSON.parse(product.images || '[]');
  const img = images[0] || '/placeholder.png';

  const handleClick = () => {
    navigate('product', { id: product.id, slug: product.slug });
  };

  return (
    <button
      onClick={handleClick}
      className="group relative w-[160px] sm:w-[180px] shrink-0 rounded-xl overflow-hidden border bg-card cursor-pointer transition-all duration-200 hover:shadow-md hover:border-blue-300 text-left"
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={img}
          alt={product.name}
          onLoad={() => setIsImageLoaded(true)}
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-110 ${
            isImageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {!isImageLoaded && <div className="absolute inset-0 bg-muted animate-pulse" />}
        <div className="absolute top-1.5 right-1.5 size-7 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <Eye className="size-3.5 text-blue-600" />
        </div>
      </div>
      <div className="p-2.5 space-y-1">
        <h3 className="text-xs font-medium text-foreground line-clamp-1 group-hover:text-blue-700 transition-colors">
          {product.name}
        </h3>
        <p className="text-sm font-bold text-blue-700">
          {formatPrice(product.price, lang)}
        </p>
      </div>
    </button>
  );
}

// ============================================
// COUNTDOWN TIMER DISPLAY
// ============================================
function CountdownDisplay({ seconds, lang }: { seconds: number; lang: string }) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="inline-flex items-center gap-1.5 bg-rose-600 text-white rounded-lg px-3 py-1.5 text-sm font-mono font-bold shadow-md">
      <Clock className="size-4 animate-pulse" />
      <span aria-label={lang === 'fr' ? 'Temps restant' : 'Time left'}>
        {pad(h)}:{pad(m)}:{pad(s)}
      </span>
    </div>
  );
}

// ============================================
// MAIN HOME PAGE COMPONENT
// ============================================
export default function HomePage() {
  const { language, navigate, user, addToCart, searchQuery, setSearchQuery, recentlyViewed, clearRecentlyViewed } = useStore();
  const lang = language;

  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [newProducts, setNewProducts] = useState<Product[]>([]);
  const [activePromotions, setActivePromotions] = useState<ActivePromotion[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingShops, setIsLoadingShops] = useState(true);
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [newsletterLoading, setNewsletterLoading] = useState(false);

  // Flash sales state
  const [flashSales, setFlashSales] = useState<FlashSale[]>([]);
  const [flashCountdown, setFlashCountdown] = useState<number>(0);

  // Recently viewed products state
  const [recentlyViewedProducts, setRecentlyViewedProducts] = useState<Product[]>([]);
  const [isLoadingRecentlyViewed, setIsLoadingRecentlyViewed] = useState(false);

  // Best sellers state
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [isLoadingBestSellers, setIsLoadingBestSellers] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, featRes, prodRes, promoRes, shopsRes, flashRes, bestRes] = await Promise.all([
          fetch('/api/categories').then((r) => r.json()),
          fetch('/api/products/featured').then((r) => r.json()),
          fetch('/api/products?limit=8&sort=createdAt&order=desc').then((r) => r.json()),
          fetch('/api/promotions/active?limit=6').then((r) => r.json()),
          fetch('/api/shops?limit=12').then((r) => r.json()),
          fetch('/api/flash-sales').then((r) => r.json()).catch(() => ({ success: false })),
          fetch('/api/products?sort=best-sellers&limit=8').then((r) => r.json()).catch(() => ({ success: false })),
        ]);
        if (catRes.success) setCategories(catRes.data);
        if (featRes.success) setFeaturedProducts(featRes.data);
        if (prodRes.success) setNewProducts(prodRes.data.products || prodRes.data);
        if (promoRes.success && promoRes.data) setActivePromotions(promoRes.data.promotions || []);
        if (shopsRes.success && shopsRes.data) setShops(shopsRes.data);
        if (flashRes.success && Array.isArray(flashRes.data)) {
          setFlashSales(flashRes.data);
          // Initialize countdown from the soonest-ending flash sale
          if (flashRes.data.length > 0) {
            setFlashCountdown(flashRes.data[0].timeLeftSeconds);
          }
        }
        if (bestRes.success && bestRes.data?.products) {
          setBestSellers(bestRes.data.products);
        }
      } catch (error) {
        console.error('Failed to load home data:', error);
      } finally {
        setIsLoading(false);
        setIsLoadingShops(false);
      }
    }
    loadData();
  }, []);

  // Countdown timer: update every second until 0
  useEffect(() => {
    if (flashSales.length === 0) return;
    const timer = setInterval(() => {
      setFlashCountdown((prev) => {
        if (prev <= 1) {
          // Refresh flash sales when the timer expires
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [flashSales]);

  // Fetch recently viewed products when the list of IDs changes
  useEffect(() => {
    if (!recentlyViewed || recentlyViewed.length === 0) {
      setRecentlyViewedProducts([]);
      return;
    }
    let cancelled = false;
    async function loadRecentlyViewed() {
      setIsLoadingRecentlyViewed(true);
      try {
        const ids = recentlyViewed.slice(0, 8).join(',');
        const res = await fetch(`/api/products?ids=${encodeURIComponent(ids)}&limit=8`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success && data.data?.products) {
          // Re-sort products to match the localStorage order (most recent first)
          const orderMap = new Map(recentlyViewed.map((id, idx) => [id, idx]));
          const sorted = [...data.data.products].sort((a, b) => {
            const ai = orderMap.has(a.id) ? orderMap.get(a.id)! : 999;
            const bi = orderMap.has(b.id) ? orderMap.get(b.id)! : 999;
            return ai - bi;
          });
          setRecentlyViewedProducts(sorted);
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setIsLoadingRecentlyViewed(false);
      }
    }
    loadRecentlyViewed();
    return () => { cancelled = true; };
  }, [recentlyViewed]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate('search', { q: searchQuery.trim() });
    }
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setNewsletterLoading(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'WEBSITE' }),
      });
      const data = await res.json();
      if (data.success) {
        setIsSubscribed(true);
        setEmail('');
        toast.success(data.message || t('home.newsletterSubscribed', lang));
        setTimeout(() => setIsSubscribed(false), 5000);
      } else {
        toast.error(data.error || 'Subscription failed');
      }
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setNewsletterLoading(false);
    }
  };

  const handleAddToCart = useCallback(
    (product: Product) => {
      if (!user) {
        navigate('auth');
        return;
      }
      addToCart(product.id);
    },
    [user, addToCart, navigate]
  );

  const handleAddToWishlist = useCallback(
    (product: Product) => {
      if (!user) {
        navigate('auth');
        return;
      }
      const token = localStorage.getItem('marketzone_auth_token');
      fetch('/api/wishlist/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'x-auth-token': token } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ productId: product.id }),
      });
    },
    [user, navigate]
  );

  // Flash sale add-to-cart handler - adds the product and shows a sonner toast
  const handleFlashSaleAddToCart = useCallback(
    async (product: FlashSaleProduct) => {
      if (!user) {
        navigate('auth');
        return;
      }
      try {
        const success = await addToCart(product.id);
        if (success) {
          toast.success(
            lang === 'fr'
              ? `${product.name} ajouté au panier !`
              : `${product.name} added to cart!`
          );
        } else {
          toast.error(lang === 'fr' ? 'Erreur lors de l\'ajout au panier' : 'Failed to add to cart');
        }
      } catch {
        toast.error(lang === 'fr' ? 'Erreur réseau' : 'Network error');
      }
    },
    [user, addToCart, navigate, lang]
  );

  // Clear all recently viewed products
  const handleClearRecentlyViewed = useCallback(() => {
    clearRecentlyViewed();
    setRecentlyViewedProducts([]);
    toast.success(lang === 'fr' ? 'Historique effacé' : 'History cleared');
  }, [clearRecentlyViewed, lang]);

  return (
    <div className="flex flex-col">
      {/* ============================================
          HERO SECTION
          ============================================ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-teal-800">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-72 h-72 bg-white rounded-full -translate-x-1/3 -translate-y-1/3" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full translate-x-1/3 translate-y-1/3" />
          <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-white rounded-full -translate-x-1/2 -translate-y-1/2" />
        </div>

        {/* Decorative dots */}
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
            backgroundSize: '30px 30px',
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 lg:py-24">
          <div className="max-w-3xl mx-auto text-center space-y-6 md:space-y-8">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-4 py-2 text-white/90 text-sm font-medium">
              <Sparkles className="size-4 text-yellow-300" />
              <span>{t('home.hero.badge', lang)}</span>
            </div>

            {/* Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight tracking-tight">
              {t('home.hero.headline', lang)}{' '}
              <span className="text-yellow-300">{t('home.hero.headlineHighlight', lang)}</span>
            </h1>

            {/* Subheadline */}
            <p className="text-base sm:text-lg md:text-xl text-blue-100 max-w-2xl mx-auto">
              {t('home.hero.subtitle', lang)}
            </p>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="max-w-xl mx-auto">
              <div className="relative flex items-center">
                <Search className="absolute left-4 size-5 text-muted-foreground z-10" />
                <Input
                  type="text"
                  placeholder={t('home.hero.searchPlaceholder', lang)}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 pr-4 py-6 text-base rounded-l-xl rounded-r-none border-0 bg-white shadow-lg focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                <Button
                  type="submit"
                  className="h-[52px] px-6 rounded-r-xl rounded-l-none bg-blue-800 hover:bg-blue-900 text-white border-0 shadow-lg"
                >
                  {t('home.hero.searchButton', lang)}
                </Button>
              </div>
            </form>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2">
              <Button
                size="lg"
                onClick={() => navigate('search', { q: '' })}
                className="bg-white text-blue-700 hover:bg-blue-50 font-semibold px-8 h-12 rounded-xl shadow-lg transition-all duration-200 hover:scale-105"
              >
                <ShoppingBag className="size-5 mr-2" />
                {t('home.hero.shopNow', lang)}
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('seller-register')}
                className="border-2 border-white/30 text-white hover:bg-white/10 font-semibold px-8 h-12 rounded-xl bg-transparent transition-all duration-200 hover:scale-105 hover:border-white/50"
              >
                <Store className="size-5 mr-2" />
                {t('nav.sellOnMarket', lang)}
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0 60V30C240 0 480 0 720 30C960 60 1200 60 1440 30V60H0Z" fill="white" />
          </svg>
        </div>
      </section>

      {/* ============================================
          CATEGORY SHOWCASE
          ============================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">
              {t('home.shopByCategory', lang)}
            </h2>
            <p className="text-muted-foreground mt-1 text-sm md:text-base">
              {t('home.shopByCategoryDesc', lang)}
            </p>
          </div>
          <Button
            variant="ghost"
            onClick={() => navigate('search', { q: '' })}
            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-medium gap-1"
          >
            {t('home.viewAll', lang)}
            <ChevronRight className="size-4" />
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <CategoryCardSkeleton key={i} />
            ))}
          </div>
        ) : categories.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
            {categories.slice(0, 8).map((cat) => (
              <HomeCategoryCard key={cat.id} category={cat} lang={lang} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Package className="size-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">{t('home.noCategories', lang)}</p>
          </div>
        )}
      </section>

      {/* ============================================
          FLASH SALES - Ventes Flash avec compte à rebours
          ============================================ */}
      {flashSales.length > 0 && (
        <section className="bg-gradient-to-br from-rose-50 via-orange-50 to-amber-50 border-y border-rose-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
            <div className="flex items-center justify-between mb-6 md:mb-8 gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Zap className="size-6 text-rose-600" />
                  <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                    {lang === 'fr' ? '⚡ Ventes Flash' : '⚡ Flash Sales'}
                  </h2>
                  {flashCountdown > 0 && (
                    <CountdownDisplay seconds={flashCountdown} lang={lang} />
                  )}
                </div>
                <p className="text-muted-foreground text-sm md:text-base">
                  {lang === 'fr'
                    ? 'Profitez de offres exclusives à durée limitée !'
                    : 'Enjoy exclusive limited-time offers!'}
                </p>
              </div>
              <Badge className="bg-rose-100 text-rose-700 border-0 text-xs font-semibold">
                <Flame className="size-3 mr-1" />
                {flashSales.reduce((acc, fs) => acc + fs.products.length, 0)}{' '}
                {lang === 'fr' ? 'produits en promo' : 'deals'}
              </Badge>
            </div>

            {/* Horizontal scrollable row */}
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin -mx-1 px-1">
              {flashSales.flatMap((sale) =>
                sale.products.map((product) => (
                  <FlashSaleCard
                    key={`${sale.id}-${product.id}`}
                    product={product}
                    discountPercent={sale.discountPercent}
                    lang={lang}
                    onAddToCart={() => handleFlashSaleAddToCart(product)}
                  />
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {/* ============================================
          FEATURED PRODUCTS
          ============================================ */}
      <section className="bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          <div className="flex items-center justify-between mb-6 md:mb-8">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="size-5 text-blue-600" />
                <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                  {t('home.featured', lang)}
                </h2>
              </div>
              <p className="text-muted-foreground text-sm md:text-base">
                {t('home.featuredDesc', lang)}
              </p>
            </div>
            <Button
              variant="ghost"
              onClick={() => navigate('search', { q: '' })}
              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-medium gap-1"
            >
              {t('home.viewAll', lang)}
              <ChevronRight className="size-4" />
            </Button>
          </div>

          {isLoading ? (
            <ProductGridSkeleton count={8} />
          ) : featuredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {featuredProducts.slice(0, 8).map((product) => (
                <HomeProductCard
                  key={product.id}
                  product={product}
                  lang={lang}
                  onAddToCart={() => handleAddToCart(product)}
                  onAddToWishlist={() => handleAddToWishlist(product)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <ShoppingBag className="size-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">{t('home.noFeaturedProducts', lang)}</p>
            </div>
          )}
        </div>
      </section>

      {/* ============================================
          RECENTLY VIEWED - Vus récemment
          ============================================ */}
      {recentlyViewedProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12">
          <div className="flex items-center justify-between mb-6 md:mb-8 gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Eye className="size-5 text-blue-600" />
                <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                  {lang === 'fr' ? 'Vus récemment' : 'Recently Viewed'}
                </h2>
              </div>
              <p className="text-muted-foreground text-sm md:text-base">
                {lang === 'fr'
                  ? 'Revenez sur les produits que vous avez consultés'
                  : 'Get back to products you have viewed'}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearRecentlyViewed}
              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-medium gap-1.5"
            >
              <Trash2 className="size-4" />
              {lang === 'fr' ? 'Tout effacer' : 'Clear all'}
            </Button>
          </div>

          {isLoadingRecentlyViewed ? (
            <div className="flex gap-4 overflow-hidden">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="w-[160px] sm:w-[180px] shrink-0 rounded-xl border bg-card overflow-hidden"
                >
                  <div className="aspect-square bg-muted animate-pulse" />
                  <div className="p-2.5 space-y-2">
                    <div className="h-3 w-3/4 bg-muted animate-pulse rounded" />
                    <div className="h-4 w-1/2 bg-muted animate-pulse rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin -mx-1 px-1">
              {recentlyViewedProducts.map((product) => (
                <RecentlyViewedCard key={product.id} product={product} lang={lang} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ============================================
          BEST SELLERS - Meilleures ventes
          ============================================ */}
      <section className="bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          <div className="flex items-center justify-between mb-6 md:mb-8 gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Flame className="size-5 text-orange-500" />
                <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                  {t('home.bestSellers', lang)}
                </h2>
              </div>
              <p className="text-muted-foreground text-sm md:text-base">
                {lang === 'fr'
                  ? 'Les produits les plus populaires chez MarketZone'
                  : 'The most popular products at MarketZone'}
              </p>
            </div>
            <Button
              variant="ghost"
              onClick={() => navigate('search', { q: '' })}
              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-medium gap-1"
            >
              {lang === 'fr' ? 'Voir tout' : 'See all'}
              <ChevronRight className="size-4" />
            </Button>
          </div>

          {isLoadingBestSellers ? (
            <ProductGridSkeleton count={8} />
          ) : bestSellers.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {bestSellers.map((product) => (
                <HomeProductCard
                  key={product.id}
                  product={product}
                  lang={lang}
                  onAddToCart={() => handleAddToCart(product)}
                  onAddToWishlist={() => handleAddToWishlist(product)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <TrendingUp className="size-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">
                {lang === 'fr' ? 'Aucune vente pour le moment' : 'No sales yet'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ============================================
          BOUTIQUES SECTION - Toutes les boutiques
          ============================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Store className="size-5 text-blue-600" />
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                {lang === 'fr' ? 'Nos Boutiques' : 'Our Shops'}
              </h2>
            </div>
            <p className="text-muted-foreground text-sm md:text-base">
              {lang === 'fr'
                ? 'Découvrez toutes nos boutiques et visitez-les pour explorer leurs produits'
                : 'Discover all our shops and visit them to explore their products'}
            </p>
          </div>
          <Button
            variant="ghost"
            onClick={() => navigate('shops')}
            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-medium gap-1"
          >
            {lang === 'fr' ? 'Voir tout' : 'View all'}
            <ChevronRight className="size-4" />
          </Button>
        </div>

        {isLoadingShops ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="overflow-hidden">
                <div className="aspect-[4/3] bg-muted animate-pulse" />
                <CardContent className="p-4 space-y-3">
                  <div className="h-5 w-3/4 bg-muted animate-pulse rounded" />
                  <div className="h-4 w-1/2 bg-muted animate-pulse rounded" />
                  <div className="h-9 w-full bg-muted animate-pulse rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : shops.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {shops.slice(0, 8).map((shop) => (
              <ShopCardMini key={shop.id} shop={shop} lang={lang} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Store className="size-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">
              {lang === 'fr' ? 'Aucune boutique disponible' : 'No shops available'}
            </p>
          </div>
        )}
      </section>

      {/* ============================================
          PROMOTIONS BANNER
          ============================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        {activePromotions.length > 0 ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Zap className="size-5 text-blue-600" />
                  <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                    {t('promo.activePromos', lang)}
                  </h2>
                </div>
                <p className="text-muted-foreground text-sm md:text-base">
                  {activePromotions.length} {activePromotions.length <= 1 ? t('home.product', lang) : t('home.products', lang)} {t('promo.activePromos', lang).toLowerCase()}
                </p>
              </div>
              <Button
                variant="ghost"
                onClick={() => navigate('search', { q: '' })}
                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-medium gap-1"
              >
                {t('home.viewAll', lang)}
                <ChevronRight className="size-4" />
              </Button>
            </div>

            {/* Featured promotion banner */}
            {activePromotions[0] && (
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-teal-500 shadow-xl">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/4" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/4" />
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 p-6 md:p-10">
                  <div className="text-center md:text-left space-y-3">
                    <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1 text-white text-sm font-semibold">
                      <Zap className="size-4 text-yellow-300" />
                      {t('home.promo.badge', lang)}
                    </div>
                    <h3 className="text-2xl md:text-4xl font-bold text-white">
                      {activePromotions[0].type === 'PERCENTAGE'
                        ? `${activePromotions[0].value}% ${t('promo.off', lang)}`
                        : activePromotions[0].type === 'FIXED_AMOUNT'
                        ? `${formatPrice(activePromotions[0].value, lang)} ${t('promo.off', lang)}`
                        : t('promo.freeShipping', lang)}
                      {' — '}{activePromotions[0].name}
                    </h3>
                    <p className="text-blue-100 text-sm md:text-base max-w-md">
                      {activePromotions[0].description || t('home.promo.description', lang)}
                    </p>
                    {activePromotions[0].seller && (
                      <p className="text-blue-200 text-xs">
                        {t('promo.byShop', lang)} <span className="font-semibold">{activePromotions[0].seller.shopName}</span>
                      </p>
                    )}
                  </div>
                  <Button
                    size="lg"
                    onClick={() => navigate('search', { q: '' })}
                    className="bg-white text-blue-700 hover:bg-blue-50 font-bold px-8 h-12 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 shrink-0"
                  >
                    {t('home.promo.cta', lang)}
                    <ArrowRight className="size-5 ml-2" />
                  </Button>
                </div>
              </div>
            )}

            {/* Promotion cards grid */}
            {activePromotions.length > 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activePromotions.slice(1).map((promo) => (
                  <Card key={promo.id} className="border-blue-100 hover:border-blue-300 hover:shadow-md transition-all duration-200 overflow-hidden">
                    <CardContent className="p-0">
                      <div className="bg-gradient-to-r from-blue-50 to-teal-50 px-4 py-3 border-b border-blue-100">
                        <div className="flex items-center justify-between">
                          <Badge className="bg-blue-600 text-white border-0 text-xs font-bold">
                            {promo.type === 'PERCENTAGE'
                              ? `${promo.value}% ${t('promo.off', lang)}`
                              : promo.type === 'FIXED_AMOUNT'
                              ? `${formatPrice(promo.value, lang)} ${t('promo.off', lang)}`
                              : t('promo.freeShipping', lang)}
                          </Badge>
                          <Badge variant="outline" className="text-xs border-blue-200 text-blue-700">
                            {t(`promo.scope.${promo.scope}`, lang) || promo.scope}
                          </Badge>
                        </div>
                      </div>
                      <div className="p-4 space-y-2">
                        <h4 className="font-semibold text-sm line-clamp-1">{promo.name}</h4>
                        {promo.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">{promo.description}</p>
                        )}
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          {promo.seller && (
                            <span className="text-blue-600 font-medium">{promo.seller.shopName}</span>
                          )}
                          {promo.category && (
                            <span>{promo.category.name}</span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Fallback: static banner when no active promotions */
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-teal-500 shadow-xl">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/4" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/4" />
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 p-6 md:p-10">
              <div className="text-center md:text-left space-y-3">
                <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1 text-white text-sm font-semibold">
                  <Zap className="size-4 text-yellow-300" />
                  {t('home.promo.badge', lang)}
                </div>
                <h3 className="text-2xl md:text-4xl font-bold text-white">
                  {t('home.promo.title', lang)}
                </h3>
                <p className="text-blue-100 text-sm md:text-base max-w-md">
                  {t('home.promo.description', lang)}
                </p>
              </div>
              <Button
                size="lg"
                onClick={() => navigate('search', { q: '' })}
                className="bg-white text-blue-700 hover:bg-blue-50 font-bold px-8 h-12 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 shrink-0"
              >
                {t('home.promo.cta', lang)}
                <ArrowRight className="size-5 ml-2" />
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* ============================================
          NEW ARRIVALS
          ============================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="size-5 text-blue-600" />
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                {t('home.newArrivals', lang)}
              </h2>
            </div>
            <p className="text-muted-foreground text-sm md:text-base">
              {t('home.newArrivalsDesc', lang)}
            </p>
          </div>
          <Button
            variant="ghost"
            onClick={() => navigate('search', { q: '' })}
            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-medium gap-1"
          >
            {t('home.viewAll', lang)}
            <ChevronRight className="size-4" />
          </Button>
        </div>

        {isLoading ? (
          <ProductGridSkeleton count={6} />
        ) : newProducts.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto pb-4 md:overflow-visible md:grid md:grid-cols-4 md:pb-0 scrollbar-thin">
            {newProducts.map((product) => (
              <div key={product.id} className="min-w-[260px] md:min-w-0">
                <HomeProductCard
                  product={product}
                  lang={lang}
                  onAddToCart={() => handleAddToCart(product)}
                  onAddToWishlist={() => handleAddToWishlist(product)}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <ShoppingBag className="size-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">{t('home.noNewProducts', lang)}</p>
          </div>
        )}
      </section>

      {/* ============================================
          WHY CHOOSE US
          ============================================ */}
      <section className="bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          <div className="text-center mb-8 md:mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">
              {t('home.whyChooseUs', lang)}
            </h2>
            <p className="text-muted-foreground mt-2 text-sm md:text-base">
              {t('home.whyChooseUsDesc', lang)}
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-200 bg-card">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center">
                  <Truck className="size-7 text-blue-600" />
                </div>
                <h3 className="font-semibold text-foreground text-sm md:text-base">
                  {t('home.freeShipping', lang)}
                </h3>
                <p className="text-muted-foreground text-xs md:text-sm">
                  {t('home.freeShippingDesc', lang)}
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-200 bg-card">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center">
                  <ShieldCheck className="size-7 text-blue-600" />
                </div>
                <h3 className="font-semibold text-foreground text-sm md:text-base">
                  {t('home.securePayment', lang)}
                </h3>
                <p className="text-muted-foreground text-xs md:text-sm">
                  {t('home.securePaymentDesc', lang)}
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-200 bg-card">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center">
                  <Headphones className="size-7 text-blue-600" />
                </div>
                <h3 className="font-semibold text-foreground text-sm md:text-base">
                  {t('home.support247', lang)}
                </h3>
                <p className="text-muted-foreground text-xs md:text-sm">
                  {t('home.support247Desc', lang)}
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-200 bg-card">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center">
                  <RotateCcw className="size-7 text-blue-600" />
                </div>
                <h3 className="font-semibold text-foreground text-sm md:text-base">
                  {t('home.easyReturns', lang)}
                </h3>
                <p className="text-muted-foreground text-xs md:text-sm">
                  {t('home.easyReturnsDesc', lang)}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ============================================
          NEWSLETTER
          ============================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="bg-gradient-to-br from-blue-50 to-teal-50 rounded-2xl p-6 md:p-10 text-center border border-blue-100">
          <div className="max-w-xl mx-auto space-y-4">
            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mx-auto">
              <Mail className="size-7 text-blue-600" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">
              {t('home.newsletterTitle', lang)}
            </h2>
            <p className="text-muted-foreground text-sm md:text-base">
              {t('home.newsletterDesc', lang)}
            </p>

            {isSubscribed ? (
              <div className="bg-blue-100 text-blue-700 rounded-xl px-4 py-3 font-medium text-sm flex items-center justify-center gap-2">
                <ShieldCheck className="size-4" />
                {t('home.newsletterSubscribed', lang)}
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} className="flex gap-2 max-w-md mx-auto">
                <Input
                  type="email"
                  placeholder={t('home.newsletterPlaceholder', lang)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="flex-1 bg-white border-blue-200 focus-visible:ring-blue-500"
                />
                <Button
                  type="submit"
                  disabled={newsletterLoading}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 shrink-0"
                >
                  {newsletterLoading ? <Loader2 className="size-4 animate-spin" /> : t('home.newsletterSubscribe', lang)}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
