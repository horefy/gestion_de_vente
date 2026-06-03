import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/promotions/active - Get all currently active promotions (public)
// Filter by: scope, categoryId, sellerId
// Only returns promotions where isActive=true AND startDate <= now AND endDate >= now
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const scope = url.searchParams.get('scope');
    const categoryId = url.searchParams.get('categoryId');
    const sellerId = url.searchParams.get('sellerId');
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '20');

    const skip = (page - 1) * limit;
    const now = new Date();

    const where: any = {
      isActive: true,
      startDate: { lte: now },
      endDate: { gte: now },
    };

    if (scope) where.scope = scope;
    if (categoryId) where.categoryId = categoryId;
    if (sellerId) where.sellerId = sellerId;

    const [promotions, total] = await Promise.all([
      db.promotion.findMany({
        where,
        include: {
          seller: { select: { id: true, shopName: true, shopSlug: true } },
          category: { select: { id: true, name: true, slug: true } },
          products: { select: { id: true, name: true, slug: true, price: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.promotion.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        promotions,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Active promotions error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
