import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

const VALID_MOTIFS = ['WELCOME', 'LOYALTY', 'BIRTHDAY', 'SPECIAL_OFFER', 'RE_ENGAGEMENT', 'CUSTOM'];

// GET /api/coupon-messages - Get authenticated client's coupon messages
export async function GET(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const messages = await db.clientCouponMessage.findMany({
      where: { userId: user.id },
      include: {
        coupon: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: messages,
    });
  } catch (error) {
    console.error('Coupon messages list error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/coupon-messages - Send a coupon message to a client (SELLER/ADMIN only)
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
        { success: false, error: 'Only sellers or admins can send coupon messages' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userId, couponId, couponCode, motif, customMotif, message } = body;

    // Validate required fields
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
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

    // Verify the target user exists
    const targetUser = await db.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'Target user not found' },
        { status: 404 }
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

    // Create the coupon message
    const couponMessage = await db.clientCouponMessage.create({
      data: {
        userId,
        couponId: couponId || null,
        couponCode: couponCode || null,
        motif,
        customMotif: customMotif || null,
        message: message || null,
      },
      include: {
        coupon: true,
      },
    });

    // Create a notification for the user
    const motifLabels: Record<string, string> = {
      WELCOME: 'Welcome gift',
      LOYALTY: 'Loyalty reward',
      BIRTHDAY: 'Birthday surprise',
      SPECIAL_OFFER: 'Special offer',
      RE_ENGAGEMENT: 'We miss you',
      CUSTOM: customMotif || 'Custom offer',
    };

    await createNotification({
      userId,
      title: 'You received a coupon!',
      message: `${motifLabels[motif]}: ${message || `A special coupon has been sent to you!`}`,
      type: 'PROMO',
      link: '/coupons',
    });

    return NextResponse.json({
      success: true,
      data: couponMessage,
    }, { status: 201 });
  } catch (error) {
    console.error('Coupon message create error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
