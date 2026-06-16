import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if already has a seller profile
    const existingSeller = await db.seller.findUnique({ where: { userId: user.id } });
    if (existingSeller) {
      return NextResponse.json(
        { success: false, error: 'Already registered as seller' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { shopName, shopDescription } = body;

    if (!shopName) {
      return NextResponse.json(
        { success: false, error: 'Shop name is required' },
        { status: 400 }
      );
    }

    // Generate slug
    const shopSlug = shopName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    // Check if slug already exists
    const existingSlug = await db.seller.findUnique({ where: { shopSlug } });
    if (existingSlug) {
      return NextResponse.json(
        { success: false, error: 'Shop name already taken' },
        { status: 400 }
      );
    }

    // Create seller profile
    const seller = await db.seller.create({
      data: {
        userId: user.id,
        shopName,
        shopSlug,
        shopDescription: shopDescription || null,
        isApproved: false,
      },
    });

    // Update user role to SELLER
    await db.user.update({
      where: { id: user.id },
      data: { role: 'SELLER' },
    });

    // Create notification for admin
    const admins = await db.user.findMany({ where: { role: 'ADMIN' } });
    for (const admin of admins) {
      await db.notification.create({
        data: {
          userId: admin.id,
          title: 'New Seller Registration',
          message: `${user.name} has registered as a seller: ${shopName}`,
          type: 'INFO',
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: seller,
    }, { status: 201 });
  } catch (error) {
    console.error('Seller register error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
