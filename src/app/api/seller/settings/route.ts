import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// Simple slugify: lowercase, remove accents, replace non-alphanumeric with hyphens
function slugify(text: string): string {
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function GET(request: Request) {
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
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    const seller = await db.seller.findUnique({ where: { userId: user.id } });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller profile not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: seller.id,
        shopName: seller.shopName,
        shopDescription: seller.shopDescription,
        shopLogo: seller.shopLogo,
        shopBanner: seller.shopBanner,
        shopStreet: seller.shopStreet,
        shopCity: seller.shopCity,
        shopProvince: seller.shopProvince,
        shopZipCode: seller.shopZipCode,
        shopCountry: seller.shopCountry,
        deliveryPriceCity: seller.deliveryPriceCity,
        deliveryPriceProvince: seller.deliveryPriceProvince,
        freeDeliveryThreshold: seller.freeDeliveryThreshold,
      },
    });
  } catch (error) {
    console.error('Seller settings GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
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
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    const seller = await db.seller.findUnique({ where: { userId: user.id } });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller profile not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      shopName,
      shopStreet,
      shopCity,
      shopProvince,
      shopZipCode,
      shopCountry,
      deliveryPriceCity,
      deliveryPriceProvince,
      freeDeliveryThreshold,
      shopDescription,
      shopLogo,
      shopBanner,
    } = body;

    // Validate shop name
    if (shopName !== undefined) {
      const trimmed = String(shopName).trim();
      if (trimmed.length < 2) {
        return NextResponse.json(
          { success: false, error: 'Shop name must be at least 2 characters' },
          { status: 400 }
        );
      }
      // Check uniqueness (exclude current seller)
      const existing = await db.seller.findUnique({ where: { shopSlug: slugify(trimmed) } });
      if (existing && existing.id !== seller.id) {
        return NextResponse.json(
          { success: false, error: 'This shop name is already taken' },
          { status: 409 }
        );
      }
    }

    // Validate delivery prices
    if (deliveryPriceCity !== undefined && deliveryPriceCity < 0) {
      return NextResponse.json(
        { success: false, error: 'Delivery price (city) must be positive' },
        { status: 400 }
      );
    }
    if (deliveryPriceProvince !== undefined && deliveryPriceProvince < 0) {
      return NextResponse.json(
        { success: false, error: 'Delivery price (province) must be positive' },
        { status: 400 }
      );
    }
    if (freeDeliveryThreshold !== undefined && freeDeliveryThreshold < 0) {
      return NextResponse.json(
        { success: false, error: 'Free delivery threshold must be positive' },
        { status: 400 }
      );
    }

    // Build update data; also update shopSlug when shopName changes
    const updateData: Record<string, unknown> = {};
    if (shopName !== undefined) {
      const trimmed = String(shopName).trim();
      updateData.shopName = trimmed;
      updateData.shopSlug = slugify(trimmed) + '-' + seller.id.slice(-6);
    }
    if (shopStreet !== undefined) updateData.shopStreet = shopStreet;
    if (shopCity !== undefined) updateData.shopCity = shopCity;
    if (shopProvince !== undefined) updateData.shopProvince = shopProvince;
    if (shopZipCode !== undefined) updateData.shopZipCode = shopZipCode;
    if (shopCountry !== undefined) updateData.shopCountry = shopCountry;
    if (deliveryPriceCity !== undefined) updateData.deliveryPriceCity = parseFloat(deliveryPriceCity);
    if (deliveryPriceProvince !== undefined) updateData.deliveryPriceProvince = parseFloat(deliveryPriceProvince);
    if (freeDeliveryThreshold !== undefined) updateData.freeDeliveryThreshold = parseFloat(freeDeliveryThreshold);
    if (shopDescription !== undefined) updateData.shopDescription = shopDescription;
    if (shopLogo !== undefined) updateData.shopLogo = shopLogo;
    if (shopBanner !== undefined) updateData.shopBanner = shopBanner;

    const updatedSeller = await db.seller.update({
      where: { id: seller.id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: updatedSeller.id,
        shopName: updatedSeller.shopName,
        shopDescription: updatedSeller.shopDescription,
        shopLogo: updatedSeller.shopLogo,
        shopBanner: updatedSeller.shopBanner,
        shopStreet: updatedSeller.shopStreet,
        shopCity: updatedSeller.shopCity,
        shopProvince: updatedSeller.shopProvince,
        shopZipCode: updatedSeller.shopZipCode,
        shopCountry: updatedSeller.shopCountry,
        deliveryPriceCity: updatedSeller.deliveryPriceCity,
        deliveryPriceProvince: updatedSeller.deliveryPriceProvince,
        freeDeliveryThreshold: updatedSeller.freeDeliveryThreshold,
      },
    });
  } catch (error) {
    console.error('Seller settings PUT error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
