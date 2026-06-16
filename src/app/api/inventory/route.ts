import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// GET /api/inventory?productId=xxx — Get inventory for a product
export async function GET(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    if (productId) {
      const inventory = await db.inventory.findFirst({
        where: { productId },
      });
      return NextResponse.json({ success: true, data: inventory });
    }

    // If seller, return all their products' inventory
    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller) {
        return NextResponse.json({ success: false, error: 'Seller not found' }, { status: 404 });
      }
      const products = await db.product.findMany({
        where: { sellerId: seller.id },
        include: { inventory: true },
      });
      const inventories = products.map(p => ({
        productId: p.id,
        productName: p.name,
        inventory: p.inventory,
      }));
      return NextResponse.json({ success: true, data: inventories });
    }

    // Admin: return all inventory
    if (user.role === 'ADMIN') {
      const inventories = await db.inventory.findMany({
        include: { product: { select: { id: true, name: true } } },
      });
      return NextResponse.json({ success: true, data: inventories });
    }

    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
  } catch (error) {
    console.error('Inventory GET error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/inventory — Update inventory for a product
export async function PUT(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'SELLER' && user.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { productId, quantity, lowStockThreshold } = body;

    if (!productId) {
      return NextResponse.json({ success: false, error: 'productId is required' }, { status: 400 });
    }

    // Verify ownership for sellers
    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({ where: { userId: user.id } });
      if (!seller) {
        return NextResponse.json({ success: false, error: 'Seller not found' }, { status: 404 });
      }
      const product = await db.product.findUnique({ where: { id: productId } });
      if (!product || product.sellerId !== seller.id) {
        return NextResponse.json({ success: false, error: 'You can only update your own products' }, { status: 403 });
      }
    }

    // Find or create inventory record
    let inventory = await db.inventory.findFirst({ where: { productId } });

    const updateData: any = {};
    if (quantity !== undefined) updateData.quantity = parseInt(String(quantity), 10);
    if (lowStockThreshold !== undefined) updateData.lowStockThreshold = parseInt(String(lowStockThreshold), 10);

    if (inventory) {
      inventory = await db.inventory.update({
        where: { id: inventory.id },
        data: updateData,
      });
    } else {
      inventory = await db.inventory.create({
        data: {
          productId,
          quantity: quantity ? parseInt(String(quantity), 10) : 0,
          lowStockThreshold: lowStockThreshold ? parseInt(String(lowStockThreshold), 10) : 5,
        },
      });
    }

    return NextResponse.json({ success: true, data: inventory });
  } catch (error) {
    console.error('Inventory PUT error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
