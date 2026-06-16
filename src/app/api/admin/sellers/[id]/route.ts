import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// PATCH /api/admin/sellers/[id] - Update a seller (admin only)
// Body: { isActive?: boolean, isApproved?: boolean, isFeatured?: boolean,
//         shopName?, shopDescription?, commission?, shopLogo?, shopBanner?,
//         shopStreet?, shopCity?, shopProvince?, shopZipCode?, shopCountry?,
//         deliveryPriceCity?, deliveryPriceProvince?, freeDeliveryThreshold? }
// isActive toggles the underlying USER's isActive flag (deactivates login).
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const adminUser = await getAuthUserFromRequest(request);
    if (!adminUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    if (adminUser.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden - Admin only' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    // Find seller
    const seller = await db.seller.findUnique({ where: { id }, include: { user: true } });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller not found' },
        { status: 404 }
      );
    }

    // Prevent self-deactivation
    if (typeof body.isActive === 'boolean' && seller.userId === adminUser.id) {
      return NextResponse.json(
        { success: false, error: 'You cannot deactivate your own seller account' },
        { status: 400 }
      );
    }

    const sellerUpdate: Record<string, unknown> = {};

    if (typeof body.isApproved === 'boolean') sellerUpdate.isApproved = body.isApproved;
    if (typeof body.isFeatured === 'boolean') sellerUpdate.isFeatured = body.isFeatured;
    if (typeof body.shopName === 'string' && body.shopName.trim()) sellerUpdate.shopName = body.shopName.trim();
    if (typeof body.shopDescription === 'string') sellerUpdate.shopDescription = body.shopDescription || null;
    if (typeof body.shopLogo === 'string') sellerUpdate.shopLogo = body.shopLogo || null;
    if (typeof body.shopBanner === 'string') sellerUpdate.shopBanner = body.shopBanner || null;
    if (typeof body.shopStreet === 'string') sellerUpdate.shopStreet = body.shopStreet || null;
    if (typeof body.shopCity === 'string') sellerUpdate.shopCity = body.shopCity || null;
    if (typeof body.shopProvince === 'string') sellerUpdate.shopProvince = body.shopProvince || null;
    if (typeof body.shopZipCode === 'string') sellerUpdate.shopZipCode = body.shopZipCode || null;
    if (typeof body.shopCountry === 'string') sellerUpdate.shopCountry = body.shopCountry;

    if (typeof body.commission === 'number') {
      if (body.commission < 0 || body.commission > 100) {
        return NextResponse.json(
          { success: false, error: 'Commission must be between 0 and 100' },
          { status: 400 }
        );
      }
      sellerUpdate.commission = body.commission;
    }

    if (typeof body.deliveryPriceCity === 'number') sellerUpdate.deliveryPriceCity = body.deliveryPriceCity;
    if (typeof body.deliveryPriceProvince === 'number') sellerUpdate.deliveryPriceProvince = body.deliveryPriceProvince;
    if (typeof body.freeDeliveryThreshold === 'number') sellerUpdate.freeDeliveryThreshold = body.freeDeliveryThreshold;

    // Apply seller updates
    if (Object.keys(sellerUpdate).length > 0) {
      await db.seller.update({ where: { id }, data: sellerUpdate });
    }

    // Toggle user active status (deactivates the seller's login)
    if (typeof body.isActive === 'boolean') {
      await db.user.update({
        where: { id: seller.userId },
        data: { isActive: body.isActive },
      });
      if (body.isActive === false) {
        // Kill all their sessions
        await db.session.deleteMany({ where: { userId: seller.userId } });
      }
    }

    const refreshed = await db.seller.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, image: true, isActive: true, phone: true } },
        _count: { select: { products: true } },
      },
    });

    return NextResponse.json({ success: true, data: refreshed });
  } catch (error) {
    console.error('Admin seller PATCH error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/sellers/[id] - Delete a seller profile (admin only)
// This deletes the Seller row but keeps the underlying User (the user can
// still log in as a CLIENT). Their products are also deleted (cascade).
// Pass ?deleteUser=true to also delete the underlying User account.
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const adminUser = await getAuthUserFromRequest(request);
    if (!adminUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    if (adminUser.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden - Admin only' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const deleteUserToo = searchParams.get('deleteUser') === 'true';

    const seller = await db.seller.findUnique({ where: { id }, include: { user: true } });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller not found' },
        { status: 404 }
      );
    }

    // Prevent self-deletion
    if (seller.userId === adminUser.id) {
      return NextResponse.json(
        { success: false, error: 'You cannot delete your own seller account' },
        { status: 400 }
      );
    }

    // Delete the seller (cascades products, promotions, coupons, reviews)
    await db.seller.delete({ where: { id } });

    if (deleteUserToo) {
      // Also delete the user account entirely
      await db.user.delete({ where: { id: seller.userId } });
    } else {
      // Otherwise downgrade the user to CLIENT role so they can still log in
      await db.user.update({
        where: { id: seller.userId },
        data: { role: 'CLIENT' },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        message: deleteUserToo
          ? `Seller ${seller.shopName} and user ${seller.user.email} deleted`
          : `Seller ${seller.shopName} deleted (user kept as CLIENT)`,
      },
    });
  } catch (error) {
    console.error('Admin seller DELETE error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
