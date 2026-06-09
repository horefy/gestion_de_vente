# Django API Views Implementation

## Task: Create complete Django API views for marketplace backend

### What was done:
1. Created `/home/z/my-project/mini-services/api-service/api/views.py` with ALL endpoints mirroring the Next.js API routes
2. Updated `/home/z/my-project/mini-services/api-service/api/urls.py` with 42 URL patterns

### Endpoints implemented (42 total):
- **Health**: GET /api/health
- **Auth**: login, register, me, logout (4)
- **Products**: list, featured, search, detail (4)
- **Categories**: list, detail (2)
- **Cart**: get, add, update, remove (4)
- **Orders**: list/create, detail, update status (3)
- **Wishlist**: get, add, remove (3)
- **Reviews**: list/create (1)
- **Addresses**: list/create, detail (update/delete) (2)
- **Seller**: register, products (list/create), product detail (update), orders, dashboard (5)
- **Admin**: stats, users, sellers, seller approve, orders (5)
- **Notifications**: list, read, read-all (3)
- **Coupons**: validate (1)
- **Promotions**: active, list/create, detail (3)
- **Shipping**: methods (1)

### Key implementation details:
- Custom auth via Session model with 3 token sources (Authorization header, x-auth-token, auth-token cookie)
- bcrypt for password hashing
- UUID for ID generation
- Millisecond timestamps (int(time.time() * 1000))
- JSON response format: {success: True/False, data/error: ...}
- Madagascar as default country
- 20% tax rate
- Payment methods: mvola→MVOLA, orange→ORANGE_MONEY, card→STRIPE
- create_notification helper for all notification events
- notify_admins helper for admin notifications
- Pagination support for list endpoints

### Testing:
All views tested successfully using Django's RequestFactory:
- All public GET endpoints return 200
- Auth register/login/me/logout work correctly
- All authenticated endpoints work with Bearer token
- Error handling works (404 for invalid coupon, bad product IDs, etc.)
- Address creation works with Madagascar default country
