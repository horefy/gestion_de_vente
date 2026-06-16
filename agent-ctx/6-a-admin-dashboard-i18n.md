# Task 6-a: Admin Dashboard i18n Rewrite

## Summary
Rewrote AdminDashboard component with full French/English language support using the i18n system.

## Changes Made

### 1. `/home/z/my-project/src/lib/i18n.ts`
Added 45+ translation keys for both `fr` and `en` sections:
- admin.panel, admin.dashboard, admin.backToStore, admin.platformOverview
- admin.noDataAvailable, admin.recentOrders, admin.recentUsers
- admin.noOrdersYet, admin.noUsersYet, admin.registeredUsers, admin.registeredSellers
- admin.ordersTotal, admin.productsListed
- admin.noUsersFound, admin.usersAppearHere, admin.noSellersFound, admin.sellersAppearHere
- admin.noOrdersFound, admin.ordersAppearHere, admin.noProductsFound, admin.productsAppearHere
- admin.owner, admin.featured, admin.userInactive
- admin.order, admin.customer, admin.items, admin.total, admin.payment, admin.update
- admin.product, admin.seller, admin.category, admin.price, admin.rating, admin.joined
- admin.email, admin.role, admin.status, admin.name
- admin.pendingCount, admin.averageCommission, admin.revenueRecent
- admin.allOrders, admin.allProducts, admin.unknown

### 2. `/home/z/my-project/src/components/pages/AdminDashboard.tsx`
Complete rewrite with:
- `t('key', language)` for all UI text
- Locale-aware currency (EUR/fr-FR for French, USD/en-US for English)
- Locale-aware date formatting
- Translated status names in badges and dropdowns
- Translated pie chart labels
- Language-aware Y-axis currency formatter
- `getAuthHeaders()` helper for consistent auth token handling
- Replaced blue colors with emerald/teal per design rules
- All 5 tabs fully translated: Overview, Users, Sellers, Orders, Products

## Verification
- ESLint passes cleanly
- Dev server compiles successfully
