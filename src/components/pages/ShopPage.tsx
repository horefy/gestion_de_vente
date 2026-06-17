'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Store,
  MapPin,
  Star,
  Phone,
  Mail,
  MessageCircle,
  Package,
  ShoppingBag,
  Truck,
  ArrowLeft,
  CreditCard,
  Calendar,
  TrendingUp,
  Check,
  ShieldCheck,
  AlertCircle,
  ShoppingCart,
} from 'lucide-react';
import { toast } from 'sonner';

// ============================================
// TYPES
// ============================================
interface ShopProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number | null;
  images: string;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  category?: { id: string; name: string; slug: string } | null;
  inventory?: { quantity: number }[];
}

interface ShopDetail {
  id: string;
  shopName: string;
  shopSlug: string;
  shopDescription?: string | null;
  shopLogo?: string | null;
  shopBanner?: string | null;
  shopStreet?: string | null;
  shopCity?: string | null;
  shopProvince?: string | null;
  shopZipCode?: string | null;
  shopCountry?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  whatsappNumber?: string | null;
  paymentPhone?: string | null;
  rating?: number | null;
  totalSales?: number | null;
  isApproved: boolean;
  isFeatured: boolean;
  createdAt: string;
  deliveryPriceCity?: number | null;
  deliveryPriceProvince?: number | null;
  freeDeliveryThreshold?: number | null;
  ownerName?: string | null;
  products: ShopProduct[];
  stats: {
    productsCount: number;
    featuredCount: number;
    inStockCount: number;
  };
}

// ============================================
// HELPERS
// ============================================
function formatPrice(amount: number): string {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' Ar';
}

function formatDate(dateStr: string, lang: string): string {
  try {
    return new Date(dateStr).toLocaleDateString(
      lang === 'fr' ? 'fr-FR' : 'en-US',
      { year: 'numeric', month: 'long', day: 'numeric' }
    );
  } catch {
    return dateStr;
  }
}

const GRADIENTS = [
  'from-blue-500 to-blue-700',
  'from-slate-600 to-slate-800',
  'from-blue-600 to-slate-700',
  'from-sky-500 to-blue-700',
  'from-slate-700 to-blue-700',
  'from-blue-700 to-slate-900',
];

function getGradient(name: string): string {
  const sum = (name || '').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return GRADIENTS[sum % GRADIENTS.length];
}

function getShopInitial(name: string): string {
  return (name?.trim()?.[0] || 'B').toUpperCase();
}

// ============================================
// PRODUCT CARD
// ============================================
function ShopProductCard({
  product,
  lang,
  onAddToCart,
}: {
  product: ShopProduct;
  lang: string;
  onAddToCart: () => void;
}) {
  const { navigate } = useStore();
  const [imgError, setImgError] = useState(false);

  let images: string[] = [];
  try {
    images = JSON.parse(product.images || '[]');
  } catch {
    images = [];
    }
  const img = images[0] || '/placeholder.png';

  const hasDiscount =
    product.comparePrice && product.comparePrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.comparePrice! - product.price) / product.comparePrice!) * 100
      )
    : 0;

  const totalStock =
    product.inventory?.reduce((acc, inv) => acc + (inv.quantity || 0), 0) ?? 0;
  const inStock = totalStock > 0;

  const handleCardClick = () => {
    navigate('product', { id: product.id, slug: product.slug });
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart();
  };

  return (
    <div
      onClick={handleCardClick}
      className="group relative rounded-xl border bg-card overflow-hidden transition-all duration-200 hover:shadow-lg hover:shadow-blue-100/50 hover:border-blue-200 cursor-pointer"
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-muted">
        {!imgError ? (
          <img
            src={img}
            alt={product.name}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${getGradient(
              product.name
            )} flex items-center justify-center`}
          >
            <Package className="size-10 text-white/80" />
          </div>
        )}

        {hasDiscount && (
          <Badge className="absolute top-2 left-2 bg-blue-600 text-white border-0 text-xs font-semibold shadow-sm">
            -{discountPercent}%
          </Badge>
        )}
        {product.isFeatured && (
          <Badge
            variant="secondary"
            className="absolute top-2 right-2 bg-yellow-100 text-yellow-800 border-0 text-xs font-semibold"
          >
            ★ {lang === 'fr' ? 'Vedette' : 'Featured'}
          </Badge>
        )}
        {!inStock && (
          <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
            <Badge variant="secondary" className="text-xs">
              {t('product.outOfStock', lang)}
            </Badge>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3 md:p-4 space-y-2">
        {product.category && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate('category', {
                id: product.category!.id,
                slug: product.category!.slug,
              });
            }}
            className="text-xs text-muted-foreground hover:text-blue-600 transition-colors truncate block text-left"
          >
            {product.category.name}
          </button>
        )}

        <h3 className="font-medium text-sm text-foreground line-clamp-2 leading-snug min-h-[2.5rem] group-hover:text-blue-700 transition-colors duration-200">
          {product.name}
        </h3>

        {/* Rating */}
        <div className="flex items-center gap-1">
          <div className="flex items-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`size-3.5 ${
                  star <= Math.round(product.rating)
                    ? 'text-yellow-400 fill-yellow-400'
                    : 'text-muted-foreground/30'
                }`}
              />
            ))}
          </div>
          {product.reviewCount > 0 && (
            <span className="text-xs text-muted-foreground ml-0.5">
              ({product.reviewCount})
            </span>
          )}
        </div>

        {/* Price */}
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-foreground">
            {formatPrice(product.price)}
          </span>
          {hasDiscount && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(product.comparePrice!)}
            </span>
          )}
        </div>

        {/* Add to cart */}
        <Button
          onClick={handleAddToCart}
          disabled={!inStock}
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
// INFO ROW COMPONENT
// ============================================
function InfoRow({
  icon: Icon,
  label,
  value,
  href,
  accent,
}: {
  icon: any;
  label: string;
  value?: string | null;
  href?: string;
  accent?: 'blue' | 'emerald';
}) {
  if (!value) return null;
  const accentColor =
    accent === 'emerald'
      ? 'text-emerald-600 bg-emerald-50'
      : 'text-blue-600 bg-blue-50';

  const content = (
    <div className="flex items-start gap-3 py-2.5">
      <div
        className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${accentColor}`}
      >
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground uppercase tracking-wide">
          {label}
        </p>
        <p className="text-sm font-medium text-foreground break-words">
          {value}
        </p>
      </div>
    </div>
  );

  if (href) {
    return (
      <a
        href={href}
        target={href.startsWith('http') ? '_blank' : undefined}
        rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
        className="block hover:bg-slate-50 -mx-2 px-2 rounded-md transition-colors"
      >
        {content}
      </a>
    );
  }
  return content;
}

// ============================================
// STAT CARD
// ============================================
function StatCard({
  icon: Icon,
  label,
  value,
  accent = 'blue',
}: {
  icon: any;
  label: string;
  value: string | number;
  accent?: 'blue' | 'emerald' | 'slate';
}) {
  const colorMap: Record<string, string> = {
    blue: 'text-blue-600 bg-blue-50',
    emerald: 'text-emerald-600 bg-emerald-50',
    slate: 'text-slate-600 bg-slate-100',
  };
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
      <div
        className={`size-10 rounded-lg flex items-center justify-center shrink-0 ${colorMap[accent]}`}
      >
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="text-lg font-bold text-foreground leading-tight">
          {value}
        </p>
        <p className="text-xs text-muted-foreground truncate">{label}</p>
      </div>
    </div>
  );
}

// ============================================
// MAIN SHOP DETAIL PAGE
// ============================================
export function ShopPage() {
  const { language, navigate, pageParams, addToCart, user } = useStore();
  const lang = language;
  const slug = pageParams.slug as string | undefined;

  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const fetchShop = useCallback(async () => {
    if (!slug) {
      setError('Missing slug');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/shops/${encodeURIComponent(slug)}`);
      if (res.status === 404) {
        setShop(null);
        setError('not-found');
      } else if (!res.ok) {
        throw new Error('Failed to load shop');
      } else {
        const json = await res.json();
        setShop(json.data || null);
      }
    } catch (e: any) {
      setError(e?.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchShop();
  }, [fetchShop]);

  const handleAddToCart = async (productId: string) => {
    if (!user) {
      navigate('auth');
      return;
    }
    const success = await addToCart(productId);
    if (success) {
      toast.success(lang === 'fr' ? 'Ajouté au panier' : 'Added to cart');
    }
  };

  // ============================================
  // LOADING STATE
  // ============================================
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Skeleton className="h-9 w-32 mb-6" />
          <Skeleton className="h-48 sm:h-64 w-full rounded-2xl mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Skeleton className="h-80 lg:col-span-1 rounded-xl" />
            <Skeleton className="h-80 lg:col-span-2 rounded-xl" />
          </div>
          <Skeleton className="h-8 w-48 mt-8 mb-4" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // NOT FOUND STATE
  // ============================================
  if (error === 'not-found' || !shop) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center">
        <div className="max-w-md mx-auto px-4">
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-8 flex flex-col items-center text-center gap-4">
              <div className="size-16 rounded-full bg-red-50 flex items-center justify-center">
                <AlertCircle className="size-8 text-red-500" />
              </div>
              <h2 className="text-xl font-bold text-foreground">
                {lang === 'fr'
                  ? 'Boutique introuvable'
                  : 'Shop not found'}
              </h2>
              <p className="text-sm text-muted-foreground">
                {lang === 'fr'
                  ? 'La boutique que vous cherchez n\'existe pas ou n\'est plus disponible.'
                  : 'The shop you are looking for does not exist or is no longer available.'}
              </p>
              <div className="flex flex-col sm:flex-row gap-2 w-full">
                <Button
                  onClick={() => navigate('shops')}
                  className="bg-blue-600 hover:bg-blue-700 text-white w-full"
                >
                  {lang === 'fr'
                    ? '← Voir toutes les boutiques'
                    : '← See all shops'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate('home')}
                  className="border-slate-300 w-full"
                >
                  {lang === 'fr' ? 'Accueil' : 'Home'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // ============================================
  // ERROR STATE
  // ============================================
  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center">
        <div className="max-w-md mx-auto px-4">
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-8 flex flex-col items-center text-center gap-4">
              <AlertCircle className="size-12 text-red-500" />
              <h2 className="text-lg font-semibold text-red-900">
                {lang === 'fr' ? 'Erreur de chargement' : 'Loading error'}
              </h2>
              <p className="text-sm text-red-700">{error}</p>
              <Button
                onClick={fetchShop}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {lang === 'fr' ? 'Réessayer' : 'Retry'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // ============================================
  // MAIN RENDER
  // ============================================
  const rating = shop.rating ?? 0;
  const totalSales = shop.totalSales ?? 0;
  const address = [
    shop.shopStreet,
    shop.shopCity,
    shop.shopProvince,
    shop.shopZipCode,
    shop.shopCountry,
  ]
    .filter(Boolean)
    .join(', ');

  const whatsappLink = shop.whatsappNumber
    ? `https://wa.me/${shop.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        lang === 'fr'
          ? `Bonjour, je suis intéressé(e) par vos produits sur ${shop.shopName}.`
          : `Hello, I'm interested in your products on ${shop.shopName}.`
      )}`
    : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Back button */}
        <Button
          variant="ghost"
          onClick={() => navigate('shops')}
          className="mb-4 text-slate-600 hover:text-blue-700 hover:bg-blue-50"
        >
          <ArrowLeft className="size-4 mr-1" />
          {lang === 'fr' ? 'Retour aux boutiques' : 'Back to shops'}
        </Button>

        {/* Hero banner */}
        <div className="relative h-48 sm:h-64 lg:h-72 w-full rounded-2xl overflow-hidden mb-16 sm:mb-20">
          {shop.shopBanner && !bannerError ? (
            <img
              src={shop.shopBanner}
              alt={shop.shopName}
              onError={() => setBannerError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className={`w-full h-full bg-gradient-to-br ${getGradient(
                shop.shopName
              )} flex items-center justify-center`}
            >
              <Store className="size-20 text-white/80" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

          {/* Logo + name overlay */}
          <div className="absolute bottom-4 left-4 sm:left-6 flex items-end gap-3 sm:gap-4">
            <div className="size-20 sm:size-24 rounded-xl bg-white border-4 border-white shadow-lg overflow-hidden shrink-0">
              {shop.shopLogo && !logoError ? (
                <img
                  src={shop.shopLogo}
                  alt={shop.shopName}
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className={`w-full h-full bg-gradient-to-br ${getGradient(
                    shop.shopName
                  )} flex items-center justify-center text-white font-bold text-3xl`}
                >
                  {getShopInitial(shop.shopName)}
                </div>
              )}
            </div>
            <div className="pb-1 text-white">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight drop-shadow">
                  {shop.shopName}
                </h1>
                {shop.isFeatured && (
                  <Badge className="bg-yellow-400 text-yellow-900 border-0 gap-1">
                    <Star className="size-3 fill-yellow-900" />
                    {lang === 'fr' ? 'Vedette' : 'Featured'}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3 mt-1 text-sm flex-wrap">
                {rating > 0 && (
                  <div className="flex items-center gap-1">
                    <Star className="size-4 text-yellow-400 fill-yellow-400" />
                    <span className="font-semibold">{rating.toFixed(1)}</span>
                  </div>
                )}
                {(shop.shopCity || shop.shopProvince) && (
                  <div className="flex items-center gap-1">
                    <MapPin className="size-4" />
                    <span>
                      {[shop.shopCity, shop.shopProvince]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <ShieldCheck className="size-4" />
                  <span>
                    {lang === 'fr' ? 'Boutique vérifiée' : 'Verified shop'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <StatCard
            icon={Package}
            label={lang === 'fr' ? 'Produits' : 'Products'}
            value={shop.stats.productsCount}
          />
          <StatCard
            icon={Star}
            label={lang === 'fr' ? 'En vedette' : 'Featured'}
            value={shop.stats.featuredCount}
            accent="emerald"
          />
          <StatCard
            icon={Check}
            label={lang === 'fr' ? 'En stock' : 'In stock'}
            value={shop.stats.inStockCount}
            accent="emerald"
          />
          <StatCard
            icon={ShoppingBag}
            label={lang === 'fr' ? 'Ventes' : 'Sales'}
            value={totalSales}
          />
          <StatCard
            icon={TrendingUp}
            label={lang === 'fr' ? 'Note' : 'Rating'}
            value={rating > 0 ? rating.toFixed(1) : '—'}
          />
          <StatCard
            icon={Calendar}
            label={lang === 'fr' ? 'Membre depuis' : 'Member since'}
            value={formatDate(shop.createdAt, lang)}
            accent="slate"
          />
        </div>

        {/* Main grid: info + products */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT: Shop info */}
          <div className="lg:col-span-1 space-y-6">
            {/* About card */}
            <Card className="border-slate-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Store className="size-4 text-blue-600" />
                  {lang === 'fr' ? 'À propos' : 'About'}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {shop.shopDescription ||
                    (lang === 'fr'
                      ? 'Aucune description disponible pour cette boutique.'
                      : 'No description available for this shop.')}
                </p>
                {shop.ownerName && (
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">
                      {lang === 'fr' ? 'Propriétaire' : 'Owner'}
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {shop.ownerName}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Address card */}
            {address && (
              <Card className="border-slate-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <MapPin className="size-4 text-blue-600" />
                    {lang === 'fr' ? 'Adresse' : 'Address'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-foreground leading-relaxed">
                    {address}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Delivery info */}
            <Card className="border-slate-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Truck className="size-4 text-blue-600" />
                  {lang === 'fr' ? 'Livraison' : 'Delivery'}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-3">
                {shop.deliveryPriceCity != null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      {lang === 'fr' ? 'En ville' : 'In city'}
                    </span>
                    <span className="font-semibold text-foreground">
                      {formatPrice(shop.deliveryPriceCity)}
                    </span>
                  </div>
                )}
                {shop.deliveryPriceProvince != null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      {lang === 'fr' ? 'Province' : 'Province'}
                    </span>
                    <span className="font-semibold text-foreground">
                      {formatPrice(shop.deliveryPriceProvince)}
                    </span>
                  </div>
                )}
                {shop.freeDeliveryThreshold != null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      {lang === 'fr' ? 'Seuil gratuit' : 'Free threshold'}
                    </span>
                    <span className="font-semibold text-emerald-600">
                      {formatPrice(shop.freeDeliveryThreshold)}
                    </span>
                  </div>
                )}
                {shop.freeDeliveryThreshold != null && (
                  <p className="text-xs text-muted-foreground italic pt-1">
                    {lang === 'fr'
                      ? `Livraison gratuite dès ${formatPrice(
                          shop.freeDeliveryThreshold
                        )} d'achat.`
                      : `Free delivery from ${formatPrice(
                          shop.freeDeliveryThreshold
                        )} purchase.`}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Contact card */}
            <Card className="border-slate-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Phone className="size-4 text-blue-600" />
                  {lang === 'fr' ? 'Contact' : 'Contact'}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <InfoRow
                  icon={Phone}
                  label={lang === 'fr' ? 'Téléphone' : 'Phone'}
                  value={shop.contactPhone}
                  href={shop.contactPhone ? `tel:${shop.contactPhone}` : undefined}
                />
                <InfoRow
                  icon={Mail}
                  label="Email"
                  value={shop.contactEmail}
                  href={
                    shop.contactEmail ? `mailto:${shop.contactEmail}` : undefined
                  }
                />
                <InfoRow
                  icon={MessageCircle}
                  label="WhatsApp"
                  value={shop.whatsappNumber}
                  href={whatsappLink || undefined}
                  accent="emerald"
                />
                <InfoRow
                  icon={CreditCard}
                  label={
                    lang === 'fr'
                      ? 'Téléphone paiement'
                      : 'Payment phone'
                  }
                  value={shop.paymentPhone}
                />

                {whatsappLink && (
                  <>
                    <Separator className="my-2" />
                    <Button
                      asChild
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-11 gap-2 mt-2"
                    >
                      <a
                        href={whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="size-4" />
                        {lang === 'fr'
                          ? 'Contacter sur WhatsApp'
                          : 'Contact on WhatsApp'}
                      </a>
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT: Products */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-2">
                <Package className="size-5 text-blue-600" />
                {lang === 'fr' ? 'Produits de la boutique' : 'Shop products'}
              </h2>
              <Badge variant="secondary" className="text-xs">
                {shop.products.length}{' '}
                {shop.products.length > 1
                  ? lang === 'fr'
                    ? 'produits'
                    : 'products'
                  : lang === 'fr'
                  ? 'produit'
                  : 'product'}
              </Badge>
            </div>

            {shop.products.length === 0 ? (
              <Card className="border-slate-200 bg-white">
                <CardContent className="p-12 flex flex-col items-center text-center gap-3">
                  <div className="size-16 rounded-full bg-slate-100 flex items-center justify-center">
                    <Package className="size-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">
                    {lang === 'fr'
                      ? 'Aucun produit pour le moment'
                      : 'No products yet'}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {lang === 'fr'
                      ? 'Cette boutique n\'a pas encore publié de produits.'
                      : 'This shop has not published any products yet.'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5">
                {shop.products.map((product) => (
                  <ShopProductCard
                    key={product.id}
                    product={product}
                    lang={lang}
                    onAddToCart={() => handleAddToCart(product.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
