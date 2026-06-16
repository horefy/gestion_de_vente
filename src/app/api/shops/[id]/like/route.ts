import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// POST /api/shops/[id]/like - Toggle like on a shop
// Returns { isLiked: boolean, likeCount: number }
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
      select: { id: true },
    });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Shop not found' },
        { status: 404 }
      );
    }

    // Toggle: if like exists, remove it; otherwise create it
    const existing = await db.shopLike.findUnique({
      where: { sellerId_userId: { sellerId, userId: user.id } },
    });

    if (existing) {
      await db.shopLike.delete({ where: { id: existing.id } });
    } else {
      try {
        await db.shopLike.create({ data: { sellerId, userId: user.id } });
      } catch (e: any) {
        // Race-condition guard: unique constraint violation means already liked
        if (!e?.code || e.code !== 'P2002') throw e;
      }
    }

    const likeCount = await db.shopLike.count({ where: { sellerId } });

    return NextResponse.json({
      success: true,
      data: {
        isLiked: !existing,
        likeCount,
      },
    });
  } catch (error) {
    console.error('Shop like error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/shops/[id]/like - Unlike a shop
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
      await db.shopLike.deleteMany({
        where: { sellerId, userId: user.id },
      });
    } catch { /* silent */ }

    const likeCount = await db.shopLike.count({ where: { sellerId } });

    return NextResponse.json({
      success: true,
      data: {
        isLiked: false,
        likeCount,
      },
    });
  } catch (error) {
    console.error('Shop unlike error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
