import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden - Admin only' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { approved } = body;

    if (approved === undefined) {
      return NextResponse.json(
        { success: false, error: 'Approved status is required' },
        { status: 400 }
      );
    }

    const seller = await db.seller.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Seller not found' },
        { status: 404 }
      );
    }

    const updatedSeller = await db.seller.update({
      where: { id },
      data: { isApproved: approved },
    });

    // If rejected, revert user role to CLIENT
    if (!approved) {
      await db.user.update({
        where: { id: seller.userId },
        data: { role: 'CLIENT' },
      });
    }

    // Notify the seller
    await db.notification.create({
      data: {
        userId: seller.userId,
        title: approved ? 'Seller Account Approved' : 'Seller Account Rejected',
        message: approved
          ? `Your shop "${seller.shopName}" has been approved! You can now start selling.`
          : `Your shop "${seller.shopName}" application has been rejected.`,
        type: approved ? 'SUCCESS' : 'WARNING',
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedSeller,
    });
  } catch (error) {
    console.error('Seller approve error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
