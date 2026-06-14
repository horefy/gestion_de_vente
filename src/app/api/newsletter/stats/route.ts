import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// GET - Get subscriber statistics
export async function GET(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user || (user.role !== 'SELLER' && user.role !== 'ADMIN')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Base stats
    const [totalSubscribers, activeSubscribers, recentSubscribers] = await Promise.all([
      db.newsletterSubscriber.count(),
      db.newsletterSubscriber.count({ where: { isActive: true } }),
      db.newsletterSubscriber.count({
        where: {
          createdAt: { gte: thirtyDaysAgo },
        },
      }),
    ]);

    const result: Record<string, unknown> = {
      totalSubscribers,
      activeSubscribers,
      recentSubscribers,
    };

    if (user.role === 'SELLER') {
      // Get top buyers for this seller
      const seller = await db.seller.findUnique({
        where: { userId: user.id },
      });

      if (seller) {
        const topBuyerOrders = await db.orderItem.groupBy({
          by: ['orderId'],
          where: { sellerId: seller.id },
          _sum: { totalPrice: true },
          _count: { id: true },
          orderBy: { _sum: { totalPrice: 'desc' } },
          take: 10,
        });

        // Get unique user IDs for top buyers
        const orderIds = topBuyerOrders.map(item => item.orderId);
        const orders = await db.order.findMany({
          where: { id: { in: orderIds } },
          select: { id: true, userId: true },
        });

        const userIdMap = new Map(orders.map(o => [o.id, o.userId]));
        const topBuyerUserIds = [...new Set(
          topBuyerOrders
            .map(item => userIdMap.get(item.orderId))
            .filter(Boolean) as string[]
        )];

        result.topBuyers = topBuyerUserIds;

        // Get inactive buyers (users who purchased from this seller but not in 30+ days)
        const recentOrderItems = await db.orderItem.findMany({
          where: {
            sellerId: seller.id,
            createdAt: { gte: thirtyDaysAgo },
          },
          include: {
            order: { select: { userId: true } },
          },
        });
        const recentBuyerIds = [...new Set(recentOrderItems.map(oi => oi.order?.userId).filter(Boolean) as string[])];

        const allOrderItems = await db.orderItem.findMany({
          where: { sellerId: seller.id },
          include: {
            order: { select: { userId: true } },
          },
        });
        const allBuyerIds = [...new Set(allOrderItems.map(oi => oi.order?.userId).filter(Boolean) as string[])];
        const inactiveBuyerIds = allBuyerIds.filter(id => !recentBuyerIds.includes(id));

        result.inactiveBuyers = inactiveBuyerIds;
      }
    } else if (user.role === 'ADMIN') {
      // Global top buyers
      const topBuyerOrders = await db.order.groupBy({
        by: ['userId'],
        _sum: { totalAmount: true },
        _count: { id: true },
        orderBy: { _sum: { totalAmount: 'desc' } },
        take: 10,
      });

      result.topBuyers = topBuyerOrders.map(b => b.userId);

      // Global inactive buyers
      const recentOrders = await db.order.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: { userId: true },
      });
      const recentBuyerIds = [...new Set(recentOrders.map(o => o.userId))];

      const allOrders = await db.order.findMany({
        select: { userId: true },
      });
      const allBuyerIds = [...new Set(allOrders.map(o => o.userId))];
      const inactiveBuyerIds = allBuyerIds.filter(id => !recentBuyerIds.includes(id));

      result.inactiveBuyers = inactiveBuyerIds;
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Newsletter stats error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
