# Task 6: Fix and verify Seller Dashboard promotions functionality

## Summary
Fixed multiple issues in the seller dashboard promotions functionality and verified all CRUD operations work correctly.

## Changes Made

### 1. Seller Products API - Added inventory data
**File:** `/home/z/my-project/src/app/api/seller/products/route.ts`
- Added `inventory: { select: { id: true, quantity: true, reserved: true } }` to the Prisma include
- Previously, the stock column in the seller products table always showed 0 because inventory was not included in the API response

### 2. Promotion Delete API - Disconnect products before deletion
**File:** `/home/z/my-project/src/app/api/promotions/[id]/route.ts`
- Added `db.promotion.update({ where: { id }, data: { products: { set: [] } } })` before the delete call
- This prevents foreign key constraint errors when deleting promotions that have linked products via the many-to-many relation

### 3. SellerDashboard - Added PRODUCT scope to promotion form
**File:** `/home/z/my-project/src/components/pages/SellerDashboard.tsx`
- Added `productIds: [] as string[]` to the promotionForm state
- Added PRODUCT scope option to the scope dropdown selector
- Added product multi-select UI (checkbox list) that appears when scope is PRODUCT
- Product list shows product name and price, with count of selected products
- When scope changes away from PRODUCT, productIds are cleared
- When editing an existing PRODUCT scope promotion, productIds are populated from `promo.products`

### 4. SellerDashboard - Fixed FREE_SHIPPING type handling
**File:** `/home/z/my-project/src/components/pages/SellerDashboard.tsx`
- When type is FREE_SHIPPING, value is auto-set to '0'
- The value input field is replaced with a disabled "Free shipping" / "Livraison gratuite" label
- savePromotion sends value: 0 when type is FREE_SHIPPING

### 5. SellerDashboard - Added productIds to savePromotion payload
**File:** `/home/z/my-project/src/components/pages/SellerDashboard.tsx`
- When scope is PRODUCT, `productIds` is included in the API payload
- When scope is not PRODUCT, productIds is undefined (not sent)

### 6. SellerDashboard - Added PRODUCT scope display in promotions table
**File:** `/home/z/my-project/src/components/pages/SellerDashboard.tsx`
- When a promotion has PRODUCT scope, the table shows the count of linked products

## Verification Results

### API Tests (via curl with seller1@shop.com auth)
- **GET /api/promotions** - Returns seller's own promotions with category and products included ✓
- **POST /api/promotions** - Creates PERCENTAGE, FIXED_AMOUNT, FREE_SHIPPING promotions ✓
- **POST /api/promotions** with PRODUCT scope and productIds - Creates with linked products ✓
- **PUT /api/promotions/[id]** - Updates name, value, and other fields ✓
- **PUT /api/promotions/[id]** with `{isActive: false/true}` - Toggles active status ✓
- **DELETE /api/promotions/[id]** - Deletes with product disconnection ✓
- **GET /api/seller/products** - Now returns inventory data ✓

### UI Verification
- Product detail view stays within dashboard (uses Dialog, not page navigation) ✓
- Date pickers use HTML5 `<Input type="date">` ✓
- Number inputs use `<Input type="number" step="0.01" min="0">` ✓
- All i18n keys for PRODUCT scope exist in both FR and EN ✓
- Lint passes with no errors ✓
