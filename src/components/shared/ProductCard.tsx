'use client';

import { useState } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Heart, ShoppingCart, Eye, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import StarRating from './StarRating';
import PriceDisplay from './PriceDisplay';
import { toast } from 'sonner';

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    comparePrice?: number;
    images: string; // JSON string
    rating: number;
    reviewCount: number;
    seller: { shopName: string };
    category?: { id: string; name: string; slug: string };
    isActive: boolean;
  };
  onAddToCart?: () => void;
  onAddToWishlist?: () => void;
}

export default function ProductCard({
  product,
  onAddToCart,
  onAddToWishlist,
}: ProductCardProps) {
  const { navigate, language, addToCart, user } = useStore();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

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
    if (!user) {
      navigate('auth');
      return;
    }
    setIsWishlisted(!isWishlisted);
    onAddToWishlist?.();
  };

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.stopPropagation();
    // Let addToCart handle auth check (uses localStorage token, works after page refresh)
    if (isAddingToCart) return;

    setIsAddingToCart(true);
    try {
      const success = await addToCart(product.id);
      if (success) {
        setJustAdded(true);
        onAddToCart?.();
        toast.success(t('toast.addedToCart', language));
        setTimeout(() => setJustAdded(false), 2000);
      } else {
        toast.error(t('common.error', language));
      }
    } catch {
      toast.error(t('common.error', language));
    } finally {
      setIsAddingToCart(false);
    }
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
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/placeholder.png';
          }}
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
            -{discountPercent}%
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
          <Button
            size="icon"
            variant="secondary"
            className="size-8 rounded-full shadow-md bg-white/90 hover:bg-white border-0"
            onClick={handleCardClick}
          >
            <Eye className="size-4 text-muted-foreground" />
          </Button>
        </div>

        {/* Inactive overlay */}
        {!product.isActive && (
          <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
            <Badge variant="secondary" className="text-xs">
              {t('product.outOfStock', language)}
            </Badge>
          </div>
        )}
      </div>

      {/* Content Section */}
      <div className="p-3 md:p-4 space-y-2">
        {/* Seller Name */}
        <p className="text-sm text-emerald-600 font-semibold truncate">
          <span className="text-emerald-500 font-normal text-xs">{t('product.boutique', language)}:</span>{' '}
          {product.seller.shopName}
        </p>

        {/* Category Name */}
        {product.category && (
          <p className="text-xs text-muted-foreground truncate">
            {product.category.name}
          </p>
        )}

        {/* Product Name */}
        <h3 className="font-medium text-sm text-foreground line-clamp-2 leading-snug min-h-[2.5rem] group-hover:text-emerald-700 transition-colors duration-200">
          {product.name}
        </h3>

        {/* Rating */}
        <StarRating
          rating={product.rating}
          size="sm"
          showCount
          count={product.reviewCount}
        />

        {/* Price */}
        <PriceDisplay
          price={product.price}
          comparePrice={product.comparePrice}
          size="sm"
        />

        {/* Add to Cart Button */}
        <Button
          onClick={handleAddToCart}
          disabled={!product.isActive || isAddingToCart}
          aria-label={`${t('product.addToCart', language)} - ${product.name}`}
          className={`w-full h-11 text-sm gap-2 mt-1 transition-all ${
            justAdded
              ? 'bg-green-600 hover:bg-green-600 text-white'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="size-4" />
              {t('product.addedToCart', language)}
            </>
          ) : isAddingToCart ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {t('product.adding', language)}
            </>
          ) : (
            <>
              <ShoppingCart className="size-4" />
              {t('product.addToCart', language)}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
