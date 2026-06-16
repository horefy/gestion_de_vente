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

    // ============================================
    // SEARCH / FILTER / SORT PARAMS
    // ============================================
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim() || '';
    const categoryId = searchParams.get('categoryId') || '';
    const dateFrom = searchParams.get('dateFrom') || '';
    const dateTo = searchParams.get('dateTo') || '';
    const stockFilter = searchParams.get('stockFilter') || ''; // in_stock | low_stock | out_of_stock
    const minPrice = searchParams.get('minPrice') || '';
    const maxPrice = searchParams.get('maxPrice') || '';
    const isActive = searchParams.get('isActive'); // 'true' | 'false'
    const sort = searchParams.get('sort') || 'createdAt'; // createdAt | price | name | stock | salesCount
    const order = searchParams.get('order') || 'desc'; // asc | desc

    const where: any = { sellerId: seller.id };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
        { tags: { contains: search } },
        { sku: { contains: search } },
      ];
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) {
        // Include the entire end day
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }

    if (isActive === 'true') where.isActive = true;
    if (isActive === 'false') where.isActive = false;

    // Stock filtering needs the related inventory - we'll filter in JS after fetch
    // since SQLite doesn't easily filter on related aggregation in where clause.
    let stockFilterFn: ((p: any) => boolean) | null = null;
    if (stockFilter === 'in_stock') {
      stockFilterFn = (p) => (p.inventory?.[0]?.quantity ?? 0) > 5;
    } else if (stockFilter === 'low_stock') {
      stockFilterFn = (p) => {
        const qty = p.inventory?.[0]?.quantity ?? 0;
        const threshold = p.inventory?.[0]?.lowStockThreshold ?? 5;
        return qty > 0 && qty <= threshold;
      };
    } else if (stockFilter === 'out_of_stock') {
      stockFilterFn = (p) => (p.inventory?.[0]?.quantity ?? 0) === 0;
    }

    // Sort mapping
    const orderBy: any = {};
    if (sort === 'price' || sort === 'name' || sort === 'createdAt' || sort === 'salesCount' || sort === 'rating') {
      orderBy[sort] = order === 'asc' ? 'asc' : 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }
    // Note: stock-based sorting falls back to fetching all and sorting in JS

    const productsRaw = await db.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { where: { isActive: true } },
        inventory: { select: { id: true, quantity: true, reserved: true, lowStockThreshold: true } },
        reviews: { select: { rating: true } },
        _count: { select: { orderItems: true } },
      },
      orderBy,
    });

    // Apply stock filter and sort in JS if needed
    let products = stockFilterFn ? productsRaw.filter(stockFilterFn) : productsRaw;
    if (sort === 'stock') {
      products = [...products].sort((a, b) => {
        const aStock = a.inventory?.[0]?.quantity ?? 0;
        const bStock = b.inventory?.[0]?.quantity ?? 0;
        return order === 'asc' ? aStock - bStock : bStock - aStock;
      });
    }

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
