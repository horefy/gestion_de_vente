import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, cartTotal } = body;

    if (!code || cartTotal === undefined) {
      return NextResponse.json(
        { success: false, error: 'Coupon code and cart total are required' },
        { status: 400 }
      );
    }

    const coupon = await db.coupon.findUnique({
      where: { code },
    });

    if (!coupon) {
      return NextResponse.json(
        { success: false, error: 'Invalid coupon code' },
        { status: 404 }
      );
    }

    if (!coupon.isActive) {
      return NextResponse.json(
        { success: false, error: 'Coupon is no longer active' },
        { status: 400 }
      );
    }

    const now = new Date();
    if (coupon.startDate > now) {
      return NextResponse.json(
        { success: false, error: 'Coupon is not yet active' },
        { status: 400 }
      );
    }

    if (coupon.endDate < now) {
      return NextResponse.json(
        { success: false, error: 'Coupon has expired' },
        { status: 400 }
      );
    }

    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json(
        { success: false, error: 'Coupon has reached maximum uses' },
        { status: 400 }
      );
    }

    if (cartTotal < coupon.minPurchase) {
      return NextResponse.json(
        { success: false, error: `Minimum purchase of ${coupon.minPurchase} required` },
        { status: 400 }
      );
    }

    let discountAmount = 0;

    if (coupon.type === 'PERCENTAGE') {
      discountAmount = cartTotal * (coupon.value / 100);
      if (coupon.maxDiscount) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscount);
      }
    } else if (coupon.type === 'FIXED_AMOUNT') {
      discountAmount = coupon.value;
    } else if (coupon.type === 'FREE_SHIPPING') {
      discountAmount = 0; // Shipping discount handled separately
    }

    discountAmount = Math.round(discountAmount * 100) / 100;

    return NextResponse.json({
      success: true,
      data: {
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        discountAmount,
        minPurchase: coupon.minPurchase,
        maxDiscount: coupon.maxDiscount,
        freeShipping: coupon.type === 'FREE_SHIPPING',
      },
    });
  } catch (error) {
    console.error('Coupon validate error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
