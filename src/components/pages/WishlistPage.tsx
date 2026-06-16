'use client';
import { getAuthToken, setAuthToken } from '@/lib/auth-storage';

import { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import ProductCard from '@/components/shared/ProductCard';
import EmptyState from '@/components/shared/EmptyState';
import { ProductGridSkeleton } from '@/components/shared/LoadingSkeleton';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';

interface WishlistItem {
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
    seller: { shopName: string };
    isActive: boolean;
  };
}

export function WishlistPage() {
  const { user, navigate, addToCart, language } = useStore();
  const lang = language;
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadWishlist() {
      try {
        const token = getAuthToken();
        const res = await fetch('/api/wishlist', {
          credentials: 'include',
          headers: (token ? { 'x-auth-token': token } : {}) as Record<string, string>,
        });
        const data = await res.json();
        if (data.success && data.data) {
          setItems(data.data.items || data.data);
        }
      } catch (error) {
        console.error('Failed to load wishlist:', error);
      } finally {
        setIsLoading(false);
      }
    }
    loadWishlist();
  }, []);

  const handleRemoveFromWishlist = async (productId: string) => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-auth-token'] = token;
      const res = await fetch('/api/wishlist/remove', {
        method: 'DELETE',
        headers,
        credentials: 'include',
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (data.success) {
        setItems(items.filter((item) => item.productId !== productId));
        toast.success(t('toast.wishlistRemoved', lang));
      }
    } catch (error) {
      console.error('Failed to remove from wishlist:', error);
    }
  };

  const handleAddToCart = async (productId: string) => {
    const success = await addToCart(productId);
    if (success) {
      toast.success(t('toast.addedToCart', lang));
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">{t('wishlist.title', lang)}</h1>
        <ProductGridSkeleton count={4} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16">
        <EmptyState
          icon={<Heart className="h-16 w-16 text-muted-foreground" />}
          title={t('wishlist.loginRequired', lang)}
          description={t('wishlist.loginRequiredDesc', lang)}
          actionLabel={t('wishlist.signIn', lang)}
          onAction={() => navigate('auth', { mode: 'login' })}
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <EmptyState
          icon={<Heart className="h-16 w-16 text-muted-foreground" />}
          title={t('wishlist.empty', lang)}
          description={t('wishlist.emptyDesc', lang)}
          actionLabel={t('wishlist.explore', lang)}
          onAction={() => navigate('home')}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{t('wishlist.title', lang)}</h1>
        <span className="text-muted-foreground">{items.length} {t('wishlist.itemsCount', lang)}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {items.map((item) => (
          <div key={item.id} className="relative">
            <ProductCard
              product={item.product}
              onAddToWishlist={() => handleRemoveFromWishlist(item.productId)}
              onAddToCart={() => handleAddToCart(item.productId)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
