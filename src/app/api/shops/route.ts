import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// ============================================
// GET /api/shops - Liste publique des boutiques
// ============================================
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim();
    const city = searchParams.get('city')?.trim();
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 100);

    // Construire la clause where
    const where: any = {
      isApproved: true,
    };

    if (search) {
      where.OR = [
        { shopName: { contains: search } },
        { shopDescription: { contains: search } },
        { shopCity: { contains: search } },
        { shopProvince: { contains: search } },
      ];
    }

    if (city) {
      where.shopCity = { contains: city };
    }

    const sellers = await db.seller.findMany({
      where,
      select: {
        id: true,
        shopName: true,
        shopSlug: true,
        shopDescription: true,
        shopLogo: true,
        shopBanner: true,
        shopCity: true,
        shopProvince: true,
        shopCountry: true,
        shopStreet: true,
        contactPhone: true,
        contactEmail: true,
        whatsappNumber: true,
        paymentPhone: true,
        rating: true,
        totalSales: true,
        createdAt: true,
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
      orderBy: [{ isFeatured: 'desc' }, { rating: 'desc' }, { totalSales: 'desc' }],
      take: limit,
    });

    return NextResponse.json({
      success: true,
      data: sellers.map((s) => ({
        ...s,
        productsCount: s._count.products,
        _count: undefined,
      })),
    });
  } catch (error) {
    console.error('Shops list error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
