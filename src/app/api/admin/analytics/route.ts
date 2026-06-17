import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// ============================================
// ADMIN ANALYTICS DASHBOARD
// GET /api/admin/analytics?days=30
// Returns: summary, comparisons, revenueByDay,
// topSellers, topProducts, recentOrders, ordersByStatus
// ============================================

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function startOfDayUTC(d: Date): Date {
  const x = new Date(d);
  x.setUTCHours(0, 0, 0, 0);
  return x;
}

function toISODate(d: Date): string {
  // YYYY-MM-DD in UTC
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function pctChange(current: number, previous: number): number {
  if (previous === 0) {
    // If previous was 0 and current > 0 → +100% (treat as growth); if both 0 → 0%
    return current > 0 ? 100 : 0;
  }
  return ((current - previous) / previous) * 100;
}

function parseImages(images: string | null | undefined): string[] {
  if (!images) return [];
  try {
    const parsed = JSON.parse(images);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

export async function GET(request: Request) {
  try {
    // ---- Auth ----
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

    // ---- Parse days param ----
    const { searchParams } = new URL(request.url);
    const rawDays = Number(searchParams.get('days'));
    const allowedDays = [7, 14, 30, 90];
    const days = allowedDays.includes(rawDays) ? rawDays : 30;

    const now = new Date();
    const periodStart = new Date(now.getTime() - days * MS_PER_DAY); // exclusive lower bound
    const prevPeriodStart = new Date(now.getTime() - 2 * days * MS_PER_DAY); // exclusive lower bound for prev period
    // previous period = [prevPeriodStart, periodStart)

    // ---- Fetch orders in both periods (current + previous) ----
    // We fetch from prevPeriodStart to now, then bucketize in JS for clean comparison.
    const allOrdersInScope = await db.order.findMany({
      where: { createdAt: { gte: prevPeriodStart } },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        totalAmount: true,
        createdAt: true,
        userId: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const currentOrders = allOrdersInScope.filter(
      (o) => new Date(o.createdAt) >= periodStart
    );
    const prevOrders = allOrdersInScope.filter((o) => {
      const d = new Date(o.createdAt);
      return d >= prevPeriodStart && d < periodStart;
    });

    // ---- 1. SUMMARY STATS (current period) ----
    const validStatuses = (s: string) => s !== 'CANCELLED' && s !== 'REFUNDED';
    const currentRevenueOrders = currentOrders.filter((o) => validStatuses(o.status));
    const totalRevenue = currentRevenueOrders.reduce(
      (sum, o) => sum + (o.totalAmount || 0),
      0
    );
    const ordersCount = currentOrders.length;
    const avgOrderValue = ordersCount > 0 ? totalRevenue / ordersCount : 0;

    // Users / sellers created in period
    const newUsersCount = await db.user.count({
      where: { createdAt: { gte: periodStart } },
    });
    const newSellersCount = await db.seller.count({
      where: { createdAt: { gte: periodStart } },
    });

    // Other summary stats (point-in-time counters, not period-bound)
    const [pendingApprovals, activeProducts] = await Promise.all([
      db.seller.count({ where: { isApproved: false } }),
      db.product.count({ where: { isActive: true } }),
    ]);

    // ---- 2. COMPARISONS WITH PREVIOUS PERIOD ----
    const prevRevenueOrders = prevOrders.filter((o) => validStatuses(o.status));
    const prevTotalRevenue = prevRevenueOrders.reduce(
      (sum, o) => sum + (o.totalAmount || 0),
      0
    );
    const prevOrdersCount = prevOrders.length;

    const prevNewUsersCount = await db.user.count({
      where: {
        createdAt: { gte: prevPeriodStart, lt: periodStart },
      },
    });

    const revenueChange = pctChange(totalRevenue, prevTotalRevenue);
    const ordersChange = pctChange(ordersCount, prevOrdersCount);
    const usersChange = pctChange(newUsersCount, prevNewUsersCount);

    // ---- 3. REVENUE BY DAY ----
    // Build an array of all days in [periodStart, now] inclusive of today.
    const revenueByDayMap: Record<string, { revenue: number; orders: number }> = {};
    const dayKeys: string[] = [];
    const startCursor = startOfDayUTC(periodStart);
    const endCursor = startOfDayUTC(now);
    for (let t = startCursor.getTime(); t <= endCursor.getTime(); t += MS_PER_DAY) {
      const key = toISODate(new Date(t));
      dayKeys.push(key);
      revenueByDayMap[key] = { revenue: 0, orders: 0 };
    }
    currentRevenueOrders.forEach((o) => {
      const key = toISODate(new Date(o.createdAt));
      if (revenueByDayMap[key]) {
        revenueByDayMap[key].revenue += o.totalAmount || 0;
        revenueByDayMap[key].orders += 1;
      }
    });
    const revenueByDay = dayKeys.map((date) => ({
      date,
      revenue: Math.round(revenueByDayMap[date].revenue * 100) / 100,
      orders: revenueByDayMap[date].orders,
    }));

    // ---- 4. TOP 5 SELLERS BY REVENUE (current period) ----
    // Sum OrderItem.totalPrice where order createdAt >= periodStart and order not cancelled/refunded.
    const periodOrderIds = currentRevenueOrders.map((o) => o.id);
    let topSellers: Array<{
      sellerId: string;
      shopName: string;
      shopLogo: string | null;
      ordersCount: number;
      revenue: number;
      rating: number;
    }> = [];

    if (periodOrderIds.length > 0) {
      const items = await db.orderItem.findMany({
        where: { orderId: { in: periodOrderIds } },
        select: {
          totalPrice: true,
          orderId: true,
          seller: {
            select: {
              id: true,
              shopName: true,
              shopLogo: true,
              rating: true,
            },
          },
        },
      });

      const sellerAgg: Record<
        string,
        {
          sellerId: string;
          shopName: string;
          shopLogo: string | null;
          rating: number;
          revenue: number;
          orderIds: Set<string>;
        }
      > = {};

      items.forEach((it) => {
        const s = it.seller;
        if (!s) return;
        if (!sellerAgg[s.id]) {
          sellerAgg[s.id] = {
            sellerId: s.id,
            shopName: s.shopName,
            shopLogo: s.shopLogo,
            rating: s.rating,
            revenue: 0,
            orderIds: new Set<string>(),
          };
        }
        sellerAgg[s.id].revenue += it.totalPrice || 0;
        sellerAgg[s.id].orderIds.add(it.orderId);
      });

      topSellers = Object.values(sellerAgg)
        .map((s) => ({
          sellerId: s.sellerId,
          shopName: s.shopName,
          shopLogo: s.shopLogo,
          ordersCount: s.orderIds.size,
          revenue: Math.round(s.revenue * 100) / 100,
          rating: s.rating,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);
    }

    // ---- 5. TOP 5 PRODUCTS BY SALES (current period) ----
    let topProducts: Array<{
      productId: string;
      name: string;
      images: string[];
      quantitySold: number;
      revenue: number;
      shopName: string;
    }> = [];

    if (periodOrderIds.length > 0) {
      const productItems = await db.orderItem.findMany({
        where: { orderId: { in: periodOrderIds } },
        select: {
          quantity: true,
          totalPrice: true,
          product: {
            select: {
              id: true,
              name: true,
              images: true,
              seller: { select: { shopName: true } },
            },
          },
        },
      });

      const productAgg: Record<
        string,
        {
          productId: string;
          name: string;
          images: string[];
          quantitySold: number;
          revenue: number;
          shopName: string;
        }
      > = {};

      productItems.forEach((it) => {
        const p = it.product;
        if (!p) return;
        if (!productAgg[p.id]) {
          productAgg[p.id] = {
            productId: p.id,
            name: p.name,
            images: parseImages(p.images),
            quantitySold: 0,
            revenue: 0,
            shopName: p.seller?.shopName || '',
          };
        }
        productAgg[p.id].quantitySold += it.quantity || 0;
        productAgg[p.id].revenue += it.totalPrice || 0;
      });

      topProducts = Object.values(productAgg)
        .map((p) => ({
          ...p,
          revenue: Math.round(p.revenue * 100) / 100,
        }))
        .sort((a, b) => b.quantitySold - a.quantitySold)
        .slice(0, 5);
    }

    // ---- 6. RECENT ORDERS (last 10) ----
    const recentOrdersRaw = await db.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        orderNumber: true,
        totalAmount: true,
        status: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    });
    const recentOrders = recentOrdersRaw.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      userName: o.user?.name || '—',
      totalAmount: o.totalAmount,
      status: o.status,
      createdAt: o.createdAt,
    }));

    // ---- 7. ORDERS BY STATUS (period distribution) ----
    const statusBuckets: Record<string, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
      REFUNDED: 0,
    };
    currentOrders.forEach((o) => {
      if (statusBuckets[o.status] != null) {
        statusBuckets[o.status] += 1;
      } else {
        statusBuckets[o.status] = (statusBuckets[o.status] || 0) + 1;
      }
    });
    const ordersByStatus = Object.entries(statusBuckets).map(([status, count]) => ({
      status,
      count,
    }));

    // ---- ASSEMBLE RESPONSE ----
    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          ordersCount,
          newUsersCount,
          newSellersCount,
          avgOrderValue: Math.round(avgOrderValue * 100) / 100,
          pendingApprovals,
          activeProducts,
        },
        comparisons: {
          prevTotalRevenue: Math.round(prevTotalRevenue * 100) / 100,
          prevOrdersCount,
          prevNewUsersCount,
          revenueChange: Math.round(revenueChange * 10) / 10,
          ordersChange: Math.round(ordersChange * 10) / 10,
          usersChange: Math.round(usersChange * 10) / 10,
        },
        revenueByDay,
        topSellers,
        topProducts,
        recentOrders,
        ordersByStatus,
        period: { days, start: periodStart, end: now },
      },
    });
  } catch (error) {
    console.error('Admin analytics error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
