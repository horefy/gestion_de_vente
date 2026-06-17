import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// GET /api/promotions/[id] - Get single promotion details
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const promotion = await db.promotion.findUnique({
      where: { id },
      include: {
        seller: { select: { id: true, shopName: true, shopSlug: true } },
        category: { select: { id: true, name: true, slug: true } },
        products: { select: { id: true, name: true, slug: true, price: true } },
      },
    });

    if (!promotion) {
      return NextResponse.json(
        { success: false, error: 'Promotion not found' },
        { status: 404 }
      );
    }

    // If promotion is not active, only the owner or admin can view it
    if (!promotion.isActive) {
      const user = await getAuthUserFromRequest(request);
      if (!user) {
        return NextResponse.json(
          { success: false, error: 'Promotion not found' },
          { status: 404 }
        );
      }

      if (user.role !== 'ADMIN') {
        const seller = await db.seller.findUnique({ where: { userId: user.id } });
        if (!seller || promotion.sellerId !== seller.id) {
          return NextResponse.json(
            { success: false, error: 'Promotion not found' },
            { status: 404 }
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: promotion,
    });
  } catch (error) {
    console.error('Promotion get error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT /api/promotions/[id] - Update a promotion
// Seller can only update their own, admin can update any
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
        { success: false, error: 'Forbidden - Seller or Admin role required' },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Find promotion and verify ownership
    const promotion = await db.promotion.findUnique({ where: { id } });
    if (!promotion) {
      return NextResponse.json(
        { success: false, error: 'Promotion not found' },
        { status: 404 }
      );
    }

    // Seller can only update their own promotions
    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller || promotion.sellerId !== seller.id) {
        return NextResponse.json(
          { success: false, error: 'You can only update your own promotions' },
          { status: 403 }
        );
      }
    }

    const body = await request.json();
    const updateData: any = {};

    // Build update data - only include fields that are provided
    if (body.name !== undefined) updateData.name = body.name;
    if (body.description !== undefined) updateData.description = body.description || null;
    if (body.type !== undefined) {
      const validTypes = ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'];
      if (!validTypes.includes(body.type)) {
        return NextResponse.json(
          { success: false, error: `Type must be one of: ${validTypes.join(', ')}` },
          { status: 400 }
        );
      }
      updateData.type = body.type;
    }
    if (body.value !== undefined) {
      const val = parseFloat(body.value);
      if (isNaN(val) || val < 0) {
        return NextResponse.json(
          { success: false, error: 'Value must be a non-negative number' },
          { status: 400 }
        );
      }
      if (updateData.type === 'PERCENTAGE' || (body.type === undefined && promotion.type === 'PERCENTAGE')) {
        if (val > 100) {
          return NextResponse.json(
            { success: false, error: 'Percentage value must be between 0 and 100' },
            { status: 400 }
          );
        }
      }
      updateData.value = val;
    }
    if (body.minPurchase !== undefined) {
      updateData.minPurchase = parseFloat(body.minPurchase) || 0;
    }
    if (body.maxDiscount !== undefined) {
      updateData.maxDiscount = body.maxDiscount ? parseFloat(body.maxDiscount) : null;
    }
    if (body.startDate !== undefined) {
      const start = new Date(body.startDate);
      if (isNaN(start.getTime())) {
        return NextResponse.json(
          { success: false, error: 'Invalid start date' },
          { status: 400 }
        );
      }
      updateData.startDate = start;
    }
    if (body.endDate !== undefined) {
      const end = new Date(body.endDate);
      if (isNaN(end.getTime())) {
        return NextResponse.json(
          { success: false, error: 'Invalid end date' },
          { status: 400 }
        );
      }
      updateData.endDate = end;
    }
    if (body.isActive !== undefined) {
      updateData.isActive = body.isActive;
    }
    if (body.isFlashDeal !== undefined) {
      updateData.isFlashDeal = body.isFlashDeal === true;
    }
    if (body.scope !== undefined) {
      const validScopes = ['GLOBAL', 'CATEGORY', 'PRODUCT', 'SELLER'];
      if (!validScopes.includes(body.scope)) {
        return NextResponse.json(
          { success: false, error: `Scope must be one of: ${validScopes.join(', ')}` },
          { status: 400 }
        );
      }
      updateData.scope = body.scope;
    }
    if (body.categoryId !== undefined) {
      if (body.categoryId) {
        const category = await db.category.findUnique({ where: { id: body.categoryId } });
        if (!category) {
          return NextResponse.json(
            { success: false, error: 'Category not found' },
            { status: 404 }
          );
        }
      }
      updateData.categoryId = body.categoryId || null;
    }

    // Validate end date > start date after update
    const finalStartDate = updateData.startDate || promotion.startDate;
    const finalEndDate = updateData.endDate || promotion.endDate;
    if (finalEndDate <= finalStartDate) {
      return NextResponse.json(
        { success: false, error: 'End date must be after start date' },
        { status: 400 }
      );
    }

    // Handle product connections
    if (body.productIds !== undefined) {
      // Validate products exist
      if (body.productIds && body.productIds.length > 0) {
        const products = await db.product.findMany({
          where: { id: { in: body.productIds } },
          select: { id: true },
        });
        if (products.length !== body.productIds.length) {
          return NextResponse.json(
            { success: false, error: 'One or more products not found' },
            { status: 404 }
          );
        }
      }

      // Disconnect all existing products, then connect new ones
      updateData.products = {
        set: body.productIds
          ? body.productIds.map((pid: string) => ({ id: pid }))
          : [],
      };
    }

    const updatedPromotion = await db.promotion.update({
      where: { id },
      data: updateData,
      include: {
        seller: { select: { id: true, shopName: true, shopSlug: true } },
        category: { select: { id: true, name: true, slug: true } },
        products: { select: { id: true, name: true, slug: true, price: true } },
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedPromotion,
    });
  } catch (error) {
    console.error('Promotion update error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/promotions/[id] - Delete a promotion
// Seller can only delete their own, admin can delete any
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
        { success: false, error: 'Forbidden - Seller or Admin role required' },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Find promotion and verify ownership
    const promotion = await db.promotion.findUnique({ where: { id } });
    if (!promotion) {
      return NextResponse.json(
        { success: false, error: 'Promotion not found' },
        { status: 404 }
      );
    }

    // Seller can only delete their own promotions
    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller || promotion.sellerId !== seller.id) {
        return NextResponse.json(
          { success: false, error: 'You can only delete your own promotions' },
          { status: 403 }
        );
      }
    }

    // Disconnect all products from the promotion before deleting
    // (required for many-to-many relation cleanup)
    await db.promotion.update({
      where: { id },
      data: { products: { set: [] } },
    });

    await db.promotion.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      data: { id, deleted: true },
    });
  } catch (error) {
    console.error('Promotion delete error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
