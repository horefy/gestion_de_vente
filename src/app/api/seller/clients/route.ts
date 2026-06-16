import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// GET /api/seller/clients - List clients for the authenticated seller
// Returns:
//  - Clients who already ordered from this seller (with order stats)
//  - All CLIENT-role users (so sellers can target new clients too)
// Supports: ?search=...&onlyBuyers=true&page=1&limit=20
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

    // Resolve the seller profile (admin can optionally pass ?sellerId=)
    const { searchParams } = new URL(request.url);
    let sellerId = searchParams.get('sellerId') || '';
    if (!sellerId) {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller) {
        return NextResponse.json(
          { success: false, error: 'Seller profile not found' },
          { status: 404 }
        );
      }
      sellerId = seller.id;
    }

    const search = searchParams.get('search')?.trim() || '';
    const onlyBuyers = searchParams.get('onlyBuyers') === 'true';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')));

    // Find all userIds that have ordered from this seller
    const buyerItems = await db.orderItem.findMany({
      where: { sellerId },
      select: {
        order: { select: { userId: true } },
        totalPrice: true,
        createdAt: true,
      },
    });

    const buyerMap = new Map<string, { orders: number; spent: number; lastOrderAt: Date | null }>();
    for (const item of buyerItems) {
      const uid = item.order.userId;
      const prev = buyerMap.get(uid) || { orders: 0, spent: 0, lastOrderAt: null };
      prev.orders += 1;
      prev.spent += item.totalPrice || 0;
      if (!prev.lastOrderAt || item.createdAt > prev.lastOrderAt) {
        prev.lastOrderAt = item.createdAt;
      }
      buyerMap.set(uid, prev);
    }

    // If onlyBuyers is set, restrict the candidate list to buyers
    let candidateUserIds: string[] | null = null;
    if (onlyBuyers) {
      candidateUserIds = Array.from(buyerMap.keys());
      if (candidateUserIds.length === 0) {
        return NextResponse.json({
          success: true,
          data: {
            clients: [],
            pagination: { page, limit, total: 0, totalPages: 0 },
          },
        });
      }
    }

    // Build where clause for users
    const where: {
      role: string;
      OR?: Array<Record<string, unknown>>;
      id?: { in: string[] };
    } = { role: 'CLIENT' };

    if (candidateUserIds) {
      where.id = { in: candidateUserIds };
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          image: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.user.count({ where }),
    ]);

    // Merge buyer stats into the user list
    const clients = users.map((u) => {
      const stats = buyerMap.get(u.id);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || null,
        image: u.image || null,
        isActive: u.isActive,
        createdAt: u.createdAt,
        isBuyer: !!stats,
        ordersCount: stats?.orders || 0,
        totalSpent: stats?.spent || 0,
        lastOrderAt: stats?.lastOrderAt || null,
      };
    });

    // Sort: buyers first (by totalSpent desc), then non-buyers (by createdAt desc)
    clients.sort((a, b) => {
      if (a.isBuyer && !b.isBuyer) return -1;
      if (!a.isBuyer && b.isBuyer) return 1;
      if (a.isBuyer && b.isBuyer) {
        return (b.totalSpent || 0) - (a.totalSpent || 0);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return NextResponse.json({
      success: true,
      data: {
        clients,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Seller clients list error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
