# Task 1 - Python FastAPI Backend Service

## Summary
Created a complete Python FastAPI backend service at `/mini-services/api-service/` that mirrors all Next.js API routes.

## Files Created
1. `package.json` - npm wrapper for uvicorn dev command
2. `requirements.txt` - Python dependencies (fastapi, uvicorn, sqlalchemy, pydantic, bcrypt, pyjwt, python-multipart)
3. `database.py` - SQLAlchemy models for all 27 tables + _ProductToPromotion association table
4. `auth_utils.py` - Session-based auth utilities matching Next.js auth.ts
5. `main.py` - FastAPI app with 40+ route endpoints
6. `seed.py` - Database seeding script

## API Endpoints (all on port 8000)
- Auth: POST /auth/login, POST /auth/register, GET /auth/me, POST /auth/logout
- Products: GET /products, GET /products/featured, GET /products/search, GET /products/{id}
- Categories: GET /categories, GET /categories/{id}
- Cart: GET /cart, POST /cart/add, PUT /cart/update, DELETE /cart/remove
- Orders: GET /orders, POST /orders, GET /orders/{id}, PUT /orders/{id}/status
- Notifications: GET /notifications, PUT /notifications/{id}/read, PUT /notifications/read-all
- Wishlist: GET /wishlist, POST /wishlist/add, DELETE /wishlist/remove
- Addresses: GET /addresses, POST /addresses, PUT /addresses/{id}, DELETE /addresses/{id}
- Reviews: GET /reviews, POST /reviews
- Seller: POST /seller/register, GET /seller/products, POST /seller/products, PUT /seller/products/{id}, GET /seller/dashboard, GET /seller/orders
- Promotions: GET /promotions, POST /promotions, GET /promotions/active, GET /promotions/{id}, PUT /promotions/{id}, DELETE /promotions/{id}
- Coupons: POST /coupons/validate
- Shipping: GET /shipping/methods
- Admin: GET /admin/stats, GET /admin/users, GET /admin/sellers, PUT /admin/sellers/{id}/approve, GET /admin/orders
- Health: GET /health

## Key Decisions
- Reserved word `metadata` mapped via Column("metadata", ...) pattern in SQLAlchemy
- UUID used for ID generation (replacing cuid())
- Same response format: {success, data, error}
- CORS enabled for localhost:3000
- Auth tokens validated via x-auth-token header, Authorization Bearer, or auth-token cookie
