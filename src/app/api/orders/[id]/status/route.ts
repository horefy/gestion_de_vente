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

    if (user.role !== 'ADMIN' && user.role !== 'SELLER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    const validStatuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'];
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid status' },
        { status: 400 }
      );
    }

    const order = await db.order.findUnique({ where: { id } });
    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    const updateData: any = { status };
    if (status === 'DELIVERED') {
      updateData.deliveredAt = new Date();
    }
    if (status === 'CANCELLED') {
      updateData.cancelledAt = new Date();
    }

    const updatedOrder = await db.order.update({
      where: { id },
      data: updateData,
    });

    // Create notification for user
    const statusMessages: Record<string, string> = {
      'PENDING': 'Votre commande est en attente de traitement.',
      'CONFIRMED': 'Votre commande a été confirmée par le vendeur.',
      'PROCESSING': 'Votre commande est en cours de préparation.',
      'SHIPPED': 'Votre commande a été expédiée ! Vous la recevrez bientôt.',
      'DELIVERED': 'Votre commande a été livrée avec succès !',
      'CANCELLED': 'Votre commande a été annulée.',
      'REFUNDED': 'Un remboursement a été effectué pour votre commande.',
    };

    await db.notification.create({
      data: {
        userId: order.userId,
        title: `Commande ${order.orderNumber} - ${status}`,
        message: statusMessages[status] || `Le statut de votre commande ${order.orderNumber} a été mis à jour : ${status}.`,
        type: status === 'DELIVERED' ? 'SUCCESS' : status === 'CANCELLED' ? 'WARNING' : 'ORDER',
        link: `/orders/${order.id}`,
      },
    });

    // If payment completed, update payment status
    if (status === 'DELIVERED') {
      await db.payment.updateMany({
        where: { orderId: order.id },
        data: { status: 'COMPLETED', paidAt: new Date() },
      });
    }

    if (status === 'CANCELLED') {
      await db.payment.updateMany({
        where: { orderId: order.id },
        data: { status: 'REFUNDED', refundedAt: new Date() },
      });
    }

    return NextResponse.json({
      success: true,
      data: updatedOrder,
    });
  } catch (error) {
    console.error('Order status update error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
