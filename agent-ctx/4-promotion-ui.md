# Task 4: Promotion Management UI

## Task Summary
Add promotion management UI to the Seller Dashboard and dynamic promotion display on the HomePage.

## Files Modified

### 1. `src/lib/i18n.ts`
- Added 30+ new translation keys for both French and English:
  - `seller.promotions`, `seller.addPromotion`, `seller.editPromotion`, `seller.promotionName`, etc.
  - `promo.type.PERCENTAGE`, `promo.type.FIXED_AMOUNT`, `promo.type.FREE_SHIPPING`
  - `promo.scope.GLOBAL`, `promo.scope.CATEGORY`, `promo.scope.PRODUCT`, `promo.scope.SELLER`
  - `promo.byShop`, `promo.off`, `promo.freeShipping`, `promo.activePromos`, `promo.noActivePromos`, `promo.shopPromos`

### 2. `src/components/pages/SellerDashboard.tsx`
- **SellerTab type**: Added `'promotions'` to the union type
- **New imports**: `Percent`, `Calendar`, `ToggleLeft`, `ToggleRight` from lucide-react
- **New interface**: `SellerPromotion` with all promotion fields
- **New state variables**: `promotions`, `promotionDialogOpen`, `editingPromotion`, `savingPromotion`, `deletingPromotionId`, `promoDeleteDialogOpen`, `promotionForm`
- **New function**: `fetchPromotions()` - fetches from `/api/promotions` with auth token
- **Initial data load**: Added promotions fetch in the `loadAll()` useEffect
- **Nav items**: Added promotions tab with `Percent` icon
- **renderContent switch**: Added `case 'promotions': return renderPromotions()`
- **New render function**: `renderPromotions()` with:
  - Table listing all promotions with: name, type (with i18n labels), value display (%, $, or "Free Shipping"), scope (with category name if CATEGORY), start/end dates, status badge (Active/Expired/Scheduled/Inactive), action buttons (Toggle active, Edit, Delete)
  - "Add Promotion" button
  - Empty state when no promotions
  - Promotion form Dialog with fields: name, description, type (PERCENTAGE/FIXED_AMOUNT/FREE_SHIPPING), value, scope (GLOBAL/SELLER/CATEGORY), categoryId (conditional when scope=CATEGORY), minPurchase, maxDiscount, startDate, endDate, isActive
  - Delete confirmation Dialog
  - CRUD operations: POST to create, PUT to update/toggle active, DELETE to remove

### 3. `src/components/pages/HomePage.tsx`
- **New interface**: `ActivePromotion` for active promotion data
- **New state**: `activePromotions`
- **Data loading**: Added fetch to `/api/promotions/active?limit=6` in the initial `loadData()` useEffect
- **Promotions section rewrite**: Replaced static banner with dynamic content:
  - When active promotions exist:
    - Featured promotion banner (first promotion) with dynamic discount display and shop name
    - Grid of remaining promotion cards showing: discount badge, scope badge, name, description, shop name, category
  - When no active promotions: Falls back to the original static i18n-based banner
  - All promotion data is displayed dynamically from the API response

## API Integration
- `GET /api/promotions` (with auth) → Seller's own promotions list
- `GET /api/promotions/active` (public) → Currently active promotions for homepage
- `POST /api/promotions` → Create promotion
- `PUT /api/promotions/[id]` → Update promotion / toggle active status
- `DELETE /api/promotions/[id]` → Delete promotion

## Design Decisions
- Used emerald color scheme consistent with the rest of the seller dashboard
- Promotion type badges use `variant="secondary"`, scope uses `variant="outline"`
- Status badges show contextual colors: green (active), gray (expired/inactive), yellow (scheduled)
- Toggle active uses ToggleLeft/ToggleRight icons for visual clarity
- Category selector only shows when scope=CATEGORY (conditional rendering)
- Date inputs use HTML `type="date"` for native date picker
- HomePage gracefully degrades to static content when no promotions exist

## Lint Results
- All modified files pass ESLint with no errors
- Pre-existing lint error in SearchPage.tsx (unrelated to this task)
