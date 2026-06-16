import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function PUT(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { cartItemId, quantity } = body;

    if (!cartItemId || quantity === undefined) {
      return NextResponse.json(
        { success: false, error: 'Cart item ID and quantity are required' },
        { status: 400 }
      );
    }

    if (quantity < 1) {
      // Remove item if quantity is 0 or less
      await db.cartItem.delete({ where: { id: cartItemId } });
      return NextResponse.json({
        success: true,
        data: { message: 'Item removed from cart' },
      });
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

    await db.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
    });

    const updatedCart = await db.cart.findUnique({
      where: { id: cartItem.cartId },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, slug: true, price: true, images: true } },
            variant: { select: { id: true, name: true, price: true, images: true, attributes: true } },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedCart,
    });
  } catch (error) {
    console.error('Cart update error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
