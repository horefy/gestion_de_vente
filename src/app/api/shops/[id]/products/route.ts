import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/shops/[id]/products - List products of a specific shop
// Supports: ?search=...&category=...&minPrice=...&maxPrice=...&sort=createdAt|price|rating|salesCount&order=asc|desc&page=1&limit=20
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sellerIdOrSlug } = await params;
    const { searchParams } = new URL(request.url);

    // Resolve seller by id or slug
    const seller = await db.seller.findFirst({
      where: {
        OR: [{ id: sellerIdOrSlug }, { shopSlug: sellerIdOrSlug }],
        isApproved: true,
        user: { isActive: true },
      },
      select: { id: true, shopName: true, shopLogo: true },
    });

    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Shop not found' },
        { status: 404 }
      );
    }

    const search = searchParams.get('search')?.trim() || '';
    const category = searchParams.get('category');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const sort = searchParams.get('sort') || 'createdAt';
    const order = searchParams.get('order') || 'desc';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')));

    const where: any = {
      sellerId: seller.id,
      isActive: true,
    };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
        { tags: { contains: search } },
        { sku: { contains: search } },
      ];
    }

    if (category) {
      where.category = { slug: category };
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }

    const orderBy: any = {};
    if (sort === 'price' || sort === 'name' || sort === 'createdAt' || sort === 'salesCount' || sort === 'rating') {
      orderBy[sort] = order === 'asc' ? 'asc' : 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      db.product.findMany({
        where,
        include: {
          seller: { select: { id: true, shopName: true, shopLogo: true, rating: true } },
          category: { select: { id: true, name: true, slug: true } },
          variants: { where: { isActive: true } },
          inventory: { select: { id: true, quantity: true, reserved: true } },
          reviews: { select: { rating: true } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      db.product.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        shop: {
          id: seller.id,
          shopName: seller.shopName,
          shopLogo: seller.shopLogo,
        },
        products,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Shop products error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
