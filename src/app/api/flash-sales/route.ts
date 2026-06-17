import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/flash-sales
// Public endpoint - returns active flash deal promotions (isFlashDeal=true)
// For each promotion, include the linked products with their seller info and computed discounted price.
// Sorted by endDate ascending (soonest ending first), limited to 4 results.
//
// Note: uses $queryRaw for the main promotion lookup so the endpoint works even
// in dev when the globally cached Prisma client has not yet been reloaded after
// `prisma generate` (the isFlashDeal column is part of the schema but the cached
// client may reject the typed `where: { isFlashDeal: true }` argument).

function computeDiscountedPrice(
  type: string,
  value: number,
  price: number
): number {
  switch (type) {
    case 'PERCENTAGE':
      return Math.round((price * (1 - value / 100)) * 100) / 100;
    case 'FIXED_AMOUNT':
      return Math.max(0, price - value);
    case 'FREE_SHIPPING':
    default:
      return price;
  }
}

function computeDiscountPercent(
  type: string,
  value: number,
  price: number
): number {
  if (type === 'PERCENTAGE') {
    return Math.min(99, Math.max(0, Math.round(value)));
  }
  if (type === 'FIXED_AMOUNT' && price > 0) {
    return Math.min(99, Math.max(0, Math.round((value / price) * 100)));
  }
  // FREE_SHIPPING — no price discount
  return 0;
}

interface FlashSaleRow {
  id: string;
  name: string;
  description: string | null;
  type: string;
  value: number;
  startDate: string | Date;
  endDate: string | Date;
}

export async function GET() {
  try {
    const now = new Date();

    // Raw query for promotions (bypasses the typed schema validation that may be stale)
    const promotions = await db.$queryRaw<FlashSaleRow[]>`
      SELECT id, name, description, type, value, startDate, endDate
      FROM promotions
      WHERE isFlashDeal = 1
        AND isActive = 1
        AND startDate <= ${now}
        AND endDate > ${now}
      ORDER BY endDate ASC
      LIMIT 4
    `;

    if (!promotions || promotions.length === 0) {
      return NextResponse.json({ success: true, data: [] });
    }

    // Fetch the products linked to each promotion via the implicit many-to-many
    // join table _ProductToPromotion (Prisma's default naming for the relation).
    // Column A = Product ID, Column B = Promotion ID (alphabetical ordering).
    const promotionIds = promotions.map((p) => p.id);
    const links = await db.$queryRaw<{ promotionId: string; productId: string }[]>`
      SELECT B as promotionId, A as productId
      FROM _ProductToPromotion
      WHERE B IN (${promotionIds.join(',')})
    `;

    const productIds = Array.from(new Set(links.map((l) => l.productId)));
    let products: any[] = [];
    if (productIds.length > 0) {
      // Use the typed client for products (no isFlashDeal dependency)
      products = await db.product.findMany({
        where: { id: { in: productIds }, isActive: true },
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          comparePrice: true,
          images: true,
          seller: {
            select: { shopName: true, shopSlug: true },
          },
        },
      });
    }

    const productsById = new Map(products.map((p) => [p.id, p]));
    const productsByPromotion = new Map<string, any[]>();
    for (const link of links) {
      const product = productsById.get(link.productId);
      if (!product) continue;
      const arr = productsByPromotion.get(link.promotionId) ?? [];
      arr.push(product);
      productsByPromotion.set(link.promotionId, arr);
    }

    const flashSales = promotions.map((promo) => {
      const endMs = new Date(promo.endDate).getTime();
      const nowMs = Date.now();
      const timeLeftSeconds = Math.max(0, Math.floor((endMs - nowMs) / 1000));
      const promoProducts = productsByPromotion.get(promo.id) ?? [];
      const referencePrice = promoProducts[0]?.price ?? 0;

      return {
        id: promo.id,
        name: promo.name,
        description: promo.description ?? null,
        type: promo.type,
        value: promo.value,
        startDate: new Date(promo.startDate).toISOString(),
        endDate: new Date(promo.endDate).toISOString(),
        timeLeftSeconds,
        discountPercent: computeDiscountPercent(promo.type, promo.value, referencePrice),
        products: promoProducts.map((p: any) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          price: p.price,
          comparePrice: p.comparePrice ?? null,
          images: p.images,
          discountedPrice: computeDiscountedPrice(promo.type, promo.value, p.price),
          seller: {
            shopName: p.seller.shopName,
            shopSlug: p.seller.shopSlug,
          },
        })),
      };
    });

    return NextResponse.json({ success: true, data: flashSales });
  } catch (error) {
    console.error('Flash sales error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
