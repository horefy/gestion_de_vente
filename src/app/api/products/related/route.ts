import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/products/related?productId=xxx&limit=8
// Public endpoint - returns related products (same category, different product)
// Sorted by: isFeatured DESC, salesCount DESC, rating DESC
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');
    const limit = Math.min(parseInt(searchParams.get('limit') || '8', 10), 24);

    if (!productId) {
      return NextResponse.json(
        { success: false, error: 'productId is required' },
        { status: 400 }
      );
    }

    // Find the source product to get its category
    const source = await db.product.findUnique({
      where: { id: productId },
      select: { id: true, categoryId: true },
    });

    if (!source) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    // Fetch related products: same category, different id, active
    const products = await db.product.findMany({
      where: {
        categoryId: source.categoryId,
        id: { not: source.id },
        isActive: true,
      },
      include: {
        seller: {
          select: { shopName: true, shopSlug: true, shopLogo: true },
        },
        inventory: {
          select: { quantity: true },
        },
      },
      // Fetch a wider pool so we can re-sort in JS with isFeatured priority
      orderBy: [{ salesCount: 'desc' }, { rating: 'desc' }],
      take: limit * 3,
    });

    // Sort in JS: isFeatured DESC, then salesCount DESC, then rating DESC
    const sorted = products
      .map((p) => {
        const stock = p.inventory?.reduce(
          (sum, inv) => sum + (inv.quantity || 0),
          0
        ) ?? 0;
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          price: p.price,
          comparePrice: p.comparePrice ?? null,
          images: p.images,
          isFeatured: p.isFeatured,
          salesCount: p.salesCount,
          rating: p.rating,
          reviewCount: p.reviewCount,
          stock,
          seller: {
            shopName: p.seller.shopName,
            shopSlug: p.seller.shopSlug,
          },
        };
      })
      .sort((a, b) => {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        if (a.salesCount !== b.salesCount) return b.salesCount - a.salesCount;
        return b.rating - a.rating;
      })
      .slice(0, limit);

    return NextResponse.json({ success: true, data: sorted });
  } catch (error) {
    console.error('Related products error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
