import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

// POST /api/shops/[id]/follow - Toggle follow on a shop
// Returns { isFollowing: boolean, followCount: number }
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sellerId } = await params;
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify shop exists and is approved
    const seller = await db.seller.findFirst({
      where: { id: sellerId, isApproved: true },
      select: { id: true, userId: true, shopName: true },
    });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Shop not found' },
        { status: 404 }
      );
    }

    // Toggle
    const existing = await db.shopFollow.findUnique({
      where: { sellerId_userId: { sellerId, userId: user.id } },
    });

    if (existing) {
      await db.shopFollow.delete({ where: { id: existing.id } });
    } else {
      try {
        await db.shopFollow.create({ data: { sellerId, userId: user.id } });
        // Notify the seller about the new follower (don't notify if seller follows themselves)
        if (seller.userId !== user.id) {
          await createNotification({
            userId: seller.userId,
            title: 'Nouvel abonné',
            message: `${user.name} suit désormais votre boutique ${seller.shopName}.`,
            type: 'INFO',
            link: '/seller/dashboard',
          });
        }
      } catch (e: any) {
        if (!e?.code || e.code !== 'P2002') throw e;
      }
    }

    const followCount = await db.shopFollow.count({ where: { sellerId } });

    return NextResponse.json({
      success: true,
      data: {
        isFollowing: !existing,
        followCount,
      },
    });
  } catch (error) {
    console.error('Shop follow error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/shops/[id]/follow - Unfollow a shop
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sellerId } = await params;
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    try {
      await db.shopFollow.deleteMany({
        where: { sellerId, userId: user.id },
      });
    } catch { /* silent */ }

    const followCount = await db.shopFollow.count({ where: { sellerId } });

    return NextResponse.json({
      success: true,
      data: {
        isFollowing: false,
        followCount,
      },
    });
  } catch (error) {
    console.error('Shop unfollow error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
