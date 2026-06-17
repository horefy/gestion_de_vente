import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

// ============================================
// GET /api/orders/[id]/timeline
// Renvoie la chronologie complète d'une commande :
// - entrées OrderStatusHistory en base
// - entrées synthétisées à partir des timestamps (createdAt, payment.verifiedAt,
//   order.deliveredAt, order.cancelledAt)
// ============================================
export async function GET(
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
          select: { sellerId: true },
        },
        history: {
          orderBy: { createdAt: 'asc' },
        },
        payment: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    // Contrôle d'accès :
    // - le propriétaire de la commande
    // - un vendeur ayant un item dans la commande
    // - un admin
    let isSellerOfOrder = false;
    if (user.role === 'SELLER') {
      const seller = await db.seller.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      if (seller) {
        isSellerOfOrder = order.items.some(
          (it) => it.sellerId === seller.id
        );
      }
    }

    if (
      order.userId !== user.id &&
      user.role !== 'ADMIN' &&
      !isSellerOfOrder
    ) {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Construire la timeline
    type TimelineEntry = {
      id: string;
      status: string;
      note: string | null;
      actorRole: string | null;
      createdAt: string;
      synthesized?: boolean;
    };

    const timeline: TimelineEntry[] = [];

    // 1. Entrées issues de l'historique en base
    for (const h of order.history) {
      timeline.push({
        id: h.id,
        status: h.status,
        note: h.note,
        actorRole: h.actorRole,
        createdAt: h.createdAt.toISOString(),
      });
    }

    // 2. Entrée PENDING initiale (synthétisée depuis order.createdAt)
    const hasPendingEntry = timeline.some((t) => t.status === 'PENDING');
    if (!hasPendingEntry) {
      timeline.push({
        id: `synth-pending-${order.id}`,
        status: 'PENDING',
        note: 'Commande passée',
        actorRole: 'CLIENT',
        createdAt: order.createdAt.toISOString(),
        synthesized: true,
      });
    }

    // 3. Entrée CONFIRMED (synthétisée depuis payment.verifiedAt)
    if (order.payment?.verifiedAt) {
      const hasConfirmedEntry = timeline.some(
        (t) => t.status === 'CONFIRMED'
      );
      if (!hasConfirmedEntry) {
        timeline.push({
          id: `synth-confirmed-${order.id}`,
          status: 'CONFIRMED',
          note: 'Paiement vérifié',
          actorRole: 'SELLER',
          createdAt: order.payment.verifiedAt.toISOString(),
          synthesized: true,
        });
      }
    }

    // 4. Entrée DELIVERED (synthétisée depuis order.deliveredAt)
    if (order.deliveredAt) {
      const hasDeliveredEntry = timeline.some(
        (t) => t.status === 'DELIVERED'
      );
      if (!hasDeliveredEntry) {
        timeline.push({
          id: `synth-delivered-${order.id}`,
          status: 'DELIVERED',
          note: 'Commande livrée',
          actorRole: 'SELLER',
          createdAt: order.deliveredAt.toISOString(),
          synthesized: true,
        });
      }
    }

    // 5. Entrée CANCELLED (synthétisée depuis order.cancelledAt)
    if (order.cancelledAt) {
      const hasCancelledEntry = timeline.some(
        (t) => t.status === 'CANCELLED'
      );
      if (!hasCancelledEntry) {
        timeline.push({
          id: `synth-cancelled-${order.id}`,
          status: 'CANCELLED',
          note: 'Commande annulée',
          actorRole: 'CLIENT',
          createdAt: order.cancelledAt.toISOString(),
          synthesized: true,
        });
      }
    }

    // Trier par createdAt ascendant
    timeline.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    return NextResponse.json({
      success: true,
      data: {
        timeline,
        currentStatus: order.status,
        trackingNumber: order.trackingNumber,
        paymentStatus: order.payment?.status || null,
      },
    });
  } catch (error) {
    console.error('Order timeline error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
