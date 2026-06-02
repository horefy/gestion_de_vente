'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import ProductCard from '@/components/shared/ProductCard';
import CategoryCard from '@/components/shared/CategoryCard';
import { ProductCardSkeleton, CategoryCardSkeleton, ProductGridSkeleton } from '@/components/shared/LoadingSkeleton';
import {
  Search,
  ShoppingBag,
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
} from 'lucide-react';

export default function HomePage() {
  const { navigate, searchQuery, setSearchQuery } = useStore();
  const [categories, setCategories] = useState<any[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
  const [newProducts, setNewProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, featRes, prodRes] = await Promise.all([
          fetch('/api/categories').then((r) => r.json()),
          fetch('/api/products/featured').then((r) => r.json()),
          fetch('/api/products?limit=8&sort=createdAt&order=desc').then((r) => r.json()),
        ]);
        if (catRes.success) setCategories(catRes.data);
        if (featRes.success) setFeaturedProducts(featRes.data);
        if (prodRes.success) setNewProducts(prodRes.data.products || prodRes.data);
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

  const handleAddToCart = (product: any) => {
    const { addToCart } = useStore.getState();
    addToCart(product.id);
  };

  const handleAddToWishlist = (product: any) => {
    const { user } = useStore.getState();
    if (!user) {
      navigate('auth');
      return;
    }
    fetch('/api/wishlist/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ productId: product.id }),
    });
  };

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
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }} />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 lg:py-24">
          <div className="max-w-3xl mx-auto text-center space-y-6 md:space-y-8">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-4 py-2 text-white/90 text-sm font-medium">
              <Sparkles className="size-4 text-yellow-300" />
              <span>New arrivals every day</span>
            </div>

            {/* Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight tracking-tight">
              Discover Amazing{' '}
              <span className="text-yellow-300">Products</span>
            </h1>

            {/* Subheadline */}
            <p className="text-base sm:text-lg md:text-xl text-emerald-100 max-w-2xl mx-auto">
              Shop from thousands of sellers, find the best deals on electronics, fashion, home essentials and more.
            </p>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="max-w-xl mx-auto">
              <div className="relative flex items-center">
                <Search className="absolute left-4 size-5 text-muted-foreground z-10" />
                <Input
                  type="text"
                  placeholder="Search for products, brands, categories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 pr-4 py-6 text-base rounded-l-xl rounded-r-none border-0 bg-white shadow-lg focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                <Button
                  type="submit"
                  className="h-[52px] px-6 rounded-r-xl rounded-l-none bg-emerald-800 hover:bg-emerald-900 text-white border-0 shadow-lg"
                >
                  Search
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
                Shop Now
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('seller-register')}
                className="border-2 border-white/30 text-white hover:bg-white/10 font-semibold px-8 h-12 rounded-xl bg-transparent transition-all duration-200 hover:scale-105 hover:border-white/50"
              >
                <Store className="size-5 mr-2" />
                Sell on MarketZone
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
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Shop by Category</h2>
            <p className="text-muted-foreground mt-1 text-sm md:text-base">Browse our most popular categories</p>
          </div>
          <Button
            variant="ghost"
            onClick={() => navigate('search', { q: '' })}
            className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-medium gap-1"
          >
            View All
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
              <CategoryCard key={cat.id} category={cat} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <PackageIcon className="size-12 mx-auto mb-3 opacity-50" />
            <p>No categories available yet</p>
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
                <h2 className="text-2xl md:text-3xl font-bold text-foreground">Featured Products</h2>
              </div>
              <p className="text-muted-foreground text-sm md:text-base">Hand-picked deals just for you</p>
            </div>
            <Button
              variant="ghost"
              onClick={() => navigate('search', { q: '' })}
              className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-medium gap-1"
            >
              View All
              <ChevronRight className="size-4" />
            </Button>
          </div>

          {isLoading ? (
            <ProductGridSkeleton count={8} />
          ) : featuredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {featuredProducts.slice(0, 8).map((product: any) => (
                <ProductCard
                  key={product.id}
                  product={{
                    id: product.id,
                    name: product.name,
                    slug: product.slug,
                    price: product.price,
                    comparePrice: product.comparePrice,
                    images: product.images,
                    rating: product.rating,
                    reviewCount: product.reviewCount,
                    seller: product.seller,
                    isActive: product.isActive,
                  }}
                  onAddToCart={() => handleAddToCart(product)}
                  onAddToWishlist={() => handleAddToWishlist(product)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <ShoppingBag className="size-12 mx-auto mb-3 opacity-50" />
              <p>No featured products available yet</p>
            </div>
          )}
        </div>
      </section>

      {/* ============================================
          PROMOTIONS BANNER
          ============================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 shadow-xl">
          {/* Decorative shapes */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/4" />

          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 p-6 md:p-10">
            <div className="text-center md:text-left space-y-3">
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1 text-white text-sm font-semibold">
                <Zap className="size-4 text-yellow-300" />
                Limited Time Offer
              </div>
              <h3 className="text-2xl md:text-4xl font-bold text-white">
                Summer Sale — Up to 50% Off
              </h3>
              <p className="text-emerald-100 text-sm md:text-base max-w-md">
                Don&apos;t miss out on incredible discounts across all categories. Shop now and save big on your favorite items!
              </p>
            </div>
            <Button
              size="lg"
              onClick={() => navigate('search', { q: '' })}
              className="bg-white text-emerald-700 hover:bg-emerald-50 font-bold px-8 h-12 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 shrink-0"
            >
              Shop the Sale
              <ArrowRight className="size-5 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* ============================================
          NEW ARRIVALS
          ============================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="size-5 text-emerald-600" />
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">New Arrivals</h2>
            </div>
            <p className="text-muted-foreground text-sm md:text-base">Fresh products added recently</p>
          </div>
          <Button
            variant="ghost"
            onClick={() => navigate('search', { q: '' })}
            className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-medium gap-1"
          >
            View All
            <ChevronRight className="size-4" />
          </Button>
        </div>

        {isLoading ? (
          <ProductGridSkeleton count={6} />
        ) : newProducts.length > 0 ? (
          /* Horizontal scrollable on mobile, grid on larger screens */
          <div className="flex gap-4 overflow-x-auto pb-4 md:overflow-visible md:grid md:grid-cols-4 md:pb-0 scrollbar-thin">
            {newProducts.map((product: any) => (
              <div key={product.id} className="min-w-[260px] md:min-w-0">
                <ProductCard
                  product={{
                    id: product.id,
                    name: product.name,
                    slug: product.slug,
                    price: product.price,
                    comparePrice: product.comparePrice,
                    images: product.images,
                    rating: product.rating,
                    reviewCount: product.reviewCount,
                    seller: product.seller,
                    isActive: product.isActive,
                  }}
                  onAddToCart={() => handleAddToCart(product)}
                  onAddToWishlist={() => handleAddToWishlist(product)}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <ShoppingBag className="size-12 mx-auto mb-3 opacity-50" />
            <p>No new products available yet</p>
          </div>
        )}
      </section>

      {/* ============================================
          WHY CHOOSE US
          ============================================ */}
      <section className="bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          <div className="text-center mb-8 md:mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Why Choose MarketZone?</h2>
            <p className="text-muted-foreground mt-2 text-sm md:text-base">We make shopping easy, safe, and enjoyable</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-200 bg-card">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                  <Truck className="size-7 text-emerald-600" />
                </div>
                <h3 className="font-semibold text-foreground text-sm md:text-base">Free Shipping</h3>
                <p className="text-muted-foreground text-xs md:text-sm">Free delivery on orders over $50. Fast and reliable worldwide shipping.</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-200 bg-card">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                  <ShieldCheck className="size-7 text-emerald-600" />
                </div>
                <h3 className="font-semibold text-foreground text-sm md:text-base">Secure Payment</h3>
                <p className="text-muted-foreground text-xs md:text-sm">Your payment info is safe with industry-standard encryption protection.</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-200 bg-card">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                  <Headphones className="size-7 text-emerald-600" />
                </div>
                <h3 className="font-semibold text-foreground text-sm md:text-base">24/7 Support</h3>
                <p className="text-muted-foreground text-xs md:text-sm">Our dedicated team is here to help you around the clock, every day.</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-200 bg-card">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                  <RotateCcw className="size-7 text-emerald-600" />
                </div>
                <h3 className="font-semibold text-foreground text-sm md:text-base">Easy Returns</h3>
                <p className="text-muted-foreground text-xs md:text-sm">30-day hassle-free returns. Not satisfied? Get a full refund, no questions.</p>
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
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Stay in the Loop</h2>
            <p className="text-muted-foreground text-sm md:text-base">
              Subscribe to our newsletter for exclusive deals, new arrivals, and insider tips delivered straight to your inbox.
            </p>

            {isSubscribed ? (
              <div className="bg-emerald-100 text-emerald-700 rounded-xl px-4 py-3 font-medium text-sm flex items-center justify-center gap-2">
                <ShieldCheck className="size-4" />
                Thank you for subscribing! Check your inbox for a welcome surprise.
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} className="flex gap-2 max-w-md mx-auto">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="flex-1 bg-white border-emerald-200 focus-visible:ring-emerald-500"
                />
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 shrink-0"
                >
                  Subscribe
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

/* Simple icon component for empty state */
function PackageIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m7.5 4.27 9 5.15" />
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}
