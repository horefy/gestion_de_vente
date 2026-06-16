import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sellerId, city, province, cartTotal } = body;

    if (!sellerId) {
      return NextResponse.json(
        { success: false, error: 'Seller ID is required' },
        { status: 400 }
      );
    }

    const seller = await db.seller.findUnique({
      where: { id: sellerId },
      select: {
        shopCity: true,
        shopProvince: true,
        deliveryPriceCity: true,
        deliveryPriceProvince: true,
        freeDeliveryThreshold: true,
      },
    });

    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller not found' },
        { status: 404 }
      );
    }

    const threshold = seller.freeDeliveryThreshold || 250000;

    // Free delivery if cart total meets threshold
    if (cartTotal && cartTotal >= threshold) {
      return NextResponse.json({
        success: true,
        data: {
          shippingCost: 0,
          deliveryMode: 'FREE',
          freeDeliveryThreshold: threshold,
          message: `Livraison gratuite dès ${new Intl.NumberFormat('fr-FR').format(threshold)} Ar`,
        },
      });
    }

    // Determine delivery mode based on buyer city vs shop city
    let deliveryMode: 'VILLE' | 'PROVINCE' = 'PROVINCE';
    let shippingCost = seller.deliveryPriceProvince || 30000;

    if (city && seller.shopCity) {
      const buyerCity = city.toLowerCase().trim();
      const shopCity = seller.shopCity.toLowerCase().trim();

      if (buyerCity === shopCity) {
        deliveryMode = 'VILLE';
        shippingCost = seller.deliveryPriceCity || 15000;
      } else {
        // Check if in same province
        if (province && seller.shopProvince) {
          const buyerProvince = province.toLowerCase().trim();
          const shopProvince = seller.shopProvince.toLowerCase().trim();
          if (buyerProvince === shopProvince) {
            // Same province but different city - still province rate
            deliveryMode = 'PROVINCE';
            shippingCost = seller.deliveryPriceProvince || 30000;
          }
        }
      }
    } else {
      // No shop city defined, default to province pricing
      deliveryMode = 'PROVINCE';
      shippingCost = seller.deliveryPriceProvince || 30000;
    }

    return NextResponse.json({
      success: true,
      data: {
        shippingCost,
        deliveryMode,
        freeDeliveryThreshold: threshold,
        message: deliveryMode === 'VILLE'
          ? `Livraison en ville: ${new Intl.NumberFormat('fr-FR').format(shippingCost)} Ar`
          : `Livraison en province: ${new Intl.NumberFormat('fr-FR').format(shippingCost)} Ar`,
      },
    });
  } catch (error) {
    console.error('Delivery calculate error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
