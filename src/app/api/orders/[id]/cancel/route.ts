import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

// ============================================
// POST /api/orders/[id]/cancel
// Le client propriétaire de la commande annule celle-ci
// (uniquement si la commande n'est pas encore expédiée)
// ============================================
export async function POST(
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

    const { id } = await params;

    const order = await db.order.findUnique({
      where: { id },
      include: {
        items: {
          select: {
            sellerId: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    // Vérifier que l'utilisateur est propriétaire de la commande (ou admin)
    if (order.userId !== user.id && user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Vérifier que la commande peut être annulée (avant expédition)
    const cancellableStatuses = ['PENDING', 'CONFIRMED', 'PROCESSING'];
    if (!cancellableStatuses.includes(order.status)) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Cette commande ne peut plus être annulée (déjà expédiée ou livrée).',
        },
        { status: 400 }
      );
    }

    // Lire la raison (optionnelle) depuis le corps
    let reason: string | undefined;
    try {
      const body = await request.json();
      reason =
        typeof body?.reason === 'string' && body.reason.trim()
          ? body.reason.trim()
          : undefined;
    } catch {
      // Corps vide ou JSON invalide — on continue sans raison
      reason = undefined;
    }

    const note = reason || 'Annulé par le client';

    // Mettre à jour la commande
    const updatedOrder = await db.order.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    // Créer une entrée d'historique
    await db.orderStatusHistory.create({
      data: {
        orderId: id,
        status: 'CANCELLED',
        note,
        actorId: user.id,
        actorRole: 'CLIENT',
      },
    });

    // Marquer le paiement comme remboursé s'il existe et était complété
    await db.payment.updateMany({
      where: { orderId: id },
      data: { status: 'REFUNDED', refundedAt: new Date() },
    });

    // Notifier tous les vendeurs concernés par cette commande
    const sellerIds = Array.from(
      new Set(order.items.map((it) => it.sellerId).filter(Boolean))
    );

    if (sellerIds.length > 0) {
      const sellers = await db.seller.findMany({
        where: { id: { in: sellerIds } },
        select: { userId: true, shopName: true },
      });

      await Promise.all(
        sellers.map((seller) =>
          createNotification({
            userId: seller.userId,
            title: 'Commande annulée',
            message: `La commande ${order.orderNumber} a été annulée par le client. Raison: ${note}`,
            type: 'WARNING',
            link: `/orders/${order.id}`,
          })
        )
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedOrder,
    });
  } catch (error) {
    console.error('Cancel order error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
