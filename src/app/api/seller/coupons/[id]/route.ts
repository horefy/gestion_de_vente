import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// PUT - Update coupon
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

    if (user.role !== 'SELLER' && user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Find coupon and verify ownership
    const coupon = await db.coupon.findUnique({ where: { id } });
    if (!coupon) {
      return NextResponse.json(
        { success: false, error: 'Coupon not found' },
        { status: 404 }
      );
    }

    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller || coupon.sellerId !== seller.id) {
        return NextResponse.json(
          { success: false, error: 'You can only edit your own coupons' },
          { status: 403 }
        );
      }
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    // Can update these fields
    if (body.description !== undefined) updateData.description = body.description?.trim() || null;
    if (body.type !== undefined) {
      const validTypes = ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'];
      if (!validTypes.includes(body.type)) {
        return NextResponse.json(
          { success: false, error: 'Invalid coupon type' },
          { status: 400 }
        );
      }
      updateData.type = body.type;
    }
    if (body.value !== undefined) {
      const val = body.type === 'FREE_SHIPPING' || (body.type === undefined && coupon.type === 'FREE_SHIPPING') ? 0 : parseFloat(String(body.value));
      if ((body.type === 'FREE_SHIPPING' || (body.type === undefined && coupon.type === 'FREE_SHIPPING'))) {
        updateData.value = 0;
      } else {
        if (!val || val <= 0) {
          return NextResponse.json(
            { success: false, error: 'Value must be greater than 0' },
            { status: 400 }
          );
        }
        updateData.value = val;
      }
    }
    if (body.minPurchase !== undefined) updateData.minPurchase = parseFloat(String(body.minPurchase)) || 0;
    if (body.maxDiscount !== undefined) updateData.maxDiscount = body.maxDiscount ? parseFloat(String(body.maxDiscount)) : null;
    if (body.maxUses !== undefined) updateData.maxUses = body.maxUses ? parseInt(String(body.maxUses), 10) : null;
    if (body.startDate !== undefined) updateData.startDate = new Date(body.startDate);
    if (body.endDate !== undefined) updateData.endDate = new Date(body.endDate);
    if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);

    const updatedCoupon = await db.coupon.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      data: updatedCoupon,
    });
  } catch (error) {
    console.error('Seller coupon update error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete coupon (only if never used, otherwise deactivate)
export async function DELETE(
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

    if (user.role !== 'SELLER' && user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    const { id } = await params;

    const coupon = await db.coupon.findUnique({ where: { id } });
    if (!coupon) {
      return NextResponse.json(
        { success: false, error: 'Coupon not found' },
        { status: 404 }
      );
    }

    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller || coupon.sellerId !== seller.id) {
        return NextResponse.json(
          { success: false, error: 'You can only delete your own coupons' },
          { status: 403 }
        );
      }
    }

    if (coupon.usedCount === 0) {
      // Never used - safe to delete
      await db.coupon.delete({ where: { id } });
      return NextResponse.json({
        success: true,
        data: { deleted: true, deactivated: false },
      });
    } else {
      // Already used - just deactivate
      await db.coupon.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        success: true,
        data: { deleted: false, deactivated: true, message: 'Coupon has been used and cannot be deleted. It has been deactivated instead.' },
      });
    }
  } catch (error) {
    console.error('Seller coupon delete error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
