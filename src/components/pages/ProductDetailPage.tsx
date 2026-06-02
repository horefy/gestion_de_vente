'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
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
  DialogTrigger,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Heart,
  ShoppingCart,
  Zap,
  Truck,
  ShieldCheck,
  RotateCcw,
  Minus,
  Plus,
  Star,
  ThumbsUp,
  ThumbsDown,
  Store,
  ChevronRight,
  Share2,
  ZoomIn,
  PackageCheck,
  X,
} from 'lucide-react';
import StarRating from '@/components/shared/StarRating';
import PriceDisplay from '@/components/shared/PriceDisplay';
import ProductCard from '@/components/shared/ProductCard';
import EmptyState from '@/components/shared/EmptyState';
import { ProductGridSkeleton } from '@/components/shared/LoadingSkeleton';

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
// COMPONENT
// ============================================
export default function ProductDetailPage() {
  const { pageParams, navigate, addToCart, user, searchQuery } = useStore();
  const productId = pageParams?.id;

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

  // Related products
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [isLoadingRelated, setIsLoadingRelated] = useState(false);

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
          setError(data.error || 'Product not found');
        }
      } catch {
        if (!cancelled) setError('Failed to load product');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadProduct();
    return () => { cancelled = true; };
  }, [productId]);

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
  // COMPUTED VALUES
  // ============================================
  const images = product ? JSON.parse(product.images || '[]') : [];
  const mainImage = images[selectedImageIndex] || '/placeholder.png';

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

    // Find matching variant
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
      // Update images if variant has images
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
      await addToCart(product.id, selectedVariant?.id, quantity);
    } catch (err) {
      console.error('Add to cart error:', err);
    }
    setIsAddingToCart(false);
  };

  const handleBuyNow = async () => {
    if (!product) return;
    await addToCart(product.id, selectedVariant?.id, quantity);
    navigate('cart');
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
        // Refresh reviews
        setActiveTab('reviews');
        // Also update product rating
        if (product) {
          setProduct({ ...product, reviewCount: product.reviewCount + 1 });
        }
      }
    } catch {
      // silent
    }
    setIsSubmittingReview(false);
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
        {/* Breadcrumb skeleton */}
        <div className="h-5 w-64 bg-muted animate-pulse rounded mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Image skeleton */}
          <div className="space-y-4">
            <div className="aspect-square bg-muted animate-pulse rounded-xl" />
            <div className="flex gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="size-20 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          </div>
          {/* Info skeleton */}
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
          title={error || 'Product not found'}
          description="The product you're looking for doesn't exist or has been removed."
          actionLabel="Browse Products"
          onAction={() => navigate('home')}
        />
      </div>
    );
  }

  // ============================================
  // VARIANT IMAGES (when selected variant has images)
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
  if (product.weight) specifications.push(['Weight', `${product.weight} kg`]);
  if (product.dimensions) {
    try {
      const dims = JSON.parse(product.dimensions);
      specifications.push(['Dimensions', `${dims.length} × ${dims.width} × ${dims.height} cm`]);
    } catch {
      // ignore
    }
  }
  if (product.brand) specifications.push(['Brand', product.brand.name]);
  if (product.sku) specifications.push(['SKU', product.sku]);
  const tags = JSON.parse(product.tags || '[]');
  if (tags.length) specifications.push(['Tags', tags.join(', ')]);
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
              className="cursor-pointer text-emerald-600 hover:text-emerald-700"
              onClick={() => navigate('home')}
            >
              Home
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {product.category && (
            <>
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="cursor-pointer text-emerald-600 hover:text-emerald-700"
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
          {/* Main image with zoom */}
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
            {/* Zoom indicator */}
            <div className="absolute top-3 right-3 bg-background/80 backdrop-blur-sm rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <ZoomIn className="size-4 text-muted-foreground" />
            </div>
            {/* Discount badge on image */}
            {product.comparePrice && product.comparePrice > product.price && (
              <Badge className="absolute top-3 left-3 bg-emerald-600 text-white border-0 text-sm font-bold shadow-md">
                {Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)}%
                OFF
              </Badge>
            )}
            {/* Featured badge */}
            {product.isFeatured && (
              <Badge className="absolute bottom-3 left-3 bg-amber-500 text-white border-0 text-xs font-semibold">
                ⭐ Featured
              </Badge>
            )}
          </div>

          {/* Thumbnail gallery */}
          {displayImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
              {displayImages.map((img: string, idx: number) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative flex-shrink-0 size-20 rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                    selectedImageIndex === idx
                      ? 'border-emerald-600 ring-2 ring-emerald-200'
                      : 'border-transparent hover:border-emerald-300'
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
          {/* Product name */}
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">
            {product.name}
          </h1>

          {/* Rating + Review count + Seller */}
          <div className="flex flex-wrap items-center gap-3">
            <StarRating rating={product.rating} size="md" showCount count={product.reviewCount} />
            <Separator orientation="vertical" className="h-5" />
            <button
              onClick={() => setActiveTab('reviews')}
              className="text-sm text-emerald-600 hover:text-emerald-700 hover:underline font-medium"
            >
              {product.reviewCount} review{product.reviewCount !== 1 ? 's' : ''}
            </button>
            <Separator orientation="vertical" className="h-5" />
            <span className="text-sm text-muted-foreground">
              {product.salesCount} sold
            </span>
            <Separator orientation="vertical" className="h-5" />
            <button
              onClick={() => navigate('product', { id: product.seller.id })}
              className="text-sm text-emerald-600 hover:text-emerald-700 hover:underline font-medium flex items-center gap-1"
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
              <h3 className="font-semibold text-sm text-foreground">Options</h3>
              {Object.entries(attrOptions).map(([attrName, values]) => (
                <div key={attrName} className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    {attrName.charAt(0).toUpperCase() + attrName.slice(1)}:{' '}
                    <span className="text-emerald-600 font-semibold">
                      {selectedAttributes[attrName] || 'Select'}
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {values.map((val) => {
                      const isSelected = selectedAttributes[attrName] === val;
                      // Check if this attribute value is a color
                      const isColor =
                        val.toLowerCase() === 'red' ||
                        val.toLowerCase() === 'blue' ||
                        val.toLowerCase() === 'green' ||
                        val.toLowerCase() === 'black' ||
                        val.toLowerCase() === 'white' ||
                        val.toLowerCase() === 'yellow' ||
                        val.toLowerCase() === 'pink' ||
                        val.toLowerCase() === 'purple' ||
                        val.toLowerCase() === 'orange' ||
                        val.toLowerCase() === 'brown' ||
                        val.toLowerCase() === 'gray' ||
                        val.toLowerCase() === 'navy';

                      const colorMap: Record<string, string> = {
                        red: 'bg-red-500',
                        blue: 'bg-blue-500',
                        green: 'bg-green-500',
                        black: 'bg-black',
                        white: 'bg-white border-2 border-gray-300',
                        yellow: 'bg-yellow-400',
                        pink: 'bg-pink-400',
                        purple: 'bg-purple-500',
                        orange: 'bg-orange-500',
                        brown: 'bg-amber-800',
                        gray: 'bg-gray-400',
                        navy: 'bg-indigo-900',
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
                                ? 'ring-2 ring-emerald-600 ring-offset-2'
                                : 'hover:ring-2 hover:ring-gray-300 hover:ring-offset-1'
                            }`}
                            title={val}
                          >
                            {isSelected && (
                              <svg
                                className={`absolute inset-0 m-auto size-4 ${
                                  val.toLowerCase() === 'white' || val.toLowerCase() === 'yellow'
                                    ? 'text-gray-700'
                                    : 'text-white'
                                }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={3}
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M5 13l4 4L19 7"
                                />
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
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'border-gray-200 bg-background text-foreground hover:border-emerald-300 hover:bg-emerald-50/50'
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
            <label className="text-sm font-medium text-foreground">Quantity</label>
            <div className="flex items-center gap-3">
              <div className="flex items-center border rounded-lg overflow-hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none hover:bg-emerald-50"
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
                  className="h-10 w-10 rounded-none hover:bg-emerald-50"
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
              <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 font-medium">
                <ShieldCheck className="size-3.5 mr-1" />
                In Stock
              </Badge>
            )}
            {stockStatus === 'low_stock' && (
              <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 font-medium">
                <PackageCheck className="size-3.5 mr-1" />
                Low Stock — Only {stockQuantity} left
              </Badge>
            )}
            {stockStatus === 'out_of_stock' && (
              <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 font-medium">
                <X className="size-3.5 mr-1" />
                Out of Stock
              </Badge>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              size="lg"
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2 h-12 text-base shadow-md shadow-emerald-200"
              onClick={handleAddToCart}
              disabled={stockStatus === 'out_of_stock' || isAddingToCart}
            >
              <ShoppingCart className="size-5" />
              {isAddingToCart ? 'Adding...' : 'Add to Cart'}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="flex-1 border-emerald-600 text-emerald-600 hover:bg-emerald-50 font-semibold gap-2 h-12 text-base"
              onClick={handleBuyNow}
              disabled={stockStatus === 'out_of_stock'}
            >
              <Zap className="size-5" />
              Buy Now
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
                  : 'hover:border-emerald-300 hover:text-emerald-600'
              }`}
              onClick={handleAddToWishlist}
            >
              <Heart className={`size-4 ${isWishlisted ? 'fill-red-500' : ''}`} />
              {isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Share2 className="size-4" />
              Share
            </Button>
          </div>

          <Separator />

          {/* Shipping Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <div className="flex items-center justify-center size-10 rounded-full bg-emerald-100">
                <Truck className="size-5 text-emerald-600" />
              </div>
              <div>
                <p className="font-medium text-foreground">
                  {currentPrice >= 50 ? 'Free Shipping' : 'Standard Shipping'}
                </p>
                <p className="text-muted-foreground text-xs">
                  {currentPrice >= 50
                    ? 'Free shipping on orders over $50'
                    : 'Shipping calculated at checkout'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="flex items-center justify-center size-10 rounded-full bg-blue-100">
                <RotateCcw className="size-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-foreground">Easy Returns</p>
                <p className="text-muted-foreground text-xs">
                  30-day return policy. Free returns.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="flex items-center justify-center size-10 rounded-full bg-amber-100">
                <ShieldCheck className="size-5 text-amber-600" />
              </div>
              <div>
                <p className="font-medium text-foreground">Secure Checkout</p>
                <p className="text-muted-foreground text-xs">
                  SSL encrypted payment processing.
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Seller Info Card */}
          <Card className="border-emerald-200 bg-emerald-50/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <Avatar className="size-14 border-2 border-emerald-200">
                  <AvatarImage src={product.seller.shopLogo || undefined} />
                  <AvatarFallback className="bg-emerald-100 text-emerald-700 font-bold">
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
                      {product.seller.totalSales} sales
                    </span>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-emerald-600 text-emerald-600 hover:bg-emerald-50 shrink-0"
                  onClick={() => navigate('home')}
                >
                  Visit Shop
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
            Description
          </TabsTrigger>
          <TabsTrigger value="specifications" className="px-6">
            Specifications
          </TabsTrigger>
          <TabsTrigger value="reviews" className="px-6">
            Reviews ({product.reviewCount})
          </TabsTrigger>
        </TabsList>

        {/* Description Tab */}
        <TabsContent value="description" className="mt-6">
          <Card>
            <CardContent className="p-6">
              <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {product.description || 'No description available for this product.'}
              </div>
              {tags.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {tags.map((tag: string) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer hover:bg-emerald-100 hover:text-emerald-700 transition-colors"
                      onClick={() => {
                        navigate('search', { q: tag });
                      }}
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
                  No specifications available.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reviews Tab */}
        <TabsContent value="reviews" className="mt-6 space-y-6">
          {/* Rating Summary */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-8">
                {/* Average Rating */}
                <div className="flex flex-col items-center justify-center md:min-w-[180px]">
                  <span className="text-5xl font-bold text-foreground">
                    {reviewStats?.averageRating?.toFixed(1) || product.rating.toFixed(1)}
                  </span>
                  <StarRating
                    rating={reviewStats?.averageRating || product.rating}
                    size="lg"
                  />
                  <span className="text-sm text-muted-foreground mt-1">
                    {reviewStats?.total || product.reviewCount} review
                    {(reviewStats?.total || product.reviewCount) !== 1 ? 's' : ''}
                  </span>
                </div>

                {/* Rating Breakdown */}
                <div className="flex-1 space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviewStats?.distribution?.[star] || 0;
                    const total = reviewStats?.total || product.reviewCount || 1;
                    const percentage = (count / total) * 100;
                    return (
                      <div key={star} className="flex items-center gap-3">
                        <span className="text-sm font-medium w-12 text-right">
                          {star} star
                        </span>
                        <div className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-10">{count}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Write Review Button */}
                <div className="flex items-start">
                  <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
                        <Star className="size-4" />
                        Write a Review
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Write a Review</DialogTitle>
                        <DialogDescription>
                          Share your experience with this product
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        {/* Star Rating Selector */}
                        <div>
                          <label className="text-sm font-medium text-foreground mb-2 block">
                            Rating
                          </label>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                onClick={() => setReviewRating(star)}
                                className="p-1 hover:scale-110 transition-transform"
                              >
                                <Star
                                  className={`size-7 ${
                                    star <= reviewRating
                                      ? 'fill-emerald-500 text-emerald-500'
                                      : 'text-muted-foreground/30'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                        {/* Title */}
                        <div>
                          <label className="text-sm font-medium text-foreground mb-2 block">
                            Title
                          </label>
                          <Input
                            placeholder="Summarize your experience"
                            value={reviewTitle}
                            onChange={(e) => setReviewTitle(e.target.value)}
                          />
                        </div>
                        {/* Comment */}
                        <div>
                          <label className="text-sm font-medium text-foreground mb-2 block">
                            Review
                          </label>
                          <Textarea
                            placeholder="What did you like or dislike?"
                            rows={4}
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => setReviewDialogOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          className="bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={handleSubmitReview}
                          disabled={isSubmittingReview || !reviewComment.trim()}
                        >
                          {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Reviews List */}
          {isLoadingReviews ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="flex gap-4">
                      <div className="size-10 bg-muted animate-pulse rounded-full" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-1/4 bg-muted animate-pulse rounded" />
                        <div className="h-3 w-full bg-muted animate-pulse rounded" />
                        <div className="h-3 w-3/4 bg-muted animate-pulse rounded" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : allReviews.length > 0 ? (
            <div className="space-y-4">
              {allReviews.map((review) => (
                <Card key={review.id}>
                  <CardContent className="p-6">
                    <div className="flex gap-4">
                      <Avatar className="size-10">
                        <AvatarImage src={review.user.image || undefined} />
                        <AvatarFallback className="bg-emerald-100 text-emerald-700 text-sm font-semibold">
                          {review.user.name?.charAt(0).toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm text-foreground">
                            {review.user.name}
                          </span>
                          {review.isVerified && (
                            <Badge
                              variant="secondary"
                              className="text-[10px] bg-emerald-100 text-emerald-700 border-0"
                            >
                              Verified Purchase
                            </Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {new Date(review.createdAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                        <div className="mt-1">
                          <StarRating rating={review.rating} size="sm" />
                        </div>
                        {review.title && (
                          <h4 className="font-semibold text-sm text-foreground mt-2">
                            {review.title}
                          </h4>
                        )}
                        {review.comment && (
                          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                            {review.comment}
                          </p>
                        )}
                        {/* Review Images */}
                        {(() => {
                          try {
                            const reviewImages = JSON.parse(review.images || '[]');
                            return reviewImages.length > 0 ? (
                              <div className="flex gap-2 mt-3">
                                {reviewImages.map((img: string, i: number) => (
                                  <img
                                    key={i}
                                    src={img}
                                    alt={`Review image ${i + 1}`}
                                    className="size-16 rounded-lg object-cover border"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).style.display = 'none';
                                    }}
                                  />
                                ))}
                              </div>
                            ) : null;
                          } catch {
                            return null;
                          }
                        })()}
                        {/* Helpful buttons */}
                        <div className="flex items-center gap-4 mt-3">
                          <span className="text-xs text-muted-foreground">Helpful?</span>
                          <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-emerald-600 transition-colors">
                            <ThumbsUp className="size-3.5" />
                            {review.helpfulYes}
                          </button>
                          <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-red-500 transition-colors">
                            <ThumbsDown className="size-3.5" />
                            {review.helpfulNo}
                          </button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8">
                <EmptyState
                  icon={<Star className="size-12" strokeWidth={1} />}
                  title="No reviews yet"
                  description="Be the first to review this product!"
                />
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* ========== RELATED PRODUCTS ========== */}
      {relatedProducts.length > 0 && (
        <section className="mt-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground">Related Products</h2>
            <Button
              variant="ghost"
              className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
              onClick={() =>
                navigate('category', {
                  id: product.category.id,
                  slug: product.category.slug,
                })
              }
            >
              View All
              <ChevronRight className="size-4 ml-1" />
            </Button>
          </div>
          {isLoadingRelated ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {relatedProducts.map((p: any) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
