import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// PUT /api/coupon-messages/[id] - Mark a coupon message as read or claimed
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Find the coupon message
    const couponMessage = await db.clientCouponMessage.findUnique({
      where: { id },
    });

    if (!couponMessage) {
      return NextResponse.json(
        { success: false, error: 'Coupon message not found' },
        { status: 404 }
      );
    }

    // Only the message owner can update it
    if (couponMessage.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'You can only update your own coupon messages' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action } = body;

    if (!action || !['read', 'claim'].includes(action)) {
      return NextResponse.json(
        { success: false, error: 'Action must be either "read" or "claim"' },
        { status: 400 }
      );
    }

    let updatedMessage;

    if (action === 'read') {
      updatedMessage = await db.clientCouponMessage.update({
        where: { id },
        data: { isRead: true },
        include: { coupon: true },
      });
    } else if (action === 'claim') {
      if (couponMessage.isClaimed) {
        return NextResponse.json(
          { success: false, error: 'Coupon message has already been claimed' },
          { status: 400 }
        );
      }

      updatedMessage = await db.clientCouponMessage.update({
        where: { id },
        data: {
          isClaimed: true,
          claimedAt: new Date(),
        },
        include: { coupon: true },
      });
    }

    return NextResponse.json({
      success: true,
      data: updatedMessage,
    });
  } catch (error) {
    console.error('Coupon message update error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
