'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import {
  Heart,
  ShoppingCart,
  Zap,
  Truck,
  ShieldCheck,
  RotateCcw,
  Minus,
  Plus,
  ThumbsUp,
  ThumbsDown,
  Store,
  ChevronRight,
  Share2,
  ZoomIn,
  PackageCheck,
  X,
  Loader2,
  Sparkles,
  Eye,
  Trash2,
  Flame,
} from 'lucide-react';
import StarRating from '@/components/shared/StarRating';
import PriceDisplay from '@/components/shared/PriceDisplay';
import ProductCard from '@/components/shared/ProductCard';
import EmptyState from '@/components/shared/EmptyState';
import { ProductGridSkeleton } from '@/components/shared/LoadingSkeleton';
import { toast } from 'sonner';

// ============================================
// TYPES
// ============================================
interface Variant {
  id: string;
  sku: string;
  name: string;
  price: number;
  comparePrice?: number;
  attributes: string;
  images: string;
  isActive: boolean;
  inventory?: { quantity: number; reserved: number; lowStockThreshold: number } | null;
}

interface Seller {
  id: string;
  shopName: string;
  shopLogo?: string | null;
  shopDescription?: string | null;
  rating: number;
  totalSales: number;
  isApproved: boolean;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface Review {
  id: string;
  rating: number;
  title?: string | null;
  comment?: string | null;
  images: string;
  isVerified: boolean;
  helpfulYes: number;
  helpfulNo: number;
  createdAt: string;
  user: { id: string; name: string; image?: string | null };
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDesc?: string | null;
  sku: string;
  price: number;
  comparePrice?: number | null;
  images: string;
  isActive: boolean;
  isFeatured: boolean;
  weight?: number | null;
  dimensions?: string | null;
  tags: string;
  rating: number;
  reviewCount: number;
  viewCount: number;
  salesCount: number;
  createdAt: string;
  seller: Seller;
  category: Category;
  subCategory?: { id: string; name: string; slug: string } | null;
  brand?: { id: string; name: string; slug: string } | null;
  variants: Variant[];
  inventory: { quantity: number; reserved: number; lowStockThreshold: number }[];
  reviews: Review[];
}

interface ReviewStats {
  total: number;
  averageRating: number;
  distribution: Record<string, number>;
}

// ============================================
// COMPACT PRODUCT CARD - For "Recently Viewed" horizontal scroll row
// ============================================
function CompactProductCard({ product, lang }: { product: any; lang: string }) {
  const { navigate } = useStore();
  const [isImageLoaded, setIsImageLoaded] = useState(false);

  const images = JSON.parse(product.images || '[]');
  const img = images[0] || '/placeholder.png';

  const formatCompactPrice = (price: number) => {
    const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
    return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
  };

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
        {product.isFeatured && (
          <Badge className="absolute top-1.5 left-1.5 bg-blue-600 text-white border-0 text-[10px] font-semibold">
            <Flame className="size-2.5 mr-0.5" />
            {lang === 'fr' ? 'Top' : 'Top'}
          </Badge>
        )}
      </div>
      <div className="p-2.5 space-y-1">
        <h3 className="text-xs font-medium text-foreground line-clamp-1 group-hover:text-blue-700 transition-colors">
          {product.name}
        </h3>
        <p className="text-sm font-bold text-blue-700">
          {formatCompactPrice(product.price)}
        </p>
      </div>
    </button>
  );
}

// ============================================
// COMPONENT
// ============================================
export default function ProductDetailPage() {
  const { pageParams, navigate, addToCart, user, language, recentlyViewed, addRecentlyViewed, clearRecentlyViewed } = useStore();
  const lang = language;
  const productId = pageParams?.id || pageParams?.slug;

  const formatPrice = (price: number) => {
    const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
    return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
  };

  // State
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Image gallery
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });

  // Variant & quantity
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);

  // Wishlist
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  // Reviews
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  // Review form
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Helpful votes tracking
  const [votedReviews, setVotedReviews] = useState<Set<string>>(new Set());

  // Seller reviews
  const [sellerReviews, setSellerReviews] = useState<any[]>([]);
  const [sellerReviewDialogOpen, setSellerReviewDialogOpen] = useState(false);
  const [sellerReviewRating, setSellerReviewRating] = useState(5);
  const [sellerReviewComment, setSellerReviewComment] = useState('');
  const [isSubmittingSellerReview, setIsSubmittingSellerReview] = useState(false);

  // Related products
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [isLoadingRelated, setIsLoadingRelated] = useState(false);

  // "You may also like" - related products via /api/products/related
  const [youMayLikeProducts, setYouMayLikeProducts] = useState<any[]>([]);
  const [isLoadingYouMayLike, setIsLoadingYouMayLike] = useState(false);

  // Recently viewed products (excluding current)
  const [recentlyViewedProducts, setRecentlyViewedProducts] = useState<any[]>([]);
  const [isLoadingRecentlyViewed, setIsLoadingRecentlyViewed] = useState(false);

  // Tab
  const [activeTab, setActiveTab] = useState('description');

  // ============================================
  // FETCH PRODUCT
  // ============================================
  useEffect(() => {
    if (!productId) return;
    let cancelled = false;

    async function loadProduct() {
      setIsLoading(true);
      setError(null);
      setSelectedImageIndex(0);
      setSelectedVariant(null);
      setSelectedAttributes({});
      setQuantity(1);

      try {
        const res = await fetch(`/api/products/${productId}`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success && data.data) {
          setProduct(data.data);
          // Record this product visit in the recently viewed list
          if (data.data?.id) {
            addRecentlyViewed(data.data.id);
          }
          if (data.data.variants?.length > 0) {
            setSelectedVariant(data.data.variants[0]);
            try {
              const attrs = JSON.parse(data.data.variants[0].attributes || '{}');
              setSelectedAttributes(attrs);
            } catch {
              // ignore parse error
            }
          }
        } else {
          setError(data.error || t('product.productNotFound', lang));
        }
      } catch {
        if (!cancelled) setError(t('product.productNotFound', lang));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadProduct();
    return () => { cancelled = true; };
  }, [productId, lang]);

  // ============================================
  // FETCH REVIEWS
  // ============================================
  useEffect(() => {
    if (!productId || activeTab !== 'reviews') return;
    let cancelled = false;

    async function loadReviews() {
      setIsLoadingReviews(true);
      try {
        const res = await fetch(`/api/reviews?productId=${productId}`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success && data.data) {
          setAllReviews(data.data.reviews || []);
          setReviewStats(data.data.stats || null);
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setIsLoadingReviews(false);
      }
    }

    loadReviews();
    return () => { cancelled = true; };
  }, [productId, activeTab]);

  // ============================================
  // FETCH SELLER REVIEWS
  // ============================================
  useEffect(() => {
    if (!product?.seller?.id || activeTab !== 'reviews') return;
    let cancelled = false;

    async function loadSellerReviews() {
      try {
        const res = await fetch(`/api/seller-reviews?sellerId=${product.seller.id}`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success && data.data) {
          setSellerReviews(data.data.reviews || data.data || []);
        }
      } catch {
        // silent
      }
    }

    loadSellerReviews();
    return () => { cancelled = true; };
  }, [product?.seller?.id, activeTab]);

  // ============================================
  // FETCH RELATED PRODUCTS
  // ============================================
  useEffect(() => {
    if (!product?.category?.id) return;
    let cancelled = false;

    async function loadRelated() {
      setIsLoadingRelated(true);
      try {
        const res = await fetch(`/api/products?category=${product.category.slug}&limit=4`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success && data.data?.products) {
          setRelatedProducts(
            data.data.products.filter((p: any) => p.id !== product.id).slice(0, 4)
          );
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setIsLoadingRelated(false);
      }
    }

    loadRelated();
    return () => { cancelled = true; };
  }, [product?.category?.slug, product?.id]);

  // ============================================
  // FETCH "YOU MAY ALSO LIKE" PRODUCTS
  // Uses the dedicated /api/products/related endpoint which sorts by
  // isFeatured DESC, salesCount DESC, rating DESC.
  // ============================================
  useEffect(() => {
    if (!product?.id) return;
    let cancelled = false;

    async function loadYouMayLike() {
      setIsLoadingYouMayLike(true);
      try {
        const res = await fetch(`/api/products/related?productId=${product.id}&limit=8`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success && Array.isArray(data.data)) {
          setYouMayLikeProducts(data.data);
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setIsLoadingYouMayLike(false);
      }
    }

    loadYouMayLike();
    return () => { cancelled = true; };
  }, [product?.id]);

  // ============================================
  // FETCH RECENTLY VIEWED PRODUCTS (excluding current)
  // Uses the global recentlyViewed list from the store and fetches their details.
  // ============================================
  useEffect(() => {
    if (!product?.id) return;
    // Filter out the current product from the recently viewed list
    const otherIds = recentlyViewed.filter((id) => id !== product.id).slice(0, 8);
    if (otherIds.length === 0) {
      setRecentlyViewedProducts([]);
      return;
    }
    let cancelled = false;

    async function loadRecentlyViewed() {
      setIsLoadingRecentlyViewed(true);
      try {
        const idsParam = otherIds.join(',');
        const res = await fetch(`/api/products?ids=${encodeURIComponent(idsParam)}&limit=8`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success && data.data?.products) {
          // Re-sort products to match the localStorage order
          const orderMap = new Map(otherIds.map((id, idx) => [id, idx]));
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
  }, [product?.id, recentlyViewed]);

  // ============================================
  // COMPUTED VALUES
  // ============================================
  const images = product ? JSON.parse(product.images || '[]') : [];

  const currentPrice = selectedVariant ? selectedVariant.price : product?.price ?? 0;
  const currentComparePrice = selectedVariant
    ? selectedVariant.comparePrice
    : product?.comparePrice ?? undefined;

  const stockQuantity = selectedVariant
    ? selectedVariant.inventory?.quantity ?? 0
    : product?.inventory?.[0]?.quantity ?? 0;
  const lowStockThreshold = selectedVariant
    ? selectedVariant.inventory?.lowStockThreshold ?? 5
    : product?.inventory?.[0]?.lowStockThreshold ?? 5;

  const stockStatus =
    stockQuantity <= 0
      ? 'out_of_stock'
      : stockQuantity <= lowStockThreshold
        ? 'low_stock'
        : 'in_stock';

  const maxQuantity = Math.min(stockQuantity, 99);

  // Extract variant attribute options
  const attributeOptions = useCallback(() => {
    if (!product?.variants?.length) return {};
    const options: Record<string, string[]> = {};
    product.variants.forEach((v) => {
      try {
        const attrs = JSON.parse(v.attributes || '{}');
        Object.entries(attrs).forEach(([key, value]) => {
          if (!options[key]) options[key] = [];
          if (!options[key].includes(String(value))) {
            options[key].push(String(value));
          }
        });
      } catch {
        // ignore
      }
    });
    return options;
  }, [product?.variants]);

  const attrOptions = attributeOptions();

  // ============================================
  // HANDLERS
  // ============================================
  const handleAttributeChange = (attrName: string, value: string) => {
    const newAttrs = { ...selectedAttributes, [attrName]: value };
    setSelectedAttributes(newAttrs);

    const matchingVariant = product?.variants?.find((v) => {
      try {
        const vAttrs = JSON.parse(v.attributes || '{}');
        return Object.entries(newAttrs).every(
          ([k, val]) => String(vAttrs[k]) === String(val)
        );
      } catch {
        return false;
      }
    });

    if (matchingVariant) {
      setSelectedVariant(matchingVariant);
      const variantImages = JSON.parse(matchingVariant.images || '[]');
      if (variantImages.length > 0) {
        setSelectedImageIndex(0);
      }
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;
    setIsAddingToCart(true);
    try {
      const success = await addToCart(product.id, selectedVariant?.id, quantity);
      if (success) {
        toast.success(t('product.addedToCart', lang));
      } else {
        toast.error(t('common.error', lang));
      }
    } catch (err) {
      console.error('Add to cart error:', err);
      toast.error(t('auth.networkError', lang));
    }
    setIsAddingToCart(false);
  };

  const handleBuyNow = async () => {
    if (!product) return;
    setIsAddingToCart(true);
    try {
      const success = await addToCart(product.id, selectedVariant?.id, quantity);
      if (success) {
        navigate('cart');
      }
    } catch (err) {
      console.error('Buy now error:', err);
    }
    setIsAddingToCart(false);
  };

  const handleAddToWishlist = async () => {
    if (!product) return;
    if (!user) {
      navigate('auth');
      return;
    }
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      if (isWishlisted) {
        await fetch('/api/wishlist/remove', {
          method: 'DELETE',
          headers,
          credentials: 'include',
          body: JSON.stringify({ productId: product.id }),
        });
      } else {
        await fetch('/api/wishlist/add', {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify({ productId: product.id }),
        });
      }
      setIsWishlisted(!isWishlisted);
    } catch {
      // silent
    }
  };

  const handleSubmitReview = async () => {
    if (!product || !user) return;
    setIsSubmittingReview(true);
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setReviewDialogOpen(false);
        setReviewTitle('');
        setReviewComment('');
        setReviewRating(5);
        setActiveTab('reviews');
        if (product) {
          setProduct({ ...product, reviewCount: product.reviewCount + 1 });
        }
        toast.success(lang === 'fr' ? 'Avis soumis avec succès !' : 'Review submitted successfully!');
      } else {
        toast.error(data.error || (lang === 'fr' ? 'Erreur lors de la soumission' : 'Error submitting review'));
      }
    } catch {
      toast.error(lang === 'fr' ? 'Erreur réseau' : 'Network error');
    }
    setIsSubmittingReview(false);
  };

  const handleHelpfulVote = async (reviewId: string, vote: 'yes' | 'no') => {
    if (votedReviews.has(reviewId)) {
      toast.error(t('product.alreadyVoted', lang));
      return;
    }
    if (!user) {
      navigate('auth');
      return;
    }
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch(`/api/reviews/${reviewId}/helpful`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ vote }),
      });
      const data = await res.json();
      if (data.success) {
        setVotedReviews((prev) => new Set(prev).add(reviewId));
        setAllReviews((prev) =>
          prev.map((r) =>
            r.id === reviewId
              ? { ...r, helpfulYes: r.helpfulYes + (vote === 'yes' ? 1 : 0), helpfulNo: r.helpfulNo + (vote === 'no' ? 1 : 0) }
              : r
          )
        );
        toast.success(t('product.voteRecorded', lang));
      } else {
        toast.error(data.error || (lang === 'fr' ? 'Erreur lors du vote' : 'Error recording vote'));
      }
    } catch {
      toast.error(lang === 'fr' ? 'Erreur réseau' : 'Network error');
    }
  };

  const handleSubmitSellerReview = async () => {
    if (!product || !user) return;
    setIsSubmittingSellerReview(true);
    try {
      const token = localStorage.getItem('marketzone_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/seller-reviews', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          sellerId: product.seller.id,
          rating: sellerReviewRating,
          comment: sellerReviewComment,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSellerReviewDialogOpen(false);
        setSellerReviewRating(5);
        setSellerReviewComment('');
        toast.success(t('product.shopReviewSubmitted', lang));
        // Refresh seller reviews
        try {
          const srRes = await fetch(`/api/seller-reviews?sellerId=${product.seller.id}`);
          const srData = await srRes.json();
          if (srData.success && srData.data) {
            setSellerReviews(srData.data.reviews || srData.data || []);
          }
        } catch {
          // silent
        }
      } else {
        toast.error(data.error || (lang === 'fr' ? 'Erreur lors de la soumission' : 'Error submitting review'));
      }
    } catch {
      toast.error(lang === 'fr' ? 'Erreur réseau' : 'Network error');
    }
    setIsSubmittingSellerReview(false);
  };

  const handleImageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isZoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  // ============================================
  // LOADING STATE
  // ============================================
  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="h-5 w-64 bg-muted animate-pulse rounded mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="aspect-square bg-muted animate-pulse rounded-xl" />
            <div className="flex gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="size-20 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-8 w-3/4 bg-muted animate-pulse rounded" />
            <div className="h-5 w-1/3 bg-muted animate-pulse rounded" />
            <div className="h-10 w-1/2 bg-muted animate-pulse rounded" />
            <div className="h-20 w-full bg-muted animate-pulse rounded" />
            <div className="h-12 w-full bg-muted animate-pulse rounded" />
            <div className="h-12 w-full bg-muted animate-pulse rounded" />
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // ERROR STATE
  // ============================================
  if (error || !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <EmptyState
          icon={<PackageCheck className="size-16" strokeWidth={1} />}
          title={error || t('product.productNotFound', lang)}
          description={t('product.productNotFoundDesc', lang)}
          actionLabel={t('product.browseProducts', lang)}
          onAction={() => navigate('home')}
        />
      </div>
    );
  }

  // ============================================
  // VARIANT IMAGES
  // ============================================
  const displayImages = (() => {
    if (selectedVariant) {
      const variantImages = JSON.parse(selectedVariant.images || '[]');
      if (variantImages.length > 0) return variantImages;
    }
    return images;
  })();

  // Specifications from product attributes
  const specifications: [string, string][] = [];
  if (product.weight) specifications.push([t('product.weight', lang), `${product.weight} kg`]);
  if (product.dimensions) {
    try {
      const dims = JSON.parse(product.dimensions);
      specifications.push([t('product.dimensions', lang), `${dims.length} × ${dims.width} × ${dims.height} cm`]);
    } catch {
      // ignore
    }
  }
  if (product.brand) specifications.push([t('product.brand', lang), product.brand.name]);
  if (product.sku) specifications.push(['SKU', product.sku]);
  const tags = JSON.parse(product.tags || '[]');
  // Add variant attributes as specs
  if (selectedVariant) {
    try {
      const attrs = JSON.parse(selectedVariant.attributes || '{}');
      Object.entries(attrs).forEach(([k, v]) => {
        specifications.push([k.charAt(0).toUpperCase() + k.slice(1), String(v)]);
      });
    } catch {
      // ignore
    }
  }

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      {/* ========== BREADCRUMB ========== */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink
              className="cursor-pointer text-blue-600 hover:text-blue-700"
              onClick={() => navigate('home')}
            >
              {t('nav.home', lang)}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {product.category && (
            <>
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="cursor-pointer text-blue-600 hover:text-blue-700"
                  onClick={() =>
                    navigate('category', { id: product.category.id, slug: product.category.slug })
                  }
                >
                  {product.category.name}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </>
          )}
          <BreadcrumbItem>
            <BreadcrumbPage className="text-foreground truncate max-w-[200px] sm:max-w-none">
              {product.name}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* ========== MAIN SECTION ========== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        {/* ---------- LEFT: IMAGES ---------- */}
        <div className="space-y-4">
          <div
            className="relative aspect-square rounded-xl overflow-hidden bg-muted border group cursor-zoom-in"
            onMouseEnter={() => setIsZoomed(true)}
            onMouseLeave={() => setIsZoomed(false)}
            onMouseMove={handleImageMouseMove}
          >
            <img
              src={displayImages[selectedImageIndex] || '/placeholder.png'}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-300"
              style={
                isZoomed
                  ? {
                      transform: 'scale(2)',
                      transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                    }
                  : {}
              }
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/placeholder.png';
              }}
            />
            <div className="absolute top-3 right-3 bg-background/80 backdrop-blur-sm rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <ZoomIn className="size-4 text-muted-foreground" />
            </div>
            {product.comparePrice && product.comparePrice > product.price && (
              <Badge className="absolute top-3 left-3 bg-blue-600 text-white border-0 text-sm font-bold shadow-md">
                {Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)}% {t('product.off', lang)}
              </Badge>
            )}
            {product.isFeatured && (
              <Badge className="absolute bottom-3 left-3 bg-amber-500 text-white border-0 text-xs font-semibold">
                ⭐ {t('product.featuredBadge', lang)}
              </Badge>
            )}
          </div>

          {displayImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
              {displayImages.map((img: string, idx: number) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative flex-shrink-0 size-20 rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                    selectedImageIndex === idx
                      ? 'border-blue-600 ring-2 ring-blue-200'
                      : 'border-transparent hover:border-blue-300'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} ${idx + 1}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/placeholder.png';
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ---------- RIGHT: PRODUCT INFO ---------- */}
        <div className="space-y-5">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">
            {product.name}
          </h1>

          {/* Rating + Review count + Seller */}
          <div className="flex flex-wrap items-center gap-3">
            <StarRating rating={product.rating} size="md" showCount count={product.reviewCount} />
            <Separator orientation="vertical" className="h-5" />
            <button
              onClick={() => setActiveTab('reviews')}
              className="text-sm text-blue-600 hover:text-blue-700 hover:underline font-medium"
            >
              {product.reviewCount} {t('product.reviews', lang).toLowerCase()}
            </button>
            <Separator orientation="vertical" className="h-5" />
            <span className="text-sm text-muted-foreground">
              {product.salesCount} {t('product.sold', lang)}
            </span>
            <Separator orientation="vertical" className="h-5" />
            <span className="text-sm text-muted-foreground">
              {allReviews.reduce((sum, r) => sum + r.helpfulYes, 0)} {t('product.helpful', lang)}
            </span>
            <Separator orientation="vertical" className="h-5" />
            <button
              onClick={() => navigate('product', { id: product.seller.id })}
              className="text-sm text-blue-600 hover:text-blue-700 hover:underline font-medium flex items-center gap-1"
            >
              <Store className="size-3.5" />
              {product.seller.shopName}
            </button>
          </div>

          {/* Price */}
          <div className="flex items-center gap-3">
            <PriceDisplay price={currentPrice} comparePrice={currentComparePrice} size="lg" />
          </div>

          {/* Short description */}
          {product.shortDesc && (
            <p className="text-muted-foreground text-sm leading-relaxed">
              {product.shortDesc}
            </p>
          )}

          <Separator />

          {/* Variant Selector */}
          {product.variants?.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-semibold text-sm text-foreground">{t('product.options', lang)}</h3>
              {Object.entries(attrOptions).map(([attrName, values]) => (
                <div key={attrName} className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    {attrName.charAt(0).toUpperCase() + attrName.slice(1)}:{' '}
                    <span className="text-blue-600 font-semibold">
                      {selectedAttributes[attrName] || t('product.select', lang)}
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {values.map((val) => {
                      const isSelected = selectedAttributes[attrName] === val;
                      const isColor =
                        ['red', 'blue', 'green', 'black', 'white', 'yellow', 'pink', 'purple', 'orange', 'brown', 'gray', 'navy'].includes(val.toLowerCase());

                      const colorMap: Record<string, string> = {
                        red: 'bg-red-500', green: 'bg-green-500', black: 'bg-black',
                        white: 'bg-white border-2 border-gray-300', yellow: 'bg-yellow-400',
                        pink: 'bg-pink-400', purple: 'bg-purple-500', orange: 'bg-orange-500',
                        brown: 'bg-amber-800', gray: 'bg-gray-400', navy: 'bg-slate-800',
                        blue: 'bg-sky-500',
                      };

                      if (isColor) {
                        return (
                          <button
                            key={val}
                            onClick={() => handleAttributeChange(attrName, val)}
                            className={`relative size-9 rounded-full transition-all duration-200 ${
                              colorMap[val.toLowerCase()] || 'bg-gray-300'
                            } ${
                              isSelected
                                ? 'ring-2 ring-blue-600 ring-offset-2'
                                : 'hover:ring-2 hover:ring-gray-300 hover:ring-offset-1'
                            }`}
                            title={val}
                          >
                            {isSelected && (
                              <svg
                                className={`absolute inset-0 m-auto size-4 ${
                                  val.toLowerCase() === 'white' || val.toLowerCase() === 'yellow'
                                    ? 'text-slate-700'
                                    : 'text-white'
                                }`}
                                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </button>
                        );
                      }

                      return (
                        <button
                          key={val}
                          onClick={() => handleAttributeChange(attrName, val)}
                          className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all duration-200 ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                              : 'border-gray-200 bg-background text-foreground hover:border-blue-300 hover:bg-blue-50/50'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quantity Selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">{t('product.quantity', lang)}</label>
            <div className="flex items-center gap-3">
              <div className="flex items-center border rounded-lg overflow-hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none hover:bg-blue-50"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="size-4" />
                </Button>
                <Input
                  type="number"
                  min={1}
                  max={maxQuantity}
                  value={quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    if (!isNaN(val) && val >= 1 && val <= maxQuantity) {
                      setQuantity(val);
                    }
                  }}
                  className="h-10 w-16 text-center border-0 focus-visible:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none hover:bg-blue-50"
                  onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                  disabled={quantity >= maxQuantity}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Stock Status */}
          <div className="flex items-center gap-2">
            {stockStatus === 'in_stock' && (
              <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100 font-medium">
                <ShieldCheck className="size-3.5 mr-1" />
                {t('product.inStock', lang)}
              </Badge>
            )}
            {stockStatus === 'low_stock' && (
              <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 font-medium">
                <PackageCheck className="size-3.5 mr-1" />
                {t('product.lowStock', lang)} — {t('product.onlyLeft', lang).replace('{n}', String(stockQuantity))}
              </Badge>
            )}
            {stockStatus === 'out_of_stock' && (
              <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 font-medium">
                <X className="size-3.5 mr-1" />
                {t('product.outOfStock', lang)}
              </Badge>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              size="lg"
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2 h-12 text-base shadow-md shadow-blue-200"
              onClick={handleAddToCart}
              disabled={stockStatus === 'out_of_stock' || isAddingToCart}
              aria-label={t('product.addToCart', lang)}
            >
              <ShoppingCart className="size-5" />
              {isAddingToCart ? t('product.adding', lang) : t('product.addToCart', lang)}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="flex-1 border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold gap-2 h-12 text-base"
              onClick={handleBuyNow}
              disabled={stockStatus === 'out_of_stock'}
              aria-label={t('product.buyNow', lang)}
            >
              <Zap className="size-5" />
              {t('product.buyNow', lang)}
            </Button>
          </div>

          {/* Wishlist + Share */}
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              className={`gap-2 ${
                isWishlisted
                  ? 'border-red-300 text-red-500 hover:bg-red-50'
                  : 'hover:border-blue-300 hover:text-blue-600'
              }`}
              onClick={handleAddToWishlist}
            >
              <Heart className={`size-4 ${isWishlisted ? 'fill-red-500' : ''}`} />
              {isWishlisted ? t('product.wishlisted', lang) : t('product.addToList', lang)}
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Share2 className="size-4" />
              {t('product.share', lang)}
            </Button>
          </div>

          <Separator />

          {/* Shipping Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <div className="flex items-center justify-center size-10 rounded-full bg-blue-100">
                <Truck className="size-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-foreground">
                  {currentPrice >= 250000 ? t('cart.freeShipping', lang) : t('checkout.standardShipping', lang)}
                </p>
                <p className="text-muted-foreground text-xs">
                  {currentPrice >= 250000
                    ? t('product.freeShippingOver', lang).replace('{amount}', formatPrice(250000))
                    : t('product.shippingAtCheckout', lang)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="flex items-center justify-center size-10 rounded-full bg-teal-100">
                <RotateCcw className="size-5 text-teal-600" />
              </div>
              <div>
                <p className="font-medium text-foreground">{t('product.easyReturns', lang)}</p>
                <p className="text-muted-foreground text-xs">
                  {t('product.easyReturnsDesc', lang)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="flex items-center justify-center size-10 rounded-full bg-amber-100">
                <ShieldCheck className="size-5 text-amber-600" />
              </div>
              <div>
                <p className="font-medium text-foreground">{t('product.secureCheckout', lang)}</p>
                <p className="text-muted-foreground text-xs">
                  {t('product.secureCheckoutDesc', lang)}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Seller Info Card */}
          <Card className="border-blue-200 bg-blue-50/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <Avatar className="size-14 border-2 border-blue-200">
                  <AvatarImage src={product.seller.shopLogo || undefined} />
                  <AvatarFallback className="bg-blue-100 text-blue-700 font-bold">
                    {product.seller.shopName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-foreground truncate">
                    {product.seller.shopName}
                  </h4>
                  <div className="flex items-center gap-2 mt-1">
                    <StarRating rating={product.seller.rating} size="sm" />
                    <span className="text-xs text-muted-foreground">
                      {product.seller.totalSales} {t('product.sales', lang)}
                    </span>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-blue-600 text-blue-600 hover:bg-blue-50 shrink-0"
                  onClick={() => navigate('home')}
                >
                  {t('product.visitShop', lang)}
                  <ChevronRight className="size-4 ml-1" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ========== PRODUCT DETAIL TABS ========== */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-12">
        <TabsList className="w-full sm:w-auto justify-start overflow-x-auto">
          <TabsTrigger value="description" className="px-6">
            {t('product.description', lang)}
          </TabsTrigger>
          <TabsTrigger value="specifications" className="px-6">
            {t('product.specifications', lang)}
          </TabsTrigger>
          <TabsTrigger value="reviews" className="px-6">
            {t('product.reviews', lang)} ({product.reviewCount})
          </TabsTrigger>
        </TabsList>

        {/* Description Tab */}
        <TabsContent value="description" className="mt-6">
          <Card>
            <CardContent className="p-6">
              <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {product.description || t('product.noDescription', lang)}
              </div>
              {tags.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {tags.map((tag: string) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer hover:bg-blue-100 hover:text-blue-700 transition-colors"
                      onClick={() => navigate('search', { q: tag })}
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Specifications Tab */}
        <TabsContent value="specifications" className="mt-6">
          <Card>
            <CardContent className="p-6">
              {specifications.length > 0 ? (
                <div className="divide-y">
                  {specifications.map(([key, value], idx) => (
                    <div
                      key={key}
                      className={`flex py-3 ${idx % 2 === 0 ? 'bg-muted/30' : ''} px-4 -mx-4 rounded`}
                    >
                      <span className="w-1/3 font-medium text-sm text-foreground">{key}</span>
                      <span className="w-2/3 text-sm text-muted-foreground">{value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  {t('product.noSpecs', lang)}
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reviews Tab */}
        <TabsContent value="reviews" className="mt-6 space-y-6">
          {/* Write Review Button */}
          <div className="flex justify-end">
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
              onClick={() => {
                if (!user) { navigate('auth'); return; }
                setReviewDialogOpen(true);
              }}
            >
              {t('product.writeReview', lang)}
            </Button>
          </div>

          {/* Rating Summary */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-8">
                <div className="flex flex-col items-center justify-center md:min-w-[180px]">
                  <span className="text-5xl font-bold text-foreground">
                    {reviewStats?.averageRating?.toFixed(1) || product.rating.toFixed(1)}
                  </span>
                  <StarRating rating={reviewStats?.averageRating || product.rating} size="lg" />
                  <span className="text-sm text-muted-foreground mt-1">
                    {reviewStats?.total || product.reviewCount} {t('product.reviews', lang).toLowerCase()}
                  </span>
                </div>

                <div className="flex-1 space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviewStats?.distribution?.[star] || 0;
                    const total = reviewStats?.total || product.reviewCount || 1;
                    const percentage = (count / total) * 100;
                    return (
                      <div key={star} className="flex items-center gap-3">
                        <span className="text-sm font-medium w-16 text-right">
                          {star} {t('product.star', lang)}
                        </span>
                        <div className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full transition-all duration-300"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-8">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Reviews List */}
          {isLoadingReviews ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="size-6 animate-spin text-blue-600" />
            </div>
          ) : allReviews.length > 0 ? (
            <div className="space-y-4">
              {allReviews.map((review) => {
                const reviewImages = JSON.parse(review.images || '[]');
                return (
                  <Card key={review.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <Avatar className="size-10">
                          <AvatarImage src={review.user.image || undefined} />
                          <AvatarFallback className="bg-blue-100 text-blue-700 text-sm font-semibold">
                            {review.user.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm">{review.user.name}</span>
                            {review.isVerified && (
                              <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700">
                                {t('product.verifiedPurchase', lang)}
                              </Badge>
                            )}
                          </div>
                          <StarRating rating={review.rating} size="sm" />
                          {review.title && (
                            <p className="font-medium text-sm mt-2">{review.title}</p>
                          )}
                          {review.comment && (
                            <p className="text-sm text-muted-foreground mt-1">{review.comment}</p>
                          )}
                          {reviewImages.length > 0 && (
                            <div className="flex gap-2 mt-3">
                              {reviewImages.map((img: string, idx: number) => (
                                <img key={idx} src={img} alt={`${product.name} - ${idx + 1}`} className="size-16 rounded-md object-cover" />
                              ))}
                            </div>
                          )}
                          <div className="flex items-center gap-4 mt-3">
                            <button
                              onClick={() => handleHelpfulVote(review.id, 'yes')}
                              disabled={votedReviews.has(review.id)}
                              className={`flex items-center gap-1 text-xs transition-colors ${
                                votedReviews.has(review.id)
                                  ? 'text-muted-foreground/50 cursor-not-allowed'
                                  : 'text-muted-foreground hover:text-blue-600'
                              }`}
                            >
                              <ThumbsUp className="size-3" />
                              {review.helpfulYes} {t('product.helpful', lang)}
                            </button>
                            <button
                              onClick={() => handleHelpfulVote(review.id, 'no')}
                              disabled={votedReviews.has(review.id)}
                              className={`flex items-center gap-1 text-xs transition-colors ${
                                votedReviews.has(review.id)
                                  ? 'text-muted-foreground/50 cursor-not-allowed'
                                  : 'text-muted-foreground hover:text-red-500'
                              }`}
                            >
                              <ThumbsDown className="size-3" />
                              {review.helpfulNo} {t('product.notHelpful', lang)}
                            </button>
                            <button className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                              {t('product.report', lang)}
                            </button>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(review.createdAt).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US')}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">{t('product.noReviews', lang)}</p>
              </CardContent>
            </Card>
          )}

          {/* Seller / Shop Reviews Section */}
          <Card className="mt-6">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <Avatar className="size-10 border border-blue-200">
                    <AvatarImage src={product.seller.shopLogo || undefined} />
                    <AvatarFallback className="bg-blue-100 text-blue-700 font-bold text-sm">
                      {product.seller.shopName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-foreground">{t('product.shopReviews', lang)}</h3>
                    <p className="text-sm text-muted-foreground">{product.seller.shopName}</p>
                  </div>
                  <StarRating rating={product.seller.rating} size="sm" showCount count={sellerReviews.length} />
                </div>
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
                  onClick={() => {
                    if (!user) { navigate('auth'); return; }
                    setSellerReviewDialogOpen(true);
                  }}
                >
                  <Store className="size-4" />
                  {t('product.reviewThisShop', lang)}
                </Button>
              </div>

              <Separator className="mb-4" />

              {sellerReviews.length > 0 ? (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {sellerReviews.map((sr: any) => (
                    <div key={sr.id} className="flex items-start gap-3">
                      <Avatar className="size-8">
                        <AvatarImage src={sr.user?.image || undefined} />
                        <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                          {(sr.user?.name || 'U').charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{sr.user?.name || 'User'}</span>
                          <StarRating rating={sr.rating} size="sm" />
                        </div>
                        {sr.comment && (
                          <p className="text-sm text-muted-foreground mt-1">{sr.comment}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(sr.createdAt).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">{t('product.noShopReviews', lang)}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ========== RELATED PRODUCTS ========== */}
      {(relatedProducts.length > 0 || isLoadingRelated) && (
        <section className="mt-12">
          <h2 className="text-xl font-bold text-foreground mb-6">{t('product.relatedProducts', lang)}</h2>
          {isLoadingRelated ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((p: any) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ========== YOU MAY ALSO LIKE ========== */}
      {(youMayLikeProducts.length > 0 || isLoadingYouMayLike) && (
        <section className="mt-12">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="size-5 text-blue-600" />
            <h2 className="text-xl md:text-2xl font-bold text-foreground">
              {lang === 'fr' ? 'Vous aimerez aussi' : 'You may also like'}
            </h2>
          </div>
          {isLoadingYouMayLike ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {youMayLikeProducts.map((p: any) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ========== RECENTLY VIEWED ========== */}
      {recentlyViewedProducts.length > 0 && (
        <section className="mt-12">
          <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Eye className="size-5 text-blue-600" />
              <h2 className="text-xl md:text-2xl font-bold text-foreground">
                {lang === 'fr' ? 'Vus récemment' : 'Recently Viewed'}
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                clearRecentlyViewed();
                setRecentlyViewedProducts([]);
                toast.success(lang === 'fr' ? 'Historique effacé' : 'History cleared');
              }}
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
              {recentlyViewedProducts.map((p: any) => (
                <CompactProductCard key={p.id} product={p} lang={lang} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ========== REVIEW DIALOG ========== */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('product.writeReview', lang)}</DialogTitle>
            <DialogDescription>{t('product.yourReview', lang)}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} onClick={() => setReviewRating(s)} className="p-0.5">
                  <svg
                    className={`size-7 ${s <= reviewRating ? 'fill-blue-500 text-blue-500' : 'text-muted-foreground/30'}`}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                  </svg>
                </button>
              ))}
            </div>
            <Input
              placeholder={t('product.reviewTitleField', lang)}
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
            />
            <Textarea
              placeholder={t('product.yourReview', lang)}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewDialogOpen(false)}>
              {t('common.cancel', lang)}
            </Button>
            <Button
              onClick={handleSubmitReview}
              disabled={isSubmittingReview || !reviewComment.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSubmittingReview ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
              {t('product.submitReview', lang)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========== SELLER REVIEW DIALOG ========== */}
      <Dialog open={sellerReviewDialogOpen} onOpenChange={setSellerReviewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('product.reviewThisShop', lang)}</DialogTitle>
            <DialogDescription>{product.seller.shopName}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} onClick={() => setSellerReviewRating(s)} className="p-0.5">
                  <svg
                    className={`size-7 ${s <= sellerReviewRating ? 'fill-blue-500 text-blue-500' : 'text-muted-foreground/30'}`}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                  </svg>
                </button>
              ))}
            </div>
            <Textarea
              placeholder={t('product.shopReviewComment', lang)}
              value={sellerReviewComment}
              onChange={(e) => setSellerReviewComment(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSellerReviewDialogOpen(false)}>
              {t('common.cancel', lang)}
            </Button>
            <Button
              onClick={handleSubmitSellerReview}
              disabled={isSubmittingSellerReview || !sellerReviewComment.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSubmittingSellerReview ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
              {t('product.submitShopReview', lang)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
