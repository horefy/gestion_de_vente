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

    const cart = await db.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                comparePrice: true,
                images: true,
                isActive: true,
                seller: {
                  select: {
                    id: true,
                    shopName: true,
                    shopSlug: true,
                    shopLogo: true,
                    paymentPhone: true,
                    whatsappNumber: true,
                    contactPhone: true,
                    contactEmail: true,
                  },
                },
              },
            },
            variant: {
              select: {
                id: true,
                name: true,
                price: true,
                comparePrice: true,
                images: true,
                attributes: true,
                isActive: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!cart) {
      return NextResponse.json({
        success: true,
        data: { id: null, items: [] },
      });
    }

    return NextResponse.json({
      success: true,
      data: cart,
    });
  } catch (error) {
    console.error('Cart get error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
