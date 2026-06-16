# Task 7-8-9: Fix login state persistence, registration, and add-to-cart

## Summary
Fixed three interconnected issues around auth state management and cart functionality.

## Changes Made

### 1. Login State Persistence (page.tsx)
- Added `isLoadingAuth` + `authResolved` state to prevent flash of logged-out UI on refresh
- Loading skeleton renders while `checkAuth()` is in progress
- Fixed double `loadCart()` by tracking `prevUserId` with useRef — only reloads cart when userId changes AFTER initial auth resolution
- Added `useState` import (was missing)

### 2. Registration (AuthPage.tsx)
- Removed `setTimeout` hack for cart loading after login/registration — now uses direct `await loadCart()`
- Added user state refresh after seller registration via `/api/auth/me` call
- This ensures the frontend user state reflects any DB changes from `/api/seller/register`

### 3. Add to Cart (useStore.ts + ProductCard.tsx)
- **Critical fix**: Changed `addToCart` auth check from `state.user || state.authToken` (Zustand state, null on refresh) to `getStoredToken()` (localStorage, always available)
- `x-auth-token` header now always included in cart requests (not conditional)
- Applied same fix to `updateCartItem` and `removeCartItem` — early return if no token, always include header
- Removed redundant `!user` check in ProductCard — `addToCart` handles auth internally

## Files Modified
- `src/app/page.tsx` — Loading state, auth resolution tracking, fixed double cart load
- `src/components/pages/AuthPage.tsx` — Removed setTimeout hacks, added seller state refresh
- `src/store/useStore.ts` — Fixed auth checks in addToCart/updateCartItem/removeCartItem
- `src/components/shared/ProductCard.tsx` — Removed redundant user check

## Verification
- All APIs tested via curl: login, register, auth/me, cart/add, cart GET
- Registration creates user + session + cart + wishlist
- Seller registration creates seller profile + refreshes user state
- Add-to-cart sends token and updates cart count
- Lint passes with no errors
