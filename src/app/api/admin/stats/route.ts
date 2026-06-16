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

    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden - Admin only' },
        { status: 403 }
      );
    }

    const [
      totalUsers,
      totalSellers,
      totalProducts,
      totalOrders,
      revenueData,
      pendingSellers,
      recentOrders,
      recentUsers,
    ] = await Promise.all([
      db.user.count(),
      db.seller.count(),
      db.product.count({ where: { isActive: true } }),
      db.order.count(),
      db.order.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
      }),
      db.seller.count({ where: { isApproved: false } }),
      db.order.findMany({
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: { select: { id: true, productName: true, quantity: true, totalPrice: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      db.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, name: true, email: true, role: true, createdAt: true, isActive: true },
      }),
    ]);

    // Orders by status
    const ordersByStatus = await db.order.groupBy({
      by: ['status'],
      _count: { id: true },
    });

    return NextResponse.json({
      success: true,
      data: {
        totalUsers,
        totalSellers,
        totalProducts,
        totalOrders,
        totalRevenue: revenueData._sum.totalAmount || 0,
        pendingSellers,
        ordersByStatus: ordersByStatus.reduce((acc: any, curr: any) => {
          acc[curr.status] = curr._count.id;
          return acc;
        }, {}),
        recentOrders,
        recentUsers,
      },
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
