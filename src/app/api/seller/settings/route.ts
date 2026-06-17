import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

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
        contactPhone: seller.contactPhone,
        contactEmail: seller.contactEmail,
        whatsappNumber: seller.whatsappNumber,
        paymentPhone: seller.paymentPhone,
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
      shopStreet,
      shopCity,
      shopProvince,
      shopZipCode,
      shopCountry,
      deliveryPriceCity,
      deliveryPriceProvince,
      freeDeliveryThreshold,
      shopDescription,
      contactPhone,
      contactEmail,
      whatsappNumber,
      paymentPhone,
    } = body;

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

    const updatedSeller = await db.seller.update({
      where: { id: seller.id },
      data: {
        ...(shopStreet !== undefined && { shopStreet }),
        ...(shopCity !== undefined && { shopCity }),
        ...(shopProvince !== undefined && { shopProvince }),
        ...(shopZipCode !== undefined && { shopZipCode }),
        ...(shopCountry !== undefined && { shopCountry }),
        ...(deliveryPriceCity !== undefined && { deliveryPriceCity: parseFloat(deliveryPriceCity) }),
        ...(deliveryPriceProvince !== undefined && { deliveryPriceProvince: parseFloat(deliveryPriceProvince) }),
        ...(freeDeliveryThreshold !== undefined && { freeDeliveryThreshold: parseFloat(freeDeliveryThreshold) }),
        ...(shopDescription !== undefined && { shopDescription }),
        ...(contactPhone !== undefined && { contactPhone: contactPhone.trim() || null }),
        ...(contactEmail !== undefined && { contactEmail: contactEmail.trim() || null }),
        ...(whatsappNumber !== undefined && { whatsappNumber: whatsappNumber.trim() || null }),
        ...(paymentPhone !== undefined && { paymentPhone: paymentPhone.trim() || null }),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: updatedSeller.id,
        shopName: updatedSeller.shopName,
        shopDescription: updatedSeller.shopDescription,
        shopLogo: updatedSeller.shopLogo,
        shopStreet: updatedSeller.shopStreet,
        shopCity: updatedSeller.shopCity,
        shopProvince: updatedSeller.shopProvince,
        shopZipCode: updatedSeller.shopZipCode,
        shopCountry: updatedSeller.shopCountry,
        deliveryPriceCity: updatedSeller.deliveryPriceCity,
        deliveryPriceProvince: updatedSeller.deliveryPriceProvince,
        freeDeliveryThreshold: updatedSeller.freeDeliveryThreshold,
        contactPhone: updatedSeller.contactPhone,
        contactEmail: updatedSeller.contactEmail,
        whatsappNumber: updatedSeller.whatsappNumber,
        paymentPhone: updatedSeller.paymentPhone,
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
