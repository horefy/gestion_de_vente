import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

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

    // Find product and verify ownership
    const product = await db.product.findUnique({ where: { id } });
    if (!product) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller || product.sellerId !== seller.id) {
        return NextResponse.json(
          { success: false, error: 'You can only edit your own products' },
          { status: 403 }
        );
      }
    }

    const body = await request.json();
    const updateData: any = {};

    if (body.name !== undefined) {
      updateData.name = body.name;
      updateData.slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
    }
    if (body.description !== undefined) updateData.description = body.description;
    if (body.shortDesc !== undefined) updateData.shortDesc = body.shortDesc;
    if (body.price !== undefined) updateData.price = parseFloat(body.price);
    if (body.comparePrice !== undefined) updateData.comparePrice = body.comparePrice ? parseFloat(body.comparePrice) : null;
    if (body.images !== undefined) updateData.images = JSON.stringify(body.images);
    if (body.tags !== undefined) updateData.tags = JSON.stringify(body.tags);
    if (body.isActive !== undefined) updateData.isActive = body.isActive;
    if (body.isFeatured !== undefined) updateData.isFeatured = body.isFeatured;
    if (body.isDigital !== undefined) updateData.isDigital = body.isDigital;
    if (body.weight !== undefined) updateData.weight = body.weight ? parseFloat(body.weight) : null;
    if (body.dimensions !== undefined) updateData.dimensions = body.dimensions ? JSON.stringify(body.dimensions) : null;
    if (body.categoryId !== undefined) updateData.categoryId = body.categoryId;
    if (body.subCategoryId !== undefined) updateData.subCategoryId = body.subCategoryId || null;
    if (body.brandId !== undefined) updateData.brandId = body.brandId || null;
    if (body.metaTitle !== undefined) updateData.metaTitle = body.metaTitle;
    if (body.metaDesc !== undefined) updateData.metaDesc = body.metaDesc;

    // Handle stock/inventory update
    if (body.stock !== undefined || body.lowStockThreshold !== undefined) {
      const existingInventory = await db.inventory.findFirst({ where: { productId: id } });
      const invData: any = {};
      if (body.stock !== undefined) invData.quantity = parseInt(String(body.stock), 10) || 0;
      if (body.lowStockThreshold !== undefined) invData.lowStockThreshold = parseInt(String(body.lowStockThreshold), 10) || 5;

      if (existingInventory) {
        await db.inventory.update({ where: { id: existingInventory.id }, data: invData });
      } else {
        await db.inventory.create({
          data: {
            productId: id,
            quantity: parseInt(String(body.stock || 0), 10) || 0,
            lowStockThreshold: parseInt(String(body.lowStockThreshold || 5), 10) || 5,
          },
        });
      }
    }

    const updatedProduct = await db.product.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
        subCategory: true,
        brand: true,
        variants: true,
        inventory: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedProduct,
    });
  } catch (error) {
    console.error('Product update error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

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

    const product = await db.product.findUnique({
      where: { id },
      include: { seller: true },
    });
    if (!product) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    if (user.role === 'SELLER') {
      if (product.seller.userId !== user.id) {
        return NextResponse.json(
          { success: false, error: 'You can only delete your own products' },
          { status: 403 }
        );
      }
    }

    await db.product.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Product delete error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
