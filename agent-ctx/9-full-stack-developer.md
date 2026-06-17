# Task ID: 9 — Client engagement (recently viewed + recommended + flash sales)

## Summary

This task adds three client engagement features to the marketplace:

1. **Flash Sales** section on the HomePage with a live countdown timer
2. **Recently Viewed** section on both HomePage and ProductDetailPage (driven by the Zustand store `recentlyViewed` list)
3. **Best Sellers** grid on the HomePage and a **"Vous aimerez aussi / You may also like"** section on the ProductDetailPage

Two new public backend endpoints were created, the existing `/api/products` route was extended with two new query params, and both client pages were enriched with the new sections. All work was already implemented in the working tree (file mtimes 05:33–05:55 today); my work consisted of verifying correctness, validating via curl and the dev log, and recording the work.

## Files

### Backend (new)

- `src/app/api/flash-sales/route.ts` — public GET that lists up to 4 active `isFlashDeal=true` promotions, joins their linked products via the `_ProductToPromotion` Prisma join table, computes the discounted price per product (PERCENTAGE / FIXED_AMOUNT / FREE_SHIPPING), exposes `timeLeftSeconds` and `discountPercent`, and sorts by `endDate ASC`. Uses `$queryRaw` for the promotion lookup to bypass the stale Prisma client cache that does not know about the `isFlashDeal` column.
- `src/app/api/products/related/route.ts` — public GET `?productId=xxx&limit=8` returning related products from the same category, excluding the source, with seller info (`shopName`, `shopSlug`, `shopLogo`) and inventory stock sum. Re-sorted in JS: `isFeatured DESC, salesCount DESC, rating DESC`. Returns 404 when the source product does not exist.

### Backend (modified)

- `src/app/api/products/route.ts` — added two query params:
  - `sort=best-sellers` → normalized to `salesCount` orderBy (so `?sort=best-sellers&limit=8` works for the Best Sellers grid).
  - `ids=id1,id2,...` → filters products by an explicit ID list (used by both Recently Viewed sections). The returned products keep the same shape as the regular list endpoint.

### Frontend (modified)

- `src/components/pages/HomePage.tsx` — added three new sections (existing sections untouched):
  1. **Ventes Flash / Flash Sales** — renders only when `flashSales.length > 0`. Header with `⚡` Zap icon + live countdown timer (`useEffect` + `setInterval` that decrements `flashCountdown` every second, initialised from the soonest-ending flash sale's `timeLeftSeconds`). Horizontal scrollable row of `FlashSaleCard` components (rose gradient image overlay, `-X%` rose badge, original price strikethrough + discounted price in rose, "Ajouter au panier" rose-600 button calling `addToCart(productId)` + sonner toast).
  2. **Vus récemment / Recently Viewed** — renders only when `recentlyViewed.length > 0`. Header with Eye icon + "Tout effacer" ghost button calling `clearRecentlyViewed()`. Fetches products via `/api/products?ids=...&limit=8` and re-sorts to match the localStorage order. Horizontal scrollable row of compact `RecentlyViewedCard` components that navigate to the product detail on click.
  3. **Meilleures ventes / Best Sellers** — fetches `/api/products?sort=best-sellers&limit=8`, renders a 2-col (mobile) / 4-col (desktop) grid of `HomeProductCard` components.
  - New sub-components: `FlashSaleCard`, `RecentlyViewedCard`, `CountdownDisplay`.
  - The flash sales section is placed right after the category showcase (before featured products); Recently Viewed and Best Sellers are placed right after featured products.

- `src/components/pages/ProductDetailPage.tsx` — added two new sections after the existing reviews tab:
  1. **Vous aimerez aussi / You may also like** — fetches `/api/products/related?productId=xxx&limit=8`, renders a 2-col (mobile) / 4-col (desktop) grid of `ProductCard` components. Header has a Sparkles icon.
  2. **Vus récemment / Recently Viewed** — filters the global `recentlyViewed` to exclude the current product, fetches the details via `/api/products?ids=...&limit=8`, re-sorts to match the store order, and renders a horizontal scrollable row of `CompactProductCard` components.
  - `addRecentlyViewed(product.id)` is called inside the existing product-load `useEffect` right after the product is successfully fetched, so every visit is recorded.
  - New sub-component: `CompactProductCard`.

## Verification

- `bun run lint` — no errors or warnings in any of the modified/created files. The only lint error in `src/` is in `ClientDashboard.tsx` (pre-existing, not in scope).
- `curl http://localhost:3000/api/flash-sales` → 200, returns `{"success":true,"data":[{id, name, type:"PERCENTAGE", value:15, endDate, timeLeftSeconds:6544, discountPercent:15, products:[{id, name, slug, price, comparePrice, images, discountedPrice, seller:{shopName, shopSlug}}]}]}`.
- `curl http://localhost:3000/api/products/related?productId=<valid-id>&limit=3` → 200, returns related products from the same category with `{id, name, slug, price, comparePrice, images, isFeatured, salesCount, rating, reviewCount, stock, seller:{shopName, shopSlug}}`.
- `curl http://localhost:3000/api/products/related?productId=nonexistent` → 404 `{"success":false,"error":"Product not found"}`.
- `curl http://localhost:3000/api/products?sort=best-sellers&limit=8` → 200, returns products sorted by `salesCount DESC`.
- `curl http://localhost:3000/` → 200 (HomePage compiles).
- Dev log shows clean 200s for `/api/flash-sales`, `/api/products?sort=best-sellers`, and `/api/products/related?productId=...`. Older `_ProductPromotion`-table errors in the log are from a previous iteration of the file before it was corrected to use `_ProductToPromotion`; the current endpoint works correctly.

## Notes

- The implementation respects all constraints: blue-600/700 primary, slate neutrals, rose/red for flash sale urgency, amber not needed (countdown is rendered inside a rose pill). Bilingual via inline `lang === 'fr' ? '...' : '...'`. Currency formatted with `new Intl.NumberFormat('fr-FR').format(...) + ' Ar'`.
- No new dependencies added.
- `useStore.ts`, `prisma/schema.prisma`, `page.tsx`, `SellerDashboard.tsx`, `AdminDashboard.tsx`, `OrderDetailPage.tsx` were NOT modified.
