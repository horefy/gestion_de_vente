# Task 3 - Update seed data with realistic MGA (Malagasy Ariary) prices

## Summary
Updated all marketplace prices from USD to MGA (Malagasy Ariary) to reflect the Madagascar market.

## Changes Made

### 1. prisma/seed.ts - All prices converted to MGA
- **Electronics (TechZone)**: iPhone 5,450,000, Samsung 5,900,000, MacBook 15,900,000, Dell 10,000,000, Sony 1,590,000, HP 7,250,000, Buds2 820,000, LG Gram 6,800,000, Bosch 680,000, Philips Hue 410,000, Wireless Pad 135,000
- **Fashion (FashionHub)**: Nike 725,000, Adidas 860,000, Denim 410,000, Dress 320,000, Overcoat 1,135,000, T-Shirt 180,000, Yoga 225,000, Shorts 205,000, Tent 590,000, Skincare 455,000, LEGO 365,000
- **Books/Home (HomeEssentials)**: Programming 225,000, History 180,000, Children 115,000, Lipstick 135,000, Cologne 365,000, RC Car 275,000, Board Game 160,000, Phone Mount 115,000, LED Kit 320,000, Chair 1,360,000, Cookware 680,000, Dumbbell 860,000, Football 160,000
- **Cost prices**: ~50% of retail
- **Variant prices**: Updated to match parent product MGA prices
- **Shipping methods**: Standard 25,000, Express 50,000, Next Day 100,000 MGA

### 2. src/lib/i18n.ts - Translations updated
- FR: 'Livraison gratuite dès 250 000 MGA', '+261 38 75 164 80'
- EN: 'Free shipping on orders over 250,000 MGA', '+261 38 75 164 80'
- FR/EN home.freeShippingDesc updated with MGA threshold

### 3. src/components/pages/ProductDetailPage.tsx
- Free shipping threshold: `>= 50` → `>= 250000`
- formatPrice(50) → formatPrice(250000)

### 4. src/components/pages/CartPage.tsx
- Free shipping threshold: `>= 50` → `>= 250000`
- Shipping cost: `5.99` → `25000` MGA
- formatPrice(50) → formatPrice(250000)

### 5. src/app/layout.tsx
- Metadata description updated with MGA shipping threshold

### 6. src/components/pages/SearchPage.tsx
- Suggestion chip: 'under 50' → 'under 250,000 MGA'

## Database
- Re-seeded successfully with 35 products, all in MGA
- Lint passes with no errors
