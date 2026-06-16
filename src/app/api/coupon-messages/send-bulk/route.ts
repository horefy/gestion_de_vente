import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

const VALID_MOTIFS = ['WELCOME', 'LOYALTY', 'BIRTHDAY', 'SPECIAL_OFFER', 'RE_ENGAGEMENT', 'CUSTOM'];

// POST /api/coupon-messages/send-bulk - Send coupon messages to multiple users (SELLER/ADMIN only)
export async function POST(request: Request) {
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
        { success: false, error: 'Only sellers or admins can send bulk coupon messages' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userIds, couponId, couponCode, motif, customMotif, message } = body;

    // Validate required fields
    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'userIds must be a non-empty array' },
        { status: 400 }
      );
    }

    if (!motif) {
      return NextResponse.json(
        { success: false, error: 'Motif is required' },
        { status: 400 }
      );
    }

    if (!VALID_MOTIFS.includes(motif)) {
      return NextResponse.json(
        { success: false, error: `Invalid motif. Must be one of: ${VALID_MOTIFS.join(', ')}` },
        { status: 400 }
      );
    }

    if (motif === 'CUSTOM' && !customMotif) {
      return NextResponse.json(
        { success: false, error: 'customMotif is required when motif is CUSTOM' },
        { status: 400 }
      );
    }

    // Verify coupon exists if couponId is provided
    if (couponId) {
      const coupon = await db.coupon.findUnique({ where: { id: couponId } });
      if (!coupon) {
        return NextResponse.json(
          { success: false, error: 'Coupon not found' },
          { status: 404 }
        );
      }
    }

    // Verify all target users exist
    const existingUsers = await db.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true },
    });

    const existingUserIds = new Set(existingUsers.map(u => u.id));
    const invalidUserIds = userIds.filter((id: string) => !existingUserIds.has(id));

    if (invalidUserIds.length > 0) {
      return NextResponse.json(
        { success: false, error: `Users not found: ${invalidUserIds.join(', ')}` },
        { status: 404 }
      );
    }

    // Create coupon messages for all users
    const couponMessages = await db.clientCouponMessage.createMany({
      data: userIds.map((userId: string) => ({
        userId,
        couponId: couponId || null,
        couponCode: couponCode || null,
        motif,
        customMotif: customMotif || null,
        message: message || null,
      })),
    });

    // Create notifications for all users
    const motifLabels: Record<string, string> = {
      WELCOME: 'Welcome gift',
      LOYALTY: 'Loyalty reward',
      BIRTHDAY: 'Birthday surprise',
      SPECIAL_OFFER: 'Special offer',
      RE_ENGAGEMENT: 'We miss you',
      CUSTOM: customMotif || 'Custom offer',
    };

    await db.notification.createMany({
      data: userIds.map((userId: string) => ({
        userId,
        title: 'You received a coupon!',
        message: `${motifLabels[motif]}: ${message || `A special coupon has been sent to you!`}`,
        type: 'PROMO',
        link: '/coupons',
      })),
    });

    return NextResponse.json({
      success: true,
      data: {
        count: couponMessages.count,
        userIds,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Bulk coupon messages create error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
