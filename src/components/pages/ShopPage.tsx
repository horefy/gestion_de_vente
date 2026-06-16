'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Store,
  Heart,
  Users,
  Star,
  Package,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ShoppingBag,
} from 'lucide-react';
import { toast } from 'sonner';
import { getAuthToken } from '@/lib/auth-storage';
import ProductCard from '@/components/shared/ProductCard';
import { ProductGridSkeleton } from '@/components/shared/LoadingSkeleton';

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
  seller: { id: string; shopName: string };
  category?: { id: string; name: string; slug: string } | null;
  isActive: boolean;
}

interface ShopInfo {
  id: string;
  shopName: string;
  shopSlug: string;
  shopLogo?: string | null;
  shopBanner?: string | null;
  shopDescription?: string | null;
  rating?: number;
  reviewCount?: number;
  productCount?: number;
  likeCount?: number;
  followCount?: number;
  isLiked?: boolean;
  isFollowing?: boolean;
  user?: { name?: string; email?: string; isActive?: boolean } | null;
}

function formatPrice(price: number, lang: string): string {
  const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
  return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
}

// ============================================
// MAIN SHOP PAGE COMPONENT (stub — basic but functional)
// ============================================
export default function ShopPage() {
  const { pageParams, language, navigate, user } = useStore();
  const lang = language;
  const shopId = (pageParams?.id || pageParams?.slug || '') as string;

  const [shop, setShop] = useState<ShopInfo | null>(null);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState('createdAt');
  const [orderBy, setOrderBy] = useState<'asc' | 'desc'>('desc');
  const [likeLoading, setLikeLoading] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const fetchShop = useCallback(async () => {
    if (!shopId) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await fetch(`/api/shops/${shopId}`);
      const data = await res.json();
      if (data.success && data.data) {
        setShop(data.data);
      }
    } catch (err) {
      console.error('Failed to load shop:', err);
    } finally {
      setIsLoading(false);
    }
  }, [shopId]);

  const fetchProducts = useCallback(
    async (p: number, sort: string, order: 'asc' | 'desc') => {
      if (!shopId) return;
      setIsLoadingProducts(true);
      try {
        const params = new URLSearchParams({
          page: String(p),
          limit: '12',
          sort,
          order,
        });
        const res = await fetch(`/api/shops/${shopId}/products?${params.toString()}`);
        const data = await res.json();
        if (data.success && data.data) {
          setProducts(data.data.products || []);
          setTotal(data.data.pagination?.total || 0);
          setTotalPages(data.data.pagination?.totalPages || 0);
          setPage(p);
        } else {
          setProducts([]);
          setTotal(0);
        }
      } catch (err) {
        console.error('Failed to load shop products:', err);
        setProducts([]);
      } finally {
        setIsLoadingProducts(false);
      }
    },
    [shopId]
  );

  useEffect(() => {
    fetchShop();
  }, [fetchShop]);

  useEffect(() => {
    fetchProducts(1, sortBy, orderBy);
  }, [fetchProducts, sortBy, orderBy]);

  const handleLike = async () => {
    if (!user) {
      navigate('auth');
      return;
    }
    if (!shop) return;
    const token = getAuthToken();
    if (!token) return;
    setLikeLoading(true);
    try {
      const res = await fetch(`/api/shops/${shop.id}/like`, {
        method: 'POST',
        headers: { 'x-auth-token': token },
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success && data.data) {
        setShop((prev) =>
          prev
            ? {
                ...prev,
                isLiked: data.data.isLiked,
                likeCount: data.data.likeCount,
              }
            : prev
        );
      } else if (data.error) {
        toast.error(data.error);
      }
    } catch {
      toast.error(lang === 'fr' ? 'Une erreur est survenue' : 'Something went wrong');
    } finally {
      setLikeLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!user) {
      navigate('auth');
      return;
    }
    if (!shop) return;
    const token = getAuthToken();
    if (!token) return;
    setFollowLoading(true);
    try {
      const res = await fetch(`/api/shops/${shop.id}/follow`, {
        method: 'POST',
        headers: { 'x-auth-token': token },
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success && data.data) {
        setShop((prev) =>
          prev
            ? {
                ...prev,
                isFollowing: data.data.isFollowing,
                followCount: data.data.followCount,
              }
            : prev
        );
        toast.success(
          data.data.isFollowing
            ? lang === 'fr'
              ? `Vous suivez ${shop.shopName}`
              : `You're following ${shop.shopName}`
            : lang === 'fr'
            ? 'Abonnement annulé'
            : 'Unfollowed'
        );
      } else if (data.error) {
        toast.error(data.error);
      }
    } catch {
      toast.error(lang === 'fr' ? 'Une erreur est survenue' : 'Something went wrong');
    } finally {
      setFollowLoading(false);
    }
  };

  const handleSortChange = (value: string) => {
    let sort = 'createdAt';
    let order: 'asc' | 'desc' = 'desc';
    if (value === 'price_low') {
      sort = 'price';
      order = 'asc';
    } else if (value === 'price_high') {
      sort = 'price';
      order = 'desc';
    } else if (value === 'rating') {
      sort = 'rating';
      order = 'desc';
    } else if (value === 'newest') {
      sort = 'createdAt';
      order = 'desc';
    } else if (value === 'name') {
      sort = 'name';
      order = 'asc';
    }
    setSortBy(sort);
    setOrderBy(order);
  };

  const sortValue =
    sortBy === 'price' && orderBy === 'asc'
      ? 'price_low'
      : sortBy === 'price' && orderBy === 'desc'
      ? 'price_high'
      : sortBy === 'rating'
      ? 'rating'
      : sortBy === 'name'
      ? 'name'
      : 'newest';

  // ============================================
  // RENDER
  // ============================================
  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <div className="h-48 bg-muted animate-pulse rounded-2xl" />
        <div className="h-8 w-64 bg-muted animate-pulse rounded" />
        <ProductGridSkeleton count={8} />
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <Store className="size-16 mx-auto mb-4 text-muted-foreground/50" />
        <h2 className="text-2xl font-bold text-foreground mb-2">
          {lang === 'fr' ? 'Boutique introuvable' : 'Shop not found'}
        </h2>
        <p className="text-muted-foreground mb-6">
          {lang === 'fr'
            ? 'Cette boutique n\'existe pas ou n\'est plus disponible.'
            : 'This shop does not exist or is no longer available.'}
        </p>
        <Button onClick={() => navigate('home')} className="bg-blue-600 hover:bg-blue-700">
          {lang === 'fr' ? 'Retour à l\'accueil' : 'Back to home'}
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <button onClick={() => navigate('home')} className="hover:text-blue-600">
          {t('nav.home', lang)}
        </button>
        <span>/</span>
        <span className="text-foreground font-medium">{shop.shopName}</span>
      </div>

      {/* Shop Banner + Info */}
      <Card className="overflow-hidden border-blue-100">
        {shop.shopBanner ? (
          <div className="h-32 md:h-48 w-full bg-gradient-to-r from-blue-600 to-teal-500 relative">
            <img
              src={shop.shopBanner}
              alt={shop.shopName}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="h-32 md:h-48 w-full bg-gradient-to-r from-blue-600 via-blue-500 to-teal-500" />
        )}
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6 -mt-16 md:-mt-20">
            {/* Logo */}
            <div className="shrink-0">
              <Avatar className="size-24 md:size-32 border-4 border-background shadow-lg rounded-full">
                <AvatarImage src={shop.shopLogo || ''} alt={shop.shopName} />
                <AvatarFallback className="bg-blue-100 text-blue-700 text-3xl font-bold rounded-full">
                  <Store className="size-10" />
                </AvatarFallback>
              </Avatar>
            </div>

            {/* Info + actions */}
            <div className="flex-1 space-y-3 pt-2 md:pt-16">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2">
                  {shop.shopName}
                  {shop.user?.isActive === false && (
                    <Badge variant="secondary" className="text-xs">
                      {lang === 'fr' ? 'Inactive' : 'Inactive'}
                    </Badge>
                  )}
                </h1>
                {shop.shopDescription && (
                  <p className="text-muted-foreground text-sm mt-1 max-w-2xl">
                    {shop.shopDescription}
                  </p>
                )}
              </div>

              {/* Stats */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                {typeof shop.rating === 'number' && (
                  <span className="flex items-center gap-1">
                    <Star className="size-4 text-yellow-400 fill-yellow-400" />
                    <span className="font-semibold text-foreground">{shop.rating.toFixed(1)}</span>
                    <span>({shop.reviewCount || 0})</span>
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Package className="size-4" />
                  {shop.productCount || 0} {lang === 'fr' ? 'produits' : 'products'}
                </span>
                <span className="flex items-center gap-1">
                  <Heart className="size-4" />
                  {shop.likeCount || 0}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="size-4" />
                  {shop.followCount || 0} {lang === 'fr' ? 'abonnés' : 'followers'}
                </span>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  variant={shop.isLiked ? 'default' : 'outline'}
                  size="sm"
                  onClick={handleLike}
                  disabled={likeLoading}
                  className={
                    shop.isLiked
                      ? 'bg-red-500 hover:bg-red-600 text-white'
                      : 'border-red-200 text-red-600 hover:bg-red-50'
                  }
                >
                  <Heart className={`size-4 mr-1.5 ${shop.isLiked ? 'fill-white' : ''}`} />
                  {shop.isLiked
                    ? lang === 'fr'
                      ? 'Aimé'
                      : 'Liked'
                    : lang === 'fr'
                    ? 'J\'aime'
                    : 'Like'}
                </Button>
                <Button
                  variant={shop.isFollowing ? 'default' : 'outline'}
                  size="sm"
                  onClick={handleFollow}
                  disabled={followLoading}
                  className={
                    shop.isFollowing
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'border-blue-200 text-blue-600 hover:bg-blue-50'
                  }
                >
                  <Users className="size-4 mr-1.5" />
                  {shop.isFollowing
                    ? lang === 'fr'
                      ? 'Abonné'
                      : 'Following'
                    : lang === 'fr'
                    ? 'Suivre'
                    : 'Follow'}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Products Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            {lang === 'fr' ? 'Produits de la boutique' : 'Shop Products'}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {total} {total <= 1 ? t('home.product', lang) : t('home.products', lang)}
          </p>
        </div>
        <Select value={sortValue} onValueChange={handleSortChange}>
          <SelectTrigger className="w-[180px] h-9 text-sm">
            <ArrowUpDown className="size-4 mr-2" />
            <SelectValue placeholder={t('category.sort', lang)} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">{t('category.sortNewest', lang)}</SelectItem>
            <SelectItem value="price_low">{t('category.sortPriceAsc', lang)}</SelectItem>
            <SelectItem value="price_high">{t('category.sortPriceDesc', lang)}</SelectItem>
            <SelectItem value="rating">
              {lang === 'fr' ? 'Mieux notés' : 'Highest Rated'}
            </SelectItem>
            <SelectItem value="name">{lang === 'fr' ? 'Nom (A-Z)' : 'Name (A-Z)'}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Products Grid */}
      {isLoadingProducts ? (
        <ProductGridSkeleton count={8} />
      ) : products.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-muted-foreground">
          <ShoppingBag className="size-12 mx-auto mb-3 opacity-50" />
          <p className="font-medium">
            {lang === 'fr' ? 'Aucun produit dans cette boutique' : 'No products in this shop'}
          </p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || isLoadingProducts}
            onClick={() => fetchProducts(page - 1, sortBy, orderBy)}
          >
            <ChevronLeft className="size-4" />
            {lang === 'fr' ? 'Précédent' : 'Previous'}
          </Button>
          <span className="text-sm text-muted-foreground px-2">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || isLoadingProducts}
            onClick={() => fetchProducts(page + 1, sortBy, orderBy)}
          >
            {lang === 'fr' ? 'Suivant' : 'Next'}
            <ChevronRight className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
