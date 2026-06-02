import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const products = await db.product.findMany({
      where: { isActive: true, isFeatured: true },
      include: {
        seller: { select: { id: true, shopName: true, shopLogo: true, rating: true } },
        category: { select: { id: true, name: true, slug: true } },
        variants: { where: { isActive: true } },
        reviews: { select: { rating: true } },
      },
      orderBy: { salesCount: 'desc' },
      take: 12,
    });

    return NextResponse.json({
      success: true,
      data: products,
    });
  } catch (error) {
    console.error('Featured products error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
