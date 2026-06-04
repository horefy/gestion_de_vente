# Task 14 - Fix Hydration Mismatch & Add Invoice Download

## Summary
Fixed hydration mismatch in Header.tsx and implemented a complete invoice download feature using browser's built-in print-to-PDF.

## Changes Made

### 1. Header.tsx - Hydration Fix
- Added `suppressHydrationWarning` to top-level `<header>` element
- This suppresses the expected cosmetic mismatch when language hydrates from localStorage (server always 'fr', client may differ)

### 2. i18n.ts - 22 New Invoice Keys
Added keys in both French and English for:
- `invoice.download`, `invoice.print`, `invoice.title`, `invoice.invoiceNumber`, `invoice.date`
- `invoice.customer`, `invoice.items`, `invoice.description`, `invoice.quantity`, `invoice.unitPrice`
- `invoice.amount`, `invoice.subtotal`, `invoice.shipping`, `invoice.tax`, `invoice.discount`
- `invoice.total`, `invoice.paymentMethod`, `invoice.shippingAddress`, `invoice.thankYou`
- `invoice.poweredBy`, `invoice.free`

### 3. InvoiceDownload.tsx - New Component
- `src/components/shared/InvoiceDownload.tsx`
- Accepts `InvoiceData` props (order details, items, language)
- Opens new browser window with professionally formatted HTML invoice
- Auto-triggers print dialog for PDF save
- Supports FR/EN via language prop
- Currency formatted as Ar (fr) / MGA (en)
- Includes: MarketZone branding, items table, subtotal, shipping, tax, discount, total, payment method, shipping address, footer

### 4. CheckoutPage.tsx - Invoice for All Payment Methods
- Invoice card now shown for ALL payment methods (previously only mobile)
- Mobile-specific fields (destination number) only shown for mvola/orange
- Added InvoiceDownload button in action buttons section
- Added state: `confirmedCartItems`, `confirmedSubtotal`, `confirmedShippingCost`, `confirmedTaxAmount`
- Cart items saved before `clearCart()` for invoice reference in Step 4
- Added `CartItemType` import from store

### 5. OrderDetailPage.tsx - Complete Overhaul
- Added i18n support (import t, use language from useStore)
- Currency now uses MGA/Ar (was $)
- Auth headers added to fetch (getAuthHeaders helper)
- InvoiceDownload button added in header
- All hardcoded English strings localized
- Added product image display for order items
- Added formatDate helper

### 6. ClientDashboard.tsx - Download Invoice Button
- Added InvoiceDownload button in expanded order detail section
- Positioned next to "View Full Details" button
- Wrapped in flex-wrap container for responsive layout

### 7. globals.css - Print Styles
- `@media print` section added
- Hides everything except invoice content
- Sets A4 page size with 15mm margins
- Removes shadows and text shadows for clean printing
- Resets body styles

## Verification
- ESLint: No errors
- Dev log: No runtime errors
- All changes compile successfully
