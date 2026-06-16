'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search,
  SlidersHorizontal,
  X,
  LayoutGrid,
  List,
  ArrowUpDown,
  Package,
  ChevronRight,
} from 'lucide-react';
import StarRating from '@/components/shared/StarRating';
import ProductCard from '@/components/shared/ProductCard';
import EmptyState from '@/components/shared/EmptyState';
import { ProductGridSkeleton } from '@/components/shared/LoadingSkeleton';

// ============================================
// TYPES
// ============================================
interface SearchProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number | null;
  images: string;
  rating: number;
  reviewCount: number;
  seller: { id: string; shopName: string; shopLogo?: string | null; rating?: number };
  category?: { id: string; name: string; slug: string } | null;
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

// ============================================
// CATEGORY CARD COMPONENT
// ============================================
function CategoryBrowseCard({
  category,
  lang,
}: {
  category: Category;
  lang: string;
}) {
  const { navigate } = useStore();
  const productCount = category._count?.products ?? 0;
  const icon = category.icon || getCategoryIcon(category.name);

  return (
    <button
      onClick={() => navigate('category', { id: category.id, slug: category.slug })}
      className="group relative flex flex-col items-center justify-center rounded-xl border bg-card p-6 transition-all duration-200 hover:scale-[1.03] hover:shadow-lg hover:shadow-blue-100/50 hover:border-blue-200 cursor-pointer text-center w-full overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50/0 to-blue-100/0 group-hover:from-blue-50/80 group-hover:to-blue-100/40 transition-all duration-300" />
      <div className="relative z-10 flex flex-col items-center gap-3">
        {category.image ? (
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden bg-blue-50 flex items-center justify-center ring-2 ring-blue-100 group-hover:ring-blue-200 transition-all duration-200">
            <img
              src={category.image}
              alt={category.name}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-blue-50 flex items-center justify-center ring-2 ring-blue-100 group-hover:ring-blue-200 group-hover:bg-blue-100 transition-all duration-200">
            <span className="text-2xl md:text-3xl">{icon}</span>
          </div>
        )}
        <h3 className="font-semibold text-foreground text-sm md:text-base line-clamp-1 group-hover:text-blue-700 transition-colors duration-200">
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
// FILTER SIDEBAR COMPONENT (declared outside render)
// ============================================
interface FilterSidebarProps {
  hasActiveFilters: boolean;
  maxPrice: number;
  priceRange: [number, number];
  setPriceRange: (range: [number, number]) => void;
  availableBrands: string[];
  selectedBrands: string[];
  handleBrandToggle: (brand: string) => void;
  selectedRating: number;
  setSelectedRating: (rating: number) => void;
  handleClearFilters: () => void;
}

function FilterSidebarContent({
  hasActiveFilters,
  maxPrice,
  priceRange,
  setPriceRange,
  availableBrands,
  selectedBrands,
  handleBrandToggle,
  selectedRating,
  setSelectedRating,
  handleClearFilters,
}: FilterSidebarProps) {
  const { language } = useStore();
  const lang = language;

  return (
    <div className="space-y-6">
      {/* Clear Filters */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-foreground">{t('category.filtersActive', lang)}</span>
          <Button
            variant="ghost"
            size="sm"
            className="text-blue-600 hover:text-blue-700 h-auto p-0 text-xs"
            onClick={handleClearFilters}
          >
            {t('category.clearAllFilters', lang)}
          </Button>
        </div>
      )}

      {/* Price Range */}
      <div className="space-y-3">
        <h3 className="font-semibold text-sm text-foreground">{t('category.priceRange', lang)}</h3>
        <Slider
          min={0}
          max={maxPrice}
          step={10}
          value={priceRange}
          onValueChange={(value) => setPriceRange(value as [number, number])}
          className="w-full"
        />
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>${priceRange[0]}</span>
          <span>${priceRange[1]}</span>
        </div>
      </div>

      <Separator />

      {/* Brands */}
      {availableBrands.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-foreground">{t('category.brand', lang)}</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {availableBrands.map((brand) => (
              <div key={brand} className="flex items-center gap-2">
                <Checkbox
                  id={`brand-${brand}`}
                  checked={selectedBrands.includes(brand)}
                  onCheckedChange={() => handleBrandToggle(brand)}
                  className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                />
                <Label
                  htmlFor={`brand-${brand}`}
                  className="text-sm text-foreground cursor-pointer"
                >
                  {brand}
                </Label>
              </div>
            ))}
          </div>
        </div>
      )}

      {availableBrands.length > 0 && <Separator />}

      {/* Rating Filter */}
      <div className="space-y-3">
        <h3 className="font-semibold text-sm text-foreground">{t('category.rating', lang)}</h3>
        <div className="space-y-2">
          {[4, 3, 2, 1].map((rating) => (
            <button
              key={rating}
              onClick={() => setSelectedRating(selectedRating === rating ? 0 : rating)}
              className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                selectedRating === rating
                  ? 'bg-blue-50 border border-blue-200 text-blue-700'
                  : 'hover:bg-muted/50 text-foreground'
              }`}
            >
              <StarRating rating={rating} size="sm" />
              <span className="text-xs text-muted-foreground">{t('category.upTo', lang)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================
export default function SearchPage() {
  const { pageParams, searchQuery, navigate, setSearchQuery, language } = useStore();
  const lang = language;
  const query = pageParams?.q || searchQuery || '';

  // Products
  const [products, setProducts] = useState<SearchProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  // Filters
  const [sortBy, setSortBy] = useState('relevance');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1000]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // View
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Available filters (from results)
  const [availableBrands, setAvailableBrands] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState(1000);

  // Categories for "no query" view
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // Ref to avoid calling setState in effect synchronously
  const isLoadingRef = useRef(true);

  // Load categories when no query
  const loadCategories = useCallback(async () => {
    if (query.trim()) return;
    try {
      const r = await fetch('/api/categories');
      const res = await r.json();
      if (res.success) {
        setCategories(res.data);
      }
    } catch (err) {
      console.error(err);
    }
    setCategoriesLoading(false);
  }, [query]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (cancelled) return;
      await loadCategories();
    }

    load();
    return () => { cancelled = true; };
  }, [loadCategories]);

  // ============================================
  // FETCH PRODUCTS
  // ============================================
  const fetchProducts = useCallback(
    async (page = 1) => {
      if (!query.trim()) {
        setProducts([]);
        setTotalResults(0);
        setIsLoading(false);
        isLoadingRef.current = false;
        return;
      }

      setIsLoading(true);
      isLoadingRef.current = true;
      try {
        // Build sort params
        let sortParam = 'createdAt';
        let orderParam = 'desc';
        if (sortBy === 'price_low') {
          sortParam = 'price';
          orderParam = 'asc';
        } else if (sortBy === 'price_high') {
          sortParam = 'price';
          orderParam = 'desc';
        } else if (sortBy === 'rating') {
          sortParam = 'rating';
          orderParam = 'desc';
        } else if (sortBy === 'newest') {
          sortParam = 'createdAt';
          orderParam = 'desc';
        }

        const params = new URLSearchParams({
          search: query,
          sort: sortParam,
          order: orderParam,
          page: String(page),
          limit: '12',
        });

        if (priceRange[0] > 0) params.set('minPrice', String(priceRange[0]));
        if (priceRange[1] < maxPrice) params.set('maxPrice', String(priceRange[1]));

        const res = await fetch(`/api/products?${params.toString()}`);
        const data = await res.json();

        if (data.success && data.data) {
          setProducts(data.data.products || []);
          setTotalResults(data.data.pagination?.total || 0);
          setTotalPages(data.data.pagination?.totalPages || 0);
          setCurrentPage(page);

          // Extract brands & max price from results
          const brands = new Set<string>();
          let max = 0;
          (data.data.products || []).forEach((p: SearchProduct) => {
            if ((p as any).brand?.name) brands.add((p as any).brand.name);
            if (p.price > max) max = p.price;
          });
          setAvailableBrands(Array.from(brands));
          if (max > maxPrice) {
            const newMax = Math.ceil(max / 100) * 100;
            setMaxPrice(newMax);
            // Sync the priceRange upper bound with newMax ONLY if the user hasn't
            // moved the slider away from the previous maxPrice. Otherwise the
            // default priceRange[1]=1000 would be sent as maxPrice=1000 on the
            // next fetch (maxPrice is a dep of fetchProducts) and filter out
            // every product priced above 1000 (e.g. everything in this app).
            setPriceRange((prev) =>
              prev[1] === maxPrice ? [prev[0], newMax] : prev
            );
          }
        } else {
          setProducts([]);
          setTotalResults(0);
        }
      } catch {
        setProducts([]);
        setTotalResults(0);
      }
      setIsLoading(false);
      isLoadingRef.current = false;
    },
    [query, sortBy, priceRange, maxPrice]
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (cancelled) return;
      await fetchProducts(1);
    }

    load();
    return () => { cancelled = true; };
  }, [fetchProducts]);

  // ============================================
  // FILTER HANDLERS
  // ============================================
  const handleBrandToggle = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const handleClearFilters = () => {
    setSortBy('relevance');
    setPriceRange([0, maxPrice]);
    setSelectedBrands([]);
    setSelectedRating(0);
  };

  const hasActiveFilters =
    sortBy !== 'relevance' ||
    priceRange[0] > 0 ||
    priceRange[1] < maxPrice ||
    selectedBrands.length > 0 ||
    selectedRating > 0;

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* ========== SEARCH HEADER ========== */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {query ? (
                <>
                  {lang === 'fr' ? 'Résultats pour' : 'Results for'}{' '}
                  <span className="text-blue-600">&ldquo;{query}&rdquo;</span>
                </>
              ) : (
                t('search.allCategories', lang)
              )}
            </h1>
            {!isLoading && query && (
              <p className="text-sm text-muted-foreground mt-1">
                {totalResults} {lang === 'fr' ? 'résultat' : 'result'}{totalResults !== 1 ? (lang === 'fr' ? 's' : 's') : ''} {lang === 'fr' ? 'trouvé' : 'found'}{totalResults > 1 && lang === 'fr' ? 's' : ''}
              </p>
            )}
            {!query && (
              <p className="text-sm text-muted-foreground mt-1">
                {t('search.selectCategory', lang)}
              </p>
            )}
          </div>

          {/* Sort & View Controls — only when there's a query */}
          {query && (
            <div className="flex items-center gap-3">
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[180px] h-9 text-sm">
                  <ArrowUpDown className="size-4 mr-2" />
                  <SelectValue placeholder={t('category.sort', lang)} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="relevance">{lang === 'fr' ? 'Pertinence' : 'Relevance'}</SelectItem>
                  <SelectItem value="price_low">{t('category.sortPriceAsc', lang)}</SelectItem>
                  <SelectItem value="price_high">{t('category.sortPriceDesc', lang)}</SelectItem>
                  <SelectItem value="rating">{lang === 'fr' ? 'Mieux notés' : 'Highest Rated'}</SelectItem>
                  <SelectItem value="newest">{t('category.sortNewest', lang)}</SelectItem>
                </SelectContent>
              </Select>

              <div className="hidden sm:flex items-center border rounded-lg overflow-hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-9 w-9 rounded-none ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : ''}`}
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-9 w-9 rounded-none ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : ''}`}
                  onClick={() => setViewMode('list')}
                >
                  <List className="size-4" />
                </Button>
              </div>

              {/* Mobile filter toggle */}
              <Button
                variant="outline"
                size="sm"
                className="sm:hidden gap-2"
                onClick={() => setShowMobileFilters(!showMobileFilters)}
              >
                <SlidersHorizontal className="size-4" />
                {t('category.filters', lang)}
                {hasActiveFilters && (
                  <Badge className="ml-1 bg-blue-600 text-white border-0 text-[10px] px-1.5 py-0">
                    !
                  </Badge>
                )}
              </Button>
            </div>
          )}
        </div>

        {/* Active Filter Tags */}
        {query && hasActiveFilters && (
          <div className="flex flex-wrap gap-2">
            {sortBy !== 'relevance' && (
              <Badge
                variant="secondary"
                className="gap-1 bg-blue-50 text-blue-700 border-blue-200 pr-1"
              >
                {t('category.sort', lang)}:{' '}
                {sortBy === 'price_low'
                  ? t('category.sortPriceAsc', lang)
                  : sortBy === 'price_high'
                    ? t('category.sortPriceDesc', lang)
                    : sortBy === 'rating'
                      ? (lang === 'fr' ? 'Mieux notés' : 'Highest Rated')
                      : t('category.sortNewest', lang)}
                <button onClick={() => setSortBy('relevance')} className="hover:bg-blue-200 rounded-full p-0.5">
                  <X className="size-3" />
                </button>
              </Badge>
            )}
            {(priceRange[0] > 0 || priceRange[1] < maxPrice) && (
              <Badge
                variant="secondary"
                className="gap-1 bg-blue-50 text-blue-700 border-blue-200 pr-1"
              >
                ${priceRange[0]} - ${priceRange[1]}
                <button onClick={() => setPriceRange([0, maxPrice])} className="hover:bg-blue-200 rounded-full p-0.5">
                  <X className="size-3" />
                </button>
              </Badge>
            )}
            {selectedBrands.map((brand) => (
              <Badge
                key={brand}
                variant="secondary"
                className="gap-1 bg-blue-50 text-blue-700 border-blue-200 pr-1"
              >
                {brand}
                <button onClick={() => handleBrandToggle(brand)} className="hover:bg-blue-200 rounded-full p-0.5">
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
            {selectedRating > 0 && (
              <Badge
                variant="secondary"
                className="gap-1 bg-blue-50 text-blue-700 border-blue-200 pr-1"
              >
                {selectedRating}+ ⭐
                <button onClick={() => setSelectedRating(0)} className="hover:bg-blue-200 rounded-full p-0.5">
                  <X className="size-3" />
                </button>
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground h-6 hover:text-red-500"
              onClick={handleClearFilters}
            >
              {t('category.clearAllFilters', lang)}
            </Button>
          </div>
        )}
      </div>

      {/* ========== NO QUERY — SHOW ALL CATEGORIES ========== */}
      {!query.trim() && (
        <div>
          {/* Category Section */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <Package className="size-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  {t('search.exploreCategories', lang)}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t('search.selectCategory', lang)}
                </p>
              </div>
            </div>

            {categoriesLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="rounded-xl border bg-card overflow-hidden aspect-square flex flex-col items-center justify-center p-6">
                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-muted animate-pulse mb-3" />
                    <div className="h-4 w-2/3 bg-muted animate-pulse rounded mb-2" />
                    <div className="h-3 w-1/3 bg-muted animate-pulse rounded" />
                  </div>
                ))}
              </div>
            ) : categories.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
                {categories.map((cat) => (
                  <CategoryBrowseCard key={cat.id} category={cat} lang={lang} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Package className="size-12 mx-auto mb-3 opacity-50" />
                <p>{t('home.noCategories', lang)}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========== SEARCH RESULTS ========== */}
      {query.trim() && (
        <div className="flex gap-8">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden sm:block w-64 flex-shrink-0">
            <Card className="sticky top-24">
              <CardContent className="p-5">
                <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                  <SlidersHorizontal className="size-4 text-blue-600" />
                  {t('category.filters', lang)}
                </h2>
                <FilterSidebarContent
                  hasActiveFilters={hasActiveFilters}
                  maxPrice={maxPrice}
                  priceRange={priceRange}
                  setPriceRange={setPriceRange}
                  availableBrands={availableBrands}
                  selectedBrands={selectedBrands}
                  handleBrandToggle={handleBrandToggle}
                  selectedRating={selectedRating}
                  setSelectedRating={setSelectedRating}
                  handleClearFilters={handleClearFilters}
                />
              </CardContent>
            </Card>
          </aside>

          {/* Mobile Filter Drawer */}
          {showMobileFilters && (
            <div className="fixed inset-0 z-50 sm:hidden">
              <div
                className="absolute inset-0 bg-black/50"
                onClick={() => setShowMobileFilters(false)}
              />
              <div className="absolute right-0 top-0 bottom-0 w-[300px] bg-background shadow-xl overflow-y-auto">
                <div className="p-4 border-b flex items-center justify-between">
                  <h2 className="font-semibold text-foreground flex items-center gap-2">
                    <SlidersHorizontal className="size-4 text-blue-600" />
                    {t('category.filters', lang)}
                  </h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowMobileFilters(false)}
                  >
                    <X className="size-5" />
                  </Button>
                </div>
                <div className="p-5">
                  <FilterSidebarContent
                    hasActiveFilters={hasActiveFilters}
                    maxPrice={maxPrice}
                    priceRange={priceRange}
                    setPriceRange={setPriceRange}
                    availableBrands={availableBrands}
                    selectedBrands={selectedBrands}
                    handleBrandToggle={handleBrandToggle}
                    selectedRating={selectedRating}
                    setSelectedRating={setSelectedRating}
                    handleClearFilters={handleClearFilters}
                  />
                </div>
                <div className="p-4 border-t">
                  <Button
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => setShowMobileFilters(false)}
                  >
                    {lang === 'fr' ? 'Appliquer les filtres' : 'Apply Filters'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Product Grid */}
          <div className="flex-1 min-w-0">
            {isLoading ? (
              <ProductGridSkeleton count={12} />
            ) : products.length === 0 ? (
              <EmptyState
                icon={<Search className="size-16" strokeWidth={1} />}
                title={query ? (lang === 'fr' ? `Aucun résultat pour "${query}"` : `No results for "${query}"`) : (lang === 'fr' ? 'Rechercher des produits' : 'Search for products')}
                description={
                  query
                    ? t('search.tryDifferent', lang)
                    : (lang === 'fr' ? 'Entrez un terme de recherche pour trouver des produits.' : 'Enter a search term to find products.')
                }
                actionLabel={query ? t('client.browseProducts', lang) : undefined}
                onAction={query ? () => navigate('home') : undefined}
              />
            ) : (
              <>
                {/* Suggestion chips when there are results */}
                {query && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="text-xs text-muted-foreground self-center">{lang === 'fr' ? 'Essayer :' : 'Try:'}</span>
                    {[query + (lang === 'fr' ? ' offres' : ' deals'), (lang === 'fr' ? 'meilleur ' : 'best ') + query, query + (lang === 'fr' ? ' moins de 250 000 MGA' : ' under 250,000 MGA')].map(
                      (suggestion) => (
                        <button
                          key={suggestion}
                          className="px-3 py-1 text-xs rounded-full border border-blue-200 text-blue-600 hover:bg-blue-50 transition-colors"
                          onClick={() => {
                            setSearchQuery(suggestion);
                            navigate('search', { q: suggestion });
                          }}
                        >
                          {suggestion}
                        </button>
                      )
                    )}
                  </div>
                )}

                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4 md:gap-6">
                    {products.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {products.map((product) => {
                      const images = JSON.parse(product.images || '[]');
                      const img = images[0] || '/placeholder.png';
                      const hasDiscount =
                        product.comparePrice && product.comparePrice > product.price;

                      return (
                        <Card
                          key={product.id}
                          className="overflow-hidden hover:shadow-lg hover:shadow-blue-100/50 hover:border-blue-200 transition-all duration-200 cursor-pointer"
                          onClick={() => navigate('product', { id: product.id })}
                        >
                          <div className="flex">
                            {/* Image */}
                            <div className="w-32 sm:w-48 flex-shrink-0 bg-muted">
                              <img
                                src={img}
                                alt={product.name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = '/placeholder.png';
                                }}
                              />
                            </div>
                            {/* Content */}
                            <CardContent className="flex-1 p-4 space-y-2">
                              <p className="text-sm text-blue-600 font-semibold">
                                <span className="text-blue-500 font-normal text-xs">{t('product.boutique', lang)}:</span>{' '}
                                {product.seller.shopName}
                              </p>
                              <h3 className="font-semibold text-foreground line-clamp-2 text-sm">
                                {product.name}
                              </h3>
                              {product.category && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate('category', { id: product.category!.id, slug: product.category!.slug });
                                  }}
                                  className="text-xs text-muted-foreground hover:text-blue-600 transition-colors"
                                >
                                  {product.category.name}
                                </button>
                              )}
                              <StarRating
                                rating={product.rating}
                                size="sm"
                                showCount
                                count={product.reviewCount}
                              />
                              <div className="flex items-center gap-2">
                                <span className="text-lg font-bold text-blue-600">
                                  ${product.price.toFixed(2)}
                                </span>
                                {hasDiscount && product.comparePrice && (
                                  <span className="text-sm text-muted-foreground line-through">
                                    ${product.comparePrice.toFixed(2)}
                                  </span>
                                )}
                              </div>
                            </CardContent>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={() => fetchProducts(currentPage - 1)}
                      className="hover:border-blue-300 hover:text-blue-600"
                    >
                      {t('common.previous', lang)}
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                        const page = i + 1;
                        return (
                          <Button
                            key={page}
                            variant={currentPage === page ? 'default' : 'outline'}
                            size="sm"
                            className={
                              currentPage === page
                                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                : 'hover:border-blue-300 hover:text-blue-600'
                            }
                            onClick={() => fetchProducts(page)}
                          >
                            {page}
                          </Button>
                        );
                      })}
                      {totalPages > 5 && <span className="px-2 text-muted-foreground">...</span>}
                      {totalPages > 5 && (
                        <Button
                          variant={currentPage === totalPages ? 'default' : 'outline'}
                          size="sm"
                          className={
                            currentPage === totalPages
                              ? 'bg-blue-600 hover:bg-blue-700 text-white'
                              : 'hover:border-blue-300 hover:text-blue-600'
                          }
                          onClick={() => fetchProducts(totalPages)}
                        >
                          {totalPages}
                        </Button>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => fetchProducts(currentPage + 1)}
                      className="hover:border-blue-300 hover:text-blue-600"
                    >
                      {t('common.next', lang)}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
