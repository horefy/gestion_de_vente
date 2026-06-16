# Task 5-a: Rewrite SellerDashboard with French Language Support

## Summary
Rewrote `/home/z/my-project/src/components/pages/SellerDashboard.tsx` to be fully functional with French/English i18n support, and added all required translation keys to `/home/z/my-project/src/lib/i18n.ts`.

## Changes Made

### 1. Updated `/home/z/my-project/src/lib/i18n.ts`
Added **35+ new translation keys** for both `fr` and `en` sections:
- `seller.dashboard` - Dashboard title
- `seller.welcome` - Welcome greeting
- `seller.overviewDesc` - Overview description
- `seller.pendingApprovalMsg` - Pending approval message
- `seller.addNewProduct` / `seller.saveChanges` - Product form actions
- `seller.productName` / `seller.productDescription` / `seller.shortDescription` / `seller.briefSummary` - Product form labels
- `seller.price` / `seller.comparePrice` / `seller.selectCategory` - Pricing & category labels
- `seller.imageUrls` / `seller.tagsLabel` - Image & tags labels
- `seller.featured` / `seller.digitalProduct` / `seller.activeLabel` - Checkbox labels
- `seller.productsListed` / `seller.orderItems` / `seller.sold` / `seller.activeCount` - Count labels
- `seller.viewAll` / `seller.backToStore` - Navigation labels
- `seller.shopName` / `seller.ownerEmail` / `seller.shopDescriptionLabel` - Settings labels
- `seller.shopLogoUrl` / `seller.shopBannerUrl` / `seller.shopLogo` / `seller.shopBanner` - Logo/banner labels
- `seller.noOrdersDesc` / `seller.noProductsDesc` - Empty state descriptions
- `seller.yourShop` / `seller.sales` - Shop info labels
- `seller.customer` / `seller.qty` / `seller.total` - Table headers
- `seller.orderStatus` / `seller.itemStatus` / `seller.product` / `seller.stock` / `seller.actions` / `seller.order` / `seller.status` / `seller.category` - Column headers

### 2. Rewrote `/home/z/my-project/src/components/pages/SellerDashboard.tsx`

**Key changes:**
- **i18n Integration**: Imported `t` from `@/lib/i18n` and `language` from store; all visible text now uses `t(key, language)`
- **Locale-aware currency**: `formatCurrency(amount, language)` - EUR for French, USD for English
- **Locale-aware dates**: `formatDate(dateStr, language)` - `fr-FR` vs `en-US` locale
- **Status labels translated**: Uses `t('status.PENDING', language)` etc. for order/item status dropdowns and badges
- **Emerald color scheme**: Removed `blue` stat card color, replaced with `teal` to avoid blue/indigo
- **Delete confirmation dialog**: Added proper dialog for deactivating/deleting products instead of instant toggle
- **Mobile overlay**: Added backdrop overlay when sidebar is open on mobile
- **Shop info in settings**: Added `description` and `logo` fields to SellerInfo type; settings now displays actual shop data
- **All text translated**: Every hardcoded string replaced with translation keys
- **Cleaned up unused imports**: Removed `Layers`, `Separator`, etc.

**Features working:**
1. **Overview tab**: Welcome message with shop name, 4 stat cards (revenue, orders, products, pending), revenue chart with locale-aware axis, recent orders table, top products list
2. **Products tab**: Product list with name/category/price/stock/status, add/edit product dialog with all fields, toggle active/inactive, delete confirmation dialog
3. **Orders tab**: Order items with order number, product, customer, qty, total, order status badge (translated), item status dropdown (translated)
4. **Settings tab**: Shop info display with logo, name, rating, total sales, approval status; shop details form with name, email, description, logo URL

## Lint
Passes cleanly with `bun run lint`.

## Dev Server
Running successfully, compilation completes without errors.
