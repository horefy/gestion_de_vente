import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

// ============================================
// PATCH /api/seller/orders/[orderId]/verify-payment
// Le vendeur vérifie le paiement du client (numéro mobile money)
// ============================================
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
    const body = await request.json();
    const { paymentReference, action } = body;

    // action: 'verify' | 'reject'
    if (action && !['verify', 'reject'].includes(action)) {
      return NextResponse.json(
        { success: false, error: 'Action invalide' },
        { status: 400 }
      );
    }

    // Vérifier que la commande contient des produits du vendeur
    const seller = await db.seller.findUnique({ where: { userId: user.id } });
    if (!seller) {
      return NextResponse.json(
        { success: false, error: 'Profil vendeur introuvable' },
        { status: 404 }
      );
    }

    const orderItem = await db.orderItem.findFirst({
      where: { orderId, sellerId: seller.id },
    });

    if (!orderItem) {
      return NextResponse.json(
        { success: false, error: 'Commande non trouvée ou non autorisée' },
        { status: 404 }
      );
    }

    // Récupérer le paiement
    const payment = await db.payment.findUnique({ where: { orderId } });
    if (!payment) {
      return NextResponse.json(
        { success: false, error: 'Paiement introuvable' },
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

    if (action === 'reject') {
      // Rejeter le paiement
      await db.payment.update({
        where: { id: payment.id },
        data: {
          status: 'FAILED',
          verifiedById: user.id,
        },
      });

      await db.order.update({
        where: { id: orderId },
        data: { status: 'CANCELLED', cancelledAt: new Date() },
      });

      // Notifier le client
      await createNotification({
        userId: order.userId,
        title: 'Paiement non vérifié',
        message: `Le paiement pour la commande ${order.orderNumber} n'a pas pu être vérifié. Veuillez contacter le vendeur.`,
        type: 'ERROR',
        link: `/orders/${order.id}`,
      });

      return NextResponse.json({
        success: true,
        message: 'Paiement rejeté, client notifié',
      });
    }

    // action === 'verify' : Vérifier le paiement
    const updatedPayment = await db.payment.update({
      where: { id: payment.id },
      data: {
        status: 'COMPLETED',
        paidAt: new Date(),
        verifiedAt: new Date(),
        verifiedById: user.id,
        ...(paymentReference !== undefined && { paymentReference }),
      },
    });

    // Mettre à jour le statut de la commande à CONFIRMED
    await db.order.update({
      where: { id: orderId },
      data: { status: 'CONFIRMED' },
    });

    // Notifier le client que son paiement est vérifié
    await createNotification({
      userId: order.userId,
      title: 'Paiement vérifié ✓',
      message: `Votre paiement pour la commande ${order.orderNumber} a été vérifié par le vendeur. Votre commande est maintenant confirmée et sera traitée.`,
      type: 'SUCCESS',
      link: `/orders/${order.id}`,
    });

    return NextResponse.json({
      success: true,
      data: updatedPayment,
      message: 'Paiement vérifié avec succès, client notifié',
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
