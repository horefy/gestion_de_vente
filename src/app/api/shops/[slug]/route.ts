import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// ============================================
// GET /api/shops/[slug] - Détail public d'une boutique
// ============================================
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const seller = await db.seller.findUnique({
      where: { shopSlug: slug },
      select: {
        id: true,
        shopName: true,
        shopSlug: true,
        shopDescription: true,
        shopLogo: true,
        shopBanner: true,
        shopStreet: true,
        shopCity: true,
        shopProvince: true,
        shopZipCode: true,
        shopCountry: true,
        contactPhone: true,
        contactEmail: true,
        whatsappNumber: true,
        paymentPhone: true,
        rating: true,
        totalSales: true,
        isApproved: true,
        isFeatured: true,
        createdAt: true,
        deliveryPriceCity: true,
        deliveryPriceProvince: true,
        freeDeliveryThreshold: true,
        user: {
          select: { name: true },
        },
      },
    });

    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Boutique introuvable' },
        { status: 404 }
      );
    }

    // Récupérer les produits actifs de la boutique
    const products = await db.product.findMany({
      where: {
        sellerId: seller.id,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        comparePrice: true,
        images: true,
        rating: true,
        reviewCount: true,
        isFeatured: true,
        category: { select: { id: true, name: true, slug: true } },
        inventory: { select: { quantity: true } },
      },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });

    // Statistiques boutique
    const stats = {
      productsCount: products.length,
      featuredCount: products.filter((p) => p.isFeatured).length,
      inStockCount: products.filter((p) =>
        p.inventory.some((i) => i.quantity > 0)
      ).length,
    };

    return NextResponse.json({
      success: true,
      data: {
        ...seller,
        ownerName: seller.user?.name,
        user: undefined,
        products,
        stats,
      },
    });
  } catch (error) {
    console.error('Shop detail error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
