import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

// POST - Send promo code to subscribers
export async function POST(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user || (user.role !== 'SELLER' && user.role !== 'ADMIN')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { couponId, targetAudience, customMessage } = body;

    if (!couponId) {
      return NextResponse.json(
        { success: false, error: 'Coupon ID is required' },
        { status: 400 }
      );
    }

    const validAudiences = ['ALL_SUBSCRIBERS', 'TOP_BUYERS', 'RECENT_SUBSCRIBERS', 'INACTIVE_BUYERS'];
    if (!targetAudience || !validAudiences.includes(targetAudience)) {
      return NextResponse.json(
        { success: false, error: 'Invalid target audience' },
        { status: 400 }
      );
    }

    // Find the coupon
    const coupon = await db.coupon.findUnique({ where: { id: couponId } });
    if (!coupon) {
      return NextResponse.json(
        { success: false, error: 'Coupon not found' },
        { status: 404 }
      );
    }

    // Verify ownership for seller
    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller || coupon.sellerId !== seller.id) {
        return NextResponse.json(
          { success: false, error: 'You can only send your own coupons' },
          { status: 403 }
        );
      }
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Get recipient user IDs based on target audience
    let recipientUserIds: string[] = [];

    if (targetAudience === 'ALL_SUBSCRIBERS') {
      // Get all active newsletter subscribers who are also users
      const subscribers = await db.newsletterSubscriber.findMany({
        where: { isActive: true },
        select: { email: true },
      });
      const subscriberEmails = subscribers.map(s => s.email);

      // Find users matching these emails
      const users = await db.user.findMany({
        where: { email: { in: subscriberEmails }, isActive: true },
        select: { id: true },
      });
      recipientUserIds = users.map(u => u.id);
    } else if (targetAudience === 'TOP_BUYERS') {
      if (user.role === 'SELLER') {
        const seller = await db.seller.findUnique({ where: { userId: user.id } });
        if (seller) {
          const topBuyerOrders = await db.orderItem.groupBy({
            by: ['orderId'],
            where: { sellerId: seller.id },
            _sum: { totalPrice: true },
            orderBy: { _sum: { totalPrice: 'desc' } },
            take: 10,
          });
          const orderIds = topBuyerOrders.map(item => item.orderId);
          const orders = await db.order.findMany({
            where: { id: { in: orderIds } },
            select: { userId: true },
          });
          recipientUserIds = [...new Set(orders.map(o => o.userId))];
        }
      } else {
        // ADMIN - global top buyers
        const topBuyerOrders = await db.order.groupBy({
          by: ['userId'],
          _sum: { totalAmount: true },
          orderBy: { _sum: { totalAmount: 'desc' } },
          take: 20,
        });
        recipientUserIds = topBuyerOrders.map(o => o.userId);
      }
    } else if (targetAudience === 'RECENT_SUBSCRIBERS') {
      // New subscribers in the last 30 days
      const recentSubs = await db.newsletterSubscriber.findMany({
        where: {
          isActive: true,
          createdAt: { gte: thirtyDaysAgo },
        },
        select: { email: true },
      });
      const recentEmails = recentSubs.map(s => s.email);

      const users = await db.user.findMany({
        where: { email: { in: recentEmails }, isActive: true },
        select: { id: true },
      });
      recipientUserIds = users.map(u => u.id);
    } else if (targetAudience === 'INACTIVE_BUYERS') {
      // Users who purchased from this seller but not in 30+ days
      if (user.role === 'SELLER') {
        const seller = await db.seller.findUnique({ where: { userId: user.id } });
        if (seller) {
          const recentItems = await db.orderItem.findMany({
            where: { sellerId: seller.id, createdAt: { gte: thirtyDaysAgo } },
            include: { order: { select: { userId: true } } },
          });
          const recentBuyerIds = [...new Set(recentItems.map(oi => oi.order?.userId).filter(Boolean) as string[])];

          const allItems = await db.orderItem.findMany({
            where: { sellerId: seller.id },
            include: { order: { select: { userId: true } } },
          });
          const allBuyerIds = [...new Set(allItems.map(oi => oi.order?.userId).filter(Boolean) as string[])];

          recipientUserIds = allBuyerIds.filter(id => !recentBuyerIds.includes(id));
        }
      } else {
        // ADMIN - global inactive buyers
        const recentOrders = await db.order.findMany({
          where: { createdAt: { gte: thirtyDaysAgo } },
          select: { userId: true },
        });
        const recentBuyerIds = [...new Set(recentOrders.map(o => o.userId))];

        const allOrders = await db.order.findMany({
          select: { userId: true },
        });
        const allBuyerIds = [...new Set(allOrders.map(o => o.userId))];
        recipientUserIds = allBuyerIds.filter(id => !recentBuyerIds.includes(id));
      }
    }

    // Deduplicate
    recipientUserIds = [...new Set(recipientUserIds)];

    if (recipientUserIds.length === 0) {
      return NextResponse.json({
        success: true,
        data: { sentCount: 0, targetCount: 0 },
      });
    }

    // Build coupon value display
    const couponValueDisplay = coupon.type === 'PERCENTAGE'
      ? `${coupon.value}%`
      : coupon.type === 'FIXED_AMOUNT'
        ? `${coupon.value}`
        : 'Free Shipping';

    const shopName = user.role === 'SELLER'
      ? (await db.seller.findUnique({ where: { userId: user.id } }))?.shopName || 'MarketZone'
      : 'MarketZone';

    // Create notifications for each recipient
    const notificationPromises = recipientUserIds.map(userId =>
      createNotification({
        userId,
        title: `🎁 Code promo : ${coupon.code}`,
        message: customMessage
          ? `${customMessage}\n\nCode: ${coupon.code} — ${couponValueDisplay}${coupon.minPurchase > 0 ? ` (Min. ${coupon.minPurchase})` : ''}${coupon.endDate ? ` — Expire le ${new Date(coupon.endDate).toLocaleDateString('fr-FR')}` : ''}`
          : `${shopName} vous offre un code promo ! Utilisez le code ${coupon.code} pour bénéficier de ${couponValueDisplay}${coupon.minPurchase > 0 ? ` (Achat minimum: ${coupon.minPurchase})` : ''}${coupon.endDate ? ` — Valable jusqu'au ${new Date(coupon.endDate).toLocaleDateString('fr-FR')}` : ''}`,
        type: 'PROMO',
        link: '/',
      })
    );

    await Promise.all(notificationPromises);

    return NextResponse.json({
      success: true,
      data: {
        sentCount: recipientUserIds.length,
        targetCount: recipientUserIds.length,
      },
    });
  } catch (error) {
    console.error('Send promo error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
