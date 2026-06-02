import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function DELETE(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Try to get cartItemId from body first, then from query params
    let cartItemId: string | null = null;
    try {
      const body = await request.json();
      cartItemId = body.cartItemId;
    } catch {
      // Body parsing failed, try query params
    }

    if (!cartItemId) {
      const { searchParams } = new URL(request.url);
      cartItemId = searchParams.get('cartItemId');
    }

    if (!cartItemId) {
      return NextResponse.json(
        { success: false, error: 'Cart item ID is required' },
        { status: 400 }
      );
    }

    // Verify cart item belongs to user
    const cartItem = await db.cartItem.findUnique({
      where: { id: cartItemId },
      include: { cart: true },
    });

    if (!cartItem || cartItem.cart.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Cart item not found' },
        { status: 404 }
      );
    }

    await db.cartItem.delete({ where: { id: cartItemId } });

    return NextResponse.json({
      success: true,
      data: { message: 'Item removed from cart' },
    });
  } catch (error) {
    console.error('Cart remove error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
