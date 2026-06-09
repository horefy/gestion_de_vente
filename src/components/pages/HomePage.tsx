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
} from 'lucide-react';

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
      className="group relative rounded-xl border bg-card overflow-hidden transition-all duration-200 hover:shadow-lg hover:shadow-emerald-100/50 hover:border-emerald-200 cursor-pointer"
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
          <Badge className="absolute top-2 left-2 bg-emerald-600 text-white border-0 text-xs font-semibold shadow-sm">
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
        <p className="text-sm text-emerald-600 font-semibold truncate">
          <span className="text-emerald-500 font-normal text-xs">{t('product.boutique', lang)}:</span>{' '}
          {product.seller.shopName}
        </p>

        {/* Product Name */}
        <h3 className="font-medium text-sm text-foreground line-clamp-2 leading-snug min-h-[2.5rem] group-hover:text-emerald-700 transition-colors duration-200">
          {product.name}
        </h3>

        {/* Category Link */}
        {product.category && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate('category', { id: product.category!.id, slug: product.category!.slug });
            }}
            className="text-xs text-muted-foreground hover:text-emerald-600 transition-colors truncate block text-left"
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

        {/* Add to Cart Button */}
        <Button
          onClick={handleAddToCartClick}
          disabled={!product.isActive}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-9 text-sm gap-2 mt-1"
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
      className="group relative flex flex-col items-center justify-center rounded-xl border bg-card p-6 transition-all duration-200 hover:scale-[1.03] hover:shadow-lg hover:shadow-emerald-100/50 hover:border-emerald-200 cursor-pointer text-center w-full aspect-square overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/0 to-emerald-100/0 group-hover:from-emerald-50/80 group-hover:to-emerald-100/40 transition-all duration-300" />
      <div className="relative z-10 flex flex-col items-center gap-3">
        {category.image ? (
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden bg-emerald-50 flex items-center justify-center ring-2 ring-emerald-100 group-hover:ring-emerald-200 transition-all duration-200">
            <img
              src={category.image}
              alt={category.name}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-emerald-50 flex items-center justify-center ring-2 ring-emerald-100 group-hover:ring-emerald-200 group-hover:bg-emerald-100 transition-all duration-200">
            {category.icon ? (
              <span className="text-2xl md:text-3xl">{category.icon}</span>
            ) : (
              <Package className="size-7 text-emerald-600 group-hover:text-emerald-700 transition-colors duration-200" />
            )}
          </div>
        )}
        <h3 className="font-semibold text-foreground text-sm md:text-base line-clamp-1 group-hover:text-emerald-700 transition-colors duration-200">
          {category.name}
        </h3>
        <span className="text-xs text-muted-foreground">
          {productCount} {productCount <= 1 ? t('home.product', lang) : t('home.products', lang)}
        </span>
      </div>
    </button>
  );
}

// ============================================
// SKELETON COMPONENTS
// ============================================
function ProductCardSkeleton() {
  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <div className="w-full aspect-square bg-muted animate-pulse" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-1/3 bg-muted animate-pulse rounded" />
        <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
        <div className="h-4 w-1/2 bg-muted animate-pulse rounded" />
        <div className="flex items-center gap-1">
          <div className="h-4 w-24 bg-muted animate-pulse rounded" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-6 w-20 bg-muted animate-pulse rounded" />
          <div className="h-4 w-14 bg-muted animate-pulse rounded" />
        </div>
        <div className="h-9 w-full bg-muted animate-pulse rounded-md" />
      </div>
    </div>
  );
}

function CategoryCardSkeleton() {
  return (
    <div className="rounded-xl border bg-card overflow-hidden aspect-square flex flex-col items-center justify-center p-6">
      <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-muted animate-pulse mb-3" />
      <div className="h-4 w-2/3 bg-muted animate-pulse rounded mb-2" />
      <div className="h-3 w-1/3 bg-muted animate-pulse rounded" />
    </div>
  );
}

function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

// ============================================
// MAIN HOME PAGE COMPONENT
// ============================================
export default function HomePage() {
  const { language, navigate, user, addToCart, searchQuery, setSearchQuery } = useStore();
  const lang = language;

  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [newProducts, setNewProducts] = useState<Product[]>([]);
  const [activePromotions, setActivePromotions] = useState<ActivePromotion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, featRes, prodRes, promoRes] = await Promise.all([
          fetch('/api/categories?XTransformPort=3030').then((r) => r.json()),
          fetch('/api/products/featured?XTransformPort=3030').then((r) => r.json()),
          fetch('/api/products?limit=8&sort=createdAt&order=desc&XTransformPort=3030').then((r) => r.json()),
          fetch('/api/promotions/active?limit=6&XTransformPort=3030').then((r) => r.json()),
        ]);
        if (catRes.success) setCategories(catRes.data);
        if (featRes.success) setFeaturedProducts(featRes.data);
        if (prodRes.success) setNewProducts(prodRes.data.products || prodRes.data);
        if (promoRes.success && promoRes.data) setActivePromotions(promoRes.data.promotions || []);
      } catch (error) {
        console.error('Failed to load home data:', error);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate('search', { q: searchQuery.trim() });
    }
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setIsSubscribed(true);
      setEmail('');
      setTimeout(() => setIsSubscribed(false), 3000);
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
      fetch('/api/wishlist/add?XTransformPort=3030', {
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

  return (
    <div className="flex flex-col">
      {/* ============================================
          HERO SECTION
          ============================================ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800">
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
            <p className="text-base sm:text-lg md:text-xl text-emerald-100 max-w-2xl mx-auto">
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
                  className="h-[52px] px-6 rounded-r-xl rounded-l-none bg-emerald-800 hover:bg-emerald-900 text-white border-0 shadow-lg"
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
                className="bg-white text-emerald-700 hover:bg-emerald-50 font-semibold px-8 h-12 rounded-xl shadow-lg transition-all duration-200 hover:scale-105"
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
            className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-medium gap-1"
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
            <p>{t('home.noCategories', lang)}</p>
          </div>
        )}
      </section>

      {/* ============================================
          FEATURED PRODUCTS
          ============================================ */}
      <section className="bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          <div className="flex items-center justify-between mb-6 md:mb-8">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="size-5 text-emerald-600" />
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
              className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-medium gap-1"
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
              <p>{t('home.noFeaturedProducts', lang)}</p>
            </div>
          )}
        </div>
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
                  <Zap className="size-5 text-emerald-600" />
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
                className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-medium gap-1"
              >
                {t('home.viewAll', lang)}
                <ChevronRight className="size-4" />
              </Button>
            </div>

            {/* Featured promotion banner */}
            {activePromotions[0] && (
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 shadow-xl">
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
                    <p className="text-emerald-100 text-sm md:text-base max-w-md">
                      {activePromotions[0].description || t('home.promo.description', lang)}
                    </p>
                    {activePromotions[0].seller && (
                      <p className="text-emerald-200 text-xs">
                        {t('promo.byShop', lang)} <span className="font-semibold">{activePromotions[0].seller.shopName}</span>
                      </p>
                    )}
                  </div>
                  <Button
                    size="lg"
                    onClick={() => navigate('search', { q: '' })}
                    className="bg-white text-emerald-700 hover:bg-emerald-50 font-bold px-8 h-12 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 shrink-0"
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
                  <Card key={promo.id} className="border-emerald-100 hover:border-emerald-300 hover:shadow-md transition-all duration-200 overflow-hidden">
                    <CardContent className="p-0">
                      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 px-4 py-3 border-b border-emerald-100">
                        <div className="flex items-center justify-between">
                          <Badge className="bg-emerald-600 text-white border-0 text-xs font-bold">
                            {promo.type === 'PERCENTAGE'
                              ? `${promo.value}% ${t('promo.off', lang)}`
                              : promo.type === 'FIXED_AMOUNT'
                              ? `${formatPrice(promo.value, lang)} ${t('promo.off', lang)}`
                              : t('promo.freeShipping', lang)}
                          </Badge>
                          <Badge variant="outline" className="text-xs border-emerald-200 text-emerald-700">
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
                            <span className="text-emerald-600 font-medium">{promo.seller.shopName}</span>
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
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 shadow-xl">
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
                <p className="text-emerald-100 text-sm md:text-base max-w-md">
                  {t('home.promo.description', lang)}
                </p>
              </div>
              <Button
                size="lg"
                onClick={() => navigate('search', { q: '' })}
                className="bg-white text-emerald-700 hover:bg-emerald-50 font-bold px-8 h-12 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 shrink-0"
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
              <Sparkles className="size-5 text-emerald-600" />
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
            className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-medium gap-1"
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
            <p>{t('home.noNewProducts', lang)}</p>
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
                <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                  <Truck className="size-7 text-emerald-600" />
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
                <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                  <ShieldCheck className="size-7 text-emerald-600" />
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
                <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                  <Headphones className="size-7 text-emerald-600" />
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
                <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                  <RotateCcw className="size-7 text-emerald-600" />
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
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 md:p-10 text-center border border-emerald-100">
          <div className="max-w-xl mx-auto space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
              <Mail className="size-7 text-emerald-600" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">
              {t('home.newsletterTitle', lang)}
            </h2>
            <p className="text-muted-foreground text-sm md:text-base">
              {t('home.newsletterDesc', lang)}
            </p>

            {isSubscribed ? (
              <div className="bg-emerald-100 text-emerald-700 rounded-xl px-4 py-3 font-medium text-sm flex items-center justify-center gap-2">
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
                  className="flex-1 bg-white border-emerald-200 focus-visible:ring-emerald-500"
                />
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 shrink-0"
                >
                  {t('home.newsletterSubscribe', lang)}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
