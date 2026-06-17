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

    if (user.role !== 'SELLER' && user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    const seller = await db.seller.findUnique({ where: { userId: user.id } });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller profile not found' },
        { status: 404 }
      );
    }

    // Get orders that contain this seller's products
    const orderItems = await db.orderItem.findMany({
      where: { sellerId: seller.id },
      include: {
        order: {
          include: {
            user: { select: { id: true, name: true, email: true, phone: true } },
            payment: { select: { id: true, status: true, method: true, metadata: true, verifiedAt: true, verifiedById: true, paymentReference: true, amount: true } },
          },
        },
        product: { select: { id: true, name: true, slug: true, images: true } },
        variant: { select: { id: true, name: true, attributes: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: orderItems,
    });
  } catch (error) {
    console.error('Seller orders error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
