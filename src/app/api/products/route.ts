import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    // Normalize "best-sellers" alias to salesCount sort
    const rawSort = searchParams.get('sort') || 'createdAt';
    const sort = rawSort === 'best-sellers' ? 'salesCount' : rawSort;
    const order = searchParams.get('order') || 'desc';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');

    // Allow admins/sellers to see inactive products via includeInactive param
    const includeInactive = searchParams.get('includeInactive') === 'true';
    const user = await getAuthUserFromRequest(request);
    const canSeeInactive = includeInactive && user && (user.role === 'ADMIN' || user.role === 'SELLER');

    // Optional: filter by a specific set of product IDs (used by "recently viewed" sections)
    const idsParam = searchParams.get('ids');
    const requestedIds = idsParam
      ? idsParam.split(',').map((s) => s.trim()).filter(Boolean)
      : null;

    const where: any = canSeeInactive ? {} : { isActive: true };

    if (requestedIds && requestedIds.length > 0) {
      where.id = { in: requestedIds };
    }

    if (category) {
      where.category = { slug: category };
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
        { tags: { contains: search } },
      ];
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
          subCategory: { select: { id: true, name: true, slug: true } },
          brand: { select: { id: true, name: true, slug: true } },
          variants: { where: { isActive: true } },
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
    console.error('Products list error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
