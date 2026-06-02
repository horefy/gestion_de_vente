import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    success: true,
    data: {
      name: 'Marketplace API',
      version: '1.0.0',
      endpoints: {
        auth: ['/api/auth/register', '/api/auth/login', '/api/auth/me', '/api/auth/logout'],
        products: ['/api/products', '/api/products/[id]', '/api/products/featured', '/api/products/search'],
        categories: ['/api/categories', '/api/categories/[id]'],
        cart: ['/api/cart', '/api/cart/add', '/api/cart/update', '/api/cart/remove'],
        orders: ['/api/orders', '/api/orders/[id]', '/api/orders/[id]/status'],
        wishlist: ['/api/wishlist', '/api/wishlist/add', '/api/wishlist/remove'],
        reviews: ['/api/reviews'],
        seller: ['/api/seller/register', '/api/seller/products', '/api/seller/products/[id]', '/api/seller/orders', '/api/seller/dashboard'],
        admin: ['/api/admin/stats', '/api/admin/sellers', '/api/admin/sellers/[id]/approve', '/api/admin/orders', '/api/admin/users'],
        addresses: ['/api/addresses', '/api/addresses/[id]'],
        coupons: ['/api/coupons/validate'],
        notifications: ['/api/notifications', '/api/notifications/[id]/read'],
        shipping: ['/api/shipping/methods'],
      },
    },
  });
}
