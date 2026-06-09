'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import ProductCard from '@/components/shared/ProductCard';
import { ProductGridSkeleton } from '@/components/shared/LoadingSkeleton';
import StarRating from '@/components/shared/StarRating';
import {
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Home,
  X,
  Package,
  Star,
  LayoutGrid,
  List,
  FolderOpen,
  Tag,
  Sparkles,
  ChevronRight as ChevronRightIcon,
} from 'lucide-react';

interface Filters {
  minPrice: string;
  maxPrice: string;
  brands: string[];
  rating: number;
  inStock: boolean;
}

// Category icon mapping based on category name keywords
const CATEGORY_ICONS: Record<string, string> = {
  'electronique': '💻',
  'electronics': '💻',
  'mode': '👗',
  'fashion': '👗',
  'maison': '🏠',
  'home': '🏠',
  'jardin': '🌿',
  'garden': '🌿',
  'sport': '⚽',
  'sports': '⚽',
  'livre': '📚',
  'book': '📚',
  'beaute': '💄',
  'beauty': '💄',
  'auto': '🚗',
  'automotive': '🚗',
  'jouet': '🧸',
  'toy': '🧸',
  'toys': '🧸',
  'jeux': '🎮',
  'games': '🎮',
  'alimentation': '🍎',
  'food': '🍎',
  'sante': '🏥',
  'health': '🏥',
  'informatique': '🖥️',
  'computer': '🖥️',
  'telephone': '📱',
  'phone': '📱',
  'mobile': '📱',
};

function getCategoryIcon(name: string): string {
  const lower = name.toLowerCase();
  for (const [keyword, icon] of Object.entries(CATEGORY_ICONS)) {
    if (lower.includes(keyword)) return icon;
  }
  return '📦';
}

export default function CategoryPage() {
  const { pageParams, navigate, language } = useStore();
  const lang = language;

  const [category, setCategory] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({
    minPrice: '',
    maxPrice: '',
    brands: [],
    rating: 0,
    inStock: false,
  });
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [availableBrands, setAvailableBrands] = useState<any[]>([]);

  const SORT_OPTIONS = [
    { value: 'newest', label: t('category.sortNewest', lang), sort: 'createdAt', order: 'desc' },
    { value: 'price-low', label: t('category.sortPriceAsc', lang), sort: 'price', order: 'asc' },
    { value: 'price-high', label: t('category.sortPriceDesc', lang), sort: 'price', order: 'desc' },
    { value: 'rating', label: t('category.sortPopular', lang), sort: 'rating', order: 'desc' },
    { value: 'best-selling', label: lang === 'fr' ? 'Meilleures ventes' : 'Best Selling', sort: 'salesCount', order: 'desc' },
    { value: 'name-asc', label: lang === 'fr' ? 'Nom : A-Z' : 'Name: A-Z', sort: 'name', order: 'asc' },
  ];

  // Load category info
  useEffect(() => {
    async function loadCategory() {
      const categoryId = pageParams.id || pageParams.slug;
      if (!categoryId) return;
      try {
        const res = await fetch(`/api/categories/${categoryId}?XTransformPort=3030`).then((r) => r.json());
        if (res.success && res.data) {
          setCategory(res.data);
        }
      } catch (error) {
        console.error('Failed to load category:', error);
      }
    }
    loadCategory();
  }, [pageParams.id, pageParams.slug]);

  // Load products
  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();

      // Use category slug for the API filter
      if (category?.slug) {
        params.set('category', category.slug);
      }

      // Sort
      const sortOption = SORT_OPTIONS.find((o) => o.value === sortBy) || SORT_OPTIONS[0];
      params.set('sort', sortOption.sort);
      params.set('order', sortOption.order);

      // Pagination
      params.set('page', String(page));
      params.set('limit', '12');

      // Price filters
      if (filters.minPrice) params.set('minPrice', filters.minPrice);
      if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);

      const res = await fetch(`/api/products?${params}&XTransformPort=3030`).then((r) => r.json());
      if (res.success && res.data) {
        const prods = res.data.products || res.data;
        setProducts(Array.isArray(prods) ? prods : []);

        if (res.data.pagination) {
          setPagination(res.data.pagination);
        }

        // Extract unique brands from products
        const brands = new Map<string, string>();
        prods.forEach((p: any) => {
          if (p.brand?.id && p.brand?.name) {
            brands.set(p.brand.id, p.brand.name);
          }
        });
        if (brands.size > 0) {
          setAvailableBrands(
            Array.from(brands.entries()).map(([id, name]) => ({ id, name }))
          );
        }
      }
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setIsLoading(false);
    }
  }, [category, sortBy, page, filters.minPrice, filters.maxPrice]);

  useEffect(() => {
    if (category) {
      loadProducts();
    }
  }, [category, loadProducts]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [sortBy, filters]);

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
    fetch('/api/wishlist/add?XTransformPort=3030', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ productId: product.id }),
    });
  };

  const toggleBrand = (brandId: string) => {
    setFilters((prev) => ({
      ...prev,
      brands: prev.brands.includes(brandId)
        ? prev.brands.filter((b) => b !== brandId)
        : [...prev.brands, brandId],
    }));
  };

  const clearFilters = () => {
    setFilters({
      minPrice: '',
      maxPrice: '',
      brands: [],
      rating: 0,
      inStock: false,
    });
    setSortBy('newest');
    setPage(1);
  };

  const hasActiveFilters =
    filters.minPrice ||
    filters.maxPrice ||
    filters.brands.length > 0 ||
    filters.rating > 0 ||
    filters.inStock;

  const FilterSidebar = () => (
    <div className="space-y-6">
      {/* Price Range */}
      <div>
        <h4 className="font-semibold text-foreground mb-3 text-sm">{t('category.priceRange', lang)}</h4>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            placeholder={t('category.min', lang)}
            value={filters.minPrice}
            onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
            className="h-9 text-sm"
          />
          <span className="text-muted-foreground text-xs">{t('category.to', lang)}</span>
          <Input
            type="number"
            placeholder={t('category.max', lang)}
            value={filters.maxPrice}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
            className="h-9 text-sm"
          />
        </div>
      </div>

      <Separator />

      {/* Brand Filter */}
      {availableBrands.length > 0 && (
        <>
          <div>
            <h4 className="font-semibold text-foreground mb-3 text-sm">{t('category.brand', lang)}</h4>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {availableBrands.map((brand) => (
                <label
                  key={brand.id}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <Checkbox
                    checked={filters.brands.includes(brand.id)}
                    onCheckedChange={() => toggleBrand(brand.id)}
                    className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                  />
                  <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                    {brand.name}
                  </span>
                </label>
              ))}
            </div>
          </div>
          <Separator />
        </>
      )}

      {/* Rating Filter */}
      <div>
        <h4 className="font-semibold text-foreground mb-3 text-sm">{t('category.rating', lang)}</h4>
        <div className="space-y-2">
          {[4, 3, 2, 1].map((rating) => (
            <button
              key={rating}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  rating: prev.rating === rating ? 0 : rating,
                }))
              }
              className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-sm transition-colors ${
                filters.rating === rating
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'hover:bg-muted text-muted-foreground'
              }`}
            >
              <div className="flex items-center">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`size-3.5 ${
                      i < rating
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-muted-foreground/30'
                    }`}
                  />
                ))}
              </div>
              <span>{t('category.upTo', lang)}</span>
            </button>
          ))}
        </div>
      </div>

      <Separator />

      {/* Availability Toggle */}
      <div>
        <h4 className="font-semibold text-foreground mb-3 text-sm">{t('category.availability', lang)}</h4>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{t('category.inStockOnly', lang)}</span>
          <Switch
            checked={filters.inStock}
            onCheckedChange={(checked) =>
              setFilters((prev) => ({ ...prev, inStock: checked as boolean }))
            }
            className="data-[state=checked]:bg-emerald-600"
          />
        </div>
      </div>

      <Separator />

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button
          variant="outline"
          onClick={clearFilters}
          className="w-full text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
        >
          <X className="size-4 mr-1" />
          {t('category.clearAllFilters', lang)}
        </Button>
      )}
    </div>
  );

  const renderPagination = () => {
    if (pagination.totalPages <= 1) return null;

    const pages: (number | string)[] = [];
    const totalPages = pagination.totalPages;
    const currentPage = pagination.page;

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('...');
      for (
        let i = Math.max(2, currentPage - 1);
        i <= Math.min(totalPages - 1, currentPage + 1);
        i++
      ) {
        pages.push(i);
      }
      if (currentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }

    return (
      <div className="flex items-center justify-center gap-1 mt-8">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={currentPage === 1}
          className="h-9 w-9 p-0"
        >
          <ChevronLeft className="size-4" />
        </Button>
        {pages.map((p, i) =>
          typeof p === 'string' ? (
            <span key={`dots-${i}`} className="px-2 text-muted-foreground">
              ...
            </span>
          ) : (
            <Button
              key={p}
              variant={currentPage === p ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPage(p)}
              className={`h-9 w-9 p-0 ${
                currentPage === p
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                  : ''
              }`}
            >
              {p}
            </Button>
          )
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
          className="h-9 w-9 p-0"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    );
  };

  // Subcategory button renderer with icons
  const renderSubcategoryButton = (sub: any) => {
    const icon = sub.icon || getCategoryIcon(sub.name);
    return (
      <button
        key={sub.id}
        onClick={() => navigate('category', { id: sub.id, slug: sub.slug })}
        className="group flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-emerald-200 bg-card text-sm font-medium text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 hover:shadow-sm transition-all duration-200"
      >
        <span className="text-lg">{icon}</span>
        <span className="group-hover:text-emerald-800 transition-colors">{sub.name}</span>
        <ChevronRightIcon className="size-3.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity text-emerald-500" />
      </button>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
      {/* Breadcrumb */}
      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink
              className="cursor-pointer text-muted-foreground hover:text-emerald-600"
              onClick={() => navigate('home')}
            >
              <Home className="size-3.5" />
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink
              className="cursor-pointer text-muted-foreground hover:text-emerald-600"
              onClick={() => navigate('search', { q: '' })}
            >
              {t('category.allProducts', lang)}
            </BreadcrumbLink>
          </BreadcrumbItem>
          {category && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="text-emerald-600 font-medium">
                  {category.name}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>

      {/* Category Header */}
      {category && (
        <div className="mb-6 md:mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                {category.name}
              </h1>
              {category.description && (
                <p className="text-muted-foreground mt-1 text-sm md:text-base max-w-2xl">
                  {category.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {/* Active filter badges */}
              {hasActiveFilters && (
                <Badge
                  variant="secondary"
                  className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1"
                >
                  <SlidersHorizontal className="size-3" />
                  {t('category.filtersActive', lang)}
                </Badge>
              )}
              <Badge variant="outline" className="text-muted-foreground">
                {pagination.total} {pagination.total === 1 ? t('category.product', lang) : t('category.products', lang)}
              </Badge>
            </div>
          </div>

          {/* Subcategories with icons */}
          {category.subCategories && category.subCategories.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {category.subCategories.map((sub: any) => renderSubcategoryButton(sub))}
            </div>
          )}
          {category.children && category.children.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {category.children.map((child: any) => renderSubcategoryButton(child))}
            </div>
          )}
        </div>
      )}

      {/* Main Content Layout */}
      <div className="flex gap-6 lg:gap-8">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block w-64 shrink-0">
          <Card className="sticky top-24">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <SlidersHorizontal className="size-4 text-emerald-600" />
                {t('category.filters', lang)}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <FilterSidebar />
            </CardContent>
          </Card>
        </aside>

        {/* Product Grid Area */}
        <div className="flex-1 min-w-0">
          {/* Sort & View Bar */}
          <div className="flex items-center justify-between gap-4 mb-6 bg-muted/30 rounded-lg p-3">
            {/* Mobile Filter Button */}
            <Sheet open={isMobileFilterOpen} onOpenChange={setIsMobileFilterOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="lg:hidden gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                >
                  <SlidersHorizontal className="size-4" />
                  {t('category.filters', lang)}
                  {hasActiveFilters && (
                    <Badge className="size-5 p-0 flex items-center justify-center bg-emerald-600 text-white text-[10px] border-0 rounded-full">
                      !
                    </Badge>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80 overflow-y-auto">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <SlidersHorizontal className="size-4 text-emerald-600" />
                    {t('category.filters', lang)}
                  </SheetTitle>
                </SheetHeader>
                <div className="px-4 pb-4 mt-4">
                  <FilterSidebar />
                </div>
              </SheetContent>
            </Sheet>

            {/* Sort Select */}
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-sm text-muted-foreground hidden sm:inline">{t('category.sortBy', lang)}</span>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[180px] h-9 text-sm">
                  <SelectValue placeholder={t('category.sort', lang)} />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Active Filter Tags */}
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 mb-4">
              {filters.minPrice && (
                <Badge
                  variant="secondary"
                  className="gap-1 cursor-pointer hover:bg-destructive/10"
                  onClick={() => setFilters((p) => ({ ...p, minPrice: '' }))}
                >
                  {t('category.min', lang)}: ${filters.minPrice}
                  <X className="size-3" />
                </Badge>
              )}
              {filters.maxPrice && (
                <Badge
                  variant="secondary"
                  className="gap-1 cursor-pointer hover:bg-destructive/10"
                  onClick={() => setFilters((p) => ({ ...p, maxPrice: '' }))}
                >
                  {t('category.max', lang)}: ${filters.maxPrice}
                  <X className="size-3" />
                </Badge>
              )}
              {filters.rating > 0 && (
                <Badge
                  variant="secondary"
                  className="gap-1 cursor-pointer hover:bg-destructive/10"
                  onClick={() => setFilters((p) => ({ ...p, rating: 0 }))}
                >
                  {filters.rating}+ ⭐
                  <X className="size-3" />
                </Badge>
              )}
              {filters.inStock && (
                <Badge
                  variant="secondary"
                  className="gap-1 cursor-pointer hover:bg-destructive/10"
                  onClick={() => setFilters((p) => ({ ...p, inStock: false }))}
                >
                  {t('category.inStockOnly', lang)}
                  <X className="size-3" />
                </Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-6 text-xs text-destructive hover:text-destructive"
              >
                {t('category.clearAllFilters', lang)}
              </Button>
            </div>
          )}

          {/* Products Grid */}
          {isLoading ? (
            <ProductGridSkeleton count={12} />
          ) : products.length > 0 ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-5">
                {products.map((product: any) => (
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
                      category: product.category,
                      isActive: product.isActive,
                    }}
                    onAddToCart={() => handleAddToCart(product)}
                    onAddToWishlist={() => handleAddToWishlist(product)}
                  />
                ))}
              </div>

              {/* Pagination */}
              {renderPagination()}

              {/* Results Info */}
              <p className="text-center text-sm text-muted-foreground mt-4">
                {t('category.showing', lang)} {(pagination.page - 1) * pagination.limit + 1}-
                {Math.min(pagination.page * pagination.limit, pagination.total)} {t('category.of', lang)}{' '}
                {pagination.total} {t('category.products', lang).toLowerCase()}
              </p>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
                <Package className="size-10 text-muted-foreground/50" />
              </div>
              <h3 className="font-semibold text-foreground text-lg mb-1">{t('category.noProductsFound', lang)}</h3>
              <p className="text-muted-foreground text-sm max-w-sm">
                {hasActiveFilters
                  ? t('category.noProductsFilters', lang)
                  : t('category.noProductsYet', lang)}
              </p>
              {hasActiveFilters && (
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  className="mt-4 border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                >
                  {t('category.clearFilters', lang)}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
