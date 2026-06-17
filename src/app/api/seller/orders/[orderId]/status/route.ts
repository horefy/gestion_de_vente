import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

// ============================================
// PATCH /api/seller/orders/[orderId]/status
// Le vendeur fait avancer le statut de la commande :
// CONFIRMED → PROCESSING → SHIPPED → DELIVERED
// ============================================

const STATUS_FLOW: Record<string, number> = {
  PENDING: 0,
  CONFIRMED: 1,
  PROCESSING: 2,
  SHIPPED: 3,
  DELIVERED: 4,
};

const SELLER_ALLOWED_NEXT: Record<string, string | null> = {
  CONFIRMED: 'PROCESSING',
  PROCESSING: 'SHIPPED',
  SHIPPED: 'DELIVERED',
  PENDING: null, // Le vendeur ne peut pas passer de PENDING → doit attendre la vérification du paiement
};

const STATUS_TITLES: Record<string, string> = {
  PROCESSING: 'Commande en préparation',
  SHIPPED: 'Commande expédiée',
  DELIVERED: 'Commande livrée',
};

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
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

    const { orderId } = await params;

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const { status, trackingNumber, note } = body as {
      status?: string;
      trackingNumber?: string;
      note?: string;
    };

    const allowedStatuses = ['PROCESSING', 'SHIPPED', 'DELIVERED'];
    if (!status || !allowedStatuses.includes(status)) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Statut invalide. Valeurs attendues: PROCESSING, SHIPPED, DELIVERED.',
        },
        { status: 400 }
      );
    }

    // Vérifier que le vendeur possède des items dans cette commande
    const seller = await db.seller.findUnique({
      where: { userId: user.id },
      select: { id: true, shopName: true },
    });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Profil vendeur introuvable' },
        { status: 404 }
      );
    }

    const sellerOrderItem = await db.orderItem.findFirst({
      where: { orderId, sellerId: seller.id },
      select: { id: true },
    });

    if (!sellerOrderItem && user.role !== 'ADMIN') {
      return NextResponse.json(
        {
          success: false,
          error: 'Commande non trouvée ou non autorisée',
        },
        { status: 404 }
      );
    }

    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Commande introuvable' },
        { status: 404 }
      );
    }

    // Valider la transition
    const currentLevel = STATUS_FLOW[order.status] ?? -1;
    const targetLevel = STATUS_FLOW[status] ?? -1;

    if (currentLevel < 0 || targetLevel < 0) {
      return NextResponse.json(
        { success: false, error: 'Statut actuel ou cible invalide.' },
        { status: 400 }
      );
    }

    if (targetLevel <= currentLevel) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Transition invalide: le statut ne peut pas reculer ou rester identique.',
        },
        { status: 400 }
      );
    }

    // Vérifier la transition autorisée pour le vendeur
    const expectedNext = SELLER_ALLOWED_NEXT[order.status];
    if (user.role !== 'ADMIN' && expectedNext !== status) {
      return NextResponse.json(
        {
          success: false,
          error:
            order.status === 'PENDING'
              ? "La commande est en attente de vérification du paiement. Vous ne pouvez pas encore changer son statut."
              : `Transition non autorisée depuis ${order.status} vers ${status}.`,
        },
        { status: 400 }
      );
    }

    // Construire les données de mise à jour
    const updateData: any = { status };
    if (status === 'SHIPPED' && typeof trackingNumber === 'string' && trackingNumber.trim()) {
      updateData.trackingNumber = trackingNumber.trim();
    }
    if (status === 'DELIVERED') {
      updateData.deliveredAt = new Date();
    }

    const updatedOrder = await db.order.update({
      where: { id: orderId },
      data: updateData,
    });

    // Créer l'entrée d'historique
    const historyNote =
      status === 'SHIPPED' && trackingNumber
        ? `Numéro de suivi: ${trackingNumber.trim()}`
        : note || undefined;

    await db.orderStatusHistory.create({
      data: {
        orderId,
        status,
        note: historyNote || null,
        actorId: user.id,
        actorRole: 'SELLER',
      },
    });

    // Notifier le client
    const title = STATUS_TITLES[status] || `Commande mise à jour: ${status}`;
    let message = `Le statut de votre commande ${order.orderNumber} a été mis à jour: ${status}.`;
    if (status === 'PROCESSING') {
      message = `Bonne nouvelle ! Votre commande ${order.orderNumber} est maintenant en préparation par ${seller.shopName}.`;
    } else if (status === 'SHIPPED') {
      message = `Votre commande ${order.orderNumber} a été expédiée par ${seller.shopName}.`;
      if (updateData.trackingNumber) {
        message += ` Numéro de suivi: ${updateData.trackingNumber}.`;
      }
    } else if (status === 'DELIVERED') {
      message = `Votre commande ${order.orderNumber} a été livrée. Merci pour votre achat chez ${seller.shopName} !`;
    }

    await createNotification({
      userId: order.userId,
      title,
      message,
      type: status === 'DELIVERED' ? 'SUCCESS' : 'ORDER',
      link: `/orders/${order.id}`,
    });

    return NextResponse.json({
      success: true,
      data: updatedOrder,
    });
  } catch (error) {
    console.error('Seller order status update error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
