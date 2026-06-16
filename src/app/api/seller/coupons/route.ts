import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// GET - List seller's coupons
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

    const seller = await db.seller.findUnique({
      where: { userId: user.id },
    });

    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller profile not found' },
        { status: 404 }
      );
    }

    const coupons = await db.coupon.findMany({
      where: { sellerId: seller.id },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: coupons,
    });
  } catch (error) {
    console.error('Seller coupons list error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new coupon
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
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    const seller = await db.seller.findUnique({
      where: { userId: user.id },
    });

    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller profile not found' },
        { status: 404 }
      );
    }

    if (!seller.isApproved) {
      return NextResponse.json(
        { success: false, error: 'Seller must be approved to create coupons' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      code,
      description,
      type,
      value,
      minPurchase,
      maxDiscount,
      maxUses,
      startDate,
      endDate,
      isActive,
    } = body;

    // Validate required fields
    if (!code || typeof code !== 'string' || !code.trim()) {
      return NextResponse.json(
        { success: false, error: 'Coupon code is required' },
        { status: 400 }
      );
    }

    const validTypes = ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'];
    if (!type || !validTypes.includes(type)) {
      return NextResponse.json(
        { success: false, error: 'Type must be PERCENTAGE, FIXED_AMOUNT, or FREE_SHIPPING' },
        { status: 400 }
      );
    }

    const couponValue = type === 'FREE_SHIPPING' ? 0 : parseFloat(String(value));
    if (type !== 'FREE_SHIPPING' && (!couponValue || couponValue <= 0)) {
      return NextResponse.json(
        { success: false, error: 'Value must be greater than 0' },
        { status: 400 }
      );
    }

    // Check if code is unique
    const existingCoupon = await db.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
    if (existingCoupon) {
      return NextResponse.json(
        { success: false, error: 'This coupon code already exists' },
        { status: 409 }
      );
    }

    // Validate dates
    if (!startDate || !endDate) {
      return NextResponse.json(
        { success: false, error: 'Start date and end date are required' },
        { status: 400 }
      );
    }

    const coupon = await db.coupon.create({
      data: {
        code: code.trim().toUpperCase(),
        description: description?.trim() || null,
        type,
        value: couponValue,
        minPurchase: minPurchase ? parseFloat(String(minPurchase)) : 0,
        maxDiscount: maxDiscount ? parseFloat(String(maxDiscount)) : null,
        maxUses: maxUses ? parseInt(String(maxUses), 10) : null,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        scope: 'SELLER',
        sellerId: seller.id,
      },
    });

    return NextResponse.json(
      { success: true, data: coupon },
      { status: 201 }
    );
  } catch (error) {
    console.error('Seller coupon create error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
