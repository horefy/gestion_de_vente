'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Store,
  Search,
  MapPin,
  Star,
  Phone,
  Mail,
  MessageCircle,
  Package,
  ShoppingBag,
  ArrowRight,
  Loader2,
  AlertCircle,
  SearchX,
} from 'lucide-react';

// ============================================
// TYPES
// ============================================
interface ShopListItem {
  id: string;
  shopName: string;
  shopSlug: string;
  shopDescription?: string | null;
  shopLogo?: string | null;
  shopBanner?: string | null;
  shopCity?: string | null;
  shopProvince?: string | null;
  shopCountry?: string | null;
  shopStreet?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  whatsappNumber?: string | null;
  paymentPhone?: string | null;
  rating?: number | null;
  totalSales?: number | null;
  createdAt: string;
  productsCount: number;
}

// ============================================
// HELPERS
// ============================================
function formatPrice(amount: number): string {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' Ar';
}

function getShopInitial(name: string): string {
  return (name?.trim()?.[0] || 'B').toUpperCase();
}

// Stable gradient based on shop name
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

// ============================================
// SHOP CARD COMPONENT
// ============================================
function ShopCard({
  shop,
  lang,
}: {
  shop: ShopListItem;
  lang: string;
}) {
  const { navigate } = useStore();
  const [imgError, setImgError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const rating = shop.rating ?? 0;
  const totalSales = shop.totalSales ?? 0;
  const location = [shop.shopCity, shop.shopProvince]
    .filter(Boolean)
    .join(', ');

  const visit = () => navigate('shop', { slug: shop.shopSlug });

  return (
    <Card className="group overflow-hidden border border-slate-200 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-100/50 transition-all duration-200 flex flex-col p-0">
      {/* Banner / Logo Image */}
      <div
        onClick={visit}
        className="relative h-36 sm:h-40 w-full overflow-hidden bg-muted cursor-pointer"
      >
        {shop.shopBanner && !imgError ? (
          <img
            src={shop.shopBanner}
            alt={shop.shopName}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : shop.shopLogo && !logoError ? (
          <img
            src={shop.shopLogo}
            alt={shop.shopName}
            onError={() => setLogoError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${getGradient(
              shop.shopName
            )} flex items-center justify-center`}
          >
            <Store className="size-12 text-white/90" />
          </div>
        )}

        {/* Products count badge */}
        <Badge className="absolute top-2 right-2 bg-white/90 text-slate-800 border-0 shadow-sm text-xs font-semibold gap-1">
          <Package className="size-3" />
          {shop.productsCount}
        </Badge>

        {/* Logo overlay (if banner present) */}
        {shop.shopBanner && !imgError && shop.shopLogo && !logoError && (
          <div className="absolute -bottom-6 left-4 size-14 rounded-full bg-white border-4 border-white shadow-md overflow-hidden">
            <img
              src={shop.shopLogo}
              alt={shop.shopName}
              onError={() => setLogoError(true)}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        {(!shop.shopBanner || imgError) && (!shop.shopLogo || logoError) && (
          <div
            className={`absolute -bottom-6 left-4 size-14 rounded-full bg-gradient-to-br ${getGradient(
              shop.shopName
            )} border-4 border-white shadow-md flex items-center justify-center text-white font-bold text-xl`}
          >
            {getShopInitial(shop.shopName)}
          </div>
        )}
      </div>

      <CardContent className="flex-1 flex flex-col gap-3 p-4 pt-8">
        {/* Shop name */}
        <CardTitle
          onClick={visit}
          className="text-base font-bold text-foreground line-clamp-1 cursor-pointer hover:text-blue-700 transition-colors leading-tight"
        >
          {shop.shopName}
        </CardTitle>

        {/* Description */}
        {shop.shopDescription ? (
          <p className="text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">
            {shop.shopDescription}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground/60 italic min-h-[2.5rem]">
            {lang === 'fr' ? 'Aucune description' : 'No description'}
          </p>
        )}

        {/* Location */}
        {location && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5 text-blue-600 shrink-0" />
            <span className="line-clamp-1">{location}</span>
          </div>
        )}

        {/* Rating + Sales */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <div className="flex items-center">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`size-3.5 ${
                    s <= Math.round(rating)
                      ? 'text-yellow-400 fill-yellow-400'
                      : 'text-muted-foreground/30'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-muted-foreground ml-1">
              {rating > 0 ? rating.toFixed(1) : '—'}
            </span>
          </div>
          {totalSales > 0 && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <ShoppingBag className="size-3.5" />
              {totalSales} {lang === 'fr' ? 'ventes' : 'sales'}
            </div>
          )}
        </div>

        {/* Contact icons row */}
        <div className="flex items-center gap-2 pt-1">
          {shop.contactPhone && (
            <a
              href={`tel:${shop.contactPhone}`}
              onClick={(e) => e.stopPropagation()}
              aria-label="Phone"
              className="size-8 rounded-full bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-700 flex items-center justify-center transition-colors"
            >
              <Phone className="size-3.5" />
            </a>
          )}
          {shop.contactEmail && (
            <a
              href={`mailto:${shop.contactEmail}`}
              onClick={(e) => e.stopPropagation()}
              aria-label="Email"
              className="size-8 rounded-full bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-700 flex items-center justify-center transition-colors"
            >
              <Mail className="size-3.5" />
            </a>
          )}
          {shop.whatsappNumber && (
            <a
              href={`https://wa.me/${shop.whatsappNumber.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label="WhatsApp"
              className="size-8 rounded-full bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-700 flex items-center justify-center transition-colors"
            >
              <MessageCircle className="size-3.5" />
            </a>
          )}
        </div>

        {/* Visit button */}
        <Button
          onClick={visit}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11 text-sm gap-2 mt-auto"
        >
          {lang === 'fr' ? 'Visiter la boutique' : 'Visit Shop'}
          <ArrowRight className="size-4" />
        </Button>
      </CardContent>
    </Card>
  );
}

// ============================================
// SKELETON
// ============================================
function ShopCardSkeleton() {
  return (
    <Card className="overflow-hidden border border-slate-200 p-0">
      <Skeleton className="h-36 sm:h-40 w-full rounded-none" />
      <CardContent className="p-4 pt-8 space-y-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <div className="flex gap-2">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="size-8 rounded-full" />
        </div>
        <Skeleton className="h-11 w-full" />
      </CardContent>
    </Card>
  );
}

// ============================================
// MAIN SHOPS PAGE
// ============================================
export function ShopsPage() {
  const { language, navigate } = useStore();
  const lang = language;

  const [shops, setShops] = useState<ShopListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [isFetching, setIsFetching] = useState(false);

  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const fetchShops = useCallback(async () => {
    setIsFetching(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (cityFilter.trim()) params.set('city', cityFilter.trim());
      params.set('limit', '100');

      const res = await fetch(`/api/shops?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load shops');
      const json = await res.json();
      setShops(json.data || []);
    } catch (e: any) {
      setError(e?.message || 'Unknown error');
    } finally {
      setLoading(false);
      setIsFetching(false);
    }
  }, [searchQuery, cityFilter]);

  // Initial load
  useEffect(() => {
    fetchShops();
  }, []);

  // Debounced reload on filter change
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchShops();
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchQuery, cityFilter, fetchShops]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-slate-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="flex items-center gap-2 mb-2">
            <Store className="size-7 text-blue-100" />
            <span className="text-sm font-medium text-blue-100 uppercase tracking-wider">
              {lang === 'fr' ? 'Marketplace' : 'Marketplace'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            {lang === 'fr' ? 'Toutes les boutiques' : 'All Shops'}
          </h1>
          <p className="mt-3 text-blue-100 max-w-2xl text-sm sm:text-base">
            {lang === 'fr'
              ? 'Découvrez l\'ensemble des boutiques partenaires et trouvez celle qui correspond à vos besoins.'
              : 'Discover all our partner shops and find the one that fits your needs.'}
          </p>
        </div>
      </div>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Search bar */}
        <div className="mb-6 grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'fr'
                  ? 'Rechercher une boutique...'
                  : 'Search shops...'
              }
              className="pl-10 h-11 bg-white"
              aria-label="Search shops"
            />
          </div>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder={
                lang === 'fr' ? 'Filtrer par ville...' : 'Filter by city...'
              }
              className="pl-10 h-11 bg-white"
              aria-label="Filter by city"
            />
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setSearchQuery('');
              setCityFilter('');
            }}
            className="h-11 border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            disabled={!searchQuery && !cityFilter}
          >
            {lang === 'fr' ? 'Réinitialiser' : 'Reset'}
          </Button>
        </div>

        {/* Result count + loading indicator */}
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {loading ? (
              lang === 'fr' ? (
                'Chargement...'
              ) : (
                'Loading...'
              )
            ) : (
              <>
                <span className="font-semibold text-foreground">
                  {shops.length}
                </span>{' '}
                {shops.length > 1
                  ? lang === 'fr'
                    ? 'boutiques trouvées'
                    : 'shops found'
                  : lang === 'fr'
                  ? 'boutique trouvée'
                  : 'shop found'}
              </>
            )}
          </p>
          {isFetching && !loading && (
            <Loader2 className="size-4 animate-spin text-blue-600" />
          )}
        </div>

        {/* States */}
        {error ? (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-8 flex flex-col items-center text-center gap-3">
              <AlertCircle className="size-12 text-red-500" />
              <h3 className="text-lg font-semibold text-red-900">
                {lang === 'fr'
                  ? 'Erreur de chargement'
                  : 'Loading error'}
              </h3>
              <p className="text-sm text-red-700">{error}</p>
              <Button onClick={fetchShops} className="bg-blue-600 hover:bg-blue-700 text-white">
                {lang === 'fr' ? 'Réessayer' : 'Retry'}
              </Button>
            </CardContent>
          </Card>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <ShopCardSkeleton key={i} />
            ))}
          </div>
        ) : shops.length === 0 ? (
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-12 flex flex-col items-center text-center gap-4">
              <div className="size-16 rounded-full bg-slate-100 flex items-center justify-center">
                <SearchX className="size-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                {lang === 'fr'
                  ? 'Aucune boutique trouvée'
                  : 'No shops found'}
              </h3>
              <p className="text-sm text-muted-foreground max-w-md">
                {lang === 'fr'
                  ? 'Essayez de modifier vos critères de recherche ou de réinitialiser les filtres.'
                  : 'Try adjusting your search criteria or reset the filters.'}
              </p>
              <Button
                onClick={() => {
                  setSearchQuery('');
                  setCityFilter('');
                }}
                variant="outline"
                className="border-blue-300 text-blue-700 hover:bg-blue-50"
              >
                {lang === 'fr' ? 'Voir toutes les boutiques' : 'See all shops'}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {shops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} lang={lang} />
            ))}
          </div>
        )}

        {/* Back to home */}
        <div className="mt-10 flex justify-center">
          <Button
            variant="ghost"
            onClick={() => navigate('home')}
            className="text-slate-600 hover:text-blue-700 hover:bg-blue-50"
          >
            {lang === 'fr' ? '← Retour à l\'accueil' : '← Back to home'}
          </Button>
        </div>
      </main>
    </div>
  );
}
