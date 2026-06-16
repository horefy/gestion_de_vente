import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (user.role !== 'SELLER' && user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    const seller = await db.seller.findUnique({ where: { userId: user.id } });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller profile not found' },
        { status: 404 }
      );
    }

    // Get stats
    const [
      totalProducts,
      activeProducts,
      totalOrders,
      pendingOrders,
      totalRevenue,
      recentOrders,
    ] = await Promise.all([
      db.product.count({ where: { sellerId: seller.id } }),
      db.product.count({ where: { sellerId: seller.id, isActive: true } }),
      db.orderItem.count({ where: { sellerId: seller.id } }),
      db.orderItem.count({ where: { sellerId: seller.id, status: 'PENDING' } }),
      db.orderItem.aggregate({
        where: { sellerId: seller.id, status: { not: 'CANCELLED' } },
        _sum: { totalPrice: true },
      }),
      db.orderItem.findMany({
        where: { sellerId: seller.id },
        include: {
          order: {
            include: {
              user: { select: { id: true, name: true } },
            },
          },
          product: { select: { id: true, name: true, images: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    // Top selling products
    const topProducts = await db.orderItem.groupBy({
      by: ['productId'],
      where: { sellerId: seller.id, status: { not: 'CANCELLED' } },
      _sum: { quantity: true, totalPrice: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    });

    const topProductsWithInfo = await Promise.all(
      topProducts.map(async (tp) => {
        const product = await db.product.findUnique({
          where: { id: tp.productId },
          select: { id: true, name: true, images: true, price: true },
        });
        return {
          ...product,
          totalQuantity: tp._sum.quantity,
          totalRevenue: tp._sum.totalPrice,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        seller: {
          id: seller.id,
          shopName: seller.shopName,
          rating: seller.rating,
          totalSales: seller.totalSales,
          isApproved: seller.isApproved,
        },
        stats: {
          totalProducts,
          activeProducts,
          totalOrders,
          pendingOrders,
          totalRevenue: totalRevenue._sum.totalPrice || 0,
        },
        recentOrders,
        topProducts: topProductsWithInfo,
      },
    });
  } catch (error) {
    console.error('Seller dashboard error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
