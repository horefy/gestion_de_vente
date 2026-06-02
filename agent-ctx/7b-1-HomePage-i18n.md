# Task 7b-1: HomePage i18n Rewrite

## Summary
Rewrote the HomePage component with full French/English language support using the i18n system.

## Changes Made

### 1. i18n.ts - Added 30+ translation keys
Added comprehensive translation keys for both `fr` and `en` sections covering:
- Hero section (badge, headline, search, CTA buttons)
- Category section (title, description, empty state)
- Featured products section (title, description, empty state)
- Promo banner (badge, title, description, CTA)
- New arrivals section (title, description, empty state)
- Why Choose Us section (title, description, all 4 feature cards)
- Newsletter section (title, description, placeholder, subscribe, success)
- Product card (singular/plural count, discount "OFF" text)

### 2. HomePage.tsx - Complete rewrite with i18n
- All text uses `t('key', lang)` from `@/lib/i18n`
- Currency formatting: EUR for French, USD for English via `Intl.NumberFormat`
- Built inline `HomeProductCard` with:
  - Product image (from JSON.parse), name, price, compare price (strikethrough)
  - Rating stars with review count
  - Seller name
  - "Add to Cart" button (auth redirect if not logged in)
  - Wishlist button (auth redirect if not logged in)
  - Navigation via `navigate('product', { id, slug })`
  - Discount badge with translated text
  - Out of stock badge translated
- Built inline `HomeCategoryCard` with:
  - Category name, product count (singular/plural)
  - Navigation to category page
- Built inline `StarRating` and skeleton components
- Emerald color scheme, no blue/indigo
- shadcn/ui components: Card, CardContent, Button, Badge, Input
- Lucide icons throughout

## Verification
- ESLint passes cleanly
- Dev server compiles successfully
- API endpoints responding correctly (products/featured, categories, products)
