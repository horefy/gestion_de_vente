import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { notifyAdmins } from '@/lib/notifications';

export async function GET(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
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

    const products = await db.product.findMany({
      where: { sellerId: seller.id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { where: { isActive: true } },
        inventory: { select: { id: true, quantity: true, reserved: true, lowStockThreshold: true } },
        reviews: { select: { rating: true } },
        _count: { select: { orderItems: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: {
        seller,
        products,
      },
    });
  } catch (error) {
    console.error('Seller products error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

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
        { success: false, error: 'Forbidden - Seller role required' },
        { status: 403 }
      );
    }

    const seller = await db.seller.findUnique({ where: { userId: user.id } });
    if (!seller || !seller.isApproved) {
      return NextResponse.json(
        { success: false, error: 'Seller profile not found or not approved' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      name, description, shortDesc, price, comparePrice,
      categoryId, subCategoryId, brandId,
      images, tags, sku, isFeatured, isDigital,
      weight, dimensions, stock, lowStockThreshold,
    } = body;

    if (!name || !description || !price || !categoryId) {
      return NextResponse.json(
        { success: false, error: 'Name, description, price, and category are required' },
        { status: 400 }
      );
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
    const productSku = sku || `SKU-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const product = await db.product.create({
      data: {
        name,
        slug,
        description,
        shortDesc: shortDesc || null,
        sku: productSku,
        price: parseFloat(price),
        comparePrice: comparePrice ? parseFloat(comparePrice) : null,
        images: JSON.stringify(images || []),
        tags: JSON.stringify(tags || []),
        isFeatured: isFeatured || false,
        isDigital: isDigital || false,
        weight: weight ? parseFloat(weight) : null,
        dimensions: dimensions ? JSON.stringify(dimensions) : null,
        sellerId: seller.id,
        categoryId,
        subCategoryId: subCategoryId || null,
        brandId: brandId || null,
      },
    });

    await db.inventory.create({
      data: {
        productId: product.id,
        quantity: parseInt(String(stock || 0), 10) || 0,
        lowStockThreshold: parseInt(String(lowStockThreshold || 5), 10) || 5,
      },
    });

    // Notify admins about new product
    await notifyAdmins({
      title: 'Nouveau produit ajouté',
      message: `${seller.shopName} a ajouté un nouveau produit : "${name}"`,
      type: 'INFO',
      link: `/admin/products`,
    });

    const fullProduct = await db.product.findUnique({
      where: { id: product.id },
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
      data: fullProduct,
    }, { status: 201 });
  } catch (error) {
    console.error('Product create error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
