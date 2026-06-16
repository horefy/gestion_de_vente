import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// GET /api/shops/[id] - Get a single shop by id (or slug)
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const currentUser = await getAuthUserFromRequest(request);

    // Allow lookup by id or slug
    const seller = await db.seller.findFirst({
      where: {
        OR: [{ id }, { shopSlug: id }],
        isApproved: true,
        user: { isActive: true },
      },
      select: {
        id: true,
        shopName: true,
        shopSlug: true,
        shopDescription: true,
        shopLogo: true,
        shopBanner: true,
        rating: true,
        totalSales: true,
        commission: true,
        shopStreet: true,
        shopCity: true,
        shopProvince: true,
        shopZipCode: true,
        shopCountry: true,
        deliveryPriceCity: true,
        deliveryPriceProvince: true,
        freeDeliveryThreshold: true,
        createdAt: true,
        isFeatured: true,
        user: { select: { id: true, name: true } },
        _count: {
          select: {
            products: { where: { isActive: true } },
            likes: true,
            follows: true,
            reviews: true,
          },
        },
      },
    });

    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Shop not found' },
        { status: 404 }
      );
    }

    // Determine current user's like/follow status
    let isLiked = false;
    let isFollowing = false;
    if (currentUser) {
      const [like, follow] = await Promise.all([
        db.shopLike.findUnique({
          where: { sellerId_userId: { sellerId: seller.id, userId: currentUser.id } },
        }),
        db.shopFollow.findUnique({
          where: { sellerId_userId: { sellerId: seller.id, userId: currentUser.id } },
        }),
      ]);
      isLiked = !!like;
      isFollowing = !!follow;
    }

    // Increment view count via seller's totalSales? No - we use a separate metric.
    // We'll skip view tracking for shops for now to keep the schema lean.

    return NextResponse.json({
      success: true,
      data: {
        ...seller,
        productCount: seller._count.products,
        likeCount: seller._count.likes,
        followCount: seller._count.follows,
        reviewCount: seller._count.reviews,
        isLiked,
        isFollowing,
      },
    });
  } catch (error) {
    console.error('Shop detail error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
