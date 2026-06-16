import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// GET /api/shops - List all approved shops with like/follow counts
// Supports: ?search=...&page=1&limit=20&sort=newest|popular|rating|name
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim() || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const sort = searchParams.get('sort') || 'newest';

    const where: {
      isApproved: boolean;
      OR?: Array<Record<string, unknown>>;
      user?: { isActive: boolean };
    } = {
      isApproved: true,
      user: { isActive: true },
    };

    if (search) {
      where.OR = [
        { shopName: { contains: search } },
        { shopDescription: { contains: search } },
        { shopCity: { contains: search } },
        { shopProvince: { contains: search } },
      ];
    }

    let orderBy: any;
    if (sort === 'name') {
      orderBy = { shopName: 'asc' };
    } else if (sort === 'rating') {
      orderBy = { rating: 'desc' };
    } else if (sort === 'popular') {
      orderBy = { totalSales: 'desc' };
    } else {
      // newest
      orderBy = { createdAt: 'desc' };
    }

    const skip = (page - 1) * limit;

    // Get current user to determine liked/followed status
    const currentUser = await getAuthUserFromRequest(request);

    const [shops, total] = await Promise.all([
      db.seller.findMany({
        where,
        select: {
          id: true,
          shopName: true,
          shopSlug: true,
          shopDescription: true,
          shopLogo: true,
          shopBanner: true,
          rating: true,
          totalSales: true,
          shopCity: true,
          shopProvince: true,
          shopCountry: true,
          createdAt: true,
          _count: {
            select: {
              products: { where: { isActive: true } },
              likes: true,
              follows: true,
              reviews: true,
            },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      db.seller.count({ where }),
    ]);

    // If user is logged in, fetch their like/follow status for each shop
    let userLikes = new Set<string>();
    let userFollows = new Set<string>();
    if (currentUser) {
      const [likes, follows] = await Promise.all([
        db.shopLike.findMany({
          where: { userId: currentUser.id, sellerId: { in: shops.map((s) => s.id) } },
          select: { sellerId: true },
        }),
        db.shopFollow.findMany({
          where: { userId: currentUser.id, sellerId: { in: shops.map((s) => s.id) } },
          select: { sellerId: true },
        }),
      ]);
      userLikes = new Set(likes.map((l) => l.sellerId));
      userFollows = new Set(follows.map((f) => f.sellerId));
    }

    const data = shops.map((shop) => ({
      id: shop.id,
      shopName: shop.shopName,
      shopSlug: shop.shopSlug,
      shopDescription: shop.shopDescription,
      shopLogo: shop.shopLogo,
      shopBanner: shop.shopBanner,
      rating: shop.rating,
      totalSales: shop.totalSales,
      shopCity: shop.shopCity,
      shopProvince: shop.shopProvince,
      shopCountry: shop.shopCountry,
      createdAt: shop.createdAt,
      productCount: shop._count.products,
      likeCount: shop._count.likes,
      followCount: shop._count.follows,
      reviewCount: shop._count.reviews,
      isLiked: userLikes.has(shop.id),
      isFollowing: userFollows.has(shop.id),
    }));

    return NextResponse.json({
      success: true,
      data: {
        shops: data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Shops list error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
