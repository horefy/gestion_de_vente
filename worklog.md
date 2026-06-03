---
Task ID: 1
Agent: Main
Task: Fix add-to-cart functionality (401 errors, auth token flow, user feedback)

Work Log:
- Investigated dev server logs showing POST /api/cart/add 401 errors
- Root cause: session tokens in localStorage were invalid/expired, and the store didn't handle 401 responses
- Rewrote src/store/useStore.ts with proper 401 error handling in all cart operations (addToCart, updateCartItem, removeCartItem, loadCart)
- When 401 is detected, auth state is cleared and user is redirected to auth page
- Updated checkAuth to not use stale cached user data when token is invalid
- Updated ProductCard.tsx to show loading spinner and success checkmark when adding to cart
- Added toast notifications for add-to-cart success/failure
- Updated ProductDetailPage.tsx to show toast feedback on add to cart
- Updated AuthPage.tsx to load cart after successful login/registration
- Updated page.tsx to load cart after auth check and reload cart when user changes
- Verified with Agent Browser: login works, cart count updates, no more 401 errors

Stage Summary:
- Cart add-to-cart now works properly with authenticated users
- 401 errors are handled gracefully (redirect to login)
- User gets visual feedback (spinner, checkmark, toast) when adding to cart
- Login state persists across page reloads
- Cart is loaded automatically after login
