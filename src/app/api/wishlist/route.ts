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

    const wishlist = await db.wishlist.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                seller: { select: { id: true, shopName: true } },
                category: { select: { id: true, name: true, slug: true } },
                variants: { where: { isActive: true } },
                reviews: { select: { rating: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!wishlist) {
      return NextResponse.json({
        success: true,
        data: { id: null, items: [] },
      });
    }

    return NextResponse.json({
      success: true,
      data: wishlist,
    });
  } catch (error) {
    console.error('Wishlist get error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
